import type { Book } from '../library'
import { timesRead } from '../library'
import { currentBook } from '../cosyRoom'
import { isSomeday, sleepShelfIds } from '../someday'
import { upNextList } from '../upNext'
import type { Wish } from './personality'

/**
 * A creature's wish, with the books she could use for it (Hanna, 5 December 2026):
 * - a wish for a kind of book (a genre): the book she is reading when it fits, else the books of
 *   that kind on her pile, Up next first; none on her pile: nothing, and the dashboard says so
 *   with a link to the bookcase filtered on that genre;
 * - a wish without a kind of book ("read 20 pages today"): the book she is reading.
 */
export type WishBooks =
  | { kind: 'genre'; genre: string; books: Book[]; reading: boolean }
  | { kind: 'reading'; book: Book | null }

/** At most this many pile books are named. */
export const WISH_BOOKS_MAX = 5

const fits = (b: Book, genre: string) => (b.genres ?? []).some((g) => g.toLowerCase() === genre.toLowerCase())

export function wishBooks(wish: Pick<Wish, 'genre'>, books: readonly Book[]): WishBooks {
  const sleep = sleepShelfIds(books)
  const reading = currentBook(books, sleep) ?? null
  if (!wish.genre) return { kind: 'reading', book: reading }
  const genre = wish.genre
  const readingFits = books.filter((b) => b.status === 'reading' && !b.wish && !sleep.has(b.id) && fits(b, genre))
  if (readingFits.length) {
    // the one she reads now first, if it is one of them
    const list = reading && readingFits.some((b) => b.id === reading.id) ? [reading, ...readingFits.filter((b) => b.id !== reading.id)] : readingFits
    return { kind: 'genre', genre, books: list.slice(0, WISH_BOOKS_MAX), reading: true }
  }
  const upNext = upNextList(books, sleep).filter((b) => fits(b, genre))
  const pile = books
    .filter((b) => b.status === 'want' && !b.wish && timesRead(b) === 0 && !isSomeday(b) && !sleep.has(b.id) && fits(b, genre) && !upNext.some((u) => u.id === b.id))
    .sort((a, b) => a.title.localeCompare(b.title))
  return { kind: 'genre', genre, books: [...upNext, ...pile].slice(0, WISH_BOOKS_MAX), reading: false }
}
