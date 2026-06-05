import * as pdfjsLib from 'pdfjs-dist'
import type {
  PDFDocument,
  PDFMetadata,
  PDFOutlineItem,
  RenderedPage,
  PDFTextItem,
} from '@/types'

// 配置 PDF.js worker
// 在生产环境中需要配置正确的 worker 路径
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

/**
 * PDF 处理服务
 * 负责 PDF 解析、页面渲染、文本提取等核心功能
 */
export class PDFProcessingService {
  private pdfDocument: pdfjsLib.PDFDocumentProxy | null = null

  /**
   * 加载 PDF 文件
   */
  async loadPDF(source: string | File | ArrayBuffer): Promise<PDFDocument> {
    let data: ArrayBuffer | string

    if (source instanceof File) {
      data = await source.arrayBuffer()
    } else if (typeof source === 'string') {
      data = source
    } else {
      data = source
    }

    this.pdfDocument = await pdfjsLib.getDocument(data).promise

    const metadata = await this.extractMetadata()
    const outline = await this.extractOutline()
    const fileName = source instanceof File ? source.name : 'document.pdf'

    return {
      numPages: this.pdfDocument.numPages,
      metadata,
      outline,
      fileName,
    }
  }

  /**
   * 提取 PDF 元数据
   */
  private async extractMetadata(): Promise<PDFMetadata> {
    if (!this.pdfDocument) throw new Error('PDF not loaded')

    try {
      const meta = await this.pdfDocument.getMetadata()
      const info = meta.info as Record<string, unknown>

      return {
        title: info?.Title as string | undefined,
        author: info?.Author as string | undefined,
        subject: info?.Subject as string | undefined,
        keywords: info?.Keywords as string | undefined,
        creator: info?.Creator as string | undefined,
        creationDate: info?.CreationDate ? new Date(info.CreationDate as string) : undefined,
        modificationDate: info?.ModDate ? new Date(info.ModDate as string) : undefined,
      }
    } catch {
      return {}
    }
  }

  /**
   * 提取 PDF 目录结构
   */
  private async extractOutline(): Promise<PDFOutlineItem[]> {
    if (!this.pdfDocument) throw new Error('PDF not loaded')

    try {
      const outline = await this.pdfDocument.getOutline()
      if (!outline) return []
      return this.parseOutline(outline)
    } catch {
      return []
    }
  }

  private parseOutline(items: pdfjsLib.OutlineNode[]): PDFOutlineItem[] {
    return items.map((item) => ({
      title: item.title,
      page: 1, // TODO: 从 dest 解析实际页码
      children: item.items ? this.parseOutline(item.items) : undefined,
    }))
  }

  /**
   * 渲染指定页面为图片
   */
  async renderPage(
    pageNumber: number,
    scale: number = 2
  ): Promise<RenderedPage> {
    if (!this.pdfDocument) throw new Error('PDF not loaded')

    const page = await this.pdfDocument.getPage(pageNumber)
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvasContext: ctx, viewport }).promise

    // 提取文本内容
    const textContent = await page.getTextContent()
    const textItems: PDFTextItem[] = textContent.items.map((item) => {
      const textItem = item as pdfjsLib.TextItem
      return {
        str: textItem.str,
        dir: textItem.dir,
        width: textItem.width,
        height: textItem.height,
        transform: textItem.transform,
        fontName: textItem.fontName,
        hasEOL: textItem.hasEOL,
      }
    })

    return {
      imageUrl: canvas.toDataURL('image/webp', 0.9),
      width: viewport.width,
      height: viewport.height,
      pageNumber,
      textContent: textItems,
    }
  }

  /**
   * 批量渲染页面（带进度回调）
   */
  async renderAllPages(
    onProgress?: (current: number, total: number) => void
  ): Promise<RenderedPage[]> {
    if (!this.pdfDocument) throw new Error('PDF not loaded')

    const pages: RenderedPage[] = []
    const total = this.pdfDocument.numPages

    for (let i = 1; i <= total; i++) {
      const page = await this.renderPage(i, 1.5)
      pages.push(page)
      onProgress?.(i, total)
    }

    return pages
  }

  /**
   * 获取所有页面的纯文本内容（用于搜索索引）
   */
  async extractAllText(): Promise<{ pageNumber: number; content: string }[]> {
    if (!this.pdfDocument) throw new Error('PDF not loaded')

    const results: { pageNumber: number; content: string }[] = []
    const total = this.pdfDocument.numPages

    for (let i = 1; i <= total; i++) {
      const page = await this.pdfDocument.getPage(i)
      const textContent = await page.getTextContent()
      const content = textContent.items
        .map((item) => (item as pdfjsLib.TextItem).str)
        .join(' ')
      results.push({ pageNumber: i, content })
    }

    return results
  }

  /**
   * 释放资源
   */
  destroy() {
    this.pdfDocument?.destroy()
    this.pdfDocument = null
  }
}

// 单例实例
export const pdfService = new PDFProcessingService()
