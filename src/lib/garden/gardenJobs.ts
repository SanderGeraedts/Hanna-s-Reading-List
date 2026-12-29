import { mixedHash } from '../creatures/hash'
import { addDays } from '../creatures/days'
import type { TaskId as DailyTask } from './dailyTask'
import { dayPlace } from './mapLayout'
import type { GardenMap, MapPlant, PlacedPlant } from './mapLayout'
import { findPlaces } from './mapLife'
import { boxOf, lanternAt, overlap, partCovered } from './mapThings'
import type { MapThing } from './mapThings'
import { cornerSeason } from './mapShape'
import type { LayoutId, MapShape } from './mapShape'
import type { Season } from './seasons'
import { hidingPlace } from './treasures'

/**
 * Where today's small jobs are in the garden (T-0289 Design §2, D-0156). Pure: the day gives every job
 * its place, the same on every visit and whatever is done already, and no two stand closer than a
 * finger. All places lie outside the corners, so no plant is ever in front of one; the drop hangs over a
 * plant nothing stands before.
 */

export type JobId = 'sweep' | 'water' | 'seed' | 'task' | 'plant' | 'find'

/** Never closer than this, px of the stage: 48 px of the screen on the smallest screen each map is shown at. */
export const JOB_APART: Record<LayoutId, number> = { tall: 60, wide: 75 }

/** what must be swept covers at most this much of a lantern's picture, lamp and all: together they were one tangle */
export const MOST_OF_LANTERN = 0.1

/** a plant's picture may reach this much of a job's thing */
export const MOST_UNDER = 0.1

export interface Point {
  x: number
  y: number
}
/** A thing in the garden that shows a job, and the middle of it, where she taps. */
export interface JobPlace extends Point {
  thing: MapThing
}

type At = readonly [x: number, y: number]
interface Spots {
  /** the birds' table, by the birdhouse. Like each task it has a few places: the first is the best */
  feeder: readonly At[]
  tasks: Record<DailyTask, readonly At[]>
}
const SPOTS: Record<LayoutId, Spots> = {
  tall: {
    feeder: [[206, 122], [172, 126]],
    tasks: {
      water: [[214, 52]],
      feed: [[216, 482], [158, 470], [226, 440]],
      pick: [[128, 670], [232, 670]],
      rake: [[188, 402], [176, 414], [134, 420]],
      snow: [[180, 652], [128, 676], [232, 676]],
    },
  },
  wide: {
    feeder: [[680, 152]],
    tasks: {
      water: [[790, 122]],
      feed: [[742, 560], [610, 572], [764, 510]],
      pick: [[506, 790], [694, 790]],
      rake: [[500, 500], [548, 520], [470, 470]],
      snow: [[600, 722], [494, 788], [706, 788]],
    },
  },
}

const TASK_PICTURE: Record<DailyTask, string> = { water: 'can', feed: 'crust', pick: 'posy', rake: 'litter', snow: 'drift' }
/** px per unit of each picture, in units of the map */
const SIZE: Record<string, number> = { sweepings: 0.86, feeder: 0.92, can: 0.62, crust: 0.7, posy: 0.8, litter: 0.8, drift: 0.8, drop: 0.62 }

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
/** how near the nearest of them is */
const nearest = (p: Point, others: readonly Point[]) => Math.min(Infinity, ...others.map((o) => far(p, o)))
/** the first that stands clear of the rest, else the one that stands clearest */
function clearest<T extends Point>(list: readonly T[], others: readonly Point[], apart: number): T {
  return list.find((p) => nearest(p, others) >= apart) ?? list.reduce((best, p) => (nearest(p, others) > nearest(best, others) ? p : best))
}

const middle = (thing: MapThing): JobPlace => {
  const b = boxOf(thing)!
  return { thing, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }
}
const thingAt = (m: MapShape, season: Season, name: string, x: number, y: number): MapThing => ({ name, season, x, y, unit: m.unit * (SIZE[name] ?? 0.8) })

// ---- the plant she can water --------------------------------------------------------------------

/** a picture's own edge is air: what hides a plant is what covers its middle */
const inner = (t: Parameters<typeof boxOf>[0]) => {
  const b = boxOf(t)
  if (!b) return null
  const [dx, dy] = [(b.x1 - b.x0) * 0.12, (b.y1 - b.y0) * 0.12]
  return { x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 - dx, y1: b.y1 - dy }
}
/** How much of a thing lies behind what is painted after it, 0 to 1. */
export function hiddenPart(t: Parameters<typeof boxOf>[0], later: readonly Parameters<typeof boxOf>[0][]): number {
  const mine = inner(t)
  if (!mine) return 1
  return later.reduce((n, o) => {
    const b = inner(o)
    return n + (b ? overlap(mine, b) : 0)
  }, 0)
}
const pictureOf = <P extends MapPlant>(p: PlacedPlant<P>, season: Season) => ({ name: p.picture, season, x: p.x, y: p.y, unit: p.unit, flip: p.mirrored })

/** The plants of a corner nothing stands before: its front row. */
export function frontRow<P extends MapPlant>(plants: readonly PlacedPlant<P>[], season: Season, most = 0.12): PlacedPlant<P>[] {
  return plants.filter((p) => hiddenPart(pictureOf(p, season), plants.filter((q) => q.y > p.y).map((q) => pictureOf(q, season))) <= most)
}

export interface DryPlant<P extends MapPlant = MapPlant> extends JobPlace {
  plant: P
}

/** Today's thirsty plant: a front-row one that isn't in flower, picked by the day; null when all are. */
function dryPlant<P extends MapPlant & { blooming: boolean }>(map: GardenMap<P>, day: string, season: Season, others: readonly Point[]): DryPlant<P> | null {
  const m = map.shape
  const all = map.corners.flatMap((c) => {
    const front = new Set(frontRow(c.plants, season))
    return c.plants.filter((p) => !p.plant.blooming).map((p) => ({ p, front: front.has(p) }))
  })
  if (!all.length) return null
  const drops = all
    .sort((a, b) => Number(b.front) - Number(a.front) || mixedHash(`garden-water:${day}:${a.p.plant.id}`) - mixedHash(`garden-water:${day}:${b.p.plant.id}`))
    .flatMap(({ p }) =>
      // over its head; a little higher or to the side when that is too near to another job
      [[0, 0], [0, -0.5], [-0.6, 0], [0.6, 0]].map(([dx, dy]) => ({
        ...middle(thingAt(m, season, 'drop', p.heart.x + dx * m.unit, p.heart.y - Math.min(p.unit, m.unit) * 0.42 + dy * m.unit)),
        plant: p.plant,
      })),
    )
    // a whole finger on the stage
    .filter((d) => d.x > 26 && d.x < m.W - 26 && d.y > 26)
  if (!drops.length) return null
  const it = clearest(drops, others, JOB_APART[m.id])
  return nearest(it, others) >= JOB_APART[m.id] ? it : null
}

// ---- all of them --------------------------------------------------------------------------------

export interface DayJobs<P extends MapPlant = MapPlant> {
  sweep: JobPlace
  seed: JobPlace
  task: JobPlace
  water: DryPlant<P> | null
}

/** Where today's jobs are, done or not. */
export function dayJobs<P extends MapPlant & { blooming: boolean }>(map: GardenMap<P>, day: string, season: Season, task: DailyTask): DayJobs<P> {
  const m = map.shape
  const apart = JOB_APART[m.id]
  const place = (name: string) => (at: At) => middle(thingAt(m, season, name, ...at))
  // no job stands in a tree: a place a plant reaches is passed over
  const green = map.corners.flatMap((c) => c.plants.flatMap((p) => inner(pictureOf(p, cornerSeason(c.corner, season))) ?? []))
  const open = (list: readonly JobPlace[]) => {
    const under = list.map((p) => Math.max(0, ...green.map((g) => overlap(inner(p.thing)!, g))))
    const free = list.filter((_, i) => under[i] <= MOST_UNDER)
    return free.length ? free : [list[under.indexOf(Math.min(...under))]]
  }
  const seed = open(SPOTS[m.id].feeder.map(place('feeder')))[0]
  // the middle of the last seven days' stones; in the first days of January what there is of them
  const heap = (n: number, aside = 0) => {
    const p = dayPlace(m, addDays(day, -n)).line
    return place('sweepings')([p.x + p.nx * aside, p.y + p.ny * aside + m.unit * 0.12])
  }
  const week = [3, 2, 4, 1, 5, 0, 6].filter((n) => addDays(day, -n).slice(0, 4) === day.slice(0, 4))
  // where a lantern stands it lies further along, up to two weeks back or a little ahead, else at the
  // path's other edge
  const further = Array.from({ length: 14 }, (_, i) => i + 1).flatMap((n) => (n > 6 ? [n, -n] : [-n]))
  const edge = m.band * 0.36
  const lamps = map.lanterns.flatMap((l) => boxOf(lanternAt(m, season, l)) ?? [])
  const covers = (p: JobPlace) => Math.max(0, ...lamps.map((l) => partCovered(l, boxOf(p.thing)!)))
  let sweep: JobPlace | null = null
  for (const [days, aside] of [[week, 0], [further, 0], [week, edge], [week, -edge], [further, edge], [further, -edge]] as const) {
    sweep = days.map((n) => heap(n, aside)).find((p) => covers(p) <= MOST_OF_LANTERN && far(p, seed) >= apart) ?? null
    if (sweep) break
  }
  sweep ??= heap(week[0])
  const spots = SPOTS[m.id].tasks[task].map(place(TASK_PICTURE[task]))
  const best = clearest(open(spots), [seed, sweep], apart)
  const it = nearest(best, [seed, sweep]) >= apart ? best : clearest(spots, [seed, sweep], apart)
  return { sweep, seed, task: it, water: dryPlant(map, day, season, [seed, sweep, it]) }
}

/** The middles of today's jobs: the next seed's place and the find keep away from them. */
export const jobPoints = (j: DayJobs): Point[] => [j.sweep, j.seed, j.task, ...(j.water ? [j.water] : [])].map(({ x, y }) => ({ x, y }))

/** Where today's hidden find is: the day's place, or the next one that isn't beside a job. */
export function findPlace(m: MapShape, day: string, others: readonly Point[]): Point {
  const all = findPlaces(m).map(([x, y]) => ({ x, y }))
  const from = hidingPlace(day, all.length)
  return clearest([...all.slice(from), ...all.slice(0, from)], others, JOB_APART[m.id])
}
