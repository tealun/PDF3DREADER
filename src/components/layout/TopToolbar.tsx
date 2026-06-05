import {
  Search,
  Printer,
  Download,
  Share2,
  HelpCircle,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'

export function TopToolbar() {
  const {
    pdfDocument,
    preferences,
    searchQuery,
    setSearchQuery,
    setSearchResults,
    setIsSearching,
    updatePreferences,
    addToast,
  } = useAppStore()

  const handleThemeToggle = () => {
    const themes: Array<'light' | 'dark' | 'eye-care' | 'high-contrast'> = [
      'dark',
      'light',
      'eye-care',
      'high-contrast',
    ]
    const currentIndex = themes.indexOf(preferences.theme)
    const nextTheme = themes[(currentIndex + 1) % themes.length]
    updatePreferences({ theme: nextTheme })
    addToast({
      type: 'info',
      message: `已切换至 ${getThemeLabel(nextTheme)} 模式`,
      duration: 2000,
    })
  }

  const getThemeLabel = (theme: string) => {
    const labels: Record<string, string> = {
      dark: '深色',
      light: '浅色',
      'eye-care': '护眼',
      'high-contrast': '高对比度',
    }
    return labels[theme] || theme
  }

  const getThemeIcon = () => {
    switch (preferences.theme) {
      case 'light':
        return <Sun className="w-4 h-4" />
      case 'eye-care':
        return <Monitor className="w-4 h-4" />
      default:
        return <Moon className="w-4 h-4" />
    }
  }

  return (
    <header className="h-14 glass-panel-strong flex items-center justify-between px-4 z-20 shrink-0">
      {/* Logo & 标题 */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <span className="text-white font-bold text-sm">3D</span>
        </div>
        <div className="hidden sm:block">
          <h1 className="text-sm font-semibold text-white/90">
            {pdfDocument?.metadata?.title || '3D PDF 智能阅览器'}
          </h1>
          <p className="text-[10px] text-white/40">智能数字目录</p>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="flex-1 max-w-md mx-4">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-orange-400 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                setIsSearching(true)
                // TODO: 接入实际搜索索引
                setSearchResults([])
                addToast({ type: 'info', message: `搜索 "${searchQuery}" 功能开发中...`, duration: 2000 })
                setIsSearching(false)
              }
            }}
            placeholder="搜索产品、关键词..."
            className={cn(
              'w-full h-9 pl-9 pr-4 rounded-lg',
              'bg-white/5 border border-white/10',
              'text-sm text-white placeholder:text-white/30',
              'focus:outline-none focus:border-orange-500/50 focus:bg-white/10',
              'transition-all duration-200'
            )}
            aria-label="搜索"
          />
        </div>
      </div>

      {/* 工具按钮 */}
      <div className="flex items-center gap-1">
        <ToolbarButton
          icon={<Printer className="w-4 h-4" />}
          label="打印"
          onClick={() => addToast({ type: 'info', message: '打印功能开发中...' })}
          aria-label="打印"
        />
        <ToolbarButton
          icon={<Download className="w-4 h-4" />}
          label="下载"
          onClick={() => addToast({ type: 'info', message: '下载功能开发中...' })}
        />
        <ToolbarButton
          icon={<Share2 className="w-4 h-4" />}
          label="分享"
          onClick={() => addToast({ type: 'info', message: '分享功能开发中...' })}
        />
        <ToolbarButton
          icon={<HelpCircle className="w-4 h-4" />}
          label="帮助"
          onClick={() => addToast({ type: 'info', message: '帮助文档开发中...' })}
        />
        <div className="w-px h-6 bg-white/10 mx-1" />
        <ToolbarButton
          icon={getThemeIcon()}
          label={getThemeLabel(preferences.theme)}
          onClick={handleThemeToggle}
        />
      </div>
    </header>
  )
}

function ToolbarButton({
  icon,
  label,
  onClick,
  'aria-label': ariaLabel,
}: {
  icon: React.ReactNode
  label: string
  onClick?: () => void
  'aria-label'?: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md',
        'text-white/60 hover:text-white hover:bg-white/10',
        'transition-all duration-200',
        'active:scale-95'
      )}
      title={label}
      aria-label={ariaLabel || label}
    >
      {icon}
      <span className="text-xs hidden lg:inline">{label}</span>
    </button>
  )
}
