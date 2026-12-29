import { addDays } from '../creatures/days'
import { MAP, fromBrook, fromCorner, fromPath, pathLine } from './mapShape'
import type { Corner, LayoutId, MapShape, PathPoint } from './mapShape'
import { EARLIER_YEAR, REREAD_CAP, REREAD_STEP, YOUNG_FROM } from './numbers'
import type { Plant } from './garden'

/**
 * Where everything stands on the garden's map (T-0288 Design §3 and §5, D-0155). Pure: the same garden
 * gives the same map on every device, and nothing of it is ever saved. Work it out once per year and
 * layout (`useMemo`), not per paint.
 */

/** How tall each kind stands, in units: the tallest go to the back. A kind's picture has this size too. */
export const KIND_HEIGHT: Record<string, number> = {
  oak: 2.2, sapling: 1.4, birch: 2.2, willow: 1.9, beech: 2.2, cherry: 1.9, apple: 1.8, maple: 2.2, hawthorn: 1.8, rowan: 2, magnolia: 1.8, chestnut: 2.2, elm: 2.2, olive: 1.7,
  pine: 2.1, cedar: 1.9,
  yew: 1.5, cypress: 2, holly: 1.1, laurel: 1, juniper: 0.9, 'climbing-rose': 1.5, rose: 0.8, hydrangea: 0.8, peony: 0.7, bramble: 0.8, thornbush: 0.8, blackthorn: 1,
  'wild-rose': 0.6, sunflower: 1.25, foxglove: 1.1, thistle: 0.7, lavender: 0.7, sage: 0.6, poppy: 0.6, bluebells: 0.5, daisy: 0.4, snowdrop: 0.4, 'winter-rose': 0.35, marigolds: 0.35, violets: 0.3, hosta: 0.5, toadstools: 0.3,
  fern: 0.6, moss: 0.25,
}
const heightOf = (kind: string) => KIND_HEIGHT[kind] ?? 0.6

/** low kinds are drawn a little larger, so a daisy is still a daisy beside an oak */
const larger = (height: number) => (height < 0.75 ? 1.42 : height < 1.3 ? 1.2 : 1)

/** What the layout needs of a plant. */
export type MapPlant = Pick<Plant, 'id' | 'since' | 'growth' | 'reads'> & Partial<Pick<Plant, 'night'>> & { kind: { id: string }; book: { title: string; color?: string } }

export interface PlacedPlant<P extends MapPlant = MapPlant> {
  plant: P
  corner: Corner
  /** the point it stands on, px of the stage */
  x: number
  y: number
  /** the name of its picture: its kind, or the shared sprout */
  picture: string
  /** px per unit it is drawn with */
  unit: number
  mirrored: boolean
  /** the middle of its visible head: a tap picks the nearest of these */
  heart: { x: number; y: number }
}

export interface MapCorner<P extends MapPlant = MapPlant> {
  corner: Corner
  /** in the order she finished them, which is the order of ‹ › on the card */
  plants: PlacedPlant<P>[]
}

/** The corner of a finish day: December stands with January and February of its own year. */
export function cornerOf(day: string): Corner {
  const month = Number(day.slice(5, 7))
  return month === 12 || month < 3 ? 0 : month < 6 ? 1 : month < 9 ? 2 : 3
}

// ---- the places in a corner ---------------------------------------------------------------------

type Point = [number, number]

/** a fixed "random" number 0 to 1 for a whole number: the same on every device */
const chance = (n: number) => {
  let t = Math.imul(n + 0x6d2b79f5, 0x2c1b3c6d)
  t = Math.imul(t ^ (t >>> 15), 0x297a2d39)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

interface Bed {
  cells: Point[]
  area: number
}
const beds = new Map<string, Bed>()
/** the free ground of a corner, as a fine grid of points; a little inside its edge */
function bedOf(m: MapShape, corner: Corner): Bed {
  const key = m.id + corner
  let bed = beds.get(key)
  if (!bed) {
    const step = m.id === 'wide' ? 9 : 5
    const inside = m.id === 'wide' ? 17 : 9
    const cells: Point[] = []
    // only its own quarter: nothing outside it is ever in its bed, and this is most of the work
    const [x0, x1] = corner === 0 || corner === 3 ? [0, m.cx] : [m.cx, m.W]
    const [y0, y1] = corner < 2 ? [m.top, m.cy] : [m.cy, m.H]
    const from = (v: number) => (Math.floor(v / step) + 0.5) * step
    for (let y = from(y0); y < y1; y += step) for (let x = from(x0); x < x1; x += step) if (fromCorner(m, corner, x, y) < -inside) cells.push([x, y])
    beds.set(key, (bed = { cells, area: cells.length * step * step }))
  }
  return bed
}

/** each point moves to the middle of the ground that is nearest to it: evenly spread after a few rounds */
function settle(cells: readonly Point[], points: Point[], rounds: number): Point[] {
  const n = points.length
  const px = Float64Array.from(points, (p) => p[0])
  const py = Float64Array.from(points, (p) => p[1])
  const sum = new Float64Array(n * 3)
  for (let k = 0; k < rounds; k++) {
    sum.fill(0)
    for (const [x, y] of cells) {
      let best = 0
      let least = Infinity
      for (let i = 0; i < n; i++) {
        const dx = x - px[i]
        const dy = y - py[i]
        const d = dx * dx + dy * dy
        if (d < least) {
          least = d
          best = i
        }
      }
      sum[best * 3] += x
      sum[best * 3 + 1] += y
      sum[best * 3 + 2]++
    }
    for (let i = 0; i < n; i++)
      if (sum[i * 3 + 2]) {
        px[i] = sum[i * 3] / sum[i * 3 + 2]
        py[i] = sum[i * 3 + 1] / sum[i * 3 + 2]
      }
  }
  return points.map((_, i): Point => [px[i], py[i]])
}

/** places come four at a time, so most new books move nothing at all */
const STEP = 4
const settled = new Map<string, Point[][]>()
/**
 * The places of a corner with 4, 8, 12 … of them. Every larger set grows out of the one before: the old
 * places stay where they are but for a small shift, and four new ones open where the ground is emptiest.
 * So a place keeps its number, and a plant its place, however many books follow.
 */
function placesFor(m: MapShape, corner: Corner, count: number): Point[] {
  const key = m.id + corner
  const { cells } = bedOf(m, corner)
  const sets = settled.get(key) ?? [settle(cells, Array.from({ length: STEP }, (_, i): Point => [...cells[Math.floor(((i + 1) * 0.618034 * cells.length) % cells.length)]]), 24)]
  settled.set(key, sets)
  const need = Math.max(1, Math.ceil(count / STEP))
  while (sets.length < need) {
    const pts = sets[sets.length - 1].map((p): Point => [...p])
    // how far each bit of ground is from its nearest place
    const near = new Float64Array(cells.length).fill(Infinity)
    const reach = (p: Point) => cells.forEach((c, i) => (near[i] = Math.min(near[i], (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2)))
    pts.forEach(reach)
    for (let k = 0; k < STEP; k++) {
      let at = 0
      for (let i = 1; i < near.length; i++) if (near[i] > near[at]) at = i
      pts.push([...cells[at]])
      reach(cells[at])
    }
    sets.push(settle(cells, pts, 8))
  }
  return sets[need - 1]
}

/**
 * Works out a corner's places beforehand, one small step at a time (a millisecond or two), so a page
 * can spread the work over short goes instead of stopping for it (`useGardenMap`). True when they are
 * all there; `mapGarden` after it takes a few milliseconds.
 */
export function warmCorner(id: LayoutId, corner: Corner, count: number): boolean {
  if (isWarm(id, corner, count)) return true
  placesFor(MAP[id], corner, ((settled.get(id + corner)?.length ?? 0) + 1) * STEP)
  return isWarm(id, corner, count)
}
/** whether a corner's places are worked out already */
export const isWarm = (id: LayoutId, corner: Corner, count: number) => count === 0 || (settled.get(id + corner)?.length ?? 0) >= Math.ceil(count / STEP)

/** how far to the back a place is: the tall plants stand up and outside, the low ones by the path */
function backness(m: MapShape, corner: Corner, [x, y]: Point): number {
  const out = (corner === 0 || corner === 3 ? m.cx - x : x - m.cx) / (m.W / 2)
  return corner < 2 ? out * 0.62 - (y / m.H) * 1.7 : out - (y / m.H) * 0.55
}

/** two plants change places only when one is clearly taller */
const TALLER = 0.15

/**
 * Which place each plant gets, in the order she finished them. A new plant comes in by the path and works
 * its way back past lower neighbours; each of those steps one place forward and the rest stand still.
 * So the tall ones end up behind, yet a new book never sends a plant across its corner.
 */
export function standIn(m: MapShape, corner: Corner, heights: readonly number[]): { points: Point[]; at: number[] } {
  let points = placesFor(m, corner, 1)
  let back: number[] = []
  let beside: number[][] = []
  /** which plant stands in a place, by its number */
  const holder: number[] = []
  const heightAt = (place: number) => (holder[place] === undefined ? 0 : heights[holder[place]])
  heights.forEach((height, n) => {
    if (n % STEP === 0) {
      // the corner as it was when this book was finished: so earlier plants never choose again
      points = placesFor(m, corner, n + 1)
      back = points.map((p) => backness(m, corner, p))
      const near = Math.sqrt(bedOf(m, corner).area / points.length) * 1.55
      beside = points.map((p, i) => points.flatMap((q, j) => (i !== j && Math.hypot(p[0] - q[0], p[1] - q[1]) < near ? [j] : [])))
    }
    // the free place nearest to the path
    let place = -1
    for (let i = 0; i < points.length; i++) if (holder[i] === undefined && (place < 0 || back[i] < back[place])) place = i
    // and from there back past every clearly lower neighbour, the lowest first
    for (;;) {
      let next = -1
      for (const j of beside[place])
        if (back[j] > back[place] && heightAt(j) + TALLER < height && (next < 0 || heightAt(j) < heightAt(next) || (heightAt(j) === heightAt(next) && back[j] > back[next]))) next = j
      if (next < 0) break
      if (holder[next] === undefined) delete holder[place]
      else holder[place] = holder[next]
      place = next
    }
    holder[place] = n
  })
  return { points, at: heights.map((_, n) => holder.indexOf(n)) }
}

/** px per unit in a corner with this many plants: the more, the smaller, so they stay close together */
const unitFor = (m: MapShape, corner: Corner, count: number) => Math.min(m.cap, 1.16 * Math.sqrt(bedOf(m, corner).area / Math.max(STEP, Math.ceil(count / STEP) * STEP)))

function placeCorner<P extends MapPlant>(m: MapShape, corner: Corner, plants: readonly P[]): MapCorner<P> {
  if (!plants.length) return { corner, plants: [] }
  const { points, at } = standIn(m, corner, plants.map((p) => heightOf(p.kind.id)))
  const base = unitFor(m, corner, plants.length)
  const share = Math.sqrt(bedOf(m, corner).area / points.length)
  const loose = share * 0.14
  return {
    corner,
    plants: plants.map((plant, i) => {
      const place = at[i]
      // a nudge off the even grid, but never out of the bed
      const nudge = (k: number) => (chance(place * 8 + corner * 2 + k) - 0.5) * loose
      let [x, y] = points[place]
      if (fromCorner(m, corner, x + nudge(0), y + nudge(1)) < 0) {
        x += nudge(0)
        y += nudge(1)
      }
      // on a phone the outer places lie straight above each other: some of them stand further in
      if (m.id === 'tall' && Math.min(x - m.side, m.W - m.side - x) < share * 0.75) x += (x < m.cx ? 1 : -1) * ((place * 0.618034) % 1) * share * 0.5
      const sprout = plant.growth < YOUNG_FROM
      const height = sprout ? 0.45 : heightOf(plant.kind.id)
      const grown = sprout ? 0.85 : 0.55 + 0.45 * plant.growth
      const reread = 1 + REREAD_STEP * Math.min(REREAD_CAP, Math.max(0, plant.reads - 1))
      const unit = base * larger(heightOf(plant.kind.id)) * grown * reread
      return { plant, corner, x, y, picture: sprout ? 'sprout' : plant.kind.id, unit, mirrored: i % 2 === 1, heart: { x, y: y - unit * Math.min(height, 1.1) * 0.4 } }
    }),
  }
}

// ---- the path -----------------------------------------------------------------------------------

/** four stones side by side */
export const LANES = 4
const lines = new Map<LayoutId, ReturnType<typeof pathLine>>()
const lineOf = (m: MapShape) => {
  let line = lines.get(m.id)
  if (!line) lines.set(m.id, (line = pathLine(m)))
  return line
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
const leap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

export interface DayPlace {
  x: number
  y: number
  /** the path's middle line there, for what stands beside a day */
  line: PathPoint
}

/**
 * A day's own place on the path, the same every year: the winter quarter holds December, January and
 * February, so the year starts a third into it, at the upper left, and runs clockwise.
 */
export function dayPlace(m: MapShape, day: string): DayPlace {
  const year = Number(day.slice(0, 4))
  const quarter = cornerOf(day)
  const december = day.slice(5, 7) === '12'
  const from = quarter === 0 ? `${december ? year : year - 1}-12-01` : `${year}-${String(quarter * 3).padStart(2, '0')}-01`
  const length = quarter === 0 ? 90 + Number(leap(december ? year + 1 : year)) : quarter === 3 ? 91 : 92
  const index = daysBetween(from, day)
  const lane = index % LANES
  const line = lineOf(m)(quarter, (Math.floor(index / LANES) + 0.5 + (lane % 2) * 0.28 - 0.14) / Math.ceil(length / LANES))
  const off = ((lane + 0.5) / LANES - 0.5) * (m.band - 3)
  return { x: line.x + line.nx * off, y: line.y + line.ny * off, line }
}

/** a point beside the path at a day or along a quarter: `side` 1 is the outside, -1 the inside */
function beside(m: MapShape, line: PathPoint, side: 1 | -1, off: number): { x: number; y: number } {
  const a = { x: line.x + line.nx * off, y: line.y + line.ny * off }
  const b = { x: line.x - line.nx * off, y: line.y - line.ny * off }
  return fromPath(m, a.x, a.y) * side > fromPath(m, b.x, b.y) * side ? a : b
}

export const BENCH_FROM = 7
export const BENCH_APART = 18

/**
 * The days a bench stands by (D-0155 §6): the middle of each month's best run of seven reading days or
 * more, never within 18 days of the bench before. A repaired day keeps a run going, but no bench stands by it.
 */
export function benchDays(days: readonly string[], repaired: ReadonlySet<string> = new Set()): string[] {
  const best = new Map<string, string[]>()
  let run: string[] = []
  for (const day of [...new Set(days)].sort()) {
    const last = run[run.length - 1]
    run = last && last.slice(0, 7) === day.slice(0, 7) && addDays(last, 1) === day ? [...run, day] : [day]
    if (run.length >= BENCH_FROM && run.length > (best.get(day.slice(0, 7))?.length ?? 0)) best.set(day.slice(0, 7), run)
  }
  const out: string[] = []
  for (const month of [...best.keys()].sort()) {
    const r = best.get(month)!
    const middle = Math.floor(r.length / 2)
    const day = r.map((d, i) => ({ d, off: Math.abs(i - middle) })).filter(({ d }) => !repaired.has(d)).sort((a, b) => a.off - b.off)[0]?.d
    const last = out[out.length - 1]
    if (day && (!last || daysBetween(last, day) >= BENCH_APART)) out.push(day)
  }
  return out
}

/** Eight lanterns along the outside of the path, all year. */
export function lanternPlaces(m: MapShape): { x: number; y: number }[] {
  const off = m.band / 2 + (m.id === 'wide' ? 9 : 5)
  return [0, 1, 2, 3].flatMap((q) =>
    [0.02, 0.5].map((f) => {
      // the top one goes along the path until its foot is dry: half a unit from the brook's stones
      for (let along = f; ; along += 0.01) {
        const p = beside(m, lineOf(m)(q, along), 1, off)
        if (along > f + 0.4 || fromBrook(m, p.x, p.y) >= m.unit * 0.5) return p
      }
    }),
  )
}

// ---- the middle ---------------------------------------------------------------------------------

export interface Standing {
  x: number
  y: number
  /** px per unit it is drawn with at full size */
  unit: number
}

/** The reading tree, the pond, her reading bench, the gate and the greenhouse. */
export function fixedPlaces(m: MapShape): Record<'tree' | 'pond' | 'bench' | 'gate' | 'greenhouse', Standing> {
  const wide = m.id === 'wide'
  return {
    tree: { x: m.cx - (wide ? 92 : 22), y: m.cy - (wide ? 4 : 28), unit: m.unit * (wide ? 1.02 : 0.95) },
    pond: { x: m.cx + (wide ? 78 : 14), y: m.cy + (wide ? 28 : 42), unit: m.unit * (wide ? 1.18 : 0.98) },
    bench: { x: m.cx - (wide ? 150 : 42), y: m.cy + (wide ? 34 : 14), unit: m.unit * 0.95 },
    gate: { x: m.cx, y: m.H - 4, unit: m.unit * 0.92 },
    greenhouse: { ...m.greenhouse, unit: m.unit * (wide ? 1.3 : 1.12) },
  }
}

/** Forty places for the tiny books in the reading tree, from its foot, in the tree's own units (y down). */
export const TREE_BOOKS: readonly Point[] = Array.from({ length: 40 }, (_, i): Point => {
  // from the outside of the crown inwards in turns, so three books already look scattered
  const q = Math.sqrt((((i * 17) % 40) + 0.5) / 40) * 0.92
  return [Math.cos(i * 2.39996) * q * 0.94, -1.2 + Math.sin(i * 2.39996) * q * 0.62]
})

// ---- the whole map ------------------------------------------------------------------------------

export interface GardenMap<P extends MapPlant = MapPlant> {
  shape: MapShape
  corners: MapCorner<P>[]
  benches: { day: string; x: number; y: number }[]
  lanterns: { x: number; y: number }[]
}

/** A year's plants in their four corners, each in the order she finished them. */
export function inCorners<P extends MapPlant>(garden: { year: number; plants: readonly P[] }): P[][] {
  const by: P[][] = [[], [], [], []]
  const plants = [...garden.plants]
  if (garden.year === EARLIER_YEAR || plants.some((p) => !p.since)) {
    // finishes with no day: spread over the four corners in turn, by title
    plants.sort((a, b) => a.book.title.localeCompare(b.book.title, 'en') || a.id.localeCompare(b.id))
    plants.forEach((p, i) => by[i % 4].push(p))
  } else {
    plants.sort((a, b) => a.since!.localeCompare(b.since!))
    for (const p of plants) by[cornerOf(p.since!)].push(p)
  }
  return by
}

/** A year's garden on the map. `days` are its reading days, `repaired` those she repaired. */
export function mapGarden<P extends MapPlant>(id: LayoutId, garden: { year: number; plants: readonly P[]; days?: readonly string[]; repaired?: ReadonlySet<string> }): GardenMap<P> {
  const shape = MAP[id]
  const by = inCorners(garden)
  const off = shape.band / 2 + (id === 'wide' ? 15 : 9)
  return {
    shape,
    corners: by.map((list, corner) => placeCorner(shape, corner as Corner, list)),
    benches: garden.year === EARLIER_YEAR ? [] : benchDays(garden.days ?? [], garden.repaired).map((day) => ({ day, ...beside(shape, dayPlace(shape, day).line, -1, off) })),
    lanterns: lanternPlaces(shape),
  }
}
