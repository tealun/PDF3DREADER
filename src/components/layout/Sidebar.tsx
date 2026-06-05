import {
  List,
  LayoutGrid,
  Search,
  StickyNote,
  Bookmark,
  History,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import type { SidebarTab } from '@/types'
import { useState } from 'react'

const tabs: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: 'toc', label: '目录', icon: <List className="w-5 h-5" /> },
  { id: 'thumbnails', label: '页面', icon: <LayoutGrid className="w-5 h-5" /> },
  { id: 'search', label: '搜索', icon: <Search className="w-5 h-5" /> },
  { id: 'annotations', label: '便签', icon: <StickyNote className="w-5 h-5" /> },
  { id: 'bookmarks', label: '收藏', icon: <Bookmark className="w-5 h-5" /> },
  { id: 'history', label: '历史', icon: <History className="w-5 h-5" /> },
]

export function Sidebar() {
  const { sidebarOpen, activeSidebarTab, toggleSidebar, setActiveSidebarTab, goToPage } = useAppStore()
  const [hoverTab, setHoverTab] = useState<SidebarTab | null>(null)

  const activeLabel = tabs.find((t) => t.id === activeSidebarTab)?.label || ''

  return (
    <div className="flex shrink-0 z-10">
      {/* Tab 图标栏 */}
      <nav className="w-14 glass-panel-strong flex flex-col items-center py-3 gap-1 border-r border-white/5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSidebarTab(tab.id)}
            onMouseEnter={() => setHoverTab(tab.id)}
            onMouseLeave={() => setHoverTab(null)}
            className={cn(
              'relative w-10 h-10 rounded-lg flex items-center justify-center',
              'transition-all duration-200',
              activeSidebarTab === tab.id
                ? 'bg-orange-500/20 text-orange-400 shadow-lg shadow-orange-500/10'
                : 'text-white/40 hover:text-white/70 hover:bg-white/5'
            )}
            title={tab.label}
          >
            {tab.icon}
            {/* 悬浮提示 */}
            {hoverTab === tab.id && !sidebarOpen && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap z-50">
                {tab.label}
              </span>
            )}
          </button>
        ))}

        <div className="flex-1" />

        {/* 收起/展开按钮 */}
        <button
          onClick={toggleSidebar}
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center',
            'text-white/30 hover:text-white/60 hover:bg-white/5',
            'transition-all duration-200'
          )}
          title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </nav>

      {/* 内容面板 */}
      <div
        className={cn(
          'glass-panel border-l-0 border-r border-white/5 overflow-hidden transition-all duration-300 ease-out',
          sidebarOpen ? 'w-72 opacity-100' : 'w-0 opacity-0'
        )}
      >
        <div className="w-72 h-full flex flex-col">
          <div className="h-10 flex items-center px-4 border-b border-white/5">
            <h3 className="text-sm font-medium text-white/80">{activeLabel}</h3>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
            <SidebarContent activeTab={activeSidebarTab} onNavigate={goToPage} />
          </div>
        </div>
      </div>
    </div>
  )
}

function SidebarContent({
  activeTab,
  onNavigate,
}: {
  activeTab: SidebarTab
  onNavigate: (page: number) => void
}) {
  const { pdfDocument, pages, annotations, bookmarks, history } = useAppStore()

  switch (activeTab) {
    case 'toc':
      return <TocPanel outline={pdfDocument?.outline || []} onNavigate={onNavigate} />
    case 'thumbnails':
      return <ThumbnailsPanel pages={pages} onNavigate={onNavigate} />
    case 'search':
      return <SearchPanel />
    case 'annotations':
      return <AnnotationsPanel annotations={annotations} />
    case 'bookmarks':
      return <BookmarksPanel bookmarks={bookmarks} onNavigate={onNavigate} />
    case 'history':
      return <HistoryPanel history={history} onNavigate={onNavigate} />
    default:
      return null
  }
}

// ===================== 目录面板 =====================
function TocPanel({
  outline,
  onNavigate,
}: {
  outline: { title: string; page: number; children?: { title: string; page: number }[] }[]
  onNavigate: (page: number) => void
}) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  if (outline.length === 0) {
    return <EmptyState message="暂无目录信息" />
  }

  return (
    <div className="space-y-0.5">
      {outline.map((item, index) => (
        <div key={index}>
          <button
            onClick={() => {
              if (item.children?.length) {
                const next = new Set(expanded)
                if (next.has(index)) next.delete(index)
                else next.add(index)
                setExpanded(next)
              } else {
                onNavigate(item.page)
              }
            }}
            className={cn(
              'w-full flex items-center gap-2 px-3 py-2 rounded-md text-left',
              'text-sm text-white/70 hover:text-white hover:bg-white/5',
              'transition-colors'
            )}
          >
            <span className="text-orange-400 text-xs">{item.page}</span>
            <span className="flex-1 truncate">{item.title}</span>
            {item.children?.length && (
              <ChevronDown
                className={cn(
                  'w-3 h-3 transition-transform',
                  expanded.has(index) ? 'rotate-180' : 'rotate-0'
                )}
              />
            )}
          </button>
          {expanded.has(index) && item.children?.map((child, ci) => (
            <button
              key={ci}
              onClick={() => onNavigate(child.page)}
              className={cn(
                'w-full flex items-center gap-2 pl-9 pr-3 py-1.5 rounded-md text-left',
                'text-xs text-white/50 hover:text-white/80 hover:bg-white/5',
                'transition-colors'
              )}
            >
              <span className="text-orange-400/60">{child.page}</span>
              <span className="flex-1 truncate">{child.title}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

// ===================== 缩略图面板 =====================
function ThumbnailsPanel({
  pages,
  onNavigate,
}: {
  pages: { id: string; pageNumber: number; thumbnailUrl: string }[]
  onNavigate: (page: number) => void
}) {
  if (pages.length === 0) {
    return <EmptyState message="加载中..." />
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {pages.map((page) => (
        <button
          key={page.id}
          onClick={() => onNavigate(page.pageNumber)}
          className={cn(
            'group relative rounded-lg overflow-hidden',
            'border border-white/5 hover:border-orange-500/30',
            'transition-all duration-200'
          )}
        >
          <img
            src={page.thumbnailUrl}
            alt={`第 ${page.pageNumber} 页`}
            className="w-full aspect-[2/3] object-cover opacity-70 group-hover:opacity-100 transition-opacity"
            loading="lazy"
          />
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white/80">
            {page.pageNumber}
          </span>
        </button>
      ))}
    </div>
  )
}

// ===================== 搜索面板 =====================
function SearchPanel() {
  const { addToast } = useAppStore()

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input
          type="text"
          placeholder="输入关键词搜索..."
          className={cn(
            'w-full h-9 pl-9 pr-3 rounded-md',
            'bg-white/5 border border-white/10',
            'text-sm text-white placeholder:text-white/25',
            'focus:outline-none focus:border-orange-500/50',
            'transition-all'
          )}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              addToast({ type: 'info', message: '搜索功能开发中...' })
            }
          }}
        />
      </div>
      <EmptyState message="输入关键词开始搜索" />
    </div>
  )
}

// ===================== 便签面板 =====================
function AnnotationsPanel({ annotations }: { annotations: { id: string; page: number; content?: string }[] }) {
  if (annotations.length === 0) {
    return <EmptyState message="暂无便签，在页面上添加备注" />
  }

  return (
    <div className="space-y-2">
      {annotations.map((anno) => (
        <div key={anno.id} className="p-3 rounded-lg bg-white/5 border border-white/5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-orange-400">第 {anno.page} 页</span>
          </div>
          <p className="text-sm text-white/60">{anno.content || '（无内容）'}</p>
        </div>
      ))}
    </div>
  )
}

// ===================== 收藏面板 =====================
function BookmarksPanel({
  bookmarks,
  onNavigate,
}: {
  bookmarks: { id: string; page: number; title: string }[]
  onNavigate: (page: number) => void
}) {
  if (bookmarks.length === 0) {
    return <EmptyState message="暂无收藏页面" />
  }

  return (
    <div className="space-y-1">
      {bookmarks.map((bm) => (
        <button
          key={bm.id}
          onClick={() => onNavigate(bm.page)}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-md text-left',
            'text-sm text-white/70 hover:text-white hover:bg-white/5',
            'transition-colors'
          )}
        >
          <Bookmark className="w-3.5 h-3.5 text-orange-400" />
          <span className="flex-1 truncate">{bm.title}</span>
          <span className="text-xs text-white/30">{bm.page}</span>
        </button>
      ))}
    </div>
  )
}

// ===================== 历史面板 =====================
function HistoryPanel({
  history,
  onNavigate,
}: {
  history: { id: string; page: number; timestamp: Date }[]
  onNavigate: (page: number) => void
}) {
  if (history.length === 0) {
    return <EmptyState message="暂无浏览记录" />
  }

  return (
    <div className="space-y-1">
      {history.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.page)}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-md text-left',
            'text-sm text-white/70 hover:text-white hover:bg-white/5',
            'transition-colors'
          )}
        >
          <History className="w-3.5 h-3.5 text-white/30" />
          <span className="flex-1">第 {item.page} 页</span>
          <span className="text-[10px] text-white/25">
            {item.timestamp.toLocaleTimeString()}
          </span>
        </button>
      ))}
    </div>
  )
}

// ===================== 空状态 =====================
function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-white/25">
      <LayoutGrid className="w-8 h-8 mb-2 opacity-50" />
      <span className="text-xs">{message}</span>
    </div>
  )
}
