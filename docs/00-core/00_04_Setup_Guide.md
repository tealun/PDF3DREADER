# 项目初始化指南

> 本文按现有仓库结构编写，描述如何从当前状态启动开发和构建。
> 相关文档：[架构设计](00_02_Architecture.md) · [组件结构](00_03_Components.md)

---

## 1. 前置依赖

- Node.js 18+
- npm 9+
- 现代浏览器（支持 WebGL 2.0）
- Git

---

## 2. 安装依赖

```bash
npm install
```

核心依赖已配置：

| 包名 | 版本 | 用途 |
|------|------|------|
| `react` / `react-dom` | ^18.3 | UI 框架 |
| `three` | ^0.164 | 3D 渲染 |
| `@react-three/fiber` | ^8.16 | React Three.js 绑定 |
| `@react-three/drei` | ^9.105 | Three.js 辅助组件 |
| `pdfjs-dist` | ^4.2 | PDF 解析与渲染 |
| `zustand` | ^4.5 | 状态管理 |
| `immer` | ^10.x | 不可变更新 |
| `gsap` | ^3.12 | 动画引擎 |
| `framer-motion` | ^11.1 | React 动画 |
| `minisearch` | ^6.3 | 全文搜索 |
| `lucide-react` | ^0.378 | 图标系统 |
| `tailwindcss` | ^3.4 | CSS 框架 |
| `vite` | ^5.2 | 构建工具 |
| `typescript` | ^5.4 | 类型系统 |

---

## 3. 启动开发环境

```bash
npm run dev
```

默认监听 `http://localhost:3000`，自动打开浏览器。

---

## 4. 构建生产版本

```bash
npm run build
```

输出目录：`dist/`

TypeScript 编译 + Vite 打包，自动包含代码分割和 Tree Shaking。

---

## 5. 预览生产构建

```bash
npm run preview
```

在本地预览生产构建结果。

---

## 6. 项目结构速览

```
PDF3DREADER/
├── docs/                   # 项目文档（本文档所在）
├── public/                 # 静态资源
│   └── assets/
│       ├── pdf/            # PDF 文件（运行时上传）
│       └── images/         # 图片资源
├── src/
│   ├── main.tsx            # React 入口
│   ├── App.tsx             # 根组件
│   ├── index.css           # 全局样式
│   ├── types/
│   │   └── index.ts        # 全项目类型定义
│   ├── store/
│   │   └── useAppStore.ts  # Zustand 全局状态
│   ├── services/
│   │   ├── flipbookEngine.ts   # 3D 翻页引擎
│   │   ├── pdfService.ts       # PDF 处理服务
│   │   ├── searchService.ts    # 全文搜索服务
│   │   └── aiService.ts        # AI 服务接口
│   ├── components/
│   │   ├── layout/         # 布局组件
│   │   ├── viewer/         # 3D 阅览器
│   │   └── ui/             # 基础 UI 组件
│   ├── hooks/              # 自定义 Hooks（预留）
│   ├── utils/
│   │   └── mockData.ts     # 示例数据生成
│   └── lib/
│       └── utils.ts        # 通用工具函数
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

---

## 7. 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm run preview` | 预览生产构建 |
| `npx tsc --noEmit` | TypeScript 类型检查 |

---

## 8. 开发启动核对清单

### 开始编码前必须确认

- [ ] Node.js ≥ 18 (`node -v`)
- [ ] `npm install` 成功完成
- [ ] `npm run dev` 成功运行，首页可访问
- [ ] `npx tsc --noEmit` 无类型错误
- [ ] `npm run build` 构建成功
- [ ] Git 仓库已初始化

---

## 9. 环境变量（可选后端阶段）

若后续接入后端服务，创建 `.env`：

```bash
# AI 服务（可选）
VITE_OPENAI_API_KEY=sk-...
VITE_CLAUDE_API_KEY=sk-...

# 后端 API（可选）
VITE_API_BASE_URL=https://api.example.com
```

> 注意：以 `VITE_` 前缀开头的变量会被 Vite 自动暴露到客户端。
