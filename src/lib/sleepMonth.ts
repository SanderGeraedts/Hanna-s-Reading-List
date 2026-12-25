import type { Book } from './library'
import { byteSize } from './extras'
import { MONTHS_LONG, MONTHS_SHORT } from './predictYear'
import { sleepReadIds } from './sleepSeries'

/**
 * 🌙 Sleep read of the month (Hanna, grilled 24 December 2026, T-0258): at the start of each month a
 * card in Waiting for you asks which of last month's sleep reads was the cosiest (the highest-rated
 * is suggested; when there was only one, it wins without asking). The winners sit tucked in felt
 * blankets on a little shelf on the Night page, a row per year; a month without sleep reads shows
 * a sleeping moon. The first month is December 2026 (its card from 1 January 2027). The card waits
 * until she picks, and she can change her pick during the month after.
 *
 * Saved under `sm` in the `games` field (D-0136), also kept on the device: only her picks, month →
 * the first ID_KEPT characters of the book's id (the room is small; a month has only a few sleep
 * reads to tell apart). A lone winner is worked out, never saved. The copy with the newer `at` wins
 * where both picked a month; months only one copy has are kept.
 */

/** the first month with a pick: December 2026 */
export const FIRST_MONTH = '2026-12'

export interface SleepPicks {
  /** month (yyyy-mm) → the book she picked */
  p: Record<string, string>
  /** when she last picked (ms) */
  at: number
}

/** a year of picks; older months fall back to the suggestion (the room is small) */
export const PICKS_KEPT = 12
/** a year of picks at their very most is about 0.3 kB */
export const PICKS_BUDGET = 320
/** how much of a book id is kept: enough to tell a month's few sleep reads apart */
export const ID_KEPT = 8

const isMonth = (k: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && k >= FIRST_MONTH && k < '3000'
const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,64}$/.test(x)
const isMs = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0

/** Her picks made safe: bad months and ids dropped, ids cut to ID_KEPT characters, the newest PICKS_KEPT months kept. */
export function cleanSleepPicks(raw: unknown): SleepPicks | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  if (!isMs(r.at) || !r.p || typeof r.p !== 'object' || Array.isArray(r.p)) return undefined
  const p = r.p as Record<string, unknown>
  const months = Object.keys(p)
    .filter((k) => isMonth(k) && isId(p[k]))
    .sort()
    .slice(-PICKS_KEPT)
  if (!months.length) return undefined
  return { p: Object.fromEntries(months.map((m) => [m, (p[m] as string).slice(0, ID_KEPT)])), at: r.at }
}

/** Two copies merged: months only one has are kept; where both picked, the newer copy wins (a tie: the first). */
export function mergeSleepPicks(a: SleepPicks | undefined, b: SleepPicks | undefined): SleepPicks | undefined {
  const x = cleanSleepPicks(a)
  const y = cleanSleepPicks(b)
  if (!x || !y) return x ?? y
  const [older, newer] = y.at > x.at ? [x, y] : [y, x]
  return cleanSleepPicks({ p: { ...older.p, ...newer.p }, at: newer.at })
}

/** One month's pick set (and `at` moved on), for saving. */
export const withPick = (now: SleepPicks | undefined, month: string, id: string, at = Date.now()): SleepPicks =>
  ({ p: { ...now?.p, [month]: id.slice(0, ID_KEPT) }, at: Math.max(at, (now?.at ?? 0) + 1) })

export const picksBytes = (s: SleepPicks | undefined) => (s ? byteSize(s) : 0)

/* ---- months --------------------------------------------------------------------------------- */

/** The month before `today`'s month (yyyy-mm). */
export function lastMonthOf(today: string): string {
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
}

/** "December 2026" (long) or "Dec" (short). */
export const monthName = (ym: string, long = true) => (long ? `${MONTHS_LONG[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : MONTHS_SHORT[Number(ym.slice(5, 7)) - 1])

/** How many nights in month `ym` a book was a sleep read: in the reading log, or finished that day. */
function nightsIn(b: Book, ym: string): number {
  const days = new Set<string>()
  for (const [d, share] of Object.entries(b.readingLog ?? {})) if (share > 0 && d.startsWith(`${ym}-`)) days.add(d)
  for (const d of b.finished ?? []) if (d.startsWith(`${ym}-`)) days.add(d)
  return days.size
}

/**
 * Month `ym`'s sleep reads: each sleep read she listened to (or finished) that month, the
 * suggestion first: highest-rated, then the most nights that month, then by title.
 */
export function monthSleepReads(books: readonly Book[], ym: string): Book[] {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  return shelf
    .flatMap((b) => {
      const n = sleep.has(b.id) ? nightsIn(b, ym) : 0
      return n ? [{ b, n }] : []
    })
    .sort((a, b) => (b.b.rating ?? 0) - (a.b.rating ?? 0) || b.n - a.n || a.b.title.localeCompare(b.b.title))
    .map((x) => x.b)
}

/** The read a saved pick stands for: the same id, else the one whose id starts with it. */
export const pickedRead = (reads: readonly Book[], pick: string | undefined) =>
  pick ? (reads.find((b) => b.id === pick) ?? reads.find((b) => b.id.startsWith(pick))) : undefined

/* ---- the card ------------------------------------------------------------------------------- */

export interface SleepMonthCard {
  month: string
  /** last month's sleep reads, the suggestion first */
  reads: Book[]
  /** her pick so far (the card shows it when she is changing it) */
  picked?: string
}

/**
 * The card for last month: from December 2026 on, when there were two or more sleep reads and she
 * hasn't picked yet. A lone sleep read wins without a card.
 */
export function sleepMonthCard(books: readonly Book[], picks: SleepPicks | undefined, today: string): SleepMonthCard | null {
  const month = lastMonthOf(today)
  if (month < FIRST_MONTH || picks?.p[month]) return null
  const reads = monthSleepReads(books, month)
  return reads.length >= 2 ? { month, reads } : null
}

/* ---- the shelf ------------------------------------------------------------------------------ */

export type ShelfSpot =
  /** the month's winner: picked by her, or the only sleep read that month (lone), or the suggestion for a month she never picked */
  | { month: string; kind: 'book'; book: Book; how: 'picked' | 'lone' | 'suggested'; canChange: boolean }
  /** last month, waiting for her pick on the card */
  | { month: string; kind: 'waiting' }
  /** no sleep reads that month: a sleeping moon */
  | { month: string; kind: 'moon' }

export interface ShelfRow {
  year: number
  spots: ShelfSpot[]
}

/** One month's spot on the shelf. */
export function shelfSpot(books: readonly Book[], picks: SleepPicks | undefined, month: string, today: string): ShelfSpot {
  const reads = monthSleepReads(books, month)
  if (!reads.length) return { month, kind: 'moon' }
  const isLast = month === lastMonthOf(today)
  const picked = pickedRead(reads, picks?.p[month])
  if (picked) return { month, kind: 'book', book: picked, how: 'picked', canChange: isLast && reads.length > 1 }
  if (reads.length === 1) return { month, kind: 'book', book: reads[0], how: 'lone', canChange: false }
  if (isLast) return { month, kind: 'waiting' }
  return { month, kind: 'book', book: reads[0], how: 'suggested', canChange: false }
}

/** The shelf: a row per year, the newest year first, each month from December 2026 up to last month. */
export function sleepMonthShelf(books: readonly Book[], picks: SleepPicks | undefined, today: string): ShelfRow[] {
  const last = lastMonthOf(today)
  if (last < FIRST_MONTH) return []
  const rows: ShelfRow[] = []
  for (let y = Number(last.slice(0, 4)); y >= Number(FIRST_MONTH.slice(0, 4)); y--) {
    const spots: ShelfSpot[] = []
    for (let m = 1; m <= 12; m++) {
      const ym = `${y}-${String(m).padStart(2, '0')}`
      if (ym >= FIRST_MONTH && ym <= last) spots.push(shelfSpot(books, picks, ym, today))
    }
    rows.push({ year: y, spots })
  }
  return rows
}

/** The words a screen reader hears for a spot. */
export function spotLabel(s: ShelfSpot): string {
  const name = monthName(s.month)
  if (s.kind === 'moon') return `${name}: no sleep reads`
  if (s.kind === 'waiting') return `${name}: waiting for your pick`
  return `${name}: ${s.book.title}${s.how === 'lone' ? ' (the only sleep read that month)' : ''}`
}

/* ---- the dev preview ------------------------------------------------------------------------ */

/**
 * The dev server's preview (`?preview=sleep-month`, 2 August 2027; `sleep-month-jan`, 2 January
 * 2027): seven demo books given made-up sleep nights and stars, so the card, lone winners, moons
 * and picks all show. Only those made-up sleep reads are given back (copies keeping their ids, so
 * tapping one opens the demo book); anything but a demo shelf (every id `demo-…`) gives nothing.
 */
export function sleepMonthDemo(books: readonly Book[], today: string): { books: Book[]; picks: SleepPicks } {
  const none = { books: [], picks: { p: {}, at: 1 } }
  if (!books.length || !books.every((b) => b.id.startsWith('demo-'))) return none
  const pool = books.filter((b) => !b.wish).slice(0, 7)
  if (pool.length < 7) return none
  const stars = [5, 3.5, 4, 4.5, 4, 3, 5]
  const last = lastMonthOf(today)
  const y = Number(today.slice(0, 4))
  // month → the pool's books that were sleep reads that month
  const plan: Record<string, number[]> =
    last === FIRST_MONTH
      ? { [FIRST_MONTH]: [0, 1, 2] }
      : { [FIRST_MONTH]: [3], [`${y}-01`]: [0, 1], [`${y}-02`]: [2], [`${y}-04`]: [3, 4, 1], [`${y}-05`]: [5], [`${y}-06`]: [0, 6], [last]: [2, 4, 5] }
  const copies = new Map<string, Book>()
  for (const [ym, list] of Object.entries(plan)) {
    for (const i of list) {
      const src = pool[i]
      const b = copies.get(src.id) ?? { ...src, sleepRead: true, rating: stars[i], readingLog: {}, finished: [] }
      b.readingLog = { ...b.readingLog, [`${ym}-03`]: 0.2, [`${ym}-12`]: 0.2 }
      b.finished = [...(b.finished ?? []), `${ym}-20`]
      copies.set(src.id, b)
    }
  }
  const picks: SleepPicks = last === FIRST_MONTH ? { p: {}, at: 1 } : { p: { [`${y}-01`]: pool[1].id, [`${y}-04`]: pool[3].id }, at: 1 }
  return { books: [...copies.values()], picks }
}
