import type { Book } from './library'
import { localDay, timesRead } from './library'
import { detectSeries } from './series'
import { somedayBooks } from './someday'
import { isFoldedIn, shortId } from './somedayMonth/store'
import type { SdMonth, SdPick } from './somedayMonth/store'

/**
 * The Someday book of the month (T-0198, Hanna 11 December 2026): on the 1st of each month (in
 * practice the first time the app runs in a month without a pick) one random book from her Someday
 * bookcase becomes the month's challenge. The pick is saved (somedayMonth/store.ts, the `sdMonth`
 * extras key), so every device shows the same book; the draw itself is seeded by the month, so two
 * devices drawing at once mostly agree anyway.
 *
 * - **A free guest on the pile**: while its month runs and it is still on Someday, the book stands
 *   on the To read bookcase and in the pile row too (`guestId`, used by shelfFilter.applyView). It
 *   stays a Someday book by rule (nothing is written on the book), so it never counts toward the
 *   pile cap, the Pile x/15 meter or the swap question, and when the month ends unfinished it is
 *   simply on Someday again.
 * - **One "Pick another" a month** (`repick`): a different random Someday book; once used, gone.
 * - **Stars**: finishing the month's book within its month lights that month's star (`yearStars`).
 *   Months older than last month are folded into the star outcome only (`ensureSdMonth`), to keep
 *   the saved entry small.
 * - **Empty Someday**: nothing is picked or saved until there is a book to pick from.
 */

/** The first month with a pick (Hanna: "start now"). */
export const START_MONTH = '2026-12'

export const monthOf = (day: string) => day.slice(0, 7)

/** The month before `m` ('2026-01' → '2025-12'). */
export function prevMonth(m: string): string {
  const y = Number(m.slice(0, 4))
  const mo = Number(m.slice(5, 7))
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`
}

/** a series' name, the same however it is written */
const seriesKey = (name: string) => name.toLowerCase().replace(/[\s…]+/g, ' ').trim()

/**
 * Only books she can start straight away (Hanna, 11 December 2026): a standalone, the first book of
 * a series she hasn't begun, or the next book of a series she is reading through (the first one she
 * hasn't read after the furthest she has read, with no unread book before it). A series book whose
 * place in the series is unknown is left out, as is a series she is in the middle of reading.
 */
export function startable(books: readonly Book[]): (b: Book) => boolean {
  const series = detectSeries(books as Book[])
  const bySeries = new Map<string, Array<{ b: Book; index?: number }>>()
  for (const b of books) {
    const s = series.get(b.id)
    if (!s) continue
    const k = seriesKey(s.name)
    bySeries.set(k, [...(bySeries.get(k) ?? []), { b, index: s.index }])
  }
  return (b) => {
    const s = series.get(b.id)
    if (!s) return true
    if (s.index === undefined) return false
    const all = bySeries.get(seriesKey(s.name)) ?? []
    // one she is reading in the series: wait until she has finished it
    if (all.some((x) => x.b.id !== b.id && x.b.status === 'reading')) return false
    const read = all.filter((x) => timesRead(x.b) > 0 && x.index !== undefined).map((x) => x.index!)
    if (!read.length) return s.index <= 1
    const furthest = Math.max(...read)
    if (s.index <= furthest) return false
    // no unread book of hers between the furthest read and this one
    return !all.some((x) => x.b.id !== b.id && x.index !== undefined && x.index > furthest && x.index < s.index! && timesRead(x.b) === 0)
  }
}

/** The books a pick is drawn from: her Someday bookcase (no sleep reads, no let-go books), only standalones and a series' first or next book, in id order. */
export function candidates(books: readonly Book[]): Book[] {
  const ok = startable(books)
  return somedayBooks(books)
    .filter((b) => !b.someday?.letGo && ok(b))
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** FNV-1a: a small number from a string, the same everywhere. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A seeded draw from `list`: the same seed and list give the same book. */
export const draw = (list: readonly Book[], seed: string): Book | undefined => (list.length ? list[hash(seed) % list.length] : undefined)

/** The book a saved id stands for: the same id, or the one it is the start of. */
export function findBook(books: readonly Book[], id: string): Book | undefined {
  return books.find((b) => b.id === id) ?? books.find((b) => b.id.startsWith(id))
}

/** Did she finish this book within that month ('2026-12')? */
export const finishedIn = (b: Book | undefined, month: string) => !!b && (b.finished ?? []).some((d) => typeof d === 'string' && d.startsWith(month))

/**
 * Brought up to date for `today`: months older than last month folded into their star, and this
 * month's pick drawn when there is none yet and Someday has a book. The new value, or null when
 * nothing changes. Only call it once her books have loaded.
 */
export function ensureSdMonth(sd: SdMonth | undefined, books: readonly Book[], today = localDay(), now = Date.now()): SdMonth | null {
  const month = monthOf(today)
  const keepFrom = prevMonth(month)
  let changed = false
  const p: Record<string, SdPick> = { ...sd?.p }
  const y: Record<string, string> = { ...sd?.y }
  for (const [m, pick] of Object.entries(p)) {
    if (m >= keepFrom) continue
    const year = m.slice(0, 4)
    const row = (y[year] ?? '-'.repeat(12)).split('')
    row[Number(m.slice(5, 7)) - 1] = finishedIn(findBook(books, pick.b), m) ? '1' : '0'
    y[year] = row.join('')
    delete p[m]
    changed = true
  }
  if (month >= START_MONTH && !p[month] && !isFoldedIn(y, month)) {
    const book = draw(candidates(books), `${month}:1`)
    if (book) {
      p[month] = { b: shortId(book.id), u: now }
      changed = true
    }
  }
  if (!changed) return null
  return { ...(Object.keys(p).length && { p }), ...(Object.keys(y).length && { y }) }
}

/**
 * "Pick another" (once a month): a different random Someday book for this month. The new value, or
 * null when it was used already, there is no pick, or there is no other book to pick.
 */
export function repick(sd: SdMonth | undefined, books: readonly Book[], today = localDay(), now = Date.now()): SdMonth | null {
  const month = monthOf(today)
  const pick = sd?.p?.[month]
  if (!pick || pick.r) return null
  const was = findBook(books, pick.b)
  const book = draw(
    candidates(books).filter((b) => b.id !== was?.id && shortId(b.id) !== pick.b),
    `${month}:2`,
  )
  if (!book) return null
  return { ...sd, p: { ...sd!.p, [month]: { b: shortId(book.id), r: 1, u: Math.max(now, pick.u + 1) } } }
}

export interface MonthPick {
  month: string
  /** the month's book; undefined when it has left her shelf */
  book?: Book
  /** "Pick another" is used for this month */
  repicked: boolean
  /** finished within this month: the month's star is lit */
  done: boolean
  /** "Pick another" can be used: not used yet, and another Someday book to pick */
  canRepick: boolean
}

/** This month's pick, or null when there is none (Someday was empty). */
export function monthPick(sd: SdMonth | undefined, books: readonly Book[], today = localDay()): MonthPick | null {
  const month = monthOf(today)
  const pick = sd?.p?.[month]
  if (!pick) return null
  const book = findBook(books, pick.b)
  const others = candidates(books).filter((b) => b.id !== book?.id).length
  return { month, book, repicked: !!pick.r, done: finishedIn(book, month), canRepick: !pick.r && others > 0 }
}

/**
 * The month's guest on the pile: the id of this month's book while it is still on Someday (on the
 * Someday bookcase, not let go). It stands on the To read bookcase then, but is never counted as a
 * pile book (pileFill, the meter and the swap question don't see it).
 */
export function guestId(sd: SdMonth | undefined, books: readonly Book[], today = localDay()): string | undefined {
  const pick = sd?.p?.[monthOf(today)]
  if (!pick) return undefined
  const book = findBook(books, pick.b)
  if (!book) return undefined
  // the rule for picking (startable) is not asked again here: a picked book stays the month's guest
  return somedayBooks(books).some((b) => b.id === book.id && !b.someday?.letGo) ? book.id : undefined
}

/**
 * A month's star on the card: `star` her month's book finished within its month, `missed` a past
 * month without (or without a pick), `now` this month still to do, `future` a month to come,
 * `off` a month before the challenge began.
 */
export type StarState = 'star' | 'missed' | 'now' | 'future' | 'off'

/** The 12 stars of `year`. */
export function yearStars(sd: SdMonth | undefined, books: readonly Book[], year: number, today = localDay()): StarState[] {
  const current = monthOf(today)
  return Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${String(i + 1).padStart(2, '0')}`
    if (m < START_MONTH) return 'off'
    if (m > current) return 'future'
    const folded = sd?.y?.[String(year)]?.[i]
    if (folded === '1') return 'star'
    if (folded === '0') return 'missed'
    const pick = sd?.p?.[m]
    if (pick && finishedIn(findBook(books, pick.b), m)) return 'star'
    return m === current ? 'now' : 'missed'
  })
}

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The star's words, for a screen reader and a tooltip. */
export function starLabel(state: StarState, monthIndex: number): string {
  const name = MONTH_NAMES[monthIndex]
  switch (state) {
    case 'star':
      return `${name}: finished ⭐`
    case 'missed':
      return `${name}: not finished`
    case 'now':
      return `${name}: this month`
    case 'future':
      return `${name}: still to come`
    case 'off':
      return `${name}: before the challenge began`
  }
}
