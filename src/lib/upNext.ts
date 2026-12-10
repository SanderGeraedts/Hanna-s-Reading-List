import type { Book } from './library'
import { localDay, timesRead } from './library'
import { detectSeries } from './series'
import { PILE_CAP, isSomeday, leaveUpNextPatch, pileFill, sleepShelfIds, toPilePatch } from './someday'

/**
 * Up next (Hanna, 29 November 2026): her queue of up to five pile books, in her order, on the
 * dashboard with a pastel ribbon round each on the shelf. Saved on each book as `upNext`, its place
 * in the queue (an optional Book field, D-0002), so it syncs like the rest of the book and needs
 * nothing from the server. A book leaves the queue when she starts it: only unread pile books count.
 */

export const UP_NEXT_MAX = 5

const onPile = (b: Book) => b.status === 'want' && !b.wish && timesRead(b) === 0

/**
 * Her queue, in her order. A sleep read is never in Up next (Hanna, 3 December 2026, (29)): one
 * that was put there before is simply skipped.
 */
export function upNextList(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books)): Book[] {
  return books
    .filter((b) => typeof b.upNext === 'number' && onPile(b) && !sleep.has(b.id))
    .sort((a, b) => a.upNext! - b.upNext! || a.id.localeCompare(b.id))
}

/** Is this book in Up next? Pass her sleep reads (`sleep`) so a sleep read never is. */
export const isUpNext = (book: Book, sleep?: ReadonlySet<string>) => typeof book.upNext === 'number' && onPile(book) && !sleep?.has(book.id)

/** Can this book go in Up next at all? Not a sleep read: it has no Up next button. */
export const canUpNext = (book: Book, books: readonly Book[]) => !book.wish && !sleepShelfIds(books).has(book.id)

const keyOf = (name: string) => name.toLowerCase().replace(/[\s…]+/g, ' ').trim()

/**
 * The unread pile books of the same series numbered before this one, in series order: strict,
 * like Make a wish, so adding book 3 while book 2 is unread brings book 2 along in front of it.
 */
export function earlierInSeries(books: readonly Book[], book: Book): Book[] {
  const series = detectSeries(books as Book[])
  const info = series.get(book.id)
  if (!info || info.index === undefined) return []
  return books
    .filter((b) => {
      const s = series.get(b.id)
      return b.id !== book.id && s && keyOf(s.name) === keyOf(info.name) && s.index !== undefined && s.index < info.index! && onPile(b)
    })
    .sort((a, b) => series.get(a.id)!.index! - series.get(b.id)!.index!)
}

/** The next unread book of the series on her pile, after finishing `book`: it joins Up next. */
export function nextInSeries(books: readonly Book[], book: Book): Book | undefined {
  const series = detectSeries(books as Book[])
  const info = series.get(book.id)
  if (!info || info.index === undefined) return undefined
  return books
    .filter((b) => {
      const s = series.get(b.id)
      return b.id !== book.id && s && keyOf(s.name) === keyOf(info.name) && s.index !== undefined && s.index > info.index! && onPile(b)
    })
    .sort((a, b) => series.get(a.id)!.index! - series.get(b.id)!.index!)[0]
}

/** A new queue order as patches: each book's new place, and `undefined` for the ones that left. */
export function orderPatches(books: readonly Book[], order: readonly Book[]): Array<[string, Pick<Book, 'upNext' | 'dust' | 'pileFrom' | 'someday'>]> {
  const out: Array<[string, Pick<Book, 'upNext' | 'dust' | 'pileFrom' | 'someday'>]> = []
  const today = localDay()
  order.forEach((b, i) => {
    const was = isUpNext(b)
    // moving a book to Up next starts its dust clock again (dust.ts)
    // a book from Someday joins the pile with it (D-0133)
    if (b.upNext !== i + 1 || !was) out.push([b.id, { upNext: i + 1, ...(!was && { dust: { ...b.dust, off: today } }), ...(isSomeday(b) && toPilePatch(today)) }])
  })
  const kept = new Set(order.map((b) => b.id))
  // a book that only stood on the pile because it was in Up next at the big move stays on the pile
  // a sleep read put in Up next before is skipped, never changed (Hanna, 3 December 2026)
  const sleep = sleepShelfIds(books)
  for (const b of books) if (typeof b.upNext === 'number' && !kept.has(b.id) && !sleep.has(b.id)) out.push([b.id, { upNext: undefined, ...leaveUpNextPatch(b) }])
  return out
}

export interface AddResult {
  /** the queue with the book (and the series books before it) added, maybe longer than the max */
  order: Book[]
  /** how many books must go before it fits: she picks which (never one just added) */
  over: number
  /** the books this adds */
  added: Book[]
}

/** Adding a book (at the end, or `top` for the pile tournament's winner). */
export function addToUpNext(books: readonly Book[], book: Book, top = false): AddResult {
  const sleep = sleepShelfIds(books)
  const list = upNextList(books, sleep)
  // a sleep read never joins (Hanna, 3 December 2026): nothing is added for one
  if (sleep.has(book.id)) return { order: list, over: Math.max(0, list.length - UP_NEXT_MAX), added: [] }
  const added = [...earlierInSeries(books, book), book].filter((b) => !list.some((l) => l.id === b.id) && !sleep.has(b.id))
  const rest = list.filter((b) => !added.some((a) => a.id === b.id))
  const order = top ? [...added, ...rest] : [...rest, ...added]
  return { order, over: Math.max(0, order.length - UP_NEXT_MAX), added }
}

/** Moving one book a place earlier (-1) or later (+1), or to a given place. */
export function moveInUpNext(list: readonly Book[], id: string, to: number): Book[] {
  const from = list.findIndex((b) => b.id === id)
  if (from < 0) return [...list]
  const out = list.filter((b) => b.id !== id)
  out.splice(Math.max(0, Math.min(out.length, to)), 0, list[from])
  return out
}

/**
 * Up next on a full pile (D-0138): a Someday book it adds joins the pile, so when the pile has no
 * room for the Someday books an add brings, the swap question asks first. The book to ask about
 * (the one she added when it is on Someday), or undefined when the add may go ahead.
 */
export function upNextNeedsSwap(books: readonly Book[], add: AddResult): Book | undefined {
  const someday = add.added.filter(isSomeday)
  if (someday.length === 0 || pileFill(books).count + someday.length <= PILE_CAP) return undefined
  return someday.at(-1)
}
