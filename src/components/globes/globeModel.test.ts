import { describe, expect, it } from 'vitest'
import { BIG_PIECES, FULL_DAYS, GLOBE_SEASONS, MEDIUM_PIECES, SMALL_PIECES } from '#/lib/snowGlobes'
import type { Globe, GlobeYear } from '#/lib/snowGlobes'
import type { Season } from '#/lib/garden/seasons'
import { paint } from '../ChristmasRoom'
import { globeParts, trianglesOf } from './globeModel'
import { TRIANGLE_BUDGET, roomGeometry, shelfCount } from './globeRoomModel'
import { shelfGlobeX } from './ShelfGlobe'

const full = (season: Season, year = 2026): Globe => ({
  season,
  year,
  days: FULL_DAYS,
  fill: 1,
  small: [...SMALL_PIECES[season]],
  medium: [...MEDIUM_PIECES[season]],
  big: [...BIG_PIECES[season]],
  full: true,
})

describe('the shelf globe (D-0141 §5)', () => {
  it('stays within 3 draw calls and 1,500 triangles, even full', () => {
    for (const s of GLOBE_SEASONS) {
      const p = globeParts(full(s), [0, 0, 0], 0.045, 'shelf')
      const geos = [paint(p.solid), paint(p.glass), paint(p.glow)].filter(Boolean)
      expect(geos.length).toBeLessThanOrEqual(3)
      expect(geos.reduce((n, g) => n + trianglesOf(g), 0)).toBeLessThanOrEqual(1500)
    }
  })

  it('keeps clear of the reading stack, the mug and the vase, and is left out when nothing is free', () => {
    const x = shelfGlobeX({ caseWidth: 1.6, portrait: false, stack: { left: 0.5, right: 0.75 }, mugX: null })
    expect(x).not.toBeNull()
    expect(x! + 0.055 <= 0.49 || x! - 0.055 >= 0.76).toBe(true)
    expect(shelfGlobeX({ caseWidth: 0.3, portrait: true, stack: { left: -0.15, right: 0.15 } })).toBeNull()
  })
})

describe('the globe room (60 draw calls, 20,000 triangles)', () => {
  const year = (y: number): GlobeYear => ({ year: y, globes: GLOBE_SEASONS.map((s) => full(s, y)) })
  it('stays within budget however many years stand there', () => {
    for (const n of [1, 3, 8, 15]) {
      const years = Array.from({ length: n }, (_, i) => year(2026 + i))
      const g = roomGeometry(years)
      expect(g.triangles).toBeLessThanOrEqual(TRIANGLE_BUDGET)
      // three merged meshes, however many globes
      expect([g.solid, g.glass, g.glow].filter(Boolean).length).toBe(3)
      expect(g.shelves).toBe(shelfCount(n))
    }
  })
  it('always shows at least 3 shelves, and one more for the next year', () => {
    expect(shelfCount(1)).toBe(3)
    expect(shelfCount(3)).toBe(4)
  })
})
