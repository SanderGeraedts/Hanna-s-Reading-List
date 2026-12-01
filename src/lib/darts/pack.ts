import type { Book } from '../library'
import { thicknessPages } from '../listening'

/**
 * The darts challenge pack (T-0151) on the Challenges page: six ready-made
 * challenges worked out from her books, each done once per year with the day.
 * Nothing saved; sleep reads never count; no coins (D-0116 §10).
 */

export interface PackChallenge {
  id: 'double-top' | 'robin-hood' | 'madhouse' | 'bed-and-breakfast' | 'big-fish' | 'maximum'
  name: string
  rule: string
  /** the day it was done this year */
  on?: string
}

export const PACK: ReadonlyArray<Omit<PackChallenge, 'on'>> = [
  { id: 'double-top', name: 'Double Top', rule: 'Finish 2 books in one weekend' },
  { id: 'robin-hood', name: 'Robin Hood', rule: 'Finish 2 books on the same day' },
  { id: 'madhouse', name: 'Madhouse', rule: 'Finish a book on a day you read 2 pages or fewer of it' },
  { id: 'bed-and-breakfast', name: 'Bed and Breakfast', rule: 'Read exactly 26 pages in a day' },
  { id: 'big-fish', name: 'Big Fish', rule: 'Win a leg with a book of 170+ pages' },
  { id: 'maximum', name: 'Maximum', rule: 'Read 3 × your usual day' },
]

export interface PackInput {
  books: readonly Book[]
  sleep: ReadonlySet<string>
  year: number
  /** the first day that counts (the kick-off day) */
  from: string
  /** the last day that counts (today) */
  upTo: string
  /** darts pages on a day (sleep reads already left out) */
  pagesOn: (day: string) => number
  /** her usual reading day before that day */
  usualOn: (day: string) => number
  /** legs she won: the day and the checkout book's pages */
  checkouts: ReadonlyArray<{ day: string; pages: number }>
}

const DAY = 86_400_000
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`)
const toDay = (t: number) => new Date(t).toISOString().slice(0, 10)
/** The Saturday of a weekend day, or undefined on a weekday. */
function weekendOf(day: string): string | undefined {
  const wd = new Date(toTime(day)).getUTCDay()
  return wd === 6 ? day : wd === 0 ? toDay(toTime(day) - DAY) : undefined
}

export function dartsPack(input: PackInput): PackChallenge[] {
  const { books, sleep, year, upTo, pagesOn, usualOn, checkouts } = input
  const from = input.from > `${year}-01-01` ? input.from : `${year}-01-01`
  const end = upTo < `${year}-12-31` ? upTo : `${year}-12-31`
  const inRange = (d: string) => d >= from && d <= end

  const finishes: Array<{ day: string; book: Book }> = []
  for (const b of books) {
    if (sleep.has(b.id)) continue
    for (const day of b.finished ?? []) if (inRange(day)) finishes.push({ day, book: b })
  }
  finishes.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.book.id < b.book.id ? -1 : 1))

  const done = new Map<PackChallenge['id'], string>()
  const mark = (id: PackChallenge['id'], day: string) => {
    if (!done.has(id) || day < done.get(id)!) done.set(id, day)
  }

  const perDay = new Map<string, number>()
  const perWeekend = new Map<string, number>()
  for (const f of finishes) {
    const n = (perDay.get(f.day) ?? 0) + 1
    perDay.set(f.day, n)
    if (n === 2) mark('robin-hood', f.day)
    const we = weekendOf(f.day)
    if (we) {
      const m = (perWeekend.get(we) ?? 0) + 1
      perWeekend.set(we, m)
      if (m === 2) mark('double-top', f.day)
    }
    const log = f.book.readingLog
    if (log && Object.keys(log).length > 0) {
      const read = (log[f.day] ?? 0) * (thicknessPages(f.book) ?? 0)
      if (read <= 2) mark('madhouse', f.day)
    }
  }

  for (const c of checkouts) if (inRange(c.day) && c.pages >= 170) mark('big-fish', c.day)

  for (let t = toTime(from); t <= toTime(end); t += DAY) {
    const day = toDay(t)
    const pages = Math.round(pagesOn(day))
    if (pages <= 0) continue
    if (pages === 26) mark('bed-and-breakfast', day)
    if (pages >= 3 * usualOn(day)) mark('maximum', day)
  }

  return PACK.map((c) => ({ ...c, on: done.get(c.id) }))
}
