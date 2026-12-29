import type { YearCorner } from './corner'
import { gardenPicture, PICTURE_UNIT } from './gardenPictures'
import type { GardenPicture } from './gardenPictures'
import { KIND_HEIGHT, LANES, TREE_BOOKS, dayPlace, fixedPlaces } from './mapLayout'
import type { GardenMap, MapPlant } from './mapLayout'
import { BROOK_SCALE, CORNERS, OWN_SEASONS, brookAt, cornerSeason, fromPath, groundName, hillAt, pathLine } from './mapShape'
import type { Corner, LayoutId, MapShape } from './mapShape'
import type { GardenItemId } from './numbers'
import { EARLIER_YEAR } from './numbers'
import { hasMark, isGold, markOf } from './path'
import type { PathStone } from './path'
import type { SceneryId } from './scenery'
import { SEASON_LABEL } from './seasons'
import type { Season } from './seasons'

/**
 * Everything that is painted in a year's garden, and where (T-0288 Design §3 to §7, D-0155): the plants
 * of `mapLayout`, the stones of the path, the reading tree with its books, the pond, what she has
 * unlocked and what has arrived. Pure: `paintGarden` paints this list and knows nothing of books.
 */

export interface MapThing {
  /** its picture's name in `gardenArt.ts` */
  name: string
  season: Season
  /** a picture that isn't one of the garden's own (the sheep) */
  picture?: GardenPicture
  /** the point it stands on, px of the stage, and px per unit */
  x: number
  y: number
  unit: number
  flip?: boolean
  /** lies on the ground: painted before everything that stands, the highest number first, without a shadow */
  flat?: number
  /** hangs on or stands in another thing: no shadow of its own */
  hung?: boolean
  /** the colour its white parts take */
  tint?: string
  /** her dog's own colours: coat, feathering, nose. The right half of its file says which part is which */
  coat?: readonly string[]
  /** what it gives light like in the evening */
  light?: 'lantern' | 'house' | 'tree' | 'moon' | 'paper'
  /** tiny lights in a high tree on a winter evening */
  twinkle?: boolean
  /** a plant of hers (the book's id): when its picture fails to load, a sprout stands there */
  plant?: string
  /** grows at the foot of this plant (the book's id) */
  of?: string
}

export interface MapStone {
  day: string
  x: number
  y: number
  color: string
  gold: boolean
  note: boolean
  shield: boolean
  /** the picture of a step of the Choice tree beside it */
  step?: string
}

export interface GardenScene {
  shape: MapShape
  season: Season
  /** the ground's picture */
  ground: string
  things: MapThing[]
  stones: MapStone[]
  signs: { text: string; x: number; y: number }[]
  /** the tiny books in the reading tree */
  books: { x: number; y: number; unit: number; color: string }[]
  /** where the next seed would go, when one was asked for */
  mound: { x: number; y: number } | null
  /** today's rainbow: its foot's middle and how wide it reaches */
  rainbow?: { x: number; y: number; r: number }
}

/** A flower she planted, or a wild one from the garden jobs. */
export interface MeadowFlower {
  stage: 'seed' | 'bud' | 'flower'
  colour: string
  /** from the garden jobs, not from a seed of hers */
  wild?: boolean
}

export interface SceneInput<P extends MapPlant> {
  map: GardenMap<P>
  year: number
  season: Season
  corner?: YearCorner | null
  stones?: readonly PathStone[]
  items?: Iterable<GardenItemId>
  scenery?: readonly SceneryId[]
  /** the seasons whose whole set of finds she has: their decoration hangs on the gate */
  decorations?: readonly Season[]
  meadow?: readonly MeadowFlower[]
  /** also find a place for the next seed, and keep it and today's seeds away from these points */
  mound?: boolean
  avoid?: readonly { x: number; y: number }[]
  /** the plant she watered today is in flower: flowers at its foot (the book's id) */
  watered?: string | null
  /** what is there today: her dog, a visitor, the bird table */
  life?: readonly MapThing[]
  rainbow?: GardenScene['rainbow']
  /** how much fuller the plants stand from the garden jobs */
  grow?: number
  sheep?: readonly MapThing[]
  /** the picture of a Choice tree step */
  stepIcon?: (step: number) => string
}

type At = readonly [x: number, y: number, unit: number]
type Placed = 'dovecote' | 'birdhouse' | 'shed' | 'beehive' | 'seedtray' | 'birdbath' | 'snowman' | 'leafheap' | 'waterbench' | 'stones'
/** Where each item and piece of scenery stands, px of the stage and units: one fixed place each. */
const PLACE: Record<LayoutId, Record<Placed, At>> = {
  tall: {
    dovecote: [190, 70, 0.66], birdhouse: [215, 103, 0.6], shed: [337, 84, 0.62], beehive: [19, 116, 0.68], seedtray: [246, 101, 0.7],
    birdbath: [232, 392, 0.62], snowman: [226, 352, 0.68], leafheap: [208, 492, 0.6], waterbench: [134, 468, 0.66], stones: [222, 480, 0.5],
  },
  wide: {
    dovecote: [712, 130, 0.72], birdhouse: [650, 138, 0.74], shed: [1036, 118, 1.1], beehive: [82, 160, 0.7], seedtray: [836, 128, 0.8],
    birdbath: [752, 440, 0.7], snowman: [664, 430, 0.75], leafheap: [560, 572, 0.75], waterbench: [792, 550, 0.8], stones: [764, 566, 0.62],
  },
}

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}
/** The part of the painting a thing takes. */
export function boxOf(t: Pick<MapThing, 'name' | 'season' | 'picture' | 'x' | 'y' | 'unit' | 'flip'>): Box | null {
  const p = t.picture ?? gardenPicture(t.name, t.season)
  if (!p) return null
  const f = t.unit / PICTURE_UNIT
  const x0 = t.flip ? t.x - (p.w - p.ax) * f : t.x - p.ax * f
  return { x0, y0: t.y - p.ay * f, x1: x0 + p.w * f, y1: t.y + (p.h - p.ay) * f }
}
const area = (q: Box) => (q.x1 - q.x0) * (q.y1 - q.y0)
const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
/** how much of the smaller of two boxes lies under the other, 0 to 1 */
export const overlap = (a: Box, b: Box): number => shared(a, b) / Math.min(area(a), area(b))
/** how much of the first box lies under the second, 0 to 1 */
export const partCovered = (a: Box, by: Box): number => shared(a, by) / area(a)

/** One of the lanterns along the path, as it is drawn. */
export const lanternAt = (m: MapShape, season: Season, l: { x: number; y: number }) => ({ name: 'lantern', season, x: l.x, y: l.y, unit: m.unit * 0.85 })

/** the season something wears at a point: the real one, or its own corner's (`OWN_SEASONS`) */
const wears = (m: MapShape, x: number, y: number, today: Season, own: boolean): Season =>
  own ? cornerSeason((y < m.cy ? (x < m.cx ? 0 : 1) : x < m.cx ? 3 : 2) as Corner, today, true) : today

const HANGS = { spring: 'chime', summer: 'garland', autumn: 'acornlantern', winter: 'wreath' } as const

export function gardenScene<P extends MapPlant>(input: SceneInput<P>, own = OWN_SEASONS): GardenScene {
  const { map, season, corner } = input
  const m = map.shape
  const wide = m.id === 'wide'
  const at = fixedPlaces(m)
  const items = new Set(input.items ?? [])
  const scenery = new Set(input.scenery ?? [])
  const earlier = input.year === EARLIER_YEAR
  const things: MapThing[] = []
  const put = (name: string, x: number, y: number, unit: number, more: Partial<MapThing> = {}) => {
    const s = wears(m, x, y, season, own)
    if (gardenPicture(name, s)) things.push({ name, season: s, x, y, unit, ...more })
  }

  // the middle: the reading tree, the pond, her bench and what stands with them
  const count = map.corners.reduce((n, c) => n + c.plants.length, 0)
  const grown = corner?.tree.growth ?? 1 - Math.pow(0.945, count)
  const treeUnit = at.tree.unit * (0.42 + 0.58 * grown)
  put('readingtree', at.tree.x, at.tree.y, treeUnit, { light: 'tree' })
  if (items.has('swing')) put('swing', at.tree.x, at.tree.y + 0.5, treeUnit, { hung: true })
  if (corner?.pond || items.has('pond')) {
    // bigger with every series finished in the year
    const size = at.pond.unit * (corner?.pond ? 0.62 + 0.38 * Math.min(1, (corner.pond.radius - 0.42) / 0.48) : 0.72)
    put('pond', at.pond.x, at.pond.y, size, { flat: 1 })
    if (items.has('fountain')) put('fountain', at.pond.x, at.pond.y + 0.5, size * 0.88, { hung: true })
  } else if (items.has('fountain')) put('fountain', at.pond.x, at.pond.y, at.pond.unit * 0.7)
  put('bench', at.bench.x, at.bench.y, at.bench.unit)
  if (items.has('parasol')) put('parasol', at.bench.x - m.unit * 0.55, at.bench.y - 3, m.unit * 0.72)

  // what she unlocked and what arrived by itself, each in its own place
  const placed = (name: Placed, picture: string = name, more: Partial<MapThing> = {}) => {
    const [x, y, u] = PLACE[m.id][name]
    put(picture, x, y, u * m.unit, more)
  }
  if (items.has('bench')) placed('waterbench', 'bench')
  if (items.has('birdbath')) placed('birdbath')
  if (items.has('snowman')) placed('snowman')
  if (items.has('leaves')) placed('leafheap')
  if (items.has('dovecote')) placed('dovecote')
  if (items.has('seedlings')) placed('seedtray')
  if (scenery.has('birdhouse')) placed('birdhouse')
  if (scenery.has('shed')) placed('shed')
  if (scenery.has('beehive')) placed('beehive')
  if (scenery.has('stones')) placed('stones', 'stones', { flat: 1 })
  if (scenery.has('brook')) {
    const b = brookAt(m)
    put(`brook-${m.id}`, b.x, b.y, m.unit * BROOK_SCALE, { flat: 2 })
  }
  put('greenhouse', at.greenhouse.x, at.greenhouse.y, at.greenhouse.unit, { light: 'house' })
  if (items.has('greenhouse')) put('vane', at.greenhouse.x, at.greenhouse.y + 0.01, at.greenhouse.unit, { hung: true })

  // the gate, and what hangs on it
  const gate = (name: string, y = 0) => put(name, at.gate.x, at.gate.y + y, at.gate.unit, { hung: y > 0 })
  gate(items.has('arch') ? 'arch' : 'posts')
  if (items.has('gate')) gate('gate', 0.1)
  if (items.has('lanterns')) gate('gatelanterns', 0.2)
  for (const s of input.decorations ?? []) gate(HANGS[s], 0.3)

  // the sheep on their hill, and the hill's fence
  if (scenery.has('fence') || input.sheep?.length) put('fence', m.hill.x, hillFoot(m, 0, FENCE_AT).y, m.unit * 0.62)
  things.push(...(input.sheep ?? []))
  for (const l of map.lanterns) put('lantern', l.x, l.y, lanternAt(m, season, l).unit, { light: 'lantern' })
  if (!earlier) for (const b of freeBenches(map, things)) put('bench', b.x, b.y, m.unit * BENCH_UNIT)

  // the path
  const stones: MapStone[] = []
  if (!earlier)
    for (const s of input.stones ?? []) {
      const p = dayPlace(m, s.day)
      const steps = markOf(s, 'tree')?.steps
      stones.push({ day: s.day, x: p.x, y: p.y, color: s.color, gold: isGold(s), note: hasMark(s, 'note'), shield: hasMark(s, 'shield'), step: steps?.length ? input.stepIcon?.(Math.max(...steps)) : undefined })
      if (hasMark(s, 'lantern')) {
        // a series finished: a small round paper lantern on the outside of the path, level with its day
        const out = fromPath(m, p.line.x + p.line.nx, p.line.y + p.line.ny) > 0 ? 1 : -1
        const off = (m.band / 2 + 2) * out
        put('paperlantern', p.line.x + p.line.nx * off, p.line.y + p.line.ny * off, m.unit * 0.62, { light: 'paper' })
      }
    }

  // the meadow: the flowers of her seeds and of the jobs, on the lawn in the middle
  const meadow = plantMeadow(m, things, input.meadow ?? [], input.avoid ?? [])
  for (const { flower: f, x, y, size } of meadow.flowers)
    put(f.stage === 'seed' ? 'mound' : f.stage === 'bud' ? 'seedbud' : 'seedflower', x, y, m.unit * 0.7 * size, { tint: f.stage === 'seed' ? undefined : f.colour, hung: true })
  // what is only there today comes last, so nothing makes way for it
  things.push(...(input.life ?? []))

  // her plants, each with the shared small pictures at its foot
  const grow = input.grow ?? 1
  for (const c of map.corners)
    for (const p of c.plants) {
      const { night, reads, kind, id } = p.plant
      const s = cornerSeason(c.corner, season, own)
      const foot = Math.min(m.unit * 0.8, p.unit * 0.9)
      things.push({ name: p.picture, season: s, x: p.x, y: p.y, unit: p.unit * grow, flip: p.mirrored, plant: id, twinkle: p.picture !== 'sprout' && (KIND_HEIGHT[kind.id] ?? 0) > 1.6 })
      if (night) things.push({ name: 'moonflower', season: s, x: p.x + p.unit * 0.3, y: p.y + 2, unit: foot, light: 'moon', hung: true, of: id })
      if (reads > 1 || id === input.watered) things.push({ name: 'tuft', season: s, x: p.x - p.unit * 0.28, y: p.y + 2, unit: foot, hung: true, of: id })
    }
  things.sort((a, b) => (b.flat ?? 0) - (a.flat ?? 0) || a.y - b.y)

  const leaves = corner?.tree.leaves ?? map.corners.flatMap((c) => c.plants.map((p) => p.plant.book.color ?? '#8a9a6a'))
  const books = leaves.slice(0, TREE_BOOKS.length).map((color, i) => ({ x: at.tree.x + TREE_BOOKS[i][0] * treeUnit, y: at.tree.y + TREE_BOOKS[i][1] * treeUnit, unit: Math.max(treeUnit * 0.9, m.unit * 0.55), color }))

  const edge = wide ? 74 : 40
  const signs = earlier
    ? []
    : CORNERS.map((s, c) => ({ text: SEASON_LABEL[s], x: c === 0 || c === 3 ? edge : m.W - edge, y: (c < 2 ? m.cy - m.gap : m.H - m.foot) + (wide ? 8 : 6) }))
  return { shape: m, season, ground: groundName(m.id, own), things, stones, signs, books, mound: input.mound ? meadow.next : null, rainbow: input.rainbow }
}

/** Only what can be seen in a part of the stage, so nothing else is fetched for it. Without the signs. */
export function partOf(scene: GardenScene, part: { x: number; y: number; w: number; h: number }): GardenScene {
  const view = { x0: part.x, y0: part.y, x1: part.x + part.w, y1: part.y + part.h }
  const sees = (b: Box | null, least = 0) => !!b && overlap(b, view) > least
  const tree = scene.things.some((t) => t.name === 'readingtree' && sees(boxOf(t)))
  return {
    ...scene,
    // a strip of a greenhouse or a sheep's feet at the edge looks like a mistake
    things: scene.things.filter((t) => sees(boxOf(t), t.plant || t.flat ? 0 : 0.3)),
    signs: [],
    books: tree ? scene.books : [],
  }
}

// ---- the hill -----------------------------------------------------------------------------------

/** the fence crosses the hill's back */
export const FENCE_AT = -0.42
/** A point on the hill: `along` and `deep` from -1 to 1 of its half width and depth. */
export function hillFoot(m: MapShape, along: number, deep: number): { x: number; y: number } {
  const x = m.hill.x + along * m.hill.w
  const y = m.hill.y + deep * m.hill.d
  // the ground's own height there, seen from 40 degrees up, as the ground's picture has it
  return { x, y: y - hillAt(m, x, y) * m.hill.h * 0.766 * m.unit }
}

// ---- the benches of her best runs ---------------------------------------------------------------

const BENCH_UNIT = 0.52
/** a bench may slide this many rows of stones along the path to stand free */
const SLIDE = 40

/**
 * A month's bench stands on the inside of the path by its run (D-0155 §6). Where the reading tree, the
 * pond or another bench is in the way it slides along the path to the nearest place that is free.
 */
function freeBenches(map: GardenMap, things: readonly MapThing[]): { x: number; y: number }[] {
  const m = map.shape
  const taken = things
    .filter((t) => t.flat !== 2)
    .map(boxOf)
    .filter((b): b is Box => !!b)
  const line = pathLine(m)
  const off = m.band / 2 + (m.id === 'wide' ? 15 : 9)
  const box = (x: number, y: number) => boxOf({ name: 'bench', season: 'spring', x, y, unit: m.unit * BENCH_UNIT })!
  // places all along the inside, a row of stones apart
  const rows = Math.ceil(92 / LANES)
  const all = Array.from({ length: 4 * rows }, (_, i) => {
    const l = line(Math.floor(i / rows), ((i % rows) + 0.5) / rows)
    const inside = fromPath(m, l.x + l.nx, l.y + l.ny) < 0 ? 1 : -1
    return { x: l.x + l.nx * off * inside, y: l.y + l.ny * off * inside + 3 }
  })
  const far = (p: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(p.x - b.x, p.y - b.y)
  return map.benches.map((b) => {
    const from = all.reduce((best, p, i) => (far(p, b) < far(all[best], b) ? i : best), 0)
    let place = all[from]
    let least = Infinity
    for (let k = 0; k <= SLIDE * 2 && least > 0; k++) {
      const p = all[(from + (k % 2 ? 1 : -1) * Math.ceil(k / 2) + all.length) % all.length]
      const under = taken.reduce((sum, t) => sum + overlap(box(p.x, p.y), t), 0)
      if (under < least - 0.02) {
        least = under < 0.03 ? 0 : under
        place = p
      }
    }
    taken.push(box(place.x, place.y))
    return place
  })
}

// ---- the meadow ---------------------------------------------------------------------------------

/** Free places on the lawn in the middle for `n` small flowers, spread by the golden angle; past 60 they get smaller. */
export function meadowSpots(m: MapShape, things: readonly MapThing[], n: number): { x: number; y: number; size: number }[] {
  if (n <= 0) return []
  const size = Math.min(1, Math.sqrt(60 / n))
  // a flower may stand behind a bench's back, but never under the tree's crown, and not on a thing's foot
  const taken = things.flatMap((t) => {
    const b = t.flat === 2 ? null : boxOf(t)
    if (!b) return []
    const low = t.name === 'readingtree' ? b.y0 : Math.max(b.y0, t.y - m.unit * 0.5)
    return [{ x0: b.x0 - 5, x1: b.x1 + 5, y0: low - 3, y1: b.y1 + 12 * size }]
  })
  const find = (steps: number) => {
    const out: { x: number; y: number; size: number }[] = []
    for (let i = 0; i < steps && out.length < n; i++) {
      const a = i * 2.39996
      const q = Math.sqrt((i + 0.5) / steps)
      const x = m.cx + Math.cos(a) * q * m.rx
      const y = m.cy + Math.sin(a) * q * m.ry
      if (fromPath(m, x, y) > -m.band * 0.8 || taken.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) continue
      out.push({ x, y, size })
    }
    return out
  }
  // as few tries as give them all a place, so they lie as wide apart as they can
  for (let steps = Math.max(60, n * 2); ; steps = Math.ceil(steps * 1.4)) {
    const out = find(steps)
    if (out.length === n || steps > 20_000) return out
  }
}

export const MEADOW_PLACES = 60
/** a seed stands at least this far, in units of the map, from what she can do today */
const FROM_JOBS = 1.5

/**
 * Her flowers and the wild ones, each on its own place for good (T-0289 Design §3): hers fill the places from
 * the first on, the wild ones from the last back, so a new one never moves another. Only a seed she plants
 * today, and the place for the next one, skip a place too near to one of today's jobs.
 */
export function plantMeadow<F extends MeadowFlower>(m: MapShape, things: readonly MapThing[], flowers: readonly F[], avoid: readonly { x: number; y: number }[] = []) {
  const n = Math.max(MEADOW_PLACES, flowers.length + 1)
  const spots = meadowSpots(m, things, n)
  const used = new Set<number>()
  // two that follow each other stand far apart: a step that visits every place once
  const divides = (a: number, b: number): number => (b ? divides(b, a % b) : a)
  let step = Math.max(1, Math.round(spots.length * 0.382))
  while (divides(step, spots.length) !== 1) step++
  const placeAt = (i: number) => (i * step) % spots.length
  const near = (i: number) => avoid.some((a) => Math.hypot(spots[i].x - a.x, spots[i].y - a.y) < Math.max(m.unit, 40) * FROM_JOBS)
  const free = (careful: boolean) => {
    let any = -1
    for (let i = 0; i < spots.length; i++) {
      const at = placeAt(i)
      if (used.has(at)) continue
      if (!careful || !near(at)) return at
      if (any < 0) any = at
    }
    return any
  }
  const out: { flower: F; x: number; y: number; size: number }[] = []
  const stand = (flower: F, at: number) => {
    if (at < 0) return
    used.add(at)
    out.push({ flower, ...spots[at] })
  }
  let last = spots.length - 1
  for (const f of flowers) if (f.wild) stand(f, last < 0 ? -1 : placeAt(last--))
  for (const f of flowers) if (!f.wild) stand(f, free(f.stage === 'seed'))
  const next = free(true)
  return { flowers: out, next: next < 0 ? null : { x: spots[next].x, y: spots[next].y } }
}
