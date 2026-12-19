import type { Book } from './library'
import { MINUTES_PER_PAGE, listenOnly } from './listening'
import { amountUnit } from './readingLog'
import { readingDays } from './keptDays'
import { allFinishes } from './stats'

/**
 * Personal records (Hanna, 29 November 2026): most pages in a day, longest streak, most books in a
 * month, fastest book and longest book, of all time. Listening counts as pages by the estimate.
 * A record that goes up gets a small "New record!" moment; what this device last saw is kept on
 * this device only (newRecords), never synced.
 *
 * They count from RECORDS_FROM (Hanna, 2 December 2026): the day she started the app filled in
 * a whole backlog at once, so records before it were not real. Reading days, finishes, starts and
 * the longest book all count from that day on.
 */

export interface PersonalRecords {
  pagesDay?: { day: string; pages: number }
  streak?: number
  /** the last day of that streak (T-0241: "set in March 2026") */
  streakEnd?: string
  booksMonth?: { month: string; books: number }
  /** the quickest from first start to finish, in days (1 = the same day); `day`: its finish */
  fastest?: { book: Book; days: number; day?: string }
  /** `day`: its first finish since RECORDS_FROM (T-0241) */
  longest?: { book: Book; pages: number; day?: string }
}

/** records count from this day on (Hanna, 2 December 2026) */
export const RECORDS_FROM = '2026-12-02'
const localKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000

/** A book's length in pages, a listen by the estimate. */
export const bookPages = (b: Book) => (listenOnly(b) && b.minutes ? Math.round(b.minutes / MINUTES_PER_PAGE) : (b.pages ?? (b.minutes ? Math.round(b.minutes / MINUTES_PER_PAGE) : 0)))

export function personalRecords(books: Book[], now = new Date(), kept?: ReadonlySet<string>): PersonalRecords {
  const out: PersonalRecords = {}
  // pages per day
  const perDay = new Map<string, number>()
  for (const b of books)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!(amount > 0) || day < RECORDS_FROM) continue
      const unit = amountUnit(b)
      const p = unit === 'time' ? (amount * b.minutes!) / MINUTES_PER_PAGE : unit === 'pages' ? amount * b.pages! : 0
      if (p > 0) perDay.set(day, (perDay.get(day) ?? 0) + p)
    }
  for (const [day, p] of perDay) {
    const pages = Math.round(p)
    if (!out.pagesDay || pages > out.pagesDay.pages || (pages === out.pagesDay.pages && day < out.pagesDay.day)) out.pagesDay = { day, pages }
  }
  // the longest run of reading days since RECORDS_FROM (kept days count too, T-0143)
  let best = 0
  let run = 0
  let prev: number | null = null
  let bestEnd = ''
  for (const day of [...readingDays(books, kept)].filter((d) => d >= RECORDS_FROM && d <= localKey(now)).sort()) {
    const n = dayNumber(day)
    run = prev !== null && n === prev + 1 ? run + 1 : n === prev ? run : 1
    if (run > best) bestEnd = day
    best = Math.max(best, run)
    prev = n
  }
  if (best > 0) {
    out.streak = best
    out.streakEnd = bestEnd
  }
  // books per month
  const perMonth = new Map<string, Set<string>>()
  for (const f of allFinishes(books)) if (f.day && f.day >= RECORDS_FROM) perMonth.set(f.day.slice(0, 7), (perMonth.get(f.day.slice(0, 7)) ?? new Set()).add(f.book.id))
  for (const [month, ids] of perMonth)
    if (!out.booksMonth || ids.size > out.booksMonth.books || (ids.size === out.booksMonth.books && month < out.booksMonth.month)) out.booksMonth = { month, books: ids.size }
  // fastest and longest
  for (const b of books) {
    const starts = [...(b.started ?? [])].sort()
    for (const end of b.finished ?? []) {
      const start = starts.filter((s) => s <= end).at(-1)
      if (!start || start < RECORDS_FROM) continue
      const days = Math.round(dayNumber(end) - dayNumber(start)) + 1
      if (!out.fastest || days < out.fastest.days) out.fastest = { book: b, days, day: end }
    }
    const since = [...(b.finished ?? [])].filter((d) => d >= RECORDS_FROM).sort()[0]
    if (since) {
      const pages = bookPages(b)
      if (pages > 0 && (!out.longest || pages > out.longest.pages)) out.longest = { book: b, pages, day: since }
    }
  }
  return out
}

/** The records as numbers, to spot one that went up. Fastest counts the other way: fewer days is better. */
export type RecordMarks = Partial<Record<'pagesDay' | 'streak' | 'booksMonth' | 'fastest' | 'longest', number>>

export const marksOf = (r: PersonalRecords): RecordMarks => ({
  ...(r.pagesDay && { pagesDay: r.pagesDay.pages }),
  ...(r.streak && { streak: r.streak }),
  ...(r.booksMonth && { booksMonth: r.booksMonth.books }),
  ...(r.fastest && { fastest: r.fastest.days }),
  ...(r.longest && { longest: r.longest.pages }),
})

/**
 * The records that went up since `seen` (what this device showed last), as short lines. The first
 * time (nothing seen yet) none are new: everything she had before is just her records.
 */
export function newRecords(r: PersonalRecords, seen: RecordMarks | null): string[] {
  if (!seen) return []
  const lines: string[] = []
  if (r.pagesDay && r.pagesDay.pages > (seen.pagesDay ?? 0)) lines.push(`${r.pagesDay.pages.toLocaleString('en-GB')} pages in one day!`)
  if (r.streak && r.streak > (seen.streak ?? 0)) lines.push(`${r.streak} days of reading in a row!`)
  if (r.booksMonth && r.booksMonth.books > (seen.booksMonth ?? 0)) lines.push(`${r.booksMonth.books} books in one month!`)
  if (r.fastest && seen.fastest !== undefined && r.fastest.days < seen.fastest) lines.push(`${r.fastest.book.title} in ${r.fastest.days === 1 ? 'one day' : `${r.fastest.days} days`}!`)
  if (r.longest && r.longest.pages > (seen.longest ?? 0)) lines.push(`your longest book yet: ${r.longest.book.title}!`)
  return lines
}
