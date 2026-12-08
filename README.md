# 3D PDF 智能阅览器

下一代沉浸式 3D PDF 数字目录阅览器。将静态 PDF 产品目录升级为具有真实 3D 物理翻页效果的沉浸式阅读体验，集成 AI 智能搜索、语音交互、多格式导出等现代化功能，专为 B2B 工业品企业采购场景设计。

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | React 18 + TypeScript |
| 3D 渲染 | Three.js + @react-three/fiber |
| PDF 解析 | PDF.js (Mozilla) |
| 动画 | GSAP + Framer Motion |
| 状态管理 | Zustand + Immer |
| 样式 | Tailwind CSS |
| 构建 | Vite 5 |

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器（http://localhost:3000）
npm run dev

# 类型检查 + 生产构建
npm run build

# 预览生产构建
npm run preview
```

## 文档

| 文档 | 说明 |
|------|------|
| [PRD](docs/00-core/00_01_PRD.md) | 产品需求与功能优先级 |
| [架构设计](docs/00-core/00_02_Architecture.md) | 技术架构与数据流 |
| [组件结构](docs/00-core/00_03_Components.md) | 组件树与状态管理设计 |
| [搭建指南](docs/00-core/00_04_Setup_Guide.md) | 环境配置与构建说明 |
| [3D 引擎规格](docs/00-core/00_05_3D_Engine_Spec.md) | Three.js 翻页引擎设计 |
| [开发路线图](docs/88-planning/88_02_Development_Roadmap.md) | 阶段计划与里程碑 |

## 开发状态

- [x] 阶段零：项目骨架（React + Vite + Three.js + PDF.js）
- [x] 阶段一：核心 3D 阅览器 MVP（3D 翻页 + PDF 渲染 + 基础导航）
- [ ] 阶段二：增强功能（全文搜索 + 标注 + 主题 + 导出）
- [ ] 阶段三：AI 智能功能（语义搜索 + 摘要 + 问答 + TTS）
- [ ] 阶段四：优化与发布（性能 + PWA + 部署）

## 环境变量

复制 `.env.example` 为 `.env.local` 并填入对应值：

```bash
cp .env.example .env.local
```

详见 [搭建指南](docs/00-core/00_04_Setup_Guide.md)。

上传边界：单个 PDF 最大 50 MB、最多 200 页，并受累计渲染资源上限保护。
