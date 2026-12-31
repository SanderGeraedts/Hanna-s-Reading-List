import type { Book } from './library'
import { RESUMED, localDay } from './library'
import { holidayCovers } from './holidayStore'
import type { Holiday } from './holidayStore'

/**
 * "Still in the mood for this one?" (T-0294): a book on Reading with no progress for 10 days, while
 * she did read something else in those days. Once per read of a book: her answer is `stillAsked` on
 * the book, the start day it was answered for.
 */
export const STILL_DAYS = 10

const DAY = 86_400_000
const before = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - DAY).toISOString().slice(0, 10)
const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`))

const logged = (b: Book) => Object.keys(b.readingLog ?? {}).filter((d) => isDay(d) && (b.readingLog![d] ?? 0) > 0)

/** The start day of the read she is on, which her answer is kept for; '-' when it isn't known. */
export const stillKey = (b: Book): string => (b.started ?? []).filter(isDay).sort().at(-1) ?? '-'

/** The day she set a paused book back to Reading, if she wasn't asked about this read yet. */
const resumed = (b: Book) => (b.stillAsked?.startsWith(RESUMED) ? [b.stillAsked.slice(RESUMED.length)] : [])

/** The day of the last progress in this read, else its start; picking it up after a pause counts too. */
export function lastProgress(b: Book): string | undefined {
  return [...logged(b), ...(b.started ?? []).filter(isDay), ...resumed(b).filter(isDay)].sort().at(-1)
}

export interface LyingStill {
  book: Book
  /** the day of its last progress, its start, or when she picked it up again */
  since: string
}

/**
 * The book to ask about, or null: the one lying still longest. `books` is her shelf, `sleep` its sleep
 * reads (never asked about, and not "something else" either). Holiday days don't count.
 */
export function lyingStill(
  books: readonly Book[],
  sleep: ReadonlySet<string>,
  { today = localDay(), holiday, isOver = () => false }: { today?: string; holiday?: Holiday; isOver?: (l: LyingStill) => boolean } = {},
): LyingStill | null {
  // the 10 newest days that count, today included: `from` is the oldest of them
  let from = today
  for (let counted = 0; ; from = before(from)) {
    if (!holidayCovers(holiday, from)) counted++
    if (counted === STILL_DAYS) break
  }
  let best: LyingStill | null = null
  for (const book of books) {
    if (book.status !== 'reading' || book.wish || sleep.has(book.id) || book.stillAsked === stillKey(book)) continue
    const since = lastProgress(book)
    if (!since || since >= from) continue
    const still = { book, since }
    if (isOver(still)) continue
    if (!best || since < best.since || (since === best.since && book.id < best.book.id)) best = still
  }
  if (!best) return null
  const readElse = books.some((b) => b.id !== best!.book.id && !b.wish && !sleep.has(b.id) && [...logged(b), ...(b.finished ?? [])].some((d) => d >= from && d <= today))
  return readElse ? best : null
}

/** Her answer on the book: this read is not asked about again. */
export const stillAnswered = (b: Book): Pick<Book, 'stillAsked'> => ({ stillAsked: stillKey(b) })

// ---- shown on this device, and then progress ---------------------------------------------------

/**
 * Logging progress is an answer too. Where that happens outside Reading today (the book panel, Quick
 * update, Storytel) nothing extra is written on the book; this device remembers which standstill it
 * asked about, and once the book has moved on it doesn't ask again in the same read.
 */
export const STILL_SHOWN = 'hannas-reading-list:still-shown'
export type StillShown = Record<string, string>

export function cleanStillShown(raw: unknown): StillShown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string'))
}

const shownMark = (l: LyingStill) => `${stillKey(l.book)}|${l.since}`

/** Asked about in this read already, and the book has had progress since. */
export function movedOn(shown: StillShown, l: LyingStill): boolean {
  const mark = shown[l.book.id]
  return mark !== undefined && mark.startsWith(`${stillKey(l.book)}|`) && mark !== shownMark(l)
}

/** With this question noted; books she isn't reading any more are forgotten. */
export function withShown(shown: StillShown, l: LyingStill, books: readonly Book[]): StillShown {
  const on = new Set(books.filter((b) => b.status === 'reading').map((b) => b.id))
  return { ...Object.fromEntries(Object.entries(shown).filter(([id]) => on.has(id))), [l.book.id]: shownMark(l) }
}
