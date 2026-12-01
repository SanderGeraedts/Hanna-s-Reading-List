import type { Book } from '../library'
import { formatsOf, localDay } from '../library'
import { addDays, daysBetween } from '../creatures/days'
import { seededHash } from '../creatures/hash'
import { daysToFinish, PACE_DAYS } from '../finishEstimate'
import { seriesGroups } from '../series'
import { sleepReadIds } from '../sleepSeries'
import { notOutYet } from '../upcoming'
import { ORDER_DAYS, ORDER_TIP, ORDER_TIP_FAST, ORDERS_START } from './numbers'
import { startDays } from './rescue'

/**
 * Customer orders in the bookshop (T-0136, D-0104 §1–5). One order at a time, replayed day by
 * day from ORDERS_START out of her books and the clock alone: nothing about an order is saved,
 * so every device works out the same order.
 *
 * - A customer comes on ORDERS_START, and again on the day after an order is filled or ended.
 * - The candidates on that day are judged on her books as they stood at the end of the day
 *   before: a book she was reading that she would finish within ORDER_DAYS days at her pace, or
 *   the next book of a series she is in whose length fits ORDER_DAYS days at her pace. Never a
 *   sleep read, a wish, a did-not-finish book or a book that isn't out yet.
 * - Several candidates: a seeded hash of the day picks one. None: no customer, try tomorrow.
 * - The first finish of the book on or after the order day fills it: ORDER_TIP_FAST within
 *   ORDER_DAYS days, ORDER_TIP after that.
 * - A book that became a wish or was marked did-not-finish ends the order without a tip, on the
 *   day it was last changed (`editedAt`); the next customer comes the day after. A book removed
 *   from her shelf leaves no trace to replay, so the replay simply works out the days again
 *   without it (D-0104 Consequences: fixing the past can change an order).
 */

export interface Order {
  /** the day the customer came */
  day: string
  /** the book's id */
  id: string
  book: Book
  /** the day it was filled, or null while it is open or after it ended */
  filled: string | null
  /** the day it ended without a fill (the book became a wish or did-not-finish), or null */
  ended: string | null
  /** coins tipped on the fill day; 0 while open or after it ended */
  tip: number
  /** the last day the fast tip holds: ORDER_DAYS days after the order day */
  lastFastDay: string
}

/** Where an open order stands on `today`: days left of the week (0 = the last day), or past it. */
export function orderDaysLeft(order: Order, today: string): number {
  return daysBetween(today, order.lastFastDay)
}

/** The tip an open order would bring if it were filled on `day`. */
export const tipOn = (order: Pick<Order, 'day'>, day: string) => (daysBetween(order.day, day) <= ORDER_DAYS ? ORDER_TIP_FAST : ORDER_TIP)

const shareDays = (b: Book) =>
  Object.entries(b.readingLog ?? {})
    .filter(([, share]) => share > 0)
    .sort(([a], [c]) => (a < c ? -1 : a > c ? 1 : 0))

/** The day a book was last changed: when it became a wish or did-not-finish, as near as is known. */
const changedDay = (b: Book) => localDay(new Date(b.editedAt ?? b.addedAt))

/** A book that is now a wish or did-not-finish: the day it stopped being one she could fill. */
const goneOn = (b: Book): string | null => (b.wish || b.status === 'dnf' ? changedDay(b) : null)

const finishedIn = (b: Book, from: string, to: string) => (b.finished ?? []).some((f) => f >= from && f <= to)

/** Whether she had read the book at least once by the end of `day`. */
const readBy = (b: Book, day: string) => (b.finished ?? []).some((f) => f <= day) || (!b.finished?.length && b.status === 'read' && changedDay(b) <= day)

/**
 * How far into the book she was at the end of `day`: what she has now (all of it for a finish
 * after that day), less what the reading log says she read after it.
 */
function progressAt(b: Book, day: string): number {
  const nextFinish = [...(b.finished ?? [])].sort().find((f) => f > day)
  const until = nextFinish ?? '9999-12-31'
  const now = nextFinish ? 1 : Math.min(1, b.progress ?? 0)
  const after = shareDays(b)
    .filter(([d]) => d > day && d <= until)
    .reduce((n, [, s]) => n + s, 0)
  return Math.max(0, Math.min(1, now - after))
}

/** The book as it stood at the end of `day`, for the pace sum: its log and starts up to then. */
function asOf(b: Book, day: string): Book {
  const readingLog = Object.fromEntries(Object.entries(b.readingLog ?? {}).filter(([d]) => d <= day))
  return { ...b, status: 'reading', progress: progressAt(b, day), readingLog, started: (b.started ?? []).filter((d) => d <= day) }
}

/** Whether she was reading the book at the end of `day` (a sleep read and a wish never count). */
function wasReading(b: Book, day: string): boolean {
  const begun = startDays(b).filter((d) => d <= day).at(-1)
  if (!begun || finishedIn(b, begun, day)) return false
  const gone = goneOn(b)
  if (gone) return gone > day
  return b.status === 'reading' || (b.finished ?? []).some((f) => f > day)
}

const listensOnly = (b: Book) => {
  const f = formatsOf(b)
  return f.length > 0 && f.every((x) => x === 'audiobook' || x === 'storytel') && !!b.minutes
}

/** Pages and minutes a day she read over the PACE_DAYS before `day`, days without reading included. */
function paceBefore(books: readonly Book[], day: string): { pages: number; minutes: number } {
  const from = addDays(day, -PACE_DAYS)
  const to = addDays(day, -1)
  let pages = 0
  let minutes = 0
  for (const b of books)
    for (const [d, share] of shareDays(b)) {
      if (d < from || d > to) continue
      if (b.pages) pages += share * b.pages
      if (b.minutes) minutes += share * b.minutes
    }
  return { pages: pages / PACE_DAYS, minutes: minutes / PACE_DAYS }
}

/** Whether a book she hasn't started fits ORDER_DAYS days at her pace before `day`. */
function fitsAtPace(b: Book, pace: { pages: number; minutes: number }): boolean {
  if (listensOnly(b)) return pace.minutes > 0 && Math.ceil(b.minutes! / pace.minutes - 1e-9) <= ORDER_DAYS
  return !!b.pages && pace.pages > 0 && Math.ceil(b.pages / pace.pages - 1e-9) <= ORDER_DAYS
}

/**
 * The books a customer could order on `day`, judged on her shelf at the end of the day before,
 * in a settled order (by id). `shelf` holds no wishes; `sleep` is the shelf's sleep reads.
 */
export function orderCandidates(books: readonly Book[], day: string, sleep = sleepReadIds(books as Book[])): Book[] {
  const before = addDays(day, -1)
  const shelf = books.filter((b) => !b.wish || (goneOn(b) ?? '') > before)
  const ok = (b: Book) => !sleep.has(b.id) && !notOutYet(b, day)
  const out = new Map<string, Book>()

  // a book she was reading that she would finish within the week at her pace
  for (const b of shelf) {
    if (!ok(b) || !wasReading(b, before)) continue
    const left = daysToFinish(asOf(b, before), day)
    if (left !== null && left <= ORDER_DAYS) out.set(b.id, b)
  }

  // the next book of a series she is in, on her shelf, not started yet, that fits the week
  const pace = paceBefore(shelf, day)
  const groups = seriesGroups(shelf)
  const series = new Map<string, Book[]>()
  for (const b of shelf) {
    const g = groups.get(b.id)
    if (g?.key) series.set(g.key, [...(series.get(g.key) ?? []), b])
  }
  for (const members of series.values()) {
    if (members.length < 2 || members.some((b) => sleep.has(b.id))) continue
    const at = (b: Book) => groups.get(b.id)?.index
    const sorted = [...members].sort((a, b) => (at(a) ?? 999) - (at(b) ?? 999) || (a.id < b.id ? -1 : 1))
    const i = sorted.findIndex((b) => !readBy(b, before))
    if (i <= 0) continue // nothing read yet (not a series she is in), or every book read
    const next = sorted[i]
    const prev = at(sorted[i - 1])
    const here = at(next)
    // a number missing in between is a book she doesn't have: that one comes first
    if (prev !== undefined && here !== undefined && Math.floor(here) - Math.floor(prev) > 1) continue
    if (!ok(next) || startDays(next).some((d) => d <= before)) continue
    const gone = goneOn(next)
    if (gone && gone <= before) continue
    if (fitsAtPace(next, pace)) out.set(next.id, next)
  }
  return [...out.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/** Every order from `start` to `today`, oldest first; the last one may still be open. */
export function deriveOrders(books: readonly Book[], today: string, start = ORDERS_START): Order[] {
  const sleep = sleepReadIds(books as Book[])
  const orders: Order[] = []
  let day = start
  while (day <= today) {
    const candidates = orderCandidates(books, day, sleep)
    if (candidates.length === 0) {
      day = addDays(day, 1)
      continue
    }
    const book = candidates[seededHash(`order:${day}`) % candidates.length]
    const filled = [...(book.finished ?? [])].sort().find((f) => f >= day && f <= today) ?? null
    const gone = filled ? null : goneOn(book)
    const ended = gone ? (gone < day ? day : gone > today ? today : gone) : null
    orders.push({
      day,
      id: book.id,
      book,
      filled,
      ended,
      tip: filled ? tipOn({ day }, filled) : 0,
      lastFastDay: addDays(day, ORDER_DAYS),
    })
    if (filled) day = addDays(filled, 1)
    else if (ended) day = addDays(ended, 1)
    else break
  }
  return orders
}

/** The order still open on `today`, if any. */
export const openOrder = (orders: readonly Order[]): Order | null => {
  const last = orders.at(-1)
  return last && !last.filled && !last.ended ? last : null
}
