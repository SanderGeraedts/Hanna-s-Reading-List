import type { Book } from '../library'
import { formatsOf, timesRead } from '../library'
import { hasAudio, hasEbook, thicknessPages } from '../listening'
import { fromPile } from '../pile'
import { seriesGroups } from '../series'
import { yearFinishes } from '../bingo'
import type { BingoFinish } from '../bingo'
import { authorKey } from '../sleepSeries'

/**
 * The dartboard challenge (T-0151, D-0116, D-0117 `b`). One board per year: the
 * 20 numbers are reading goals, each with a single / double / treble version
 * (easy / harder / hardest), and the bull has two big goals (outer bull 25,
 * bull 50). Every ring counts on its own (Hanna, 29 November): single, double
 * and treble of 20 score 20 + 40 + 60, the outer bull 25 and the bull 50, so
 * there are 62 rings to hit and at most 1335 points. Everything is worked out from her finishes in that
 * year (sleep reads never count); only her swaps are saved, in `b`.
 */

export const SEGMENTS = 20
/** Index of the bull in the 21 places of a board (segments 1–20 are 0–19). */
export const BULL = 20
/** The real number order of a dartboard, clockwise from the top. */
export const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const

export interface BoardCtx {
  books: Book[]
  /** the series group key of each book ('' standalone) */
  group: Map<string, string>
  /** the first day she finished anything by each author */
  firstByAuthor: Map<string, string>
}

/** One reading goal: three versions (counts) of one kind of finish. */
export interface Goal {
  id: string
  /** short label for the swap buttons, e.g. "Books from your pile" */
  label: string
  counts: readonly [number, number, number]
  /** "Finish 2 books from your pile" */
  text: (n: number) => string
  /** the days it was hit, oldest first (one per hit) */
  hits: (finishes: BingoFinish[], ctx: BoardCtx, year: number) => string[]
}

const books = (n: number) => (n === 1 ? 'book' : 'books')
const per = (match: (f: BingoFinish, ctx: BoardCtx, year: number) => boolean) => (fs: BingoFinish[], ctx: BoardCtx, year: number) =>
  fs.filter((f) => match(f, ctx, year)).map((f) => f.day)
const finish = (what: string) => (n: number) => `Finish ${n} ${what.replace('{b}', books(n))}`
const genre = (...names: string[]) => (f: BingoFinish) => (f.book.genres ?? []).some((g) => names.includes(g))
const pagesOf = (b: Book) => thicknessPages(b) ?? 0
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay()
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

function goal(id: string, label: string, counts: [number, number, number], what: string, match: (f: BingoFinish, ctx: BoardCtx, year: number) => boolean): Goal {
  return { id, label, counts, text: finish(what), hits: per(match) }
}

/**
 * The segment goals. The first 20 are the ready-made board (segment n gets
 * goal n − 1); the rest are only offered as swaps. Never reorder or remove a
 * goal: `b` stores positions in this list. Add new ones at the end (at most 35).
 */
export const GOALS: readonly Goal[] = [
  goal('pile', 'Books from your pile', [1, 2, 3], '{b} from your pile', (f) => fromPile(f.book, f.day)),
  goal('big', 'Books of 400+ pages', [1, 2, 3], '{b} of 400+ pages', (f) => pagesOf(f.book) >= 400),
  goal('short', 'Books under 250 pages', [1, 2, 3], '{b} under 250 pages', (f) => pagesOf(f.book) > 0 && pagesOf(f.book) < 250),
  goal('five', 'Books you rate 5 stars', [1, 2, 3], '{b} you rate 5 stars', (f) => f.book.rating === 5),
  goal('audio', 'Audiobooks', [1, 2, 3], '{b} you listen to', (f) => hasAudio(f.book)),
  goal('reread', 'Rereads', [1, 2, 3], '{b} you read before', (f) => f.reread),
  goal('author', 'New authors', [1, 2, 3], '{b} by an author new to you', (f, ctx) =>
    f.book.authors.some((a) => ctx.firstByAuthor.get(authorKey(a)) === f.day),
  ),
  goal('series', 'Series books', [1, 3, 5], 'series {b}', (f, ctx) => !!ctx.group.get(f.book.id)),
  goal('alone', 'Standalones', [1, 3, 5], 'standalone {b}', (f, ctx) => !ctx.group.get(f.book.id)),
  goal('fantasy', 'Fantasy books', [1, 2, 3], 'fantasy {b}', genre('Fantasy', 'Mythology')),
  goal('romance', 'Romance books', [1, 2, 3], 'romance {b}', genre('Romance')),
  goal('crime', 'Crime and thrillers', [1, 2, 3], 'crime or thriller {b}', genre('Crime', 'Thriller', 'Mystery')),
  goal('spice', 'Spicy books', [1, 2, 3], '{b} with spice', (f) => (f.book.spice ?? 0) >= 1),
  goal('german', 'Books in German', [1, 2, 3], '{b} in German', (f) => f.book.language === 'de'),
  goal('english', 'Books in English', [2, 4, 6], '{b} in English', (f) => f.book.language === 'en'),
  goal('any', 'Any books', [5, 10, 15], '{b}', () => true),
  goal('ebook', 'E-books', [1, 2, 3], 'e-{b}', (f) => hasEbook(f.book)),
  goal('weekend', 'Weekend finishes', [1, 3, 5], '{b} on a weekend', (f) => [0, 6].includes(weekday(f.day))),
  goal('new', 'New releases', [1, 2, 3], '{b} that came out this year', (f, _c, year) => f.book.year === year),
  goal('week', 'Books in a week', [1, 2, 3], '{b} within a week of starting', (f) => {
    const start = [...(f.book.started ?? [])].filter((d) => d <= f.day).sort().pop()
    return !!start && daysBetween(start, f.day) <= 7
  }),
  goal('library', 'Borrowed books', [1, 2, 3], 'borrowed {b}', (f) => formatsOf(f.book).some((x) => x === 'library' || x === 'borrowed')),
  goal('abroad', 'Books with a place', [1, 2, 3], '{b} set somewhere on the map', (f) => (f.book.places ?? []).length > 0),
  goal('classic', 'Classics', [1, 2, 3], '{b} from before 1950', (f) => !!f.book.year && f.book.year < 1950),
  goal('scifi', 'Science fiction', [1, 2, 3], 'science fiction {b}', genre('Science fiction', 'Dystopian')),
  goal('ya', 'Young adult', [1, 2, 3], 'young adult {b}', genre('Young adult')),
  goal('fav', 'Favourite characters', [1, 2, 3], '{b} with a favourite character', (f) => (f.book.characters ?? []).some((c) => c.fav)),
  goal('journal', 'Journal notes', [1, 2, 3], '{b} you write a note in', (f) => Object.keys(f.book.journal ?? {}).length > 0),
  goal('paper', 'Paperbacks', [1, 3, 5], '{b} in paperback', (f) =>
    formatsOf(f.book).includes('paperback'),
  ),
]

/** A big goal for the bull: the outer bull (25) and the bull (50). */
export interface BullGoal {
  id: string
  label: string
  outer: { text: string; hits: (fs: BingoFinish[], ctx: BoardCtx, year: number) => string[]; need: number }
  bull: { text: string; hits: (fs: BingoFinish[], ctx: BoardCtx, year: number) => string[]; need: number }
}

/** Days in the year on which she completed a whole series (every book of it read). */
export function seriesCompletions(_fs: BingoFinish[], ctx: BoardCtx, year: number): string[] {
  const groups = new Map<string, Book[]>()
  for (const b of ctx.books) {
    const g = ctx.group.get(b.id)
    if (g) groups.set(g, [...(groups.get(g) ?? []), b])
  }
  const out: string[] = []
  for (const list of groups.values()) {
    let last = ''
    let done = true
    for (const b of list) {
      const first = [...(b.finished ?? [])].sort()[0]
      if (first) last = first > last ? first : last
      else if (timesRead(b) === 0) done = false
    }
    if (done && last.startsWith(`${year}-`)) out.push(last)
  }
  return out.sort()
}

const counting = (match: (f: BingoFinish, ctx: BoardCtx, year: number) => boolean) => per(match)

/** Bull goals; the first is the ready-made one. Append only (positions are stored in `b`). */
export const BULL_GOALS: readonly BullGoal[] = [
  {
    id: 'series',
    label: 'Series',
    outer: { text: 'Finish a 500+ page book', need: 1, hits: counting((f) => pagesOf(f.book) >= 500) },
    bull: { text: 'Finish a series', need: 1, hits: seriesCompletions },
  },
  {
    id: 'many',
    label: 'Lots of books',
    outer: { text: 'Finish 25 books', need: 25, hits: counting(() => true) },
    bull: { text: 'Finish 50 books', need: 50, hits: counting(() => true) },
  },
  {
    id: 'pile',
    label: 'Your pile',
    outer: { text: 'Finish 10 books from your pile', need: 10, hits: counting((f) => fromPile(f.book, f.day)) },
    bull: { text: 'Finish 20 books from your pile', need: 20, hits: counting((f) => fromPile(f.book, f.day)) },
  },
  {
    id: 'chunky',
    label: 'Chunky books',
    outer: { text: 'Finish 2 books of 600+ pages', need: 2, hits: counting((f) => pagesOf(f.book) >= 600) },
    bull: { text: 'Finish 5 books of 600+ pages', need: 5, hits: counting((f) => pagesOf(f.book) >= 600) },
  },
  {
    id: 'stars',
    label: 'Five stars',
    outer: { text: 'Finish 3 books you rate 5 stars', need: 3, hits: counting((f) => f.book.rating === 5) },
    bull: { text: 'Finish 8 books you rate 5 stars', need: 8, hits: counting((f) => f.book.rating === 5) },
  },
]

// ---- swaps (`b`) ----------------------------------------------------------------------

/** One year of `b`: 21 characters, `0` the ready-made goal, else base 36 of (position + 1). */
export type BoardSwaps = Record<string, string>

/** The goal position in each of the 21 places of a year's board (ready-made where not swapped). */
export function boardGoals(b: BoardSwaps | undefined, year: number): number[] {
  const s = b?.[String(year)] ?? ''
  return Array.from({ length: 21 }, (_, i) => {
    const ready = i === BULL ? 0 : i
    const c = s[i]
    if (!c || c === '0') return ready
    const pos = parseInt(c, 36) - 1
    const list = i === BULL ? BULL_GOALS : GOALS
    return Number.isInteger(pos) && pos >= 0 && pos < list.length ? pos : ready
  })
}

/** `b` with one place of one year's board swapped to a goal position; other years untouched. */
export function swapGoal(b: BoardSwaps | undefined, year: number, place: number, goal: number): BoardSwaps {
  const goals = boardGoals(b, year)
  goals[place] = goal
  const s = goals.map((g, i) => (g === (i === BULL ? 0 : i) ? '0' : (g + 1).toString(36))).join('')
  const out: BoardSwaps = { ...(b ?? {}) }
  if (/^0+$/.test(s)) delete out[String(year)]
  else out[String(year)] = s
  return out
}

/** Three goals (positions) to offer for a place: none already on the board, fixed per year and place. */
export function swapOffers(b: BoardSwaps | undefined, year: number, place: number): number[] {
  const goals = boardGoals(b, year)
  const list = place === BULL ? BULL_GOALS : GOALS
  const taken = new Set(place === BULL ? [goals[BULL]] : goals.slice(0, BULL))
  const free = list.map((_, i) => i).filter((i) => !taken.has(i))
  let seed = year * 31 + place * 7
  const out: number[] = []
  while (out.length < 3 && free.length) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    out.push(free.splice(seed % free.length, 1)[0])
  }
  return out
}

// ---- scoring ----------------------------------------------------------------------------

export interface RingState {
  /** 1 single, 2 double, 3 treble; for the bull 25 outer, 50 bull */
  ring: number
  text: string
  need: number
  have: number
  /** the day it was reached */
  on?: string
}

export interface SegmentState {
  /** 1–20, or 25 for the bull */
  number: number
  place: number
  goal: number
  swapped: boolean
  rings: RingState[]
  /** hardest ring reached (0 none; 1–3; for the bull 25 or 50) */
  reached: number
  /** the rings hit, each counting on its own: their ring numbers (1, 2, 3; for the bull 25, 50) */
  hitRings: number[]
  score: number
}

export interface Board {
  year: number
  /** which board of the year: 1 from 1 January, then one more after each perfect board */
  board: number
  /** the day it started counting (yyyy-mm-dd) */
  from: string
  /** the day it was perfect (all 62 rings), if it is */
  completedOn?: string
  segments: SegmentState[]
  /** this board's score */
  score: number
  /** rings hit, out of RINGS (62) */
  hit: number
  /** the year's score so far: every board's, this one's included */
  yearScore: number
  /** the days the year's earlier boards were perfect, oldest first */
  perfect: string[]
}

/** All the rings on a board: 20 numbers × single, double, treble, and the bull's two. */
export const RINGS = SEGMENTS * 3 + 2
/** The most a board can score: every ring of every number, and both bull rings. */
export const MAX_SCORE = 6 * ((SEGMENTS * (SEGMENTS + 1)) / 2) + 75

export function boardCtx(all: Book[]): BoardCtx {
  const groups = seriesGroups(all)
  const group = new Map([...groups].map(([id, g]) => [id, g.key]))
  const firstByAuthor = new Map<string, string>()
  for (const b of all) {
    const first = [...(b.finished ?? [])].sort()[0] ?? (timesRead(b) > 0 ? '0000-00-00' : undefined)
    if (!first) continue
    for (const a of b.authors) {
      const k = authorKey(a)
      const have = firstByAuthor.get(k)
      if (!have || first < have) firstByAuthor.set(k, first)
    }
  }
  return { books: all, group, firstByAuthor }
}

const ring = (ringNo: number, text: string, need: number, hits: string[]): RingState => ({
  ring: ringNo,
  text,
  need,
  have: Math.min(hits.length, need),
  on: hits.length >= need ? hits[need - 1] : undefined,
})

/** A segment's score: every ring hit counts on its own (20 + 40 + 60); the bull 25 + 50. */
export function segmentScore(number: number, hitRings: readonly number[]) {
  return hitRings.reduce((t, r) => t + (number === 25 ? r : number * r), 0)
}

/**
 * The goals of a fresh board after a perfect one (Hanna, 29 November): board `n` (2, 3, …) of
 * a year draws its 20 numbers' goals and its bull goal from the whole lists, seeded by year and
 * board, so it is the same every time and differs from the board before. Nothing is saved; its
 * goals can't be swapped (swaps, `b`, belong to the year's first board).
 */
export function freshBoardGoals(year: number, n: number): number[] {
  let seed = (year * 1009 + n * 7919) % 2147483647
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648)
  const pool = GOALS.map((_, i) => i)
  const out: number[] = []
  for (let i = 0; i < SEGMENTS; i++) out.push(pool.splice(next() % pool.length, 1)[0])
  // never the very same bull goal twice in a row
  const bulls = BULL_GOALS.map((_, i) => i).filter((i) => i !== (n === 2 ? 0 : freshBull(year, n - 1)))
  out.push(bulls[next() % bulls.length])
  return out
}
const freshBull = (year: number, n: number) => (n <= 1 ? 0 : freshBoardGoals(year, n)[BULL])

/** The most boards a year can hold, a guard only. */
const MAX_BOARDS = 30

function oneBoard(ctx: BoardCtx, yearFs: BingoFinish[], year: number, goals: number[], from: string, upTo: string | undefined, n: number, b: BoardSwaps | undefined) {
  const inRange = (d: string) => d >= from && (!upTo || d <= upTo)
  const fs = yearFs.filter((f) => inRange(f.day))
  const segments: SegmentState[] = goals.map((g, place) => {
    if (place === BULL) {
      const bg = BULL_GOALS[g]
      const outer = bg.outer.hits(fs, ctx, year).filter(inRange)
      const bull = bg.bull.hits(fs, ctx, year).filter(inRange)
      const rings = [ring(25, bg.outer.text, bg.outer.need, outer), ring(50, bg.bull.text, bg.bull.need, bull)]
      const reached = rings[1].on ? 50 : rings[0].on ? 25 : 0
      const hitRings = rings.filter((r) => r.on).map((r) => r.ring)
      return { number: 25, place, goal: g, swapped: n === 1 && g !== 0, rings, reached, hitRings, score: segmentScore(25, hitRings) }
    }
    const goal = GOALS[g]
    const hits = goal.hits(fs, ctx, year).filter(inRange)
    const rings = goal.counts.map((c, i) => ring(i + 1, goal.text(c), c, hits))
    const reached = rings.reduce((r, x) => (x.on ? x.ring : r), 0)
    const number = place + 1
    const hitRings = rings.filter((r) => r.on).map((r) => r.ring)
    return { number, place, goal: g, swapped: n === 1 && g !== place, rings, reached, hitRings, score: segmentScore(number, hitRings) }
  })
  void b
  const hit = segments.reduce((t, x) => t + x.hitRings.length, 0)
  // a perfect board is completed on the day its last ring was reached
  const completedOn = hit === RINGS ? segments.flatMap((x) => x.rings.map((r) => r.on ?? '')).sort().at(-1) : undefined
  return { segments, score: segments.reduce((t, x) => t + x.score, 0), hit, completedOn }
}

/**
 * Every board of a year, oldest first (Hanna, 29 November): board 1 starts on 1 January; when a
 * board is perfect (all 62 rings) a fresh one with new goals starts that same day, and only
 * books finished from that day count on it. Worked out from her books; nothing new is saved.
 */
export function yearBoards(all: Book[], year: number, b: BoardSwaps | undefined, sleep: ReadonlySet<string>, upTo?: string): Board[] {
  const ctx = boardCtx(all.filter((x) => !sleep.has(x.id)))
  const yearFs = yearFinishes(ctx.books, year)
  return boardSeries(year, (n, from) => oneBoard(ctx, yearFs, year, n === 1 ? boardGoals(b, year) : freshBoardGoals(year, n), from, upTo, n, b))
}

/** The year's boards, given how one board (number, first day) turns out: the rule of yearBoards. */
export function boardSeries(year: number, evaluate: (n: number, from: string) => { segments: SegmentState[]; score: number; hit: number; completedOn?: string }): Board[] {
  const boards: Board[] = []
  let from = `${year}-01-01`
  let yearScore = 0
  const perfect: string[] = []
  for (let n = 1; n <= MAX_BOARDS; n++) {
    const one = evaluate(n, from)
    yearScore += one.score
    boards.push({ year, board: n, from, completedOn: one.completedOn, segments: one.segments, score: one.score, hit: one.hit, yearScore, perfect: [...perfect] })
    if (!one.completedOn) break
    perfect.push(one.completedOn)
    from = one.completedOn
  }
  return boards
}

/**
 * This year's board now: the newest of the year's boards (`yearBoards`), with the year's total
 * so far and the days earlier boards were perfect. `sleep` holds the ids of sleep reads (never
 * counted), `upTo` the last day to count (today; a past year counts its whole year).
 */
export function dartboard(all: Book[], year: number, b: BoardSwaps | undefined, sleep: ReadonlySet<string>, upTo?: string): Board {
  return yearBoards(all, year, b, sleep, upTo).at(-1)!
}

/** A segment's label for a screen reader: "20: treble, scores 60", "5: not hit yet". */
export function segmentLabel(s: SegmentState): string {
  const name = s.number === 25 ? 'Bull' : String(s.number)
  if (!s.reached) return `${name}: not hit yet`
  const ringName = (r: number) => (s.number === 25 ? (r === 50 ? 'bull' : 'outer bull') : ['', 'single', 'double', 'treble'][r])
  return `${name}: ${s.hitRings.map(ringName).join(', ')}, scores ${s.score}`
}
