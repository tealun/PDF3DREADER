# 3D PDF 智能阅览器 — 文档索引

> 本索引按仓库现状维护，优先引用代码真实实现与当前可执行脚本。

## 目录约定

- `00-core/`：核心技术文档（PRD、架构、组件、搭建指南、3D引擎规格）
- `01-specs/`：功能规格文档（用于功能设计与验收口径）
- `02-tasks/`：任务执行记录与计划
- `88-planning/`：中长期规划
- `99-audits/`：审计记录

## 建议阅读顺序

1. [`00-core/00_04_Setup_Guide.md`](00-core/00_04_Setup_Guide.md) — 环境搭建与首次运行
2. [`00-core/00_01_PRD.md`](00-core/00_01_PRD.md) — 产品需求与功能全景
3. [`00-core/00_02_Architecture.md`](00-core/00_02_Architecture.md) — 技术架构与数据流
4. [`00-core/00_03_Components.md`](00-core/00_03_Components.md) — 组件结构与状态管理
5. [`88-planning/88_02_Development_Roadmap.md`](88-planning/88_02_Development_Roadmap.md) — 开发路线图
6. [`88-planning/88_03_PDF_Access_Performance_Remediation.md`](88-planning/88_03_PDF_Access_Performance_Remediation.md) — PDF 接入与性能整改指导方案

## 文档维护规则

- **以实现为准**：若文档与代码冲突，以代码行为为准并立即修订文档
- **变更同步**：涉及路由、组件、环境变量、3D引擎参数变更时，同步更新 `00-core`
- **文件路径优先使用仓库相对路径**，保证跨环境可读性
- **审计文件放在 `99-audits/`，不在索引中维护"全部关闭"这类易过期统计**
- **当前审计状态请以 `99-audits/` 下最新审计文件内容为准**
