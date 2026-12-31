import { WALLED_SIZES } from './gameArt'

/**
 * Where a placed thing stands in the walled garden's picture (T-0280, D-0172).
 *
 * What is saved never changes: a spot from 0 to 100 across and from 0 (at the back) to 100 (in front), as it has been since
 * 5 December 2026. Only the drawing turns it into a place on the picture's lawn, in front of the wall and its bushes, and a
 * drop back into a spot. So a phone, a computer and an older version of the app all read the same garden.
 */

/** The camera of the garden and its things: degrees above the ground, and how high the middle of the picture lies. */
export const UP = 32
export const LOW = 1.35
/** Parts of the drawing per unit of the toys. */
export const UNIT = 40

const rad = (UP * Math.PI) / 180
interface View {
  /** the picture, in units: wide, high, how deep the ground is, dots per unit */
  w: number
  h: number
  d: number
  px: number
  /** a thing's size here, and the least its button measures (44 px) in parts of the drawing */
  scale: number
  least: number
  /** where feet can stand: this far to either side, from the back to the front */
  side: number
  back: number
  front: number
}
export const GARDEN_VIEWS = {
  wide: { w: 10, h: 6.5, d: 8.6, px: 144, scale: 1, least: 50, side: 3.7, back: -3.3, front: 3.1 },
  tall: { w: 7.2, h: 7.6, d: 11.4, px: 150, scale: 0.8, least: 36, side: 2.45, back: -4.6, front: 4.2 },
} satisfies Record<string, View>
export type GardenView = keyof typeof GARDEN_VIEWS

/** How far down the picture a spot on the ground is, `z` units in front of the middle. */
export const downAt = (view: GardenView, z: number) => (GARDEN_VIEWS[view].h / 2 + LOW * Math.cos(rad) + z * Math.sin(rad)) * UNIT

/** A saved spot as the place of the thing's feet in the drawing. */
export function lawnPoint(view: GardenView, x: number, y: number) {
  const { w, side, back, front } = GARDEN_VIEWS[view]
  return { px: (w / 2 + ((x - 50) / 50) * side) * UNIT, py: downAt(view, back + (y / 100) * (front - back)) }
}
/** The other way round; what lies on the wall or over the edge is taken to the lawn's edge. */
export function fromLawn(view: GardenView, px: number, py: number) {
  const { w, side } = GARDEN_VIEWS[view]
  const [top, bottom] = [lawnPoint(view, 0, 0).py, lawnPoint(view, 0, 100).py]
  const inside = (v: number) => Math.min(100, Math.max(0, v))
  return { x: inside(50 + ((px / UNIT - w / 2) / side) * 50), y: inside(((py - top) / (bottom - top)) * 100) }
}

/** Which of the placed things is drawn first: the ones at the back, so the nearest stands in front. What is saved keeps its order. */
export const backToFront = <P extends { y: number } | null>(placed: readonly P[]): { p: NonNullable<P>; i: number }[] =>
  placed.flatMap((p, i) => (p ? [{ p: p as NonNullable<P>, i }] : [])).sort((a, b) => a.p.y - b.p.y || a.i - b.i)

/** With this many things in one area each is drawn a little smaller, so they keep some room. */
export const CROWD = 25
export const crowdSize = (things: number) => (things >= CROWD ? 0.85 : 1)

/** What can be touched of a thing, round its feet at 0,0: about the thing itself, not the clear corners of its picture. */
export function grabBox(view: GardenView, code: string, much = 1) {
  const { least } = GARDEN_VIEWS[view]
  const scale = GARDEN_VIEWS[view].scale * much
  const [w, h, feet] = WALLED_SIZES[code]
  const [gw, gh] = [w, h].map((v) => Math.max(least, v * UNIT * scale * 0.84))
  return { x: -gw / 2, y: (0.5 - feet) * h * UNIT * scale - gh / 2, w: gw, h: gh }
}

interface Spot {
  x: number
  y: number
}
/**
 * Whether a thing would stand on the grass round the pond, clear of the water and its sand, on the phone and on the computer
 * alike. The shape is the one in the picture (`pond` in scripts/games-art/garden.js).
 */
export function onGrass(code: string, s: Spot, much = 1): boolean {
  return (Object.keys(GARDEN_VIEWS) as GardenView[]).every((view) => {
    const { w, d, side, back, front, scale } = GARDEN_VIEWS[view]
    const [x, z] = [((s.x - 50) / 50) * side, back + (s.y / 100) * (front - back)]
    const wide = WALLED_SIZES[code][0] * scale * much * 0.38
    const deep = Math.min(wide, 0.45)
    return Array.from({ length: 12 }, (_, i) => (i / 12) * 2 * Math.PI).every((t) => {
      const [u, v] = [(x + Math.cos(t) * wide) / (w * 0.3), (z + Math.sin(t) * deep - 0.05) / (d * 0.235)]
      const a = Math.atan2(v, u)
      return Math.hypot(u, v) / (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)) > 1.15
    })
  })
}
/** With less of it, or of a neighbour, in sight a spot on the grass counts as taken. */
const ROOM = 0.75

/** A thing is looked at in this many points across and down. */
const DOTS = [0.1, 0.3, 0.5, 0.7, 0.9]
const STEPS = Array.from({ length: 21 }, (_, i) => i * 5)

/**
 * A spot where a new thing can be seen and pressed, and hides nothing that stands there, on the phone and on the computer
 * alike: `near` itself when that is free, or the nearest such spot. In a very full garden the one that leaves the most of
 * the new thing and of its neighbours in sight. Nothing that stands there moves. `much`: how large things are drawn there.
 * `on`: the ground the app keeps to, as long as there is room on it.
 */
export function freeSpot(placed: readonly ({ code: string } & Spot | null)[], code: string, near: Spot, much = 1, on?: (s: Spot) => boolean): Spot {
  const boxOf = (view: GardenView, c: string, s: Spot) => {
    const [at, b] = [lawnPoint(view, s.x, s.y), grabBox(view, c, much)]
    return { l: at.px + b.x, t: at.py + b.y, r: at.px + b.x + b.w, b: at.py + b.y + b.h }
  }
  type Box = ReturnType<typeof boxOf>
  const dots = (b: Box) => DOTS.flatMap((u) => DOTS.map((v) => [b.l + u * (b.r - b.l), b.t + v * (b.b - b.t)] as const))
  const covers = (b: Box, [x, y]: readonly [number, number]) => x > b.l && x < b.r && y > b.t && y < b.b
  const standing = backToFront(placed)
  const views = (Object.keys(GARDEN_VIEWS) as GardenView[]).map((view) => {
    const boxes = standing.map(({ p }) => ({ y: p.y, box: boxOf(view, p.code, p) }))
    // of each thing the points that nothing nearer covers now
    return { view, things: boxes.map((t, i) => ({ ...t, seen: dots(t.box).filter((d) => !boxes.slice(i + 1).some((n) => covers(n.box, d))) })) }
  })
  /**
   * How good a spot is, from 0 to 1: what stays in sight of the new thing, and of the neighbour it covers most. When
   * something has to give, the new thing counts double: she has to see where it went.
   */
  const sight = (s: Spot) => {
    let [fresh, old] = [1, 1]
    for (const { view, things } of views) {
      const box = boxOf(view, code, s)
      // the new one is the last in the list: of two equally near it is drawn in front
      const nearer = things.filter((t) => t.y > s.y)
      fresh = Math.min(fresh, dots(box).filter((d) => !nearer.some((t) => covers(t.box, d))).length / DOTS.length ** 2)
      for (const t of things) {
        if (t.y > s.y) continue
        const left = t.seen.filter((d) => !covers(box, d)).length
        if (left < t.seen.length) old = Math.min(old, left / DOTS.length ** 2)
      }
    }
    return (Math.min(fresh, old * 2) + Math.min(fresh, old)) / 2
  }
  const far = (s: Spot) => Math.hypot(s.x - near.x, s.y - near.y)
  let best = { x: Math.round(near.x), y: Math.round(near.y) }
  let most = sight(best)
  if (on) {
    const [ground] = STEPS.flatMap((y) => STEPS.map((x) => ({ x, y })))
      .filter(on)
      .map((s) => ({ s, sees: sight(s) }))
      .sort((p, q) => q.sees - p.sees || far(p.s) - far(q.s))
    if (ground && ground.sees >= ROOM) return ground.s
  }
  if (most === 1) return best
  for (const y of STEPS)
    for (const x of STEPS) {
      const now = sight({ x, y })
      if (now > most || (now === most && far({ x, y }) < far(best))) [best, most] = [{ x, y }, now]
    }
  return best
}
