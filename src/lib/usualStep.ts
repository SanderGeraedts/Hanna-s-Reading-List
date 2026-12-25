import type { Book } from './library'
import { formatDuration } from './listening'
import { amountUnit } from './readingLog'
import type { AmountUnit } from './readingLog'
import { stepOf } from './quickUpdate'

/**
 * "+32 pages, like usual" in the quick update (Hanna, grilled 24 December 2026, T-0263): one tap
 * moves a book on by her usual amount. Her usual is the median of her last USUAL_LAST reading-log
 * days of that book (pages, minutes for an audiobook, % for an e-book without pages), so one long
 * day doesn't pull it about. A book with fewer than USUAL_OWN_FROM days of its own uses her overall
 * usual over all books read in the same unit. Nothing is saved: it comes from the reading logs.
 */

export const USUAL_LAST = 10
export const USUAL_OWN_FROM = 3

/** How many units (pages, minutes, percent) a book has in all. */
const unitsOf = (book: Book) => Math.round(1 / stepOf(book).one)

/** A book's log days with what was read, in its units, newest first. */
function logSteps(book: Book): { day: string; n: number }[] {
  const total = unitsOf(book)
  return Object.entries(book.readingLog ?? {})
    .filter(([, share]) => share > 0)
    .map(([day, share]) => ({ day, n: share * total }))
    .sort((a, b) => b.day.localeCompare(a.day))
}

export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Rounded sensibly: whole pages and percents, minutes to the nearest 5 from 10 minutes on; at least 1. */
export function roundUsual(n: number, unit: AmountUnit): number {
  const r = unit === 'time' && n >= 10 ? Math.round(n / 5) * 5 : Math.round(n)
  return Math.max(1, r)
}

export interface Usual {
  /** in the book's units */
  n: number
  unit: AmountUnit
  /** from this book's own logs, or her overall usual */
  own: boolean
}

/** Her usual step for a book, or null when there is no history to go on. */
export function usualFor(book: Book, books: readonly Book[]): Usual | null {
  const unit = amountUnit(book)
  const own = logSteps(book)
  if (own.length >= USUAL_OWN_FROM) return { n: roundUsual(median(own.slice(0, USUAL_LAST).map((s) => s.n)), unit), unit, own: true }
  const all = books
    .filter((b) => amountUnit(b) === unit)
    .flatMap(logSteps)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, USUAL_LAST)
  if (!all.length) return null
  return { n: roundUsual(median(all.map((s) => s.n)), unit), unit, own: false }
}

export type UsualOffer = { kind: 'step'; usual: Usual } | { kind: 'finish'; usual: Usual }

/**
 * What the button offers: a step of her usual, or, when that would reach the end (never past it),
 * the finish. Nothing for a book already at the end or without history.
 */
export function usualOffer(book: Book, books: readonly Book[]): UsualOffer | null {
  const usual = usualFor(book, books)
  if (!usual) return null
  const total = unitsOf(book)
  const left = total - Math.round((book.progress ?? 0) * total)
  if (left <= 0) return null
  return usual.n >= left ? { kind: 'finish', usual } : { kind: 'step', usual }
}

/** "+32 pages", "+45 min", "+5%" */
export function usualAmount({ n, unit }: Usual): string {
  if (unit === 'pages') return `+${n} ${n === 1 ? 'page' : 'pages'}`
  if (unit === 'time') return `+${formatDuration(n)}`
  return `+${n}%`
}

/** "+32 pages, like usual" or "Finish it, like usual 🎉" */
export const usualLabel = (o: UsualOffer) => (o.kind === 'finish' ? 'Finish it, like usual 🎉' : `${usualAmount(o.usual)}, like usual`)
