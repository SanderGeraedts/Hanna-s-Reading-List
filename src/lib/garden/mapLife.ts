import type { Visit, VisitDoing } from './creatureVisits'
import type { CornerPlaces, DayPlaces, WalkStop } from './dayView'
import { dayPlace, fixedPlaces } from './mapLayout'
import type { GardenMap } from './mapLayout'
import { cornerSeason } from './mapShape'
import { boxOf, hillFoot, overlap } from './mapThings'
import type { MapThing } from './mapThings'
import type { MapShape } from './mapShape'
import type { GardenPath } from './path'
import type { SheepKind } from './sheep'
import type { GardenDay } from './gardenDay'
import { gardenPicture } from './gardenPictures'
import type { GardenPicture } from './gardenPictures'
import type { Season } from './seasons'
import type { SpeciesId } from '../creatures/species'
import type { Stage } from '../creatures/creature'
import { STILL_SIZE, creatureStill } from '#/components/creatures/stillPaths'
import { SHEEP_STILL_SIZE, SHEEP_TILE, daySheep } from '#/components/sheep/sheepStillPaths'
import { PICTURE_UNIT } from './gardenPictures'

/**
 * Where what lives in the garden is on the map (T-0288 Design §6): her dog, today's surprise and
 * visitor, her creatures and the sheep. The dog and the day are drawn in units of their own, `lifeUnit`
 * px of the stage each, so their small drawings stay what they were. Only numbers.
 */

/** px of the stage per unit of the drawings over it: a dog is a little smaller than the bench */
export const lifeUnit = (m: MapShape) => m.unit * 1.5

type P = readonly [x: number, y: number]
interface Lawn {
  /** the free strip of lawn before the tree and the pond */
  lawn: readonly [x0: number, y0: number, x1: number, y1: number]
  dog: P
  /** for each thing a creature does, a place for the first and for the second */
  visits: Record<Exclude<VisitDoing, 'dog-chase' | 'dog-roll' | 'dog-walk'>, readonly [P, P]>
  /** by the reading bench, where they sleep at night */
  beds: readonly [P, P]
  /** where a butterfly, a robin or a bee comes down for a moment */
  perches: readonly P[]
  /** six places for today's hidden find, all outside the corners */
  finds: readonly P[]
}
const LAWN: Record<MapShape['id'], Lawn> = {
  tall: {
    lawn: [122, 488, 222, 516],
    dog: [160, 484],
    visits: { sniff: [[198, 402], [224, 358]], splash: [[164, 470], [204, 474]], tree: [[176, 392], [195, 400]], water: [[116, 408], [190, 500]], leaf: [[204, 496], [178, 502]], seed: [[212, 486], [180, 500]] },
    beds: [[122, 440], [126, 462]],
    perches: [[140, 398], [228, 520], [118, 500], [246, 348], [150, 640], [232, 126]],
    finds: [[178, 404], [148, 436], [178, 480], [184, 600], [232, 668], [126, 668]],
  },
  wide: {
    lawn: [430, 588, 740, 626],
    dog: [512, 556],
    visits: { sniff: [[408, 470], [566, 562]], splash: [[612, 552], [664, 574]], tree: [[552, 508], [584, 520]], water: [[406, 520], [556, 604]], leaf: [[590, 598], [450, 590]], seed: [[470, 590], [700, 612]] },
    beds: [[398, 552], [404, 584]],
    perches: [[448, 516], [800, 520], [560, 612], [420, 440], [700, 760], [780, 150]],
    finds: [[596, 128], [644, 188], [784, 490], [424, 452], [690, 786], [508, 786]],
  },
}

export const findPlaces = (m: MapShape) => LAWN[m.id].finds
export const perches = (m: MapShape) => LAWN[m.id].perches

/** The reading corner in the drawings' own units, for `dayPlaces`. */
export function lifePlaces(m: MapShape): CornerPlaces {
  const u = lifeUnit(m)
  const at = fixedPlaces(m)
  const { lawn, dog } = LAWN[m.id]
  const p = (q: { x: number; y: number }) => ({ x: q.x / u, z: q.y / u })
  return {
    lawn: { x0: lawn[0] / u, z0: lawn[1] / u, x1: lawn[2] / u, z1: lawn[3] / u },
    tree: p(at.tree),
    bench: p(at.bench),
    dog: { x: dog[0] / u, z: dog[1] / u, turn: -0.5 },
    pond: p(at.pond),
  }
}

/** The newest stone of the path, where her dog sits after her walk. */
export function lastStone(m: MapShape, path: GardenPath | null | undefined): WalkStop | null {
  const last = path?.stones.at(-1)
  if (!last) return null
  const u = lifeUnit(m)
  const at = dayPlace(m, last.day)
  return { x: at.x / u, z: at.y / u }
}

export interface VisitSpot {
  petId: string
  doing: VisitDoing
  /** px of the stage, where its feet are */
  x: number
  y: number
}

/** Where each visiting creature sits: by what it does, or beside her dog. */
export function visitSpots(m: MapShape, visits: readonly Visit[], at: DayPlaces | null, night = false): VisitSpot[] {
  const u = lifeUnit(m)
  const { dog: rest, visits: places, beds } = LAWN[m.id]
  const dog = at?.dog ? ([at.dog.x * u, at.dog.z * u] as const) : rest
  const others = [dog, ...(at?.visitor ? [[at.visitor.x * u, at.visitor.z * u] as const] : [])]
  const taken = new Map<VisitDoing, number>()
  return visits.map((v) => {
    const nth = taken.get(v.doing) ?? 0
    taken.set(v.doing, nth + 1)
    const base = { petId: v.petId, doing: v.doing }
    if (v.doing === 'dog-chase' || v.doing === 'dog-roll' || v.doing === 'dog-walk') return { ...base, x: dog[0] + u * (0.42 + nth * 0.36), y: dog[1] + u * 0.1 }
    // by night they sleep by the reading bench
    const [one, two] = night && v.doing === 'tree' ? beds : places[v.doing]
    const order = nth % 2 ? [two, one] : [one, two]
    // not on top of the deer or the dog: then a place where another would be
    const free = [...order, ...places.tree, ...places.water].find((p) => others.every((o) => Math.hypot(p[0] - o[0], p[1] - o[1]) > u * 0.75))
    const [x, y] = free ?? order[0]
    return { ...base, x, y }
  })
}

// ---- what is there today, as things of the painting --------------------------------------------

export interface LifeInput {
  day: GardenDay | null
  at: DayPlaces | null
  season: Season
  night: boolean
  /** her dog's colours, or null when she isn't in the garden */
  dog: readonly string[] | null
  /** the one creature of hers that is out, and where */
  creature: (VisitSpot & { species: SpeciesId; stage: Stage; shiny: boolean }) | null
  /** the colour of the book on the reading bench */
  book: string | null
}

/** px on the phone's stage; almost twice that on the computer's */
const CREATURE: Record<Stage, number> = { baby: 30, young: 34, grown: 38 }

/** a creature's still stands on a point low in its square */
const stillOf = (species: SpeciesId, stage: Stage, shiny = false): GardenPicture => ({ src: creatureStill(species, stage, shiny), w: STILL_SIZE, h: STILL_SIZE, ax: STILL_SIZE / 2, ay: STILL_SIZE * 0.93 })

export function lifeThings(m: MapShape, { day, at, season, night, dog, creature, book }: LifeInput): MapThing[] {
  const u = lifeUnit(m)
  const { bench, tree } = fixedPlaces(m)
  const out: MapThing[] = []
  const put = (name: string, x: number, y: number, unit: number, more: Partial<MapThing> = {}) => out.push({ name, season, x, y, unit: m.unit * unit, ...more })
  const still = (species: SpeciesId, stage: Stage, shiny: boolean, x: number, y: number) =>
    out.push({ name: species, season, picture: stillOf(species, stage, shiny), x, y, unit: ((m.id === 'wide' ? 1.84 : 1) * CREATURE[stage] * PICTURE_UNIT) / STILL_SIZE })
  /** on the bench's seat: painted right after the bench, a little higher */
  const onSeat = (name: string, unit: number, dx: number, more: Partial<MapThing>) => {
    const p = gardenPicture(name, season)
    const lift = (bench.unit * 0.34 * PICTURE_UNIT) / (m.unit * unit)
    if (p) put(name, bench.x + dx * bench.unit, bench.y + 0.2, unit, { picture: { ...p, ay: p.ay + lift }, hung: true, ...more })
  }
  const s = at?.surprise
  if (s && day?.surprise === 'puddle') put('puddle', s.x * u, s.z * u, 0.8, { flat: 1 })
  if (s && day?.surprise === 'frost') for (const [dx, dy, k] of [[-0.7, 0.1, 0.8], [0.6, -0.4, 0.6], [0.1, 0.5, 0.55]]) put('frost', s.x * u + dx * m.unit, s.z * u + dy * m.unit, k, { flat: 1 })
  if (s && day?.surprise === 'mushrooms') {
    // beside the reading tree, on the side without the bench
    put('toadstools', tree.x + m.unit * 0.72, tree.y + m.unit * 0.1, 0.62)
    put('toadstools', tree.x + m.unit * 0.42, tree.y + m.unit * 0.3, 0.45, { flip: true })
  }
  const v = at?.visitor
  if (v && day?.visitor === 'deer') put('deer', v.x * u, v.z * u, 0.95, { flip: Math.sin(v.turn) > 0 })
  if (v && day?.visitor === 'fox') still('red-fox', 'young', false, v.x * u, v.z * u)
  if (v && day?.visitor === 'hedgehog') still('hedgehog', 'young', false, v.x * u, v.z * u)
  if (at?.treasure && day?.treasure) put(`dug-${day.treasure}`, at.treasure.x * u, at.treasure.z * u, 0.6)
  if (dog) {
    const spot = at?.dog ?? lifePlaces(m).dog
    const flip = Math.sin(spot.turn) > 0.2
    const name = at?.sitting ? 'dog-sit' : day?.dog === 'roll' ? 'dog-roll' : night || day?.dog === 'nap' ? 'dog-nap' : 'dog-lie'
    if (at?.onBench) onSeat('dog-nap', 0.8, 0, { coat: dog })
    else put(name, spot.x * u, spot.z * u, name === 'dog-nap' ? 0.95 : 0.85, { coat: dog, flip })
  }
  if (creature) still(creature.species, creature.stage, creature.shiny, creature.x, creature.y)
  if (book && !at?.onBench) onSeat('openbook', 0.62, 0, { tint: book })
  return out
}

// ---- the sheep ----------------------------------------------------------------------------------

/** where the jumper lands: high on the hill, where no plant ever reaches */
const LANDING: P = [0.2, -0.04]
/** Where sheep can stand on the hill, along and deep, -1 to 1: eight at most. The ones past the first eight are only for a sheep whose own place is behind a plant. */
export const HILL_PLACES: readonly P[] = [
  [-0.5, -0.02], [0.42, 0], [-0.78, 0.2], [0.04, 0.36], [0.66, 0.24], [-0.3, 0.42], [0.3, 0.56], LANDING,
  [-0.17, -0.12], [-0.76, -0.16], [0.62, -0.06], [-0.4, -0.3], [0.24, 0.24], [0, 0.1], [-0.55, 0.14],
]
export const MOST_SHEEP = 8
const JUMP_FROM: P = [-0.12, -0.6]
/** how wide a sheep's picture is, in units of the map; the sheep in it is 62 % of that */
const TILE = 0.92

const pictureOf = (kind: SheepKind, pose: 'awake' | 'graze') => ({
  src: daySheep(kind, pose),
  w: SHEEP_STILL_SIZE,
  h: SHEEP_STILL_SIZE,
  ax: SHEEP_TILE.footX * SHEEP_STILL_SIZE,
  ay: SHEEP_TILE.footY * SHEEP_STILL_SIZE,
})
const unitOf = (m: MapShape) => (m.unit * TILE * PICTURE_UNIT) / SHEEP_STILL_SIZE

/** a plant may hide this much of a sheep, never more */
export const MOST_HIDDEN = 0.25
/** How much of a sheep on the hill lies behind the plants of the corners under it, 0 to 1. */
export function sheepHidden(sheep: MapThing, map: GardenMap, season: Season, grow = 1): number {
  const b = boxOf(sheep)!
  const w = b.x1 - b.x0
  // the sheep in its picture
  const body = { x0: b.x0 + w * 0.19, x1: b.x1 - w * 0.19, y0: b.y0 + w * 0.3, y1: b.y0 + w * SHEEP_TILE.footY }
  let hidden = 0
  for (const c of map.corners)
    for (const p of c.plants) {
      const q = p.y > sheep.y && boxOf({ name: p.picture, season: cornerSeason(c.corner, season), x: p.x, y: p.y, unit: p.unit * grow, flip: p.mirrored })
      if (!q) continue
      // a picture's own edge is air
      const [dx, dy] = [(q.x1 - q.x0) * 0.1, (q.y1 - q.y0) * 0.06]
      hidden += overlap(body, { x0: q.x0 + dx, x1: q.x1 - dx, y0: q.y0 + dy, y1: q.y1 })
    }
  return Math.min(1, hidden)
}

/**
 * The grazing flock as things of the painting: only on places no plant stands before, so a full corner
 * leaves fewer of them (the rest are in the "+N"). The landing stays free for one that is still jumping.
 */
export function sheepThings(m: MapShape, kinds: readonly SheepKind[], season: MapThing['season'], { map, grow, jumping }: { map?: GardenMap; grow?: number; jumping?: boolean } = {}): MapThing[] {
  const at = (kind: SheepKind, place: P, i: number): MapThing => ({ name: `sheep-${kind}`, season, picture: pictureOf(kind, i % 3 === 2 ? 'awake' : 'graze'), ...hillFoot(m, ...place), unit: unitOf(m), flip: i % 3 === 1 })
  const free = HILL_PLACES.filter((p) => !(jumping && p === LANDING) && (!map || [0, 1].every((i) => sheepHidden(at('white', p, i), map, season, grow) <= MOST_HIDDEN)))
  const own = free.filter((p) => HILL_PLACES.indexOf(p) < MOST_SHEEP)
  const taken = [...own, ...(jumping ? [LANDING] : [])].map((p) => hillFoot(m, ...p))
  for (const p of free) {
    // a spare place counts when no other sheep stands in it
    const f = hillFoot(m, ...p)
    if (own.includes(p) || taken.some((q) => Math.hypot(q.x - f.x, (q.y - f.y) * 1.3) < m.unit * 0.55)) continue
    own.push(p)
    taken.push(f)
  }
  // the newest ones stay when there isn't room for all
  return kinds.slice(-Math.min(MOST_SHEEP - Number(!!jumping), own.length)).map((kind, i) => at(kind, own[i], i))
}
/** The "+N" on the free grass between the hill's fence and the greenhouse, on no sheep. */
export const MORE_SHEEP: Record<MapShape['id'], P> = { tall: [154, 26], wide: [560, 92] }

/** The same sheep in its other pose: with its head up, or in the grass. */
export function grazing(t: MapThing): MapThing {
  const kind = t.name.slice('sheep-'.length) as SheepKind
  return { ...t, picture: pictureOf(kind, t.picture?.src === daySheep(kind, 'awake') ? 'graze' : 'awake') }
}

/** The newest sheep's jump: from behind the fence, over it, to its own place. Boxes in px of the stage. */
export function sheepJump(m: MapShape, kind: SheepKind, season: MapThing['season']) {
  const picture = pictureOf(kind, 'awake')
  const to = hillFoot(m, ...LANDING)
  const from = hillFoot(m, ...JUMP_FROM)
  const thing: MapThing = { name: `sheep-${kind}`, season, picture, ...to, unit: unitOf(m) }
  const box = boxOf(thing)!
  return { thing, src: picture.src, x: box.x0, y: box.y0, size: box.x1 - box.x0, dx: from.x - to.x, dy: from.y - to.y, high: m.unit * 0.75 }
}
