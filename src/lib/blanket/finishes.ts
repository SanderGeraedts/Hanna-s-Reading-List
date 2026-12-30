import type { Book } from '../library'
import { localDay, timesRead } from '../library'
import { seasonOf } from '../garden/seasons'
import { sleepReadIds } from '../sleepSeries'
import type { Square } from './paintBook'
import { partsOf } from './paintBook'

/**
 * Which squares the granny blanket has (T-0293, D-0157): one for every finish, worked out from her books
 * and never saved. `finishesIn` of the Sweet shop counts a re-read within a year once, so it is not used here.
 */

/** From this many squares on this year's blanket lies on the bed; until then they wait in the basket. */
export const FIRST_SQUARES = 12

export interface Finish extends Square {
  /** Unique among all squares, and the same after a finish date is corrected. */
  key: string
  book: Book
  /** The day she finished it; none for a book without any date. */
  day?: string
  /** Its place among the book's dated finishes, from 1. */
  nth: number
}

const byTitle = (a: Finish, b: Finish) => a.book.title.localeCompare(b.book.title) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

/** Every square of all her blankets, oldest first; the finished books without a date come before them. */
export function allFinishes(books: readonly Book[]): Finish[] {
  const sleep = sleepReadIds(books as Book[])
  const undated: Finish[] = []
  const dated: Finish[] = []
  for (const book of books) {
    if (book.wish) continue
    const of = (nth: number, day?: string): Finish => ({
      key: `${book.id}#${nth}`,
      id: book.id,
      color: book.color,
      accent: book.accent,
      book,
      nth,
      ...(day && { day, season: seasonOf(day)! }),
      ...(sleep.has(book.id) && { sleepRead: true }),
    })
    // the same day twice is one finish; a day that doesn't exist is none
    const days = [...new Set(book.finished ?? [])].filter((d) => seasonOf(d)).sort()
    if (days.length) days.forEach((d, i) => dated.push(of(i + 1, d)))
    else if (book.status !== 'dnf' && timesRead(book) > 0) undated.push(of(1))
  }
  undated.sort(byTitle)
  dated.sort((a, b) => (a.day! < b.day! ? -1 : a.day! > b.day! ? 1 : byTitle(a, b)))
  return [...undated, ...dated]
}

export const yearOf = (f: Finish) => (f.day ? Number(f.day.slice(0, 4)) : null)

/** The years with a dated finish, newest first. */
export const finishYears = (all: readonly Finish[]): number[] => [...new Set(all.map(yearOf))].filter((y) => y !== null).sort((a, b) => b - a)

export const inYear = (all: readonly Finish[], year: number): Finish[] => all.filter((f) => yearOf(f) === year)

export interface OnTheBed {
  /** The year whose blanket lies there; null is the plain cream one. */
  year: number | null
  squares: Finish[]
  /** This year's squares, waiting in the basket for the first twelve. */
  waiting: Finish[]
}

/** Which blanket lies on the daybed in `year`: this year's from its 12th square, else the latest one before it. */
export function blanketOnBed(all: readonly Finish[], year: number): OnTheBed {
  const now = inYear(all, year)
  if (now.length >= FIRST_SQUARES) return { year, squares: now, waiting: [] }
  const before = finishYears(all).find((y) => y < year)
  return before === undefined ? { year: null, squares: [], waiting: now } : { year: before, squares: inYear(all, before), waiting: now }
}

/** A past corner shows its own year, however few squares it has. */
export function pastBlanket(all: readonly Finish[], year: number): OnTheBed {
  const squares = inYear(all, year)
  return { year: squares.length ? year : null, squares, waiting: [] }
}

/** What the opened blanket shows: one year, or everything. */
export type Shown = number | 'all'

export const shownSquares = (all: readonly Finish[], shown: Shown): Finish[] => (shown === 'all' ? [...all] : inYear(all, shown))

/** Opened from the nook: this year when it has a finish, else the year on the bed, else whatever there is. */
export function opensOn(all: readonly Finish[], year: number): Shown {
  if (inYear(all, year).length) return year
  return blanketOnBed(all, year).year ?? finishYears(all)[0] ?? 'all'
}

/** A square on the hook: a book she is reading. */
export interface OnTheHook {
  id: string
  color?: string
  accent?: string
  /** 1 to 15 of its 16 parts. */
  parts: number
  book: Book
}

/** The last day she had this book in her hands. */
function lastRead(b: Book): string {
  const log = Object.entries(b.readingLog ?? {}).filter(([, part]) => part > 0)
  const newest = (days: string[]) => days.reduce((a, d) => (d > a ? d : a), '')
  return newest(log.map(([d]) => d)) || newest(b.started ?? []) || (b.addedAt ? localDay(new Date(b.addedAt)) : '')
}

/** The books in the wool basket, the one she read last first. */
export function onTheHook(books: readonly Book[]): OnTheHook[] {
  return books
    .filter((b) => b.status === 'reading' && !b.wish)
    .map((b) => ({ b, day: lastRead(b) }))
    .sort((p, q) => (p.day > q.day ? -1 : p.day < q.day ? 1 : q.b.addedAt - p.b.addedAt || p.b.title.localeCompare(q.b.title)))
    .map(({ b }) => ({ id: b.id, color: b.color, accent: b.accent, parts: partsOf(b.progress), book: b }))
}
