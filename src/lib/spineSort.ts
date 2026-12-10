/**
 * Spine sort (Hanna, 9 December 2026, T-0184): a calm sorting puzzle on the Games page. Little
 * shelves hold mixed-up spines in her books' colours, plus empty ones; she moves the top spine of a
 * shelf onto an empty shelf or onto a spine of the same colour, until every shelf holds one
 * colour. Every 5th level is a series puzzle instead: a series she read, jumbled, put back in
 * order 1, 2, 3… Endless and gently harder: every few levels one more colour. Levels are made by
 * shuffling a solved shelf with legal moves backwards, so every level can be solved.
 */
import type { Book } from './library'

/** Spines per shelf in a colour level. */
export const SHELF_SIZE = 4
export const SERIES_EVERY = 5

/** Clearly different spine colours, used when her books don't give enough of them. */
export const FALLBACK_COLOURS = ['#e8a0a8', '#9cc9b4', '#f2cf7a', '#a9a3e0', '#f2a56b', '#8fb8de', '#c9a27a', '#d68fc4'] as const

/** A small seeded random generator, so a level is the same every time it is opened. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >> 17
    s ^= s << 5
    s >>>= 0
    return s / 4294967296
  }
}

const rgb = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
const distance = (a: [number, number, number], b: [number, number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Up to `n` cover colours from her books that are easy to tell apart, topped up with soft fallbacks. */
export function paletteOf(books: readonly Pick<Book, 'color'>[], n: number): string[] {
  const out: string[] = []
  const picked: Array<[number, number, number]> = []
  for (const b of books) {
    const c = rgb(b.color ?? '')
    if (!c || out.length >= n) continue
    // not too dark or too pale to see, and far enough from the ones already picked
    const light = (c[0] + c[1] + c[2]) / 3
    if (light < 50 || light > 235) continue
    if (picked.some((p) => distance(p, c) < 90)) continue
    picked.push(c)
    out.push(b.color)
  }
  // the soft fallbacks are already far apart: only skip one that looks like a book colour picked
  const fromBooks = [...picked]
  for (const f of FALLBACK_COLOURS) {
    if (out.length >= n) break
    if (!fromBooks.some((p) => distance(p, rgb(f)!) < 60)) out.push(f)
  }
  return out.slice(0, n)
}

export type Shelves = string[][]

/** How many colours a colour level uses: 3 at first, one more every 4 levels, at most 7. */
export const coloursFor = (level: number) => Math.min(7, 3 + Math.floor((level - 1) / 4))
export const isSeriesLevel = (level: number) => level % SERIES_EVERY === 0

/** Can the top spine of shelf `from` go onto shelf `to`? */
export function canMove(shelves: Shelves, from: number, to: number, size = SHELF_SIZE): boolean {
  if (from === to) return false
  const a = shelves[from]
  const b = shelves[to]
  if (!a?.length || !b || b.length >= size) return false
  return b.length === 0 || b[b.length - 1] === a[a.length - 1]
}

export function move(shelves: Shelves, from: number, to: number): Shelves {
  const next = shelves.map((s) => [...s])
  next[to].push(next[from].pop()!)
  return next
}

/** Solved: every shelf empty or full of one colour. */
export const solved = (shelves: Shelves, size = SHELF_SIZE) => shelves.every((s) => s.length === 0 || (s.length === size && s.every((c) => c === s[0])))

/**
 * A colour level: solved shelves plus two empty ones, mixed with random moves done backwards (a
 * spine may go from a shelf onto an empty shelf or any shelf with room; undone, each such step is
 * a legal forward move as long as it lands on its own colour or an empty shelf, so we only take
 * backward steps whose forward move is legal). That keeps every level solvable.
 */
export function colourLevel(level: number, palette: readonly string[]): Shelves {
  const n = Math.min(coloursFor(level), palette.length)
  const rand = seeded(level * 7919 + 17)
  let shelves: Shelves = [...palette.slice(0, n).map((c) => Array<string>(SHELF_SIZE).fill(c)), [], []]
  let prev = -1
  for (let step = 0, tries = 0; step < 30 + level * 6 && tries < 5000; tries++) {
    const from = Math.floor(rand() * shelves.length)
    const to = Math.floor(rand() * shelves.length)
    if (from === to || to === prev) continue
    const a = shelves[from]
    const b = shelves[to]
    if (!a.length || b.length >= SHELF_SIZE) continue
    const spine = a[a.length - 1]
    // undoing this step moves `spine` back from `to` onto `from`: legal if `from` will then show
    // the same colour underneath, or be empty
    const under = a[a.length - 2]
    if (a.length > 1 && under !== spine) continue
    shelves = move(shelves, from, to)
    prev = from
    step++
  }
  if (solved(shelves)) return colourLevel(level + 1000, palette)
  return shelves
}

export interface SeriesPuzzle {
  name: string
  /** the books in their right order */
  books: Array<Pick<Book, 'id' | 'title' | 'color'> & { n: number }>
  /** the order they start in (indexes into books) */
  start: number[]
}

/** The series she has read at least 3 books of, each with its books in order. */
export function readSeries(books: readonly Book[]): Array<{ name: string; books: Book[] }> {
  const by = new Map<string, Book[]>()
  for (const b of books) {
    if (!b.series || typeof b.seriesIndex !== 'number' || !(b.finished?.length || b.status === 'read')) continue
    const list = by.get(b.series) ?? []
    list.push(b)
    by.set(b.series, list)
  }
  return [...by.entries()]
    .filter(([, list]) => list.length >= 3)
    .map(([name, list]) => ({ name, books: [...list].sort((x, y) => (x.seriesIndex ?? 0) - (y.seriesIndex ?? 0)).slice(0, 8) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** A series level: one of her read series, jumbled (never already in order). */
export function seriesLevel(level: number, series: ReadonlyArray<{ name: string; books: Book[] }>): SeriesPuzzle | null {
  if (!series.length) return null
  const s = series[(level / SERIES_EVERY - 1) % series.length]
  const rand = seeded(level * 104729 + 3)
  const order = s.books.map((_, i) => i)
  for (let tries = 0; tries < 20; tries++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    if (order.some((x, i) => x !== i)) break
  }
  if (order.every((x, i) => x === i)) order.reverse()
  return { name: s.name, books: s.books.map((b) => ({ id: b.id, title: b.title, color: b.color, n: b.seriesIndex ?? 0 })), start: order }
}

/** Swap two places in a series row. */
export const swap = (order: readonly number[], a: number, b: number) => {
  const next = [...order]
  ;[next[a], next[b]] = [next[b], next[a]]
  return next
}
export const inOrder = (order: readonly number[]) => order.every((x, i) => x === i)

/** Her level, kept on this device. */
export const LEVEL_KEY = 'hrl-spine-sort-level'
export function readLevel(): number {
  try {
    const n = Number(localStorage.getItem(LEVEL_KEY))
    return Number.isInteger(n) && n >= 1 ? n : 1
  } catch {
    return 1
  }
}
export function writeLevel(n: number) {
  try {
    localStorage.setItem(LEVEL_KEY, String(n))
  } catch {
    /* storage blocked: the level starts at 1 next time */
  }
}
