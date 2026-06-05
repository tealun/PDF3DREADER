import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { TopToolbar } from './TopToolbar'
import { Sidebar } from './Sidebar'
import { BottomToolbar } from './BottomToolbar'
import { LoadingScreen } from '../ui/LoadingScreen'
import { ToastContainer } from '../ui/ToastContainer'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const { isLoading, loadProgress, isFullscreen } = useAppStore()

  // 全屏状态变化时同步到 DOM（副作用放在组件层，不在 Store 中）
  useEffect(() => {
    if (isFullscreen) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    }
  }, [isFullscreen])

  return (
    <div
      className={`relative flex flex-col h-screen w-screen overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* 动态背景装饰 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-radial from-orange-500/5 via-transparent to-transparent rounded-full blur-3xl animate-gradient" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-radial from-blue-500/5 via-transparent to-transparent rounded-full blur-3xl animate-gradient" />
      </div>

      {/* 加载画面 */}
      {isLoading && <LoadingScreen progress={loadProgress} />}

      {/* 顶部工具栏 */}
      <TopToolbar />

      {/* 主内容区域 */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 relative flex flex-col overflow-hidden">
          {/* 3D 阅览器视图 */}
          <div className="flex-1 relative">{children}</div>
          {/* 底部控制栏 */}
          <BottomToolbar />
        </main>
      </div>

      {/* Toast 通知 */}
      <ToastContainer />
    </div>
  )
}
