import type { Book } from './library'
import { timesRead } from './library'

/**
 * 🧩 Cover jigsaw (Hanna, 9 December 2026, T-0183): a finished book's cover cut into 12, 24 or 48
 * real jigsaw pieces (knobs and holes) that snap in when they come close to their spot. Calm: no
 * timer. One puzzle in progress per device; finished ones hang framed on a gallery wall.
 *
 * Everything here is worked out from numbers: the cover itself is only ever shown as a picture
 * clipped by these shapes (covers come from other sites, so they are never read into a canvas).
 */

export const PIECE_COUNTS = [12, 24, 48] as const
export type PieceCount = (typeof PIECE_COUNTS)[number]
export const isPieceCount = (x: unknown): x is PieceCount => PIECE_COUNTS.includes(x as PieceCount)

/** The board's width in drawing units; its height follows the cover's shape. */
export const BOARD_W = 300
/** a cover without a known shape is a usual paperback */
export const DEFAULT_ASPECT = 2 / 3

/** width / height of the cover, kept to something a board can be. */
export function coverAspect(book: Pick<Book, 'coverAspect'>): number {
  const a = book.coverAspect
  return typeof a === 'number' && Number.isFinite(a) && a > 0 ? Math.min(2, Math.max(0.5, a)) : DEFAULT_ASPECT
}

/** Finished books with a cover picture, the most recently finished first. */
export function jigsawBooks(books: readonly Book[]): Book[] {
  const last = (b: Book) => b.finished?.at(-1) ?? ''
  return books.filter((b) => !!b.coverUrl && timesRead(b) > 0).sort((a, b) => last(b).localeCompare(last(a)) || a.title.localeCompare(b.title))
}

/**
 * Columns and rows for a piece count: of the ways to split it, the one whose pieces are closest
 * to square on this cover (a usual 2:3 cover gives 3×4, 4×6 and 6×8).
 */
export function gridFor(count: number, aspect: number): { cols: number; rows: number } {
  let best = { cols: count, rows: 1 }
  let score = Infinity
  for (let cols = 1; cols <= count; cols++) {
    if (count % cols) continue
    const rows = count / cols
    // a piece is (aspect / cols) wide for (1 / rows) high
    const s = Math.abs(Math.log((aspect * rows) / cols))
    if (s < score - 1e-9) {
      score = s
      best = { cols, rows }
    }
  }
  return best
}

/** A small seeded random (mulberry32), so a cover is always cut the same way. */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One cut between two pieces: which way its knob points and a little shift along it. */
export interface Cut {
  /** +1: the knob points down (or right), into the next piece; -1: up (or left) */
  s: 1 | -1
  /** the knob's shift from the middle, as a part of the edge (−0.06 … 0.06) */
  off: number
}

export interface Cutting {
  cols: number
  rows: number
  /** the cover's width / height */
  aspect: number
  /** board size in drawing units */
  w: number
  h: number
  cw: number
  ch: number
  /** `across[r][c]`: the cut under row r, column c (rows − 1 of them) */
  across: Cut[][]
  /** `down[r][c]`: the cut right of column c in row r (cols − 1 of them) */
  down: Cut[][]
}

export function cutCover(bookId: string, count: PieceCount, aspect: number): Cutting {
  const { cols, rows } = gridFor(count, aspect)
  const rnd = seeded(`${bookId}|${count}`)
  const cut = (): Cut => ({ s: rnd() < 0.5 ? 1 : -1, off: Math.round((rnd() - 0.5) * 12) / 100 })
  const across = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, cut))
  const down = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, cut))
  const w = BOARD_W
  const h = Math.round(BOARD_W / aspect)
  return { cols, rows, aspect, w, h, cw: w / cols, ch: h / rows, across, down }
}

export const pieceCount = (c: Cutting) => c.cols * c.rows
export const cellOf = (c: Cutting, i: number) => ({ r: Math.floor(i / c.cols), col: i % c.cols })

/**
 * Each side of a piece: 1 a knob sticking out, −1 a hole, 0 the flat edge of the cover.
 * Neighbours always fit: one's knob is the other's hole.
 */
export function sides(c: Cutting, i: number): { top: number; right: number; bottom: number; left: number } {
  const { r, col } = cellOf(c, i)
  return {
    top: r === 0 ? 0 : -c.across[r - 1][col].s,
    bottom: r === c.rows - 1 ? 0 : c.across[r][col].s,
    left: col === 0 ? 0 : -c.down[r][col - 1].s,
    right: col === c.cols - 1 ? 0 : c.down[r][col].s,
  }
}

/** How far a knob reaches beyond its piece, in drawing units. */
export const knobReach = (c: Cutting) => 0.3 * Math.min(c.cw, c.ch)

type Pt = [number, number]

/**
 * The cut from `a` to `b` as cubic curves (a list of points: start, then three per curve), with
 * its knob towards +normal when `s` is 1. Along the edge it is measured in the edge's length,
 * across it in the smaller side of a piece, so knobs keep their shape on long thin pieces.
 */
function cutPoints(a: Pt, b: Pt, cut: Cut | null, m: number): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (!cut) return [a, a, b, b]
  const ux = (b[0] - a[0]) / len
  const uy = (b[1] - a[1]) / len
  // the knob's side: for a cut drawn rightwards it points down (+y), for one drawn downwards right
  // (cuts are only ever drawn those two ways; pieces walk the other way along a reversed copy)
  const nx = uy
  const ny = ux
  const mid = len * (0.5 + cut.off)
  const at = (t: number, u: number): Pt => [a[0] + ux * (mid + t * m) + nx * u * m * cut.s, a[1] + uy * (mid + t * m) + ny * u * m * cut.s]
  // the knob, along (t) and out (u), as parts of the piece's smaller side
  const knob: Array<[number, number]> = [
    [-0.13, 0],
    [-0.1, 0],
    [-0.08, 0.06],
    [-0.11, 0.12],
    [-0.16, 0.2],
    [-0.1, 0.28],
    [0, 0.28],
    [0.1, 0.28],
    [0.16, 0.2],
    [0.11, 0.12],
    [0.08, 0.06],
    [0.1, 0],
    [0.13, 0],
  ]
  const pts = knob.map(([t, u]) => at(t, u))
  // a straight bit to the knob, the knob's four curves, a straight bit on
  return [a, a, pts[0], pts[0], ...pts.slice(1), pts[12], b, b]
}

const fmt = (n: number) => String(Math.round(n * 100) / 100)

/** Points (start + 3 per curve) into an SVG path's curve commands, without the first M. */
function curves(pts: Pt[]): string {
  let d = ''
  for (let k = 1; k + 2 < pts.length; k += 3) d += `C${fmt(pts[k][0])} ${fmt(pts[k][1])} ${fmt(pts[k + 1][0])} ${fmt(pts[k + 1][1])} ${fmt(pts[k + 2][0])} ${fmt(pts[k + 2][1])}`
  return d
}

/** The cut's points as drawn going the other way: the same line, so neighbours meet exactly. */
const reversed = (pts: Pt[]) => [...pts].reverse()

/**
 * The cut between two pieces in the board's coordinates, always drawn the same way (left to
 * right, or top to bottom), so the two pieces it parts share exactly the same line.
 */
export function cutLine(c: Cutting, kind: 'across' | 'down', r: number, col: number): Pt[] {
  const m = Math.min(c.cw, c.ch)
  if (kind === 'across') return cutPoints([col * c.cw, (r + 1) * c.ch], [(col + 1) * c.cw, (r + 1) * c.ch], c.across[r][col], m)
  return cutPoints([(col + 1) * c.cw, r * c.ch], [(col + 1) * c.cw, (r + 1) * c.ch], c.down[r][col], m)
}

/** A piece's outline (clockwise from its top-left corner) in the board's coordinates. */
export function pieceOutline(c: Cutting, i: number): Pt[][] {
  const { r, col } = cellOf(c, i)
  const m = Math.min(c.cw, c.ch)
  const x0 = col * c.cw
  const y0 = r * c.ch
  const x1 = x0 + c.cw
  const y1 = y0 + c.ch
  const top = r === 0 ? cutPoints([x0, y0], [x1, y0], null, m) : cutLine(c, 'across', r - 1, col)
  const right = col === c.cols - 1 ? cutPoints([x1, y0], [x1, y1], null, m) : cutLine(c, 'down', r, col)
  const bottom = r === c.rows - 1 ? cutPoints([x1, y1], [x0, y1], null, m) : reversed(cutLine(c, 'across', r, col))
  const left = col === 0 ? cutPoints([x0, y1], [x0, y0], null, m) : reversed(cutLine(c, 'down', r, col - 1))
  return [top, right, bottom, left]
}

/** A piece's outline as an SVG path, in the board's coordinates moved by (dx, dy). */
export function piecePath(c: Cutting, i: number, dx = 0, dy = 0): string {
  const edges = pieceOutline(c, i).map((pts) => pts.map(([x, y]) => [x + dx, y + dy] as Pt))
  return `M${fmt(edges[0][0][0])} ${fmt(edges[0][0][1])}${edges.map(curves).join('')}Z`
}

/** Where a piece's cell sits on the board (its top-left corner, board coordinates). */
export const homeOf = (c: Cutting, i: number) => {
  const { r, col } = cellOf(c, i)
  return { x: col * c.cw, y: r * c.ch }
}

/** How close (drawing units) a piece must come to its spot to snap in. */
export const snapReach = (c: Cutting) => 0.35 * Math.min(c.cw, c.ch)

/** True when a piece let go at `at` (its cell's top-left) is close enough to its spot to snap in. */
export function snaps(c: Cutting, i: number, at: { x: number; y: number }): boolean {
  const home = homeOf(c, i)
  return Math.hypot(at.x - home.x, at.y - home.y) <= snapReach(c)
}

/**
 * Where the loose pieces lie at the start, around the board: in a table area of `area` (board
 * coordinates, may be under or beside the board), shuffled, a little overlapping, never on their
 * own spot. The same cover and count always scatter the same way.
 */
export function scatter(c: Cutting, area: { x: number; y: number; w: number }, seed: string): Array<{ x: number; y: number }> {
  const n = pieceCount(c)
  const rnd = seeded(`scatter|${seed}|${n}`)
  const order = Array.from({ length: n }, (_, i) => i)
  for (let k = n - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1))
    ;[order[k], order[j]] = [order[j], order[k]]
  }
  const reach = knobReach(c)
  const slotW = c.cw * 0.9
  const slotH = c.ch * 0.9
  const perRow = Math.max(1, Math.floor((area.w - 2 * reach - c.cw) / slotW) + 1)
  const out: Array<{ x: number; y: number }> = new Array(n)
  order.forEach((piece, k) => {
    const col = k % perRow
    const row = Math.floor(k / perRow)
    const jx = (rnd() - 0.5) * c.cw * 0.12
    const jy = (rnd() - 0.5) * c.ch * 0.12
    out[piece] = { x: area.x + reach + col * slotW + jx, y: area.y + reach + row * slotH + jy }
  })
  return out
}

/** The height the scattered pieces need in a table area this wide. */
export function scatterHeight(c: Cutting, w: number): number {
  const reach = knobReach(c)
  const perRow = Math.max(1, Math.floor((w - 2 * reach - c.cw) / (c.cw * 0.9)) + 1)
  const rows = Math.ceil(pieceCount(c) / perRow)
  return 2 * reach + (rows - 1) * c.ch * 0.9 + c.ch + c.ch * 0.06
}

/* ---- the puzzle in progress (on this device) ------------------------------------------------ */

export interface Progress {
  /** the book */
  b: string
  n: PieceCount
  /** the pieces already in */
  in: number[]
  /** where loose pieces were left (board coordinates), by piece; left out = where they were scattered */
  at?: Record<string, [number, number]>
  /** the table's layout they were left in ('below' or 'side'); another layout scatters them again */
  l?: string
}

export const PROGRESS_KEY = 'hannas-reading-list:jigsaw-progress'

/** A saved puzzle made safe; null when there is nothing (sensible) to carry on with. */
export function cleanProgress(raw: unknown): Progress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (typeof r.b !== 'string' || !r.b || r.b.length > 200 || !isPieceCount(r.n)) return null
  const n = r.n
  const placed = Array.isArray(r.in) ? [...new Set(r.in.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < n))].sort((a, b) => a - b) : []
  const out: Progress = { b: r.b, n, in: placed }
  if (r.at && typeof r.at === 'object' && !Array.isArray(r.at)) {
    const at: Record<string, [number, number]> = {}
    for (const [k, v] of Object.entries(r.at as Record<string, unknown>)) {
      const i = Number(k)
      if (!Number.isInteger(i) || i < 0 || i >= n || placed.includes(i)) continue
      if (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 10000)) at[String(i)] = [v[0], v[1]]
    }
    if (Object.keys(at).length) out.at = at
  }
  if (typeof r.l === 'string' && r.l.length < 12) out.l = r.l
  return out
}

export function readProgress(): Progress | null {
  try {
    return cleanProgress(JSON.parse(globalThis.localStorage?.getItem(PROGRESS_KEY) ?? 'null'))
  } catch {
    return null
  }
}

export function writeProgress(p: Progress | null): void {
  try {
    if (p) globalThis.localStorage?.setItem(PROGRESS_KEY, JSON.stringify(p))
    else globalThis.localStorage?.removeItem(PROGRESS_KEY)
  } catch {
    /* storage blocked: the puzzle starts afresh next time */
  }
}

/* ---- the gallery wall (on this device, newest 30) ------------------------------------------- */

/** A finished puzzle hanging on the wall. */
export interface Frame {
  /** the book */
  b: string
  n: PieceCount
  /** the day it was finished (YYYY-MM-DD) */
  d: string
}

export const MAX_FRAMES = 30
export const GALLERY_KEY = 'hannas-reading-list:jigsaw-gallery'

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)

/**
 * A saved wall made safe: frames that make sense, newest first (by day; on the same day the
 * order they were saved in), no exact repeats, at most 30.
 */
export function cleanGallery(raw: unknown): Frame[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Array<Frame & { k: number }> = []
  raw.forEach((f, k) => {
    if (!f || typeof f !== 'object') return
    const r = f as Record<string, unknown>
    if (typeof r.b !== 'string' || !r.b || r.b.length > 200 || !isPieceCount(r.n) || !isDay(r.d)) return
    const key = `${r.b}|${r.n}|${r.d}`
    if (seen.has(key)) return
    seen.add(key)
    out.push({ b: r.b, n: r.n, d: r.d, k })
  })
  return out
    .sort((a, b) => b.d.localeCompare(a.d) || a.k - b.k)
    .slice(0, MAX_FRAMES)
    .map(({ b, n, d }) => ({ b, n, d }))
}

/** The wall with a newly finished puzzle hung first. */
export const hangFrame = (gallery: readonly Frame[], f: Frame): Frame[] => cleanGallery([f, ...gallery])

export function readGallery(): Frame[] {
  try {
    return cleanGallery(JSON.parse(globalThis.localStorage?.getItem(GALLERY_KEY) ?? 'null'))
  } catch {
    return []
  }
}

export function writeGallery(g: readonly Frame[]): void {
  try {
    globalThis.localStorage?.setItem(GALLERY_KEY, JSON.stringify(cleanGallery(g)))
  } catch {
    /* storage blocked: the wall holds for this visit */
  }
}
