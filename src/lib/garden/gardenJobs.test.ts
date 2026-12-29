import { describe, expect, it } from 'vitest'
import { addDays } from '../creatures/days'
import { taskOfDay, tasksFor } from './dailyTask'
import { JOB_APART, dayJobs, findPlace, hiddenPart, jobPoints } from './gardenJobs'
import { MOST_SWAY, gardenMovers } from './gardenMoves'
import { mapGarden } from './mapLayout'
import type { MapPlant } from './mapLayout'
import { MAP, fromCorner } from './mapShape'
import type { LayoutId } from './mapShape'
import { boxOf, gardenScene } from './mapThings'
import { seasonOf } from './seasons'
import { GARDEN_ITEMS } from './numbers'
import { SCENERY } from './scenery'
import { sheepThings } from './mapLife'

/** Where today's jobs are in the garden (T-0289 Design §2), for every day of a year on both maps. */

type P = MapPlant & { blooming: boolean }
const plants = (n: number): P[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    since: addDays('2026-01-01', Math.floor((i * 360) / n)),
    growth: i % 7 ? 1 : 0.1,
    reads: 1,
    kind: { id: ['oak', 'rose', 'daisy', 'fern', 'pine'][i % 5] },
    book: { title: `Book ${i}`, color: '#8844aa' },
    blooming: i % 3 === 1,
  }))
const YEAR = Array.from({ length: 365 }, (_, i) => addDays('2026-01-01', i))
/** px of the screen per px of the stage where the garden is smallest: a 360 px phone and an 800 px window */
const SCREEN: Record<LayoutId, number> = { tall: 0.84, wide: 0.75 }

describe.each(['tall', 'wide'] as const)('every day of a year, %s', (id) => {
  const m = MAP[id]
  it.each([0, 1, 6, 130])('gives every job a place outside the corners and 48 px from the next, with %i plants', (n) => {
    const map = mapGarden(id, { year: 2026, plants: plants(n), days: [] })
    const wrong = new Set<string>()
    let watered = 0
    for (const day of YEAR) {
      const season = seasonOf(day)!
      for (const pond of [false, true]) {
        const task = taskOfDay(day, season, pond)
        const jobs = dayJobs(map, day, season, task)
        const scene = gardenScene({ map, year: 2026, season, mound: true, avoid: jobPoints(jobs), items: pond ? ['pond', 'birdbath', 'bench'] : [] })
        const mound = scene.mound!
        const points = [...jobPoints(jobs), mound]
        const find = findPlace(m, day, points)
        const at = { sweep: jobs.sweep, seed: jobs.seed, [task]: jobs.task, ...(jobs.water && { drop: jobs.water }), mound, find }
        for (const [name, p] of Object.entries(at)) {
          if (name !== 'drop') for (let c = 0; c < 4; c++) if (fromCorner(m, c, p.x, p.y) < -6) wrong.add(`${name} at ${Math.round(p.x)},${Math.round(p.y)} is among the plants`)
          // a whole finger on the stage
          if (Math.min(p.x, m.W - p.x, p.y, m.H - p.y) * SCREEN[id] < 18) wrong.add(`${name} at ${Math.round(p.x)},${Math.round(p.y)} is at the edge`)
          for (const [other, q] of Object.entries(at)) if (other < name && Math.hypot(p.x - q.x, p.y - q.y) * SCREEN[id] < 48) wrong.add(`${day}: ${name} is ${Math.round(Math.hypot(p.x - q.x, p.y - q.y))} px from ${other}`)
        }
        if (jobs.water) {
          watered++
          if (jobs.water.plant.blooming) wrong.add(`${day}: the plant is in flower already`)
        }
      }
    }
    expect([...wrong].slice(0, 12)).toEqual([])
    expect(watered).toBe(n ? YEAR.length * 2 : 0)
  })

  it('is the same on every visit, whatever is done', () => {
    const map = mapGarden(id, { year: 2026, plants: plants(40), days: [] })
    expect(dayJobs(map, '2026-05-05', 'spring', 'pick')).toEqual(dayJobs(map, '2026-05-05', 'spring', 'pick'))
    expect(dayJobs(mapGarden(id, { year: 2026, plants: plants(3).map((p) => ({ ...p, blooming: true })), days: [] }), '2026-05-05', 'spring', 'pick').water).toBeNull()
  })

  it('has a picture for every job in its season', () => {
    const map = mapGarden(id, { year: 2026, plants: plants(20), days: [] })
    for (const day of ['2026-01-15', '2026-04-15', '2026-07-15', '2026-10-15'])
      for (const task of tasksFor(seasonOf(day)!, true)) {
        const jobs = dayJobs(map, day, seasonOf(day)!, task)
        for (const j of [jobs.sweep, jobs.seed, jobs.task, jobs.water!]) expect(boxOf(j.thing), `${task} ${j.thing.name}`).toBeTruthy()
      }
  })

  it('hangs the drop over a front-row plant, and not over the same one every day', () => {
    const map = mapGarden(id, { year: 2026, plants: plants(130), days: [] })
    const over = new Set<string>()
    for (const day of YEAR.slice(152, 212)) {
      const { plant } = dayJobs(map, day, 'summer', 'water').water!
      over.add(plant.id)
      const all = map.corners.find((c) => c.plants.some((p) => p.plant.id === plant.id))!.plants
      const p = all.find((q) => q.plant.id === plant.id)!
      const pic = (q: typeof p) => ({ name: q.picture, season: 'summer' as const, x: q.x, y: q.y, unit: q.unit, flip: q.mirrored })
      expect(hiddenPart(pic(p), all.filter((q) => q.y > p.y).map(pic))).toBeLessThanOrEqual(0.12)
    }
    expect(over.size).toBeGreaterThan(5)
  })

  it('keeps the distance its own table promises', () => {
    expect(JOB_APART[id] * SCREEN[id]).toBeGreaterThanOrEqual(48)
  })

  it('moves at most eight plants and a few sheep, that nothing stands before', () => {
    const map = mapGarden(id, { year: 2026, plants: plants(130), days: [] })
    for (const season of ['spring', 'winter'] as const) {
      const scene = gardenScene({ map, year: 2026, season, items: GARDEN_ITEMS.map((i) => i.id), scenery: SCENERY.map((s) => s.id), sheep: sheepThings(m, ['white', 'lilac', 'white', 'black', 'white', 'starry', 'white', 'pyjamas'], season) })
      const movers = gardenMovers(scene, map)
      const sway = movers.filter((x) => x.kind === 'sway')
      expect(sway.length).toBeGreaterThan(3)
      expect(sway.length).toBeLessThanOrEqual(MOST_SWAY)
      const standing = scene.things.filter((t) => !t.flat)
      for (const x of movers)
        for (const t of x.leave) {
          // the big painting leaves it out by the thing itself
          expect(scene.things).toContain(t)
          if (!t.of) expect(hiddenPart(t, standing.slice(standing.indexOf(t) + 1).filter((o) => !x.leave.includes(o)))).toBeLessThan(0.12)
        }
      const graze = movers.filter((x) => x.kind === 'graze')
      expect(graze.length).toBeGreaterThan(0)
      expect(graze.every((x) => x.poses.length === 2)).toBe(true)
    }
  })

  it('gives sixty flowers and more a place each, and never moves one for the next', () => {
    const map = mapGarden(id, { year: 2026, plants: [], days: [] })
    const flower = { stage: 'flower' as const, colour: '#aabbcc' }
    const at = (hers: number, wild: number) =>
      gardenScene({ map, year: 2026, season: 'summer', items: ['pond', 'bench'], meadow: [...Array.from({ length: hers }, () => flower), ...Array.from({ length: wild }, () => ({ ...flower, wild: true }))] })
        .things.filter((t) => t.name === 'seedflower')
        .map((t) => `${t.x.toFixed(1)},${t.y.toFixed(1)}`)
    const few = at(5, 2)
    const more = at(6, 3)
    expect(few).toHaveLength(7)
    for (const p of few) expect(more).toContain(p)
    expect(new Set(at(35, 24)).size).toBe(59)
    expect(new Set(at(90, 24)).size).toBe(114)
  })
})
