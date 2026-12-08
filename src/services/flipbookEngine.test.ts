import { describe, expect, it, vi } from 'vitest'
import gsap from 'gsap'
import { Mesh, PlaneGeometry } from 'three'
import type { PageData } from '@/types'
import { FlipBookEngine } from './flipbookEngine'

function createPage(pageNumber: number, width: number, height: number): PageData {
  return {
    id: `page_${pageNumber}`,
    pageNumber,
    imageUrl: '',
    thumbnailUrl: '',
    width,
    height,
  }
}

describe('3D viewer navigation', () => {
  it('reports the selected right page after animating to the next spread', async () => {
    const onFlipComplete = vi.fn()
    const engine: FlipBookEngine = Object.assign(Object.create(FlipBookEngine.prototype), {
      pageData: [1, 2, 3, 4].map((page) => createPage(page, 300, 432)),
      currentSpread: 0,
      viewMode: 'double',
      isAnimating: false,
      flipGroup: null,
      leftPageMesh: { visible: true },
      rightPageMesh: { visible: true },
      preloadSpread: vi.fn().mockResolvedValue(undefined),
      setPageTex: vi.fn(),
      beginFlipSetup: vi.fn().mockImplementation(function (this: { flipGroup: unknown }) {
        this.flipGroup = { rotation: { y: 0 } }
      }),
      cleanupFlipGroup: vi.fn(),
      onFlipComplete,
    })
    const animation = vi.spyOn(gsap, 'to').mockImplementation((_target, vars) => {
      vars.onComplete?.()
      return new gsap.core.Tween({}, { duration: 0 })
    })
    try {
      await engine.flipTo(3)
      expect(engine.isPageVisible(3)).toBe(true)
      expect(onFlipComplete).toHaveBeenCalledWith(4)
    } finally {
      animation.mockRestore()
    }
  })

  it('fits the selected landscape page when switching to single-page mode', async () => {
    const leftPageMesh = new Mesh(new PlaneGeometry(400, 576))
    const rightPageMesh = new Mesh(new PlaneGeometry(400, 576))
    const engine: FlipBookEngine = Object.assign(Object.create(FlipBookEngine.prototype), {
      pageData: [createPage(1, 300, 432), createPage(2, 432, 300)],
      PAGE_H: 576,
      PAGE_W: 400,
      leftPageMesh,
      rightPageMesh,
      updateBindingVisibility: vi.fn(),
      rebuildPaperEdges: vi.fn(),
      fitCamera: vi.fn(),
      loadTex: vi.fn().mockResolvedValue(undefined),
      preloadSpread: vi.fn().mockResolvedValue(undefined),
      setPageTex: vi.fn(),
    })
    try {
      engine.setViewMode('single', 1)
      await Promise.resolve()
      expect(leftPageMesh.geometry.parameters.width / leftPageMesh.geometry.parameters.height)
        .toBeCloseTo(432 / 300)
      expect(rightPageMesh.visible).toBe(false)
      engine.setViewMode('double', 1)
      await Promise.resolve()
      expect(leftPageMesh.geometry.parameters.width / leftPageMesh.geometry.parameters.height)
        .toBeCloseTo(300 / 432)
      expect(rightPageMesh.visible).toBe(true)
    } finally {
      leftPageMesh.geometry.dispose()
      rightPageMesh.geometry.dispose()
    }
  })
})
