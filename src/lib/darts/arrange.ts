import type { Book } from '../library'

/**
 * Arrange by darts (T-0151). Each book goes in the first group that fits, in
 * this order; empty groups are hidden by the shelf like every Arrange by.
 */

export const DARTS_GROUPS = [
  'Bullseye finishers',
  'Checkout books',
  'Book of the match',
  '180 books',
  'Tournament books',
  'In a game',
  'Not in a game yet',
] as const

export type DartsGroup = (typeof DARTS_GROUPS)[number]

export interface DartsShelfInfo {
  /** books that won a leg on a series finish */
  bullseye: ReadonlySet<string>
  /** checkout books (won a leg) */
  checkout: ReadonlySet<string>
  bookOfTheMatch: ReadonlySet<string>
  /** books with the most pages on a 180 day */
  oneEighty: ReadonlySet<string>
  /** read in a tournament window (part 3) */
  tournament: ReadonlySet<string>
  /** books that scored darts pages */
  scored: ReadonlySet<string>
}

export function dartsGroupOf(id: string, info: DartsShelfInfo): DartsGroup {
  if (info.bullseye.has(id)) return 'Bullseye finishers'
  if (info.checkout.has(id)) return 'Checkout books'
  if (info.bookOfTheMatch.has(id)) return 'Book of the match'
  if (info.oneEighty.has(id)) return '180 books'
  if (info.tournament.has(id)) return 'Tournament books'
  if (info.scored.has(id)) return 'In a game'
  return 'Not in a game yet'
}

/** The group of each book, as the shelf's Arrange by expects: a key, a name and an order. */
export function dartsGroups(books: readonly Book[], info: DartsShelfInfo): Map<string, { key: string; name: DartsGroup; index: number }> {
  return new Map(
    books.map((b) => {
      const name = dartsGroupOf(b.id, info)
      const index = DARTS_GROUPS.indexOf(name)
      return [b.id, { key: `darts-${index}`, name, index }]
    }),
  )
}

/**
 * The 180 books: on each 180 day, the book (not a sleep read) that had the most
 * pages that day. `pagesOf(book, day)` gives a book's darts pages on a day.
 */
export function oneEightyBooks(books: readonly Book[], days: Iterable<string>, pagesOf: (b: Book, day: string) => number): Set<string> {
  const out = new Set<string>()
  for (const day of days) {
    let best: Book | undefined
    let most = 0
    for (const b of books) {
      const p = pagesOf(b, day)
      if (p > most || (p === most && p > 0 && best && b.id < best.id)) {
        best = b
        most = p
      }
    }
    if (best) out.add(best.id)
  }
  return out
}

const EMPTY: DartsShelfInfo = {
  bullseye: new Set(),
  checkout: new Set(),
  bookOfTheMatch: new Set(),
  oneEighty: new Set(),
  tournament: new Set(),
  scored: new Set(),
}
let current: DartsShelfInfo = EMPTY

/**
 * The shelf's sort and its nook signs read the darts groups from here: the app
 * sets it from the 501 timeline whenever that changes (index.tsx), so the
 * shelf code needs no darts state of its own.
 */
export function setDartsShelfInfo(info: DartsShelfInfo | null) {
  current = info ?? EMPTY
}

/** The group of a book under Arrange by darts: its order and its sign. */
export function dartsGroupFor(id: string): { index: number; name: DartsGroup } {
  const name = dartsGroupOf(id, current)
  return { index: DARTS_GROUPS.indexOf(name), name }
}
