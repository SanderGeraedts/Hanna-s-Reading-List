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
 * Only a type import from the library, so extras.ts can import the cleaner without a cycle.
 */

/** A book's length in cells: its long side. */
export const BOOK_LEN = 4
/** A layer of the box is a book's length high. */
export const LAYER = BOOK_LEN

export type PieceKind = 'book' | 'mug' | 'bookmark' | 'candle'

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
}

/** Where a piece lies in the box: its top-left cell, and turned (w and h swapped) or not. */
export interface Spot {
  x: number
  y: number
  r: boolean
}

export interface BoxPuzzle {
  month: string
  w: number
  h: number
  pieces: Piece[]
  /** how each piece starts in the tray: turned or not */
  startTurned: Record<string, boolean>
  /** one way it all fits (for the hint and the tests) */
  solution: Record<string, Spot>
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

const FILLER: Record<Exclude<PieceKind, 'book'>, { label: string; colour: string }> = {
  mug: { label: 'a mug of tea', colour: '#f4b6cf' },
  bookmark: { label: 'a bookmark', colour: '#c8b1ee' },
  candle: { label: 'a candle', colour: '#fbe3a1' },
}

/**
 * The box for a month: the books in flat stacks (as high as a book is long) and standing on their
 * side; the stacks' tops and each layer's end filled with mugs, bookmarks and candles; the layers
 * as wide as makes the box about square. The same month and books always give the same box.
 */
export function makeBox(books: readonly Pick<Book, 'id' | 'title' | 'pages' | 'color' | 'accent'>[], month: string): BoxPuzzle {
  const rand = seeded(hash(`pack:${month}:${books.map((b) => b.id).join(',')}`))
  let fillers = 0
  const filler = (kind: Exclude<PieceKind, 'book'>, w: number, h: number): Piece => ({ id: `${kind}-${fillers++}`, kind, label: FILLER[kind].label, colour: FILLER[kind].colour, w, h })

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
  const W = Math.max(...widths, 2)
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

  const pieces: Piece[] = []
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
  // the tray: shuffled, some turned
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pieces[i], pieces[j]] = [pieces[j], pieces[i]]
  }
  const startTurned: Record<string, boolean> = {}
  for (const p of pieces) startTurned[p.id] = p.w !== p.h && rand() < 0.5
  return { month, w: W, h: rows.length * LAYER, pieces, startTurned, solution }
}

/* ---- playing -------------------------------------------------------------------------------- */

export const sizeOf = (p: Pick<Piece, 'w' | 'h'>, turned: boolean) => (turned ? { w: p.h, h: p.w } : { w: p.w, h: p.h })

/** Can this piece lie here (inside the box, over nothing else)? */
export function fits(box: Pick<BoxPuzzle, 'w' | 'h' | 'pieces'>, placed: Record<string, Spot>, id: string, spot: Spot): boolean {
  const piece = box.pieces.find((p) => p.id === id)
  if (!piece) return false
  const { w, h } = sizeOf(piece, spot.r)
  if (spot.x < 0 || spot.y < 0 || spot.x + w > box.w || spot.y + h > box.h) return false
  for (const other of box.pieces) {
    const at = placed[other.id]
    if (other.id === id || !at) continue
    const o = sizeOf(other, at.r)
    if (spot.x < at.x + o.w && at.x < spot.x + w && spot.y < at.y + o.h && at.y < spot.y + h) return false
  }
  return true
}

/** Every piece is in: the box is packed (the pieces fill it exactly). */
export const allIn = (box: Pick<BoxPuzzle, 'pieces'>, placed: Record<string, Spot>) => box.pieces.every((p) => !!placed[p.id])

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
    for (const r of [false, true]) for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) if (fits(box, placed, p.id, { x, y, r })) return { id: p.id, spot: { x, y, r } }
  }
  return null
}

/* ---- saved with her shelf (the extras entry, D-0107) --------------------------------------- */

export const MAX_PACKED = 240

/** A saved `pack` made safe (months, sorted, each once), or undefined when empty. */
export function cleanPack(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const list = [...new Set(raw.filter(isMonth))].sort().slice(-MAX_PACKED)
  return list.length ? list : undefined
}

/** Phone and computer agree: a month packed on either is packed. */
export const mergePack = (a: readonly string[] | undefined, b: readonly string[] | undefined) => cleanPack([...(a ?? []), ...(b ?? [])])

/** What to save back after loading: the merge, when it holds a month the server's copy lacks. */
export function packToSaveBack(server: readonly string[] | undefined, here: readonly string[] | undefined): string[] | undefined {
  const merged = mergePack(server, here)
  return (merged?.length ?? 0) === (cleanPack(server)?.length ?? 0) ? undefined : merged
}

export const packMonth = (pack: readonly string[] | undefined, month: string) => (isMonth(month) ? cleanPack([...(pack ?? []), month]) : cleanPack(pack))

/* ---- halfway boxes, on this device only ------------------------------------------------------ */

export const PACK_PROGRESS_KEY = 'hannas-reading-list:pack-progress'

export function readPackProgress(): Record<string, Record<string, Spot>> {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(PACK_PROGRESS_KEY) ?? 'null') as unknown
    if (!raw || typeof raw !== 'object') return {}
    const out: Record<string, Record<string, Spot>> = {}
    for (const [m, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!isMonth(m) || !v || typeof v !== 'object') continue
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
 * years of months). Worked out from the packed months alone; only "Got it" on the dashboard line
 * for a full attic is saved (the extras' `attic` flag).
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
export const atticCount = (pack: readonly string[] | undefined) => Math.min(ATTIC_THINGS.length, Math.floor((cleanPack(pack)?.length ?? 0) / BOXES_PER_THING))

/** The attic things she has, in the order they came. */
export const atticThings = (pack: readonly string[] | undefined): AtticThing[] => ATTIC_THINGS.slice(0, atticCount(pack)).map((t) => t.id)

/** "2 more boxes for something new", or null when the attic is full. */
export function atticNext(pack: readonly string[] | undefined): string | null {
  if (atticCount(pack) >= ATTIC_THINGS.length) return null
  const left = BOXES_PER_THING - ((cleanPack(pack)?.length ?? 0) % BOXES_PER_THING)
  return `${left} more ${left === 1 ? 'box' : 'boxes'} for something new in the attic`
}

/** The dashboard line for a full attic, until she taps Got it (`seen`: the extras' `attic` flag). */
export const atticFullLine = (pack: readonly string[] | undefined, seen: boolean) =>
  !seen && atticCount(pack) >= ATTIC_THINGS.length ? '🎉 Your attic in Packing is full, time to ask for a new batch' : null
