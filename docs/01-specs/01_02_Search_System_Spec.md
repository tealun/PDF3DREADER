# 搜索系统规格

> 描述关键词搜索、全文索引、搜索结果展示的完整规格。
> 相关文档：[PDF渲染规格](01_01_PDF_Rendering_Spec.md) · [AI服务规格](01_03_AI_Services_Spec.md)

---

## 一、功能范围

| 功能 | 状态 | 说明 |
|------|------|------|
| 关键词全文搜索 | ✅ 骨架实现 | MiniSearch 客户端索引 |
| 搜索结果列表 | ❌ 待实现 | 页码 + 匹配片段 |
| 搜索结果高亮 | ❌ 待实现 | 页面内文本高亮 |
| 搜索建议/自动补全 | ❌ 待实现 | 前缀匹配 |
| 搜索历史 | ❌ 待实现 | localStorage 存储 |
| AI 语义搜索 | ❌ 待实现 | Embedding API |
| OCR 搜索 | ❌ 待实现 | 扫描件文字识别后索引 |

---

## 二、核心服务接口

### 2.1 SearchService

```typescript
class SearchService {
  // 构建搜索索引
  buildIndex(documents: SearchIndexDocument[]): void

  // 执行搜索
  search(query: string): SearchResult[]

  // 获取搜索建议
  getSuggestions(query: string): string[]

  // 清空索引
  clear(): void
}
```

### 2.2 索引配置

```typescript
const miniSearch = new MiniSearch({
  fields: ['content'],
  storeFields: ['pageNumber', 'content'],
  searchOptions: {
    boost: { content: 2 },
    fuzzy: 0.2,
    prefix: true,
  },
})
```

---

## 三、搜索流程

```
PDF 文本提取完成
    │
    ▼
extractAllText()
    │
    ▼
SearchService.buildIndex(documents)
    │
    ▼
用户在搜索框输入关键词
    │
    ▼
SearchService.search(query)
    │
    ├──→ MiniSearch 匹配
    ├──→ 计算相关性分数
    ├──→ 提取匹配片段
    └──→ 返回 SearchResult[]
    │
    ▼
Sidebar 展示搜索结果列表
    │
    ▼
用户点击结果
    │
    ▼
FlipBookViewer 跳转到对应页面
    │
    ▼
页面内高亮匹配文本
```

---

## 四、搜索结果展示

### 4.1 列表视图

```
┌─────────────────────────────┐
│ 🔍 "千分尺" 共 5 条结果       │
├─────────────────────────────┤
│ 第 87 页                     │
│ ...精度达到 0.001mm 的千分尺 │
│ 适合精密测量场景...          │
├─────────────────────────────┤
│ 第 92 页                     │
│ ...千分尺的校准方法...       │
├─────────────────────────────┤
│ ...                          │
└─────────────────────────────┘
```

### 4.2 缩略图视图

```
┌────────┬────────┬────────┐
│ 第87页  │ 第92页  │ 第105页 │
│ [缩略图] │ [缩略图] │ [缩略图] │
│ ⭐ 高匹配│ ⭐      │ ⭐      │
└────────┴────────┴────────┘
```

---

## 五、AI 语义搜索（三期）

### 5.1 架构

```
用户输入查询
    │
    ▼
OpenAI Embedding API → queryEmbedding[1536]
    │
    ▼
与所有页面 embedding 计算余弦相似度
    │
    ▼
返回 Top-K 最相似页面
    │
    ▼
结合 MiniSearch 关键词结果，混合排序
```

### 5.2 Embedding 存储

| 方案 | 优点 | 缺点 |
|------|------|------|
| 客户端计算 | 零后端依赖 | 需下载所有 embedding，体积大 |
| 服务端检索 | 体积小，可扩展 | 需要后端服务 |
| IndexedDB 缓存 | 首次下载后离线可用 | 首次加载慢 |

---

## 六、OCR 搜索（三期）

针对扫描版 PDF（无文本层）：

```
PDF 页面渲染为图片
    │
    ▼
Tesseract.js OCR 识别
    │
    ▼
提取文本 → 加入搜索索引
    │
    ▼
与普通文本统一搜索
```

---

## 七、性能目标

| 指标 | 目标 |
|------|------|
| 索引构建 | < 5s（1000页） |
| 搜索响应 | < 500ms |
| 索引体积 | < 10MB（1000页） |
| 建议响应 | < 100ms |
