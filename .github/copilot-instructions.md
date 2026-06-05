# PDF3DREADER — 3D PDF 智能阅览器

## 项目概述

React 18 + TypeScript + Vite 纯前端 Web 应用。将静态 PDF 产品目录升级为具有 3D 物理翻页效果的沉浸式阅览体验，集成 AI 语义搜索、标注、多格式导出等功能，目标用户为 B2B 工业品企业采购决策者。

- **3D 翻页引擎**：Three.js + @react-three/fiber，WebGL 物理翻页、页面卷曲 Shader
- **PDF 渲染**：PDF.js，支持高清渲染、文本提取、OCR（规划中）
- **AI 功能**：语义搜索（MiniSearch + 向量，规划中）、RAG 问答、TTS 朗读、摘要生成
- **状态管理**：Zustand + Immer
- **样式**：Tailwind CSS + 品牌色 深空灰 `#0F172A` / 品牌橙 `#F97316` / 电光蓝 `#3B82F6`

## 遇到问题查什么

| 场景 | 查这个文档 |
|------|-----------|
| 产品目标/功能优先级 | docs/00-core/00_01_PRD.md |
| 技术架构/数据流/模块依赖 | docs/00-core/00_02_Architecture.md |
| 组件树/状态管理设计 | docs/00-core/00_03_Components.md |
| 项目初始化/构建/启动 | docs/00-core/00_04_Setup_Guide.md |
| 3D 翻页引擎规格 | docs/00-core/00_05_3D_Engine_Spec.md |
| PDF 渲染规格 | docs/01-specs/01_01_PDF_Rendering_Spec.md |
| 搜索系统规格 | docs/01-specs/01_02_Search_System_Spec.md |
| AI 服务规格 | docs/01-specs/01_03_AI_Services_Spec.md |
| 标注系统规格 | docs/01-specs/01_04_Annotation_System_Spec.md |
| 导出/分享规格 | docs/01-specs/01_05_Export_Share_Spec.md |
| 开发路线图/阶段计划 | docs/88-planning/88_02_Development_Roadmap.md |
| 当前任务 | docs/02-tasks/ 目录下最新的文件 |

## 开发约定

- **样式**：Tailwind CSS 优先，禁止硬编码色值（品牌色通过 `tailwind.config.js` 的 `theme.extend.colors` 引用）
- **路径别名**：`@/` 映射 `src/`（在 `vite.config.ts` 中配置）
- **类型**：全局类型定义在 `src/types/index.ts`，不得使用 `any`
- **状态**：所有全局状态通过 `src/store/useAppStore.ts`（Zustand）管理
- **服务层**：PDF / 搜索 / AI 逻辑封装在 `src/services/` 下，不在组件内直接调用
- **构建**：`npm run build` = `tsc && vite build`，输出到 `dist/`；提交前必须无 TypeScript 错误
- **文档编号**：00=核心架构 / 01=功能规格 / 02=任务 / 88=规划 / 99=审计

## 文档维护规则

完成任何开发任务后，检查并更新受影响的核心文档：
- 改了组件结构或状态设计 → 更新 `docs/00-core/00_03_Components.md`
- 改了技术架构或数据流 → 更新 `docs/00-core/00_02_Architecture.md`
- 改了 3D 引擎规格 → 更新 `docs/00-core/00_05_3D_Engine_Spec.md`
- 改了 AI 功能 → 更新 `docs/01-specs/01_03_AI_Services_Spec.md`
- 改了构建或部署配置 → 更新 `docs/00-core/00_04_Setup_Guide.md`
- 新增功能 → 更新 `docs/00-core/00_01_PRD.md`
