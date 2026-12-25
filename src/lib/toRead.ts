import type { Book } from './library'
import { localDay } from './library'
import { seriesGroups } from './series'
import { markSleepSeries, sleepSeriesKeys } from './sleepSeries'
import { PILE_CAP, isSomeday, pileBooks, pileMeterText, toPilePatch, toSomedayPatch, waitsOnSleepShelf } from './someday'

/**
 * One To read bookcase in three parts (T-0259, Hanna 24 December 2026): her **pile** on top, the
 * sleep reads that wait (the moonlit shelf) in the middle, and **Someday** on pale cloud shelves
 * below. Nothing here is saved by itself: which part a book is in is worked out from the same
 * fields as before (someday.ts), and a move between parts is the same patch the book panel saves.
 */

export type ToReadPart = 'pile' | 'sleep' | 'someday'

/** The parts, top to bottom. */
export const TO_READ_PARTS: readonly ToReadPart[] = ['pile', 'sleep', 'someday']

/**
 * The part of the To read bookcase a book stands in, or undefined when it isn't on it. `sleep`: her
 * sleep reads (sleepShelfIds); `guest`: the Someday book of the month, a guest on the pile (T-0198).
 * A let-go book rests in the ☁️ Let go cloud, off the bookcase (T-0192).
 */
export function toReadPartOf(b: Book, sleep: ReadonlySet<string>, guest?: string): ToReadPart | undefined {
  if (b.wish) return undefined
  if (waitsOnSleepShelf(b, sleep)) return 'sleep'
  if (sleep.has(b.id)) return undefined
  if (isSomeday(b) && b.id !== guest) return b.someday?.letGo ? undefined : 'someday'
  return b.status === 'want' ? 'pile' : undefined
}

/** The To read bookcase's books split into its parts, each in the order given. */
export function splitToRead(books: readonly Book[], sleep: ReadonlySet<string>, guest?: string): Record<ToReadPart, Book[]> {
  const out: Record<ToReadPart, Book[]> = { pile: [], sleep: [], someday: [] }
  for (const b of books) {
    const part = toReadPartOf(b, sleep, guest)
    if (part) out[part].push(b)
  }
  return out
}

/** The sign on each part: "Pile 12 / 15", "🌙 Sleep reads", "☁️ Someday · 23". */
export function partSign(part: ToReadPart, count: number, pileCount = count): string {
  if (part === 'pile') return pileMeterText({ count: pileCount, cap: PILE_CAP })
  if (part === 'sleep') return '🌙 Sleep reads'
  return `☁️ Someday · ${count}`
}

/** What a screen reader hears for each group: "Pile, 12 of 15", "Sleep reads, 3", "Someday, 23". */
export function partLabel(part: ToReadPart, count: number, pileCount = count): string {
  if (part === 'pile') return `Pile, ${pileCount} of ${PILE_CAP}`
  if (part === 'sleep') return `Sleep reads, ${count}`
  return `Someday, ${count}`
}

/** What a drop between parts does: nothing (a reorder in its part), patches to save, the swap question, or a snap back with a line. */
export type PartMove =
  | { kind: 'reorder' }
  | { kind: 'update'; patches: Array<[string, Partial<Book>]>; line: string }
  /** Someday → a full pile: the swap question asks first (D-0138); nothing moves until she picks */
  | { kind: 'swap'; book: Book }
  | { kind: 'refuse'; line: string }

/**
 * The books a waiting sleep read takes along when it leaves the moonlit shelf (Hanna, 24 December
 * 2026): its whole sleep series when the series is marked, else only itself. Each with the patch
 * that ends its sleep mark.
 */
export function sleepSeriesOff(books: readonly Book[], book: Book): Map<string, Partial<Book>> {
  const list = books as Book[]
  const groups = seriesGroups(list)
  const key = groups.get(book.id)?.key
  const out = new Map<string, Partial<Book>>()
  if (key && sleepSeriesKeys(list, groups).has(key)) {
    for (const [id, patch] of markSleepSeries(list, key, false, groups)) out.set(id, { ...patch })
    // a book of the series ticked on its own would stay a sleep read: it goes along too
    for (const b of list) if (groups.get(b.id)?.key === key && b.sleepRead) out.set(b.id, { ...out.get(b.id), sleepRead: undefined })
  } else out.set(book.id, { sleepRead: undefined })
  return out
}

/**
 * Dropping book `id` from part `from` into part `to` (T-0259 Design, with Hanna's answers of 24
 * December 2026):
 * - in its own part: a reorder;
 * - pile → Someday: `toSomedayPatch` (its Up next goes too);
 * - Someday → pile: `toPilePatch` with room, else the swap question (D-0138);
 * - pile or Someday → sleep reads: the sleep mark, as "Move to Sleep…";
 * - sleep reads → pile or Someday: its whole sleep series stops being a sleep read, and the waiting
 *   books of it go there. Onto the pile only when every one of them fits under the cap: a series
 *   never asks the swap question (one out for several in would break the cap), it snaps back with
 *   a line instead.
 */
export function partMove(books: readonly Book[], book: Book, from: ToReadPart, to: ToReadPart, sleep: ReadonlySet<string>, day = localDay()): PartMove {
  if (from === to) return { kind: 'reorder' }
  if (to === 'sleep') return { kind: 'update', patches: [[book.id, { sleepRead: true }]], line: 'Now a sleep read 🌙' }
  const count = pileBooks(books, sleep).length
  // the Someday book of the month (T-0198) is a Someday book by rule, a guest on the pile while its month runs
  if (from === 'pile' && to === 'someday' && isSomeday(book)) return { kind: 'refuse', line: "This month's Someday book stays on your pile until its month is over." }
  if (from === 'pile') return { kind: 'update', patches: [[book.id, toSomedayPatch(day)]], line: 'Moved to Someday' }
  if (from === 'someday') {
    if (count >= PILE_CAP) return { kind: 'swap', book }
    return { kind: 'update', patches: [[book.id, toPilePatch(day)]], line: `On your pile: ${count + 1} / ${PILE_CAP}` }
  }
  // from the moonlit shelf: the whole sleep series
  const off = sleepSeriesOff(books, book)
  const waiting = books.filter((b) => off.has(b.id) && waitsOnSleepShelf(b, sleep))
  if (to === 'pile') {
    const room = PILE_CAP - count
    if (waiting.length > room) {
      const line =
        waiting.length === 1
          ? `Your pile is full: ${count} of ${PILE_CAP}. Make room first, then move this sleep read.`
          : `This sleep series has ${waiting.length} books waiting and your pile has room for ${Math.max(0, room)}. Make room first.`
      return { kind: 'refuse', line }
    }
    for (const b of waiting) if (isSomeday(b)) off.set(b.id, { ...off.get(b.id), ...toPilePatch(day) })
    const n = waiting.length
    return { kind: 'update', patches: [...off], line: n > 1 ? `${n} books on your pile: ${count + n} / ${PILE_CAP}` : `On your pile: ${count + n} / ${PILE_CAP}` }
  }
  for (const b of waiting) if (!isSomeday(b)) off.set(b.id, { ...off.get(b.id), ...toSomedayPatch(day) })
  return { kind: 'update', patches: [...off], line: waiting.length > 1 ? `Moved ${waiting.length} books to Someday` : 'Moved to Someday' }
}

/** The tournament on To read (T-0259): both when each has 4 or more books, else the one that has. */
export function tournamentKinds(pileChoices: number, somedayChoices: number): Array<'pile' | 'someday'> {
  const out: Array<'pile' | 'someday'> = []
  if (pileChoices >= 4) out.push('pile')
  if (somedayChoices >= 4) out.push('someday')
  return out
}
