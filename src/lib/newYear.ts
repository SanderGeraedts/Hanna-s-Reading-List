import type { Book } from './library'
import { allFinishes } from './stats'

/**
 * New Year's Eve and New Year's Day (Hanna, 12 December 2026, T-0204):
 * - on 31 December a countdown on the dashboard all day ("4 h 12 min to 2027");
 * - at midnight, or the first time she opens the site on 1 January, pastel fireworks over the
 *   shelf and a "2027!" card with the year that just ended: its books finished and pages. Once per
 *   device: the only thing saved is the year it was shown, in this browser (`localStorage`).
 * All in her own time zone (the page's clock).
 */

/** this device's note of the New Year it set the fireworks off for */
export const NEW_YEAR_SEEN_KEY = 'hannas-reading-list:new-year-fireworks'

const isNye = (now: Date) => now.getMonth() === 11 && now.getDate() === 31
const isNewYearsDay = (now: Date) => now.getMonth() === 0 && now.getDate() === 1

/** Milliseconds from `now` to the next midnight. */
export function msToMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0)
  return next.getTime() - now.getTime()
}

/** The countdown on 31 December: "4 h 12 min to 2027" (whole minutes, rounded up); null on any other day. */
export function nyeCountdown(now: Date): string | null {
  if (!isNye(now)) return null
  const next = now.getFullYear() + 1
  const mins = Math.ceil(msToMidnight(now) / 60_000)
  if (mins <= 1) return `Less than a minute to ${next}!`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h ? `${h} h ` : ''}${m} min to ${next}`
}

/** The new year whose fireworks are due on `now`: on 1 January, unless this device has shown them. */
export function newYearDue(now: Date, seen: string | null): number | null {
  if (!isNewYearsDay(now)) return null
  const year = now.getFullYear()
  return seen === String(year) ? null : year
}

/** This device's note (null when storage is blocked or empty). */
export function readNewYearSeen(storage: Pick<Storage, 'getItem'> | undefined): string | null {
  try {
    return storage?.getItem(NEW_YEAR_SEEN_KEY) ?? null
  } catch {
    return null
  }
}

/** Notes that the fireworks for `year` went off on this device. */
export function markNewYearSeen(storage: Pick<Storage, 'setItem'> | undefined, year: number) {
  try {
    storage?.setItem(NEW_YEAR_SEEN_KEY, String(year))
  } catch {
    /* storage blocked: they may show once more */
  }
}

/** A year's totals: books finished in it (each finish) and their pages, as the New Year's Eve card's one line counts them. */
export function yearTotals(books: readonly Book[], year: number): { books: number; pages: number } {
  const finishes = allFinishes(books as Book[]).filter((f) => f.day?.startsWith(`${year}-`))
  return { books: finishes.length, pages: finishes.reduce((s, f) => s + (f.book.pages ?? 0), 0) }
}
