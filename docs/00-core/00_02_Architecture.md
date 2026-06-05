# 技术架构设计

> 本文描述 3D PDF 智能阅览器的整体技术架构、数据流、模块依赖关系。
> 相关文档：[PRD](00_01_PRD.md) · [组件结构](00_03_Components.md) · [搭建指南](00_04_Setup_Guide.md)

---

## 一、技术栈总览

| 层级 | 技术选型 | 理由 |
|------|---------|------|
| **前端框架** | React 18 + TypeScript | 生态丰富、类型安全 |
| **3D 渲染** | Three.js + @react-three/fiber | 工业级 3D 库，React 友好 |
| **PDF 解析** | PDF.js (Mozilla) | 行业标准，功能完善 |
| **动画引擎** | GSAP + Framer Motion | 精细动画控制 + React 声明式动画 |
| **状态管理** | Zustand + Immer | 轻量、简洁、不可变更新 |
| **样式方案** | Tailwind CSS + shadcn/ui 风格 | 快速开发、组件丰富 |
| **图标系统** | Lucide React | 统一风格、可定制 |
| **构建工具** | Vite | 极速构建 |
| **全文搜索** | MiniSearch | 轻量级、客户端索引 |
| **部署** | Docker + Nginx（计划） | 容器化、高性能 |

---

## 二、系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                          客户端层                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   Web 应用   │  │  PWA 离线   │  │     移动端适配           │ │
│  │  (React 18) │  │   支持      │  │  (响应式 + 触摸手势)      │ │
│  └──────┬──────┘  └──────┬──────┘  └───────────┬─────────────┘ │
└─────────┼────────────────┼─────────────────────┼───────────────┘
          │                │                     │
          ▼                ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                        前端核心层                                │
│  ┌──────────────┐ ┌──────────────┐ ┌─────────────────────────┐ │
│  │   3D 渲染引擎 │ │   UI 组件库   │ │      状态管理            │ │
│  │  (Three.js)  │ │(Tailwind CSS)│ │    (Zustand)            │ │
│  │              │ │              │ │                         │ │
│  │ • 场景管理   │ │ • 工具栏     │ │ • 阅读状态              │ │
│  │ • 材质系统   │ │ • 侧边栏     │ │ • 搜索状态              │ │
│  │ • 光照系统   │ │ • 浮动菜单   │ │ • 导出状态              │ │
│  │ • 动画系统   │ │ • 模态框     │ │ • UI 主题状态           │ │
│  │ • 交互系统   │ │ • 提示通知   │ │                         │ │
│  └──────┬───────┘ └──────┬───────┘ └───────────┬─────────────┘ │
└─────────┼────────────────┼─────────────────────┼───────────────┘
          │                │                     │
          ▼                ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                       服务层 (可选后端)                          │
│  ┌──────────────────────────┐ ┌───────────────────────────────┐ │
│  │        PDF 处理服务       │ │        AI 服务 (可选)          │ │
│  │                          │ │                               │ │
│  │ • PDF 解析               │ │ • 语义搜索                    │ │
│  │ • 图片转换               │ │ • 摘要生成                    │ │
│  │ • OCR 识别               │ │ • 问答系统                    │ │
│  │ • 全文索引               │ │ • 翻译服务                    │ │
│  └───────────┬──────────────┘ └──────────────┬────────────────┘ │
└──────────────┼───────────────────────────────┼──────────────────┘
               │                               │
               ▼                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                        数据层                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      对象存储                                ││
│  │                                                             ││
│  │ • PDF 原始文件                                              ││
│  │ • 渲染页面图片（WebP，多分辨率）                             ││
│  │ • 导出文件（PDF / PNG）                                      ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## 三、核心数据流

### 3.1 PDF 加载流水线

```
用户上传/加载 PDF
    │
    ▼
┌─────────────────┐
│  PDF 处理流水线  │
│                 │
│  1. PDF 解析     │ ──→ 提取文本、元数据、目录结构
│  2. 图片渲染     │ ──→ 将每页渲染为高清图片
│  3. OCR 识别     │ ──→ 扫描页文字识别（可选）
│  4. 全文索引     │ ──→ 构建搜索索引
│  5. 缩略图生成   │ ──→ 生成各尺寸缩略图
└─────────────────┘
    │
    ▼
┌─────────────────┐
│   前端加载展示   │
│                 │
│  1. 加载目录     │
│  2. 懒加载图片   │ ←── 虚拟滚动，按需加载
│  3. 3D 渲染     │ ←── WebGL 场景构建
│  4. 交互响应     │ ←── 用户操作反馈
└─────────────────┘
```

### 3.2 翻页交互数据流

```
用户触发翻页（点击/拖拽/键盘/滚轮）
    │
    ▼
AppStore: 更新 currentPage
    │
    ▼
FlipBookViewer 监听 currentPage 变化
    │
    ▼
FlipBookEngine: 执行 GSAP 翻页动画
    │
    ▼
Three.js 场景更新 → 页面几何体旋转
    │
    ▼
动画完成 → FlipBookViewer 更新 isFlipping = false
    │
    ▼
历史记录写入 localStorage
```

---

## 四、模块依赖关系

```
App.tsx
├── Layout
│   ├── TopToolbar ──→ useAppStore (搜索/UI)
│   ├── Sidebar ──→ useAppStore (导航标签/用户数据)
│   │   ├── TocPanel
│   │   ├── ThumbnailsPanel
│   │   ├── SearchPanel
│   │   ├── AnnotationsPanel
│   │   ├── BookmarksPanel
│   │   └── HistoryPanel
│   ├── FlipBookViewer ──→ FlipBookEngine (Three.js)
│   │   └── 监听 currentPage 变化触发翻页
│   └── BottomToolbar ──→ useAppStore (翻页/缩放/收藏)
├── LoadingScreen
└── ToastContainer

Services（独立模块，无 React 依赖）
├── FlipBookEngine ──→ Three.js + GSAP
├── PDFProcessingService ──→ pdfjs-dist
├── SearchService ──→ MiniSearch
└── MockAIService ──→ 预留接口

Store
└── useAppStore ──→ Zustand + Immer
    ├── flipBook state
    ├── UI state
    └── user data state
```

---

## 五、关键类型定义

> 完整类型定义见 `src/types/index.ts`

### 5.1 3D 引擎类型

```typescript
interface Page3DConfig {
  pageWidth: number        // 400
  pageHeight: number       // 600
  pageThickness: number    // 2
  curlSegments: number     // 30
  shadowIntensity: number  // 0.3
  flipDuration: number     // 0.6 (秒)
  pageRigid: number        // 0.5
}

type ViewMode = 'double' | 'single' | 'scroll'
```

### 5.2 PDF 类型

```typescript
interface PDFDocument {
  numPages: number
  metadata: PDFMetadata
  outline: PDFOutlineItem[]
  fileName: string
}

interface RenderedPage {
  imageUrl: string
  width: number
  height: number
  pageNumber: number
  textContent: PDFTextItem[]
}
```

### 5.3 AI 服务接口

```typescript
interface AIService {
  semanticSearch(query: string, context: string[]): Promise<SearchResult[]>
  generateSummary(text: string, maxLength?: number): Promise<string>
  answerQuestion(question: string, context: string[]): Promise<{
    answer: string
    sources: { page: number; snippet: string }[]
  }>
  translate(text: string, targetLang: string): Promise<string>
}
```

---

## 六、性能优化策略

### 6.1 加载优化

| 策略 | 实现 | 状态 |
|------|------|------|
| 虚拟滚动 | 只渲染可视区域缩略图 | 待实现 |
| 图片懒加载 | 按需加载高清页面 | 待实现 |
| 图片预加载 | 预加载当前页前后各 5 页 | 待实现 |
| Web Worker | PDF 解析在后台线程 | 待实现 |
| Service Worker | 缓存静态资源 | 待实现 |
| 图片压缩 | WebP 格式，多分辨率 | 待实现 |
| 代码分割 | 路由级懒加载 | 骨架已预留 |

### 6.2 渲染优化

| 策略 | 实现 | 状态 |
|------|------|------|
| LOD | 细节层次 | 待实现 |
| Frustum Culling | 视锥剔除 | 待实现 |
| 纹理压缩 | GPU 纹理压缩 | 待实现 |
| 对象池 | 复用 3D 对象 | 骨架已预留 |
| RequestAnimationFrame | 平滑动画 | ✅ 已实现 |

---

## 七、文件组织规范

```
src/
├── components/
│   ├── layout/          # 布局组件
│   │   ├── Layout.tsx
│   │   ├── TopToolbar.tsx
│   │   ├── Sidebar.tsx
│   │   └── BottomToolbar.tsx
│   ├── viewer/          # 3D 阅览器
│   │   └── FlipBookViewer.tsx
│   └── ui/              # 基础 UI 组件
│       ├── LoadingScreen.tsx
│       └── ToastContainer.tsx
├── services/            # 核心服务（无 React 依赖）
│   ├── flipbookEngine.ts
│   ├── pdfService.ts
│   ├── searchService.ts
│   └── aiService.ts
├── store/               # 状态管理
│   └── useAppStore.ts
├── types/               # TypeScript 类型
│   └── index.ts
├── hooks/               # 自定义 Hooks（预留）
├── utils/               # 工具函数
│   ├── mockData.ts
│   └── ...
└── lib/                 # 通用库
    └── utils.ts
```
