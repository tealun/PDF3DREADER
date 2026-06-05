import MiniSearch from 'minisearch'
import type { SearchResult, SearchIndexDocument } from '@/types'

/**
 * 全文搜索服务
 * 基于 MiniSearch 实现轻量级全文索引
 */
export class SearchService {
  private miniSearch: MiniSearch | null = null
  // private _documents: SearchIndexDocument[] = []

  /**
   * 构建搜索索引
   */
  buildIndex(documents: SearchIndexDocument[]): void {
    // this._documents = documents
    this.miniSearch = new MiniSearch({
      fields: ['content'],
      storeFields: ['pageNumber', 'content'],
      searchOptions: {
        boost: { content: 2 },
        fuzzy: 0.2,
        prefix: true,
      },
    })

    this.miniSearch.addAll(documents)
  }

  /**
   * 执行搜索
   */
  search(query: string): SearchResult[] {
    if (!this.miniSearch || !query.trim()) return []

    const results = this.miniSearch.search(query)

    return results.map((result) => ({
      page: result.pageNumber as number,
      score: result.score,
      snippet: this.extractSnippet(result.content as string, query),
      highlights: [], // TODO: 计算高亮区域
    }))
  }

  /**
   * 提取匹配片段
   */
  private extractSnippet(content: string, query: string, maxLength: number = 150): string {
    const lowerContent = content.toLowerCase()
    const lowerQuery = query.toLowerCase()
    const index = lowerContent.indexOf(lowerQuery)

    if (index === -1) {
      return content.substring(0, maxLength) + (content.length > maxLength ? '...' : '')
    }

    const start = Math.max(0, index - 40)
    const end = Math.min(content.length, index + query.length + 40)

    let snippet = content.substring(start, end)
    if (start > 0) snippet = '...' + snippet
    if (end < content.length) snippet = snippet + '...'

    return snippet
  }

  /**
   * 获取搜索建议
   */
  getSuggestions(query: string): string[] {
    if (!this.miniSearch || !query.trim()) return []

    const results = this.miniSearch.search(query, { prefix: true, fuzzy: 0.2 })
    const suggestions = new Set<string>()

    results.slice(0, 5).forEach((result) => {
      const content = result.content as string
      const words = content.split(/\s+/)
      words.forEach((word) => {
        if (word.toLowerCase().startsWith(query.toLowerCase())) {
          suggestions.add(word)
        }
      })
    })

    return Array.from(suggestions).slice(0, 5)
  }

  /**
   * 清空索引
   */
  clear(): void {
    this.miniSearch = null
    // this._documents = []
  }
}

export const searchService = new SearchService()
