import { describe, expect, it } from 'vitest'
import { addDays } from '../creatures/days'
import { GARDEN_PICTURES } from './gardenArt'
import { benchDays, cornerOf, dayPlace, KIND_HEIGHT, mapGarden, TREE_BOOKS } from './mapLayout'
import type { MapPlant } from './mapLayout'
import { CORNERS, cornerSeason, fromCorner, fromPath, groundName, MAP } from './mapShape'
import type { LayoutId } from './mapShape'
import { PLANT_KIND_IDS } from './plants'
import { SEASONS } from './seasons'

const LAYOUTS: LayoutId[] = ['tall', 'wide']
const KINDS = Object.keys(KIND_HEIGHT)
/** a made-up year: n books, evenly over it or all from one day on */
const year = (n: number, day = (i: number) => addDays('2026-01-02', Math.floor((i * 360) / Math.max(1, n)))): MapPlant[] =>
  Array.from({ length: n }, (_, i) => ({ id: `b${i}`, since: day(i), growth: 1, reads: 1, kind: { id: KINDS[(i * 17 + 5) % KINDS.length] }, book: { title: `Book ${String((i * 7) % n).padStart(3, '0')}` } }))
const all = (id: LayoutId, plants: MapPlant[], y = 2026) => mapGarden(id, { year: y, plants }).corners.flatMap((c) => c.plants)
const summer = (i: number) => addDays('2026-06-01', i % 92)

describe('the corners of the map', () => {
  it.each(LAYOUTS)('gives every finished book exactly one plant, inside its corner and off the path (%s)', (id) => {
    const m = MAP[id]
    for (const plants of [year(0), year(1), year(3), year(40), year(130), year(60, summer), year(130, summer)]) {
      const placed = all(id, plants)
      expect(placed.map((p) => p.plant.id).sort()).toEqual(plants.map((p) => p.id).sort())
      expect(new Set(placed.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`)).size).toBe(plants.length)
      for (const p of placed) {
        expect(p.corner).toBe(cornerOf(p.plant.since!))
        expect(fromCorner(m, p.corner, p.x, p.y)).toBeLessThan(0)
        expect(fromPath(m, p.x, p.y)).toBeGreaterThan(m.band / 2)
      }
    }
  })

  it('puts December in the winter corner of its own year, with January and February', () => {
    expect(['2026-12-01', '2026-12-31', '2026-01-01', '2026-02-28', '2028-02-29'].map(cornerOf)).toEqual([0, 0, 0, 0, 0])
    expect(['2026-03-01', '2026-05-31', '2026-06-01', '2026-08-31', '2026-09-01', '2026-11-30'].map(cornerOf)).toEqual([1, 1, 2, 2, 3, 3])
    expect(CORNERS).toEqual(['winter', 'spring', 'summer', 'autumn'])
  })

  it('stands close and even: no two plants nearer than a good half of their share of the ground', () => {
    for (const id of LAYOUTS)
      for (const n of [12, 33, 60]) {
        const placed = all(id, year(n, summer))
        const gaps = placed.map((a) => Math.min(...placed.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y))))
        const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length
        expect(Math.min(...gaps)).toBeGreaterThan(mean * 0.6)
        expect(Math.min(...gaps)).toBeGreaterThan(id === 'tall' && n === 60 ? 11 : 14)
      }
  })

  it('stands the tall ones behind, up and outside', () => {
    for (const id of LAYOUTS)
      for (const [corner, from] of [[0, '2026-01-01'], [1, '2026-03-01'], [2, '2026-06-01'], [3, '2026-09-01']] as const) {
        const placed = all(id, year(40, (i) => addDays(from, i)))
        const mean = (list: typeof placed, k: 'x' | 'y') => list.reduce((s, p) => s + p[k], 0) / list.length
        const tall = placed.filter((p) => KIND_HEIGHT[p.plant.kind.id] >= 1.8)
        const low = placed.filter((p) => KIND_HEIGHT[p.plant.kind.id] <= 0.6)
        const out = corner === 0 || corner === 3 ? -1 : 1
        if (corner < 2) expect(mean(tall, 'y')).toBeLessThan(mean(low, 'y'))
        else expect(mean(tall, 'x') * out).toBeGreaterThan(mean(low, 'x') * out)
      }
  })

  it('gives the same garden for the same books, whatever was asked before', () => {
    const a = JSON.stringify(mapGarden('tall', { year: 2026, plants: year(57) }))
    mapGarden('tall', { year: 2025, plants: year(130, (i) => addDays('2025-06-01', i % 90)) })
    expect(JSON.stringify(mapGarden('tall', { year: 2026, plants: year(57) }))).toBe(a)
  })

  it('a new book moves hardly anything: most often nothing, never a plant across its corner', () => {
    for (const id of LAYOUTS) {
      const books = year(90, (i) => addDays('2026-06-01', i))
      const m = MAP[id]
      const wide = m.W / 2 - m.gap - m.side
      let still = 0
      let seen = 0
      for (let n = 8; n < 90; n++) {
        const before = all(id, books.slice(0, n))
        const after = new Map(all(id, books.slice(0, n + 1)).map((p) => [p.plant.id, p]))
        const moves = before.map((p) => Math.hypot(p.x - after.get(p.plant.id)!.x, p.y - after.get(p.plant.id)!.y))
        seen += moves.length
        still += moves.filter((d) => d < 1).length
        const step = Math.sqrt((wide * wide) / n)
        // at most one place further, to make room for a taller one
        expect(Math.max(...moves), `${id} ${n}`).toBeLessThan(step * 1.6)
      }
      expect(still / seen).toBeGreaterThan(0.8)
    }
  })

  it('spreads the finishes with no day evenly over the four corners', () => {
    const plants = year(30).map((p) => ({ ...p, since: undefined }))
    const map = mapGarden('tall', { year: 0, plants, days: Array.from({ length: 20 }, (_, i) => addDays('2026-01-01', i)) })
    expect(map.corners.map((c) => c.plants.length)).toEqual([8, 8, 7, 7])
    expect(map.benches).toEqual([])
  })

  it('draws a new book as a sprout, a re-read a little bigger, and every second one mirrored', () => {
    const [grown] = all('tall', [{ ...year(1)[0], kind: { id: 'oak' } }])
    const [again] = all('tall', [{ ...year(1)[0], kind: { id: 'oak' }, reads: 2 }])
    const [young] = all('tall', [{ ...year(1)[0], kind: { id: 'oak' }, growth: 0.1 }])
    expect([grown.picture, again.picture, young.picture]).toEqual(['oak', 'oak', 'sprout'])
    expect(again.unit / grown.unit).toBeCloseTo(1.12)
    expect(grown.unit).toBeLessThanOrEqual(MAP.tall.cap)
    expect(all('wide', year(20, summer)).filter((p) => p.mirrored)).toHaveLength(10)
  })

  it('knows the height and the picture of every kind there is', () => {
    for (const id of PLANT_KIND_IDS) {
      expect(KIND_HEIGHT[id], id).toBeGreaterThan(0)
      expect(GARDEN_PICTURES[id], id).toBeDefined()
    }
    expect(KINDS).toHaveLength(45)
  })
})

describe('the path', () => {
  it.each(LAYOUTS)('gives all 366 days of a leap year their own place on the path (%s)', (id) => {
    const m = MAP[id]
    const days = Array.from({ length: 366 }, (_, i) => addDays('2028-01-01', i))
    const at = days.map((d) => dayPlace(m, d))
    for (const p of at) expect(Math.abs(fromPath(m, p.x, p.y))).toBeLessThan(m.band / 2)
    let least = Infinity
    for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y))
    // stones are 2.75 px in radius on a phone, 4.5 on a computer
    expect(least).toBeGreaterThan(id === 'tall' ? 3.9 : 6)
  })

  it('starts the year at the upper left and runs clockwise', () => {
    const m = MAP.tall
    const [jan, apr, jul, oct, dec] = ['2026-01-10', '2026-04-15', '2026-07-15', '2026-10-15', '2026-12-10'].map((d) => dayPlace(m, d))
    expect(jan.x < m.cx && jan.y < m.cy).toBe(true)
    expect(apr.x > m.cx && apr.y < m.cy).toBe(true)
    expect(jul.x > m.cx && jul.y > m.cy).toBe(true)
    expect(oct.x < m.cx && oct.y > m.cy).toBe(true)
    expect(dec.x < m.cx && dec.y < m.cy && dec.y > jan.y).toBe(true)
  })
})

describe('the benches', () => {
  const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

  it('stands one a month at most, by the middle of that month’s best run of seven or more', () => {
    expect(benchDays(run('2026-03-02', 6))).toEqual([])
    expect(benchDays(run('2026-03-02', 7))).toEqual(['2026-03-05'])
    expect(benchDays([...run('2026-03-01', 7), ...run('2026-03-10', 15)])).toEqual(['2026-03-17'])
    const whole = benchDays(run('2026-01-01', 365))
    expect(whole).toHaveLength(12)
    expect(new Set(whole.map((d) => d.slice(0, 7))).size).toBe(12)
  })

  it('never within 18 days of the last one', () => {
    expect(benchDays([...run('2026-03-22', 9), ...run('2026-04-02', 9)])).toEqual(['2026-03-26'])
  })

  it('lets a repaired day carry a run, but no bench stands by it', () => {
    expect(benchDays(run('2026-03-02', 7), new Set(['2026-03-05']))).toEqual(['2026-03-04'])
  })

  it('stands them on the inside of the path, between the loop and the middle', () => {
    for (const id of LAYOUTS) {
      const m = MAP[id]
      const map = mapGarden(id, { year: 2026, plants: [], days: run('2026-01-01', 365) })
      expect(map.benches).toHaveLength(12)
      for (const b of map.benches) expect(fromPath(m, b.x, b.y)).toBeLessThan(-m.band / 2)
      expect(map.lanterns).toHaveLength(8)
      for (const l of map.lanterns) expect(fromPath(m, l.x, l.y)).toBeGreaterThan(m.band / 2)
    }
  })
})

describe('the one setting', () => {
  it('dresses the whole garden in the real season, or each corner in its own', () => {
    for (const s of SEASONS) {
      expect(([0, 1, 2, 3] as const).map((c) => cornerSeason(c, s, false))).toEqual([s, s, s, s])
      expect(([0, 1, 2, 3] as const).map((c) => cornerSeason(c, s, true))).toEqual([...CORNERS])
    }
    expect([groundName('tall', false), groundName('wide', true)]).toEqual(['ground-tall', 'ground-own-wide'])
    // whichever is chosen, its ground is there
    for (const id of LAYOUTS) expect(GARDEN_PICTURES[groundName(id)], groundName(id)).toHaveLength(4)
  })
})

it('has forty places for books in the reading tree, all in its crown', () => {
  expect(new Set(TREE_BOOKS.map(String)).size).toBe(40)
  for (const [x, y] of TREE_BOOKS) expect((x / 1) ** 2 + ((y + 1.2) / 0.7) ** 2).toBeLessThan(1)
})
