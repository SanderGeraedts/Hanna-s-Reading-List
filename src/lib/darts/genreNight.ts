import type { Book } from '../library'
import { localDay } from '../library'
import { addedDay } from '../pile'
import { readNextChoices } from '../readNext'
import { sleepReadIds } from '../sleepSeries'
import { pileStateAt } from '../someday'
import { seeded } from './players'

/**
 * The genre of the night (Hanna, 29 November): on each darts night one genre is picked from the
 * genres of the books on her want-to-read pile, so darts helps her through it. A genre with more
 * pile books comes up more often; sleep reads never count. The pick is fixed per day by a seed, so
 * every device shows the same one. Pages read that night in any book of that genre (not a sleep
 * read) count ×1.25 in darts, on top of the darts-night double. Nothing is saved.
 */

export const GENRE_BOOST = 1.25

const firstOf = (days: Iterable<string> | undefined) => [...(days ?? [])].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()[0]

/**
 * Was this book on her pile on `day`? On the shelf by then (not a wish, not a sleep read) and not
 * begun yet: its first start, reading-log day and finish are all after `day`, or it has none and
 * she still wants to read it. Worked out like this, a past night keeps the genre it had then.
 */
export function onPileOn(book: Book, day: string, sleep: ReadonlySet<string>): boolean {
  if (book.wish || sleep.has(book.id) || !book.genres?.length) return false
  if (addedDay(book) > day) return false
  const begun = [firstOf(book.started), firstOf(Object.keys(book.readingLog ?? {})), firstOf(book.finished)].filter((d): d is string => !!d).sort()[0]
  // a book on Someday that day (D-0133) wasn't on the pile
  if (pileStateAt(book, day) === 'someday') return false
  if (begun) return begun > day
  return book.status === 'want'
}

/** The pile's genres on `day`, each with how many pile books have it (a book counts once per genre). */
export function pileGenres(books: readonly Book[], day: string, sleep: ReadonlySet<string> = sleepReadIds(books as Book[])): Map<string, number> {
  const out = new Map<string, number>()
  for (const b of books) {
    if (!onPileOn(b, day, sleep)) continue
    for (const g of new Set(b.genres)) out.set(g, (out.get(g) ?? 0) + 1)
  }
  return out
}

/** The genre of the night on `day`: a weighted pick from the pile's genres, by the day's seed; null with no pile genres. */
export function genreOfNight(books: readonly Book[], day: string, sleep?: ReadonlySet<string>): string | null {
  const weights = [...pileGenres(books, day, sleep)].sort(([a], [b]) => a.localeCompare(b))
  const total = weights.reduce((n, [, w]) => n + w, 0)
  if (!total) return null
  let x = seeded(`genre-night:${day}`)() * total
  for (const [g, w] of weights) {
    x -= w
    if (x < 0) return g
  }
  return weights.at(-1)![0]
}

/** The genre of each of these darts nights (nights with no pile genre are left out). */
export function nightGenres(books: readonly Book[], days: Iterable<string>): Map<string, string> {
  const sleep = sleepReadIds(books as Book[])
  const out = new Map<string, string>()
  for (const d of days) {
    const g = genreOfNight(books, d, sleep)
    if (g) out.set(d, g)
  }
  return out
}

/**
 * The darts pages factor for a book on a day (`dartsPagesByDay`'s `boost`): ×1.25 when the day is
 * a darts night and the book has that night's genre. Sleep reads never reach it: the darts pages
 * leave them out first.
 */
export const genreBoost =
  (genres: ReadonlyMap<string, string>) =>
  (day: string, book: Book): number => {
    const g = genres.get(day)
    return g && book.genres?.includes(g) ? GENRE_BOOST : 1
  }

/**
 * One pile book of the night's genre to suggest: from the read-next choices (never book 3 of a
 * series before book 2, never a sleep read), the same one all day.
 */
export function pileBookFor(books: readonly Book[], genre: string, day = localDay()): Book | null {
  const choices = readNextChoices(books as Book[], day)
    .filter((b) => b.genres?.includes(genre))
    .sort((a, b) => a.id.localeCompare(b.id))
  if (!choices.length) return null
  return choices[Math.floor(seeded(`genre-book:${day}`)() * choices.length)]
}
