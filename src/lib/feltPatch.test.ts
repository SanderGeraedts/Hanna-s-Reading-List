import { describe, expect, it } from 'vitest'
import { patchPath } from './feltPatch'
import type { PatchShape } from './feltPatch'

const points = (d: string) =>
  d
    .slice(1, -1)
    .split('L')
    .map((p) => p.split(' ').map(Number) as [number, number])

describe('felt patch shapes (T-0230)', () => {
  const shapes: PatchShape[] = ['circle', 'star', 'heart', 'scallop', 'square']

  it.each(shapes)('a %s stays inside its 40 × 40 box and is a closed path', (shape) => {
    const d = patchPath(shape)
    expect(d.startsWith('M')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    for (const [x, y] of points(d)) {
      expect(x).toBeGreaterThanOrEqual(1)
      expect(x).toBeLessThanOrEqual(39)
      expect(y).toBeGreaterThanOrEqual(1)
      expect(y).toBeLessThanOrEqual(39)
    }
  })

  it.each(shapes)('the stitch line of a %s runs inside its edge', (shape) => {
    const spread = (d: string) => {
      const xs = points(d).map(([x]) => x)
      return Math.max(...xs) - Math.min(...xs)
    }
    expect(spread(patchPath(shape, 0.78))).toBeLessThan(spread(patchPath(shape)) - 4)
  })

  it('a star has five points: its radius rises and falls five times', () => {
    const r = points(patchPath('star')).map(([x, y]) => Math.hypot(x - 20, y - 20))
    const peaks = r.filter((v, i) => v > r[(i + r.length - 1) % r.length] && v >= r[(i + 1) % r.length])
    expect(peaks).toHaveLength(5)
  })
})
