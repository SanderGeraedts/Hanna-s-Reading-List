import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import { drawCost } from '../creatures/shopModels'
import { deriveGarden } from '#/lib/garden/garden'
import type { Plant } from '#/lib/garden/garden'
import { DETAILED_PLANTS, GARDEN_ITEMS, ITEM_SLOTS } from '#/lib/garden/numbers'
import { SEASONS } from '#/lib/garden/seasons'
import { gardenLayout, slotPoint, spotPoint } from '#/lib/garden/view'
import { sceneColumns } from './gardenView'
import { buildBeds, buildGround, buildItem, buildPlant, buildPlantField, buildScenery, buildShadows, buildVisitors, buildWeather, lookOf } from './plantModel'
import { SCENERY_IDS } from '#/lib/garden/scenery'
import { WEATHERS } from '#/lib/garden/weather'
import type { GardenWeather } from '#/lib/garden/weather'
import type { GardenPath, PathStone, StoneMark } from '#/lib/garden/path'
import { pathFit, yearLayout } from '#/lib/garden/pathView'
import { buildPath } from './pathModel'
import { buildMusic } from './musicModel'
import { musicPlaces } from '#/lib/garden/musicView'
import type { YearMusic } from '#/lib/garden/music'
import { FAMILY_OF } from '#/lib/music/instruments'
import type { Instrument } from '#/lib/music/instruments'
import { INSTRUMENTS, heldInstrumentGeometry } from '../music/musicModels'

/**
 * The tester's worst case for T-0156 (D-0051 §6: 60 draw calls, 20,000 triangles): the fullest
 * garden, a full year of stones each with a golden note, the bandstand, and a full orchestra in
 * which every drawn musician holds the heaviest instrument there is. The same scene as
 * `gardenBudget.test.ts` builds; instanced meshes counted honestly.
 */

const CALLS = 60
const TRIANGLES = 20_000
const GENRES = ['Fantasy', 'Romance', 'Thriller', 'Science fiction', 'Classics', 'Non-fiction', 'Humour', 'Poetry', 'Graphic novel']
let next = 0
const finished = (day: string, over: Partial<Book> = {}): Book => ({
  id: `b${next++}`, title: `Book ${next}`, authors: [], color: '#333', status: 'read', addedAt: next, finished: [day], readingLog: { [day]: 0.4 }, ...over,
})
function gardenOf(n: number, today: string) {
  next = 0
  const books = Array.from({ length: n }, (_, i) => finished(addDays(`${today.slice(0, 4)}-01-01`, i % 300), { genres: [GENRES[i % GENRES.length]], pages: 90 + (i % 7) * 120 }))
  return deriveGarden(books, [], { today })
}
function build(plants: Plant[], beds: number, season: (typeof SEASONS)[number], weather?: GardenWeather) {
  const layout = gardenLayout(beds, sceneColumns(beds))
  const root = new THREE.Group()
  root.add(buildGround(layout, season))
  root.add(buildBeds(layout, season))
  const shadows: Array<{ x: number; z: number; r: number }> = []
  const field: Array<{ look: ReturnType<typeof lookOf>; x: number; z: number }> = []
  ;[...plants].sort((a, b) => b.bed - a.bed || b.spot - a.spot).forEach((p, i) => {
    const at = spotPoint(layout, p.bed, p.spot)
    shadows.push({ x: at.x, z: at.z, r: 0.3 + p.scale * 0.25 })
    if (i < DETAILED_PLANTS) {
      const mesh = buildPlant(lookOf(p, season), 'low')
      mesh.position.set(at.x, 0.13, at.z)
      root.add(mesh)
    } else field.push({ look: lookOf(p, season, true), x: at.x, z: at.z })
  })
  const behind = buildPlantField(field)
  if (behind) root.add(behind)
  root.add(buildShadows(shadows))
  GARDEN_ITEMS.forEach((item, i) => {
    const at = slotPoint(layout, i % ITEM_SLOTS, ITEM_SLOTS)
    const mesh = buildItem(item.id, season)
    mesh.position.set(at.x, 0, at.z)
    root.add(mesh)
  })
  const flyers = buildVisitors(Array.from({ length: 6 }, (_, i) => ({ x: i, y: 1.2, z: i, colour: '#e2c05a' })))
  if (flyers) root.add(flyers)
  const around = buildScenery(layout, SCENERY_IDS, season)
  if (around) root.add(around)
  const sky = buildWeather(layout, season, weather)
  if (sky) root.add(sky)
  return root
}
function honestCost(root: THREE.Object3D) {
  const base = drawCost(root, false)
  let extra = 0
  root.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh
    if (!m.isInstancedMesh) return
    const g = m.geometry
    extra += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.count - 1)
  })
  return { calls: base.calls, triangles: base.triangles + extra }
}
function notedYear(): GardenPath {
  const stones: PathStone[] = Array.from({ length: 366 }, (_, i) => {
    const marks: StoneMark[] = [{ kind: 'note' }]
    if (i % 4 === 0) marks.push({ kind: 'gold', books: [] })
    if (i % 30 === 0) marks.push({ kind: 'lantern', series: ['A series'] })
    if ((i + 1) % 7 === 0) marks.push({ kind: 'bench' })
    return { day: addDays('2026-01-01', i), color: '#7a3b2e', book: {} as Book, marks, place: i }
  })
  return { year: 2026, stones, gold: 92, lanterns: 13, benches: 52 }
}
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3

describe('the worst orchestra in the fullest garden (T-0156, tester)', () => {
  const heaviest = [...INSTRUMENTS].sort((a, b) => tri(heldInstrumentGeometry(b as Instrument)) - tri(heldInstrumentGeometry(a as Instrument)))[0] as Instrument
  const musicians = Array.from({ length: 30 }, (_, i) => ({
    id: `s${i}`, series: `Series ${i}`, day: addDays('2026-02-01', i * 5), genre: null, instrument: heaviest, family: FAMILY_OF[heaviest],
  }))
  for (const bandstand of ['2026-06-07', null]) {
    const music: YearMusic = { bandstand, musicians, herSeat: true, practiceDays: 366, notes: 366 }
    for (const season of SEASONS)
      it(`stays inside 60 calls and 20,000 triangles in ${season}, ${bandstand ? 'with' : 'without'} a bandstand, every weather`, () => {
        const year = gardenOf(100, '2026-10-15').years[0]
        for (const weather of WEATHERS) {
          const root = build(year.plants, year.beds, season, weather)
          root.add(buildPath(pathFit(year.beds, sceneColumns(year.beds)), notedYear(), season, season === 'winter')!)
          root.add(buildMusic(musicPlaces(yearLayout(year.beds, sceneColumns(year.beds), true, true, true), music))!)
          const cost = honestCost(root)
          if (season === 'winter' && weather === WEATHERS[WEATHERS.length - 1]) console.log(`tester worst case (${heaviest}, ${bandstand ? 'bandstand' : 'grass'}): ${cost.calls} calls / ${Math.round(cost.triangles)} triangles`)
          expect(cost.calls, `${season} ${weather}`).toBeLessThanOrEqual(CALLS)
          expect(cost.triangles, `${season} ${weather}`).toBeLessThanOrEqual(TRIANGLES)
        }
      })
  }
})
