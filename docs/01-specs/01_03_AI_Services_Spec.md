# AI 服务规格

> 描述 AI 语义搜索、智能摘要、问答、翻译、TTS 的接口规格与接入方案。
> 相关文档：[搜索系统规格](01_02_Search_System_Spec.md) · [PRD](../00-core/00_01_PRD.md)

---

## 一、功能范围

| 功能 | 阶段 | 状态 | 说明 |
|------|------|------|------|
| 语义搜索 | 三期 | ❌ 骨架预留 | Embedding + 余弦相似度 |
| 智能摘要 | 三期 | ❌ 骨架预留 | GPT-4 / Claude 生成 |
| 智能问答 | 三期 | ❌ 骨架预留 | RAG 检索增强生成 |
| 多语言翻译 | 三期 | ❌ 骨架预留 | 划词翻译 + 整页翻译 |
| TTS 语音朗读 | 三期 | ❌ 骨架预留 | Web Speech API / ElevenLabs |
| 语音命令 | 三期 | ❌ 骨架预留 | Web Speech API 语音识别 |

---

## 二、统一接口定义

```typescript
interface AIService {
  // 语义搜索
  semanticSearch(
    query: string,
    context: string[]
  ): Promise<SearchResult[]>

  // 生成摘要
  generateSummary(
    text: string,
    maxLength?: number
  ): Promise<string>

  // 问答系统
  answerQuestion(
    question: string,
    context: string[]
  ): Promise<{
    answer: string
    sources: { page: number; snippet: string }[]
  }>

  // 翻译
  translate(
    text: string,
    targetLang: string
  ): Promise<string>
}
```

---

## 三、Mock 实现（当前）

```typescript
class MockAIService implements AIService {
  configure(_apiKey: string, _baseUrl?: string) {
    // 预留配置接口
  }

  async semanticSearch(query: string): Promise<SearchResult[]> {
    console.log('[AI] Semantic search:', query)
    return []
  }

  async generateSummary(text: string): Promise<string> {
    return `（AI 摘要功能待接入）文本长度 ${text.length} 字符...`
  }

  async answerQuestion(question: string): Promise<AnswerResult> {
    return {
      answer: `（AI 问答功能待接入）关于 "${question}"...`,
      sources: [],
    }
  }

  async translate(text: string, targetLang: string): Promise<string> {
    return `（翻译功能待接入）[${targetLang}] ${text}`
  }
}
```

---

## 四、OpenAI 实现方案

### 4.1 语义搜索

```typescript
async semanticSearch(query: string, pages: PageContent[]): Promise<SearchResult[]> {
  const queryEmbedding = await this.createEmbedding(query)
  const pageEmbeddings = await Promise.all(
    pages.map(p => this.createEmbedding(p.content))
  )

  return pages.map((page, i) => ({
    page: page.pageNumber,
    score: cosineSimilarity(queryEmbedding, pageEmbeddings[i]),
    snippet: page.content.substring(0, 200),
  })).sort((a, b) => b.score - a.score)
}

private async createEmbedding(text: string): Promise<number[]> {
  const response = await this.client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  })
  return response.data[0].embedding
}
```

### 4.2 智能问答（RAG）

```typescript
async answerQuestion(question: string, pages: PageContent[]): Promise<AnswerResult> {
  // 1. 检索相关页面
  const relevantPages = await this.semanticSearch(question, pages)

  // 2. 构建上下文
  const context = relevantPages
    .slice(0, 5)
    .map(p => `第${p.page}页: ${p.snippet}`)
    .join('\n')

  // 3. 调用 LLM
  const response = await this.client.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: '你是一个专业的产品目录助手，基于提供的文档内容回答用户问题。'
      },
      {
        role: 'user',
        content: `基于以下文档内容回答问题：\n${context}\n\n问题：${question}`
      },
    ],
  })

  return {
    answer: response.choices[0].message.content!,
    sources: relevantPages.slice(0, 3).map(p => ({
      page: p.page,
      snippet: p.snippet,
    })),
  }
}
```

---

## 五、TTS 语音朗读

### 5.1 Web Speech API（免费，浏览器原生）

```typescript
const utterance = new SpeechSynthesisUtterance(text)
utterance.lang = 'zh-CN'
utterance.rate = 1.0
utterance.pitch = 1.0
speechSynthesis.speak(utterance)
```

**限制**：中文语音质量一般，语速/音调控制有限。

### 5.2 ElevenLabs（高质量，付费）

```typescript
const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
  {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
    }),
  }
)
const blob = await response.blob()
const audioUrl = URL.createObjectURL(blob)
```

---

## 六、语音命令控制

### 6.1 支持的命令

| 命令 | 动作 |
|------|------|
| "翻到第 X 页" | goToPage(X) |
| "下一页" / "上一页" | nextPage() / prevPage() |
| "搜索 XXX" | 打开搜索面板并输入关键词 |
| "放大" / "缩小" | setZoom(zoom ± 0.25) |
| "全屏" | toggleFullscreen() |
| "打开目录" | setActiveSidebarTab('toc') |

### 6.2 实现方案

```typescript
const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)()
recognition.lang = 'zh-CN'
recognition.continuous = true

recognition.onresult = (event) => {
  const transcript = event.results[event.results.length - 1][0].transcript
  parseCommand(transcript) // 解析并执行命令
}
```

---

## 七、多模型适配策略

| 任务 | 主力模型 | 备用模型 | 选型理由 |
|------|---------|---------|---------|
| 语义搜索 Embedding | OpenAI text-embedding-3-small | — | 速度快、成本低 |
| 摘要生成 | GPT-4o | Claude 3.5 Sonnet | 中文理解好 |
| 问答系统 | GPT-4o | Claude 3.5 Sonnet | 上下文理解强 |
| 翻译 | GPT-4o-mini | DeepSeek-V3 | 成本低 |
| 中文市场降本 | DeepSeek-V3 | Qwen-Plus | 价格优势明显 |

---

## 八、安全与隐私

| 措施 | 说明 |
|------|------|
| API Key 不暴露前端 | 通过后端代理调用 |
| 文本脱敏 | 上传前过滤敏感信息 |
| 本地优先 | 摘要/问答可先本地缓存 |
| 速率限制 | 用户级限流，防滥用 |
