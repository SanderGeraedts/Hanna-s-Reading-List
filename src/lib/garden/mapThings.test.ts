import { describe, expect, it } from 'vitest'
import type { MapPlant } from './mapLayout'
import { KIND_HEIGHT, mapGarden } from './mapLayout'
import type { LayoutId } from './mapShape'
import { fromBrook, fromPath } from './mapShape'
import { boxOf, gardenScene, overlap, partCovered, partOf } from './mapThings'
import { GARDEN_ITEMS } from './numbers'
import { SCENERY } from './scenery'
import { SEASONS } from './seasons'
import { addDays } from '../creatures/days'
import type { PathStone } from './path'
import { MORE_SHEEP, MOST_HIDDEN, findPlaces, sheepHidden, sheepThings } from './mapLife'
import { dayJobs } from './gardenJobs'
import { tasksFor } from './dailyTask'
import type { Box } from './mapThings'
import type { Season } from './seasons'

/** Everything that stands in the painted garden (T-0288 step 4): where, in what order and how often. */

const plants = (n: number, over: Partial<MapPlant> = {}): MapPlant[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    since: addDays('2026-01-01', Math.floor((i * 360) / n)),
    growth: i % 7 ? 1 : 0.1,
    reads: 1,
    kind: { id: ['oak', 'rose', 'daisy', 'fern', 'pine'][i % 5] },
    book: { title: `Book ${i}`, color: '#8844aa' },
    ...over,
  }))
const DAYS = Array.from({ length: 365 }, (_, i) => addDays('2026-01-01', i))
const stone = (day: string, i: number): PathStone => ({ day, color: '#5577aa', marks: i % 6 ? [] : [{ kind: 'gold', books: [{ id: 'b1', title: 'A' }] }], place: i }) as unknown as PathStone

const full = (id: LayoutId, season = SEASONS[0]) => {
  const map = mapGarden(id, { year: 2026, plants: plants(130), days: DAYS })
  return { map, scene: gardenScene({ map, year: 2026, season, stones: DAYS.map(stone), items: GARDEN_ITEMS.map((i) => i.id), scenery: SCENERY.map((s) => s.id), sheep: sheepThings(map.shape, ['white', 'lilac', 'white', 'black', 'white', 'starry', 'white', 'pyjamas'], season) }) }
}

/** every kind there is, in another order each time */
const KINDS = Object.keys(KIND_HEIGHT)
const mixed = (n: number, k: number) => plants(n).map((p, i) => ({ ...p, growth: 1, blooming: true, kind: { id: KINDS[(i * 17 + k) % KINDS.length] } }))
/** the part of a picture that isn't air */
const core = (b: Box): Box => {
  const [dx, dy] = [(b.x1 - b.x0) * 0.12, (b.y1 - b.y0) * 0.12]
  return { x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 - dx, y1: b.y1 - dy }
}
const FLOCK = ['white', 'lilac', 'white', 'black', 'white', 'starry', 'white', 'pyjamas'] as const
const DAY_IN: Record<Season, string> = { winter: '2026-01-20', spring: '2026-04-20', summer: '2026-07-20', autumn: '2026-10-20' }

describe.each(['tall', 'wide'] as const)('nothing small stands in a tree, %s', (id) => {
  const maps = [0, 5, 11, 23].map((k) => mapGarden(id, { year: 2026, plants: mixed(130, k), days: DAYS }))
  const m = maps[0].shape

  it.each(SEASONS)('keeps every job but the drop off the plants, in %s', (season) => {
    const wrong = new Set<string>()
    for (const map of maps) {
      const scene = gardenScene({ map, year: 2026, season })
      const green = scene.things.filter((t) => t.plant).map((t) => core(boxOf(t)!))
      for (const task of tasksFor(season, true)) {
        const jobs = dayJobs(map, DAY_IN[season], season, task)
        for (const { thing } of [jobs.seed, jobs.task]) for (const g of green) if (overlap(core(boxOf(thing)!), g) > 0.16) wrong.add(`${thing.name} at ${Math.round(thing.x)},${Math.round(thing.y)}`)
      }
    }
    expect([...wrong]).toEqual([])
  })

  it('hides the find on open ground: not in a plant, the brook, a bench, the tree or a lantern', () => {
    const wrong = new Set<string>()
    for (const season of SEASONS)
      for (const map of maps) {
        const scene = gardenScene({ map, year: 2026, season, items: GARDEN_ITEMS.map((i) => i.id), scenery: SCENERY.map((s) => s.id), sheep: sheepThings(m, FLOCK, season, { map }) })
        for (const [x, y] of findPlaces(m)) {
          const mine = { x0: x - 14, y0: y - 10, x1: x + 14, y1: y + 10 }
          if (fromBrook(m, x, y) < 10) wrong.add(`${x},${y} is in the brook`)
          for (const t of scene.things) if (!t.name.startsWith('brook') && overlap(mine, core(boxOf(t)!)) > 0.12) wrong.add(`${x},${y} is on a ${t.name}`)
        }
      }
    expect([...wrong]).toEqual([])
  })

  it('lays the heap to sweep over no lantern, as they are drawn, on any day of the year', () => {
    const wrong: string[] = []
    const map = mapGarden(id, { year: 2026, plants: mixed(1, 0), days: DAYS })
    for (const season of SEASONS) {
      const [task] = tasksFor(season, true)
      const lamps = gardenScene({ map, year: 2026, season }).things.filter((t) => t.name === 'lantern')
      expect(lamps).toHaveLength(8)
      for (const day of DAYS) {
        const heap = boxOf(dayJobs(map, day, season, task).sweep.thing)!
        const most = Math.max(...lamps.map((l) => partCovered(boxOf(l)!, heap)))
        if (most > 0.1) wrong.push(`${season} ${day}: ${most.toFixed(2)}`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('stands every lantern dry', () => {
    for (const l of maps[0].lanterns) expect(fromBrook(m, l.x, l.y)).toBeGreaterThanOrEqual(m.unit * 0.5)
  })

  it.each([1, 40, 130])('grazes only sheep she can see, and hangs the "+N" on none of them, with %i plants', (n) => {
    const [bx, by] = MORE_SHEEP[id]
    // "+365" in its pill, px of the stage where the garden is smallest
    const pill = { x0: bx - 25, y0: by - 11, x1: bx + 25, y1: by + 11 }
    for (const season of SEASONS)
      for (const k of [0, 5, 11, 23]) {
        const map = mapGarden(id, { year: 2026, plants: mixed(n, k), days: DAYS })
        for (const jumping of [false, true]) {
          const flock = sheepThings(m, jumping ? FLOCK.slice(1) : FLOCK, season, { map, jumping })
          expect(flock.length, `${season} ${k}`).toBeGreaterThanOrEqual(4)
          expect(flock.length).toBeLessThanOrEqual(8)
          for (const s of flock) {
            expect(sheepHidden(s, map, season)).toBeLessThanOrEqual(MOST_HIDDEN)
            const b = boxOf(s)!
            const w = b.x1 - b.x0
            expect(overlap(pill, { x0: b.x0 + w * 0.19, x1: b.x1 - w * 0.19, y0: b.y0 + w * 0.3, y1: b.y1 })).toBeLessThan(0.05)
          }
        }
        const fixed = gardenScene({ map, year: 2026, season, items: GARDEN_ITEMS.map((i) => i.id), scenery: SCENERY.map((s) => s.id) }).things.filter((t) => ['greenhouse', 'fence', 'dovecote', 'birdhouse'].includes(t.name) || t.plant)
        for (const t of fixed) expect(overlap(pill, core(boxOf(t)!)), t.name).toBeLessThan(0.05)
      }
  })
})

describe.each(['tall', 'wide'] as const)('the painted garden, %s', (id) => {
  it('has every plant exactly once and every stone on the path', () => {
    const { map, scene } = full(id)
    const ids = scene.things.flatMap((t) => (t.plant ? [t.plant] : []))
    expect(ids).toHaveLength(130)
    expect(new Set(ids).size).toBe(130)
    expect(scene.stones).toHaveLength(365)
    for (const s of scene.stones) expect(Math.abs(fromPath(map.shape, s.x, s.y))).toBeLessThan(map.shape.band / 2)
  })

  it('paints what lies on the ground first, then from the back to the front', () => {
    const { things } = full(id).scene
    const standing = things.filter((t) => !t.flat)
    expect(things.slice(0, things.length - standing.length).every((t) => t.flat)).toBe(true)
    expect(standing.map((t) => t.y)).toEqual(standing.map((t) => t.y).sort((a, b) => a - b))
  })

  it.each(SEASONS)('has no bench half behind the tree or in another thing, in %s', (season) => {
    const { map, scene } = full(id, season)
    const { things } = scene
    // her reading bench stands under the tree's crown and beside its parasol: all others are free
    const benches = things.filter((t) => t.name === 'bench' && t.unit < map.shape.unit * 0.9)
    expect(benches.length).toBeGreaterThan(8)
    const solid = things.filter((t) => !t.plant && !t.hung && t.flat !== 2 && t.name !== 'lantern')
    for (const b of benches)
      for (const t of solid)
        if (t !== b) expect(overlap(boxOf(b)!, boxOf(t)!), `bench at ${Math.round(b.x)},${Math.round(b.y)} and ${t.name} at ${Math.round(t.x)},${Math.round(t.y)}`).toBeLessThan(0.12)
  })

  it.each(SEASONS)('gives everything she unlocked a place of its own, in %s', (season) => {
    const { things } = full(id, season).scene
    const own = things.filter((t) => ['readingtree', 'greenhouse', 'shed', 'beehive', 'birdhouse', 'dovecote', 'seedtray', 'birdbath', 'snowman', 'leafheap', 'pond'].includes(t.name))
    // the seed tray stands before the greenhouse's window
    const pair = (a: string, b: string) => [a, b].sort().join() === 'greenhouse,seedtray'
    for (const a of own) for (const b of own) if (a !== b && !pair(a.name, b.name)) expect(overlap(boxOf(a)!, boxOf(b)!), `${a.name} and ${b.name}`).toBeLessThan(0.3)
  })

  it('leaves the signs, the stones and the benches out of the garden of books without a day', () => {
    const map = mapGarden(id, { year: 0, plants: plants(9, { since: undefined }) })
    const scene = gardenScene({ map, year: 0, season: 'spring', stones: DAYS.map(stone) })
    expect(scene.signs).toEqual([])
    expect(scene.stones).toEqual([])
    expect(scene.things.filter((t) => t.name === 'bench')).toHaveLength(1)
    expect(scene.things.filter((t) => t.plant)).toHaveLength(9)
  })

  it('shows a part of the garden with only what can be seen there', () => {
    const { map, scene } = full(id)
    const part = partOf(scene, { x: 0, y: map.shape.top, w: map.shape.cx, h: map.shape.cy - map.shape.top })
    const winter = map.corners[0].plants.map((p) => p.plant.id)
    const seen = part.things.flatMap((t) => (t.plant ? [t.plant] : []))
    expect(winter.filter((p) => !seen.includes(p))).toEqual([])
    expect(seen.length).toBeLessThan(80)
    expect(part.things.some((t) => t.name === 'greenhouse' || t.name === 'posts')).toBe(false)
    expect(part.signs).toEqual([])
  })

  it('stands the sheep on their hill and hides the find on the stage', () => {
    const { map, scene } = full(id)
    const { hill, W, H } = map.shape
    const flock = scene.things.filter((t) => t.name.startsWith('sheep-'))
    expect(flock).toHaveLength(8)
    for (const s of flock) {
      expect(Math.abs(s.x - hill.x)).toBeLessThan(hill.w)
      expect(s.y).toBeLessThan(hill.y + hill.d)
    }
    for (const [x, y] of findPlaces(map.shape)) expect(x > 20 && y > 20 && x < W - 20 && y < H - 10).toBe(true)
  })
})
