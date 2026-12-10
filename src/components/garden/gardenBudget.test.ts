import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import { drawCost } from '../creatures/shopModels'
import { deriveGarden } from '#/lib/garden/garden'
import type { Plant } from '#/lib/garden/garden'
import { DETAILED_PLANTS, GARDEN_ITEMS, ITEM_SLOTS, SPOTS_PER_BED } from '#/lib/garden/numbers'
import { PLANT_KINDS, PLANT_KIND_IDS } from '#/lib/garden/plants'
import { SEASONS } from '#/lib/garden/seasons'
import { gardenLayout, project, slotPoint, spotPoint } from '#/lib/garden/view'
import { sceneColumns, sceneView } from './gardenView'
import { CONSTELLATIONS } from '#/lib/stars/constellations'
import { buildNightSky } from './skyModel'
import type { SkyDot } from './skyModel'
import { buildBeds, buildGround, buildItem, buildPlant, buildPlantField, buildScenery, buildShadows, buildVisitors, buildWeather, lookOf } from './plantModel'
import { SCENERY_IDS } from '#/lib/garden/scenery'
import { WEATHERS } from '#/lib/garden/weather'
import type { GardenWeather } from '#/lib/garden/weather'
import type { GardenPath, PathStone, StoneMark } from '#/lib/garden/path'
import { pathFit } from '#/lib/garden/pathView'
import { buildPath } from './pathModel'
import { buildMusic } from './musicModel'
import { yearLayout } from '#/lib/garden/pathView'
import { musicPlaces } from '#/lib/garden/musicView'
import { buildCorner } from './cornerModel'
import { cornerPlaces } from '#/lib/garden/cornerView'
import { LEAF_CAP, POND_MAX, TREE_LOOK, TREE_MAX_HEIGHT, treeGrowth } from '#/lib/garden/corner'
import type { YearCorner } from '#/lib/garden/corner'
import { SURPRISES, VISITORS } from '#/lib/garden/gardenDay'
import type { GardenDay } from '#/lib/garden/gardenDay'
import { dayPlaces, walkStops } from '#/lib/garden/dayView'
import type { YearMusic } from '#/lib/garden/music'
import { FAMILY_OF, GENRE_INSTRUMENT } from '#/lib/music/instruments'
import { SPECIES } from '#/lib/creatures/species'
import { VISIT_DOINGS } from '#/lib/garden/creatureVisits'
import { VISITOR_TRIANGLES, buildVisitor } from './creatureModel'
import type { Instrument } from '#/lib/music/instruments'
import { HILL_TRIANGLES, buildSheepHill, hillPlace } from './sheepModel'
import { SHEEP_SHOWN, shownSheep } from '#/lib/garden/sheep'
import type { SheepKind } from '#/lib/garden/sheep'

const INSTRUMENTS_USED: Instrument[] = [...new Set(Object.values(GENRE_INSTRUMENT))]

/**
 * The 3D garden's budget (T-0062 Done when 1, D-0051 §6): the fullest garden on
 * screen — a hundred plants over nine beds, every garden item, the visitors and
 * the snow — stays at or under **60 draw calls and 20,000 triangles**, the den's
 * budget on a phone-grade setting, measured with the den's own `drawCost`.
 *
 * Also: one plant is one draw call, so the count grows with the beds and not
 * with the plants; and every spot of the fullest garden stays inside the canvas,
 * which is what puts the spot buttons over the plants.
 */

const CALLS = 60
const TRIANGLES = 20_000

let next = 0
const finished = (day: string, over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: next,
  finished: [day],
  readingLog: { [day]: 0.4 },
  ...over,
})

const GENRES = ['Fantasy', 'Romance', 'Thriller', 'Science fiction', 'Classics', 'Non-fiction', 'Humour', 'Poetry', 'Graphic novel']

/** A garden of `n` plants of every kind, in one year. */
function gardenOf(n: number, today: string) {
  next = 0
  const books = Array.from({ length: n }, (_, i) =>
    finished(addDays(`${today.slice(0, 4)}-01-01`, i % 300), { genres: [GENRES[i % GENRES.length]], pages: 90 + (i % 7) * 120 }),
  )
  return deriveGarden(books, [], { today })
}

/** The whole scene the garden draws, as `GardenScene` builds it. */
function build(
  plants: Plant[],
  beds: number,
  season: (typeof SEASONS)[number],
  items: number,
  visitors: number,
  front: 'low' | 'high' = 'low',
  weather?: GardenWeather,
) {
  const columns = sceneColumns(beds)
  const layout = gardenLayout(beds, columns)
  const root = new THREE.Group()
  root.add(buildGround(layout, season))
  root.add(buildBeds(layout, season))
  const shadows: Array<{ x: number; z: number; r: number }> = []
  const order = [...plants].sort((a, b) => b.bed - a.bed || b.spot - a.spot)
  const field: Array<{ look: ReturnType<typeof lookOf>; x: number; z: number }> = []
  order.forEach((p, i) => {
    const at = spotPoint(layout, p.bed, p.spot)
    shadows.push({ x: at.x, z: at.z, r: 0.3 + p.scale * 0.25 })
    if (i < DETAILED_PLANTS) {
      const mesh = buildPlant(lookOf(p, season), front)
      mesh.position.set(at.x, 0.13, at.z)
      root.add(mesh)
    } else field.push({ look: lookOf(p, season, true), x: at.x, z: at.z })
  })
  const behind = buildPlantField(field)
  if (behind) root.add(behind)
  root.add(buildShadows(shadows))
  GARDEN_ITEMS.slice(0, items).forEach((item, i) => {
    const at = slotPoint(layout, i % ITEM_SLOTS, ITEM_SLOTS)
    const mesh = buildItem(item.id, season)
    mesh.position.set(at.x, 0, at.z)
    root.add(mesh)
  })
  const guests = Array.from({ length: visitors }, (_, i) => ({ x: i, y: 1.2, z: i, colour: '#e2c05a' }))
  const flyers = buildVisitors(guests)
  if (flyers) root.add(flyers)
  // every piece of scenery she can have, and the heaviest weather (D-0083)
  const around = buildScenery(layout, SCENERY_IDS, season)
  if (around) root.add(around)
  const sky = buildWeather(layout, season, weather)
  if (sky) root.add(sky)
  return { root, layout }
}

describe('one plant is one draw call', () => {
  it('builds every kind, stage and season as a single mesh of its own', () => {
    for (const id of PLANT_KIND_IDS)
      for (const season of SEASONS)
        for (const sprout of [false, true]) {
          const mesh = buildPlant({ kind: PLANT_KINDS[id], sprout, season, blooming: true, night: false, height: 1.6 }, 'low')
          const cost = drawCost(mesh, false)
          expect(cost.calls, `${id} ${season}`).toBe(1)
          expect(cost.triangles, `${id} ${season}`).toBeLessThanOrEqual(400)
          expect(mesh.geometry.attributes.color, `${id} colour`).toBeDefined()
        }
  })

  it('keeps the whole scenery to one draw call, however much has arrived (D-0083 §2)', () => {
    for (const season of SEASONS) {
      const layout = gardenLayout(9, sceneColumns(9))
      const mesh = buildScenery(layout, SCENERY_IDS, season)
      expect(mesh, season).not.toBeNull()
      const cost = drawCost(mesh!, false)
      expect(cost.calls, season).toBe(1)
      expect(cost.triangles, season).toBeLessThanOrEqual(1500)
    }
    expect(buildScenery(gardenLayout(1, 1), [], 'summer')).toBeNull()
  })

  it('stays inside the budget in every weather (D-0083 §1)', () => {
    const year = gardenOf(100, '2026-10-15').years[0]
    for (const weather of WEATHERS) {
      const cost = drawCost(build(year.plants, year.beds, 'autumn', GARDEN_ITEMS.length, 6, 'low', weather).root, false)
      expect(cost.calls, weather).toBeLessThanOrEqual(CALLS)
      expect(cost.triangles, weather).toBeLessThanOrEqual(TRIANGLES)
    }
  })

  it('keeps a garden item to one draw call too', () => {
    for (const item of GARDEN_ITEMS)
      for (const season of SEASONS) {
        const cost = drawCost(buildItem(item.id, season), false)
        expect(cost.calls, item.id).toBe(1)
        expect(cost.triangles, item.id).toBeLessThanOrEqual(600)
      }
  })
})

describe('the fullest garden', () => {
  for (const season of SEASONS) {
    it(`stays within ${CALLS} draw calls and ${TRIANGLES} triangles in ${season}`, () => {
      const today = `2026-${season === 'winter' ? '12' : season === 'spring' ? '04' : season === 'summer' ? '07' : '10'}-15`
      const garden = gardenOf(100, today)
      const year = garden.years[0]
      const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6)
      const cost = drawCost(root, false)
      expect(cost.calls, `${season} draw calls`).toBeLessThanOrEqual(CALLS)
      expect(cost.triangles, `${season} triangles`).toBeLessThanOrEqual(TRIANGLES)
    })
  }

  it('stays within the den’s computer budget (80 draw calls, 40,000 triangles) with the front plants in full', () => {
    const year = gardenOf(114, '2026-07-15').years[0]
    const cost = drawCost(build(year.plants, year.beds, 'summer', GARDEN_ITEMS.length, 6, 'high').root, false)
    expect(cost.calls).toBeLessThanOrEqual(80)
    expect(cost.triangles).toBeLessThanOrEqual(40_000)
  })

  it('does not grow its draw calls with every extra plant', () => {
    const small = gardenOf(10, '2026-07-15').years[0]
    const big = gardenOf(114, '2026-07-15').years[0]
    const a = drawCost(build(small.plants, small.beds, 'summer', 2, 2).root, false)
    const b = drawCost(build(big.plants, big.beds, 'summer', 6, 6).root, false)
    expect(big.plants.length / small.plants.length).toBeGreaterThan(10)
    // ten times the plants, nowhere near ten times the cost
    expect(b.calls).toBeLessThan(a.calls * 3)
    expect(b.calls).toBeLessThanOrEqual(CALLS)
  })

  it('keeps every spot inside the canvas, so the buttons sit over the plants', () => {
    for (const beds of [1, 2, 5, 10]) {
      const layout = gardenLayout(beds, sceneColumns(beds))
      const view = sceneView(layout)
      for (let bed = 0; bed < beds; bed++)
        for (let spot = 0; spot < SPOTS_PER_BED; spot++) {
          const p = spotPoint(layout, bed, spot)
          const at = { x: ((p.x - 0) / layout.width) * 100, z: ((p.z - 0) / layout.depth) * 100 }
          expect(at.x, `bed ${bed} spot ${spot}`).toBeGreaterThanOrEqual(0)
          expect(at.x).toBeLessThanOrEqual(100)
          expect(at.z).toBeGreaterThanOrEqual(0)
          expect(at.z).toBeLessThanOrEqual(100)
        }
      expect(view.scale).toBeGreaterThan(0)
    }
  })
})

describe('the numbers for the record', () => {
  it('prints what the garden costs (T-0062, T-0065 Test)', () => {
    const rows: string[] = []
    for (const n of [1, 12, 50, 114]) {
      const year = gardenOf(n, '2026-10-15').years[0]
      const cost = drawCost(build(year.plants, year.beds, 'autumn', GARDEN_ITEMS.length, 6).root, false)
      const high = drawCost(build(year.plants, year.beds, 'autumn', GARDEN_ITEMS.length, 6, 'high').root, false)
      rows.push(`${n} plants / ${year.beds} beds: phone ${cost.calls} draw calls, ${Math.round(cost.triangles)} triangles; computer ${high.calls} / ${Math.round(high.triangles)}`)
    }
    // eslint-disable-next-line no-console
    console.log(`the 3D garden on a phone-grade setting:\n  ${rows.join('\n  ')}`)
    expect(rows).toHaveLength(4)
  })
})

/**
 * A full year of stepping stones (T-0135 Done when 2): 366 stones with gold stones, lanterns and
 * benches, on top of the fullest garden, in every season and weather — still at or under 60 draw
 * calls and 20,000 triangles. Instanced meshes are counted honestly here: every instance's
 * triangles, not just the one geometry's.
 */
function honestCost(root: THREE.Object3D): { calls: number; triangles: number } {
  const base = drawCost(root, false)
  let extra = 0
  root.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh
    if (!m.isInstancedMesh) return
    const g = m.geometry
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3
    extra += t * (m.count - 1)
  })
  return { calls: base.calls, triangles: base.triangles + extra }
}

function fullYearPath(): GardenPath {
  // a stone for every day of a leap year: the most a year can hold (the route has more places, for marks and breaks)
  const stones: PathStone[] = Array.from({ length: 366 }, (_, i) => {
    const marks: StoneMark[] = []
    if (i % 4 === 0) marks.push({ kind: 'gold', books: [] })
    if (i % 30 === 0) marks.push({ kind: 'lantern', series: ['A series'] })
    if ((i + 1) % 7 === 0) marks.push({ kind: 'bench' })
    return { day: addDays('2026-01-01', i), color: ['#7a3b2e', '#2e5a7a', '#d9c36a'][i % 3], book: {} as Book, marks, place: i }
  })
  return {
    year: 2026,
    stones,
    gold: stones.filter((s) => s.marks.some((m) => m.kind === 'gold')).length,
    lanterns: stones.filter((s) => s.marks.some((m) => m.kind === 'lantern')).length,
    benches: stones.filter((s) => s.marks.some((m) => m.kind === 'bench')).length,
  }
}

describe('a full year of stepping stones (T-0135)', () => {
  const path = fullYearPath()

  it('draws the whole path in five draw calls at most (plain, gold, the gold stones’ glow, lanterns, benches)', () => {
    const group = buildPath(pathFit(10, sceneColumns(10)), path, 'summer', true)!
    expect(drawCost(group, false).calls).toBeLessThanOrEqual(5)
    expect(group.children.every((c) => (c as THREE.InstancedMesh).isInstancedMesh)).toBe(true)
  })

  for (const season of SEASONS)
    for (const weather of WEATHERS) {
      it(`keeps the fullest garden with a full year of stones within budget in ${season}, ${weather}`, () => {
        const year = gardenOf(100, '2026-10-15').years[0]
        const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6, 'low', weather)
        const stones = buildPath(pathFit(year.beds, sceneColumns(year.beds)), path, season, season === 'winter')
        root.add(stones!)
        const cost = honestCost(root)
        expect(cost.calls, `${season} ${weather} draw calls`).toBeLessThanOrEqual(CALLS)
        expect(cost.triangles, `${season} ${weather} triangles`).toBeLessThanOrEqual(TRIANGLES)
      })
    }

  it('prints what the path costs, for the record', () => {
    const year = gardenOf(100, '2026-10-15').years[0]
    const { root } = build(year.plants, year.beds, 'winter', GARDEN_ITEMS.length, 6, 'low', 'snow')
    const without = honestCost(root)
    root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), path, 'winter', true)!)
    const withPath = honestCost(root)
    // eslint-disable-next-line no-console
    console.log(
      `the fullest garden in winter snow: ${without.calls} draw calls, ${Math.round(without.triangles)} triangles; with a full year of stones (${path.gold} gold, ${path.lanterns} lanterns, ${path.benches} benches): ${withPath.calls} / ${Math.round(withPath.triangles)}`,
    )
    expect(withPath.calls).toBeLessThanOrEqual(CALLS)
  })
})

/**
 * Music (T-0156 Done when 1, D-0127 §5): the fullest garden with a full year of stones, a golden
 * note on every stone, the bandstand and a full orchestra (more series than seats) stays at or
 * under 60 draw calls and 20,000 triangles, counted honestly.
 */
describe('a full orchestra in the fullest garden (T-0156)', () => {
  const noted = fullYearPath()
  for (const s of noted.stones) s.marks.push({ kind: 'note' })
  const musicians = Array.from({ length: 24 }, (_, i) => ({
    id: `s${i}`,
    series: `Series ${i}`,
    day: addDays('2026-02-01', i * 5),
    genre: null,
    instrument: INSTRUMENTS_USED[i % INSTRUMENTS_USED.length],
    family: FAMILY_OF[INSTRUMENTS_USED[i % INSTRUMENTS_USED.length]],
  }))
  const music: YearMusic = { bandstand: '2026-06-07', musicians, herSeat: true, practiceDays: 300, notes: 366 }

  it('draws the golden notes in one draw call, one triangle each', () => {
    const group = buildPath(pathFit(10, sceneColumns(10)), noted, 'summer', false)!
    const notes = group.getObjectByName('path-notes') as THREE.InstancedMesh
    expect(notes.count).toBe(366)
    expect(honestCost(notes).triangles).toBe(366)
    expect(drawCost(group, false).calls).toBeLessThanOrEqual(6)
  })

  it('draws the bandstand and at most 16 musicians in two draw calls', () => {
    const layout = yearLayout(10, sceneColumns(10), true, true, true)
    const group = buildMusic(musicPlaces(layout, music))!
    const cost = drawCost(group, false)
    expect(cost.calls).toBe(2)
    // 16 seats of at most 88 + 36 triangles, and a light bandstand
    expect(cost.triangles).toBeLessThanOrEqual(16 * (88 + 36) + 200)
    expect(musicPlaces(layout, music)!.seats.length).toBe(25)
  })

  for (const season of SEASONS) {
    it(`keeps the fullest garden, a full year of stones with notes and a full orchestra within budget in ${season}`, () => {
      const year = gardenOf(100, '2026-10-15').years[0]
      for (const weather of WEATHERS) {
        const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6, 'low', weather)
        root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), noted, season, season === 'winter')!)
        const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, true)
        root.add(buildMusic(musicPlaces(layout, music))!)
        const cost = honestCost(root)
        expect(cost.calls, `${season} ${weather} draw calls`).toBeLessThanOrEqual(CALLS)
        expect(cost.triangles, `${season} ${weather} triangles`).toBeLessThanOrEqual(TRIANGLES)
      }
    })
  }

  it('prints what the music costs, for the record', () => {
    const year = gardenOf(100, '2026-10-15').years[0]
    const { root } = build(year.plants, year.beds, 'winter', GARDEN_ITEMS.length, 6, 'low', 'snow')
    root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), noted, 'winter', true)!)
    const before = honestCost(root)
    root.add(buildMusic(musicPlaces(yearLayout(year.beds, sceneColumns(year.beds), true, true, true), music))!)
    const after = honestCost(root)
    // eslint-disable-next-line no-console
    console.log(`with 366 golden notes: ${before.calls} / ${Math.round(before.triangles)}; with the bandstand and a full orchestra: ${after.calls} / ${Math.round(after.triangles)}`)
    expect(after.calls).toBeLessThanOrEqual(CALLS)
  })
})

/**
 * The reading corner (Garden part 1): the fullest garden with a full year of stones and notes, the
 * bandstand and a full orchestra, PLUS the fullest reading tree (every leaf, lights), the biggest
 * pond with every guest, the bench with her things and her dog — still at or under 60 draw calls
 * and 20,000 triangles in every season and weather, counted honestly.
 */
describe('the reading corner in the fullest garden (Garden part 1)', () => {
  const noted = fullYearPath()
  for (const s of noted.stones) s.marks.push({ kind: 'note' })
  const musicians = Array.from({ length: 24 }, (_, i) => ({
    id: `s${i}`,
    series: `Series ${i}`,
    day: addDays('2026-02-01', i * 5),
    genre: null,
    instrument: INSTRUMENTS_USED[i % INSTRUMENTS_USED.length],
    family: FAMILY_OF[INSTRUMENTS_USED[i % INSTRUMENTS_USED.length]],
  }))
  const music: YearMusic = { bandstand: '2026-06-07', musicians, herSeat: true, practiceDays: 300, notes: 366 }
  const fullest = (season: (typeof SEASONS)[number]): YearCorner => ({
    tree: {
      books: 200,
      growth: treeGrowth(200),
      height: TREE_MAX_HEIGHT,
      look: TREE_LOOK[season],
      snow: season === 'winter',
      lights: true,
      leaves: Array.from({ length: LEAF_CAP }, (_, i) => ['#7a3b2e', '#2e5a7a', '#d9c36a'][i % 3]),
    },
    pond: {
      series: 24,
      radius: POND_MAX,
      frozen: season === 'winter',
      guests: season === 'winter' ? { lilies: 0, frogs: 0, ducks: 0 } : { lilies: 5, frogs: 2, ducks: 3 },
    },
    bench: { book: { title: 'Now', color: '#7a3b2e' }, mug: true, blanket: true },
  })
  const DOG = ['#f6eee2', '#fbf7f0', '#8a5a4e']

  it('draws the whole corner in three draw calls at most and under 1,000 triangles', () => {
    for (const season of SEASONS) {
      const layout = yearLayout(10, sceneColumns(10), true, true, true, true)
      const corner = buildCorner(fullest(season), cornerPlaces(layout, true), season, false, DOG)!
      const cost = drawCost(corner, false)
      expect(cost.calls, season).toBeLessThanOrEqual(3)
      expect(cost.triangles, season).toBeLessThanOrEqual(1000)
    }
    // no corner, nothing drawn
    expect(buildCorner(null, cornerPlaces(yearLayout(1, 1, true, true, false, true)), 'summer')).toBeNull()
  })

  for (const season of SEASONS) {
    it(`keeps everything plus the reading corner within budget in ${season}`, () => {
      const year = gardenOf(100, '2026-10-15').years[0]
      for (const weather of WEATHERS) {
        const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6, 'low', weather)
        root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), noted, season, season === 'winter')!)
        const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, true, true)
        root.add(buildMusic(musicPlaces(layout, music))!)
        root.add(buildCorner(fullest(season), cornerPlaces(layout, true), season, false, DOG)!)
        const cost = honestCost(root)
        expect(cost.calls, `${season} ${weather} draw calls`).toBeLessThanOrEqual(CALLS)
        expect(cost.triangles, `${season} ${weather} triangles`).toBeLessThanOrEqual(TRIANGLES)
      }
    })
  }

  it('prints what the corner costs, for the record', () => {
    const rows: string[] = []
    for (const season of SEASONS) {
      const year = gardenOf(100, '2026-10-15').years[0]
      const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6, 'low', season === 'winter' ? 'snow' : 'rain')
      root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), noted, season, season === 'winter')!)
      const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, true, true)
      root.add(buildMusic(musicPlaces(layout, music))!)
      const before = honestCost(root)
      const corner = buildCorner(fullest(season), cornerPlaces(layout, true), season, false, DOG)!
      root.add(corner)
      const after = honestCost(root)
      rows.push(`${season}: ${before.calls} / ${Math.round(before.triangles)} -> with the corner ${after.calls} / ${Math.round(after.triangles)} (corner ${Math.round(drawCost(corner, false).triangles)})`)
    }
    // eslint-disable-next-line no-console
    console.log(`the fullest garden, stones, notes, orchestra and the reading corner:\n  ${rows.join('\n  ')}`)
    expect(rows).toHaveLength(4)
  })
})

/**
 * Garden part 2 (2 Dec 2026): today's surprise, a visitor, her dog's doings, a treasure and a
 * butterfly, on top of the fullest garden, a full year of stones and the fullest reading corner —
 * every surprise with every visitor (or a dig, or butterflies), in every season and weather. The
 * bandstand and the orchestra left the garden for their own tab the same day; they are still added
 * here once, so the garden would hold them too.
 */
describe('today in the fullest garden (Garden part 2)', () => {
  const noted = fullYearPath()
  for (const s of noted.stones) s.marks.push({ kind: 'note' })
  // the Choice tree (T-0190): every garden path step of a year, by five gold stones, in one more draw call
  noted.stones.filter((s) => s.marks.some((m) => m.kind === 'gold')).slice(0, 5).forEach((s, i) => s.marks.push({ kind: 'tree', steps: [i + 1] }))
  const musicians = Array.from({ length: 24 }, (_, i) => ({
    id: `s${i}`,
    series: `Series ${i}`,
    day: addDays('2026-02-01', i * 5),
    genre: null,
    instrument: INSTRUMENTS_USED[i % INSTRUMENTS_USED.length],
    family: FAMILY_OF[INSTRUMENTS_USED[i % INSTRUMENTS_USED.length]],
  }))
  const music: YearMusic = { bandstand: '2026-06-07', musicians, herSeat: true, practiceDays: 300, notes: 366 }
  const DOG = ['#f6eee2', '#fbf7f0', '#8a5a4e']

  it('draws the Choice tree’s path steps in one draw call (T-0190)', () => {
    const group = buildPath(pathFit(10, sceneColumns(10)), noted, 'summer', false)!
    const gifts = group.getObjectByName('path-tree') as THREE.InstancedMesh
    expect(gifts.count).toBe(5)
    expect(drawCost(group, false).calls).toBeLessThanOrEqual(7)
  })
  const fullest = (season: (typeof SEASONS)[number]): YearCorner => ({
    tree: {
      books: 200,
      growth: treeGrowth(200),
      height: TREE_MAX_HEIGHT,
      look: TREE_LOOK[season],
      snow: season === 'winter',
      lights: true,
      leaves: Array.from({ length: LEAF_CAP }, (_, i) => ['#7a3b2e', '#2e5a7a', '#d9c36a'][i % 3]),
    },
    pond: {
      series: 24,
      radius: POND_MAX,
      frozen: season === 'winter',
      guests: season === 'winter' ? { lilies: 0, frogs: 0, ducks: 0 } : { lilies: 5, frogs: 2, ducks: 3 },
    },
    bench: null,
  })
  const days: GardenDay[] = []
  for (const surprise of [null, ...SURPRISES])
    days.push(
      ...VISITORS.map((visitor) => ({ surprise, visitor, dog: 'greet' as const, treasure: null })),
      { surprise, visitor: null, dog: 'dig', treasure: 'bone' },
      { surprise, visitor: null, dog: 'butterflies', treasure: null },
    )
  const year = gardenOf(100, '2026-10-15').years[0]

  function scene(season: (typeof SEASONS)[number], weather: GardenWeather, day: GardenDay, withMusic: boolean) {
    const { root } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6, 'low', weather)
    const fit = pathFit(year.beds, sceneColumns(year.beds))
    root.add(buildPath(fit, noted, season, season === 'winter')!)
    const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, withMusic, true)
    if (withMusic) root.add(buildMusic(musicPlaces(layout, music))!)
    const places = cornerPlaces(layout, withMusic)
    const at = dayPlaces(day, places, walkStops(noted, fit), true)
    root.add(buildCorner(fullest(season), places, season, false, DOG, { day, at })!)
    return root
  }

  it('keeps today’s things to at most one extra draw call (the butterfly) and under 250 triangles', () => {
    const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, false, true)
    const places = cornerPlaces(layout, false)
    const plain = drawCost(buildCorner(fullest('summer'), places, 'summer', false, DOG)!, false)
    for (const day of days) {
      const at = dayPlaces(day, places, [], true)
      const withDay = drawCost(buildCorner(fullest('summer'), places, 'summer', false, DOG, { day, at })!, false)
      expect(withDay.calls - plain.calls, JSON.stringify(day)).toBeLessThanOrEqual(1)
      expect(withDay.triangles - plain.triangles, JSON.stringify(day)).toBeLessThanOrEqual(250)
    }
  })

  for (const season of SEASONS)
    it(`keeps everything plus today within budget in ${season}, with or without the orchestra`, () => {
      // every day in the two heaviest skies, and the busiest days in every sky
      const busiest = days.filter((d) => d.surprise === 'rainbow' && (d.visitor === 'deer' || d.dog === 'dig'))
      const runs = [...days.flatMap((d) => (['rain', 'snow'] as const).map((w) => [w, d] as const)), ...WEATHERS.flatMap((w) => busiest.map((d) => [w, d] as const))]
      for (const [weather, day] of runs)
        for (const withMusic of [false, true]) {
          const cost = honestCost(scene(season, weather, day, withMusic))
          const what = `${season} ${weather} ${JSON.stringify(day)} music ${withMusic}`
          expect(cost.calls, what).toBeLessThanOrEqual(CALLS)
          expect(cost.triangles, what).toBeLessThanOrEqual(TRIANGLES)
        }
    })

  it('prints what today costs, for the record', () => {
    const worst = { calls: 0, triangles: 0 }
    const worstMusic = { calls: 0, triangles: 0 }
    for (const season of SEASONS)
      for (const day of days)
        for (const [into, withMusic] of [
          [worst, false],
          [worstMusic, true],
        ] as const) {
          const c = honestCost(scene(season, season === 'winter' ? 'snow' : 'rain', day, withMusic))
          into.calls = Math.max(into.calls, c.calls)
          into.triangles = Math.max(into.triangles, c.triangles)
        }
    // eslint-disable-next-line no-console
    console.log(
      `the fullest garden, a full year of stones, the reading corner and the busiest day: ${worst.calls} draw calls / ${Math.round(worst.triangles)} triangles (with the orchestra, which left the garden: ${worstMusic.calls} / ${Math.round(worstMusic.triangles)})`,
    )
    expect(worst.calls).toBeLessThanOrEqual(CALLS)
  })
})

/**
 * Her creatures in the garden (Hanna, 3 Dec 2026): one or two visitors a day, each her creature's
 * own den model made small, merged into one mesh and simplified, with its prop. On top of the
 * fullest garden, a full year of stones, the fullest corner and the busiest day (with and without
 * the orchestra, which left the garden), every species in its costliest form still fits.
 */
describe('her creatures visiting the fullest garden', () => {
  const noted = fullYearPath()
  for (const s of noted.stones) s.marks.push({ kind: 'note' })
  const DOG = ['#f6eee2', '#fbf7f0', '#8a5a4e']
  const year = gardenOf(100, '2026-10-15').years[0]
  const fullest: YearCorner = {
    tree: { books: 200, growth: treeGrowth(200), height: TREE_MAX_HEIGHT, look: 'golden', snow: false, lights: true, leaves: Array.from({ length: LEAF_CAP }, () => '#7a3b2e') },
    pond: { series: 24, radius: POND_MAX, frozen: false, guests: { lilies: 5, frogs: 2, ducks: 3 } },
    bench: null,
  }
  const musicians = Array.from({ length: 24 }, (_, i) => ({
    id: `s${i}`,
    series: `Series ${i}`,
    day: addDays('2026-02-01', i * 5),
    genre: null,
    instrument: INSTRUMENTS_USED[i % INSTRUMENTS_USED.length],
    family: FAMILY_OF[INSTRUMENTS_USED[i % INSTRUMENTS_USED.length]],
  }))
  const music: YearMusic = { bandstand: '2026-06-07', musicians, herSeat: true, practiceDays: 300, notes: 366 }

  it(`draws every creature in one draw call and at most ${VISITOR_TRIANGLES} triangles, with any prop`, () => {
    for (const s of SPECIES)
      for (const stage of ['baby', 'young', 'grown'] as const)
        for (const doing of VISIT_DOINGS) {
          const c = drawCost(buildVisitor(s.id, stage, true, doing, 'autumn'), false)
          expect(c.calls, `${s.id} ${stage} ${doing}`).toBe(1)
          expect(c.triangles, `${s.id} ${stage} ${doing}`).toBeLessThanOrEqual(VISITOR_TRIANGLES)
        }
  })

  it('keeps the fullest garden, the busiest day and two visitors within budget, with or without the orchestra', () => {
    const busiest: GardenDay = { surprise: 'rainbow', visitor: 'deer', dog: 'greet', treasure: null }
    let worst = { calls: 0, triangles: 0 }
    for (const withMusic of [false, true])
      for (const weather of ['rain', 'snow'] as const) {
        const { root } = build(year.plants, year.beds, 'autumn', GARDEN_ITEMS.length, 6, 'low', weather)
        const fit = pathFit(year.beds, sceneColumns(year.beds))
        root.add(buildPath(fit, noted, 'autumn', false)!)
        const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, withMusic, true)
        if (withMusic) root.add(buildMusic(musicPlaces(layout, music))!)
        const places = cornerPlaces(layout, withMusic)
        root.add(buildCorner(fullest, places, 'autumn', false, DOG, { day: busiest, at: dayPlaces(busiest, places, walkStops(noted, fit), true) })!)
        root.add(buildVisitor('red-panda', 'grown', true, 'water', 'autumn'))
        root.add(buildVisitor('red-fox', 'grown', true, 'leaf', 'autumn'))
        // and her star sky at night, the biggest season's (TODO LIST parts 12–13)
        root.add(buildNightSky(layout, FULL_SKY)!)
        const cost = honestCost(root)
        expect(cost.calls, `music ${withMusic} ${weather}`).toBeLessThanOrEqual(CALLS)
        expect(cost.triangles, `music ${withMusic} ${weather}`).toBeLessThanOrEqual(TRIANGLES)
        if (cost.triangles > worst.triangles) worst = cost
      }
    // eslint-disable-next-line no-console
    console.log(`the fullest garden, the busiest day and two visiting creatures: ${worst.calls} draw calls / ${Math.round(worst.triangles)} triangles`)
  })
})

/** Every star of the biggest season sky (spring), half of them lit. */
const FULL_SKY: SkyDot[] = (() => {
  const all = CONSTELLATIONS.filter((c) => c.region === 'spring')
  return all.flatMap((c, i) => c.stars.map((_, j) => ({ u: (i + 0.5) / all.length, v: j / c.stars.length, lit: j % 2 === 0, size: 0.8 })))
})()

describe('her star sky over the 3D garden at night (TODO LIST parts 12–13)', () => {
  it('is one draw call, however many stars, and the fullest garden stays inside the budget with it', () => {
    for (const season of SEASONS) {
      const year = gardenOf(100, '2026-04-15').years[0]
      const { root, layout } = build(year.plants, year.beds, season, GARDEN_ITEMS.length, 6)
      const sky = buildNightSky(layout, FULL_SKY)!
      expect(drawCost(sky, false).calls).toBe(1)
      root.add(sky)
      const cost = drawCost(root, false)
      expect(cost.calls, season).toBeLessThanOrEqual(CALLS)
      expect(cost.triangles, season).toBeLessThanOrEqual(TRIANGLES)
    }
    expect(buildNightSky(gardenLayout(1, 1), [])).toBeNull()
  })

  it('hangs the stars in the night sky above the garden’s back edge, inside the picture', () => {
    for (const beds of [1, 4, 9]) {
      const layout = gardenLayout(beds, sceneColumns(beds))
      const view = sceneView(layout)
      const sky = buildNightSky(layout, [
        { u: 0, v: 0, lit: true, size: 1 },
        { u: 1, v: 1, lit: false, size: 0.5 },
      ])!
      const p = sky.geometry.attributes.position
      const back = project(view, layout, { x: 0, z: 0, y: 0 }).y
      for (let i = 0; i < p.count; i++) {
        const at = project(view, layout, { x: p.getX(i), y: p.getY(i), z: p.getZ(i) })
        expect(at.x, `${beds}`).toBeGreaterThanOrEqual(0)
        expect(at.x, `${beds}`).toBeLessThanOrEqual(view.width)
        expect(at.y, `${beds}`).toBeGreaterThanOrEqual(0)
        expect(at.y, `${beds}`).toBeLessThan(back)
      }
    }
  })
})

/**
 * Counting sheep (TODO LIST part 11): the hill beyond the back hedge with its fence and flock is one
 * mesh, the sheep jumping the fence a second, and only `SHEEP_SHOWN` sheep are ever drawn (the rest
 * are a "+M"), so a whole year of sleep-read nights costs the same as eight. On top of everything
 * above (the fullest garden, a full year of stones, the fullest corner, the busiest day and two
 * visiting creatures), the costliest flock still fits.
 */
describe('counting sheep on the hill in the fullest garden', () => {
  const costliest = (): { kinds: SheepKind[]; jumper: SheepKind } => ({
    kinds: Array.from({ length: SHEEP_SHOWN - 1 }, () => 'pyjamas' as const),
    jumper: 'pyjamas',
  })

  it(`draws the hill, the fence and every sheep in two draw calls and at most ${HILL_TRIANGLES} triangles`, () => {
    for (const kind of ['white', 'lilac', 'starry', 'black', 'pyjamas'] as const) {
      const c = drawCost(buildSheepHill(Array.from({ length: SHEEP_SHOWN - 1 }, () => kind), kind, 0.9), false)
      expect(c.calls, kind).toBe(2)
      expect(c.triangles, kind).toBeLessThanOrEqual(HILL_TRIANGLES)
    }
    // no jumper: one draw call
    expect(drawCost(buildSheepHill(Array.from({ length: SHEEP_SHOWN }, () => 'white'), null, 0.9), false).calls).toBe(1)
  })

  it('never draws more than SHEEP_SHOWN sheep, however many nights', () => {
    const days = Array.from({ length: 366 }, (_, i) => addDays('2026-01-01', i))
    const flock = { year: 2026, sheep: days.map((day) => ({ day, kind: 'white' as const })), rare: [] }
    const { shown, more } = shownSheep(flock)
    expect(shown).toHaveLength(SHEEP_SHOWN)
    expect(more).toBe(366 - SHEEP_SHOWN)
  })

  it('keeps everything plus the costliest flock within budget, with or without the orchestra', () => {
    const noted = fullYearPath()
    for (const s of noted.stones) s.marks.push({ kind: 'note' })
    const year = gardenOf(100, '2026-10-15').years[0]
    const fullest: YearCorner = {
      tree: { books: 200, growth: treeGrowth(200), height: TREE_MAX_HEIGHT, look: 'golden', snow: false, lights: true, leaves: Array.from({ length: LEAF_CAP }, () => '#7a3b2e') },
      pond: { series: 24, radius: POND_MAX, frozen: false, guests: { lilies: 5, frogs: 2, ducks: 3 } },
      bench: null,
    }
    const musicians = Array.from({ length: 24 }, (_, i) => ({
      id: `s${i}`,
      series: `Series ${i}`,
      day: addDays('2026-02-01', i * 5),
      genre: null,
      instrument: INSTRUMENTS_USED[i % INSTRUMENTS_USED.length],
      family: FAMILY_OF[INSTRUMENTS_USED[i % INSTRUMENTS_USED.length]],
    }))
    const music: YearMusic = { bandstand: '2026-06-07', musicians, herSeat: true, practiceDays: 300, notes: 366 }
    const busiest: GardenDay = { surprise: 'rainbow', visitor: 'deer', dog: 'greet', treasure: null }
    const { kinds, jumper } = costliest()
    let worst = { calls: 0, triangles: 0 }
    for (const withMusic of [false, true])
      for (const weather of ['rain', 'snow'] as const) {
        const { root } = build(year.plants, year.beds, 'autumn', GARDEN_ITEMS.length, 6, 'low', weather)
        const fit = pathFit(year.beds, sceneColumns(year.beds))
        root.add(buildPath(fit, noted, 'autumn', false)!)
        const layout = yearLayout(year.beds, sceneColumns(year.beds), true, true, withMusic, true)
        if (withMusic) root.add(buildMusic(musicPlaces(layout, music))!)
        const places = cornerPlaces(layout, withMusic)
        root.add(buildCorner(fullest, places, 'autumn', false, ['#f6eee2', '#fbf7f0', '#8a5a4e'], { day: busiest, at: dayPlaces(busiest, places, walkStops(noted, fit), true) })!)
        root.add(buildVisitor('red-panda', 'grown', true, 'water', 'autumn'))
        root.add(buildVisitor('red-fox', 'grown', true, 'leaf', 'autumn'))
        root.add(buildSheepHill(kinds, jumper, hillPlace(layout.width).r))
        const cost = honestCost(root)
        expect(cost.calls, `music ${withMusic} ${weather}`).toBeLessThanOrEqual(CALLS)
        expect(cost.triangles, `music ${withMusic} ${weather}`).toBeLessThanOrEqual(TRIANGLES)
        if (cost.triangles > worst.triangles) worst = cost
      }
    // eslint-disable-next-line no-console
    console.log(`the fullest garden, the busiest day, two visiting creatures and the costliest flock: ${worst.calls} draw calls / ${Math.round(worst.triangles)} triangles`)
  })
})
