import type { Book } from './library'
import { hash, seeded } from './seeded'

/**
 * Packing (Hanna, grilled 5 December 2026): our own calm packing puzzle on the 🎲 Games page.
 * A month's finished books go into one box: each book is a piece as long as a book and as thick
 * as its pages, in its own spine colour, lying flat or on its side (rotate it); a few reading
 * things (a mug, a bookmark, a candle) fill the gaps. The box is made snug for that month: the
 * packing is built first and the box drawn around it, so it always fits, and it's full exactly
 * when every piece is in. A month is ready from the 1st of the next month; every month from her
 * first finish can be packed. Packed boxes get a label ("November 2026") and stack in the attic.
 *
 * Saved with her shelf in the extras entry (D-0107) as `pack`: the packed months ('2026-11'),
 * merged as a union. Halfway boxes are kept on this device only.
 *
 * More Packing (Hanna, 9 December 2026, T-0182): a suitcase after a holiday, Cosy or Tricky per
 * box, a gold star for a perfect pack and a tape per box. Those choices and the packed suitcases
 * ride in the same `pack` list as one extra entry starting with `~` (see `readPack`), a few bytes
 * a box; an older app that doesn't know it drops only that entry, never a packed month.
 *
 * Only a type import from the library, so extras.ts can import the cleaner without a cycle.
 */

/** A book's length in cells: its long side. */
export const BOOK_LEN = 4
/** A layer of the box is a book's length high. */
export const LAYER = BOOK_LEN

export type PieceKind = 'book' | 'mug' | 'bookmark' | 'candle' | 'teacup' | 'globe' | 'hat' | 'sunglasses' | 'passport'

export interface Piece {
  id: string
  kind: PieceKind
  /** what she hears: the book's title, "a mug" */
  label: string
  colour: string
  accent?: string
  bookId?: string
  /** size as it lies in the solution */
  w: number
  h: number
  /** Tricky (T-0182): fragile, so nothing heavy (a book) may lie right on top of it */
  fragile?: true
  /** Tricky (T-0182): "this way up", so it can't be turned */
  upright?: true
}

/** Where a piece lies in the box: its top-left cell, and turned (w and h swapped) or not. */
export interface Spot {
  x: number
  y: number
  r: boolean
}

export interface BoxPuzzle {
  /** the month ('2026-11'), or a suitcase's key ('s2027-08-12') */
  month: string
  w: number
  h: number
  pieces: Piece[]
  /** how each piece starts in the tray: turned or not */
  startTurned: Record<string, boolean>
  /** one way it all fits (for the hint and the tests) */
  solution: Record<string, Spot>
  /** Tricky (T-0182): the cells nothing can go in (y * w + x): the crate's odd shape, its dividers and the lamp */
  blocked?: number[]
  /** Tricky: the lamp's corner (2 by 2, its top left cell) */
  lamp?: { x: number; y: number }
  tricky?: true
  /** a holiday suitcase (T-0182) rather than a month's box */
  suitcase?: true
}

export interface BoxOptions {
  /** Tricky (Hanna, 9 Dec 2026): an odd box shape, fragile things, fewer fillers */
  tricky?: boolean
  /** a holiday suitcase: holiday things as the fillers */
  holiday?: boolean
}

/** A book's thickness in cells, from its pages: 1 up to 350 pages, 2 up to 700, else 3. */
export function thickness(pages: number | undefined): number {
  if (!pages || !(pages > 0) || pages <= 350) return 1
  return pages <= 700 ? 2 : 3
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
export const isMonth = (x: unknown): x is string => typeof x === 'string' && MONTH_RE.test(x)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** '2026-11' → 'November 2026' (the box's label). */
export const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`

/** The books she finished in a month (each once, a reread too), oldest finish first. */
export function booksOfMonth<B extends Pick<Book, 'id' | 'finished'>>(books: readonly B[], month: string): B[] {
  const firstIn = (b: B) => (b.finished ?? []).filter((d) => DAY_RE.test(d) && d.startsWith(`${month}-`)).sort()[0]
  return books
    .filter((b) => firstIn(b) !== undefined)
    .sort((a, b) => (firstIn(a) < firstIn(b) ? -1 : firstIn(a) > firstIn(b) ? 1 : a.id < b.id ? -1 : 1))
}

/** The months ready to pack: every month with a finished book, before this month (ready from the 1st of the next). */
export function readyMonths(books: readonly Pick<Book, 'finished'>[], today: string): string[] {
  const now = today.slice(0, 7)
  const set = new Set<string>()
  for (const b of books) for (const d of b.finished ?? []) if (DAY_RE.test(d) && d.slice(0, 7) < now) set.add(d.slice(0, 7))
  return [...set].sort()
}

/** Ready months not packed yet. */
export const monthsToPack = (books: readonly Pick<Book, 'finished'>[], today: string, pack: readonly string[] | undefined) =>
  readyMonths(books, today).filter((m) => !pack?.includes(m))

/* ---- making the box ------------------------------------------------------------------------- */

interface Column {
  w: number
  /** pieces with their place inside the column (y from the top of the layer) */
  parts: { piece: Piece; x: number; y: number }[]
}

export type FillerKind = Exclude<PieceKind, 'book'>
export const FILLER: Record<FillerKind, { label: string; colour: string }> = {
  mug: { label: 'a mug of tea', colour: '#f4b6cf' },
  bookmark: { label: 'a bookmark', colour: '#c8b1ee' },
  candle: { label: 'a candle', colour: '#fbe3a1' },
  // Tricky's fragile things (T-0182)
  teacup: { label: 'a teacup', colour: '#bfe3d6' },
  globe: { label: 'a snow globe', colour: '#cfe7f2' },
  // a holiday suitcase's fillers (T-0182): the sizes of the mug, the bookmark and the candle
  hat: { label: 'a sun hat', colour: '#f6d77e' },
  sunglasses: { label: 'sunglasses', colour: '#9fc4e8' },
  passport: { label: 'a passport', colour: '#5a6fb0' },
}
const HOLIDAY_FILLER: Partial<Record<FillerKind, FillerKind>> = { mug: 'hat', bookmark: 'sunglasses', candle: 'passport' }

/**
 * The box for a month: the books in flat stacks (as high as a book is long) and standing on their
 * side; the stacks' tops and each layer's end filled with mugs, bookmarks and candles; the layers
 * as wide as makes the box about square. The same month and books always give the same box.
 *
 * Tricky (T-0182) starts from the same packing: a lamp takes the top right corner with a teacup
 * under it, every other layer ends in two mugs; then fillers become part of the crate (its odd
 * shape and dividers) until about half as many are left as in the Cosy box, and mugs and candles
 * with no book right on top of them become fragile teacups and snow globes (this way up). So a
 * Tricky box always has a way to fit: the solution it was made from.
 */
export function makeBox(books: readonly Pick<Book, 'id' | 'title' | 'pages' | 'color' | 'accent'>[], month: string, opts: BoxOptions = {}): BoxPuzzle {
  const rand = seeded(hash(`pack:${month}:${books.map((b) => b.id).join(',')}`))
  let fillers = 0
  const filler = (base: FillerKind, w: number, h: number): Piece => {
    const kind = (opts.holiday && HOLIDAY_FILLER[base]) || base
    return { id: `${kind}-${fillers++}`, kind, label: FILLER[kind].label, colour: FILLER[kind].colour, w, h }
  }

  const columns: Column[] = []
  const stacks: { col: Column; used: number }[] = []
  for (const b of books) {
    const t = thickness(b.pages)
    const piece = (w: number, h: number): Piece => ({ id: `b-${b.id}`, kind: 'book', label: b.title, colour: b.color, ...(b.accent && { accent: b.accent }), bookId: b.id, w, h })
    // about half lie flat, the rest stand on their side
    if (rand() < 0.5) {
      const stack = stacks.find((s) => LAYER - s.used >= t)
      if (stack) {
        stack.col.parts.push({ piece: piece(BOOK_LEN, t), x: 0, y: LAYER - stack.used - t })
        stack.used += t
      } else {
        const col: Column = { w: BOOK_LEN, parts: [{ piece: piece(BOOK_LEN, t), x: 0, y: LAYER - t }] }
        columns.push(col)
        stacks.push({ col, used: t })
      }
    } else {
      columns.push({ w: t, parts: [{ piece: piece(t, BOOK_LEN), x: 0, y: 0 }] })
    }
  }
  // the room above each flat stack: a bookmark for one cell, two mugs for two, both for three
  for (const s of stacks) {
    let room = LAYER - s.used
    if (room === 1 || room === 3) {
      s.col.parts.push({ piece: filler('bookmark', BOOK_LEN, 1), x: 0, y: room - 1 })
      room -= 1
    }
    if (room === 2) {
      s.col.parts.push({ piece: filler('mug', 2, 2), x: 0, y: 0 }, { piece: filler('mug', 2, 2), x: 2, y: 0 })
    }
  }

  // layers about as wide as the box is high
  const total = columns.reduce((n, c) => n + c.w, 0)
  const layers = Math.max(1, Math.round(Math.sqrt(total / LAYER)))
  const cap = Math.max(BOOK_LEN, Math.ceil(total / layers))
  const rows: Column[][] = []
  const widths: number[] = []
  for (const col of [...columns].sort((a, b) => b.w - a.w)) {
    const i = widths.findIndex((w) => w + col.w <= cap)
    if (i >= 0) {
      rows[i].push(col)
      widths[i] += col.w
    } else {
      rows.push([col])
      widths.push(col.w)
    }
  }
  let W = Math.max(...widths, 2)
  // each layer's end: mugs two wide, then a standing bookmark or two candles
  rows.forEach((row, i) => {
    let gap = W - widths[i]
    while (gap >= 2) {
      row.push({ w: 2, parts: [{ piece: filler('mug', 2, 2), x: 0, y: 0 }, { piece: filler('mug', 2, 2), x: 0, y: 2 }] })
      gap -= 2
    }
    if (gap === 1) {
      row.push(
        rand() < 0.5
          ? { w: 1, parts: [{ piece: filler('bookmark', 1, BOOK_LEN), x: 0, y: 0 }] }
          : { w: 1, parts: [{ piece: filler('candle', 1, 2), x: 0, y: 0 }, { piece: filler('candle', 1, 2), x: 0, y: 2 }] },
      )
    }
  })

  const cosyFillers = fillers
  const LAMP = 'lamp'
  if (opts.tricky) {
    rows.forEach((row, i) =>
      row.push(
        i === 0
          ? { w: 2, parts: [{ piece: { id: LAMP, kind: 'mug', label: '', colour: '', w: 2, h: 2 }, x: 0, y: 0 }, { piece: filler('teacup', 2, 2), x: 0, y: 2 }] }
          : { w: 2, parts: [{ piece: filler('mug', 2, 2), x: 0, y: 0 }, { piece: filler('mug', 2, 2), x: 0, y: 2 }] },
      ),
    )
    W += 2
  }

  let pieces: Piece[] = []
  const solution: Record<string, Spot> = {}
  rows.forEach((row, ri) => {
    let x = 0
    for (const col of row) {
      for (const p of col.parts) {
        pieces.push(p.piece)
        solution[p.piece.id] = { x: x + p.x, y: ri * LAYER + p.y, r: false }
      }
      x += col.w
    }
  })
  const H = rows.length * LAYER
  const extra: Partial<BoxPuzzle> = {}
  if (opts.tricky) {
    const blocked = new Set<number>()
    const cover = (p: Piece) => {
      const s = solution[p.id]
      for (let y = s.y; y < s.y + p.h; y++) for (let x = s.x; x < s.x + p.w; x++) blocked.add(y * W + x)
    }
    const lamp = pieces.find((p) => p.id === LAMP)!
    cover(lamp)
    extra.lamp = { x: solution[LAMP].x, y: solution[LAMP].y }
    // fewer fillers: about half as many as the Cosy box had, the teacup under the lamp counted
    const removable = pieces.filter((p) => p.kind !== 'book' && p.id !== LAMP && p.kind !== 'teacup')
    const keep = Math.max(0, Math.ceil(cosyFillers / 2) - 1)
    for (let i = removable.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[removable[i], removable[j]] = [removable[j], removable[i]]
    }
    const gone = new Set([LAMP, ...removable.slice(keep).map((p) => p.id)])
    for (const p of pieces) if (gone.has(p.id)) cover(p)
    pieces = pieces.filter((p) => !gone.has(p.id))
    for (const id of gone) delete solution[id]
    // more fragile things, only where no book lies right on top of them in this packing
    const owner = new Map<number, Piece>()
    for (const p of pieces) {
      const s = solution[p.id]
      for (let y = s.y; y < s.y + p.h; y++) for (let x = s.x; x < s.x + p.w; x++) owner.set(y * W + x, p)
    }
    const bookOnTop = (p: Piece) => {
      const s = solution[p.id]
      if (s.y === 0) return false
      for (let x = s.x; x < s.x + p.w; x++) if (owner.get((s.y - 1) * W + x)?.kind === 'book') return true
      return false
    }
    pieces = pieces.map((p) => {
      const to: FillerKind | null = p.kind === 'teacup' ? 'teacup' : p.kind === 'mug' || p.kind === 'hat' ? 'teacup' : p.kind === 'candle' || p.kind === 'passport' ? 'globe' : null
      if (!to) return p
      if (p.kind !== 'teacup' && (bookOnTop(p) || rand() < 0.4)) return p
      return { ...p, kind: to, label: FILLER[to].label, colour: FILLER[to].colour, fragile: true as const, ...(to === 'globe' && { upright: true as const }) }
    })
    extra.blocked = [...blocked].sort((a, b) => a - b)
    extra.tricky = true
  }
  if (opts.holiday) extra.suitcase = true

  // the tray: shuffled, some turned
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pieces[i], pieces[j]] = [pieces[j], pieces[i]]
  }
  const startTurned: Record<string, boolean> = {}
  for (const p of pieces) startTurned[p.id] = !p.upright && p.w !== p.h && rand() < 0.5
  return { month, w: W, h: H, pieces, startTurned, solution, ...extra }
}

/** How many fillers (mugs, bookmarks, candles, holiday things, fragile things) a box has. */
export const fillerCount = (box: Pick<BoxPuzzle, 'pieces'>) => box.pieces.filter((p) => p.kind !== 'book').length

/* ---- playing -------------------------------------------------------------------------------- */

export const sizeOf = (p: Pick<Piece, 'w' | 'h'>, turned: boolean) => (turned ? { w: p.h, h: p.w } : { w: p.w, h: p.h })

/** Why a piece can't lie here: outside the box, on something (or a Tricky box's crate), a book on something fragile, or a "this way up" piece turned. */
export type Misfit = 'outside' | 'taken' | 'heavy' | 'upright'

type Board = Pick<BoxPuzzle, 'w' | 'h' | 'pieces' | 'blocked'>

/** Why this piece can't lie here, or null when it can. */
export function misfit(box: Board, placed: Record<string, Spot>, id: string, spot: Spot): Misfit | null {
  const piece = box.pieces.find((p) => p.id === id)
  if (!piece) return 'outside'
  if (piece.upright && spot.r) return 'upright'
  const { w, h } = sizeOf(piece, spot.r)
  if (spot.x < 0 || spot.y < 0 || spot.x + w > box.w || spot.y + h > box.h) return 'outside'
  if (box.blocked?.length) {
    const b = new Set(box.blocked)
    for (let y = spot.y; y < spot.y + h; y++) for (let x = spot.x; x < spot.x + w; x++) if (b.has(y * box.w + x)) return 'taken'
  }
  for (const other of box.pieces) {
    const at = placed[other.id]
    if (other.id === id || !at) continue
    const o = sizeOf(other, at.r)
    if (spot.x < at.x + o.w && at.x < spot.x + w && spot.y < at.y + o.h && at.y < spot.y + h) return 'taken'
  }
  // nothing heavy on something fragile (T-0182): no book right on top of it, and it never right under a book
  const owner = (cx: number, cy: number) =>
    box.pieces.find((o) => {
      const s = placed[o.id]
      if (o.id === id || !s) return false
      const z = sizeOf(o, s.r)
      return cx >= s.x && cx < s.x + z.w && cy >= s.y && cy < s.y + z.h
    })
  if (piece.fragile && spot.y > 0) for (let x = spot.x; x < spot.x + w; x++) if (owner(x, spot.y - 1)?.kind === 'book') return 'heavy'
  if (piece.kind === 'book' && spot.y + h < box.h) for (let x = spot.x; x < spot.x + w; x++) if (owner(x, spot.y + h)?.fragile) return 'heavy'
  return null
}

/** Can this piece lie here (inside the box, over nothing else, Tricky's rules kept)? */
export const fits = (box: Board, placed: Record<string, Spot>, id: string, spot: Spot): boolean => misfit(box, placed, id, spot) === null

/**
 * A piece dropped about a cell off (T-0176 item 6): the nearest spot to where it was let go (in
 * cells, `fx`/`fy` its top-left corner) where it fits, at most a cell and a half away, or null.
 */
export function snapSpot(box: Board, placed: Record<string, Spot>, id: string, fx: number, fy: number, r: boolean): Spot | null {
  const tries: { x: number; y: number; d: number }[] = []
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const x = Math.round(fx) + dx
      const y = Math.round(fy) + dy
      tries.push({ x, y, d: Math.hypot(x - fx, y - fy) })
    }
  tries.sort((a, b) => a.d - b.d)
  for (const t of tries) if (t.d <= 1.5 && fits(box, placed, id, { x: t.x, y: t.y, r })) return { x: t.x, y: t.y, r }
  return null
}

/** Every piece is in: the box is packed (the pieces fill it exactly). */
export const allIn = (box: Pick<BoxPuzzle, 'pieces'>, placed: Record<string, Spot>) => box.pieces.every((p) => !!placed[p.id])

/** Every book is in: the lid may close, with the star only when nothing is left out (T-0182). */
export const booksIn = (box: Pick<BoxPuzzle, 'pieces'>, placed: Record<string, Spot>) => box.pieces.every((p) => p.kind !== 'book' || !!placed[p.id])

/** The hint: the first piece not yet in, with a spot where it can go now (its spot in the solution when free). */
export function hintFor(box: BoxPuzzle, placed: Record<string, Spot>): { id: string; spot: Spot } | null {
  for (const p of box.pieces) {
    if (placed[p.id]) continue
    const s = box.solution[p.id]
    if (fits(box, placed, p.id, s)) return { id: p.id, spot: s }
  }
  // her own way leaves no solution spot free: any piece that fits anywhere
  for (const p of box.pieces) {
    if (placed[p.id]) continue
    for (const r of p.upright ? [false] : [false, true]) for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) if (fits(box, placed, p.id, { x, y, r })) return { id: p.id, spot: { x, y, r } }
  }
  return null
}

/* ---- saved with her shelf (the extras entry, D-0107) --------------------------------------- */

export const MAX_PACKED = 240
/** Packed holiday suitcases kept (the newest). */
export const MAX_SUITCASES = 24

/** The tapes for a packed box (Hanna, 9 Dec 2026); an old box without one is plain brown. */
export const TAPES = [
  { id: 'brown', name: 'Brown paper tape' },
  { id: 'dots', name: 'Pink washi with dots' },
  { id: 'stripes', name: 'Mint washi with stripes' },
  { id: 'checks', name: 'Lilac washi with checks' },
  { id: 'twine', name: 'A twine bow' },
] as const
export type Tape = (typeof TAPES)[number]['id']

/** What a packed box (or suitcase) carries: its tape, a rope knot for Tricky, a gold star for a perfect pack. */
export interface BoxMark {
  tape?: Tape
  tricky?: true
  star?: true
}

/** A packed holiday suitcase: the holiday's first and last day, with its marks. */
export interface Suitcase extends BoxMark {
  f: string
  l: string
}

export interface PackState {
  months: string[]
  marks: Record<string, BoxMark>
  cases: Suitcase[]
}

const dayNo = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / 86_400_000)
const dayOf = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)
const isDay = (d: unknown): d is string => typeof d === 'string' && DAY_RE.test(d) && Number.isFinite(dayNo(d)) && dayOf(dayNo(d)) === d

/** A mark as one letter, a to x: the tape (none, then TAPES), Tricky and the star. */
const markChar = (m: BoxMark | undefined) => String.fromCharCode(97 + (m?.tape ? TAPES.findIndex((t) => t.id === m.tape) + 1 : 0) * 4 + (m?.tricky ? 2 : 0) + (m?.star ? 1 : 0))
function markOfChar(c: string): BoxMark {
  const n = c.charCodeAt(0) - 97
  const tape = TAPES[Math.floor(n / 4) - 1]?.id
  return { ...(tape && { tape }), ...(n & 2 && { tricky: true as const }), ...(n & 1 && { star: true as const }) }
}
const isPlain = (m: BoxMark | undefined) => !m || (!m.tape && !m.tricky && !m.star)

/** Both copies of a box's marks: a knot or a star on either stays; the later copy's tape wins. */
export function mergeMark(a: BoxMark | undefined, b: BoxMark | undefined): BoxMark {
  const tape = b?.tape ?? a?.tape
  return { ...(tape && { tape }), ...((a?.tricky || b?.tricky) && { tricky: true as const }), ...((a?.star || b?.star) && { star: true as const }) }
}

/**
 * The `pack` list read: the packed months, and from its one `~` entry the marks per month
 * (`yymm` and a letter) and the packed suitcases (`s`, the first day as `yymmdd`, the days after
 * it in two base-36 digits, and a letter). Anything else is dropped.
 */
export function readPack(raw: unknown): PackState {
  const list = Array.isArray(raw) ? raw : []
  const months = [...new Set(list.filter(isMonth))].sort().slice(-MAX_PACKED)
  const marks: Record<string, BoxMark> = {}
  const cases = new Map<string, Suitcase>()
  for (const entry of list) {
    if (typeof entry !== 'string' || entry[0] !== '~' || entry.length > 4000) continue
    for (const m of entry.slice(1).matchAll(/s(\d{6})([0-9a-z]{2})([a-x])|(\d{4})([a-x])/g)) {
      if (m[1]) {
        const f = `20${m[1].slice(0, 2)}-${m[1].slice(2, 4)}-${m[1].slice(4, 6)}`
        const n = parseInt(m[2], 36)
        if (!isDay(f) || n > 366) continue
        cases.set(f, { f, l: dayOf(dayNo(f) + n), ...mergeMark(cases.get(f), markOfChar(m[3])) })
      } else {
        const month = `20${m[4].slice(0, 2)}-${m[4].slice(2, 4)}`
        if (months.includes(month)) marks[month] = mergeMark(marks[month], markOfChar(m[5]))
      }
    }
  }
  return { months, marks, cases: [...cases.values()].sort((a, b) => (a.f < b.f ? -1 : 1)).slice(-MAX_SUITCASES) }
}

/** The `pack` list written back, or undefined when nothing is packed. */
export function writePack(s: PackState): string[] | undefined {
  const months = [...new Set(s.months.filter(isMonth))].sort().slice(-MAX_PACKED)
  let tokens = ''
  for (const m of months) if (m.startsWith('20') && !isPlain(s.marks[m])) tokens += `${m.slice(2, 4)}${m.slice(5, 7)}${markChar(s.marks[m])}`
  const cases = s.cases.filter((c) => isDay(c.f) && c.f.startsWith('20') && isDay(c.l) && c.l >= c.f && dayNo(c.l) - dayNo(c.f) <= 366)
  for (const c of [...new Map(cases.map((c) => [c.f, c])).values()].sort((a, b) => (a.f < b.f ? -1 : 1)).slice(-MAX_SUITCASES))
    tokens += `s${c.f.slice(2, 4)}${c.f.slice(5, 7)}${c.f.slice(8, 10)}${(dayNo(c.l) - dayNo(c.f)).toString(36).padStart(2, '0')}${markChar(c)}`
  const out = tokens ? [...months, `~${tokens}`] : months
  return out.length ? out : undefined
}

/** A saved `pack` made safe (months, sorted, each once; the marks and suitcases in one `~` entry), or undefined when empty. */
export const cleanPack = (raw: unknown): string[] | undefined => (Array.isArray(raw) ? writePack(readPack(raw)) : undefined)

/** Just the packed months. */
export const packedMonths = (pack: readonly string[] | undefined): string[] => readPack(pack).months

/**
 * Phone and computer agree: a month or suitcase packed on either is packed; a knot or star on
 * either stays; for the tape the later copy (`b`, the newer save) wins.
 */
export function mergePack(a: readonly string[] | undefined, b: readonly string[] | undefined): string[] | undefined {
  const x = readPack(a)
  const y = readPack(b)
  const months = [...new Set([...x.months, ...y.months])]
  const marks: Record<string, BoxMark> = {}
  for (const m of months) marks[m] = mergeMark(x.marks[m], y.marks[m])
  const cases = new Map<string, Suitcase>()
  for (const c of [...x.cases, ...y.cases]) cases.set(c.f, { f: c.f, l: c.l, ...mergeMark(cases.get(c.f), c) })
  return writePack({ months, marks, cases: [...cases.values()] })
}

/** What to save back after loading: the merge, when it holds something the server's copy lacks. */
export function packToSaveBack(server: readonly string[] | undefined, here: readonly string[] | undefined): string[] | undefined {
  const merged = mergePack(server, here)
  return JSON.stringify(merged ?? []) === JSON.stringify(cleanPack(server) ?? []) ? undefined : merged
}

/** A month packed, with its marks (Tricky, the star). */
export function packMonth(pack: readonly string[] | undefined, month: string, mark?: BoxMark): string[] | undefined {
  if (!isMonth(month)) return cleanPack(pack)
  return mergePack(pack, writePack({ months: [month], marks: mark ? { [month]: mark } : {}, cases: [] }))
}

/** A holiday suitcase packed (T-0182). */
export const packSuitcase = (pack: readonly string[] | undefined, c: Suitcase) => mergePack(pack, writePack({ months: [], marks: {}, cases: [c] }))

/** The key a suitcase goes by (its progress, its box): 's' and its first day. */
export const suitcaseKey = (f: string) => `s${f}`

/** A packed box's marks: by month, or a suitcase's key. */
export function markOf(pack: readonly string[] | undefined, key: string): BoxMark {
  const s = readPack(pack)
  if (key.startsWith('s')) return s.cases.find((c) => suitcaseKey(c.f) === key) ?? {}
  return s.marks[key] ?? {}
}

/** A packed box re-taped (a month's box; a suitcase has its strap and stickers instead). */
export function setTape(pack: readonly string[] | undefined, month: string, tape: Tape): string[] | undefined {
  const s = readPack(pack)
  if (!s.months.includes(month) || !TAPES.some((t) => t.id === tape)) return cleanPack(pack)
  return writePack({ ...s, marks: { ...s.marks, [month]: { ...s.marks[month], tape } } })
}

/** "12–19 Aug 2027", "28 Jul – 4 Aug 2027", "28 Dec 2026 – 3 Jan 2027" */
export function holidayRange(f: string, l: string): string {
  const d = (x: string, o: Intl.DateTimeFormatOptions) => new Date(`${x}T12:00:00Z`).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
  if (f === l) return d(f, { day: 'numeric', month: 'short', year: 'numeric' })
  if (f.slice(0, 7) === l.slice(0, 7)) return `${Number(f.slice(8, 10))}–${d(l, { day: 'numeric', month: 'short', year: 'numeric' })}`
  if (f.slice(0, 4) === l.slice(0, 4)) return `${d(f, { day: 'numeric', month: 'short' })} – ${d(l, { day: 'numeric', month: 'short', year: 'numeric' })}`
  return `${d(f, { day: 'numeric', month: 'short', year: 'numeric' })} – ${d(l, { day: 'numeric', month: 'short', year: 'numeric' })}`
}

/** A suitcase's luggage tag: "Holiday, 12–19 Aug 2027". */
export const suitcaseLabel = (c: Pick<Suitcase, 'f' | 'l'>) => `Holiday, ${holidayRange(c.f, c.l)}`

/* ---- halfway boxes, on this device only ------------------------------------------------------ */

export const PACK_PROGRESS_KEY = 'hannas-reading-list:pack-progress'

/** A halfway box's key: the month or suitcase, with `+k` for a Tricky one (T-0182). */
export const progressKey = (key: string, tricky?: boolean) => (tricky ? `${key}+k` : key)
const PROGRESS_KEY_RE = /^(\d{4}-(0[1-9]|1[0-2])|s\d{4}-\d{2}-\d{2})(\+k)?$/

export function readPackProgress(): Record<string, Record<string, Spot>> {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(PACK_PROGRESS_KEY) ?? 'null') as unknown
    if (!raw || typeof raw !== 'object') return {}
    const out: Record<string, Record<string, Spot>> = {}
    for (const [m, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!PROGRESS_KEY_RE.test(m) || !v || typeof v !== 'object') continue
      const spots: Record<string, Spot> = {}
      for (const [id, s] of Object.entries(v as Record<string, unknown>)) {
        const t = s as Partial<Spot> | null
        if (t && Number.isInteger(t.x) && Number.isInteger(t.y) && typeof t.r === 'boolean') spots[id] = { x: t.x!, y: t.y!, r: t.r }
      }
      out[m] = spots
    }
    return out
  } catch {
    return {}
  }
}

export function writePackProgress(month: string, placed: Record<string, Spot> | null): void {
  try {
    const all = readPackProgress()
    if (placed && Object.keys(placed).length) all[month] = placed
    else delete all[month]
    globalThis.localStorage?.setItem(PACK_PROGRESS_KEY, JSON.stringify(all))
  } catch {
    /* storage blocked: the box starts afresh next time */
  }
}

/* ---- the attic grows (Hanna, 5 December 2026) ------------------------------------------------ */

/**
 * The attic grows with her boxes: one new thing every second packed box, twelve in all (about two
 * years of months). Worked out from the packed months alone (suitcases don't count); only "Got it"
 * on the dashboard line for a full attic is saved (the extras' `attic` flag).
 */
export const ATTIC_THINGS = [
  { id: 'window', name: 'a round window' },
  { id: 'lights', name: 'string lights' },
  { id: 'rug', name: 'a rag rug' },
  { id: 'nest', name: "a bird's nest" },
  { id: 'mouse', name: 'a mouse hole' },
  { id: 'lamp', name: 'a hanging lamp' },
  { id: 'chair', name: 'a rocking chair' },
  { id: 'trunk', name: 'an old trunk' },
  { id: 'bunting', name: 'bunting' },
  { id: 'cat', name: 'a sleeping cat' },
  { id: 'flowers', name: 'dried flowers' },
  { id: 'telescope', name: 'a telescope' },
] as const

export type AtticThing = (typeof ATTIC_THINGS)[number]['id']

/** Boxes per new attic thing. */
export const BOXES_PER_THING = 2

/** How many attic things her packed boxes have brought. */
export const atticCount = (pack: readonly string[] | undefined) => Math.min(ATTIC_THINGS.length, Math.floor(packedMonths(pack).length / BOXES_PER_THING))

/** The attic things she has, in the order they came. */
export const atticThings = (pack: readonly string[] | undefined): AtticThing[] => ATTIC_THINGS.slice(0, atticCount(pack)).map((t) => t.id)

/** "2 more boxes for something new", or null when the attic is full. */
export function atticNext(pack: readonly string[] | undefined): string | null {
  if (atticCount(pack) >= ATTIC_THINGS.length) return null
  const left = BOXES_PER_THING - (packedMonths(pack).length % BOXES_PER_THING)
  return `${left} more ${left === 1 ? 'box' : 'boxes'} for something new in the attic`
}

/** The dashboard line for a full attic, until she taps Got it (`seen`: the extras' `attic` flag). */
export const atticFullLine = (pack: readonly string[] | undefined, seen: boolean) =>
  !seen && atticCount(pack) >= ATTIC_THINGS.length ? '🎉 Your attic in Packing is full, time to ask for a new batch' : null
