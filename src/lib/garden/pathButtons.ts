import type { PathStone } from './path'

/**
 * The gold stones' buttons (T-0135 Design §4, §6, Done when 10): only gold stones are buttons,
 * each at least 36 × 36 px. Gold stones so close that their buttons would overlap share one
 * button, which shows all their books; a button that would reach over a plant's button is
 * nudged off it into the grass. Worked out in pixels of the stage as it is drawn, since a
 * button's least size is in pixels and the garden's is not.
 */

/** A gold stone's button, at least this many pixels across. */
export const GOLD_BUTTON_PX = 36
/** How far a button may be nudged off its stone, in pixels, to keep clear of a plant's button. */
export const NUDGE_MAX_PX = 40

export interface PixelPoint {
  x: number
  y: number
}

export interface StoneButton {
  /** the gold stones it stands for, oldest first */
  stones: PathStone[]
  /** its middle, in pixels of the stage */
  x: number
  y: number
}

export interface ButtonSpace {
  /** the stage, in pixels */
  width: number
  height: number
  /** the plant buttons' middles, and their width in pixels */
  plants: readonly PixelPoint[]
  plantPx: number
  buttonPx?: number
}

/**
 * The buttons for a year's gold stones: `at` gives each stone's middle in stage pixels.
 *
 * Measured on the buttons' boxes, as the browser draws them (T-0135 review, fix 2): no button's
 * box overlaps a plant's or another button's, not even by a pixel. In date order, each button
 * goes on its stone if that is free, else in the nearest free spot within a short reach; a stone
 * whose button would overlap the one before shares it, and so does a stone with no free spot near
 * it (it joins the button before or after it, whichever is nearer) — so a shared button only ever
 * holds neighbouring days, and the arrow keys never jump back in time.
 */
export function stoneButtons(gold: readonly PathStone[], at: (s: PathStone) => PixelPoint, space: ButtonSpace): StoneButton[] {
  const size = space.buttonPx ?? GOLD_BUTTON_PX
  const half = size / 2
  // boxes are squares: apart when they are apart along x or along y, with a pixel to spare
  const plantGap = (space.plantPx + size) / 2 + 1
  const buttonGap = size + 1
  const apart = (a: PixelPoint, b: PixelPoint, gap: number) => Math.abs(a.x - b.x) >= gap || Math.abs(a.y - b.y) >= gap
  const onStage = (p: PixelPoint) => p.x >= half && p.x <= space.width - half && p.y >= half && p.y <= space.height - half

  type Group = { stones: PathStone[]; points: PixelPoint[]; x: number; y: number; placed: boolean }
  const sorted = [...gold].sort((a, b) => a.place - b.place)
  const placed: Group[] = []
  const free = (p: PixelPoint) => onStage(p) && space.plants.every((q) => apart(p, q, plantGap)) && placed.every((g) => apart(p, g, buttonGap))

  /** The nearest free spot to `home`, in rings of a few pixels, out to `reach`. */
  const spot = (home: PixelPoint, reach: number): PixelPoint | null => {
    const c = { x: Math.max(half, Math.min(space.width - half, home.x)), y: Math.max(half, Math.min(space.height - half, home.y)) }
    if (free(c)) return c
    for (let r = 3; r <= reach; r += 3) {
      const steps = Math.max(8, Math.round((2 * Math.PI * r) / 6))
      let best: PixelPoint | null = null
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * 2 * Math.PI
        const p = { x: home.x + Math.cos(a) * r, y: home.y + Math.sin(a) * r }
        if (free(p) && (!best || Math.hypot(p.x - home.x, p.y - home.y) < Math.hypot(best.x - home.x, best.y - home.y))) best = p
      }
      if (best) return best
    }
    return null
  }

  const waiting: Array<{ stone: PathStone; point: PixelPoint; after: Group | null }> = []
  let lastPlaced: Group | undefined
  for (const stone of sorted) {
    const point = at(stone)
    const last = placed.at(-1)
    // its button would overlap the one just before (with no stone waiting in between): they share it
    if (last && last === lastPlaced && !apart(point, last, buttonGap)) {
      last.stones.push(stone)
      last.points.push(point)
      continue
    }
    const p = spot(point, NUDGE_MAX_PX)
    if (p) {
      placed.push({ stones: [stone], points: [point], x: p.x, y: p.y, placed: true })
      lastPlaced = placed.at(-1)
    } else {
      waiting.push({ stone, point, after: last ?? null })
      lastPlaced = undefined
    }
  }
  // nothing found room near its stone (a very tight garden): give the first one the nearest free spot anywhere
  if (!placed.length && waiting.length) {
    const first = waiting.shift()!
    const p = spot(first.point, Math.max(space.width, space.height)) ?? first.point
    placed.push({ stones: [first.stone], points: [first.point], x: p.x, y: p.y, placed: true })
    for (const w of waiting) if (!w.after) w.after = placed[0]
  }
  // a stone with no free spot near it joins the button before it or after it, whichever is nearer;
  // once one stone of a run has gone to the button after, the rest of the run follows it
  const turned = new Set<Group | null>()
  for (const w of waiting) {
    const i = w.after ? placed.indexOf(w.after) : -1
    const before = i >= 0 ? placed[i] : null
    const after = placed[i + 1] ?? null
    const d = (g: Group | null) => (g ? Math.hypot(g.x - w.point.x, g.y - w.point.y) : Infinity)
    const to = turned.has(w.after) || d(after) < d(before) ? after ?? before : before ?? after
    if (to === after && after) turned.add(w.after)
    if (!to) continue
    to.stones.push(w.stone)
    to.points.push(w.point)
  }
  for (const g of placed) g.stones.sort((a, b) => a.place - b.place)
  return placed.map((g) => ({ stones: g.stones, x: g.x, y: g.y }))
}

