/** The opened blanket's rows and its zoom (T-0293, §5 of docs/task-notes/T-0293.md), in CSS px. */

/** The smallest square she can still tap. */
export const TAP = 44
/** Border and air beside the blanket, both sides together. */
export const AIR = 22
/** Under the blanket: room for the zoom buttons. */
export const UNDER = 56
export const STEPS = 5

export interface Grid {
  cols: number
  rows: number
  /** A square's side at the start, and zoomed in as far as it goes. */
  start: number
  full: number
}

export function gridOf(n: number, w: number): Grid {
  const few = n < 10
  const cols = few ? 3 : Math.max(1, Math.min(9, Math.floor((w - AIR) / TAP)))
  const most = few ? (w < 600 ? 110 : 150) : Infinity
  const start = Math.max(TAP, Math.min(most, Math.floor((w - AIR) / cols)))
  return { cols, rows: Math.ceil(n / cols), start, full: Math.max(start, Math.round(w * 0.88)) }
}

/** A patch of the days is never narrower than this: the date stands on it. */
const PATCH = 60
/** The rows of one month's days (§8): no zoom, and a month with fewer days than a row is just those. */
export function dayGrid(n: number, w: number): Grid {
  const across = Math.max(1, Math.min(7, Math.floor((w - AIR) / PATCH)))
  const start = Math.min(92, Math.floor((w - AIR) / across))
  const cols = Math.min(across, n)
  return { cols, rows: Math.ceil(n / cols), start, full: start }
}

/** The side at a step, 0 to 4: each step is the same factor. */
export const sideAt = (g: Grid, step: number) => (step >= STEPS - 1 ? g.full : g.start * (g.full / g.start) ** (step / (STEPS - 1)))
export const stepOf = (g: Grid, side: number) => (g.full > g.start ? (Math.log(side / g.start) / Math.log(g.full / g.start)) * (STEPS - 1) : 0)
/** The step a press on + (1) or − (-1) goes to, also from between two steps. */
export function nextStep(g: Grid, side: number, way: 1 | -1): number {
  const now = stepOf(g, side)
  const to = way > 0 ? Math.floor(now + 0.05) + 1 : Math.ceil(now - 0.05) - 1
  return Math.min(STEPS - 1, Math.max(0, to))
}

/** The zoom buttons in the window's lower right corner, with the air round them (`.blanket-zoom` in styles.css). */
const BUTTONS = { w: 12 + 44 + 8 + 44 + 6, h: 8 + 44 + 2 }
/**
 * How far the window scrolls so that a square at `x`, `y` in it is whole in view, 6 px from its edges and
 * clear of the zoom buttons. A square larger than the window shows its top left.
 */
export function scrollFor({ x, y, side }: { x: number; y: number; side: number }, w: number, h: number): { x: number; y: number } {
  const fit = (a: number, room: number) => (a < 6 ? a - 6 : a + side > room - 6 ? Math.min(a - 6, a + side - room + 6) : 0)
  const dx = fit(x, w)
  const under = x - dx + side > w - BUTTONS.w
  return { x: dx, y: fit(y, under ? h - BUTTONS.h + 6 : h) }
}

/** Where a key takes her from square `i`; null for a key that goes nowhere. `page` = rows in one window. */
export function moveTo(key: string, i: number, n: number, cols: number, page: number): number | null {
  const last = n - 1
  const jump = (d: number) => (i + d < 0 || i + d > last ? null : i + d)
  switch (key) {
    case 'ArrowLeft':
      return Math.max(0, i - 1)
    case 'ArrowRight':
      return Math.min(last, i + 1)
    case 'ArrowUp':
      return jump(-cols) ?? i
    case 'ArrowDown':
      // the row below may be too short to have a square right under it
      return jump(cols) ?? (Math.floor(last / cols) > Math.floor(i / cols) ? last : i)
    case 'Home':
      return 0
    case 'End':
      return last
    case 'PageUp':
      return Math.max(i % cols, i - page * cols)
    case 'PageDown': {
      const rows = Math.min(page, Math.floor((last - i) / cols))
      return rows ? i + rows * cols : Math.floor(last / cols) > Math.floor(i / cols) ? last : i
    }
  }
  return null
}
