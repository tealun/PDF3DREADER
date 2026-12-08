export const PDF_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxPages: 200,
  maxRenderedPixels: 80_000_000,
  renderScale: 1.25,
  renderBatchSize: 4,
} as const

export function validatePDFFile(file: Pick<File, 'name' | 'size' | 'type'>): string | null {
  const isPDF = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPDF) return '请选择 PDF 文件'
  if (file.size > PDF_LIMITS.maxFileBytes) return 'PDF 文件不能超过 50 MB'
  return null
}

export function validatePDFPageCount(pageCount: number): string | null {
  if (pageCount < 1) return 'PDF 没有可读取的页面'
  if (pageCount > PDF_LIMITS.maxPages) return `PDF 页数不能超过 ${PDF_LIMITS.maxPages} 页`
  return null
}
