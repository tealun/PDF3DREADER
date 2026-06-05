import type { AIService, SearchResult } from '@/types'

/**
 * AI 服务骨架
 * 目前使用模拟数据，后续接入 OpenAI / Claude API
 */
export class MockAIService implements AIService {
  // private _apiKey: string | null = null
  // private _baseUrl: string = 'https://api.openai.com/v1'

  configure(_apiKey: string, _baseUrl?: string) {
    // this._apiKey = apiKey
    // if (baseUrl) this._baseUrl = baseUrl
  }

  async semanticSearch(query: string, _context: string[]): Promise<SearchResult[]> {
    // TODO: 接入 Embedding API
    console.log('[AI] Semantic search:', query)
    return []
  }

  async generateSummary(text: string, _maxLength: number = 200): Promise<string> {
    // TODO: 接入 GPT-4 API
    console.log('[AI] Generate summary for text length:', text.length)
    return `（AI 摘要功能待接入）这是文档内容的简要概述，原始文本长度为 ${text.length} 字符...`
  }

  async answerQuestion(
    question: string,
    _context: string[]
  ): Promise<{ answer: string; sources: { page: number; snippet: string }[] }> {
    // TODO: 接入 RAG 问答系统
    console.log('[AI] Answer question:', question)
    return {
      answer: `（AI 问答功能待接入）关于 "${question}" 的问题，系统正在基于文档内容生成回答...`,
      sources: [],
    }
  }

  async translate(text: string, targetLang: string): Promise<string> {
    // TODO: 接入翻译 API
    console.log('[AI] Translate to:', targetLang)
    return `（翻译功能待接入）${text}`
  }
}

export const aiService = new MockAIService()
