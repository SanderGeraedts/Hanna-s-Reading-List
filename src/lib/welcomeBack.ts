import type { Book } from './library'
import { localDay } from './library'
import { listenOnly, listenText } from './listening'
import { leftText } from './reminder'
import { sleepReadIds } from './sleepSeries'
import { notOutYet } from './upcoming'
import { shelfBooks } from './wishlist'
import { onThePile } from './someday'
import { bookMinutes } from './creatures/cookies'

/**
 * Welcome back (T-0137, D-0105 §6–10): after days without reading, a welcome and never a
 * telling-off. Worked out from her reading log and the date; nothing is saved here (the pet's
 * once-a-day wave flag lives in the browser, `waveKey`).
 *
 * A day with only a sleep read is a reading day, as for the streak (Hanna, 28 November 2026),
 * so a welcome day is always a day with a broken streak. A sleep read is never suggested.
 */

/** What the welcome says. Never a streak, a number of days, "missed", "again" or anything lost. */
export const WELCOME_TITLE = 'Welcome back 👋'
export const WELCOME_TEXT = 'Nice to see you.'
/** The short welcome as a line in Reading today, when there is no shelf pet to wave. */
export const WELCOME_LINE = '👋 Nice to see you'

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY

/**
 * The days without reading between the last day before `today` with any reading in a book's
 * log (a sleep read counts) and today: 0 when she read yesterday or has read today, null when
 * she has never read.
 */
export function missedDays(books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): number | null {
  let last = ''
  // a kept day (a removed book's reading day, T-0143, D-0110) counts like any other
  for (const day of kept ?? []) {
    if (day === today) return 0
    if (day < today && day > last) last = day
  }
  for (const b of books)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!(amount > 0)) continue
      if (day === today) return 0
      if (day < today && day > last) last = day
    }
  if (!last) return null
  return Math.max(0, dayNumber(today) - dayNumber(last) - 1)
}

export type Welcome = 'none' | 'short' | 'full'

/** 1 or 2 days without reading: the short welcome (the pet waves); 3 or more: the full welcome card. */
export function welcomeKind(books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): Welcome {
  const n = missedDays(books, today, kept)
  if (n === null || n === 0) return 'none'
  return n >= 3 ? 'full' : 'short'
}

export interface WelcomeBook {
  book: Book
  /** under the title: "38 pages left", or the length of a book not started: "190 pages" */
  line: string
}

/** What is left of a book, in minutes (pages × 1.5, or its listening time), to compare books. */
const minutesLeft = (b: Book) => (1 - Math.min(1, Math.max(0, b.progress ?? 0))) * bookMinutes(b)

const positive = (n: number | undefined) => (n && n > 0 ? n : undefined)

/** "190 pages" or "4 h 20 min": a book's length, or '' without one. */
export function lengthText(b: Book): string {
  const pages = positive(b.pages)
  const minutes = positive(b.minutes)
  if (minutes && (listenOnly(b) || !pages)) return listenText(minutes)
  if (pages) return pages === 1 ? '1 page' : `${pages} pages`
  return ''
}

/**
 * The easiest way back: the book she is reading (not paused, not a sleep read) with the least
 * left; else the shortest want-to-read book that is out, on her shelf (not a wish) and not a
 * sleep read (by pages, then minutes, books with no length last); else none.
 */
export function welcomeBook(library: readonly Book[], today = localDay()): WelcomeBook | null {
  const books = shelfBooks([...library])
  const sleep = sleepReadIds(books)
  const reading = books
    .filter((b) => b.status === 'reading' && !sleep.has(b.id) && (b.progress ?? 0) < 1)
    .sort((x, y) => minutesLeft(x) - minutesLeft(y) || x.title.localeCompare(y.title))[0]
  if (reading) return { book: reading, line: `${leftText(reading)} left` }
  const inf = Number.POSITIVE_INFINITY
  const want = books
    .filter((b) => onThePile(b) && !sleep.has(b.id) && !notOutYet(b, today))
    .sort(
      (x, y) =>
        (positive(x.pages) ?? inf) - (positive(y.pages) ?? inf) ||
        (positive(x.minutes) ?? inf) - (positive(y.minutes) ?? inf) ||
        x.title.localeCompare(y.title),
    )[0]
  if (want) return { book: want, line: lengthText(want) }
  return null
}
