import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { FLOOR_BOARDS, FLOOR_TINT, WALL_GRADIENT, WALL_TILE_M, WALL_TILE_PX, boardShades, patternSpots, wallColourAt } from './textures'

/** The cosier room's wall and floor (T-0239 Design §1, §2). */
describe('the wall', () => {
  it('keeps its colour gradient by height: the old stops, pale at the top and deeper near the floor', () => {
    for (const wallpaper of ['lavender', 'midnight'] as const) {
      for (const [h, hex] of WALL_GRADIENT[wallpaper]) expect(wallColourAt(wallpaper, h).getHexString()).toBe(new THREE.Color(hex).getHexString())
      // halfway between two stops: halfway between their colours
      const mid = wallColourAt(wallpaper, 1.45)
      const want = new THREE.Color(WALL_GRADIENT[wallpaper][1][1]).lerp(new THREE.Color(WALL_GRADIENT[wallpaper][2][1]), 0.5)
      expect(mid.r).toBeCloseTo(want.r, 5)
      // the floor is deeper than the top
      expect(wallColourAt(wallpaper, 0).getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(wallColourAt(wallpaper, 8).getHSL({ h: 0, s: 0, l: 0 }).l)
    }
  })

  it('repeats one 0.24 m tile of 512 px both ways', () => {
    expect(WALL_TILE_M).toBe(0.24)
    expect(WALL_TILE_PX).toBe(512)
  })

  it('stars on lavender: about six five-point stars of 7 to 10 mm, a few in deep lilac, plus tiny dots', () => {
    const spots = patternSpots('lavender', 'stars')
    const stars = spots.filter((s) => s.kind === 'star')
    expect(stars).toHaveLength(6)
    for (const s of stars) {
      expect(s.size).toBeGreaterThanOrEqual(0.007)
      expect(s.size).toBeLessThanOrEqual(0.01)
      expect(s.alpha).toBeGreaterThanOrEqual(0.55)
      expect(s.alpha).toBeLessThanOrEqual(0.85)
    }
    expect(stars.some((s) => s.deep)).toBe(true)
    expect(spots.some((s) => s.kind === 'dot')).toBe(true)
  })

  it('flowers: four of 12 to 16 mm in a half-drop repeat; stripes: no motifs; the same every load', () => {
    for (const wallpaper of ['lavender', 'midnight'] as const) {
      const flowers = patternSpots(wallpaper, 'flowers')
      expect(flowers).toHaveLength(4)
      for (const f of flowers) {
        expect(f.size).toBeGreaterThanOrEqual(0.012)
        expect(f.size).toBeLessThanOrEqual(0.016)
      }
      // the second column dropped half a row
      const cols = [...new Set(flowers.map((f) => f.u))]
      expect(cols).toHaveLength(2)
      expect(patternSpots(wallpaper, 'stripes')).toEqual([])
      expect(patternSpots(wallpaper, 'stars')).toEqual(patternSpots(wallpaper, 'stars'))
    }
    // midnight stars: today's gold dots and twinkles
    expect(patternSpots('midnight', 'stars').every((s) => s.kind === 'dot' || s.kind === 'twinkle')).toBe(true)
  })
})

describe('the floor', () => {
  it('has warmer boards: six to a 0.8 m tile, each its own seeded shade, the same every load', () => {
    expect(FLOOR_BOARDS).toBe(6)
    expect(FLOOR_TINT).toBe('#f6e3cc')
    const a = boardShades()
    expect(a).toHaveLength(6)
    expect(boardShades()).toEqual(a)
    expect(new Set(a.map((s) => s.alpha.toFixed(4))).size).toBe(6)
  })
})
