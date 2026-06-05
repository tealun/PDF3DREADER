import { useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { FlipBookEngine } from '@/services/flipbookEngine'
import { cn } from '@/lib/utils'

export function FlipBookViewer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<FlipBookEngine | null>(null)
  const flippingRef = useRef(false)
  const {
    pages,
    flipBook,
    goToPage,
    nextPage,
    prevPage,
    setIsFlipping,
  } = useAppStore()

  // 初始化 3D 引擎
  useEffect(() => {
    if (!containerRef.current || engineRef.current) return

    const engine = new FlipBookEngine(containerRef.current, {
      pageWidth: 400,
      pageHeight: 600,
      pageThickness: 2,
      curlSegments: 30,
      shadowIntensity: 0.3,
      flipDuration: 0.6,
      pageRigid: 0.5,
    })

    engineRef.current = engine

    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  // 加载页面数据
  useEffect(() => {
    if (engineRef.current && pages.length > 0) {
      engineRef.current.loadPages(pages)
    }
  }, [pages])

  // 监听 zoom 变化，同步到 3D 引擎
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.zoom(flipBook.zoom)
    }
  }, [flipBook.zoom])

  // 监听页码变化，执行翻页动画（带竞态防护）
  useEffect(() => {
    const engine = engineRef.current
    if (!engine || pages.length === 0) return
    if (flippingRef.current) return

    const currentEnginePage = engine.getCurrentPage()
    if (flipBook.currentPage !== currentEnginePage && !engine.getIsAnimating()) {
      flippingRef.current = true
      setIsFlipping(true)
      engine.flipTo(flipBook.currentPage - 1).then(() => {
        flippingRef.current = false
        setIsFlipping(false)
      }).catch(() => {
        flippingRef.current = false
        setIsFlipping(false)
      })
    }
  }, [flipBook.currentPage, pages.length, setIsFlipping])

  // 键盘快捷键
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (flipBook.isFlipping) return

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          e.preventDefault()
          nextPage()
          break
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault()
          prevPage()
          break
        case 'Home':
          e.preventDefault()
          goToPage(1)
          break
        case 'End':
          e.preventDefault()
          goToPage(flipBook.totalPages)
          break
      }
    },
    [flipBook.isFlipping, flipBook.totalPages, goToPage, nextPage, prevPage]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* 3D 渲染容器 */}
      <div
        ref={containerRef}
        className={cn(
          'w-full h-full',
          'cursor-grab active:cursor-grabbing'
        )}
        style={{ touchAction: 'none' }}
      />

      {/* 左右翻页按钮（悬浮） */}
      <FlipButton direction="left" onClick={prevPage} disabled={flipBook.currentPage <= 1 || flipBook.isFlipping} aria-label="上一页" />
      <FlipButton direction="right" onClick={nextPage} disabled={flipBook.currentPage >= flipBook.totalPages || flipBook.isFlipping} aria-label="下一页" />

      {/* 页码指示器 */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full glass-panel text-xs text-white/50 pointer-events-none">
        第 {flipBook.currentPage} 页 / 共 {flipBook.totalPages} 页
      </div>

      {/* 当前模式标签 */}
      <div className="absolute top-4 right-4 px-3 py-1 rounded-full glass-panel text-[10px] text-white/30 uppercase tracking-wider">
        {flipBook.viewMode === 'double' ? '双页模式' : flipBook.viewMode === 'single' ? '单页模式' : '连续滚动'}
      </div>
    </div>
  )
}

function FlipButton({
  direction,
  onClick,
  disabled,
  'aria-label': ariaLabel,
}: {
  direction: 'left' | 'right'
  onClick: () => void
  disabled: boolean
  'aria-label'?: string
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'absolute top-1/2 -translate-y-1/2',
        'w-12 h-24 flex items-center justify-center',
        'glass-panel rounded-lg',
        'text-white/40 hover:text-white hover:bg-white/10',
        'transition-all duration-200',
        'disabled:opacity-0 disabled:pointer-events-none',
        direction === 'left' ? 'left-4' : 'right-4'
      )}
    >
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        {direction === 'left' ? (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        )}
      </svg>
    </button>
  )
}
