import {
  Search,
  Printer,
  Download,
  Share2,
  Moon,
  Sun,
  Monitor,
  BookOpen,
  Columns2,
  FolderOpen,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import type { ViewMode } from '@/types'

export function TopToolbar() {
  const {
    pdfDocument,
    preferences,
    flipBook,
    searchQuery,
    setSearchQuery,
    setSearchResults,
    setIsSearching,
    updatePreferences,
    setViewMode,
    clearDocument,
    addToast,
  } = useAppStore()

  const handleThemeToggle = () => {
    const order: Array<'dark' | 'light' | 'eye-care' | 'high-contrast'> = [
      'dark',
      'light',
      'eye-care',
      'high-contrast',
    ]
    const next = order[(order.indexOf(preferences.theme) + 1) % order.length]
    updatePreferences({ theme: next })
    addToast({ type: 'info', message: `已切换至${themeLabel(next)}模式`, duration: 2000 })
  }

  const themeLabel = (t: string) =>
    ({ dark: '深色', light: '浅色', 'eye-care': '护眼', 'high-contrast': '高对比度' })[t] ?? t

  const themeIcon = () => {
    if (preferences.theme === 'light') return <Sun className="w-4 h-4" />
    if (preferences.theme === 'eye-care') return <Monitor className="w-4 h-4" />
    return <Moon className="w-4 h-4" />
  }

  const handleReload = () => {
    clearDocument()
    addToast({ type: 'info', message: '已返回上传页面', duration: 2000 })
  }

  const viewModes: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'double', label: '双页', icon: <Columns2 className="w-3.5 h-3.5" /> },
    { id: 'single', label: '单页', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ]

  return (
    <header className="h-14 glass-panel-strong flex items-center justify-between px-4 z-20 shrink-0">
      {/* Logo + 文档标题 */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <span className="text-white font-bold text-sm">3D</span>
        </div>
        <div className="hidden sm:block min-w-0">
          <h1 className="text-sm font-semibold text-white/90 truncate max-w-[200px]">
            {pdfDocument?.metadata?.title || pdfDocument?.fileName || '3D PDF 智能阅览器'}
          </h1>
          <p className="text-[10px] text-white/35 truncate">
            {pdfDocument ? `共 ${pdfDocument.numPages} 页` : '智能数字目录'}
          </p>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="flex-1 max-w-sm mx-4">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/35 group-focus-within:text-orange-400 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                setIsSearching(true)
                setSearchResults([])
                addToast({ type: 'info', message: `搜索 "${searchQuery}"（开发中）`, duration: 2000 })
                setIsSearching(false)
              }
            }}
            placeholder="搜索产品、关键词..."
            className={cn(
              'w-full h-8 pl-9 pr-3 rounded-lg',
              'bg-white/5 border border-white/10',
              'text-sm text-white placeholder:text-white/25',
              'focus:outline-none focus:border-orange-500/50 focus:bg-white/8',
              'transition-all duration-200'
            )}
          />
        </div>
      </div>

      {/* 右侧工具 */}
      <div className="flex items-center gap-1">
        {/* 视图模式切换（仅 PDF 加载后显示） */}
        {pdfDocument && (
          <>
            <div className="flex rounded-lg overflow-hidden border border-white/10 mr-1">
              {viewModes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  title={m.label}
                  className={cn(
                    'flex items-center gap-1 px-2.5 py-1.5 text-xs transition-all duration-150',
                    flipBook.viewMode === m.id
                      ? 'bg-orange-500/20 text-orange-400'
                      : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                  )}
                >
                  {m.icon}
                  <span className="hidden xl:inline">{m.label}</span>
                </button>
              ))}
            </div>
            <div className="w-px h-5 bg-white/10 mx-1" />
          </>
        )}

        <ToolBtn icon={<Printer className="w-4 h-4" />} label="打印"
          onClick={() => addToast({ type: 'info', message: '打印功能开发中...' })} />
        <ToolBtn icon={<Download className="w-4 h-4" />} label="下载"
          onClick={() => addToast({ type: 'info', message: '下载功能开发中...' })} />
        <ToolBtn icon={<Share2 className="w-4 h-4" />} label="分享"
          onClick={() => addToast({ type: 'info', message: '分享功能开发中...' })} />

        <div className="w-px h-5 bg-white/10 mx-1" />

        <ToolBtn icon={themeIcon()} label={themeLabel(preferences.theme)}
          onClick={handleThemeToggle} />

        {pdfDocument && (
          <ToolBtn icon={<FolderOpen className="w-4 h-4" />} label="重新加载"
            onClick={handleReload} />
        )}
      </div>
    </header>
  )
}

function ToolBtn({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md',
        'text-white/50 hover:text-white hover:bg-white/8',
        'transition-all duration-150 active:scale-95'
      )}
    >
      {icon}
      <span className="text-xs hidden lg:inline">{label}</span>
    </button>
  )
}
