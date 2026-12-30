import { PICTURE, foldBoxes } from './basketFold'
import type { Drape } from './drape'

/**
 * Where everything in the nook's card stands (T-0293, §4 of docs/task-notes/T-0293.md): the bed is drawn in
 * 720 units, the card has a wide and a narrow layout of the same pieces.
 */

export interface Layout {
  /** The picture's own size; `past` is without the basket. */
  w: number
  h: number
  past: number
  /** The bed's size against its 720 units. */
  bed: number
  /** The basket's width and the middle of its base. */
  basket: { w: number; x: number; y: number }
  rug: { x: number; y: number; w: number; h: number }
}
export const WIDE: Layout = { w: 720, h: 560, past: 384, bed: 1, basket: { w: 300, x: 330, y: 545 }, rug: { x: 330, y: 500, w: 500, h: 110 } }
export const NARROW: Layout = { w: 360, h: 420, past: 196, bed: 0.5, basket: { w: 230, x: 180, y: 395 }, rug: { x: 180, y: 375, w: 330, h: 90 } }
export const layoutOf = (width: number) => (width < 600 ? NARROW : WIDE)

/** One square on the bed, in the bed's units. */
const S = 36
const RIGHT = 642
/** The roll of older rows at the foot. */
const ROLL = 16

/** `rows` rows hanging over the front; `k` turns the bed's units into others. */
export function drapeOn(rows: number, k: number, rolled = false): { drape: Drape; roll?: Drape } {
  const over = (left: number, right: number): Drape => {
    // at the back edge everything is 4% nearer to the middle
    const back = (x: number) => 360 + (x - 360) * 0.96
    const p = (x: number, y: number) => [x * k, y * k] as const
    return { back: [p(back(left), 131), p(back(right), 131)], fold: [p(left, 226), p(right, 226)], hem: [p(left, 334), p(right, 334)], radius: 10 * k, wave: 4 * k }
  }
  const right = rolled ? RIGHT - ROLL * 0.6 : RIGHT
  return { drape: over(right - rows * S, right), ...(rolled && { roll: over(RIGHT + 1 - ROLL, RIGHT + 1) }) }
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The basket's picture (`PICTURE`, with the hook) in the layout's units. */
export function basketBox({ basket }: Layout): Box {
  const k = basket.w / 750
  return { x: basket.x - (PICTURE.w * k) / 2, y: basket.y - PICTURE.h * 0.945 * k, w: PICTURE.w * k, h: PICTURE.h * k }
}
/** The basket itself, without the hook. */
export function basketBody(l: Layout): Box {
  const b = basketBox(l)
  const k = b.w / PICTURE.w
  return { x: b.x + 5 * k, y: b.y + 139 * k, w: 750 * k, h: 469 * k }
}

/** The places to tap of the squares on the edge, each at least `least` units, none over another. */
export function edgeBoxes(l: Layout, many: number, least: number): Box[] {
  const b = basketBox(l)
  const k = b.w / PICTURE.w
  const out: Box[] = []
  for (const [i, f] of foldBoxes().slice(0, many).entries()) {
    let [x, w] = [b.x + f.x * k, f.w * k]
    const h = Math.max(least, f.h * k)
    const y = b.y + (f.y + f.h / 2) * k - h / 2
    if (i === 0) {
      const wide = Math.max(least, w)
      x -= (wide - w) / 2
      w = wide
    } else {
      // the ones at the sides end where the front one begins, and grow outwards
      const front = out[0]
      const left = i === 1
      const inner = left ? Math.min(x + w, front.x) : Math.max(x, front.x + front.w)
      const outer = left ? Math.min(x, inner - least) : Math.max(x + w, inner + least)
      x = Math.min(inner, outer)
      w = Math.abs(outer - inner)
    }
    out.push({ x, y, w, h })
  }
  return out
}
