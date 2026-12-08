import { describe, expect, it } from 'vitest'
import { PDF_LIMITS, validatePDFFile, validatePDFPageCount } from './pdfLimits'

describe('PDF resource limits', () => {
  it('accepts a PDF within the file limit', () => {
    expect(validatePDFFile({ name: 'catalog.pdf', type: 'application/pdf', size: 1024 })).toBeNull()
  })

  it('rejects non-PDF input', () => {
    expect(validatePDFFile({ name: 'catalog.txt', type: 'text/plain', size: 1024 })).toBe('请选择 PDF 文件')
  })

  it('rejects a PDF larger than 50 MB', () => {
    expect(validatePDFFile({
      name: 'large.pdf',
      type: 'application/pdf',
      size: PDF_LIMITS.maxFileBytes + 1,
    })).toBe('PDF 文件不能超过 50 MB')
  })

  it('rejects empty and over-limit documents', () => {
    expect(validatePDFPageCount(0)).toBe('PDF 没有可读取的页面')
    expect(validatePDFPageCount(PDF_LIMITS.maxPages + 1)).toBe(`PDF 页数不能超过 ${PDF_LIMITS.maxPages} 页`)
    expect(validatePDFPageCount(PDF_LIMITS.maxPages)).toBeNull()
  })
})
