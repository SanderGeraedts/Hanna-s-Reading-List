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
}

/** `yyyy-mm-dd` → that day's darts pages; days without darts pages are left out. */
export type DartsPages = Record<string, DartsDay>

/** A finish that can check out a leg: a book (not a sleep read) finished on a day. */
export interface DartsFinish {
  day: string
  bookId: string
  title: string
  /** the book's length in darts pages (minutes for a listen-only book) */
  pages: number
  /** the last book of a series of 2+ books on her shelf: a bullseye finish (D-0116 §6) */
  lastOfSeries: boolean
}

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

/** The finishes that can check out a leg: every finish day of every book but sleep reads, oldest first. */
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
    if (sleep.has(b.id) || b.wish) continue
    for (const day of new Set(b.finished ?? []))
      out.push({ day, bookId: b.id, title: b.title, pages: Math.round(bookPages(b)), lastOfSeries: last.has(b.id) })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day))
}

export const WINDOW = 28
export const USUAL_MIN = 10
export const USUAL_NONE = 30

function window(byDay: DartsPages, day: string) {
  let pages = 0
  let days = 0
  for (let i = 1; i <= WINDOW; i++) {
    const p = byDay[addDays(day, -i)]?.pages ?? 0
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
