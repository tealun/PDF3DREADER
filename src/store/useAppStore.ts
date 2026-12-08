import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type {
  FlipBookState,
  ViewMode,
  Annotation,
  Bookmark,
  BrowseHistory,
  UserPreferences,
  SidebarTab,
  Toast,
  PDFDocument,
  PageData,
} from '@/types'

interface AppState {
  // PDF 文档
  pdfDocument: PDFDocument | null
  pages: PageData[]
  isLoading: boolean
  loadProgress: number

  // 阅读状态
  flipBook: FlipBookState

  // UI 状态
  sidebarOpen: boolean
  activeSidebarTab: SidebarTab
  toasts: Toast[]
  isFullscreen: boolean
  searchQuery: string
  searchResults: { page: number; snippet: string }[]
  isSearching: boolean

  // 用户数据
  annotations: Annotation[]
  bookmarks: Bookmark[]
  history: BrowseHistory[]
  preferences: UserPreferences

  // Actions
  setPDFDocument: (doc: PDFDocument) => void
  clearDocument: () => void
  setPages: (pages: PageData[]) => void
  setLoading: (loading: boolean) => void
  setLoadProgress: (progress: number) => void

  // 翻页操作
  goToPage: (page: number) => void
  nextPage: () => void
  prevPage: () => void
  firstPage: () => void
  lastPage: () => void
  setViewMode: (mode: ViewMode) => void
  setZoom: (zoom: number) => void
  setIsFlipping: (flipping: boolean) => void

  // UI 操作
  toggleSidebar: () => void
  setActiveSidebarTab: (tab: SidebarTab) => void
  toggleFullscreen: () => void
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
  setSearchQuery: (query: string) => void
  setSearchResults: (results: { page: number; snippet: string }[]) => void
  setIsSearching: (searching: boolean) => void

  // 用户数据操作
  addAnnotation: (annotation: Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'>) => void
  removeAnnotation: (id: string) => void
  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => void
  removeBookmark: (id: string) => void
  addHistory: (page: number) => void
  clearHistory: () => void
  updatePreferences: (prefs: Partial<UserPreferences>) => void
}

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  autoFlipInterval: 5,
  enableSound: false,
  enableAnimation: true,
  defaultZoom: 1,
  language: 'zh-CN',
}

export const useAppStore = create<AppState>()(
  immer((set) => ({
    // 初始状态
    pdfDocument: null,
    pages: [],
    isLoading: false,
    loadProgress: 0,

    flipBook: {
      currentPage: 1,
      totalPages: 0,
      isFlipping: false,
      viewMode: 'double',
      zoom: 1,
      rotation: 0,
    },

    sidebarOpen: true,
    activeSidebarTab: 'toc',
    toasts: [],
    isFullscreen: false,
    searchQuery: '',
    searchResults: [],
    isSearching: false,

    annotations: [],
    bookmarks: [],
    history: [],
    preferences: { ...defaultPreferences },

    // Actions
    setPDFDocument: (doc) =>
      set((state) => {
        state.pdfDocument = doc
        state.flipBook.totalPages = doc.numPages
      }),

    clearDocument: () =>
      set((state) => {
        state.pdfDocument = null
        state.pages = []
        state.flipBook.currentPage = 1
        state.flipBook.totalPages = 0
      }),

    setPages: (pages) =>
      set((state) => {
        state.pages = pages
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),

    setLoadProgress: (progress) =>
      set((state) => {
        state.loadProgress = Math.min(100, Math.max(0, progress))
      }),

    // 翻页操作
    goToPage: (page) =>
      set((state) => {
        const target = Math.max(1, Math.min(state.flipBook.totalPages, page))
        state.flipBook.currentPage = target
      }),

    nextPage: () =>
      set((state) => {
        if (state.flipBook.currentPage < state.flipBook.totalPages) {
          const step = state.flipBook.viewMode === 'double' ? 2 : 1
          state.flipBook.currentPage = Math.min(
            state.flipBook.totalPages,
            state.flipBook.currentPage + step
          )
        }
      }),

    prevPage: () =>
      set((state) => {
        if (state.flipBook.currentPage > 1) {
          const step = state.flipBook.viewMode === 'double' ? 2 : 1
          state.flipBook.currentPage = Math.max(1, state.flipBook.currentPage - step)
        }
      }),

    firstPage: () =>
      set((state) => {
        state.flipBook.currentPage = 1
      }),

    lastPage: () =>
      set((state) => {
        state.flipBook.currentPage = state.flipBook.totalPages
      }),

    setViewMode: (mode) =>
      set((state) => {
        state.flipBook.viewMode = mode
      }),

    setZoom: (zoom) =>
      set((state) => {
        state.flipBook.zoom = Math.max(0.25, Math.min(4, zoom))
      }),

    setIsFlipping: (flipping) =>
      set((state) => {
        state.flipBook.isFlipping = flipping
      }),

    // UI 操作
    toggleSidebar: () =>
      set((state) => {
        state.sidebarOpen = !state.sidebarOpen
      }),

    setActiveSidebarTab: (tab) =>
      set((state) => {
        state.activeSidebarTab = tab
        state.sidebarOpen = true
      }),

    toggleFullscreen: () =>
      set((state) => {
        state.isFullscreen = !state.isFullscreen
      }),

    addToast: (toast) =>
      set((state) => {
        const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        state.toasts.push({ ...toast, id })
      }),

    removeToast: (id) =>
      set((state) => {
        state.toasts = state.toasts.filter((t: { id: string }) => t.id !== id)
      }),

    setSearchQuery: (query) =>
      set((state) => {
        state.searchQuery = query
      }),

    setSearchResults: (results) =>
      set((state) => {
        state.searchResults = results
      }),

    setIsSearching: (searching) =>
      set((state) => {
        state.isSearching = searching
      }),

    // 用户数据操作
    addAnnotation: (annotation) =>
      set((state) => {
        const now = new Date()
        state.annotations.push({
          ...annotation,
          id: `anno_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: now,
          updatedAt: now,
        })
      }),

    removeAnnotation: (id) =>
      set((state) => {
        state.annotations = state.annotations.filter((a: { id: string }) => a.id !== id)
      }),

    addBookmark: (bookmark) =>
      set((state) => {
        state.bookmarks.push({
          ...bookmark,
          id: `bm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date(),
        })
      }),

    removeBookmark: (id) =>
      set((state) => {
        state.bookmarks = state.bookmarks.filter((b: { id: string }) => b.id !== id)
      }),

    addHistory: (page) =>
      set((state) => {
        state.history.unshift({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          page,
          timestamp: new Date(),
        })
        // 限制历史记录数量
        if (state.history.length > 100) {
          state.history = state.history.slice(0, 100)
        }
      }),

    clearHistory: () =>
      set((state) => {
        state.history = []
      }),

    updatePreferences: (prefs) =>
      set((state) => {
        state.preferences = { ...state.preferences, ...prefs }
      }),
  }))
)
