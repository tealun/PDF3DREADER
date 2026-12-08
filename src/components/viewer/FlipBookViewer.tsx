import { useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { FlipBookEngine } from '@/services/flipbookEngine'
import { cn } from '@/lib/utils'

export function FlipBookViewer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<FlipBookEngine | null>(null)
  const pendingFlipRef = useRef(false)
  const currentPageRef = useRef(1)

  const {
    pages,
    flipBook,
    goToPage,
    nextPage,
    prevPage,
    setIsFlipping,
  } = useAppStore()
  currentPageRef.current = flipBook.currentPage

  // 初始化引擎
  useEffect(() => {
    if (!containerRef.current || engineRef.current) return

    const engine = new FlipBookEngine(
      containerRef.current,
      {
        pageWidth: 400,
        pageHeight: 580,
        curlSegments: 28,
        flipDuration: 0.65,
        pageThickness: 2,
        shadowIntensity: 0.3,
        pageRigid: 0.5,
      },
      // 拖拽翻页完成后同步 store
      (page) => {
        goToPage(page)
        setIsFlipping(false)
        pendingFlipRef.current = false
      }
    )

    engineRef.current = engine

    return () => {
      engine.destroy()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 加载页面数据
  useEffect(() => {
    if (engineRef.current && pages.length > 0) {
      engineRef.current.loadPages(pages)
    }
  }, [pages])

  // 监听 zoom 变化
  useEffect(() => {
    engineRef.current?.zoom(flipBook.zoom)
  }, [flipBook.zoom])

  // 单页/双页使用不同布局与页码模型。
  useEffect(() => {
    engineRef.current?.setViewMode(flipBook.viewMode, currentPageRef.current - 1)
  }, [flipBook.viewMode])

  // 监听页码变化，触发程序翻页
  useEffect(() => {
    const engine = engineRef.current
    if (!engine || pages.length === 0 || pendingFlipRef.current) return

    if (!engine.isPageVisible(flipBook.currentPage - 1) && !engine.getIsAnimating()) {
      pendingFlipRef.current = true
      setIsFlipping(true)
      engine.flipTo(flipBook.currentPage - 1).then(() => {
        pendingFlipRef.current = false
        setIsFlipping(false)
      }).catch(() => {
        pendingFlipRef.current = false
        setIsFlipping(false)
      })
    }
  }, [flipBook.currentPage, flipBook.viewMode, pages.length, setIsFlipping])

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
        className="w-full h-full"
        style={{ touchAction: 'none' }}
      />

      {/* 左右翻页箭头（悬浮） */}
      <FlipButton
        direction="left"
        onClick={prevPage}
        disabled={flipBook.currentPage <= 1 || flipBook.isFlipping}
        aria-label="上一页"
      />
      <FlipButton
        direction="right"
        onClick={nextPage}
        disabled={flipBook.currentPage >= flipBook.totalPages || flipBook.isFlipping}
        aria-label="下一页"
      />

      {/* 页码指示器 */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full glass-panel text-xs text-white/40 pointer-events-none select-none">
        {flipBook.currentPage} / {flipBook.totalPages}
      </div>
    </div>
  )
}

function FlipButton({
  direction,
  onClick,
  disabled,
  'aria-label': label,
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
      aria-label={label}
      className={cn(
        'absolute top-1/2 -translate-y-1/2',
        'w-10 h-20 flex items-center justify-center',
        'rounded-lg glass-panel',
        'text-white/30 hover:text-white/80 hover:bg-white/8',
        'transition-all duration-200',
        'disabled:opacity-0 disabled:pointer-events-none',
        direction === 'left' ? 'left-3' : 'right-3'
      )}
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {direction === 'left' ? (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        )}
      </svg>
    </button>
  )
}
