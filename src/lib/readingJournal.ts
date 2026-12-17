import type { Book } from './library'
import { timesRead } from './library'
import { listenOnly } from './listening'
import { bookPages } from './personalRecords'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'

/**
 * The reading journal (Hanna, 17 December 2026): a felt-style PDF of one year, filled from her
 * books. This file decides what goes in it, nothing is drawn here and nothing is saved:
 * a page per book finished that year in finishing order (a re-read counts, and says which read
 * it was), sleep reads on a night page, the year in numbers, the series of the year and a cover wall.
 */

export interface JournalEntry {
  book: Book
  /** the day she finished it (yyyy-mm-dd) */
  day: string
  /** which read this was: 1 the first, 2 the second (a re-read) … */
  read: number
  sleep: boolean
  /** the day she started this read, when noted */
  started?: string
}

/** The finishes of `year`, one per read, in the order she finished them (then by id). */
export function journalEntries(all: Book[], year: number): JournalEntry[] {
  const sleep = sleepReadIds(all)
  const out: JournalEntry[] = []
  for (const book of all) {
    if (book.wish) continue
    const days = [...(book.finished ?? [])].sort()
    // the reads before the first noted day have no date: they come first
    const undated = Math.max(timesRead(book), days.length) - days.length
    days.forEach((day, i) => {
      if (!day.startsWith(`${year}-`)) return
      const started = [...(book.started ?? [])].sort().filter((s) => s <= day).pop()
      out.push({ book, day, read: undated + i + 1, sleep: sleep.has(book.id), ...(started && { started }) })
    })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.book.id.localeCompare(b.book.id) || a.read - b.read)
}

/** The years she finished something in, newest first; always this year too, so the picker is never empty. */
export function journalYears(all: Book[], now = new Date()): number[] {
  const years = new Set<number>([now.getFullYear()])
  for (const b of all) for (const d of b.finished ?? []) if (/^\d{4}-/.test(d)) years.add(Number(d.slice(0, 4)))
  return [...years].sort((a, b) => b - a)
}

/** "2nd", "3rd", "11th", "21st" */
export function ordinal(n: number): string {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`
}

/** "read for the 2nd time" for a re-read, nothing for a first read. */
export function readWording(read: number): string {
  return read > 1 ? `read for the ${ordinal(read)} time` : ''
}

export interface JournalNumbers {
  /** finishes in the year, a re-read counts */
  books: number
  pages: number
  /** hours of listening: the audiobooks she only listened to */
  hours: number
  /** average of the stars she gave, undefined without any */
  stars?: number
  favourite?: JournalEntry
}

export function journalNumbers(entries: JournalEntry[]): JournalNumbers {
  const rated = entries.filter((e) => (e.book.rating ?? 0) > 0)
  const minutes = entries.reduce((s, e) => s + (listenOnly(e.book) ? (e.book.minutes ?? 0) : 0), 0)
  // the favourite: the highest rated, the one finished last of those
  const favourite = [...rated].reverse().sort((a, b) => (b.book.rating ?? 0) - (a.book.rating ?? 0))[0]
  return {
    books: entries.length,
    pages: entries.reduce((s, e) => s + bookPages(e.book), 0),
    hours: Math.round((minutes / 60) * 10) / 10,
    ...(rated.length && { stars: Math.round((rated.reduce((s, e) => s + (e.book.rating ?? 0), 0) / rated.length) * 10) / 10 }),
    ...(favourite && { favourite }),
  }
}

export interface JournalSeries {
  name: string
  /** the books of it finished this year, in finishing order */
  thisYear: Book[]
  /** books of the series on her shelf */
  total: number
  /** of those, how many she has read (ever) */
  read: number
  /** she has now read every book of it */
  finished: boolean
}

/** The series she read in this year, in the order she started them. */
export function journalSeries(all: Book[], entries: JournalEntry[]): JournalSeries[] {
  const groups = seriesGroups(all)
  const out = new Map<string, JournalSeries>()
  for (const e of entries) {
    const g = groups.get(e.book.id)
    if (!g?.key) continue
    let s = out.get(g.key)
    if (!s) {
      const members = all.filter((b) => !b.wish && groups.get(b.id)?.key === g.key)
      const read = members.filter((b) => timesRead(b) > 0).length
      s = { name: g.name, thisYear: [], total: members.length, read, finished: read >= members.length }
      out.set(g.key, s)
    }
    if (!s.thisYear.some((b) => b.id === e.book.id)) s.thisYear.push(e.book)
  }
  return [...out.values()]
}

export type JournalPage =
  | { kind: 'cover'; year: number }
  | { kind: 'numbers'; year: number; numbers: JournalNumbers }
  | { kind: 'book'; entry: JournalEntry; n: number; of: number }
  | { kind: 'series'; series: JournalSeries[] }
  | { kind: 'wall'; books: Book[]; part: number; parts: number }

export const SERIES_PER_PAGE = 5
export const WALL_PER_PAGE = 36

/** The pages in order: the felt cover (T-0238), numbers, a page per finish, the series pages, the cover wall (one or two pages). */
export function journalPages(all: Book[], year: number): JournalPage[] {
  const entries = journalEntries(all, year)
  const pages: JournalPage[] = [
    { kind: 'cover', year },
    { kind: 'numbers', year, numbers: journalNumbers(entries) },
    ...entries.map((entry, i): JournalPage => ({ kind: 'book', entry, n: i + 1, of: entries.length })),
  ]
  const series = journalSeries(all, entries)
  for (let i = 0; i < series.length; i += SERIES_PER_PAGE) pages.push({ kind: 'series', series: series.slice(i, i + SERIES_PER_PAGE) })
  // each book once on the wall, in finishing order
  const seen = new Set<string>()
  const wall = entries.filter((e) => !seen.has(e.book.id) && seen.add(e.book.id)).map((e) => e.book)
  if (wall.length) {
    const parts = Math.ceil(wall.length / WALL_PER_PAGE)
    const size = Math.ceil(wall.length / parts)
    for (let p = 0; p < parts; p++) pages.push({ kind: 'wall', books: wall.slice(p * size, (p + 1) * size), part: p + 1, parts })
  }
  return pages
}

/** The file's name: hannas-reading-journal-2026.pdf */
export const journalFileName = (year: number) => `hannas-reading-journal-${year}.pdf`

/** "3 March 2026" from yyyy-mm-dd, without time zones. */
export function journalDate(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day)
  if (!m) return day
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${Number(m[3])} ${months[Number(m[2]) - 1] ?? ''} ${m[1]}`
}
