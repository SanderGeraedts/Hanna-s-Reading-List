import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { sleepReadIds } from '../sleepSeries'
import { RESCUE_COINS, RESCUE_GAP_DAYS, SHOP_START } from './numbers'

/**
 * The rescued-book bonus (T-0134, D-0102 §5): finishing a book she had left lying earns
 * RESCUE_COINS extra in the bookshop. A finish is a rescue when all of these hold:
 *
 * - the book's latest start before the finish (`started`, or its first `readingLog` day when
 *   it has no start) is earlier than the start of another book she began after it and before
 *   the finish (her "newest book"), and that newer book is not a sleep read;
 * - between that start and the finish there are RESCUE_GAP_DAYS or more days in a row without
 *   a reading-log entry for the book;
 * - the finished book is not a sleep read;
 * - the finish is on or after the shop's opening day, like the copy price.
 *
 * A pure function of her books, worked out again each time inside the shop's derivation:
 * only coins, nothing on the shelf, nothing saved. A re-read counts when it meets the rule.
 */

export interface Rescue {
  /** the book's id */
  id: string
  book: Book
  /** the finish day */
  day: string
  coins: number
}

/** The days a book was started: `started`, or its first reading-log day when it has none. */
export function startDays(b: Book): string[] {
  if (b.started?.length) return [...b.started].sort()
  const first = readDays(b)[0]
  return first ? [first] : []
}

/** The days with reading noted for the book, oldest first. */
const readDays = (b: Book) =>
  Object.entries(b.readingLog ?? {})
    .filter(([, share]) => share > 0)
    .map(([day]) => day)
    .sort()

/** The longest run of days strictly between `from` and `to` without a reading-log entry. */
function longestGap(b: Book, from: string, to: string): number {
  const log = b.readingLog ?? {}
  let best = 0
  let run = 0
  for (let day = addDays(from, 1); day < to; day = addDays(day, 1)) {
    if ((log[day] ?? 0) > 0) run = 0
    else best = Math.max(best, ++run)
  }
  return best
}

/** Whether finishing `book` on `finish` rescued it. `sleep` is the shelf's sleep reads. */
export function isRescue(book: Book, finish: string, books: readonly Book[], sleep = sleepReadIds(books as Book[]), start = SHOP_START): boolean {
  if (finish < start || sleep.has(book.id)) return false
  const begun = startDays(book).filter((d) => d <= finish).at(-1)
  if (!begun) return false
  if (longestGap(book, begun, finish) < RESCUE_GAP_DAYS) return false
  // a newer book, started after this one and before the finish, that isn't a sleep read
  return books.some((o) => o.id !== book.id && !o.wish && !sleep.has(o.id) && startDays(o).some((d) => d > begun && d < finish))
}

/** Every rescued finish on her shelf, oldest first. */
export function rescues(books: readonly Book[], start = SHOP_START): Rescue[] {
  const sleep = sleepReadIds(books as Book[])
  const out: Rescue[] = []
  for (const b of books) {
    if (b.wish || sleep.has(b.id)) continue
    for (const day of new Set(b.finished ?? [])) {
      if (isRescue(b, day, books, sleep, start)) out.push({ id: b.id, book: b, day, coins: RESCUE_COINS })
    }
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}
