import { BED_D, BED_GAP, gardenLayout } from './view'
import type { GardenLayout } from './view'

/**
 * Where the stepping-stone path runs (T-0135 Design §1): through the grass only — down the
 * border beside a row of beds, across the grass under it, down the other side beside the next
 * row — a gentle S from the top left (January, by the first bed) to the bottom, by the last bed.
 * Never on a bed's earth, never in the hedge band at the top, never in the item strip, and clear
 * of the scenery in the corners.
 *
 * The route is shared out for a whole year (366 places) as soon as the garden is drawn, so a
 * stone's place never moves when a later day is added. When the garden is small the stones get
 * smaller and wind tighter; if even the smallest stones don't fit, the garden gets extra grass
 * below its last bed (the beds keep their places). Only arithmetic: both views draw from it.
 */

/**
 * Places on a year's route: every day of a leap year, plus room for the places marks keep free
 * (a bench after every 7 days in a row, a lantern's place after a series book's gold stone) and
 * the grass of short breaks. A year that somehow needs more puts its last stones in the last place.
 */
export const PATH_PLACES = 480
/** A plain stone's width, in garden units: a third of a plant at most, never smaller than this. */
export const STONE_MAX = 0.34
export const STONE_MIN = 0.14
/** A gold stone is this much bigger than a plain one: clearly bigger, also in 3D (T-0135 review, fix 3). */
export const GOLD_SCALE = 1.4
/** Marks stand beside their stone, at most this far from the path's middle. */
export const MARK_REACH = 0.45
/** A lantern's and a bench's own reach, for keeping them in the grass. */
export const MARK_R = 0.09

/** How far apart two stones' middles are, as a share of a plain stone: room for two gold ones. */
const PITCH = 1.46
/** Room kept from a bed's edge, the fence posts and the garden's edge. */
const EDGE = 0.04
/** The fence posts stand within this of the side edges; the path stays inside them. */
const FENCE = 0.4
/** The hedge band along the top: the path starts below it. */
export const HEDGE_BAND = 0.62
/** The potting shed and the beehive reach this far up from the item strip, in the bottom corners. */
const CORNER_REACH = 1.5

export type LaneDir = 'down' | 'right' | 'left'

/** A stretch of grass the path runs along: its rectangle and which way it goes. */
export interface Lane {
  x0: number
  z0: number
  x1: number
  z1: number
  dir: LaneDir
  /** the side away from the nearest plant, for a lantern: -1 towards smaller x (or z), +1 the other way */
  away: -1 | 1
}

export interface PathFit {
  /** a plain stone's width */
  stone: number
  /** grass added below the last bed, in units (0 when the path fits) */
  extra: number
  lanes: Lane[]
  /** how many places each lane holds, in order */
  room: number[]
}

/** The music lawn below the beds (T-0156): room for the bandstand and the orchestra, clear of the path and the beds. */
export const MUSIC_LAWN = 2.2
/** The reading corner's lawn below the beds (Garden part 1): the reading tree, its bench and the pond. */
export const CORNER_LAWN = 2.3

/**
 * The garden with room for its path: `gardenLayout` plus the extra grass the path may need, the
 * reading corner's lawn (Garden part 1) and below it the music lawn when the year has a bandstand
 * or a musician (T-0156). Grass added at the bottom never moves a bed or a stone.
 */
export function yearLayout(beds: number, columns = 1, path = false, strip = true, lawn = false, corner = false): GardenLayout {
  const base = path ? withExtra(gardenLayout(beds, columns, strip), pathFit(beds, columns).extra) : gardenLayout(beds, columns, strip)
  const withCorner = corner ? withExtra(base, CORNER_LAWN) : base
  return lawn ? withExtra(withCorner, MUSIC_LAWN) : withCorner
}

function withExtra(layout: GardenLayout, extra: number): GardenLayout {
  if (!extra) return layout
  return { ...layout, depth: layout.depth + extra, stripZ: layout.stripZ + extra }
}

/** The lanes of grass for a layout, `extra` being grass already added below the last bed. */
export function pathLanes(layout: GardenLayout, extra: number): Lane[] {
  const lanes: Lane[] = []
  const rows = Math.ceil(layout.beds.length / layout.columns)
  const left = { x0: FENCE, x1: BED_GAP }
  const right = { x0: layout.width - BED_GAP, x1: layout.width - FENCE }
  for (let r = 0; r < rows; r++) {
    const top = BED_GAP + r * (BED_D + BED_GAP)
    const bottom = top + BED_D
    const last = r === rows - 1
    const side = r % 2 === 0 ? left : right
    // beside the last row, the path stops short of the shed and the beehive in the bottom corners
    const end = last ? Math.min(bottom, layout.stripZ - CORNER_REACH) : bottom
    lanes.push({ ...side, z0: Math.max(top, HEDGE_BAND), z1: end, dir: 'down', away: r % 2 === 0 ? -1 : 1 })
    if (!last) lanes.push({ x0: FENCE, x1: layout.width - FENCE, z0: bottom, z1: bottom + BED_GAP, dir: r % 2 === 0 ? 'right' : 'left', away: -1 })
    else if (extra > 0) {
      const z1 = layout.stripZ - CORNER_REACH
      if (z1 > bottom) lanes.push({ x0: FENCE, x1: layout.width - FENCE, z0: bottom, z1, dir: r % 2 === 0 ? 'right' : 'left', away: -1 })
    }
  }
  return lanes
}

/** How a lane is filled with stones of width `stone`: tracks across it and steps along it. */
function laneGrid(lane: Lane, stone: number): { across: number; along: number; pitch: number; margin: number } {
  const pitch = stone * PITCH
  const margin = (stone * GOLD_SCALE) / 2 + EDGE
  const w = lane.dir === 'down' ? lane.x1 - lane.x0 : lane.z1 - lane.z0
  const l = lane.dir === 'down' ? lane.z1 - lane.z0 : lane.x1 - lane.x0
  const uw = w - margin * 2
  const ul = l - margin * 2
  if (uw < 0 || ul < 0) return { across: 0, along: 0, pitch, margin }
  return { across: Math.floor(uw / pitch) + 1, along: Math.floor(ul / pitch) + 1, pitch, margin }
}

const roomOf = (lanes: Lane[], stone: number) =>
  lanes.map((l) => {
    const g = laneGrid(l, stone)
    return g.across * g.along
  })

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

const fits = new Map<string, PathFit>()

/**
 * The biggest stone that lets a whole year fit in the grass, and the extra grass if even the
 * smallest stone doesn't. Depends only on the beds and the columns, so it is the same all year.
 */
export function pathFit(beds: number, columns = 1): PathFit {
  const key = `${beds}:${columns}`
  const had = fits.get(key)
  if (had) return had
  const base = gardenLayout(beds, columns)
  let fit: PathFit | null = null
  for (let s = STONE_MAX; s >= STONE_MIN - 1e-9; s -= 0.01) {
    const stone = Math.round(s * 100) / 100
    const lanes = pathLanes(base, 0)
    const room = roomOf(lanes, stone)
    if (sum(room) >= PATH_PLACES) {
      fit = { stone, extra: 0, lanes, room }
      break
    }
  }
  for (let extra = 0.6; !fit; extra = Math.round((extra + 0.1) * 10) / 10) {
    const lanes = pathLanes(withExtra(base, extra), extra)
    const room = roomOf(lanes, STONE_MIN)
    if (sum(room) >= PATH_PLACES || extra > 40) fit = { stone: STONE_MIN, extra, lanes, room }
  }
  fits.set(key, fit)
  return fit
}

export interface PathPoint {
  x: number
  z: number
  lane: number
}

/** Where a place on the route is, in garden units. */
export function pathPoint(fit: PathFit, place: number): PathPoint {
  let i = Math.max(0, Math.min(place, sum(fit.room) - 1))
  let n = 0
  while (n < fit.lanes.length - 1 && i >= fit.room[n]) i -= fit.room[n++]
  const lane = fit.lanes[n]
  const g = laneGrid(lane, fit.stone)
  const step = Math.floor(i / Math.max(1, g.across))
  let track = i % Math.max(1, g.across)
  // there and back across the lane, row after row: a soft zig-zag of stepping stones
  if (step % 2 === 1) track = g.across - 1 - track
  const down = lane.dir === 'down'
  const w = down ? lane.x1 - lane.x0 : lane.z1 - lane.z0
  const spare = w - g.margin * 2 - (g.across - 1) * g.pitch
  let across = g.margin + spare / 2 + track * g.pitch
  // a single file wanders gently within the room it has, like stones laid by hand
  if (g.across === 1 && spare > 0) across += Math.sin(step * 0.9) * (spare / 2) * 0.8
  const along0 = g.margin + step * g.pitch
  if (down) return { x: lane.x0 + across, z: lane.z0 + along0, lane: n }
  const x = lane.dir === 'right' ? lane.x0 + along0 : lane.x1 - along0
  return { x, z: lane.z0 + across, lane: n }
}

/**
 * Where a mark stands: in the place on the route its stone keeps free for it (`mark.place`), so it
 * stands beside the stone and never on another one; without one, beside its own stone.
 */
export function markAt(fit: PathFit, stonePlace: number, mark: { kind: string; place?: number }): { x: number; z: number } {
  if (mark.place !== undefined) {
    const p = pathPoint(fit, mark.place)
    return { x: p.x, z: p.z }
  }
  return markPoint(fit, stonePlace, mark.kind === 'lantern' ? 'lantern' : 'bench')
}

/** How big marks are drawn: a mark fits in the place it stands in (1 = a lantern's and a bench's own size). */
export const markScale = (fit: PathFit) => Math.min(1, (fit.stone * GOLD_SCALE) / (MARK_SIZE + 0.02))
/** A bench's length, the biggest mark, in garden units at full size. */
export const MARK_SIZE = 0.3

/** Beside its stone: a lantern on the side away from the plants, a bench on the other. */
export function markPoint(fit: PathFit, place: number, side: 'lantern' | 'bench'): { x: number; z: number } {
  const p = pathPoint(fit, place)
  const lane = fit.lanes[p.lane]
  const sign = side === 'lantern' ? lane.away : -lane.away
  const reach = Math.min(MARK_REACH, fit.stone * 0.6 + MARK_R + 0.04)
  const clamp = (v: number, a: number, b: number) => Math.max(a + MARK_R + EDGE, Math.min(b - MARK_R - EDGE, v))
  if (lane.dir === 'down') return { x: clamp(p.x + sign * reach, lane.x0, lane.x1), z: p.z }
  return { x: p.x, z: clamp(p.z + sign * reach, lane.z0, lane.z1) }
}

/** A stone's width as drawn: gold ones are a little bigger. */
export const stoneSize = (fit: PathFit, gold: boolean) => fit.stone * (gold ? GOLD_SCALE : 1)

/** The keep-out boxes the path must stay out of, besides the beds: for tests and for the record. */
export function keepOut(layout: GardenLayout): Array<{ x0: number; z0: number; x1: number; z1: number; what: string }> {
  return [
    { x0: 0, z0: 0, x1: layout.width, z1: HEDGE_BAND, what: 'hedge band' },
    { x0: 0, z0: layout.stripZ, x1: layout.width, z1: layout.depth, what: 'item strip' },
    { x0: 0, z0: layout.stripZ - 1.44, x1: 1.18, z1: layout.stripZ, what: 'potting shed' },
    { x0: layout.width - 1.18, z0: layout.stripZ - 1.44, x1: layout.width, z1: layout.stripZ, what: 'beehive' },
    { x0: layout.width - 0.76, z0: 0, x1: layout.width - 0.24, z1: 1.07, what: 'birdhouse' },
    { x0: 0, z0: 1.3, x1: 0.37, z1: layout.stripZ, what: 'left fence' },
    { x0: layout.width - 0.37, z0: 1.3, x1: layout.width, z1: layout.stripZ, what: 'right fence' },
    { x0: 0, z0: layout.stripZ - 0.5, x1: layout.width, z1: layout.stripZ - 0.2, what: 'brook' },
  ]
}
