import { describe, expect, it } from 'vitest'
import { sceneColumns } from '#/components/garden/gardenView'
import { BED_D, BED_W, gardenLayout } from './view'
import { GOLD_SCALE, MARK_R, MARK_SIZE, PATH_PLACES, STONE_MIN, keepOut, markAt, markPoint, markScale, pathFit, pathPoint, yearLayout } from './pathView'
import { yearPaths, pathStones } from './path'
import type { Book } from '../library'
import { addDays } from '../creatures/days'

/**
 * The path's layout (T-0135 Done when 9): for 1, 3, 6 and 12 beds, in the phone's one column and
 * in the 3D view's columns, a full year of stone days lies in the grass only — never on a bed's
 * earth, in the hedge band, in the item strip or on the scenery in the corners — no two stones
 * overlap, every stone is at least 0.14 units across, and a stone never moves when a later day is
 * added.
 */

const CASES = [1, 3, 6, 12].flatMap((beds) => [
  { beds, columns: 1, view: 'phone' },
  { beds, columns: sceneColumns(beds), view: '3D' },
])

type Box = { x0: number; z0: number; x1: number; z1: number }
const hits = (p: { x: number; z: number }, r: number, b: Box) => p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1

describe('the path lies in the grass (T-0135 Done when 9)', () => {
  for (const { beds, columns, view } of CASES) {
    it(`${beds} beds, ${view} (${columns} across): a full year stays off the beds, the hedge band, the strip and the scenery`, () => {
      const fit = pathFit(beds, columns)
      const layout = yearLayout(beds, columns, true)
      const earth: Box[] = layout.beds.map((b) => ({ x0: b.x, z0: b.z, x1: b.x + BED_W, z1: b.z + BED_D }))
      const out = keepOut(layout)
      // every stone as big as a gold one: the worst case
      const r = (fit.stone * GOLD_SCALE) / 2
      expect(fit.stone).toBeGreaterThanOrEqual(STONE_MIN)
      const points = Array.from({ length: PATH_PLACES }, (_, i) => pathPoint(fit, i))
      for (const [i, p] of points.entries()) {
        for (const b of earth) expect(hits(p, r, b), `place ${i} on a bed`).toBe(false)
        for (const b of out) expect(hits(p, r, b), `place ${i} in the ${b.what}`).toBe(false)
        expect(p.x - r).toBeGreaterThanOrEqual(0)
        expect(p.x + r).toBeLessThanOrEqual(layout.width)
        for (const side of ['lantern', 'bench'] as const) {
          const m = markPoint(fit, i, side)
          for (const b of earth) expect(hits(m, MARK_R, b), `${side} at ${i} on a bed`).toBe(false)
          for (const b of out) expect(hits(m, MARK_R, b), `${side} at ${i} in the ${b.what}`).toBe(false)
        }
      }
      // no two stones overlap
      for (let a = 0; a < points.length; a++)
        for (let b = a + 1; b < points.length; b++) {
          const d = Math.hypot(points[a].x - points[b].x, points[a].z - points[b].z)
          expect(d, `places ${a} and ${b}`).toBeGreaterThanOrEqual(r * 2 - 1e-9)
        }
    })
  }

  it('starts at the top left, by the first bed, and ends at the bottom by the last bed', () => {
    for (const { beds, columns } of CASES) {
      const fit = pathFit(beds, columns)
      const layout = yearLayout(beds, columns, true)
      const first = pathPoint(fit, 0)
      const lastBed = layout.beds.at(-1)!
      expect(first.x).toBeLessThan(layout.width / 2)
      expect(first.z).toBeLessThan(layout.beds[0].z + BED_D)
      expect(pathPoint(fit, PATH_PLACES - 1).z).toBeGreaterThan(lastBed.z - 1)
    }
  })

  it('keeps a stone in its place when a later day is added (yesterday’s path is today’s path)', () => {
    const fit = pathFit(3, 1)
    const before = Array.from({ length: 100 }, (_, i) => pathPoint(fit, i))
    const after = Array.from({ length: 101 }, (_, i) => pathPoint(fit, i))
    expect(after.slice(0, 100)).toEqual(before)
    // the fit itself depends on the beds and the columns only
    expect(pathFit(3, 1)).toBe(fit)
  })

  it('gives a small garden extra grass below its last bed, and leaves the beds where they were', () => {
    const plain = gardenLayout(1, 1)
    const roomy = yearLayout(1, 1, true)
    expect(pathFit(1, 1).extra).toBeGreaterThan(0)
    expect(roomy.depth).toBeGreaterThan(plain.depth)
    expect(roomy.beds).toEqual(plain.beds)
    // a garden with room to spare keeps its size, and a garden without a path is unchanged
    expect(pathFit(12, 1).extra).toBe(0)
    expect(yearLayout(12, 1, true)).toEqual(gardenLayout(12, 1))
    expect(yearLayout(1, 1, false)).toEqual(plain)
  })
})

describe('marks stand beside a stone, never on one (T-0135 review, fix 4)', () => {
  it('puts every bench and lantern in a place of its own, sized to fit, clear of every stone', () => {
    // read every day of the year, a series finished every few weeks: the three-row cross-overs are full
    const days = Array.from({ length: 330 }, (_, i) => addDays('2026-01-01', i))
    let n = 0
    const books: Book[] = [
      { id: 'log', title: 'Log', authors: [], color: '#333', status: 'reading', addedAt: 0, readingLog: Object.fromEntries(days.map((d) => [d, 0.1])) },
      ...Array.from({ length: 24 }, (_, i): Book => ({
        id: `s${i}`, title: `S${i}`, authors: [], color: '#555', status: 'read', addedAt: ++n,
        series: `Series ${Math.floor(i / 2)}`, seriesIndex: (i % 2) + 1, finished: [addDays('2026-01-05', i * 13)],
      })),
    ]
    const path = yearPaths(pathStones(books, '2026-12-31')).get(2026)!
    expect(path.benches).toBeGreaterThan(40)
    expect(path.lanterns).toBeGreaterThan(5)
    for (const beds of [1, 3, 6, 12])
      for (const columns of [1, sceneColumns(beds)]) {
        const fit = pathFit(beds, columns)
        const mark = (MARK_SIZE * markScale(fit)) / 2
        const stoneR = (fit.stone * GOLD_SCALE) / 2
        const points = path.stones.map((s) => pathPoint(fit, s.place))
        for (const s of path.stones)
          for (const m of s.marks.filter((x) => x.kind === 'bench' || x.kind === 'lantern')) {
            expect(m.place, `${m.kind} of ${s.day} has a place`).toBeDefined()
            const at = markAt(fit, s.place, m)
            for (const [i, p] of points.entries())
              expect(Math.hypot(at.x - p.x, at.z - p.z), `${m.kind} of ${s.day} on the stone of ${path.stones[i].day}`).toBeGreaterThanOrEqual(mark + stoneR - 1e-9)
          }
      }
  })
})
