import type { Book } from './library'
import { demoShelf } from './devDemo'
import { firstFinishIn } from './passport'

/**
 * The demo shelf for the 🛂 passport previews (T-0255, dev server only): the demo shelf made again
 * for the preview's day, with made-up places on the year's finished books.
 *
 * - `passport-jan` (1 Jan 2027): nothing finished in 2027 yet, an empty passport.
 * - `passport` (15 Sep 2027): 12 books in 7 countries, two and three from one country, two made-up
 *   worlds, one book with two countries, one with no place, one sleep read.
 * - `passport-next` (3 Jan 2028): the same 2027 passport, and an empty 2028 one.
 *
 * Only a demo shelf is ever replaced (every id `demo-…`); anything else gives null.
 */
export type PassportPreview = 'passport-jan' | 'passport' | 'passport-next'
export const isPassportPreview = (p: unknown): p is PassportPreview => p === 'passport-jan' || p === 'passport' || p === 'passport-next'

/** The places of the year's first twelve finished books, in finish order. */
const PLAN: ReadonlyArray<readonly string[]> = [
  ['Paris (France)'],
  ['Kyoto (Japan)'],
  ['London (England)', 'Paris (France)'],
  ['Narnia (Imaginary place)'],
  ['Rome (Italy)'],
  ['Provence (France)'],
  ['Reykjavik (Iceland)'],
  [],
  ['Sarajevo (Bosnia and Herzegovina)'],
  ['Middle-earth (Imaginary place)'],
  ['Buenos Aires (Argentina)'],
  ['Paris (France)'],
]

/** A day moved into another year (29 February to the 28th). */
const intoYear = (day: string, year: number) => `${year}-${day.slice(5) === '02-29' ? '02-28' : day.slice(5)}`

export function passportDemoShelf(shelf: unknown, today: string, preview: PassportPreview): Book[] | null {
  if (!Array.isArray(shelf) || shelf.length === 0 || !shelf.every((b) => typeof b?.id === 'string' && b.id.startsWith('demo-'))) return null
  const books = demoShelf(today)
  const now = Number(today.slice(0, 4))
  // the open, empty year: its finishes go back into the year before
  if (preview !== 'passport') {
    for (const b of books) if (b.finished?.some((d) => d.startsWith(`${now}-`))) b.finished = b.finished.map((d) => (d.startsWith(`${now}-`) ? intoYear(d, now - 1) : d)).sort()
  }
  if (preview === 'passport-jan') return books
  const year = preview === 'passport' ? now : now - 1
  const finished = books
    .filter((b) => !b.wish && firstFinishIn(b, year))
    .sort((a, b) => firstFinishIn(a, year)!.localeCompare(firstFinishIn(b, year)!) || a.id.localeCompare(b.id))
  finished.forEach((b, i) => {
    if (i < PLAN.length) {
      b.places = [...PLAN[i]]
      if (i === 9) b.sleepRead = true
    } else {
      // only the planned books are in this year's passport: the rest finished the year before
      b.finished = b.finished!.map((d) => (d.startsWith(`${year}-`) ? intoYear(d, year - 1) : d)).sort()
    }
  })
  return books
}
