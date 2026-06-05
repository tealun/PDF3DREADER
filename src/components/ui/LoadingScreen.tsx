import { BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingScreenProps {
  progress: number
}

export function LoadingScreen({ progress }: LoadingScreenProps) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0F172A]">
      {/* 背景动画 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Logo 动画 */}
      <div className="relative mb-8">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-2xl shadow-orange-500/30 animate-bounce">
          <BookOpen className="w-10 h-10 text-white" />
        </div>
        <div className="absolute -inset-2 rounded-2xl border-2 border-orange-500/20 animate-ping" />
      </div>

      {/* 标题 */}
      <h2 className="text-2xl font-bold text-white mb-2">3D PDF 智能阅览器</h2>
      <p className="text-sm text-white/40 mb-8">正在加载文档资源...</p>

      {/* 进度条 */}
      <div className="w-64">
        <div className="flex justify-between text-xs text-white/40 mb-2">
          <span>加载中</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300 ease-out',
              'bg-gradient-to-r from-orange-500 to-red-500'
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 提示文字 */}
      <p className="mt-6 text-[10px] text-white/20">
        首次加载可能需要一些时间，请耐心等待
      </p>
    </div>
  )
}
