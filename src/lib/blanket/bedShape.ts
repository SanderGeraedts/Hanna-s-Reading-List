import { PICTURE, foldBoxes } from './basketFold'
import type { Drape } from './drape'

/**
 * Where the blanket and the wool basket lie in the nook's room (T-0278, §5 of docs/task-notes/T-0278.md).
 * The room is one picture in two layouts; all of this is in px of that picture.
 */

type Line = readonly [right: readonly [number, number], left: readonly [number, number]]
export interface Layout {
  id: 'wide' | 'tall'
  w: number
  h: number
  /** Right and left end of twelve full rows, in % of the room: at the back, over the mattress' edge, at the hem. */
  back: Line
  fold: Line
  hem: Line
  /** The basket's width and the middle of its base. */
  basket: { w: number; x: number; y: number }
}
export const WIDE: Layout = {
  id: 'wide', w: 2100, h: 1312,
  back: [[57.3, 66.5], [33.0, 65.0]], fold: [[55.9, 72.0], [28.5, 70.1]], hem: [[55.8, 82.8], [28.5, 80.3]],
  basket: { w: 361, x: 754, y: 1273 },
}
export const TALL: Layout = {
  id: 'tall', w: 1098, h: 1635,
  back: [[73.9, 62.8], [26.5, 62.6]], fold: [[75.6, 67.0], [23.2, 66.7]], hem: [[75.5, 75.2], [23.2, 74.9]],
  basket: { w: 439, x: 502, y: 1471 },
}
/** `wide` when there are 700 px for the room, not by the kind of device. */
export const layoutOf = (width: number) => (width < 700 ? TALL : WIDE)

const FULL = 12
/** The roll of older rows at the foot, in rows. */
const ROLL = 0.44
/** 7 cm in the room; both cameras see a metre as about 390 px. */
const RADIUS = 27
const WAVE = 5

/** `rows` rows hanging over the front; `k` turns the room's px into others. */
export function drapeOn(l: Layout, rows: number, k: number, rolled = false): { drape: Drape; roll?: Drape } {
  // `row` counts from the foot end
  const at = ([right, left]: Line, row: number) => [0, 1].map((i) => ((right[i] + ((left[i] - right[i]) * row) / FULL) / 100) * (i ? l.h : l.w) * k) as [number, number]
  const over = (from: number, to: number): Drape => ({
    back: [at(l.back, to), at(l.back, from)],
    fold: [at(l.fold, to), at(l.fold, from)],
    hem: [at(l.hem, to), at(l.hem, from)],
    radius: RADIUS * k,
    wave: WAVE * k,
  })
  return { drape: over(rolled ? ROLL * 0.6 : 0, rows), ...(rolled && { roll: over(0, ROLL) }) }
}

/** The lamp's light on the yarn in the evening (§6): from the left end to the right, and on the part that hangs. */
export const EVENING: Record<Layout['id'], { along: readonly (readonly [number, number, number])[]; hanging: number }> = {
  wide: { along: [[0.83, 0.75, 0.71], [0.8, 0.74, 0.71], [0.92, 0.83, 0.76]], hanging: 0.78 },
  tall: { along: [[0.76, 0.71, 0.69], [0.91, 0.82, 0.75], [0.99, 0.9, 0.8]], hanging: 0.72 },
}
export const EVENING_BASKET = [0.72, 0.65, 0.54] as const

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The basket's picture (`PICTURE`, with the hook). */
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
