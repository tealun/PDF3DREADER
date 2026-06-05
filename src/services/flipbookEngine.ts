import * as THREE from 'three'
import gsap from 'gsap'
import type { PageData, Page3DConfig, ViewMode } from '@/types'

/**
 * 3D 翻页引擎核心类
 * 基于 Three.js 实现物理翻页效果
 */
export class FlipBookEngine {
  // Three.js 核心对象
  public scene: THREE.Scene
  public camera: THREE.PerspectiveCamera
  public renderer: THREE.WebGLRenderer
  
  // 页面管理
  private pages: THREE.Mesh[] = []
  private pageTextures: THREE.Texture[] = []
  private pageMaterials: THREE.Material[] = []
  private currentSpread: number = 0
  
  // 动画系统（预留）
  // private animationMixer: THREE.AnimationMixer | null = null
  // private gsapTimeline: gsap.core.Timeline | null = null
  
  // 物理参数
  private config: Page3DConfig = {
    pageWidth: 400,
    pageHeight: 600,
    pageThickness: 2,
    curlSegments: 30,
    shadowIntensity: 0.3,
    flipDuration: 0.6,
    pageRigid: 0.5,
  }

  // 状态
  private isAnimating: boolean = false
  private viewMode: ViewMode = 'double'
  private container: HTMLElement | null = null
  private isVisible: boolean = true

  constructor(container: HTMLElement, config?: Partial<Page3DConfig>) {
    this.container = container
    if (config) {
      this.config = { ...this.config, ...config }
    }

    // 初始化场景
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0f172a)

    // 初始化相机
    const aspect = container.clientWidth / container.clientHeight
    this.camera = new THREE.PerspectiveCamera(45, aspect, 1, 2000)
    this.camera.position.set(0, 0, 1200)

    // 初始化渲染器
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    })
    this.renderer.setSize(container.clientWidth, container.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(this.renderer.domElement)

    // 设置光照
    this.setupLighting()

    // 设置环境
    this.setupEnvironment()

    // 开始渲染循环
    this.animate()

    // 监听窗口大小变化
    window.addEventListener('resize', this.handleResize)
    // 监听页面可见性变化
    document.addEventListener('visibilitychange', this.handleVisibilityChange)
  }

  private setupLighting(): void {
    // 环境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    this.scene.add(ambientLight)

    // 主光源
    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8)
    mainLight.position.set(500, 500, 500)
    mainLight.castShadow = true
    mainLight.shadow.mapSize.width = 2048
    mainLight.shadow.mapSize.height = 2048
    this.scene.add(mainLight)

    // 补光
    const fillLight = new THREE.DirectionalLight(0x3b82f6, 0.2)
    fillLight.position.set(-500, 200, 300)
    this.scene.add(fillLight)
  }

  private setupEnvironment(): void {
    // 添加一个地面阴影接收面
    const planeGeometry = new THREE.PlaneGeometry(2000, 2000)
    const planeMaterial = new THREE.ShadowMaterial({
      opacity: this.config.shadowIntensity,
    })
    const plane = new THREE.Mesh(planeGeometry, planeMaterial)
    plane.rotation.x = -Math.PI / 2
    plane.position.y = -this.config.pageHeight / 2 - 10
    plane.receiveShadow = true
    this.scene.add(plane)
  }

  /**
   * 加载页面数据
   */
  loadPages(pageData: PageData[]): void {
    // 清除旧页面
    this.pages.forEach((page) => {
      this.scene.remove(page)
      if (page.geometry) page.geometry.dispose()
      const materials = Array.isArray(page.material) ? page.material : [page.material]
      materials.forEach((mat) => mat.dispose())
    })
    this.pageTextures.forEach((tex) => tex.dispose())
    this.pageMaterials.forEach((mat) => mat.dispose())

    this.pages = []
    this.pageTextures = []
    this.pageMaterials = []

    // 创建新页面
    pageData.forEach((data, index) => {
      const page = this.createPage(data, index)
      this.pages.push(page)
      this.scene.add(page)
    })

    // 设置初始位置
    this.arrangePages()
  }

  /**
   * 创建单页 3D 对象
   */
  private createPage(data: PageData, index: number): THREE.Mesh {
    const { pageWidth, pageHeight, pageThickness } = this.config

    // 创建页面几何体
    const geometry = new THREE.BoxGeometry(pageWidth, pageHeight, pageThickness, 1, this.config.curlSegments, 1)

    // 加载纹理
    const textureLoader = new THREE.TextureLoader()
    const texture = textureLoader.load(data.imageUrl)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    this.pageTextures.push(texture)

    // 创建材质
    const pageMaterial = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.6,
      metalness: 0.1,
      side: THREE.DoubleSide,
    })

    const edgeMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.8,
    })

    // 追踪 material 以便后续 dispose
    this.pageMaterials.push(pageMaterial, edgeMaterial)

    // BoxGeometry 有 6 个面：右、左、上、下、前、后
    const materials = [
      edgeMaterial, // 右
      edgeMaterial, // 左
      edgeMaterial, // 上
      edgeMaterial, // 下
      pageMaterial, // 前
      pageMaterial, // 后
    ]

    const mesh = new THREE.Mesh(geometry, materials)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData = { pageIndex: index, originalY: 0 }

    return mesh
  }

  /**
   * 排列页面位置（书本效果）
   */
  private arrangePages(): void {
    const { pageWidth } = this.config

    this.pages.forEach((page, index) => {
      const isRight = index % 2 === 0
      const spreadIndex = Math.floor(index / 2)

      if (this.viewMode === 'double') {
        // 双页模式：偶数页在右，奇数页在左
        const xOffset = isRight ? pageWidth / 2 : -pageWidth / 2
        page.position.set(xOffset, 0, -spreadIndex * 0.5)
        page.rotation.y = isRight ? 0 : 0
      } else {
        // 单页模式
        page.position.set(0, 0, -index * 0.5)
        page.rotation.y = 0
      }
    })
  }

  /**
   * 翻页动画
   */
  async flipTo(targetPageIndex: number): Promise<void> {
    if (this.isAnimating || targetPageIndex < 0 || targetPageIndex >= this.pages.length) return

    this.isAnimating = true

    // 根据 viewMode 确定当前可见页索引
    const currentPageIndex = this.viewMode === 'double'
      ? this.currentSpread * 2
      : this.currentSpread

    const currentPage = this.pages[currentPageIndex]
    const targetPage = this.pages[targetPageIndex]

    if (!currentPage || !targetPage) {
      this.isAnimating = false
      return
    }

    // 使用 GSAP 实现翻页动画
    await gsap.to(currentPage.rotation, {
      y: -Math.PI * 0.95,
      duration: this.config.flipDuration,
      ease: 'power2.inOut',
    })

    this.currentSpread = this.viewMode === 'double'
      ? Math.floor(targetPageIndex / 2)
      : targetPageIndex

    this.arrangePages()

    this.isAnimating = false
  }

  /**
   * 翻到下一页
   */
  async flipNext(): Promise<void> {
    const step = this.viewMode === 'double' ? 2 : 1
    const nextIndex = (this.currentSpread + 1) * step
    if (nextIndex < this.pages.length) {
      await this.flipTo(nextIndex)
    }
  }

  /**
   * 翻到上一页
   */
  async flipPrev(): Promise<void> {
    const step = this.viewMode === 'double' ? 2 : 1
    const prevIndex = (this.currentSpread - 1) * step
    if (prevIndex >= 0) {
      await this.flipTo(prevIndex)
    }
  }

  /**
   * 缩放
   */
  zoom(scale: number): void {
    const clampedScale = Math.max(0.25, Math.min(4, scale))
    gsap.to(this.camera.position, {
      z: 1200 / clampedScale,
      duration: 0.3,
      ease: 'power2.out',
    })
  }

  /**
   * 平移
   */
  pan(deltaX: number, deltaY: number): void {
    this.camera.position.x += deltaX
    this.camera.position.y -= deltaY
  }

  /**
   * 设置视图模式
   */
  setViewMode(mode: ViewMode): void {
    this.viewMode = mode
    this.arrangePages()
  }

  /**
   * 渲染循环
   */
  private animate = (): void => {
    requestAnimationFrame(this.animate)
    if (this.isVisible) {
      this.renderer.render(this.scene, this.camera)
    }
  }

  /**
   * 窗口大小变化处理
   */
  private handleResize = (): void => {
    if (!this.container) return

    const width = this.container.clientWidth
    const height = this.container.clientHeight

    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  private handleVisibilityChange = (): void => {
    this.isVisible = !document.hidden
  }

  /**
   * 获取当前页码（1-based）
   */
  getCurrentPage(): number {
    if (this.viewMode === 'double') {
      return this.currentSpread * 2 + 1
    }
    return this.currentSpread + 1
  }

  /**
   * 获取总页数
   */
  getTotalPages(): number {
    return this.pages.length
  }

  /**
   * 是否正在动画中
   */
  getIsAnimating(): boolean {
    return this.isAnimating
  }

  /**
   * 销毁引擎
   */
  destroy(): void {
    window.removeEventListener('resize', this.handleResize)
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    this.renderer.dispose()
    this.pages.forEach((page) => {
      if (page.geometry) page.geometry.dispose()
      // dispose 所有 material
      const materials = Array.isArray(page.material) ? page.material : [page.material]
      materials.forEach((mat) => mat.dispose())
    })
    this.pageTextures.forEach((tex) => tex.dispose())
    this.pageMaterials.forEach((mat) => mat.dispose())
    if (this.container && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }
}
