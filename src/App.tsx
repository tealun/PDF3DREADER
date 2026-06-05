import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Layout } from '@/components/layout/Layout'
import { FlipBookViewer } from '@/components/viewer/FlipBookViewer'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { generateMockPages } from '@/utils/mockData'
import { pdfService } from '@/services/pdfService'

function App() {
  const { setPDFDocument, setPages, setLoading, setLoadProgress } = useAppStore()

  useEffect(() => {
    // 初始化示例数据（实际项目中应加载真实 PDF）
    const initMockData = async () => {
      setLoading(true)

      // 模拟加载进度
      for (let i = 0; i <= 100; i += 10) {
        setLoadProgress(i)
        await new Promise((resolve) => setTimeout(resolve, 100))
      }

      // 生成模拟页面数据
      const mockPages = generateMockPages(20)
      setPages(mockPages)

      // 设置模拟 PDF 文档信息
      setPDFDocument({
        numPages: 20,
        metadata: {
          title: '3D PDF 智能阅览器 - 示例目录',
          author: 'Demo Company',
          creationDate: new Date(),
        },
        outline: [
          { title: '第一章：产品介绍', page: 1 },
          { title: '第二章：技术规格', page: 5, children: [
            { title: '2.1 基本参数', page: 5 },
            { title: '2.2 性能指标', page: 8 },
          ]},
          { title: '第三章：应用场景', page: 12 },
          { title: '第四章：订购信息', page: 16 },
          { title: '附录', page: 19 },
        ],
        fileName: 'demo-catalog.pdf',
      })

      setLoading(false)
    }

    initMockData()

    return () => {
      pdfService.destroy()
    }
  }, [setPDFDocument, setPages, setLoading, setLoadProgress])

  return (
    <ErrorBoundary>
      <Layout>
        <FlipBookViewer />
      </Layout>
    </ErrorBoundary>
  )
}

export default App
