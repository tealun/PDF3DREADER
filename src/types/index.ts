// ======================== 3D 翻页引擎类型 ========================

export interface Page3DConfig {
  pageWidth: number
  pageHeight: number
  pageThickness: number
  curlSegments: number
  shadowIntensity: number
  flipDuration: number
  pageRigid: number
}

export interface PageData {
  id: string
  pageNumber: number
  imageUrl: string
  thumbnailUrl: string
  width: number
  height: number
  textContent?: string
}

export type ViewMode = 'double' | 'single' | 'scroll'
export type FlipDirection = 'next' | 'prev'

export interface FlipBookState {
  currentPage: number
  totalPages: number
  isFlipping: boolean
  viewMode: ViewMode
  zoom: number
  rotation: number
}

// ======================== PDF 类型 ========================

export interface PDFDocument {
  numPages: number
  metadata: PDFMetadata
  outline: PDFOutlineItem[]
  fileName: string
}

export interface PDFMetadata {
  title?: string
  author?: string
  subject?: string
  keywords?: string
  creator?: string
  creationDate?: Date
  modificationDate?: Date
}

export interface PDFOutlineItem {
  title: string
  page: number
  children?: PDFOutlineItem[]
}

export interface RenderedPage {
  imageUrl: string
  width: number
  height: number
  pageNumber: number
  textContent: PDFTextItem[]
}

export interface PDFTextItem {
  str: string
  dir: string
  width: number
  height: number
  transform: number[]
  fontName: string
  hasEOL: boolean
}

// ======================== 搜索类型 ========================

export interface SearchResult {
  page: number
  score: number
  snippet: string
  highlights: TextHighlight[]
}

export interface TextHighlight {
  page: number
  x: number
  y: number
  width: number
  height: number
  color: string
}

// ======================== 标注类型 ========================

export interface Annotation {
  id: string
  page: number
  type: 'highlight' | 'note' | 'pen'
  x: number
  y: number
  width?: number
  height?: number
  color: string
  content?: string
  createdAt: Date
  updatedAt: Date
}

// ======================== 用户数据类型 ========================

export interface Bookmark {
  id: string
  page: number
  title: string
  createdAt: Date
}

export interface BrowseHistory {
  id: string
  page: number
  timestamp: Date
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'eye-care' | 'high-contrast'
  autoFlipInterval: number
  enableSound: boolean
  enableAnimation: boolean
  defaultZoom: number
  language: string
}

// ======================== AI 服务类型 ========================

export interface AIService {
  semanticSearch(query: string, context: string[]): Promise<SearchResult[]>
  generateSummary(text: string, maxLength?: number): Promise<string>
  answerQuestion(question: string, context: string[]): Promise<{
    answer: string
    sources: { page: number; snippet: string }[]
  }>
  translate(text: string, targetLang: string): Promise<string>
}

export interface SearchIndexDocument {
  id: string
  pageNumber: number
  content: string
}

// ======================== UI 类型 ========================

export type SidebarTab = 'toc' | 'thumbnails' | 'search' | 'annotations' | 'bookmarks' | 'history'

export interface Toast {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  message: string
  duration?: number
}

// ======================== 导出类型 ========================

export type ExportFormat = 'pdf' | 'png' | 'jpg' | 'ppt'

export interface ExportOptions {
  format: ExportFormat
  pages: number[] | 'all' | 'current'
  quality: 'low' | 'medium' | 'high'
}
