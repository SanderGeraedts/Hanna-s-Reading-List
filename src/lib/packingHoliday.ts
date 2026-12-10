import type { Book } from './library'
import { holidayFinished, holidayPhase, lastHolidayDay } from './holiday'
import type { Holiday } from './holidayStore'
import { readPack } from './packing'
import type { Suitcase } from './packing'

/**
 * A holiday suitcase in Packing (Hanna, 9 December 2026, T-0182): when her holiday (holiday mode)
 * is over, a suitcase waits with the books she finished on it. Only the holiday she has set now
 * is known (an older one isn't kept), so a suitcase she didn't pack before setting the next
 * holiday is gone with it. A packed suitcase keeps its own dates, so it stays in the attic.
 */

/** The suitcase waiting to be packed: the holiday's first and last day and its books, or null. */
export function suitcaseWaiting(h: Holiday | undefined, books: readonly Book[], today: string, pack: readonly string[] | undefined): { f: string; l: string; books: Book[] } | null {
  if (!h?.f || !h.t || holidayPhase(h, today) !== 'over') return null
  if (readPack(pack).cases.some((c) => c.f === h.f)) return null
  const l = lastHolidayDay(h)
  if (!l || l < h.f) return null
  const list = holidayFinished(h, books, today)
  return list.length ? { f: h.f, l, books: list } : null
}

/** The books in a packed suitcase: the ones she finished on that holiday. */
export const suitcaseBooks = (c: Pick<Suitcase, 'f' | 'l'>, books: readonly Book[], today: string): Book[] => holidayFinished({ f: c.f, t: c.l }, books, today)
