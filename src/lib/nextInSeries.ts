import type { Book } from './library'
import { localDay, sortBooks, timesRead } from './library'
import { readNextChoices } from './readNext'
import { seriesGroups } from './series'
import { isSleepRead } from './sleepSeries'
import { cleanReleaseDate, notOutYet } from './upcoming'

/**
 * Next in the series (T-0134, D-0102 §6): after the rating of a series book, the next book,
 * by the read-next rules (the lowest-numbered book of the series she hasn't read; never book 3
 * before book 2). Worked out from her books each time; nothing is saved.
 *
 * - on her shelf, out, allowed by `readNextChoices`: `start` (Start reading);
 * - not on her shelf: `wish`, "Book N", with a search for the Add to wishlist dialog;
 * - only on her wishlist: `wished`, a note that it is on her wishlist;
 * - on her shelf, not out yet, with a known release day: `later`, when it comes out;
 * - nothing for the last book, a standalone, a sleep read or sleep series, a next book she is
 *   already reading or has paused, or one not out with no day known.
 */

export type NextOffer =
  | { kind: 'start'; book: Book; index?: number }
  | { kind: 'wish'; index: number; series: string; query: string }
  | { kind: 'wished'; book: Book; index?: number }
  | { kind: 'later'; book: Book; date: string; index?: number }

const isRead = (b: Book) => !b.wish && (b.status === 'read' || timesRead(b) > 0)

/** The release day of a book not out yet, when the day itself is known (not just a year or month). */
export function knownRelease(b: Book, today = localDay()): string | undefined {
  const release = cleanReleaseDate(b.releaseDate)
  if (release && release > today) return release
  const published = b.published && /^\d{4}-\d{2}-\d{2}$/.test(b.published) ? cleanReleaseDate(b.published) : undefined
  return published && published > today ? published : undefined
}

/**
 * The next book of `book`'s series, or null. `shelf` is her shelf (no wishes), `wishes` her
 * wishlist: a wish never counts as read, and is only ever pointed at.
 */
export function nextInSeries(book: Book, shelf: Book[], wishes: Book[] = [], today = localDay()): NextOffer | null {
  if (isSleepRead(book, shelf)) return null
  const all = [...shelf.filter((b) => b.id !== book.id), book, ...wishes.filter((w) => w.id !== book.id)]
  const groups = seriesGroups(all)
  const group = groups.get(book.id)
  if (!group?.key) return null
  const members = all.filter((b) => groups.get(b.id)?.key === group.key)
  const at = (b: Book) => groups.get(b.id)?.index

  const fromShelf = (c: Book, index?: number): NextOffer | null => {
    if (c.wish) return { kind: 'wished', book: c, index }
    if (c.status === 'reading' || c.status === 'paused') return null
    if (notOutYet(c, today)) {
      const date = knownRelease(c, today)
      return date ? { kind: 'later', book: c, date, index } : null
    }
    return readNextChoices(shelf, today).some((x) => x.id === c.id) ? { kind: 'start', book: c, index } : null
  }

  // a series without numbers: the books on her shelf in series order, the first unread one
  if (members.some((b) => at(b) === undefined)) {
    const next = sortBooks(members.filter((b) => !b.wish), 'series').find((b) => !isRead(b))
    return next ? fromShelf(next) : null
  }

  // the numbers from the series' first to its last book on her shelf or wishlist: a number
  // missing in between is a book she doesn't have; past the last one nothing is known
  const indices = members.map((b) => at(b)!)
  const first = Math.floor(Math.min(...indices))
  const last = Math.max(...indices)
  const positions = new Set<number>(indices)
  for (let n = Math.max(1, first); n <= last; n++) positions.add(n)
  for (const p of [...positions].sort((a, b) => a - b)) {
    const here = members.filter((b) => at(b) === p)
    if (here.some(isRead)) continue
    if (here.length === 0) {
      const author = book.authors[0] ?? ''
      return { kind: 'wish', index: p, series: group.name, query: [group.name, String(p), author].filter(Boolean).join(' ') }
    }
    const onShelf = here.find((b) => !b.wish)
    return fromShelf(onShelf ?? here[0], p)
  }
  return null
}
