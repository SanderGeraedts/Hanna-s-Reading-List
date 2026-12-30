import { SHELF, footprint } from './shelfLayout'
import type { BookDims } from './shelfLayout'
import type { BookPose } from './pose'

/**
 * The rolling library ladder (D-0134 §4, D-0160): a wooden ladder hanging on a brass rail across the
 * top of the computer's bookcase, with her Now-reading books on its tray. One rule: it stands where
 * it was last put, steps aside to an end of its rail only when it covers what she wants, and rolls
 * with the scroll again (left at the floor, right at the top) only after she has scrolled 0.6 m.
 * Not on a phone. The whole rule is here, without three.js; the scene only says what she wants.
 * Nothing saved.
 */

/** Sizes in metres. */
export const LADDER = {
  /** outer width, stile to stile */
  w: 0.36,
  /** a stile's width (along the case) and depth */
  stile: 0.026,
  stileDepth: 0.036,
  /** the rungs: one every so many metres up, this round */
  rungEvery: 0.3,
  rungR: 0.011,
  /** the brass rail: its radius, how far in front of the case's front it runs, and below the top */
  railR: 0.011,
  railOut: 0.05,
  railDown: 0.07,
  /** how far the foot stands out from the case per metre of ladder height (a gentle lean) */
  lean: 0.12,
  /** kept from the case's sides */
  edge: 0.02,
}

/** How far the ladder's middle may roll either way from the case's middle. */
export const ladderReach = (innerWidth: number) => Math.max(0, innerWidth / 2 - LADDER.w / 2 - LADDER.edge)

/** Going aside may use this much more of the rail, in front of the case's side column. */
export const ASIDE_MORE = 0.05
/** How far from the case's middle the ladder stands when it has stepped aside. */
export const asideReach = (innerWidth: number) => ladderReach(innerWidth) + ASIDE_MORE

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Where the scroll is, from 0 (the floor, where the view starts) to 1 (the case's top). */
export function scrollShare(y: number | null, min: number, max: number): number {
  if (y === null || !(max > min)) return 0
  return clamp((y - min) / (max - min), 0, 1)
}

/** Where the ladder rolls to with the scroll: from the left end at the floor to the right end at the top. */
export function ladderTarget(o: { innerWidth: number; share: number }): number {
  const reach = ladderReach(o.innerWidth)
  return -reach + 2 * reach * o.share
}

/**
 * Moving the ladder by hand (Hanna, 2 December 2026): where it was when she took hold (`grabX`),
 * plus how far her pointer has moved along the case since (`hitX - grabHitX`), kept on the rail.
 * Taken hold of where it had stepped aside to, a little past the usual end, it doesn't jump back.
 */
export function ladderDragX(grabX: number, grabHitX: number, hitX: number, innerWidth: number): number {
  const reach = Math.max(ladderReach(innerWidth), Math.min(asideReach(innerWidth), Math.abs(grabX)))
  return clamp(grabX + (hitX - grabHitX), -reach, reach)
}

/** Where the ladder was put (by her hand, or by stepping aside), and the scroll height the view had or was going to then. */
export interface LadderPut {
  x: number
  scrollY: number | null
}

/** How far (metres) she scrolls the view before a ladder that was put somewhere rolls with it again. */
export const LET_GO = 0.6

/** Whether the ladder stays where it was put: until she has scrolled a fair bit away from there. */
export function putHolds(put: LadderPut | null, scrollY: number | null): boolean {
  if (!put) return false
  return put.scrollY === null || scrollY === null || Math.abs(scrollY - put.scrollY) < LET_GO
}

// ---------------------------------------------------------------------------
// Does it cover what she wants?

/** The camera: its place across and up, and its distance to the case's front. It looks straight ahead. */
export interface Eye {
  x: number
  y: number
  d: number
}

/** What she wants to see: a rectangle on the case, its face `out` metres before the case's front (negative: behind it). */
export interface Spot {
  x0: number
  x1: number
  y0: number
  y1: number
  out: number
}

/** The ladder as it hangs now: the case's height, how high the tray hangs and how high its pile is (null: no tray). */
export interface LadderBody {
  caseHeight: number
  trayY: number
  pile: number | null
}

/** kept free round the spot, and how near the camera a part may come before it is out of view */
export const SPOT_ROOM = 0.01
const NEAR = 0.05

/** How much further from the middle of the view something `out` before the case's front is seen. */
const spread = (eye: Eye, out: number) => eye.d / (eye.d - out)

/** The part of the ladder that is as high on the screen as the spot: its half width and how far out it reaches. */
interface Part {
  half: number
  from: number
  to: number
}

function partsBefore(spot: Spot, eye: Eye, body: LadderBody): Part[] {
  const out: Part[] = []
  const ks = spread(eye, spot.out)
  const lo = eye.y + (spot.y0 - eye.y) * ks - SPOT_ROOM
  const hi = eye.y + (spot.y1 - eye.y) * ks + SPOT_ROOM
  // the ladder is a straight line leaning out towards the floor: where it is seen at a height
  const { top, foot } = ladderShape(body.caseHeight)
  const lean = foot / top
  const onLadder = (seen: number) => (eye.y * eye.d + (seen - eye.y) * (eye.d - LADDER.railOut - foot)) / (eye.d - lean * (seen - eye.y))
  const a = onLadder(lo)
  const b = onLadder(hi)
  if (b > 0 && a < top) {
    const from = ladderOutAt(b, body.caseHeight) - LADDER.stileDepth / 2
    const to = ladderOutAt(a, body.caseHeight) + LADDER.stileDepth / 2
    if (from < eye.d - NEAR) out.push({ half: LADDER.w / 2, from, to: Math.min(to, eye.d - NEAR) })
  }
  if (body.pile !== null) {
    const from = ladderOutAt(body.trayY, body.caseHeight) + LADDER.stileDepth / 2
    if (from < eye.d - NEAR) {
      const to = Math.min(from + TRAY.d, eye.d - NEAR)
      const y1 = body.trayY + TRAY.h * 0.4 + Math.max(TRAY.lip, body.pile)
      const at = (y: number, o: number) => eye.y + (y - eye.y) * spread(eye, o)
      if (Math.min(at(body.trayY, from), at(body.trayY, to)) < hi && Math.max(at(y1, from), at(y1, to)) > lo) out.push({ half: TRAY.w / 2, from, to })
    }
  }
  return out
}

/**
 * How much room the camera sees between the spot and the ladder standing at `x` (its whole width, the
 * gaps between the rungs too, and the tray with its pile where they are as high as the spot).
 * Negative: they overlap. Infinity: nothing of the ladder is at that height.
 */
export function ladderGap(x: number, spot: Spot, eye: Eye, body: LadderBody): number {
  const ks = spread(eye, spot.out)
  const lo = eye.x + (spot.x0 - eye.x) * ks
  const hi = eye.x + (spot.x1 - eye.x) * ks
  let gap = Infinity
  for (const p of partsBefore(spot, eye, body)) {
    const [k0, k1] = [spread(eye, p.from), spread(eye, p.to)]
    const l = x - p.half - eye.x
    const r = x + p.half - eye.x
    const left = eye.x + Math.min(l * k0, l * k1)
    const right = eye.x + Math.max(r * k0, r * k1)
    gap = Math.min(gap, Math.max(left - hi, lo - right))
  }
  return gap
}

/** Whether the ladder at `x` covers the spot, or comes within a centimetre of it. */
export const ladderCovers = (x: number, spot: Spot, eye: Eye, body: LadderBody) => ladderGap(x, spot, eye, body) < SPOT_ROOM

/** Where it steps aside to: the end of the rail that leaves the larger gap to the spot; if equal, the nearer one. */
export function ladderAside(x: number, spot: Spot, eye: Eye, body: LadderBody, innerWidth: number): number {
  const end = asideReach(innerWidth)
  const left = ladderGap(-end, spot, eye, body)
  const right = ladderGap(end, spot, eye, body)
  if (left === right || Math.abs(left - right) < 1e-6) return x <= 0 ? -end : end
  return left > right ? -end : end
}

/** A book's place as a spot: its face on the shelf, standing, face-out or lying. */
export function bookSpot(slot: { x: number; y: number; z: number; pose: BookPose; lean?: number }, dims: BookDims): Spot {
  const f = footprint(dims, slot.pose)
  const lean = Math.abs(slot.lean ?? 0)
  const w = (f.along * Math.cos(lean) + f.up * Math.sin(lean)) / 2
  const h = (f.up * Math.cos(lean) + f.along * Math.sin(lean)) / 2
  return { x0: slot.x - w, x1: slot.x + w, y0: slot.y - h, y1: slot.y + h, out: slot.z + f.deep / 2 - SHELF.depth / 2 }
}

/** Half the width of a drop place, and of the middle of the view when zoomed in. */
export const DROP_HALF = 0.04
export const MIDDLE_HALF = 0.1

// ---------------------------------------------------------------------------
// The rule, one frame at a time

/** How long (seconds) she rests on something before it counts, and how long stepping aside takes. */
export const REST_S = 0.3
export const ASIDE_S = 0.6
/** how often (seconds) a still pointer on nothing is looked up again */
const LOOK_S = 0.5

/** What the ladder remembers between frames. */
export interface LadderMind {
  /** where it stands now (null before the first frame), its speed, and where it is going */
  x: number | null
  v: number
  to: number
  put: LadderPut | null
  /** stepping aside: from where, with what speed, and how long it has been going */
  glide: { from: number; v: number; t: number } | null
  /** the view in the last frame, and how long its target and the view itself have stood still */
  view: { y: number | null; x: number; zoom: number } | null
  rest: number
  still: number
  /** zoomed in and moved: the middle of the view still has to be looked at */
  middle: boolean
  point: { id: string | null; t: number; done: boolean }
  drop: { x: number; y: number; t: number; done: boolean } | null
}

export const newLadderMind = (): LadderMind => ({
  x: null,
  v: 0,
  to: 0,
  put: null,
  glide: null,
  view: null,
  rest: 0,
  still: 0,
  middle: false,
  point: { id: null, t: 0, done: false },
  drop: null,
})

/** What the scene tells the ladder in a frame. */
export interface LadderSight {
  dt: number
  reduced: boolean
  innerWidth: number
  body: LadderBody
  /** where the view is scrolled and panned to, and how far it is zoomed in */
  scroll: { y: number | null; min: number; max: number; x: number }
  zoom: number
  /** the camera now, and where it will come to rest */
  eye: Eye
  arrive: Eye
  /** the camera is still on its way there */
  easing: boolean
  /** she opened, found or filtered to this just now: it counts at once */
  now: Spot | null
  /** a book is out: nothing else counts */
  open: boolean
  /** a book she is dragging: where it would drop */
  drag: { x: number; y: number } | null
  /**
   * the shelf book under her pointer (never the pile, the tray or the wood); `check`: look again
   * where the pointer is, because things may have moved under it while it stood still
   */
  under: (check: boolean) => string | null
  spotOf: (id: string) => Spot | null
  dropSpot: (x: number, y: number) => Spot
  /** she is pressing a pile book: the ladder waits, so her click lands on it */
  pressed: boolean
}

/** One frame of the rule: updates `m` and returns where the ladder stands. */
export function stepLadder(m: LadderMind, s: LadderSight): number {
  const roll = ladderTarget({ innerWidth: s.innerWidth, share: scrollShare(s.scroll.y, s.scroll.min, s.scroll.max) })
  const last = m.view
  const moved = !!last && (last.y !== s.scroll.y || last.x !== s.scroll.x || last.zoom !== s.zoom)
  const zoomed = s.zoom > 1
  const zoomedIn = zoomed && s.zoom > (last?.zoom ?? 1)
  m.view = { y: s.scroll.y, x: s.scroll.x, zoom: s.zoom }
  m.rest = moved ? 0 : m.rest + s.dt
  const wasStill = m.still > 0
  m.still = moved || s.easing ? 0 : m.still + s.dt
  if (moved) m.middle = zoomed
  if (m.x === null) m.to = roll

  if (s.now) {
    // the view may jump to it, which is no scrolling of hers: it stands where it was going
    m.put = { x: m.to, scrollY: s.scroll.y }
    m.middle = false
  } else if (zoomed) m.put = { x: m.put?.x ?? m.to, scrollY: s.scroll.y }
  else if (!putHolds(m.put, s.scroll.y)) m.put = m.glide = null
  const end = asideReach(s.innerWidth)
  m.to = m.put ? clamp(m.put.x, -end, end) : roll

  const want = wanted(m, s, moved, wasStill, zoomedIn)
  if (want) {
    const at = m.x ?? m.to
    const { spot, eye } = want
    // it covers it where it is going, or it is rolling away too slowly
    if (ladderCovers(m.to, spot, eye, s.body) || (!m.glide && ladderCovers(at, spot, eye, s.body))) {
      const aside = ladderAside(at, spot, eye, s.body, s.innerWidth)
      m.put = { x: aside, scrollY: s.scroll.y }
      if (aside !== m.to || !m.glide) m.glide = { from: at, v: glideStart(at, aside, m.v, end), t: 0 }
      m.to = aside
    }
  }

  if (m.x === null || s.reduced) {
    m.x = m.to
    m.v = 0
    m.glide = null
    return m.x
  }
  if (s.pressed) {
    if (m.glide) m.glide = { from: m.x, v: 0, t: 0 }
    m.v = 0
    return m.x
  }
  const from = m.x
  if (m.glide) {
    const g = m.glide
    g.t += s.dt
    const u = Math.min(1, g.t / ASIDE_S)
    m.x = u === 1 ? m.to : g.from + g.v * ASIDE_S * (u - 2 * u * u + u * u * u) + (m.to - g.from) * u * u * (3 - 2 * u)
    if (u === 1) m.glide = null
  } else m.x = ladderStep(from, m.to, s.dt, false)
  m.v = m.glide || m.x !== m.to ? (m.x - from) / Math.max(s.dt, 1e-3) : 0
  return m.x
}

/** The speed a step aside starts with: the ladder's own, but never so much that it goes past the place or off the rail. */
function glideStart(from: number, to: number, v: number, end: number): number {
  const most = Math.sign(v) === Math.sign(to - from) ? (3 * Math.abs(to - from)) / ASIDE_S : ((end - Math.sign(v) * from) * 27) / 4 / ASIDE_S
  return Math.sign(v) * clamp(Math.abs(v), 0, Math.max(0, most))
}

/** What she wants in this frame, the first that applies, or null. Each counts once, until she or the view moves. */
function wanted(m: LadderMind, s: LadderSight, moved: boolean, wasStill: boolean, zoomedIn: boolean): { spot: Spot; eye: Eye } | null {
  if (s.now) return { spot: s.now, eye: s.arrive }
  if (s.open) {
    m.drop = null
    m.point = { id: null, t: 0, done: false }
    return null
  }
  if (s.drag) {
    const { x, y } = s.drag
    if (!m.drop || Math.hypot(x - m.drop.x, y - m.drop.y) > DROP_HALF) m.drop = { x, y, t: 0, done: false }
    else if (m.still === 0) Object.assign(m.drop, { t: 0, done: false })
    else m.drop.t += s.dt
    if (m.drop.done || m.drop.t < REST_S) return null
    m.drop.done = true
    return { spot: s.dropSpot(x, y), eye: s.eye }
  }
  m.drop = null

  const see = (id: string | null) => {
    if (id !== m.point.id) m.point = { id, t: 0, done: false }
    else if (m.still === 0) Object.assign(m.point, { t: 0, done: false })
    else m.point.t += s.dt
  }
  // on nothing, she may still rest right beside the wood: the view drifts a little after a mouse
  // that stopped, and a still pointer tells nothing, so it is looked up again now and then
  const { id: on, t } = m.point
  const again = on === null && Math.floor((t + s.dt) / LOOK_S) > Math.floor(t / LOOK_S)
  see(s.under((m.still > 0 && !wasStill) || again))
  if (m.point.id !== null && !m.point.done && m.point.t >= REST_S) {
    const id = s.under(true)
    if (id === m.point.id) {
      m.point.done = true
      m.middle = false
      const spot = s.spotOf(id)
      return spot && { spot, eye: s.eye }
    }
    m.point = { id, t: 0, done: false }
  }
  // the middle of the zoomed-in view; a book she points at while the camera settles comes first
  if (zoomedIn || (m.middle && !moved && m.rest >= REST_S && (m.point.id === null || m.still >= REST_S))) {
    if (!zoomedIn) m.middle = false
    const { x, y } = s.arrive
    return { spot: { x0: x - MIDDLE_HALF, x1: x + MIDDLE_HALF, y0: y - MIDDLE_HALF, y1: y + MIDDLE_HALF, out: 0 }, eye: s.arrive }
  }
  return null
}

/** She has hold of it: a glide stops at once, and it stays where her pointer takes it. */
export function holdLadder(m: LadderMind, x: number, view: { y: number | null; x: number; zoom: number }): void {
  m.x = m.to = x
  m.v = 0
  m.glide = null
  m.put = { x, scrollY: view.y }
  m.view = view
  m.rest = m.still = 0
  m.middle = false
}

/** One frame of rolling: eased towards the target, or straight there with reduced motion. */
export function ladderStep(x: number, target: number, dt: number, reduced: boolean): number {
  if (reduced) return target
  const t = 1 - Math.exp(-2.5 * Math.min(dt, 0.05))
  const next = x + (target - x) * t
  return Math.abs(target - next) < 1e-4 ? target : next
}

/**
 * Whether the ladder and its pile show: with her switch under 🎨 on, and never on a phone, where they
 * stood in front of her books (D-0160).
 */
export const ladderShows = (ticked: boolean, phone: boolean) => ticked && !phone

/**
 * The tray on the ladder (Hanna, 2 December 2026): while the ladder shows, the books she is reading
 * now (the Now-reading stack's books, `stackIds`) ride on a small wooden tray hooked onto it
 * instead of lying on top of the case. A lying stack, the one she read most recently on top: the
 * latest day in its reading log, else the latest day she started it, else when it was added; a tie
 * keeps the stack's own order. Top first.
 */
export function trayOrder(
  books: ReadonlyArray<{ id: string; readingLog?: Record<string, number>; started?: string[]; addedAt?: number }>,
  stackIds: readonly string[],
): string[] {
  const byId = new Map(books.map((b) => [b.id, b]))
  const last = (id: string): string => {
    const b = byId.get(id)
    if (!b) return ''
    const days = Object.keys(b.readingLog ?? {}).filter((d) => (b.readingLog![d] ?? 0) > 0)
    const latest = [...days, ...(b.started ?? [])].sort().pop()
    if (latest) return latest
    return b.addedAt ? new Date(b.addedAt).toISOString().slice(0, 10) : ''
  }
  return stackIds
    .filter((id) => byId.has(id))
    .map((id, i) => ({ id, i, day: last(id) }))
    .sort((a, b) => (a.day === b.day ? a.i - b.i : a.day < b.day ? 1 : -1))
    .map((t) => t.id)
}

/** The tray's size (metres): a shallow wooden box hooked onto the ladder's front, wide and deep enough for the tallest book lying on it (T-0283). */
export const TRAY = { w: 0.39, d: 0.29, h: 0.03, lip: 0.025, below: 0.3 }

/**
 * How high the tray hangs: a little below the middle of the view, so it stays in sight as she
 * scrolls, but never below the second rung nor above the ladder's top.
 */
export function trayHeight(viewY: number, ladderTop: number): number {
  return Math.min(ladderTop - 0.25, Math.max(LADDER.rungEvery * 2, viewY - TRAY.below))
}

/** How far in front of the case's front the ladder's front face is at height `y` (it leans out towards the floor). */
export function ladderOutAt(y: number, caseHeight: number): number {
  const { top, foot } = ladderShape(caseHeight)
  const share = Math.min(1, Math.max(0, y / top))
  return LADDER.railOut + foot * (1 - share)
}

/** The ladder's shape for a case this tall: where the hooks hang, how far the foot stands out, and the rungs' heights. */
export function ladderShape(caseHeight: number): { top: number; foot: number; length: number; angle: number; rungs: number[] } {
  const top = caseHeight - LADDER.railDown
  const foot = top * LADDER.lean
  const length = Math.hypot(top, foot)
  const rungs: number[] = []
  for (let y = LADDER.rungEvery; y < top - 0.1; y += LADDER.rungEvery) rungs.push(Math.round(y * 1000) / 1000)
  return { top, foot, length, angle: Math.atan2(foot, top), rungs }
}

/**
 * A finger that came down just beside the wood, on a book she can see there: what its move means.
 * `ladder`: a quick sideways drag takes the ladder along. `book`: she held still first, or moves up or
 * down, so it is the book's (a tap, a rest, moving it) or the view's. `wait`: too small to tell.
 */
export function besideWood(dx: number, dy: number, heldMs: number): 'wait' | 'ladder' | 'book' {
  if (heldMs > REST_S * 1000) return 'book'
  if (Math.hypot(dx, dy) < 6) return 'wait'
  return Math.abs(dx) > Math.abs(dy) ? 'ladder' : 'book'
}
