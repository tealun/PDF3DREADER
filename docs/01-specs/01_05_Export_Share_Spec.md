# 导出与分享系统规格

> 描述打印、下载、分享、截图等输出功能的规格。
> 相关文档：[PRD](../00-core/00_01_PRD.md)

---

## 一、功能范围

| 功能 | 阶段 | 状态 | 说明 |
|------|------|------|------|
| PDF 下载 | P1 | ❌ 待实现 | 完整/选中页面 |
| 图片导出 | P1 | ❌ 待实现 | PNG/JPG，单页/批量 |
| 打印 | P1 | ❌ 待实现 | 自定义打印范围 |
| 链接分享 | P1 | ❌ 待实现 | 含页码参数 |
| 二维码分享 | P2 | ❌ 待实现 | 生成二维码图片 |
| 截图 | P1 | ❌ 待实现 | 当前视图截图 |
| 文本复制 | P1 | ❌ 待实现 | 选中文本复制 |
| PPT 导出 | P2 | ❌ 待实现 | 选中页面转幻灯片 |
| 邮件分享 | P2 | ❌ 待实现 | — |
| 嵌入代码 | P2 | ❌ 待实现 | 嵌入其他网站 |

---

## 二、导出格式

```typescript
type ExportFormat = 'pdf' | 'png' | 'jpg' | 'ppt'

interface ExportOptions {
  format: ExportFormat
  pages: number[] | 'all' | 'current'
  quality: 'low' | 'medium' | 'high'
}
```

---

## 三、分享链接规格

### 3.1 URL 格式

```
https://catalog.example.com/viewer?pdf={pdfId}&page={pageNumber}&zoom={zoom}
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `pdf` | string | PDF 文件 ID |
| `page` | number | 跳转页码 |
| `zoom` | number | 缩放比例 |
| `search` | string | 搜索关键词 |

### 3.2 二维码生成

```typescript
import QRCode from 'qrcode'

async function generateShareQR(url: string): Promise<string> {
  return await QRCode.toDataURL(url, {
    width: 256,
    margin: 2,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  })
}
```

---

## 四、截图实现

```typescript
function captureScreenshot(): string {
  const canvas = document.querySelector('canvas')
  if (!canvas) return ''
  return canvas.toDataURL('image/png')
}
```

---

## 五、打印实现

```typescript
function printPages(pages: number[]) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  printWindow.document.write('<html><head><title>打印</title></head><body>')
  pages.forEach(pageNum => {
    const imgUrl = getPageImageUrl(pageNum)
    printWindow.document.write(`<img src="${imgUrl}" style="width:100%;page-break-after:always;" />`)
  })
  printWindow.document.write('</body></html>')
  printWindow.document.close()
  printWindow.print()
}
```
