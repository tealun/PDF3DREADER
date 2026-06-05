# PDF 渲染系统规格

> 描述 PDF 解析、渲染、文本提取的完整规格。
> 相关文档：[3D引擎规格](../00-core/00_05_3D_Engine_Spec.md) · [架构设计](../00-core/00_02_Architecture.md)

---

## 一、功能范围

| 功能 | 状态 | 说明 |
|------|------|------|
| PDF 文件解析 | ✅ 骨架实现 | pdfjs-dist getDocument |
| 页面渲染为 Canvas | ✅ 骨架实现 | page.render() |
| 文本内容提取 | ✅ 骨架实现 | page.getTextContent() |
| 元数据提取 | ✅ 骨架实现 | pdf.getMetadata() |
| 目录结构提取 | ✅ 骨架实现 | pdf.getOutline() |
| 批量页面渲染 | ✅ 骨架实现 | 带进度回调 |
| 缩略图生成 | ❌ 待实现 | 多分辨率 |
| OCR 识别 | ❌ 待实现 | Tesseract.js |
| Web Worker 解析 | ❌ 待实现 | 后台线程 |

---

## 二、核心服务接口

### 2.1 PDFProcessingService

```typescript
class PDFProcessingService {
  // 加载 PDF
  async loadPDF(source: string | File | ArrayBuffer): Promise<PDFDocument>

  // 渲染单页
  async renderPage(pageNumber: number, scale?: number): Promise<RenderedPage>

  // 批量渲染（带进度回调）
  async renderAllPages(
    onProgress?: (current: number, total: number) => void
  ): Promise<RenderedPage[]>

  // 提取所有文本（用于搜索索引）
  async extractAllText(): Promise<{ pageNumber: number; content: string }[]>

  // 释放资源
  destroy(): void
}
```

### 2.2 Worker 配置

```typescript
// 当前：使用 CDN worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`

// 生产环境建议：本地 worker 文件
// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'
```

---

## 三、渲染参数

| 参数 | 默认值 | 范围 | 说明 |
|------|-------|------|------|
| `scale` | 2.0 | 0.5 ~ 4.0 | 渲染缩放比，影响清晰度 |
| `format` | 'image/webp' | webp/png/jpeg | 输出图片格式 |
| `quality` | 0.9 | 0.1 ~ 1.0 | WebP/JPEG 质量 |

---

## 四、数据输出格式

### 4.1 RenderedPage

```typescript
interface RenderedPage {
  imageUrl: string       // data URL (webp)
  width: number          // 渲染后宽度
  height: number         // 渲染后高度
  pageNumber: number     // 1-based
  textContent: PDFTextItem[]
}
```

### 4.2 PDFTextItem

```typescript
interface PDFTextItem {
  str: string        // 文本内容
  dir: string        // 文字方向
  width: number      // 字符宽度
  height: number     // 字符高度
  transform: number[] // 变换矩阵 [a,b,c,d,e,f]
  fontName: string   // 字体名
  hasEOL: boolean    // 是否行尾
}
```

---

## 五、加载流程

```
用户上传 PDF 文件
    │
    ▼
loadPDF(file)
    │
    ├──→ pdfjsLib.getDocument() → PDFDocumentProxy
    │
    ├──→ extractMetadata() → PDFMetadata
    │
    ├──→ extractOutline() → PDFOutlineItem[]
    │
    └──→ 返回 PDFDocument { numPages, metadata, outline, fileName }
    │
    ▼
renderAllPages(onProgress)
    │
    ├──→ 循环每页
    │      ├──→ getPage(pageNumber)
    │      ├──→ getViewport({ scale })
    │      ├──→ 创建 Canvas
    │      ├──→ page.render({ canvasContext, viewport })
    │      ├──→ getTextContent()
    │      └──→ 返回 RenderedPage
    │
    └──→ 触发 onProgress(current, total)
    │
    ▼
返回 RenderedPage[]
```

---

## 六、错误处理

| 场景 | 错误 | 处理 |
|------|------|------|
| 文件格式错误 | `InvalidPDFException` | Toast 提示：「文件格式不支持」 |
| 文件损坏 | `MissingPDFException` | Toast 提示：「PDF 文件损坏」 |
| 页面渲染失败 | 单页错误 | 跳过该页，记录日志，继续渲染其他页 |
| Worker 加载失败 | 网络错误 | 降级为无 Worker 模式（性能下降） |
| 内存不足 | 大文件 | 分页加载，不全部缓存到内存 |

---

## 七、性能优化计划

| 优化项 | 优先级 | 方案 |
|--------|--------|------|
| Web Worker | P0 | PDF 解析在 worker 线程执行 |
| 虚拟渲染 | P0 | 只渲染可视区域页面 |
| 图片压缩 | P1 | WebP 格式，多分辨率（thumb/preview/hd） |
| 增量加载 | P1 | 先加载缩略图，再异步加载高清图 |
| Canvas 对象池 | P2 | 复用 Canvas 元素，减少创建开销 |
| 文本提取缓存 | P2 | IndexedDB 缓存已提取的文本 |
