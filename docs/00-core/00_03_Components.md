# 组件结构与状态管理

> 本文描述 UI 组件树、状态管理设计、以及组件间通信方式。
> 相关文档：[PRD](00_01_PRD.md) · [架构设计](00_02_Architecture.md)

---

## 一、组件树

```
<App>
  └── <Layout>
        ├── <TopToolbar>          [固定顶部]
        ├── <div className="flex">
        │     ├── <Sidebar>       [左侧，可收起]
        │     │     ├── <nav>     [Tab 图标栏，6个]
        │     │     └── <div>     [内容面板]
        │     │           ├── <TocPanel>         (目录)
        │     │           ├── <ThumbnailsPanel>  (缩略图)
        │     │           ├── <SearchPanel>      (搜索)
        │     │           ├── <AnnotationsPanel> (便签)
        │     │           ├── <BookmarksPanel>   (收藏)
        │     │           └── <HistoryPanel>     (历史)
        │     └── <main>
        │           ├── <FlipBookViewer>  [3D 场景容器]
        │           │     ├── <div ref={containerRef}>  [Three.js Canvas]
        │           │     ├── <FlipButton left />       [悬浮左箭头]
        │           │     ├── <FlipButton right />      [悬浮右箭头]
        │           │     └── <PageIndicator />         [页码指示器]
        │           └── <BottomToolbar>   [固定底部]
        ├── <LoadingScreen>       [全屏加载层，z-50]
        └── <ToastContainer>      [固定右上角，z-100]
```

---

## 二、状态管理设计

### 2.1 Zustand Store 结构

```typescript
interface AppState {
  // === PDF 文档 ===
  pdfDocument: PDFDocument | null
  pages: PageData[]
  isLoading: boolean
  loadProgress: number

  // === 阅读状态 ===
  flipBook: {
    currentPage: number      // 1-based
    totalPages: number
    isFlipping: boolean
    viewMode: 'double' | 'single' | 'scroll'
    zoom: number             // 0.25 ~ 4.0
    rotation: number
  }

  // === UI 状态 ===
  sidebarOpen: boolean
  activeSidebarTab: 'toc' | 'thumbnails' | 'search' | 'annotations' | 'bookmarks' | 'history'
  toasts: Toast[]
  isFullscreen: boolean

  // === 用户数据 ===
  annotations: Annotation[]
  bookmarks: Bookmark[]
  history: BrowseHistory[]
  preferences: UserPreferences
}
```

### 2.2 Action 分类

| 分类 | Actions | 说明 |
|------|---------|------|
| **文档操作** | `setPDFDocument`, `setPages`, `setLoading`, `setLoadProgress` | PDF 加载生命周期 |
| **翻页操作** | `goToPage`, `nextPage`, `prevPage`, `firstPage`, `lastPage` | 页码导航 |
| **视图操作** | `setViewMode`, `setZoom`, `setIsFlipping` | 3D 视图控制 |
| **UI 操作** | `toggleSidebar`, `setActiveSidebarTab`, `toggleFullscreen`, `addToast`, `removeToast` | 界面交互 |
| **用户数据** | `addAnnotation`, `removeAnnotation`, `addBookmark`, `removeBookmark`, `addHistory`, `clearHistory`, `updatePreferences` | 本地持久化数据 |

### 2.3 使用 Immer 的不可变更新

```typescript
// 所有状态更新通过 immer 中间件，允许直接赋值语法
goToPage: (page) =>
  set((state) => {
    state.flipBook.currentPage = target  // Immer 自动处理不可变性
  })
```

---

## 三、组件接口规范

### 3.1 布局组件

**Layout**
```typescript
interface LayoutProps {
  children: React.ReactNode   // 主内容区（FlipBookViewer）
}
// 职责：整体布局编排、背景装饰、加载层挂载
```

**TopToolbar**
```typescript
// 无 props，全部从 useAppStore 读取
// 职责：Logo、搜索框、工具按钮（打印/下载/分享/帮助）、主题切换
```

**Sidebar**
```typescript
// 无 props，全部从 useAppStore 读取
// 职责：Tab 切换、内容面板渲染、宽度控制
// 子组件：TocPanel, ThumbnailsPanel, SearchPanel, AnnotationsPanel, BookmarksPanel, HistoryPanel
```

**BottomToolbar**
```typescript
// 无 props，全部从 useAppStore 读取
// 职责：全屏/自动播放/便签、页码控制、收藏/截图/文本、缩放
```

### 3.2 阅览器组件

**FlipBookViewer**
```typescript
// 无 props
// 职责：
//   1. 初始化 Three.js 场景（useEffect 单次）
//   2. 监听 pages 变化加载页面纹理
//   3. 监听 currentPage 变化触发翻页动画
//   4. 绑定键盘事件（方向键/PageUp/PageDown/空格/Home/End）
//   5. 渲染悬浮翻页按钮和页码指示器
```

### 3.3 UI 组件

**LoadingScreen**
```typescript
interface LoadingScreenProps {
  progress: number   // 0-100
}
// 职责：加载动画、进度条、品牌展示
```

**ToastContainer**
```typescript
// 无 props，从 useAppStore 读取 toasts 数组
// 职责：Toast 队列管理、自动消失、动画
```

---

## 四、状态流与副作用

### 4.1 PDF 加载流程

```
App.tsx useEffect
  → 调用 setLoading(true)
  → 模拟加载进度（setLoadProgress）
  → generateMockPages() 生成示例数据
  → setPages(mockPages)
  → setPDFDocument(docInfo)
  → setLoading(false)
  → LoadingScreen 因 isLoading=false 卸载
```

### 4.2 翻页动画流程

```
用户点击「下一页」
  → BottomToolbar 调用 nextPage()
  → useAppStore: currentPage += 1
  → FlipBookViewer useEffect 监听到 currentPage 变化
  → 检查 engine.getCurrentPage() !== flipBook.currentPage
  → 调用 engine.flipTo(targetIndex)
  → GSAP 执行旋转动画
  → 动画完成 → setIsFlipping(false)
  → addHistory(currentPage) 写入浏览历史
```

### 4.3 主题切换流程

```
用户点击主题按钮
  → TopToolbar 计算 nextTheme
  → updatePreferences({ theme: nextTheme })
  → addToast({ message: '已切换至 xxx 模式' })
  → html.classList 更新（实际实现待补充）
```

---

## 五、键盘快捷键

| 快捷键 | 动作 | 实现位置 |
|--------|------|---------|
| `←` / `PageUp` | 上一页 | FlipBookViewer useEffect |
| `→` / `PageDown` / `Space` | 下一页 | FlipBookViewer useEffect |
| `Home` | 首页 | FlipBookViewer useEffect |
| `End` | 末页 | FlipBookViewer useEffect |
| `Ctrl + +` | 放大 | 待实现 |
| `Ctrl + -` | 缩小 | 待实现 |
| `Ctrl + 0` | 重置缩放 | 待实现 |
| `F11` | 全屏切换 | 浏览器默认 |
| `Esc` | 退出全屏 | 浏览器默认 |

---

## 六、响应式断点

| 断点 | 宽度 | 行为 |
|------|------|------|
| `sm` | ≥ 640px | 侧边栏默认展开 |
| `md` | ≥ 768px | 显示工具栏文字标签 |
| `lg` | ≥ 1024px | 双页模式可用 |
| `xl` | ≥ 1280px | 底部工具栏显示全部标签 |

---

## 七、组件拆分原则

1. **页面级组件只做数据获取和布局编排**，不写业务逻辑
2. **业务逻辑封装在 services/ 或 hooks/**，保持组件纯展示
3. **3D 引擎完全独立于 React**，通过 ref 和 useEffect 桥接
4. **侧边栏各 Panel 独立渲染**，切换 Tab 时不卸载其他 Panel 状态
5. **Toast 通过全局 Store 管理**，任何组件均可触发
