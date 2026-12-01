import type { Book } from './library'
import { localDay, timesRead } from './library'
import { lastFinish, pendingRatings } from './ratingAsk'
import { allSeries } from './seriesPage'
import type { SeriesRow } from './seriesPage'
import { isSleepRead } from './sleepSeries'
import { notOutYet } from './upcoming'
import { stocking } from './bookshop/stock'
import { RESCUE_COINS, SHOP_START } from './bookshop/numbers'
import { announcedNext, seriesComplete } from './creatures/seriesEggs'
import { knownRelease } from './nextInSeries'

/**
 * The finishing party (T-0134, D-0102 §1–4): a short party before the rating question, for
 * exactly the finishes the rating question asks about, one book at a time. It asks nothing,
 * takes no focus and ends by itself (D-0013, D-0064). Nothing about it is saved on her shelf:
 * `ratingAsked` already remembers each finish, and this device remembers which parties played.
 */

/**
 * Whether a finish gets a party at all. Sleep reads never do (D-0102 §2; Hanna confirmed on
 * 28 November 2026). Kept in this one function so changing that answer is a one-line change.
 */
export const getsParty = (book: Book, books: Book[]): boolean => !isSleepRead(book, books)

/** The finishes waiting for a party: the rating question's list, without sleep reads, earliest first. */
export const partyFinishes = (books: Book[]): Book[] => pendingRatings(books).filter((b) => getsParty(b, books))

/** One finish of one book: what this device remembers as played. */
export const partyKey = (b: Book) => `${b.id}:${lastFinish(b) ?? ''}`

/**
 * The series this finish completes, for the bigger party: every book of the series on her shelf
 * that is out has been read, with no number missing in between, the series has 2+ books, and it
 * isn't a sleep read. Otherwise null.
 */
export function finishedSeries(book: Book, books: Book[], today = localDay()): SeriesRow | null {
  if (isSleepRead(book, books)) return null
  const row = allSeries(books).find((r) => r.slots.some((s) => s.book?.id === book.id))
  if (!row || row.total < 2) return null
  for (const slot of row.slots) {
    if (!slot.book) return null // a book of the series she doesn't have
    const read = slot.book.status === 'read' || timesRead(slot.book) > 0
    if (!read && !notOutYet(slot.book, today)) return null
  }
  return row
}

/** The covers fanned out for a finished series: in series order, at most 7 (the first 6 and the last). */
export function fanBooks(row: SeriesRow, most = 7): Book[] {
  const books = row.slots.flatMap((s) => (s.book ? [s.book] : []))
  return books.length <= most ? books : [...books.slice(0, most - 1), books.at(-1)!]
}

/** The copies a finish put on sale in the bookshop that day: banked minutes plus the finishing copies. */
export function finishCopies(book: Book, books: Book[], day: string, start = SHOP_START): number {
  if (day < start) return 0
  return stocking(books, start)
    .prints.filter((p) => p.id === book.id && p.day === day)
    .reduce((n, p) => n + p.copies, 0)
}

/** One part of the earned line. Later features add theirs (a gold stone, an order, a series egg). */
export interface EarnedPart {
  key: 'order' | 'copies' | 'rescue' | 'seriesEgg' | 'growth' | 'egg' | 'gold-stone' | 'lantern'
  icon: string
  /** what the card shows after the icon */
  text: string
  /** what a screen reader hears */
  said: string
}

/** What a series egg did in this party (T-0136 Design §4). */
export type SeriesEggPart =
  | { kind: 'wobble'; read: number; out: number }
  | { kind: 'hatch'; words: string }
  | { kind: 'waiting'; index?: number }

export interface Earned {
  /** an order this finish filled: its tip (T-0136); 0 or nothing leaves the part out */
  order?: number
  /** copies it put on sale; 0 leaves the part out */
  copies: number
  rescued: boolean
  seriesEgg?: SeriesEggPart | null
  /** the series pets that grew a level in this party: their names (T-0136) */
  growth?: readonly string[]
  /** an egg this finish earned, or the next egg's line ("Next egg: 2 more books"), or nothing */
  egg?: { kind: 'new' } | { kind: 'next'; line: string } | null
  /** the finish lays a gold stone on the garden path (T-0135, D-0103 §9): a finish with a day that isn't a sleep read */
  goldStone?: boolean
  /** the big party's series finish puts a lantern by that stone */
  lantern?: boolean
}

/** The parts with something to say, in their order. */
export function earnedParts({ order, copies, rescued, seriesEgg, growth, egg, goldStone, lantern }: Earned): EarnedPart[] {
  const parts: EarnedPart[] = []
  if (order && order > 0) parts.push({ key: 'order', icon: '📦', text: `Order filled! +${order} coins`, said: `Order filled, ${order} coins` })
  if (copies > 0) {
    const words = `${copies} ${copies === 1 ? 'copy' : 'copies'} in your shop`
    parts.push({ key: 'copies', icon: '📚', text: words, said: words })
  }
  if (rescued) parts.push({ key: 'rescue', icon: '🛟', text: `Rescued! +${RESCUE_COINS} coins`, said: `Rescued, ${RESCUE_COINS} coins` })
  if (seriesEgg?.kind === 'wobble') {
    const of = `${seriesEgg.read} of ${seriesEgg.out}`
    parts.push({ key: 'seriesEgg', icon: '🥚', text: `Series egg wobbles (${of})`, said: `Series egg wobbles, ${of}` })
  } else if (seriesEgg?.kind === 'hatch') {
    parts.push({ key: 'seriesEgg', icon: '🐣', text: seriesEgg.words, said: seriesEgg.words.replace(/!$/, '') })
  } else if (seriesEgg?.kind === 'waiting') {
    const words = seriesEgg.index ? `Series egg waits for book ${seriesEgg.index}` : 'Series egg waits for the next book'
    parts.push({ key: 'seriesEgg', icon: '🥚', text: words, said: words })
  }
  if (growth && growth.length > 0) {
    const who = growth.length === 1 ? growth[0] : `${growth.length} series pets`
    parts.push({ key: 'growth', icon: '🌱', text: `${who} +1 level`, said: `${who}, plus 1 level` })
  }
  if (egg?.kind === 'new') parts.push({ key: 'egg', icon: '🥚', text: 'New egg!', said: 'New egg' })
  else if (egg?.kind === 'next') parts.push({ key: 'egg', icon: '🥚', text: egg.line, said: egg.line })
  if (goldStone) parts.push({ key: 'gold-stone', icon: '✨', text: 'A gold stone', said: 'A gold stone in your garden' })
  if (goldStone && lantern) parts.push({ key: 'lantern', icon: '🏮', text: 'A lantern', said: 'A lantern in your garden' })
  return parts
}

/** The earned line as the card shows it: `📚 34 copies in your shop · 🛟 Rescued! +40 coins`. */
export const earnedLine = (parts: readonly EarnedPart[]) => parts.map((p) => `${p.icon} ${p.text}`).join(' · ')

/**
 * The card's heading: `Finished!`, `Read again!` for a re-read, `Series finished!` for the big
 * party of a complete series, `All caught up!` when every book that is out is read but another
 * is announced (Hanna, 28 November 2026).
 */
export const partyHeading = (book: Book, series: SeriesRow | null) =>
  series ? (seriesComplete(series) ? 'Series finished!' : 'All caught up!') : timesRead(book) > 1 ? 'Read again!' : 'Finished!'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "All caught up!": the line about the book that comes next, "Book 4 comes out 12 Mar", or null. */
export function comingLine(series: SeriesRow, today = localDay()): string | null {
  if (seriesComplete(series)) return null
  const next = announcedNext(series, today)
  if (!next) return null
  const name = next.index ? `Book ${next.index}` : next.book.title
  const date = knownRelease(next.book, today)
  if (!date) return `${name} is coming`
  const [y, m, d] = date.split('-').map(Number)
  return `${name} comes out ${d} ${MONTHS[m - 1]}${String(y) !== today.slice(0, 4) ? ` ${y}` : ''}`
}

/** What a screen reader hears, once: `Finished: The Hobbit. 34 copies in your shop. Next egg: 2 more books.` */
export function partySaid(book: Book, series: SeriesRow | null, parts: readonly EarnedPart[]): string {
  const finished = `${timesRead(book) > 1 ? 'Read again' : 'Finished'}: ${book.title}.`
  const head = series ? `${seriesComplete(series) ? 'Series finished' : 'All caught up'}: ${series.name}.` : ''
  return [head, finished, ...parts.map((p) => `${p.said}.`)].filter(Boolean).join(' ')
}
