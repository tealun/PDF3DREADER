import {
  Maximize,
  Minimize,
  Play,
  Pause,
  StickyNote,
  Bookmark,
  Camera,
  Type,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import { useState, useEffect, useRef } from 'react'

export function BottomToolbar() {
  const {
    flipBook,
    isFullscreen,
    preferences,
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    setZoom,
    toggleFullscreen,
    addBookmark,
    addToast,
  } = useAppStore()

  const [autoPlay, setAutoPlay] = useState(false)
  const [pageInput, setPageInput] = useState('')
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 自动播放逻辑
  useEffect(() => {
    if (autoPlay) {
      autoPlayRef.current = setInterval(() => {
        if (flipBook.currentPage < flipBook.totalPages) {
          nextPage()
        } else {
          setAutoPlay(false)
        }
      }, preferences.autoFlipInterval * 1000)
    }
    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current)
        autoPlayRef.current = null
      }
    }
  }, [autoPlay, flipBook.currentPage, flipBook.totalPages, nextPage, preferences.autoFlipInterval])

  const handlePageInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const page = parseInt(pageInput)
      if (!isNaN(page) && page >= 1 && page <= flipBook.totalPages) {
        goToPage(page)
        setPageInput('')
      }
    }
  }

  const handleZoomIn = () => setZoom(flipBook.zoom + 0.25)
  const handleZoomOut = () => setZoom(flipBook.zoom - 0.25)

  const handleAddBookmark = () => {
    addBookmark({
      page: flipBook.currentPage,
      title: `第 ${flipBook.currentPage} 页`,
    })
    addToast({ type: 'success', message: `已收藏第 ${flipBook.currentPage} 页`, duration: 2000 })
  }

  return (
    <footer className="h-14 glass-panel-strong flex items-center justify-between px-4 shrink-0 z-20">
      {/* 左侧：全屏、自动播放、便签 */}
      <div className="flex items-center gap-1">
        <BottomButton
          icon={isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          label={isFullscreen ? '退出全屏' : '全屏'}
          onClick={toggleFullscreen}
        />
        <BottomButton
          icon={autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          label={autoPlay ? '暂停' : '自动播放'}
          onClick={() => {
            const next = !autoPlay
            setAutoPlay(next)
            addToast({ type: 'info', message: next ? '自动播放已开启' : '自动播放已停止', duration: 2000 })
          }}
        />
        <BottomButton
          icon={<StickyNote className="w-4 h-4" />}
          label="便签"
          onClick={() => addToast({ type: 'info', message: '便签功能开发中...' })}
        />
      </div>

      {/* 中间：页码控制 */}
      <div className="flex items-center gap-2">
        <BottomButton
          icon={<ChevronsLeft className="w-4 h-4" />}
          label="首页"
          onClick={firstPage}
        />
        <BottomButton
          icon={<ChevronLeft className="w-4 h-4" />}
          label="上一页"
          onClick={prevPage}
        />

        {/* 页码输入 */}
        <div className="flex items-center gap-1.5 mx-2">
          <input
            type="text"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onKeyDown={handlePageInput}
            placeholder={`${flipBook.currentPage}`}
            className={cn(
              'w-14 h-8 text-center rounded-md',
              'bg-white/5 border border-white/10',
              'text-sm text-white placeholder:text-white/30',
              'focus:outline-none focus:border-orange-500/50 focus:bg-white/10',
              'transition-all'
            )}
          />
          <span className="text-white/40 text-sm">/</span>
          <span className="text-white/60 text-sm w-8 text-center">{flipBook.totalPages}</span>
        </div>

        <BottomButton
          icon={<ChevronRight className="w-4 h-4" />}
          label="下一页"
          onClick={nextPage}
        />
        <BottomButton
          icon={<ChevronsRight className="w-4 h-4" />}
          label="末页"
          onClick={lastPage}
        />
      </div>

      {/* 右侧：收藏、截图、文本、缩放 */}
      <div className="flex items-center gap-1">
        <BottomButton
          icon={<Bookmark className="w-4 h-4" />}
          label="收藏"
          onClick={handleAddBookmark}
        />
        <BottomButton
          icon={<Camera className="w-4 h-4" />}
          label="截图"
          onClick={() => addToast({ type: 'info', message: '截图功能开发中...' })}
        />
        <BottomButton
          icon={<Type className="w-4 h-4" />}
          label="文本"
          onClick={() => addToast({ type: 'info', message: '文本复制功能开发中...' })}
        />
        <div className="w-px h-6 bg-white/10 mx-1" />
        <BottomButton
          icon={<ZoomOut className="w-4 h-4" />}
          label="缩小"
          onClick={handleZoomOut}
        />
        <span className="text-xs text-white/50 w-12 text-center">{Math.round(flipBook.zoom * 100)}%</span>
        <BottomButton
          icon={<ZoomIn className="w-4 h-4" />}
          label="放大"
          onClick={handleZoomIn}
        />
      </div>
    </footer>
  )
}

function BottomButton({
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
      className={cn(
        'flex items-center gap-1 px-2 py-1.5 rounded-md',
        'text-white/50 hover:text-white hover:bg-white/10',
        'transition-all duration-200',
        'active:scale-95'
      )}
      title={label}
      aria-label={label}
    >
      {icon}
      <span className="text-xs hidden xl:inline">{label}</span>
    </button>
  )
}
