import type { Book } from './library'
import { localDay } from './library'
import { formatDuration, listenedText } from './listening'
import { amountUnit } from './readingLog'
import { cleanReleaseDate } from './upcoming'

/**
 * The Calendar page: books coming out, a month's summary and the year's
 * reading days. What was read, started and finished each day comes from
 * dayEntries (readingLog.ts), like the dashboard calendar.
 */

export interface Release {
  book: Book
  /** how exactly the release is known */
  precision: 'day' | 'month' | 'year'
  /** yyyy-mm-dd, yyyy-mm or yyyy */
  when: string
}

/**
 * When a book still comes out, if it does: an exact day (from Storytel or the
 * publication date), or only a month or a year. Books out before today are
 * left out; a year-only date counts only for a year still to come.
 */
export function releaseOf(b: Book, today = localDay()): Release | undefined {
  const published = b.published?.trim() ?? ''
  const exact = cleanReleaseDate(b.releaseDate) ?? (/^\d{4}-\d{2}-\d{2}$/.test(published) ? published : undefined)
  if (exact) return exact >= today ? { book: b, precision: 'day', when: exact } : undefined
  if (/^\d{4}-\d{2}$/.test(published)) {
    return published >= today.slice(0, 7) ? { book: b, precision: 'month', when: published } : undefined
  }
  const year = /^\d{4}$/.test(published) ? Number(published) : b.year
  if (year && year > Number(today.slice(0, 4))) return { book: b, precision: 'year', when: String(year) }
  return undefined
}

export interface MonthReleases {
  /** day of the month → books coming out that day */
  byDay: Map<number, Book[]>
  /** above the grid: books known to come out this month, or (in January) this year */
  vague: Array<{ book: Book; text: string }>
}

export function monthReleases(books: Book[], year: number, month: number, today = localDay()): MonthReleases {
  const key = `${year}-${String(month).padStart(2, '0')}`
  const byDay = new Map<number, Book[]>()
  const vague: MonthReleases['vague'] = []
  for (const b of books) {
    const r = releaseOf(b, today)
    if (!r) continue
    if (r.precision === 'day' && r.when.startsWith(`${key}-`)) {
      const d = Number(r.when.slice(8, 10))
      byDay.set(d, [...(byDay.get(d) ?? []), b])
    } else if (r.precision === 'month' && r.when === key) {
      vague.push({ book: b, text: 'coming this month' })
    } else if (r.precision === 'year' && month === 1 && r.when === String(year)) {
      vague.push({ book: b, text: `sometime in ${year}` })
    }
  }
  return { byDay, vague }
}

export interface MonthSummary {
  finished: number
  pages: number
  minutes: number
  /** days with any reading or listening in the log */
  days: number
}

/** A month in numbers, from the finishes and the reading log; sleep reads count too. */
export function monthSummary(books: Book[], year: number, month: number, kept?: ReadonlySet<string>): MonthSummary {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  // a kept day (T-0143, D-0110) is a reading day, with no pages or minutes
  const days = new Set([...(kept ?? [])].filter((d) => d.startsWith(prefix)))
  let finished = 0
  let pages = 0
  let minutes = 0
  for (const b of books) {
    finished += (b.finished ?? []).filter((d) => d.startsWith(prefix)).length
    const unit = amountUnit(b)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!day.startsWith(prefix) || !(amount > 0)) continue
      days.add(day)
      if (unit === 'pages') pages += amount * b.pages!
      else if (unit === 'time') minutes += amount * b.minutes!
    }
  }
  return { finished, pages: Math.round(pages), minutes: Math.round(minutes), days: days.size }
}

/**
 * How much was read each day of a year, as a level from 1 (a little) to 4
 * (a lot), for the dots of the year view. A minute of listening counts as a
 * page, as on the shelf; a book without a length counts as a little.
 */
export function yearLevels(books: Book[], year: number, kept?: ReadonlySet<string>): Map<string, number> {
  const amount = new Map<string, number>()
  // a kept day (T-0143, D-0110): read, the lowest level
  for (const day of kept ?? []) if (day.startsWith(`${year}-`)) amount.set(day, 0)
  for (const b of books) {
    const size = b.pages || b.minutes || 0
    for (const [day, part] of Object.entries(b.readingLog ?? {})) {
      if (!day.startsWith(`${year}-`) || !(part > 0)) continue
      amount.set(day, (amount.get(day) ?? 0) + (size ? part * size : 5))
    }
  }
  const out = new Map<string, number>()
  for (const [day, n] of amount) out.set(day, n < 15 ? 1 : n < 40 ? 2 : n < 90 ? 3 : 4)
  return out
}

/** "6 books finished · 1,840 pages · 12 h listened · 21 reading days", leaving out what's zero. */
export function summaryText(s: MonthSummary): string {
  const parts = [
    s.finished > 0 && `${s.finished} ${s.finished === 1 ? 'book' : 'books'} finished`,
    s.pages > 0 && `${s.pages.toLocaleString('en-GB')} pages`,
    s.minutes > 0 && listenedText(s.minutes),
    `${s.days} reading ${s.days === 1 ? 'day' : 'days'}`,
  ].filter((p): p is string => !!p)
  return parts.join(' · ')
}

// ---- the week view (Hanna, 3 December 2026, TODO LIST part 3, item 11) ----------------------------

/** The Calendar page's view: a month, a week or the year. Remembered on this device. */
export type CalendarMode = 'month' | 'week' | 'year'

export const CALENDAR_MODE_KEY = 'hannas-reading-list:calendar-mode'

/** The view she last picked on this device; a month when nothing (or nonsense) is kept. */
export function readCalendarMode(): CalendarMode {
  try {
    const v = localStorage.getItem(CALENDAR_MODE_KEY)
    return v === 'week' || v === 'year' ? v : 'month'
  } catch {
    return 'month'
  }
}

export function writeCalendarMode(mode: CalendarMode) {
  try {
    if (mode === 'month') localStorage.removeItem(CALENDAR_MODE_KEY)
    else localStorage.setItem(CALENDAR_MODE_KEY, mode)
  } catch {
    /* storage blocked: the view holds for this visit only */
  }
}

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY

/** `day` (yyyy-mm-dd) moved by `n` days. */
export const shiftDay = (day: string, n: number) => new Date((dayNumber(day) + n) * MS_DAY).toISOString().slice(0, 10)

/** The seven days (Monday to Sunday) of the week `day` is in. */
export function weekDays(day: string): string[] {
  const weekday = (new Date(dayNumber(day) * MS_DAY).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => shiftDay(day, i - weekday))
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "30 November – 6 December 2026", "7 – 13 December 2026", "29 December 2026 – 4 January 2027". */
export function weekLabel(days: readonly string[]): string {
  const part = (d: string) => ({ day: Number(d.slice(8, 10)), month: MONTHS[Number(d.slice(5, 7)) - 1], year: d.slice(0, 4) })
  const x = part(days[0])
  const y = part(days[days.length - 1])
  if (x.year !== y.year) return `${x.day} ${x.month} ${x.year} – ${y.day} ${y.month} ${y.year}`
  if (x.month !== y.month) return `${x.day} ${x.month} – ${y.day} ${y.month} ${y.year}`
  return `${x.day} – ${y.day} ${y.month} ${y.year}`
}

/**
 * Pages and minutes read on one day, for the week view. Sleep reads show as a moon, not as pages
 * or time, like the morning strip and Your week.
 */
export function dayAmounts(books: readonly Book[], day: string, sleep: ReadonlySet<string> = new Set()): { pages: number; minutes: number } {
  let pages = 0
  let minutes = 0
  for (const b of books) {
    const amount = b.readingLog?.[day] ?? 0
    if (!(amount > 0) || sleep.has(b.id)) continue
    const unit = amountUnit(b)
    if (unit === 'pages') pages += amount * b.pages!
    else if (unit === 'time') minutes += amount * b.minutes!
  }
  return { pages: Math.round(pages), minutes: Math.round(minutes) }
}

/** "42 pages · 1 h 20 min listened", or '' on a day with none. */
export function amountsText({ pages, minutes }: { pages: number; minutes: number }): string {
  return [pages > 0 && `${pages} ${pages === 1 ? 'page' : 'pages'}`, minutes > 0 && `${formatDuration(minutes)} listened`]
    .filter((p): p is string => !!p)
    .join(' · ')
}

/** The exactly-known releases on the days of a week (which may span two months), by day. */
export function weekReleases(books: readonly Book[], days: readonly string[], today = localDay()): Map<string, Book[]> {
  const out = new Map<string, Book[]>()
  const inWeek = new Set(days)
  for (const b of books) {
    const r = releaseOf(b, today)
    if (r?.precision === 'day' && inWeek.has(r.when)) out.set(r.when, [...(out.get(r.when) ?? []), b])
  }
  return out
}
