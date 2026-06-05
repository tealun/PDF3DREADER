# 标注系统规格

> 描述便签、高亮、画笔等标注功能的规格。
> 相关文档：[PRD](../00-core/00_01_PRD.md)

---

## 一、功能范围

| 功能 | 阶段 | 状态 | 说明 |
|------|------|------|------|
| 便签添加 | P1 | ❌ 待实现 | 在页面上添加文本备注 |
| 便签列表 | P0 | ✅ UI 骨架 | 侧边栏「便签」Tab |
| 便签编辑/删除 | P1 | ❌ 待实现 | — |
| 文本高亮 | P1 | ❌ 待实现 | 选中文本加亮 |
| 画笔标注 | P1 | ❌ 待实现 | 自由绘制 |
| 标注导出 | P2 | ❌ 待实现 | 导出带标注的 PDF |

---

## 二、数据模型

```typescript
interface Annotation {
  id: string
  page: number
  type: 'highlight' | 'note' | 'pen'
  x: number           // 页面坐标系 x（0~1 相对值）
  y: number           // 页面坐标系 y（0~1 相对值）
  width?: number      // 高亮区域宽度（相对值）
  height?: number     // 高亮区域高度（相对值）
  color: string       // #RRGGBB
  content?: string    // 便签文本内容
  createdAt: Date
  updatedAt: Date
}
```

---

## 三、便签交互流程

```
用户点击「便签」按钮（底部工具栏）
    │
    ▼
进入便签添加模式（鼠标变为便签图标）
    │
    ▼
用户在页面上点击
    │
    ▼
弹出便签输入框
    │
    ▼
用户输入内容，选择颜色
    │
    ▼
确认 → addAnnotation({ page, x, y, type: 'note', content, color })
    │
    ▼
便签图标渲染在页面坐标位置
    │
    ▼
便签同步到 localStorage
    │
    ▼
Sidebar「便签」Tab 更新列表
```

---

## 四、持久化方案

| 方案 | 优点 | 缺点 |
|------|------|------|
| localStorage | 简单、离线可用 | 无法跨设备同步 |
| IndexedDB | 容量大、结构化 | 复杂度高 |
| 后端同步 | 跨设备、可备份 | 需要后端服务 |

**MVP 方案**：localStorage + IndexedDB（大量数据时）。

```typescript
// 保存标注
localStorage.setItem('pdf_annotations', JSON.stringify(annotations))

// 读取标注
const saved = localStorage.getItem('pdf_annotations')
const annotations = saved ? JSON.parse(saved) : []
```

---

## 五、颜色方案

| 颜色 | 色值 | 用途 |
|------|------|------|
| 黄色 | `#FCD34D` | 默认高亮 |
| 绿色 | `#86EFAC` | 重要标记 |
| 蓝色 | `#93C5FD` | 疑问标记 |
| 红色 | `#FCA5A5` | 错误/警告 |
| 紫色 | `#D8B4FE` | 自定义 |

---

## 六、画笔规格

| 参数 | 默认值 | 范围 |
|------|-------|------|
| 笔触粗细 | 2px | 1~10px |
| 笔触颜色 | `#F97316` | 任意 |
| 透明度 | 100% | 10%~100% |
| 橡皮擦 | — | 反向绘制 |

**存储格式**：SVG Path 序列或点坐标数组。
