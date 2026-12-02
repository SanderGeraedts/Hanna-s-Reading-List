import type { Book } from './library'
import { localDay, timesRead } from './library'
import { isSomeday } from './someday'

/**
 * Dust on the pile (BOOKS B, Hanna, 29 November 2026): a fun cleaning moment, never a penalty.
 * A book on her pile (want to read, not a wish) that nobody touched for 6 months gets a light
 * layer of dust, a bit more after a year; a book she has read never does. Tapping it blows the
 * dust off with a little puff. The clock starts again when she adds, starts or logs it, opens its
 * panel, or blows the dust off; only `dust.off` is saved, an optional Book field (D-0002).
 */

/** Days untouched before the light layer, and before the thicker one. */
export const DUST_DAYS = { light: 182, thick: 365 }

/** Opening a book only restarts the clock (a save) when it ran for at least this many days. */
export const OPEN_RESTART_DAYS = 30

export type DustLevel = 0 | 1 | 2

const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The last day this book was touched: added, started, logged, finished, opened or dusted. */
export function lastTouched(book: Book): string | undefined {
  const days: string[] = []
  if (book.addedAt > 0) days.push(localDay(new Date(book.addedAt)))
  if (book.dust?.off) days.push(book.dust.off)
  for (const d of book.started ?? []) days.push(d)
  for (const d of book.finished ?? []) days.push(d)
  for (const d of Object.keys(book.readingLog ?? {})) days.push(d)
  const valid = days.filter((d) => DAY.test(d)).sort()
  return valid.at(-1)
}

/** Whole days since the book was last touched (0 when unknown). */
export function untouchedDays(book: Book, today = localDay()): number {
  const last = lastTouched(book)
  return last ? Math.max(0, Math.round(dayNumber(today) - dayNumber(last))) : 0
}

/** Only unread books on her pile gather dust: never a book she read, a wish, or one she's reading. */
export function canGatherDust(book: Book): boolean {
  // books on Someday rest on their own shelf: no dust there (D-0133)
  return book.status === 'want' && !book.wish && timesRead(book) === 0 && !isSomeday(book)
}

export function dustLevel(book: Book, today = localDay()): DustLevel {
  if (!canGatherDust(book)) return 0
  const days = untouchedDays(book, today)
  return days >= DUST_DAYS.thick ? 2 : days >= DUST_DAYS.light ? 1 : 0
}

/** Blowing the dust off: the clock starts again, and it counts for the Tidy shelf badge. */
export function blowDustPatch(book: Book, today = localDay()): Pick<Book, 'dust'> {
  return { dust: { off: today, blown: (book.dust?.blown ?? 0) + 1 } }
}

/** Opening a book's panel restarts the clock, but only saves when it ran for a while. */
export function openedPatch(book: Book, today = localDay()): Pick<Book, 'dust'> | null {
  if (!canGatherDust(book) || untouchedDays(book, today) < OPEN_RESTART_DAYS) return null
  return { dust: { ...book.dust, off: today } }
}

/** The blow-offs for the Tidy shelf badge, with the last day of each book's. */
export function dustingSteps(books: readonly Book[]): Array<{ day?: string; n: number }> {
  return books.filter((b) => (b.dust?.blown ?? 0) > 0).map((b) => ({ day: b.dust!.off, n: b.dust!.blown! }))
}
