import type { Book } from '../library'
import { thicknessPages } from '../listening'
import { sleepReadIds } from '../sleepSeries'
import { allSeries } from '../seriesPage'
import { addDays } from '../insightsMore'

/**
 * Darts pages (D-0116 §1–§2): the one count every darts game uses. A day's darts pages are the
 * pages she read that day in every book that is not a sleep read; a book she only listens to
 * counts by the app's own estimate (a minute is a page, #140). Kept days (D-0110) carry no pages,
 * so they score nothing: they never reach this count at all.
 *
 * Shared by darts parts 1–3 (T-0150 Notes); part 3 passes `double` for darts nights.
 */

/** One day of darts pages: the total and what each book scored. */
export interface DartsDay {
  pages: number
  /** book id → darts pages that day */
  books: Record<string, number>
  /** sleep reads' pages that day (only with `sleep: true`): they count in 501, never doubled or boosted */
  sleep?: number
  /** podcast listening that day (Hanna, 5 December 2026): 5 pages per 15 minutes, counted in 501 and her usual day, never doubled or boosted */
  podcast?: number
}

/** `yyyy-mm-dd` → that day's darts pages; days without darts pages are left out. */
export type DartsPages = Record<string, DartsDay>

/** A finish that can check out a leg: a book finished on a day (a sleep read from SLEEP_CHECKOUT_FROM). */
export interface DartsFinish {
  day: string
  bookId: string
  title: string
  /** the book's length in darts pages (minutes for a listen-only book) */
  pages: number
  /** the last book of a series of 2+ books on her shelf: a bullseye finish (D-0116 §6) */
  lastOfSeries: boolean
  /** a sleep read: it checks out, but its pages are never doubled or boosted */
  sleep?: boolean
  /**
   * Not a finish but a quarter mark (Hanna, 4 December 2026): the day she passed 25, 50 or 75 % of
   * a book she reads. It checks out a leg too, but never makes a big fish or a bullseye.
   */
  quarter?: Quarter
}

export type Quarter = 25 | 50 | 75
const QUARTERS: readonly Quarter[] = [25, 50, 75]

/** how the caller names a quarter mark */
export const QUARTER_NAME: Record<Quarter, string> = { 25: 'quarter mark', 50: 'halfway mark', 75: 'three-quarter mark' }

/**
 * From this day (Hanna, 4 December 2026) passing a quarter mark of a book checks out a leg too, so
 * a 1,000-page book doesn't hold a leg up for weeks; legs played before it never change.
 */
export const QUARTER_FROM = '2026-12-04'

/** only books this long or longer (darts pages, a minute for a listen-only book) get quarter marks: longer than a leg (Hanna, 4 December 2026) */
export const QUARTER_MIN = 500

/**
 * From this day (Hanna, 3 December 2026, (22)) finishing a sleep read can check out a leg too;
 * sleep reads finished before it never did, so no leg already played changes.
 */
export const SLEEP_CHECKOUT_FROM = '2026-12-04'

/** a book's length in darts pages, or 0 when it has none */
export const bookPages = (b: Book): number => thicknessPages(b) ?? 0

/**
 * Darts pages per day. `double` (darts nights, D-0118) doubles a day's pages, and `boost` (the
 * genre of the night, ×1.25) a book's pages on a day; 501 and tournament
 * games pass it, nothing else does.
 */
export function dartsPagesByDay(
  books: readonly Book[],
  opts: { double?: (day: string) => boolean; boost?: (day: string, book: Book) => number; sleep?: boolean } = {},
): DartsPages {
  const sleep = sleepReadIds(books as Book[])
  const out: DartsPages = {}
  for (const b of books) {
    if (b.wish) continue
    const length = bookPages(b)
    if (!length) continue
    if (sleep.has(b.id)) {
      // sleep reads (Hanna, 30 November): kept apart, for the 501 to count without any boost
      if (opts.sleep) for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0) (out[day] ??= { pages: 0, books: {} }).sleep = (out[day].sleep ?? 0) + share * length
      continue
    }
    for (const [day, share] of Object.entries(b.readingLog ?? {})) {
      if (!(share > 0)) continue
      const pages = share * length * (opts.double?.(day) ? 2 : 1) * (opts.boost?.(day, b) ?? 1)
      const d = (out[day] ??= { pages: 0, books: {} })
      d.pages += pages
      d.books[b.id] = (d.books[b.id] ?? 0) + pages
    }
  }
  return out
}

/**
 * The finishes that can check out a leg, oldest first: every finish day of every book, and of a
 * sleep read only from SLEEP_CHECKOUT_FROM (its pages count in 501 as they are, never doubled).
 */
export function dartsFinishes(books: readonly Book[]): DartsFinish[] {
  const sleep = sleepReadIds(books as Book[])
  const last = new Set<string>()
  for (const row of allSeries(books)) {
    if (row.total < 2) continue
    const end = row.slots.at(-1)?.book
    if (end) last.add(end.id)
  }
  const out: DartsFinish[] = []
  for (const b of books) {
    if (b.wish) continue
    const asleep = sleep.has(b.id)
    for (const day of new Set(b.finished ?? [])) {
      if (asleep && day < SLEEP_CHECKOUT_FROM) continue
      out.push({ day, bookId: b.id, title: b.title, pages: Math.round(bookPages(b)), lastOfSeries: last.has(b.id), ...(asleep && { sleep: true }) })
    }
  }
  out.push(...dartsQuarters(books))
  return out.sort((a, b) => a.day.localeCompare(b.day))
}

type ReadDay = { day: string; before: number; after: number; finished: boolean }

/**
 * How far into each read of a book she was at the end of each logged day: the day shares added up,
 * starting again after each finish. The read she is still on is lifted to her bookmark when the
 * log is short of it (progress set by hand).
 */
function readProgress(b: Book): ReadDay[] {
  const finished = new Set(b.finished ?? [])
  const log = b.readingLog ?? {}
  const days = [...new Set([...Object.keys(log), ...finished])].sort()
  const out: ReadDay[] = []
  let read: ReadDay[] = []
  let at = 0
  for (const day of days) {
    const share = Math.max(0, log[day] ?? 0)
    const done = finished.has(day)
    if (!share && !done) continue
    const before = at
    at += share
    read.push({ day, before, after: at, finished: done })
    if (done) {
      out.push(...read)
      read = []
      at = 0
    }
  }
  const lift = b.status === 'reading' ? Math.max(0, Math.min(1, b.progress ?? 0) - at) : 0
  for (const r of read) out.push({ ...r, before: r.before + lift, after: r.after + lift })
  return out
}

/**
 * The quarter marks she passed (Hanna, 4 December 2026), from QUARTER_FROM: one per book per day,
 * the highest mark passed that day; never on a day the book was finished (the finish counts), and
 * never for sleep reads.
 */
export function dartsQuarters(books: readonly Book[]): DartsFinish[] {
  const sleep = sleepReadIds(books as Book[])
  const out: DartsFinish[] = []
  for (const b of books) {
    if (b.wish || sleep.has(b.id)) continue
    const length = Math.round(bookPages(b))
    if (length < QUARTER_MIN) continue
    for (const r of readProgress(b)) {
      if (r.day < QUARTER_FROM || r.finished) continue
      const passed = QUARTERS.filter((q) => r.before < q / 100 && r.after >= q / 100).at(-1)
      if (passed) out.push({ day: r.day, bookId: b.id, title: b.title, pages: length, lastOfSeries: false, quarter: passed })
    }
  }
  return out
}

/**
 * Her next chance to check out by a quarter mark (Hanna, 4 December 2026): of the books she is
 * reading (not sleep reads), the mark that is the fewest pages away. Null when none has one left.
 */
export function nextQuarter(books: readonly Book[]): { bookId: string; title: string; quarter: Quarter; page: number; away: number } | null {
  const sleep = sleepReadIds(books as Book[])
  let best: ReturnType<typeof nextQuarter> = null
  for (const b of books) {
    if (b.wish || b.status !== 'reading' || sleep.has(b.id)) continue
    const length = bookPages(b)
    if (Math.round(length) < QUARTER_MIN) continue
    const at = Math.min(1, Math.max(0, b.progress ?? 0))
    const q = QUARTERS.find((x) => x / 100 > at)
    if (!q) continue
    const page = Math.ceil((length * q) / 100)
    const away = Math.max(1, page - Math.round(length * at))
    if (!best || away < best.away) best = { bookId: b.id, title: b.title, quarter: q, page, away }
  }
  return best
}

export const WINDOW = 28
export const USUAL_MIN = 10
export const USUAL_NONE = 30

function window(byDay: DartsPages, day: string) {
  let pages = 0
  let days = 0
  for (let i = 1; i <= WINDOW; i++) {
    const d = byDay[addDays(day, -i)]
    const p = (d?.pages ?? 0) + (d?.podcast ?? 0)
    if (p > 0) {
      pages += p
      days++
    }
  }
  return { pages, days }
}

/**
 * Her usual reading day before `day` (D-0116 §2): darts pages per reading day over the 28 days
 * before, at least 10; 30 when she read nothing in them.
 */
export function usualReadingDay(byDay: DartsPages, day: string): number {
  const { pages, days } = window(byDay, day)
  if (!days) return USUAL_NONE
  return Math.max(USUAL_MIN, pages / days)
}

/**
 * Her usual calendar day before `day` (D-0116 §2): darts pages per calendar day over the same 28
 * days; The Bookworm reads this (times its factor) every day. With nothing read in them it falls
 * back like the reading day (30), and it is never below 10, so The Bookworm keeps reading while
 * she is away (D-0116 §4).
 */
export function usualCalendarDay(byDay: DartsPages, day: string): number {
  const { pages, days } = window(byDay, day)
  if (!days) return USUAL_NONE
  return Math.max(USUAL_MIN, pages / WINDOW)
}

/**
 * Pages left in a book (T-0150 Design §7): its pages minus her current page; a listen-only book
 * uses the app's estimate (a minute is a page). Whole pages; null when it has no length.
 */
export function pagesLeft(b: Book): number | null {
  const length = bookPages(b)
  if (!length) return null
  return Math.max(0, Math.round(length * (1 - Math.min(1, Math.max(0, b.progress ?? 0)))))
}

/**
 * Tournament pages (Hanna, 12 December 2026): sleep reads and podcast listening count in every
 * tournament game too (knock-outs, Premier League, Players Championship, World Cup), for the whole
 * season, as they are: never doubled on a darts night and never boosted by the genre of the night.
 * `byDay` must hold the sleep reads (`dartsPagesByDay` with `sleep: true`).
 * (T-0199, #359.)
 */
export function withSleepAndPodcast(byDay: DartsPages, podcast: Record<string, number> = {}): DartsPages {
  const out: DartsPages = {}
  for (const [day, d] of Object.entries(withPodcastPages(byDay, podcast))) {
    const extra = (d.sleep ?? 0) + (d.podcast ?? 0)
    out[day] = extra ? { ...d, pages: d.pages + extra } : d
  }
  return out
}

/** Her darts pages with her podcast pages per day added (Hanna, 5 December 2026; see podcasts/listening.ts). */
export function withPodcastPages(byDay: DartsPages, podcast: Record<string, number>): DartsPages {
  if (!Object.keys(podcast).length) return byDay
  const out: DartsPages = { ...byDay }
  for (const [day, pages] of Object.entries(podcast)) if (pages > 0) out[day] = { ...(out[day] ?? { pages: 0, books: {} }), podcast: pages }
  return out
}
