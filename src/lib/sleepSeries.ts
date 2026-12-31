import { deviceStorage } from './deviceStorage'
import type { Book } from './library'
import { localDay, timesRead } from './library'
import { seriesGroups } from './series'

/**
 * Go-to-sleep reads, and keeping series together.
 *
 * A book is a sleep read when it's ticked on its own (`sleepRead`) or when its
 * whole series is marked. The series mark is kept on each book of the series
 * together with the series it was set for (`sleepSeries`, the series key), so
 * a book that later moves to another series doesn't take the mark along: it
 * only counts while the book is still in that series. A book that joins a
 * marked series later is a sleep read straight away.
 *
 * Only re-reads skip the rating question: the first read of a book is a real
 * read, sleep read or not.
 *
 * New books by an author who has a series on the shelf, that aren't in a
 * series themselves, are asked about once: "Is this part of …?". A series
 * answer joins the book to it; "Not in a series" is remembered
 * (`seriesAsked`). Only books added from the day this shipped are asked.
 */

/**
 * Books added from this moment on are asked about: when it went live, on
 * 13 November 2026 at 22:44 in Amsterdam (#131; it was midnight at first, so
 * a book added that evening to try it was never asked).
 */
export const SERIES_QUESTION_FROM = Date.UTC(2026, 10, 13, 21, 44)

type Groups = ReturnType<typeof seriesGroups>

/** The series keys marked as a sleep read, by a book that is still in that series. */
export function sleepSeriesKeys(books: Book[], groups: Groups = seriesGroups(books)): Set<string> {
  const out = new Set<string>()
  for (const b of books) {
    const key = groups.get(b.id)?.key
    if (key && b.sleepSeries === key) out.add(key)
  }
  return out
}

/** Whether a book is a sleep read: ticked itself, or its whole series is. */
export function isSleepRead(book: Book, books: Book[], groups: Groups = seriesGroups(books)): boolean {
  if (book.sleepRead) return true
  const key = groups.get(book.id)?.key
  return !!key && sleepSeriesKeys(books, groups).has(key)
}

/** The ids of every sleep read on the shelf, ticked itself or through its series. */
export function sleepReadIds(books: Book[], groups: Groups = seriesGroups(books)): Set<string> {
  const keys = sleepSeriesKeys(books, groups)
  return new Set(books.filter((b) => b.sleepRead || keys.has(groups.get(b.id)?.key ?? '')).map((b) => b.id))
}

/** Whether marking this book as read should skip the rating question: a sleep read she has read before. */
export function skipsRatingQuestion(book: Book, books: Book[]): boolean {
  return timesRead(book) > 0 && isSleepRead(book, books)
}

/** The changes that mark (or unmark) a whole series as a sleep read: book id → patch. */
export function markSleepSeries(books: Book[], key: string, on: boolean, groups: Groups = seriesGroups(books)) {
  const out = new Map<string, Partial<Book>>()
  for (const b of books) {
    if (groups.get(b.id)?.key !== key) continue
    if (on && b.sleepSeries !== key) out.set(b.id, { sleepSeries: key })
    if (!on && b.sleepSeries !== undefined) out.set(b.id, { sleepSeries: undefined })
  }
  return out
}

/**
 * The books she is reading by day (Hanna, 3 December 2026, (26)): a sleep read she is on is never
 * her current book, never in Reading today or the morning plan; it shows only on the Sleep shelf.
 */
export function awakeReading(books: readonly Book[], sleep: ReadonlySet<string> = sleepReadIds(books as Book[])): Book[] {
  return books.filter((b) => b.status === 'reading' && !b.wish && !sleep.has(b.id))
}

// ---- "Make this a sleep read?" (Hanna, 3 December 2026, (28)) -----------------------------

/** A book finished this many times is offered as a sleep read. */
export const SLEEP_ASK_TIMES = 3

export interface SleepAsk {
  /** the book finished 3 times (the first of its series, for a series) */
  book: Book
  /** for a series book: the whole series is asked about */
  series?: { key: string; name: string }
  /** the books the answer goes on: the book, or every book of its series */
  ids: string[]
}

/**
 * The books to ask "Make this a sleep read?" about in Waiting for you: each book (not a sleep
 * read, not a wish) she has finished 3 times, asked once. A series book asks about its whole
 * series, once for the series. An answer is kept on the books as `sleepAsked`.
 */
export function sleepAsks(books: Book[], groups: Groups = seriesGroups(books)): SleepAsk[] {
  const sleep = sleepReadIds(books)
  const out: SleepAsk[] = []
  const seen = new Set<string>()
  for (const b of books) {
    if (b.wish || b.sleepAsked || sleep.has(b.id) || timesRead(b) < SLEEP_ASK_TIMES) continue
    const g = groups.get(b.id)
    if (g?.key) {
      if (seen.has(g.key)) continue
      seen.add(g.key)
      const members = books.filter((x) => !x.wish && groups.get(x.id)?.key === g.key)
      if (members.some((x) => x.sleepAsked)) continue
      out.push({ book: b, series: { key: g.key, name: g.name }, ids: members.map((x) => x.id) })
    } else out.push({ book: b, ids: [b.id] })
  }
  return out
}

/** Her answer as patches (book id → patch): Yes marks it (or its series) a sleep read; both are remembered. */
export function answerSleepAsk(books: Book[], ask: SleepAsk, yes: boolean): Map<string, Partial<Book>> {
  const out = new Map<string, Partial<Book>>()
  for (const id of ask.ids) out.set(id, { sleepAsked: true })
  if (!yes) return out
  if (ask.series) for (const [id, patch] of markSleepSeries(books, ask.series.key, true)) out.set(id, { ...out.get(id), ...patch })
  else out.set(ask.book.id, { sleepAsked: true, sleepRead: true })
  return out
}

// ---- "Is this part of …?" ---------------------------------------------------------------

/** An author name made comparable: no capitals, dots, spaces or hyphens ("J.R.R." = "J. R. R."). */
export const authorKey = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\s.\-‐–]+/g, '')

export interface SeriesChoice {
  key: string
  name: string
  /** marked as a sleep read */
  sleep: boolean
}

export interface SeriesQuestion {
  book: Book
  /** the series of this book's author(s), on the shelf */
  choices: SeriesChoice[]
}

/** The new books to ask about, each with the series its author has on the shelf. */
export function seriesQuestions(books: Book[], from = SERIES_QUESTION_FROM): SeriesQuestion[] {
  const groups = seriesGroups(books)
  const sleep = sleepSeriesKeys(books, groups)
  const byAuthor = new Map<string, Map<string, SeriesChoice>>()
  for (const b of books) {
    const g = groups.get(b.id)
    if (!g?.key) continue
    for (const a of b.authors) {
      const k = authorKey(a)
      if (!k) continue
      const list = byAuthor.get(k) ?? new Map<string, SeriesChoice>()
      list.set(g.key, { key: g.key, name: g.name, sleep: sleep.has(g.key) })
      byAuthor.set(k, list)
    }
  }
  const out: SeriesQuestion[] = []
  for (const b of books) {
    if (b.seriesAsked || b.addedAt < from || groups.get(b.id)?.key) continue
    const choices = new Map<string, SeriesChoice>()
    for (const a of b.authors) for (const c of byAuthor.get(authorKey(a))?.values() ?? []) choices.set(c.key, c)
    if (choices.size) out.push({ book: b, choices: [...choices.values()].sort((x, y) => x.name.localeCompare(y.name)) })
  }
  return out
}

/** The answer "part of this series": the book takes the series' name, and is never asked again. */
export const joinSeries = (choice: SeriesChoice): Partial<Book> => ({
  series: choice.name,
  seriesAsked: true,
  ...(choice.sleep && { sleepSeries: choice.key }),
})

/** The answer "not in a series", remembered so it isn't asked again. */
export const notInSeries: Partial<Book> = { seriesAsked: true }

/**
 * Sleep reads count for the night before (Hanna, 28 December 2026): what she reads or finishes in
 * a sleep read before this hour goes on the day before, the evening she went to bed. Other books
 * keep the day she updates them. Only new updates: days already in the log never move.
 */
export const NIGHT_ENDS = 6

/** The day a sleep read updated at `at` counts for: before NIGHT_ENDS o'clock, the day before. */
export function nightDay(at: Date = new Date(), timeZone?: string): string {
  return localDay(new Date(at.getTime() - NIGHT_ENDS * 3_600_000), timeZone)
}

/**
 * Only in the app on her computer (never live): `localStorage['dev-clock'] = '02:30'` makes "now"
 * today at that time, so the night rule can be tried without waiting for 2am.
 */
function devNow(): Date {
  const storage = import.meta.env?.DEV ? deviceStorage() : undefined
  if (!storage) return new Date()
  const m = /^(\d{1,2}):(\d{2})$/.exec(storage.getItem('dev-clock') ?? '')
  if (!m) return new Date()
  const d = new Date()
  d.setHours(Number(m[1]), Number(m[2]), 0, 0)
  return d
}

/** The day an update of `book` made at `at` counts for: the night rule for a sleep read, else that day. */
export function readingDay(book: Book, books: Book[], at: Date = devNow(), timeZone?: string): string {
  const sleep = book.sleepRead || sleepReadIds(books).has(book.id)
  return sleep ? nightDay(at, timeZone) : localDay(at, timeZone)
}
