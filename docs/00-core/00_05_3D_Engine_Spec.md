# 3D 翻页引擎规格

> 本文描述基于 Three.js 的 3D 翻页引擎技术规格、实现方案和接口定义。
> 相关文档：[PRD](00_01_PRD.md) · [架构设计](00_02_Architecture.md)

---

## 一、设计目标

1. **真实物理感**：页面卷曲效果，而非简单 2D 平移
2. **流畅性能**：60fps 稳定渲染，WebGL 硬件加速
3. **多模交互**：鼠标、键盘、触摸屏、滚轮全支持
4. **可配置性**：纸张尺寸、厚度、硬度、动画时长可调

---

## 二、技术方案

### 2.1 核心架构

```typescript
class FlipBookEngine {
  // Three.js 场景
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer

  // 页面管理
  private pages: THREE.Mesh[]
  private pageTextures: THREE.Texture[]
  private currentSpread: number

  // 动画系统
  private gsapTimeline: gsap.core.Timeline

  // 物理参数
  private config: Page3DConfig

  // 核心方法
  public flipTo(pageIndex: number): void
  public flipNext(): void
  public flipPrev(): void
  public zoom(scale: number): void
  public pan(deltaX: number, deltaY: number): void
}
```

### 2.2 页面几何体

当前实现使用 `THREE.BoxGeometry` 模拟页面：

```typescript
const geometry = new THREE.BoxGeometry(
  pageWidth,      // 400
  pageHeight,     // 600
  pageThickness,  // 2
  1,              // widthSegments
  curlSegments,   // 30 — 垂直方向细分，用于卷曲变形
  1               // depthSegments
)
```

**后续升级方案**：
- 使用自定义 `PlaneGeometry` + Vertex Shader 实现真正的页面卷曲
- 通过 `curlProgress` uniform 控制卷曲程度
- 物理模拟：纸张弯曲、弹性回弹、重力影响

### 2.3 光照系统

```typescript
// 环境光
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)

// 主光源（方向光，带阴影）
const mainLight = new THREE.DirectionalLight(0xffffff, 0.8)
mainLight.position.set(500, 500, 500)
mainLight.castShadow = true
mainLight.shadow.mapSize.set(2048, 2048)

// 补光
const fillLight = new THREE.DirectionalLight(0x3b82f6, 0.2)
fillLight.position.set(-500, 200, 300)
```

---

## 三、动画规格

### 3.1 翻页动画

| 参数 | 默认值 | 说明 |
|------|-------|------|
| `flipDuration` | 0.6s | 完整翻页时长 |
| `ease` | `power2.inOut` | GSAP 缓动函数 |
| `rotation.y` | 0 → -π×0.95 | 页面旋转角度 |

```typescript
await gsap.to(page.rotation, {
  y: -Math.PI * 0.95,
  duration: this.config.flipDuration,
  ease: 'power2.inOut',
})
```

### 3.2 缩放动画

```typescript
gsap.to(this.camera.position, {
  z: 1200 / scale,
  duration: 0.3,
  ease: 'power2.out',
})
```

### 3.3 待实现：页面卷曲 Shader

```glsl
// 顶点着色器 — 页面卷曲效果
uniform float curlProgress;   // 0.0 ~ 1.0
uniform float curlDirection;  // 1.0 或 -1.0
uniform float pageRigid;      // 纸张硬度

varying vec2 vUv;

void main() {
  vec3 pos = position;

  // 根据 x 坐标计算卷曲
  float xNorm = (pos.x + pageWidth / 2.0) / pageWidth;
  float curl = curlProgress * sin(xNorm * PI) * curlDirection;

  // 纸张硬度影响卷曲曲率
  float rigidFactor = 1.0 - pageRigid;
  pos.z += curl * rigidFactor;

  // 边缘微微翘起
  float edgeLift = pow(1.0 - abs(xNorm - 0.5) * 2.0, 2.0);
  pos.z += edgeLift * curlProgress * 0.1;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  vUv = uv;
}
```

---

## 四、交互规格

### 4.1 鼠标交互

| 操作 | 行为 |
|------|------|
| 左键拖拽页面边缘 | 拖拽翻页，释放完成 |
| 左键拖拽中央区域 | 平移视角 |
| 滚轮 | 上下翻页 |
| Ctrl + 滚轮 | 缩放 |
| 双击 | 快速缩放/还原 |

### 4.2 触摸交互

| 手势 | 行为 |
|------|------|
| 左右滑动 | 翻页 |
| 双指捏合 | 缩放 |
| 单指拖拽 | 平移（缩放状态下）|

### 4.3 键盘交互

见 [组件结构文档](00_03_Components.md) §五、键盘快捷键。

---

## 五、视图模式

### 5.1 双页展开模式（默认）

```
┌──────────┬──────────┐
│          │          │
│  左页    │  右页    │
│ (奇数)   │ (偶数)   │
│          │          │
└──────────┴──────────┘
```

- 偶数页（2,4,6...）在右侧
- 奇数页（1,3,5...）在左侧
- 封面单独展示

### 5.2 单页模式

- 只显示当前页
- 适用于小屏幕设备

### 5.3 连续滚动模式（可选）

- 垂直滚动，无翻页动画
- 适用于快速浏览

---

## 六、性能预算

| 指标 | 目标 | 当前状态 |
|------|------|---------|
| 渲染帧率 | 60fps | 待验证 |
| 内存占用（100页） | < 200MB | 待验证 |
| 首屏 3D 初始化 | < 2s | 待优化 |
| 纹理加载 | 按需加载 | 骨架预留 |
| 几何体面数 | < 10万/页 | 当前 60 |

---

## 七、已知限制与 TODO

| 问题 | 优先级 | 方案 |
|------|--------|------|
| 页面卷曲为刚性旋转，无真实弯曲 | P1 | 实现自定义 Shader |
| 无翻页音效 | P2 | 可选 Web Audio API |
| 无页面厚度视觉效果 | P1 | 改进 BoxGeometry 材质或 Shader |
| 大量页面时内存占用高 | P1 | 实现对象池 + 纹理卸载 |
| 触摸屏拖拽与浏览器默认冲突 | P1 | `touch-action: none` |
| 无封面展开动画 | P2 | GSAP 开场动画 |
