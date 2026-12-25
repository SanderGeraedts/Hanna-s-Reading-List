import type { Book } from './library'
import { MONTH_NAMES } from './bedtime'

/**
 * Book birthdays on the Calendar (Hanna, 24 December 2026, T-0256): every day a book was finished
 * (`finished[]`) gets a small cupcake 1 and 6 months later and a big cake on each yearly
 * anniversary. A date the month doesn't have falls back to its last day (31 August + 1 month is
 * 30 September; 29 February's birthday is 28 February). Re-reads: each finish day counts. Worked
 * out from her books; nothing is saved.
 */

export type BirthdayKind = 'little' | 'big'

export interface BookBirthday {
  book: Book
  /** the finish day this birthday comes from (yyyy-mm-dd) */
  finished: string
  kind: BirthdayKind
  /** how long ago: 1 or 6 months for a cupcake, 12, 24 … for a cake */
  months: number
}

export const LITTLE_BIRTHDAY = { emoji: '🧁', name: 'Little book birthday' } as const
export const BIG_BIRTHDAY = { emoji: '🎂', name: 'Book birthday' } as const

const pad = (n: number) => String(n).padStart(2, '0')
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

/** `day` plus `months` months; a day past the month's end becomes its last day. */
export function addMonths(day: string, months: number): string {
  const m = DAY.exec(day)
  if (!m) return ''
  const total = Number(m[1]) * 12 + Number(m[2]) - 1 + months
  const y = Math.floor(total / 12)
  const mo = (total % 12) + 1
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  return `${y}-${pad(mo)}-${pad(Math.min(Number(m[3]), last))}`
}

/** Every book birthday from `from` to `to` (yyyy-mm-dd, both included), by day. */
export function bookBirthdaysBetween(books: readonly Book[], from: string, to: string): Map<string, BookBirthday[]> {
  const out = new Map<string, BookBirthday[]>()
  const add = (day: string, b: BookBirthday) => {
    if (day < from || day > to) return
    out.set(day, [...(out.get(day) ?? []), b])
  }
  const fromYear = Number(from.slice(0, 4))
  const toYear = Number(to.slice(0, 4))
  for (const book of books) {
    for (const finished of new Set(book.finished ?? [])) {
      if (!DAY.test(finished)) continue
      for (const months of [1, 6]) add(addMonths(finished, months), { book, finished, kind: 'little', months })
      const y = Number(finished.slice(0, 4))
      for (let n = Math.max(1, fromYear - y); n <= toYear - y; n++) add(addMonths(finished, 12 * n), { book, finished, kind: 'big', months: 12 * n })
    }
  }
  return out
}

/** The book birthdays on one day: the big cakes first. */
export function bookBirthdaysOn(books: readonly Book[], day: string): BookBirthday[] {
  return [...(bookBirthdaysBetween(books, day, day).get(day) ?? [])].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'big' ? -1 : 1))
}

/** The icons for the Calendar's days from `from` to `to`: one 🎂 and/or one 🧁 a day. */
export function bookBirthdayMarks(books: readonly Book[], from: string, to: string): Map<string, Array<{ emoji: string; name: string }>> {
  const out = new Map<string, Array<{ emoji: string; name: string }>>()
  for (const [day, list] of bookBirthdaysBetween(books, from, to)) {
    out.set(day, [...(list.some((b) => b.kind === 'big') ? [{ ...BIG_BIRTHDAY }] : []), ...(list.some((b) => b.kind === 'little') ? [{ ...LITTLE_BIRTHDAY }] : [])])
  }
  return out
}

/** The Calendar's marks with the book birthdays added after them, on the days `from`–`to`. */
export function withBookBirthdays<M extends { emoji: string; name: string }>(
  marks: ReadonlyMap<string, readonly M[]>,
  books: readonly Book[],
  from: string,
  to: string,
): Map<string, Array<M | { emoji: string; name: string }>> {
  const out = new Map<string, Array<M | { emoji: string; name: string }>>([...marks].map(([d, l]) => [d, [...l]]))
  for (const [d, l] of bookBirthdayMarks(books, from, to)) out.set(d, [...(out.get(d) ?? []), ...l])
  return out
}

/** "7 November 2026" */
export function longDay(day: string): string {
  return `${Number(day.slice(8, 10))} ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
}

/** "1 month ago", "6 months ago", "1 year ago", "3 years ago" */
export function birthdayAge(b: Pick<BookBirthday, 'months'>): string {
  if (b.months < 12) return `${b.months} ${b.months === 1 ? 'month' : 'months'} ago`
  const y = b.months / 12
  return `${y} ${y === 1 ? 'year' : 'years'} ago`
}

/** The first and last day of a month (`month` 1–12). */
export function monthRange(year: number, month: number): [string, string] {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return [`${year}-${pad(month)}-01`, `${year}-${pad(month)}-${pad(last)}`]
}
