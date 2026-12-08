import { useCallback, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { validatePDFFile } from '@/config/pdfLimits'

interface FileUploadProps {
  onFileSelected: (file: File) => void
  onLoadDemo: () => void
  onValidationError: (message: string) => void
}

export function FileUpload({ onFileSelected, onLoadDemo, onValidationError }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = useCallback(
    (file: File) => {
      const validationError = validatePDFFile(file)
      if (validationError) return onValidationError(validationError)
      onFileSelected(file)
    },
    [onFileSelected, onValidationError]
  )

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const onDragLeave = () => setIsDragging(false)

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center z-30 bg-gradient-to-br from-[#0F172A] via-[#0d1a2e] to-[#0F172A]">
      {/* 背景光晕 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/8 rounded-full blur-3xl" />
      </div>

      <div className="relative flex flex-col items-center gap-8 px-6 w-full max-w-lg">
        {/* Logo / 标题 */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-2xl shadow-orange-500/30 mb-4">
            <span className="text-white font-black text-2xl">3D</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">3D PDF 智能阅览器</h1>
          <p className="text-sm text-white/40">上传 PDF，立即开始沉浸式 3D 阅读</p>
        </div>

        {/* 拖拽区域 */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'w-full rounded-2xl border-2 border-dashed p-10',
            'flex flex-col items-center gap-4 cursor-pointer',
            'transition-all duration-200',
            isDragging
              ? 'border-orange-400/60 bg-orange-500/10 scale-[1.01]'
              : 'border-white/15 bg-white/3 hover:border-orange-500/40 hover:bg-white/5'
          )}
        >
          {/* 图标 */}
          <div className={cn(
            'w-16 h-16 rounded-xl flex items-center justify-center transition-colors',
            isDragging ? 'bg-orange-500/20' : 'bg-white/5'
          )}>
            <svg
              className={cn('w-8 h-8 transition-colors', isDragging ? 'text-orange-400' : 'text-white/30')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>

          <div className="text-center">
            <p className="text-white/70 font-medium mb-1">
              {isDragging ? '松开以上传' : '拖放 PDF 文件到这里'}
            </p>
            <p className="text-white/30 text-sm">或点击选择文件</p>
          </div>

          <div className="flex items-center gap-3 text-xs text-white/20">
            <span>支持格式：PDF</span>
            <span>·</span>
            <span>最大 50 MB / 200 页</span>
          </div>
        </div>

        {/* 分割线 */}
        <div className="flex items-center gap-3 w-full">
          <div className="flex-1 h-px bg-white/8" />
          <span className="text-xs text-white/25">或</span>
          <div className="flex-1 h-px bg-white/8" />
        </div>

        {/* 加载示例 */}
        <button
          onClick={onLoadDemo}
          className={cn(
            'w-full h-11 rounded-xl',
            'bg-white/6 hover:bg-white/10 border border-white/10 hover:border-white/20',
            'text-sm text-white/60 hover:text-white/90',
            'transition-all duration-200 active:scale-98'
          )}
        >
          查看内置示例（无需上传）
        </button>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={onInputChange}
          className="hidden"
        />
      </div>
    </div>
  )
}
