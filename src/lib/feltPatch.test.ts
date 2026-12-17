import { describe, expect, it } from 'vitest'
import { patchPath, threadDashes } from './feltPatch'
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

describe('the thread on a ring’s yarn (T-0230)', () => {
  const sum = (s: string) => s.split(' ').map(Number).reduce((a, b) => a + b, 0)

  it('runs stitches over the filled part only, and the pattern adds up to the whole circle', () => {
    const total = 97.39
    const d = threadDashes(40, total)
    expect(sum(d)).toBeCloseTo(total, 1)
    const parts = d.split(' ').map(Number)
    const stitched = parts.filter((_, i) => i % 2 === 0).length * 2.2 + (parts.length / 2 - 1) * 2.2
    expect(stitched).toBeLessThanOrEqual(40)
    expect(parts.at(-1)).toBeGreaterThan(total - 40)
  })

  it('has no stitches when nothing is filled yet', () => {
    expect(threadDashes(0, 97.39)).toBe('0 97.39')
    expect(threadDashes(1, 97.39)).toBe('0 97.39')
  })
})
