import type { Book } from './library'
import { localDay } from './library'
import { MINUTES_PER_PAGE } from './listening'
import { amountUnit } from './readingLog'
import { RECORDS_FROM, bookPages, personalRecords } from './personalRecords'
import type { PersonalRecords } from './personalRecords'
import { periodStats } from './stats'
import { allSeries, splitCompleted } from './seriesPage'
import type { SeriesRow } from './seriesPage'
import { statsPeriod } from './yearCompare'
import type { StatsYear } from './yearCompare'

/**
 * The new numbers on the Stats page (T-0241, Hanna's grill of 18 Dec 2026): book lengths, pace,
 * the all-time records with her series, and the records a year beat for the ▶ Play story. All
 * worked out from her books; nothing is saved.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pad = (n: number) => String(n).padStart(2, '0')
const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000
const inSpan = (day: string, span: StatsYear) => span === 'all' || day.startsWith(`${span}-`)

/** "March 2026" for a yyyy-mm or yyyy-mm-dd. */
export const monthYear = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`

// ---- book lengths ----------------------------------------------------------

/** Short is under this many pages, long from LONG on (the Design). */
export const SHORT_UNDER = 250
export const LONG_FROM = 450

export interface BookLengths {
  short: number
  medium: number
  long: number
  /** finished books with a length, the ones counted */
  counted: number
  /** finished books without a page count, left out */
  unknown: number
  /** average pages, rounded; 0 with nothing counted */
  average: number
  thickest?: { book: Book; pages: number }
}

/** Finished books in the span by `bookPages` (listens by the estimate); books with no length left out. */
export function bookLengths(books: Book[], span: StatsYear): BookLengths {
  const out: BookLengths = { short: 0, medium: 0, long: 0, counted: 0, unknown: 0, average: 0 }
  let total = 0
  for (const b of periodStats(books, statsPeriod(span)).list) {
    const pages = bookPages(b)
    if (!(pages > 0)) {
      out.unknown++
      continue
    }
    out.counted++
    total += pages
    if (pages < SHORT_UNDER) out.short++
    else if (pages < LONG_FROM) out.medium++
    else out.long++
    if (!out.thickest || pages > out.thickest.pages) out.thickest = { book: b, pages }
  }
  out.average = out.counted ? Math.round(total / out.counted) : 0
  return out
}

// ---- pace -------------------------------------------------------------------

/** Pages read on each day of the reading log, listening by the estimate, all books together. */
export function pagesByDay(books: readonly Book[]): Map<string, number> {
  const perDay = new Map<string, number>()
  for (const b of books)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!(amount > 0)) continue
      const unit = amountUnit(b)
      const p = unit === 'time' ? (amount * b.minutes!) / MINUTES_PER_PAGE : unit === 'pages' ? amount * b.pages! : 0
      // a day with reading but no length (a percentage) still is a reading day
      perDay.set(day, (perDay.get(day) ?? 0) + (p > 0 ? p : 0))
    }
  return perDay
}

/** The days from the start of a book to its finish, 1 = the same day; each finish with a known start. */
export function bookDays(books: readonly Book[], span: StatsYear): number[] {
  const out: number[] = []
  for (const b of books) {
    const starts = [...(b.started ?? [])].sort()
    const logged = Object.keys(b.readingLog ?? {})
      .filter((d) => (b.readingLog![d] ?? 0) > 0)
      .sort()
    for (const end of b.finished ?? []) {
      if (!inSpan(end, span)) continue
      const start = starts.filter((s) => s <= end).at(-1) ?? logged.find((d) => d <= end)
      if (!start) continue
      out.push(Math.round(dayNumber(end) - dayNumber(start)) + 1)
    }
  }
  return out
}

export const median = (values: number[]): number | undefined => {
  if (values.length === 0) return undefined
  const v = [...values].sort((a, b) => a - b)
  const mid = Math.floor(v.length / 2)
  return v.length % 2 ? v[mid] : Math.round((v[mid - 1] + v[mid]) / 2)
}

export interface Pace {
  /** days with reading in the span */
  readingDays: number
  pages: number
  /** pages on a reading day, rounded */
  perReadingDay: number
  /** pages a calendar day so far in the span, rounded */
  perDay: number
  /** median days a book takes, with two or more known starts */
  bookDays?: number
  /** finishes in the span with a known start */
  timedBooks: number
  /** the current year only: pages a day this month so far, and all of last month */
  month?: { now: number; last: number; lastName: string }
  /** All years: pages on a reading day, per year, newest first */
  years?: Array<{ year: number; perReadingDay: number }>
}

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

export function pace(books: Book[], span: StatsYear, today = localDay()): Pace {
  const perDay = pagesByDay(books)
  const days = [...perDay.keys()].filter((d) => inSpan(d, span) && d <= today).sort()
  const pages = days.reduce((sum, d) => sum + (perDay.get(d) ?? 0), 0)
  const thisYear = Number(today.slice(0, 4))
  // calendar days so far: a past year in full, this year up to today, all years since the first reading day
  let calendar = 0
  if (span === 'all') calendar = days.length ? dayNumber(today) - dayNumber(days[0]) + 1 : 0
  else if (span === thisYear) calendar = dayNumber(today) - dayNumber(`${span}-01-01`) + 1
  else if (span < thisYear) calendar = dayNumber(`${span + 1}-01-01`) - dayNumber(`${span}-01-01`)
  const timed = bookDays(books, span)
  const out: Pace = {
    readingDays: days.length,
    pages: Math.round(pages),
    perReadingDay: days.length ? Math.round(pages / days.length) : 0,
    perDay: calendar > 0 ? Math.round(pages / calendar) : 0,
    timedBooks: timed.length,
    ...(timed.length >= 2 && { bookDays: median(timed) }),
  }
  if (span === thisYear) {
    const month = Number(today.slice(5, 7))
    const sum = (prefix: string) => [...perDay].reduce((s, [d, p]) => (d.startsWith(prefix) && d <= today ? s + p : s), 0)
    const last = month === 1 ? { year: thisYear - 1, month: 12 } : { year: thisYear, month: month - 1 }
    out.month = {
      now: Math.round(sum(`${thisYear}-${pad(month)}-`) / Number(today.slice(8, 10))),
      last: Math.round(sum(`${last.year}-${pad(last.month)}-`) / daysIn(last.year, last.month)),
      lastName: MONTHS[last.month - 1],
    }
  }
  if (span === 'all') {
    const byYear = new Map<number, { pages: number; days: number }>()
    for (const d of days) {
      const y = Number(d.slice(0, 4))
      const e = byYear.get(y) ?? { pages: 0, days: 0 }
      e.pages += perDay.get(d) ?? 0
      e.days++
      byYear.set(y, e)
    }
    out.years = [...byYear]
      .sort((a, b) => b[0] - a[0])
      .map(([year, e]) => ({ year, perReadingDay: Math.round(e.pages / e.days) }))
  }
  return out
}

// ---- records ------------------------------------------------------------------

export interface SeriesRecords {
  /** completed series */
  finished: number
  /** the last day she finished a book of the latest completed series */
  finishedOn?: string
  /** the completed series with the most books, else the one with the most books read */
  longest?: { name: string; books: number; completed: boolean; lastRead: string }
}

export function seriesRecords(books: Book[], rows: SeriesRow[] = allSeries(books)): SeriesRecords {
  const { completed } = splitCompleted(rows)
  const out: SeriesRecords = { finished: completed.length }
  const dated = completed.map((r) => r.lastRead).filter(Boolean).sort()
  if (dated.length) out.finishedOn = dated.at(-1)
  const best = [...completed].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))[0]
  if (best) out.longest = { name: best.name, books: best.total, completed: true, lastRead: best.lastRead }
  else {
    const most = rows.filter((r) => r.read > 0).sort((a, b) => b.read - a.read || a.name.localeCompare(b.name))[0]
    if (most) out.longest = { name: most.name, books: most.read, completed: false, lastRead: most.lastRead }
  }
  return out
}

export interface AllTimeRecords {
  personal: PersonalRecords
  series: SeriesRecords
  /** the records set in the current calendar year ("New this year") */
  newThisYear: Set<RecordKey>
}

export type RecordKey = 'longest' | 'fastest' | 'streak' | 'booksMonth' | 'pagesDay' | 'seriesFinished' | 'longestSeries'

export function allTimeRecords(books: Book[], now = new Date(), kept?: ReadonlySet<string>): AllTimeRecords {
  const personal = personalRecords(books, now, kept)
  const series = seriesRecords(books)
  // "New this year" means what the ▶ Play story's New records slide means (UX review, 19 Dec 2026):
  // a record this year beat the one held at the end of last year; her first year has none
  return { personal, series, newThisYear: beatenRecords(books, now.getFullYear(), personal, kept) }
}

/**
 * The records `year` beat: each compared with the record held at the end of the year before.
 * `after` is the records as they stand (default: at the end of `year`). Series finished: this
 * year's completed series outnumber every earlier year's; Longest series read: completed this year
 * with more books than any series completed before it. Like the other records, a series counts only
 * when completed on or after RECORDS_FROM (T-0241 tester send-back), so 2026 has nothing to beat.
 */
export function beatenRecords(books: Book[], year: number, after?: PersonalRecords, kept?: ReadonlySet<string>): Set<RecordKey> {
  const before = personalRecords(booksUpTo(books, `${year - 1}-12-31`), new Date(year - 1, 11, 31, 12), kept)
  const now = after ?? personalRecords(booksUpTo(books, `${year}-12-31`), new Date(year, 11, 31, 12), kept)
  const out = new Set<RecordKey>()
  if (before.longest && now.longest && now.longest.pages > before.longest.pages) out.add('longest')
  if (before.fastest && now.fastest && now.fastest.days < before.fastest.days) out.add('fastest')
  if (before.streak && now.streak && now.streak > before.streak) out.add('streak')
  if (before.booksMonth && now.booksMonth && now.booksMonth.books > before.booksMonth.books) out.add('booksMonth')
  if (before.pagesDay && now.pagesDay && now.pagesDay.pages > before.pagesDay.pages) out.add('pagesDay')
  const completed = splitCompleted(allSeries(books)).completed.filter((r) => r.lastRead && r.lastRead >= RECORDS_FROM)
  const perYear = new Map<number, number>()
  for (const r of completed) perYear.set(Number(r.lastRead.slice(0, 4)), (perYear.get(Number(r.lastRead.slice(0, 4))) ?? 0) + 1)
  const earlier = Math.max(0, ...[...perYear].filter(([y]) => y < year).map(([, n]) => n))
  if (earlier > 0 && (perYear.get(year) ?? 0) > earlier) out.add('seriesFinished')
  const longestBefore = Math.max(0, ...completed.filter((r) => Number(r.lastRead.slice(0, 4)) < year).map((r) => r.total))
  const longestNow = Math.max(0, ...completed.filter((r) => r.lastRead.startsWith(`${year}-`)).map((r) => r.total))
  if (longestBefore > 0 && longestNow > longestBefore) out.add('longestSeries')
  return out
}

/** Her shelf as it stood at the end of a day: reading, starts and finishes after it left out. */
export function booksUpTo(books: readonly Book[], day: string): Book[] {
  return books.map((b) => {
    const log = b.readingLog && Object.fromEntries(Object.entries(b.readingLog).filter(([d]) => d <= day))
    const finished = b.finished?.filter((d) => d <= day)
    return {
      ...b,
      ...(log && { readingLog: log }),
      ...(b.started && { started: b.started.filter((d) => d <= day) }),
      ...(finished && { finished, readCount: Math.min(b.readCount ?? finished.length, finished.length) }),
    }
  })
}

export function yearNewRecords(books: Book[], year: number, kept?: ReadonlySet<string>): Array<[string, string]> {
  const after = personalRecords(booksUpTo(books, `${year}-12-31`), new Date(year, 11, 31, 12), kept)
  const beaten = beatenRecords(books, year, after, kept)
  const fmt = (n: number) => n.toLocaleString('en-GB')
  const rows: Array<[string, string]> = []
  if (beaten.has('longest') && after.longest) rows.push(['Longest book', `${after.longest.book.title}, ${fmt(after.longest.pages)} pages`])
  if (beaten.has('fastest') && after.fastest)
    rows.push(['Fastest read', `${after.fastest.book.title}, ${after.fastest.days === 1 ? 'one day' : `${after.fastest.days} days`}`])
  if (beaten.has('streak') && after.streak) rows.push(['Longest streak', `${after.streak} days`])
  if (beaten.has('booksMonth') && after.booksMonth)
    rows.push(['Best month', `${MONTHS[Number(after.booksMonth.month.slice(5, 7)) - 1]}, ${after.booksMonth.books} books`])
  if (beaten.has('pagesDay') && after.pagesDay) rows.push(['Most pages in a day', fmt(after.pagesDay.pages)])
  if (beaten.has('seriesFinished')) {
    const now = splitCompleted(allSeries(books)).completed.filter((r) => r.lastRead.startsWith(`${year}-`)).length
    rows.push(['Series finished', `${now} (new best)`])
  }
  return rows.slice(0, 4)
}
