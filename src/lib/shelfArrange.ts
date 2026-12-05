import type { Book } from './library'
import type { CelebrationSettings } from './celebrations'
import { CELEBRATIONS, occurrence } from './celebrations'
import { KEEPSAKES, KEEPSAKES_SINCE } from './celebrationKeepsakes'
import { keepsakeFound } from './celebrationExtras'
import { addDays } from './creatures/days'
import { keepsakeModel } from './keepsakeModels'
import { ON_SHELF } from './shelfTreasures'
import type { Treasure } from './shelfTreasures'
import type { Arrangement } from './arrangeStore'

/**
 * Keepsakes on the shelf (Hanna, 5 December 2026):
 *
 * 1. A holiday keepsake she found (by reading on the holiday) stands on the shelf from the day she
 *    found it to two weeks after the holiday, next to the book she read that day; then it moves to
 *    the collection by itself, unless she placed it on the shelf herself.
 * 2. "Arrange treasures": she puts treasures and keepsakes next to the books she wants, or back into
 *    the collection (arrangeStore). The spots she leaves free fill with the newest, as before.
 *
 * Everything here is worked out from her books, the date, her celebration settings and her
 * arrangement; nothing else is saved.
 */

/** How long a found holiday keepsake stays on the shelf after the holiday by itself. */
export const KEEPSAKE_STAYS_DAYS = 14

/** The book she read on `day`: one she read in (her reading log) or finished that day; undefined when none. */
function bookReadOn(books: readonly Book[], day: string): Book | undefined {
  return books.find((b) => !b.wish && ((b.readingLog?.[day] ?? 0) > 0 || (b.finished ?? []).includes(day)))
}

/** The last book she read on or before `day` (for her birthday present, which needs no reading). */
function lastBookReadBy(books: readonly Book[], day: string): Book | undefined {
  let best: { b: Book; d: string } | undefined
  for (const b of books) {
    if (b.wish) continue
    for (const d of [...Object.keys(b.readingLog ?? {}), ...(b.finished ?? [])]) if (d <= day && (!best || d > best.d)) best = { b, d }
  }
  return best?.b
}

/**
 * Every holiday keepsake she found, as shelf treasures, newest first: the day she found it, the
 * book she read that day (none: after the shelf's last book) and the last day it stands on the
 * shelf by itself. `days`: her reading days (christmasDays).
 */
export function celebrationTreasures(books: readonly Book[], days: ReadonlySet<string>, today: string, s: CelebrationSettings = {}): Treasure[] {
  const out: Treasure[] = []
  const thisYear = Number(today.slice(0, 4))
  for (const { id, name } of CELEBRATIONS) {
    for (const [yearKey, keepsake] of Object.entries(KEEPSAKES[id] ?? {})) {
      const year = Number(yearKey)
      if (year > thisYear) continue
      const o = occurrence(id, year, s)
      if (!o || o.to < KEEPSAKES_SINCE || o.from > today || !keepsakeFound(o, days, today)) continue
      let found = o.from
      if (id !== 'birthday') while (!days.has(found) && found < o.to) found = addDays(found, 1)
      const book = id === 'birthday' ? lastBookReadBy(books, found) : (bookReadOn(books, found) ?? lastBookReadBy(books, found))
      out.push({
        key: `celebration:${id}:${year}`,
        group: 'celebration',
        kind: keepsakeModel(id, year),
        emoji: keepsake.emoji,
        label: `${keepsake.name} from ${name} ${year}`,
        bookIds: book ? [book.id] : [],
        day: found,
        until: addDays(o.to, KEEPSAKE_STAYS_DAYS),
      })
    }
  }
  return out.sort((a, b) => b.day.localeCompare(a.day) || a.key.localeCompare(b.key))
}

export interface ArrangedShelf {
  /** what stands on the shelf: hers first (in the order she placed them), then the newest */
  shelf: Treasure[]
  /** everything else, newest first */
  collection: Treasure[]
  /** the keys she placed herself */
  placed: Set<string>
}

/**
 * What stands on the shelf: the ones she placed (next to the book she chose, when it is still
 * hers), then, in the spots left of the 12, the holiday keepsakes still in their two weeks and then
 * the newest treasures from her books, leaving out the ones she moved back into the collection.
 * A holiday keepsake past its two weeks stands only where she put it herself.
 */
export function arrangeShelf(all: readonly Treasure[], arrangement: Arrangement | undefined, today: string, bookIds?: ReadonlySet<string>): ArrangedShelf {
  const byKey = new Map(all.map((t) => [t.key, t]))
  const shelf: Treasure[] = []
  const placed = new Set<string>()
  for (const [key, book] of arrangement?.p ?? []) {
    const t = byKey.get(key)
    if (!t || placed.has(key) || shelf.length >= ON_SHELF) continue
    placed.add(key)
    // her book gone from the shelf: it stands where it would by itself
    shelf.push(!bookIds || bookIds.has(book) ? { ...t, bookIds: [book] } : t)
  }
  const hidden = new Set(arrangement?.h ?? [])
  const free = all.filter((t) => !placed.has(t.key) && !hidden.has(t.key) && (t.group !== 'celebration' || (t.until !== undefined && today <= t.until)))
  // a keepsake in its two weeks first: it is the holiday's
  free.sort((a, b) => Number(b.group === 'celebration') - Number(a.group === 'celebration'))
  for (const t of free) {
    if (shelf.length >= ON_SHELF) break
    shelf.push(t)
  }
  const on = new Set(shelf.map((t) => t.key))
  return { shelf, collection: all.filter((t) => !on.has(t.key)), placed }
}

/** Her treasures from her books and her holiday keepsakes, newest first. */
export const allShelfTreasures = (fromBooks: readonly Treasure[], keepsakes: readonly Treasure[]): Treasure[] =>
  [...fromBooks, ...keepsakes].sort((a, b) => b.day.localeCompare(a.day) || a.key.localeCompare(b.key))
