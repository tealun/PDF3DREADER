import { useCallback, useEffect, useRef } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Layout } from '@/components/layout/Layout'
import { FlipBookViewer } from '@/components/viewer/FlipBookViewer'
import { FileUpload } from '@/components/viewer/FileUpload'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { generateMockPages } from '@/utils/mockData'
import { pdfService } from '@/services/pdfService'
import type { PageData } from '@/types'

function App() {
  const { pdfDocument, flipBook, setPDFDocument, setPages, setLoading, setLoadProgress, goToPage, addToast } =
    useAppStore()

  // 记录 URL 中指定的初始页码，PDF 加载完后跳转一次
  const initialPageRef = useRef(1)

  // ── 核心加载函数（File 对象 或 URL 字符串均可）──────────────────────────────
  const loadPDFSource = useCallback(
    async (source: File | string) => {
      setLoading(true)
      setLoadProgress(0)
      try {
        const doc = await pdfService.loadPDF(source)
        setPDFDocument(doc)
        setLoadProgress(10)

        const rendered = await pdfService.renderAllPages((current, total) => {
          setLoadProgress(10 + Math.round((current / total) * 88))
        })

        const pages: PageData[] = rendered.map((rp) => ({
          id: `page_${rp.pageNumber}`,
          pageNumber: rp.pageNumber,
          imageUrl: rp.imageUrl,
          thumbnailUrl: rp.imageUrl,
          width: rp.width,
          height: rp.height,
          textContent: rp.textContent.map((t) => t.str).join(' '),
        }))

        setPages(pages)
        setLoadProgress(100)

        // 跳转到 URL 指定的初始页
        if (initialPageRef.current > 1) {
          goToPage(Math.min(initialPageRef.current, doc.numPages))
        }
      } catch (err) {
        console.error('PDF 加载失败', err)
        const message = err instanceof Error ? err.message : 'PDF 加载失败，请检查文件路径或文件是否损坏'
        addToast({ type: 'error', message })
      } finally {
        setLoading(false)
      }
    },
    [setPDFDocument, setPages, setLoading, setLoadProgress, goToPage, addToast]
  )

  // ── URL 参数自动加载 ──────────────────────────────────────────────────────────
  // 支持：
  //   ?pdf=catalog.pdf          → 加载 public/catalog.pdf
  //   ?pdf=/files/manual.pdf    → 加载绝对路径
  //   ?pdf=https://...          → 加载远程 PDF（需服务器支持 CORS）
  //   &page=5                   → 直接跳转到第 5 页（可用于分享某页链接）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const pdfParam = params.get('pdf')
    if (!pdfParam) return

    const pageParam = parseInt(params.get('page') ?? '1', 10)
    initialPageRef.current = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam

    const url = pdfParam.startsWith('http') || pdfParam.startsWith('/')
      ? pdfParam
      : `/${pdfParam}`

    loadPDFSource(url)
  }, [loadPDFSource])

  // ── 翻页时同步更新 URL（replaceState，不产生历史记录） ─────────────────────
  useEffect(() => {
    if (!pdfDocument) return
    const params = new URLSearchParams(window.location.search)
    // 只在 URL 已有 ?pdf= 时更新（避免污染无参数的访问）
    if (!params.get('pdf')) return
    params.set('page', String(flipBook.currentPage))
    window.history.replaceState(null, '', `?${params.toString()}`)
  }, [pdfDocument, flipBook.currentPage])

  // ── 内置示例 ──────────────────────────────────────────────────────────────────
  const loadDemo = useCallback(async () => {
    setLoading(true)
    for (let i = 0; i <= 100; i += 10) {
      setLoadProgress(i)
      await new Promise((r) => setTimeout(r, 60))
    }

    const mockPages = generateMockPages(24)
    setPages(mockPages)
    setPDFDocument({
      numPages: 24,
      metadata: {
        title: '3D PDF 智能阅览器 · 示例目录',
        author: 'Demo Company',
        creationDate: new Date(),
      },
      outline: [
        { title: '第一章：产品介绍', page: 1 },
        {
          title: '第二章：技术规格',
          page: 5,
          children: [
            { title: '2.1 基本参数', page: 5 },
            { title: '2.2 性能指标', page: 8 },
          ],
        },
        { title: '第三章：应用场景', page: 12 },
        { title: '第四章：订购信息', page: 18 },
        { title: '附录', page: 22 },
      ],
      fileName: 'demo-catalog.pdf',
    })
    setLoading(false)
  }, [setPDFDocument, setPages, setLoading, setLoadProgress])

  return (
    <ErrorBoundary>
      <Layout>
        {pdfDocument === null ? (
          <FileUpload
            onFileSelected={loadPDFSource}
            onLoadDemo={loadDemo}
            onValidationError={(message) => addToast({ type: 'error', message })}
          />
        ) : (
          <FlipBookViewer />
        )}
      </Layout>
    </ErrorBoundary>
  )
}

export default App
