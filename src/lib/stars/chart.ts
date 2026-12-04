import type { Constellation } from './constellations'
import type { Point } from './projection'
import { FIGURES, figurePoints, ownStars } from './figures'

/**
 * The storybook star chart (Night page, Hanna, 4 December 2026): the constellations laid out
 * nicely over the WHOLE sky, not at their true places (those bunch them up in the middle). The
 * sky is cut into a grid of cells, skipping any cell the moon is in; each constellation gets its
 * own cell and is drawn as big as fits in it, its figure drawing included, so nothing ever
 * overlaps. Each one sits a little off-centre in its cell (fixed by its name), for a hand-drawn
 * feel.
 */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface ChartPlace {
  /** its stars where they are drawn, in star order */
  at: Point[]
  /** the SVG transform from the constellation's own 0–100 box (where its figure is drawn) */
  transform: string
  /** what it takes up, figure included */
  box: Rect
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** What a constellation takes up in its own box: its stars and its figure drawing. */
export function ownExtent(c: Constellation): Rect {
  const pts: Array<readonly [number, number]> = ownStars(c).map((p) => [p.x, p.y] as const)
  const fig = FIGURES[c.id]
  if (fig) pts.push(...figurePoints(fig))
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(1, Math.max(...xs) - x), h: Math.max(1, Math.max(...ys) - y) }
}

/** A number from 0 to 1 from a name, the same every time. */
function luck(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

/** The grid: as many columns as give the biggest cells while every constellation gets one. */
function grid(n: number, area: Rect, avoid?: Rect): Rect[] {
  let best: Rect[] = []
  let bestSize = -1
  for (let cols = 1; cols <= Math.max(1, n + 2); cols++) {
    for (let rows = 1; rows <= n + 2; rows++) {
      const cw = area.w / cols
      const ch = area.h / rows
      const cells: Rect[] = []
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ x: area.x + c * cw, y: area.y + r * ch, w: cw, h: ch })
      const free = avoid ? cells.filter((cell) => !overlaps(cell, avoid)) : cells
      if (free.length < n) continue
      // a cell's usable size: its smaller side, a little favouring cells that aren't too long and thin
      const size = Math.min(cw, ch) * (1 - 0.15 * Math.abs(Math.log(cw / ch)))
      if (size > bestSize) {
        bestSize = size
        best = free
      }
      break
    }
  }
  return best
}

/**
 * The places for `n` constellations in the grid's free cells: each row gets its share (by how
 * many free cells it has), and a row's constellations share its whole free width, so the sky is
 * used from left to right in every row and none is left half empty.
 */
function spread(cells: Rect[], n: number): Rect[] {
  const rows = new Map<number, Rect[]>()
  for (const c of cells) rows.set(c.y, [...(rows.get(c.y) ?? []), c])
  const list = [...rows.values()]
  const total = cells.length
  const share = list.map((r) => (r.length * n) / total)
  const k = share.map(Math.floor)
  // the rest to the rows with the biggest remainders (never more than a row has cells)
  const order = share.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  for (let left = n - k.reduce((a, b) => a + b, 0), j = 0; left > 0; j++) {
    const i = order[j % order.length][1]
    if (k[i] < list[i].length) {
      k[i]++
      left--
    }
  }
  const out: Rect[] = []
  list.forEach((row, i) => {
    if (!k[i]) return
    const x0 = Math.min(...row.map((c) => c.x))
    const x1 = Math.max(...row.map((c) => c.x + c.w))
    const w = (x1 - x0) / k[i]
    for (let j = 0; j < k[i]; j++) out.push({ x: x0 + j * w, y: row[0].y, w, h: row[0].h })
  })
  return out
}

/**
 * Lays `list` out over `area`, clear of `avoid` (the moon). `fill` is how much of its cell a
 * constellation may take (the rest is the gap between them).
 */
export function chartLayout(list: readonly Constellation[], area: Rect, avoid?: Rect, fill = 0.84): ChartPlace[] {
  if (!list.length) return []
  const cells = spread(grid(list.length, area, avoid), list.length)
  return list.map((c, i) => {
    const cell = cells[i]
    const own = ownExtent(c)
    const s = Math.min((cell.w * fill) / own.w, (cell.h * fill) / own.h)
    const w = own.w * s
    const h = own.h * s
    // a little off-centre in its cell, within the gap
    const x = cell.x + (cell.w - w) * (0.25 + 0.5 * luck(`x|${c.id}`))
    const y = cell.y + (cell.h - h) * (0.25 + 0.5 * luck(`y|${c.id}`))
    const tx = x - own.x * s
    const ty = y - own.y * s
    const at = ownStars(c).map((p) => ({ x: tx + p.x * s, y: ty + p.y * s }))
    const f = (n: number) => Math.round(n * 1000) / 1000
    return { at, transform: `matrix(${f(s)} 0 0 ${f(s)} ${f(tx)} ${f(ty)})`, box: { x, y, w, h } }
  })
}
