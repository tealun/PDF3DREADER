import * as THREE from 'three'
import gsap from 'gsap'
import type { PageData, Page3DConfig, ViewMode } from '@/types'
import { calculateFitDistance, calculatePageWidth } from './viewerLayout'

/**
 * 3D 翻页引擎 v2
 *
 * 布局：
 *   左页 x ∈ [-W, 0]，右页 x ∈ [0, W]，书脊在 x=0
 *
 * 翻页动画：
 *   翻页对象以书脊为轴旋转，同时对顶点施加弓形 z 位移（卷曲效果）
 *   支持鼠标/触摸拖拽翻页和程序触发翻页
 */
export class FlipBookEngine {
  public scene: THREE.Scene
  public camera: THREE.PerspectiveCamera
  public renderer: THREE.WebGLRenderer

  private container: HTMLElement
  private animFrameId = 0
  private isVisible = true

  // 书本尺寸配置
  private PAGE_W = 400
  private PAGE_H = 600
  private CURL_SEGS = 25
  private FLIP_DUR = 0.6
  private MAX_BOW = 55
  private zoomScale = 1
  private baseCameraDistance = 1200

  // 静态展示页（始终显示当前跨页）
  private leftPageMesh!: THREE.Mesh
  private rightPageMesh!: THREE.Mesh
  private spineMesh!: THREE.Mesh
  private leftGutterMesh!: THREE.Mesh
  private rightGutterMesh!: THREE.Mesh
  private paperEdgeGroup = new THREE.Group()

  // 翻页对象（仅动画期间存在）
  private flipGroup: THREE.Group | null = null
  private flipGeo: THREE.PlaneGeometry | null = null
  private flipOrigX: Float32Array | null = null
  // flipDirection 由 drag.direction 跟踪，此处无需单独字段

  // 数据
  private pageData: PageData[] = []
  private texCache = new Map<number, THREE.Texture>()
  private blankTex!: THREE.Texture

  // 状态
  private currentSpread = 0
  private currentPageIndex = 0
  private viewMode: Extract<ViewMode, 'double' | 'single'> = 'double'
  private isAnimating = false

  // 拖拽状态
  private drag = {
    active: false,
    startX: 0,
    progress: 0,
    direction: 'forward' as 'forward' | 'backward',
  }

  // 翻页完成回调（用于同步 store）
  private onFlipComplete?: (page: number) => void

  constructor(
    container: HTMLElement,
    config?: Partial<Page3DConfig>,
    onFlipComplete?: (page: number) => void
  ) {
    this.container = container
    this.onFlipComplete = onFlipComplete

    if (config?.pageWidth) this.PAGE_W = config.pageWidth
    if (config?.pageHeight) this.PAGE_H = config.pageHeight
    if (config?.curlSegments) this.CURL_SEGS = config.curlSegments
    if (config?.flipDuration) this.FLIP_DUR = config.flipDuration

    // 初始化 Three.js
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0d1524)

    const aspect = container.clientWidth / container.clientHeight
    this.camera = new THREE.PerspectiveCamera(45, aspect, 1, 5000)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setSize(container.clientWidth, container.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(this.renderer.domElement)

    this.blankTex = this.makeBlankTex()
    this.buildScene()
    this.setupInteraction()
    this.fitCamera()
    this.animate()

    window.addEventListener('resize', this.handleResize)
    document.addEventListener('visibilitychange', this.handleVisibility)
  }

  // ─── 场景搭建 ────────────────────────────────────────────────────────────────

  private buildScene() {
    this.setupLighting()
    this.setupEnvironment()
    this.setupStaticPages()
  }

  private setupLighting() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55))

    const sun = new THREE.DirectionalLight(0xfafafa, 0.9)
    sun.position.set(300, 700, 700)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 10
    sun.shadow.camera.far = 3000
    sun.shadow.camera.left = sun.shadow.camera.bottom = -700
    sun.shadow.camera.right = sun.shadow.camera.top = 700
    this.scene.add(sun)

    // 蓝色补光
    const fill = new THREE.DirectionalLight(0x3b82f6, 0.25)
    fill.position.set(-500, 200, 400)
    this.scene.add(fill)
  }

  private setupEnvironment() {
    const { PAGE_W, PAGE_H } = this

    // 桌面
    const tableMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PAGE_W * 8, PAGE_W * 6),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95, metalness: 0.05 })
    )
    tableMesh.rotation.x = -Math.PI / 2
    tableMesh.position.y = -PAGE_H / 2 - 4
    tableMesh.receiveShadow = true
    this.scene.add(tableMesh)

    // 书脊与中缝：放在页面前方，形成装订内凹感。
    this.spineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3, PAGE_H),
      new THREE.MeshBasicMaterial({ color: 0x151b26, transparent: true, opacity: 0.62 })
    )
    this.spineMesh.position.z = 1.2

    this.leftGutterMesh = this.createGutterMesh('left')
    this.rightGutterMesh = this.createGutterMesh('right')
    this.scene.add(this.spineMesh, this.leftGutterMesh, this.rightGutterMesh, this.paperEdgeGroup)
    this.rebuildPaperEdges()
  }

  private createGutterMesh(side: 'left' | 'right'): THREE.Mesh {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 4
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 64, 0)
    if (side === 'left') {
      gradient.addColorStop(0, 'rgba(15, 23, 42, 0)')
      gradient.addColorStop(1, 'rgba(15, 23, 42, 0.5)')
    } else {
      gradient.addColorStop(0, 'rgba(15, 23, 42, 0.5)')
      gradient.addColorStop(1, 'rgba(15, 23, 42, 0)')
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 4)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(40, this.PAGE_H),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
    )
    mesh.position.set(side === 'left' ? -20 : 20, 0, 1.1)
    return mesh
  }

  private rebuildPaperEdges() {
    this.paperEdgeGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        ;(child.material as THREE.Material).dispose()
      }
    })
    this.paperEdgeGroup.clear()

    const outerX = this.viewMode === 'single' ? this.PAGE_W / 2 : this.PAGE_W
    const colors = [0xf3f0e9, 0xd8d3ca, 0xeeeae2]
    for (let layer = 0; layer < 3; layer++) {
      const material = new THREE.MeshBasicMaterial({ color: colors[layer], toneMapped: false })
      const geometry = new THREE.BoxGeometry(1.15, this.PAGE_H - layer * 1.5, 1.2)
      const offset = layer * 0.8
      const left = new THREE.Mesh(geometry, material)
      left.position.set(-outerX - 0.6, 0, -offset)
      const right = new THREE.Mesh(geometry.clone(), material.clone())
      right.position.set(outerX + 0.6, 0, -offset)
      this.paperEdgeGroup.add(left, right)
    }
  }

  private updateBindingVisibility() {
    const showBinding = this.viewMode === 'double'
    this.spineMesh.visible = showBinding
    this.leftGutterMesh.visible = showBinding
    this.rightGutterMesh.visible = showBinding
    this.rebuildPaperEdges()
  }

  private setupStaticPages() {
    const { PAGE_W, PAGE_H } = this
    const mat = (tex: THREE.Texture) =>
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })

    // 左页：中心在 (-W/2, 0)，从 -W 到 0
    this.leftPageMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), mat(this.blankTex))
    this.leftPageMesh.position.set(-PAGE_W / 2, 0, 0)

    // 右页：中心在 (W/2, 0)，从 0 到 W
    this.rightPageMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), mat(this.blankTex))
    this.rightPageMesh.position.set(PAGE_W / 2, 0, 0)

    this.scene.add(this.leftPageMesh, this.rightPageMesh)
  }

  // ─── 交互 ────────────────────────────────────────────────────────────────────

  private setupInteraction() {
    const el = this.renderer.domElement
    el.addEventListener('mousedown', this.onMouseDown)
    el.addEventListener('mousemove', this.onMouseMove)
    el.addEventListener('mouseup', this.onMouseUp)
    el.addEventListener('mouseleave', this.onMouseUp)
    el.addEventListener('touchstart', this.onTouchStart, { passive: true })
    el.addEventListener('touchmove', this.onTouchMove, { passive: false })
    el.addEventListener('touchend', this.onTouchEnd)
  }

  private onMouseDown = (e: MouseEvent) => this.startDrag(e.clientX)
  private onMouseMove = (e: MouseEvent) => this.moveDrag(e.clientX)
  private onMouseUp = () => this.endDrag()
  private onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) this.startDrag(e.touches[0].clientX)
  }
  private onTouchMove = (e: TouchEvent) => {
    if (this.drag.active && e.touches.length === 1) {
      e.preventDefault()
      this.moveDrag(e.touches[0].clientX)
    }
  }
  private onTouchEnd = () => this.endDrag()

  private startDrag(clientX: number) {
    if (this.isAnimating || this.pageData.length === 0 || this.flipGroup) return
    if (this.viewMode === 'single') return

    const rect = this.renderer.domElement.getBoundingClientRect()
    const x = clientX - rect.left
    const mid = rect.width / 2
    const total = Math.ceil(this.pageData.length / 2)

    if (x > mid && this.currentSpread < total - 1) {
      this.drag = { active: true, startX: clientX, progress: 0, direction: 'forward' }
      this.beginFlipSetup('forward')
    } else if (x <= mid && this.currentSpread > 0) {
      this.drag = { active: true, startX: clientX, progress: 0, direction: 'backward' }
      this.beginFlipSetup('backward')
    }
  }

  private moveDrag(clientX: number) {
    if (!this.drag.active || !this.flipGroup || !this.flipGeo) return

    const rect = this.renderer.domElement.getBoundingClientRect()
    const dx =
      this.drag.direction === 'forward'
        ? this.drag.startX - clientX
        : clientX - this.drag.startX

    const progress = Math.max(0, Math.min(1, dx / (rect.width * 0.5)))
    this.drag.progress = progress

    const angle = this.drag.direction === 'forward' ? -progress * Math.PI : progress * Math.PI
    this.flipGroup.rotation.y = angle

    if (progress > 0.48) this.revealUnderPage(this.drag.direction)
    this.applyBow(progress, this.drag.direction)
  }

  private endDrag() {
    if (!this.drag.active) return
    this.drag.active = false

    if (!this.flipGroup) return

    if (this.drag.progress > 0.42) {
      this.completeFlip(this.drag.direction, this.drag.progress)
    } else {
      this.cancelFlip(this.drag.direction, this.drag.progress)
    }
  }

  // ─── 翻页核心逻辑 ────────────────────────────────────────────────────────────

  /**
   * 创建翻页组，配置正反面纹理，隐藏对应静态页
   */
  private beginFlipSetup(direction: 'forward' | 'backward') {
    if (this.flipGroup) return

    const { PAGE_W, PAGE_H, CURL_SEGS } = this

    // 几何体：向书脊一侧平移，使左边缘位于 x=0（书脊处）
    const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, CURL_SEGS, 1)
    direction === 'forward'
      ? geo.translate(PAGE_W / 2, 0, 0)   // x: 0 ~ W  (右页)
      : geo.translate(-PAGE_W / 2, 0, 0)  // x: -W ~ 0 (左页)

    // 保存原始 X 坐标（用于弓形变形）
    const pos = geo.attributes.position as THREE.BufferAttribute
    const origX = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) origX[i] = pos.getX(i)
    this.flipOrigX = origX
    this.flipGeo = geo

    // 正面纹理（初始朝向观察者）
    const frontIdx = direction === 'forward'
      ? this.currentSpread * 2 + 1      // 当前右页
      : this.currentSpread * 2          // 当前左页
    // 背面纹理（翻转后朝向观察者）
    const backIdx = direction === 'forward'
      ? (this.currentSpread + 1) * 2    // 下一左页
      : (this.currentSpread - 1) * 2 + 1 // 上一右页

    const frontTex = this.texCache.get(frontIdx) ?? this.blankTex
    const backTex = this.makeBackTex(this.texCache.get(backIdx) ?? this.blankTex)

    const frontMesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: frontTex, side: THREE.FrontSide, toneMapped: false })
    )
    const backMesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: backTex, side: THREE.BackSide, toneMapped: false })
    )

    const group = new THREE.Group()
    group.add(frontMesh, backMesh)
    group.position.z = 2  // 保证在静态页之前渲染，避免 z-fighting
    this.scene.add(group)
    this.flipGroup = group

    // 隐藏被翻动的静态页，预先更新对侧静态页纹理（翻过去后显露）
    if (direction === 'forward') {
      this.rightPageMesh.visible = false
      this.setPageTex(this.rightPageMesh, (this.currentSpread + 1) * 2 + 1)
    } else {
      this.leftPageMesh.visible = false
      this.setPageTex(this.leftPageMesh, (this.currentSpread - 1) * 2)
    }
  }

  /** 弓形顶点变形（模拟纸张卷曲） */
  private applyBow(t: number, direction: 'forward' | 'backward') {
    if (!this.flipGeo || !this.flipOrigX) return
    const { PAGE_W, MAX_BOW } = this
    const pos = this.flipGeo.attributes.position as THREE.BufferAttribute

    for (let i = 0; i < pos.count; i++) {
      const ox = this.flipOrigX[i]
      // u=0 在书脊处（轴心），u=1 在页面远端
      const u = direction === 'forward' ? ox / PAGE_W : -ox / PAGE_W
      const bow = Math.sin(Math.PI * t) * MAX_BOW * Math.sqrt(Math.max(0, u))
      pos.setZ(i, bow)
    }

    pos.needsUpdate = true
    this.flipGeo.computeVertexNormals()
  }

  /** 当翻页过半时，显露被遮挡的静态页 */
  private revealUnderPage(direction: 'forward' | 'backward') {
    if (direction === 'forward' && !this.rightPageMesh.visible) {
      this.rightPageMesh.visible = true
    } else if (direction === 'backward' && !this.leftPageMesh.visible) {
      this.leftPageMesh.visible = true
    }
  }

  /** 完成翻页（动画到终点） */
  private completeFlip(direction: 'forward' | 'backward', fromProgress: number) {
    if (!this.flipGroup) return
    this.isAnimating = true

    const group = this.flipGroup
    const target = direction === 'forward' ? -Math.PI : Math.PI
    const duration = this.FLIP_DUR * (1 - fromProgress)

    gsap.to(group.rotation, {
      y: target,
      duration: Math.max(0.1, duration),
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = Math.abs(group.rotation.y) / Math.PI
        if (t > 0.48) this.revealUnderPage(direction)
        this.applyBow(t, direction)
      },
      onComplete: () => {
        this.finishFlip(direction)
      },
    })
  }

  /** 取消翻页（回弹） */
  private cancelFlip(direction: 'forward' | 'backward', fromProgress: number) {
    if (!this.flipGroup) return
    this.isAnimating = true

    const group = this.flipGroup

    gsap.to(group.rotation, {
      y: 0,
      duration: Math.max(0.12, this.FLIP_DUR * fromProgress * 0.8),
      ease: 'power3.out',
      onUpdate: () => {
        const t = Math.abs(group.rotation.y) / Math.PI
        this.applyBow(t, direction)
      },
      onComplete: () => {
        // 恢复静态页
        if (direction === 'forward') {
          this.setPageTex(this.rightPageMesh, this.currentSpread * 2 + 1)
          this.rightPageMesh.visible = true
        } else {
          this.setPageTex(this.leftPageMesh, this.currentSpread * 2)
          this.leftPageMesh.visible = true
        }
        this.cleanupFlipGroup()
        this.isAnimating = false
      },
    })
  }

  /** 翻页完成后更新状态 */
  private finishFlip(direction: 'forward' | 'backward', targetPageIndex?: number) {
    const next = direction === 'forward' ? this.currentSpread + 1 : this.currentSpread - 1
    this.currentSpread = next
    this.currentPageIndex = next * 2

    // 更新双侧静态页为新跨页内容
    this.setPageTex(this.leftPageMesh, next * 2)
    this.setPageTex(this.rightPageMesh, next * 2 + 1)
    this.leftPageMesh.visible = true
    this.rightPageMesh.visible = true

    this.cleanupFlipGroup()
    this.isAnimating = false

    // 预加载相邻跨页
    void this.preloadSpread(next + 1)
    void this.preloadSpread(next - 1)

    // 通知外部（同步 store）
    this.onFlipComplete?.((targetPageIndex ?? this.currentPageIndex) + 1)
  }

  private cleanupFlipGroup() {
    if (!this.flipGroup) return
    this.flipGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        mats.forEach((m: THREE.Material) => m.dispose())
      }
    })
    this.scene.remove(this.flipGroup)
    this.flipGroup = null
    this.flipGeo = null
    this.flipOrigX = null
  }

  // ─── 公开 API ────────────────────────────────────────────────────────────────

  /**
   * 加载页面数据，立即显示第 0 跨页
   */
  loadPages(pageData: PageData[]): void {
    this.texCache.forEach((t) => t.dispose())
    this.texCache.clear()
    this.pageData = pageData
    this.currentSpread = 0
    this.currentPageIndex = 0
    this.updatePageDimensions(pageData[0])

    // 预加载前 4 页
    void this.preloadRange(0, Math.min(3, pageData.length - 1)).then(() => {
      this.showCurrentLayout()
    })
    // 继续后台预加载后续页面
    void this.preloadRange(4, Math.min(7, pageData.length - 1))
  }

  /**
   * 翻到目标页（0-indexed）
   */
  async flipTo(targetPageIndex: number): Promise<void> {
    if (this.pageData.length === 0) return

    const target = Math.max(0, Math.min(this.pageData.length - 1, targetPageIndex))
    if (this.viewMode === 'single') {
      if (target === this.currentPageIndex) return
      if (Math.abs(target - this.currentPageIndex) > 1) {
        this.currentPageIndex = target
        await this.loadTex(target)
        this.showSinglePage(target)
        return
      }
      return this.programmaticSingleFlip(target)
    }

    const targetSpread = Math.floor(target / 2)
    if (targetSpread === this.currentSpread) return

    // 多跨页跳转：直接切换，不播动画
    if (Math.abs(targetSpread - this.currentSpread) > 1) {
      if (this.isAnimating) return
      this.currentSpread = targetSpread
      await this.preloadSpread(targetSpread)
      this.showSpread(targetSpread)
      return
    }

    const direction = targetSpread > this.currentSpread ? 'forward' : 'backward'
    return this.programmaticFlip(direction, target)
  }

  setViewMode(mode: ViewMode, pageIndex: number): void {
    if (mode === 'scroll') return
    if (this.flipGroup) this.cleanupFlipGroup()
    this.isAnimating = false
    this.viewMode = mode
    this.currentPageIndex = Math.max(0, Math.min(this.pageData.length - 1, pageIndex))
    this.currentSpread = Math.floor(this.currentPageIndex / 2)
    this.updateBindingVisibility()
    if (mode === 'double') this.updatePageDimensions(this.pageData[0])
    this.showCurrentLayout()
    this.fitCamera()
  }

  isPageVisible(pageIndex: number): boolean {
    return this.viewMode === 'single'
      ? pageIndex === this.currentPageIndex
      : Math.floor(pageIndex / 2) === this.currentSpread
  }

  /** 程序触发翻页（按钮 / 键盘） */
  private async programmaticFlip(direction: 'forward' | 'backward', targetPageIndex: number): Promise<void> {
    if (this.isAnimating || this.flipGroup) return

    const total = Math.ceil(this.pageData.length / 2)
    if (direction === 'forward' && this.currentSpread >= total - 1) return
    if (direction === 'backward' && this.currentSpread <= 0) return

    this.isAnimating = true

    const next = direction === 'forward' ? this.currentSpread + 1 : this.currentSpread - 1
    await this.preloadSpread(next)

    this.beginFlipSetup(direction)

    return new Promise<void>((resolve) => {
      const group = this.flipGroup!
      const target = direction === 'forward' ? -Math.PI : Math.PI

      gsap.to(group.rotation, {
        y: target,
        duration: this.FLIP_DUR,
        ease: 'power2.inOut',
        onUpdate: () => {
          const t = Math.abs(group.rotation.y) / Math.PI
          if (t > 0.48) this.revealUnderPage(direction)
          this.applyBow(t, direction)
        },
        onComplete: () => {
          this.finishFlip(direction, targetPageIndex)
          resolve()
        },
      })
    })
  }

  private async programmaticSingleFlip(targetIndex: number): Promise<void> {
    if (this.isAnimating || this.flipGroup) return
    this.isAnimating = true
    await this.loadTex(targetIndex)

    const direction: 'forward' | 'backward' = targetIndex > this.currentPageIndex ? 'forward' : 'backward'
    const geo = new THREE.PlaneGeometry(this.PAGE_W, this.PAGE_H, this.CURL_SEGS, 1)
    geo.translate(direction === 'forward' ? this.PAGE_W / 2 : -this.PAGE_W / 2, 0, 0)
    const pos = geo.attributes.position as THREE.BufferAttribute
    this.flipOrigX = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) this.flipOrigX[i] = pos.getX(i)
    this.flipGeo = geo

    const currentTex = this.texCache.get(this.currentPageIndex) ?? this.blankTex
    const nextTex = this.makeBackTex(this.texCache.get(targetIndex) ?? this.blankTex)
    const front = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: currentTex, side: THREE.FrontSide, toneMapped: false })
    )
    const back = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: nextTex, side: THREE.BackSide, toneMapped: false })
    )
    const group = new THREE.Group()
    group.add(front, back)
    group.position.set(direction === 'forward' ? -this.PAGE_W / 2 : this.PAGE_W / 2, 0, 2)
    this.scene.add(group)
    this.flipGroup = group
    this.setPageTex(this.leftPageMesh, targetIndex)

    return new Promise<void>((resolve) => {
      gsap.to(group.rotation, {
        y: direction === 'forward' ? -Math.PI : Math.PI,
        duration: this.FLIP_DUR,
        ease: 'power2.inOut',
        onUpdate: () => this.applyBow(Math.abs(group.rotation.y) / Math.PI, direction),
        onComplete: () => {
          this.currentPageIndex = targetIndex
          this.cleanupFlipGroup()
          this.showSinglePage(targetIndex)
          this.isAnimating = false
          this.onFlipComplete?.(targetIndex + 1)
          resolve()
        },
      })
    })
  }

  zoom(scale: number): void {
    this.zoomScale = Math.max(0.25, Math.min(4, scale))
    const z = this.baseCameraDistance / this.zoomScale
    gsap.to(this.camera.position, { z, duration: 0.3, ease: 'power2.out' })
  }

  getCurrentPage(): number {
    return this.viewMode === 'single' ? this.currentPageIndex + 1 : this.currentSpread * 2 + 1
  }

  getTotalPages(): number {
    return this.pageData.length
  }

  getIsAnimating(): boolean {
    return this.isAnimating
  }

  // ─── 工具方法 ────────────────────────────────────────────────────────────────

  private showSpread(spreadIndex: number) {
    this.currentSpread = spreadIndex
    this.currentPageIndex = spreadIndex * 2
    this.leftPageMesh.position.x = -this.PAGE_W / 2
    this.rightPageMesh.position.x = this.PAGE_W / 2
    this.setPageTex(this.leftPageMesh, spreadIndex * 2)
    this.setPageTex(this.rightPageMesh, spreadIndex * 2 + 1)
    this.leftPageMesh.visible = true
    this.rightPageMesh.visible = true
  }

  private showSinglePage(pageIndex: number) {
    this.currentPageIndex = pageIndex
    this.updatePageDimensions(this.pageData[pageIndex])
    this.setPageTex(this.leftPageMesh, pageIndex)
    this.leftPageMesh.position.x = 0
    this.leftPageMesh.visible = true
    this.rightPageMesh.visible = false
  }

  private showCurrentLayout() {
    if (this.pageData.length === 0) return
    if (this.viewMode === 'single') {
      void this.loadTex(this.currentPageIndex).then(() => this.showSinglePage(this.currentPageIndex))
    } else {
      void this.preloadSpread(this.currentSpread).then(() => this.showSpread(this.currentSpread))
    }
  }

  private setPageTex(mesh: THREE.Mesh, pageIndex: number) {
    const tex =
      pageIndex >= 0 && pageIndex < this.pageData.length
        ? (this.texCache.get(pageIndex) ?? this.blankTex)
        : this.blankTex
    const mat = mesh.material as THREE.MeshBasicMaterial
    mat.map = tex
    mat.needsUpdate = true
  }

  /** 创建水平镜像纹理（用于翻页背面，保证内容方向正确） */
  private makeBackTex(src: THREE.Texture): THREE.Texture {
    const clone = src.clone()
    clone.wrapS = THREE.RepeatWrapping
    clone.repeat.set(-1, 1)
    clone.offset.set(1, 0)
    return clone
  }

  private makeBlankTex(): THREE.Texture {
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 4
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ede8df'
    ctx.fillRect(0, 0, 4, 4)
    return new THREE.CanvasTexture(canvas)
  }

  private async preloadRange(start: number, end: number): Promise<void> {
    if (start > end) return
    await Promise.all(
      Array.from({ length: end - start + 1 }, (_, i) => this.loadTex(start + i))
    )
  }

  private async preloadSpread(spreadIndex: number): Promise<void> {
    if (spreadIndex < 0 || spreadIndex >= Math.ceil(this.pageData.length / 2)) return
    const l = spreadIndex * 2
    const r = l + 1
    await Promise.all([
      this.loadTex(l),
      r < this.pageData.length ? this.loadTex(r) : Promise.resolve(),
    ])
  }

  private loadTex(pageIndex: number): Promise<THREE.Texture> {
    if (pageIndex < 0 || pageIndex >= this.pageData.length)
      return Promise.resolve(this.blankTex)
    if (this.texCache.has(pageIndex))
      return Promise.resolve(this.texCache.get(pageIndex)!)

    return new Promise((resolve) => {
      const loader = new THREE.TextureLoader()
      loader.load(
        this.pageData[pageIndex].imageUrl,
        (tex) => {
          tex.minFilter = THREE.LinearFilter
          tex.magFilter = THREE.LinearFilter
          tex.colorSpace = THREE.SRGBColorSpace
          this.texCache.set(pageIndex, tex)
          resolve(tex)
        },
        undefined,
        () => {
          this.texCache.set(pageIndex, this.blankTex)
          resolve(this.blankTex)
        }
      )
    })
  }

  private fitCamera() {
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.camera.aspect = width / height
    this.baseCameraDistance = calculateFitDistance(
      width,
      height,
      this.viewMode === 'single' ? this.PAGE_W / 2 : this.PAGE_W,
      this.PAGE_H,
      this.camera.fov
    )
    this.camera.position.set(0, 0, this.baseCameraDistance / this.zoomScale)
    this.camera.updateProjectionMatrix()
  }

  private updatePageDimensions(page?: PageData) {
    if (!page) return
    const nextWidth = calculatePageWidth(page.width, page.height, this.PAGE_H)
    if (!Number.isFinite(nextWidth) || Math.abs(nextWidth - this.PAGE_W) < 0.1) return

    this.PAGE_W = nextWidth
    this.leftPageMesh.geometry.dispose()
    this.rightPageMesh.geometry.dispose()
    this.leftPageMesh.geometry = new THREE.PlaneGeometry(this.PAGE_W, this.PAGE_H)
    this.rightPageMesh.geometry = new THREE.PlaneGeometry(this.PAGE_W, this.PAGE_H)
    this.leftPageMesh.position.x = this.viewMode === 'single' ? 0 : -this.PAGE_W / 2
    this.rightPageMesh.position.x = this.PAGE_W / 2
    this.rebuildPaperEdges()
    this.fitCamera()
  }

  private animate = () => {
    this.animFrameId = requestAnimationFrame(this.animate)
    if (this.isVisible) this.renderer.render(this.scene, this.camera)
  }

  private handleResize = () => {
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.fitCamera()
  }

  private handleVisibility = () => {
    this.isVisible = !document.hidden
  }

  destroy(): void {
    cancelAnimationFrame(this.animFrameId)
    window.removeEventListener('resize', this.handleResize)
    document.removeEventListener('visibilitychange', this.handleVisibility)

    const el = this.renderer.domElement
    el.removeEventListener('mousedown', this.onMouseDown)
    el.removeEventListener('mousemove', this.onMouseMove)
    el.removeEventListener('mouseup', this.onMouseUp)
    el.removeEventListener('mouseleave', this.onMouseUp)
    el.removeEventListener('touchstart', this.onTouchStart)
    el.removeEventListener('touchmove', this.onTouchMove)
    el.removeEventListener('touchend', this.onTouchEnd)

    this.cleanupFlipGroup()
    this.texCache.forEach((t) => t.dispose())
    this.texCache.clear()

    this.leftPageMesh.geometry.dispose()
    ;(this.leftPageMesh.material as THREE.Material).dispose()
    this.rightPageMesh.geometry.dispose()
    ;(this.rightPageMesh.material as THREE.Material).dispose()

    this.renderer.dispose()
    if (el.parentNode === this.container) this.container.removeChild(el)
  }
}
