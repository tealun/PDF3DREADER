# PDF 接入与性能整改指导方案

> 目标：将当前“拖入 PDF 后全量预渲染”的体验，整改为“本地文件即开、服务器文件可直读、第三方站点可嵌入调用”的 PDF Viewer 服务能力。
>
> 相关代码：`src/App.tsx`、`src/services/pdfService.ts`、`src/components/viewer/FileUpload.tsx`
> 相关文档：`docs/00-core/00_02_Architecture.md`、`docs/01-specs/01_01_PDF_Rendering_Spec.md`、`docs/88-planning/88_02_Development_Roadmap.md`

---

## 一、问题判断

当前本地电脑拖入 PDF 时，文件并没有上传到服务器，但体验仍然慢。根因是前端在进入阅读器前执行了全量本地预处理：

```text
拖入 PDF
  -> File.arrayBuffer()
  -> PDF.js 解析文档
  -> renderAllPages()
  -> 每页渲染为 canvas
  -> 每页转为 base64 dataURL
  -> 全部页面写入 Zustand 状态
  -> 进度条完成后才展示阅读器
```

这会造成三个直接问题：

- 首屏慢：必须等待大量页面渲染完成。
- 内存高：base64 dataURL 比二进制图片更膨胀，且全部长期保存在前端状态中。
- 大文件不可控：页数、图片复杂度、渲染 scale 增长后，主线程、内存、GPU 纹理都会被同时压垮。

因此，本轮整改的核心不是“去掉上传”，而是将加载模型从 **全量预渲染** 改为 **按需渲染 + 小窗口缓存 + 可释放资源**。

---

## 二、整改目标

### 2.1 用户体验目标

| 场景 | 当前体验 | 目标体验 |
|---|---|---|
| 本地电脑拖入 PDF | 等待全量进度条 | 解析元数据后立即进入阅读器 |
| 翻到新页面 | 已预渲染但首屏慢 | 当前页按需渲染，邻近页后台预取 |
| 大 PDF | 内存持续增长 | 缓存窗口外页面自动释放 |
| 服务器本地 PDF | 依赖 URL/CORS | 通过 documentId 和后端 Range stream 读取 |
| 第三方站点 PDF | 容易下载或跨域失败 | 通过 iframe、链接或 JS SDK 打开 viewer |

### 2.2 技术目标

- 不再在首屏调用 `renderAllPages()`。
- 阅读器启动只依赖 PDF 元数据、页数、目录和当前页。
- 页面渲染改为 `renderPage(pageNumber)` 按需触发。
- 缓存层只保留当前页附近的小窗口，例如 `currentPage - 2` 到 `currentPage + 4`。
- 离开缓存窗口的页面必须释放图片 URL、canvas、PDF page proxy、Three.js texture。
- 高清页图与缩略图分离，缩略图使用低 scale 渲染。
- 本地电脑文件不上传服务器也能即开。
- 服务器本地文件、S3/OSS/R2 文件通过统一 Document API 暴露给 viewer。
- 支持第三方站点以链接、iframe、JS SDK、API 注册四种方式集成。

---

## 三、目标架构

```text
文件来源
  - 用户电脑本地文件
  - 服务器本地磁盘
  - S3/OSS/R2/MinIO
  - 第三方站点文件 URL
        |
        v
Document Access Layer
  - documentId
  - 权限校验
  - 签名 URL
  - Range stream
  - 元数据与缩略图任务
        |
        v
Viewer Core
  - PDF.js 按需读取
  - 当前页渲染
  - 邻近页预取
  - LRU 缓存释放
  - 3D/2D 阅读模式
        |
        v
Integration Layer
  - /viewer/:documentId
  - /embed/:documentId
  - ?pdf= 临时 URL
  - JS SDK
```

---

## 四、文件来源策略

### 4.1 用户电脑本地文件

浏览器不能直接读取用户电脑任意路径，例如 `C:\Users\...\a.pdf`。合法方式是用户主动授权：

- 拖拽文件到页面。
- `<input type="file">` 选择文件。
- File System Access API 选择文件或目录。

注意：这类方式不等于上传。只要不把文件发送到后端，就是浏览器本地读取和本地解析。

整改要求：

- 本地文件加载后只创建 PDF.js document，不全量渲染页面。
- 文件对象或 ArrayBuffer 只作为 PDF.js 数据源，页面内容按需读取。
- 页面缓存需要可释放，避免大 PDF 长时间占用内存。

### 4.2 服务器本地文件

服务器磁盘文件可以不走上传，但不能让浏览器直接读服务器路径。应由后端映射为安全的 documentId：

```text
/data/pdfs/catalog.pdf
  -> doc_catalog_2026
  -> GET /api/documents/doc_catalog_2026/file
  -> GET /viewer/doc_catalog_2026
```

整改要求：

- 后端隐藏真实磁盘路径。
- 接口必须做权限校验。
- PDF 文件接口应支持 HTTP Range 请求。
- 前端只接收 documentId 或可访问 URL，不接收服务器真实路径。

### 4.3 对象存储文件

S3/OSS/R2/MinIO 等对象存储不应把永久访问密钥交给前端。

推荐方式：

- 私有桶：后端生成短期签名 URL，或由后端代理 Range stream。
- 公有文件：仍建议注册为 documentId，便于权限、审计、缓存、埋点统一。
- 大文件：优先验证 PDF.js 对 Range 请求的支持情况。

### 4.4 第三方站点文件

第三方站点可通过以下方式接入：

| 模式 | 示例 | 适用场景 |
|---|---|---|
| 跳转链接 | `/open?url=https://third.com/a.pdf` | 快速试用、低集成成本 |
| iframe | `/embed/doc_123?page=5` | 嵌入第三方业务页面 |
| JS SDK | `PDF3D.open({ documentId })` | 需要弹窗、事件回调、权限联动 |
| API 注册 | `POST /api/documents` | 企业系统、私有文件、长期管理 |

---

## 五、前端整改方案

### 5.1 废弃首屏全量渲染

当前 `src/App.tsx` 的加载流程中，`pdfService.loadPDF(source)` 后立即调用 `pdfService.renderAllPages()`。这是首屏慢和内存高的主要来源。

整改后流程：

```text
loadPDF(source)
  -> setPDFDocument(metadata)
  -> setViewerReady(true)
  -> render currentPage
  -> prefetch neighbor pages
```

验收标准：

- 拖入 300 页 PDF 时，不再出现从 1/300 跑到 300/300 的全量进度。
- 文档元数据完成后即可进入阅读器。
- 当前页 loading 可以存在，但不能阻塞整个 viewer。

### 5.2 新增页面渲染缓存

新增独立的页面缓存服务，避免把所有页面都写进全局状态。

建议接口：

```ts
interface PageRenderCache {
  get(pageNumber: number, quality: 'thumb' | 'preview' | 'hd'): Promise<RenderedPage>
  prefetch(centerPage: number): void
  releaseOutsideWindow(centerPage: number): void
  clear(): void
}
```

缓存窗口建议：

```text
当前页：currentPage
保留范围：currentPage - 2 到 currentPage + 4
缩略图：按需低清生成，可单独设置更大的缓存上限
```

### 5.3 替换 dataURL 长期存储

当前 `renderPage()` 使用 `canvas.toDataURL('image/webp', 0.9)`。这会生成 base64 字符串，体积大且容易被长期引用。

整改方向：

- 优先使用 `canvas.toBlob()` + `URL.createObjectURL(blob)`。
- 页面释放时调用 `URL.revokeObjectURL(url)`。
- Three.js texture 离开缓存窗口时调用 `texture.dispose()`。
- 不将高清页面图长期写入 Zustand。

### 5.4 主线程减压

当前 PDF 渲染和文本提取容易阻塞主线程。

整改方向：

- PDF.js worker 使用本地 worker 文件，避免 CDN 依赖。
- 当前页优先渲染，文本提取和缩略图生成异步后台执行。
- 搜索索引不要在首屏全量构建，改为后台增量构建。
- 对移动端默认降低 scale，并提供 2D 降级模式。

---

## 六、后端整改方案

### 6.1 Document API

建议新增后端文档访问层，即使第一阶段只是很薄的一层。

基础接口：

```text
POST /api/documents
  注册远程 URL、服务器文件或上传结果，返回 documentId

GET /api/documents/:id
  返回 metadata、页数、权限、可用能力

GET /api/documents/:id/file
  返回 PDF 文件流，支持 Range

GET /api/documents/:id/thumbs/:page
  可选，返回服务端预生成缩略图
```

### 6.2 文件权限原则

- 前端永远不接触服务器真实路径。
- 私有文件必须验证用户或租户权限。
- 签名 URL 必须短期有效。
- 第三方嵌入场景需要区分 public、token、session 三种访问级别。
- 日志中不要记录完整私密文件 URL、签名参数或用户本地路径。

### 6.3 Range stream 要求

大 PDF 必须支持 Range，否则 PDF.js 可能退化为全量下载。

验收标准：

- 响应 `Accept-Ranges: bytes`。
- 支持 `Range: bytes=start-end`。
- 返回 `206 Partial Content`。
- 返回正确 `Content-Range`、`Content-Length`、`Content-Type: application/pdf`。

---

## 七、第三方集成方案

### 7.1 链接模式

```text
https://viewer.example.com/open?url=https%3A%2F%2Fthird.example.com%2Fa.pdf&page=5
```

优点：接入最快。

限制：受目标文件 CORS、鉴权、防盗链影响。生产环境不应长期依赖裸 URL。

### 7.2 iframe 模式

```html
<iframe
  src="https://viewer.example.com/embed/doc_123?page=5&mode=compact"
  allow="fullscreen"
></iframe>
```

要求：

- 提供 compact UI。
- 支持 `postMessage` 通信。
- 支持页面变化、加载完成、错误、搜索跳转等事件。
- 明确 `X-Frame-Options` 和 CSP `frame-ancestors` 策略。

### 7.3 JS SDK 模式

```ts
PDF3D.open({
  documentId: 'doc_123',
  page: 5,
  mode: 'modal',
  theme: 'light',
})
```

适用于需要弹窗、鉴权联动、事件回调的第三方业务系统。

### 7.4 API 注册模式

```text
POST /api/documents
{
  "sourceType": "remote_url",
  "url": "https://third.example.com/files/a.pdf",
  "access": "token"
}
```

适用于企业系统长期接入，也是最可控的生产方案。

---

## 八、实施路线

### M0：验证关键事实

目标：证明整改方向可行，避免继续在错误加载模型上扩展功能。

任务：

- 用现有代码测量 50/300/1000 页 PDF 的首屏时间和内存增长。
- 验证 `loadPDF()` 后不调用 `renderAllPages()` 是否能快速拿到页数和目录。
- 验证单页 `renderPage()` 的平均耗时和内存释放方式。
- 搭建最小 Range stream 服务，验证 PDF.js 读取服务器本地 PDF。
- 验证 iframe 嵌入时的基本 CSP、跨域和消息通信。

通过标准：

- 本地 300 页 PDF 可在解析元数据后进入 viewer。
- 当前页渲染与邻近页预取可独立运行。
- 缓存窗口外页面可观察到释放行为。
- 服务器本地 PDF 可通过 documentId 打开。

### M1：阅读器按需渲染骨架

任务：

- 移除首屏 `renderAllPages()` 依赖。
- 实现 PageRenderCache。
- 实现当前页 loading 状态。
- 实现邻近页预取。
- 实现缓存窗口释放。
- 缩略图改为低清独立生成。

通过标准：

- 用户拖入本地 PDF 后不需要等待全量进度条。
- 翻页时只渲染必要页面。
- 大 PDF 长时间翻阅后内存不会持续单调上升。

### M2：服务器文件与对象存储接入

任务：

- 新增 Document API。
- 支持服务器本地文件注册。
- 支持对象存储签名访问或代理流。
- 支持 `/viewer/:documentId`。
- 支持 `/embed/:documentId`。

通过标准：

- 服务器磁盘 PDF 不上传也能浏览。
- S3/OSS/R2 文件可通过 documentId 浏览。
- 私有文件不会暴露真实路径和永久密钥。

### M3：第三方站点集成

任务：

- 实现 iframe compact viewer。
- 实现 JS SDK。
- 实现 `postMessage` 事件协议。
- 提供接入文档和示例页面。
- 增加访问控制、域名白名单、审计日志。

通过标准：

- 第三方页面点击 PDF 可打开 viewer 而非下载。
- 第三方可接收页码变化、加载完成、错误事件。
- 私有文档在未授权场景下不可被跨站读取。

---

## 九、决策、假设与待验证

### 9.1 Decisions

- 阅读器核心加载模型改为按需渲染，不再首屏全量预渲染。
- 用户电脑本地文件保持浏览器本地解析，不默认上传服务器。
- 服务器本地文件和对象存储文件统一抽象为 documentId。
- 第三方集成优先支持链接、iframe、JS SDK、API 注册四种模式。
- 生产环境不依赖裸服务器路径或永久对象存储 URL。

### 9.2 Assumptions

- 首要优化目标是首屏可进入阅读器，而不是提前完成全文搜索或全部缩略图。
- 大文件阅读允许当前页短暂 loading，但不允许全局阻塞。
- 移动端可以在性能不足时降级为 2D 或低 scale 渲染。
- 后续会存在后端服务，用于文件权限、Range stream、对象存储签名和第三方接入。

### 9.3 To Verify

| 待验证项 | 证据格式 | 阶段 |
|---|---|---|
| PDF.js 在本地 File 数据源下的元数据解析耗时 | 控制台计时 + 50/300/1000 页样本 | M0 |
| 单页渲染和释放后的内存变化 | Chrome Performance/Memory 截图 | M0 |
| Range stream 是否被 PDF.js 使用 | 后端访问日志 + Network 206 响应 | M0 |
| iframe 嵌入限制 | 示例页面 + CSP 配置记录 | M0 |
| Blob URL 相比 dataURL 的内存收益 | 同文件 A/B 测试记录 | M1 |
| 对象存储签名 URL 是否支持 Range | Network 206 响应 + 存储服务配置 | M2 |

---

## 十、验收门槛

### 性能门槛

- 300 页 PDF 拖入后，不等待全量页面渲染即可进入 viewer。
- 当前页首次渲染目标小于 2 秒，复杂页面允许显示页内 loading。
- 页面缓存窗口外资源释放后，内存不应随翻页次数持续线性增长。
- 缩略图生成不得阻塞当前页阅读。

### 架构门槛

- 页面图像缓存不作为全量数组写入 Zustand。
- 高清页图、缩略图、文本索引拥有独立生命周期。
- 本地文件、服务器文件、对象存储文件有统一的 source/document 抽象。
- 后端文件接口支持 Range。
- 第三方嵌入路径和普通 viewer 路径分离。

### 安全门槛

- 不允许前端传入任意服务器磁盘路径直接读取。
- 不允许在前端暴露对象存储永久密钥。
- 不允许第三方 iframe 绕过文档权限。
- 日志不记录私密签名 URL、用户本地路径或敏感 token。

---

## 十一、下一步建议

优先启动 M0/M1，而不是先扩展 AI、搜索、标注等增强能力。当前最需要修正的是底层加载模型；如果继续基于 `renderAllPages()` 增加功能，后续每个功能都会放大首屏慢和内存高的问题。

建议下一张开发任务卡：

```text
任务：将 PDF 加载从全量预渲染改为按需渲染

范围：
- 修改 src/App.tsx，loadPDF 后立即进入 viewer
- 新增页面渲染缓存服务
- 当前页按需 renderPage
- 邻近页预取
- 缓存窗口外释放资源
- 保留 demo 模式但不影响真实 PDF 流程

验收：
- 拖入大 PDF 不再等待全量进度条
- 翻页可触发按需渲染
- 内存不会随页数一次性膨胀
```
