import type { PageData, PDFOutlineItem } from '@/types'

/**
 * 生成模拟页面数据
 * 在没有真实 PDF 时使用彩色占位图
 */
export function generateMockPages(count: number): PageData[] {
  return Array.from({ length: count }, (_, i) => {
    const pageNumber = i + 1
    const hue = (i / count) * 360
    
    // 生成彩色 SVG 占位图
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="400" height="600">
        <defs>
          <linearGradient id="g${i}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:hsl(${hue},70%,20%)"/>
            <stop offset="100%" style="stop-color:hsl(${(hue + 40) % 360},70%,10%)"/>
          </linearGradient>
        </defs>
        <rect width="400" height="600" fill="url(#g${i})"/>
        <rect x="30" y="30" width="340" height="540" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" rx="8"/>
        <text x="200" y="280" font-family="system-ui" font-size="48" font-weight="bold" fill="rgba(255,255,255,0.9)" text-anchor="middle">${pageNumber}</text>
        <text x="200" y="340" font-family="system-ui" font-size="14" fill="rgba(255,255,255,0.5)" text-anchor="middle">示例页面 ${pageNumber} / ${count}</text>
        <rect x="50" y="400" width="300" height="8" rx="4" fill="rgba(255,255,255,0.1)"/>
        <rect x="50" y="420" width="250" height="8" rx="4" fill="rgba(255,255,255,0.08)"/>
        <rect x="50" y="440" width="280" height="8" rx="4" fill="rgba(255,255,255,0.06)"/>
        <rect x="50" y="100" width="120" height="120" rx="8" fill="rgba(255,255,255,0.05)"/>
        <rect x="200" y="100" width="150" height="20" rx="4" fill="rgba(255,255,255,0.1)"/>
        <rect x="200" y="140" width="100" height="12" rx="3" fill="rgba(255,255,255,0.06)"/>
        <rect x="200" y="164" width="130" height="12" rx="3" fill="rgba(255,255,255,0.06)"/>
        <rect x="200" y="188" width="80" height="12" rx="3" fill="rgba(255,255,255,0.06)"/>
      </svg>
    `.trim()

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const imageUrl = URL.createObjectURL(blob)

    // 返回 cleanup 函数以便组件卸载时释放
    return {
      id: `page_${pageNumber}`,
      pageNumber,
      imageUrl,
      thumbnailUrl: imageUrl,
      width: 400,
      height: 600,
      textContent: `这是第 ${pageNumber} 页的示例文本内容。在实际应用中，这里会包含从 PDF 提取的真实文本。`,
    }
  })
}

/**
 * 生成模拟目录
 */
export function generateMockOutline(): PDFOutlineItem[] {
  return [
    {
      title: '第一章：产品概览',
      page: 1,
      children: [
        { title: '1.1 品牌介绍', page: 1 },
        { title: '1.2 产品系列', page: 3 },
      ],
    },
    {
      title: '第二章：核心产品',
      page: 5,
      children: [
        { title: '2.1 精密测量工具', page: 5 },
        { title: '2.2 工业自动化设备', page: 8 },
        { title: '2.3 智能传感器', page: 11 },
      ],
    },
    {
      title: '第三章：技术规格',
      page: 14,
      children: [
        { title: '3.1 性能参数', page: 14 },
        { title: '3.2 尺寸图', page: 16 },
        { title: '3.3 电气规格', page: 18 },
      ],
    },
    {
      title: '第四章：应用案例',
      page: 20,
    },
    {
      title: '附录',
      page: 24,
      children: [
        { title: 'A. 订购代码', page: 24 },
        { title: 'B. 保修政策', page: 26 },
      ],
    },
  ]
}
