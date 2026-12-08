import { describe, expect, it } from 'vitest'
import { calculateFitDistance, calculatePageWidth } from './viewerLayout'

describe('viewer layout calculations', () => {
  it('preserves portrait and landscape page ratios', () => {
    expect(calculatePageWidth(595, 842, 600)).toBeCloseTo(423.99, 1)
    expect(calculatePageWidth(842, 595, 600)).toBeCloseTo(849.08, 1)
  })

  it('uses the limiting viewport dimension when fitting the spread', () => {
    const wideViewport = calculateFitDistance(1600, 700, 424, 600)
    const narrowViewport = calculateFitDistance(700, 1000, 424, 600)
    expect(wideViewport).toBeGreaterThan(0)
    expect(narrowViewport).toBeGreaterThan(wideViewport)
  })

  it('returns a safe fallback for invalid page dimensions', () => {
    expect(calculatePageWidth(0, 0, 600)).toBeCloseTo(424.2, 1)
  })
})
