import type { Book } from './library'
import { localDay } from './library'
import { MINUTES_PER_PAGE } from './listening'
import { amountUnit } from './readingLog'
import { periodStats } from './stats'
import { SOMEDAY_FROM, pileBooks, pileStateAt, sleepShelfIds } from './someday'

/**
 * More goals (Hanna, 29 November 2026), next to the books goal for the year:
 * - a monthly goal, in books or in pages, the same every month until she changes it, suggested
 *   from her pace, with a ring on the dashboard;
 * - a pages goal for the year (e.g. 15,000 pages);
 * - a pile goal: shrink the want-to-read pile by N this year.
 * Listening counts as pages too, by the app's estimate (her rule). Saved in the extras entry
 * (D-0107) as `goals`, a few dozen bytes; nothing on the server changes.
 */

export type { MoreGoals } from './moreGoalsStore'
export { cleanMoreGoals } from './moreGoalsStore'
import type { MoreGoals } from './moreGoalsStore'

/** Pages read on the days `inside` accepts, a minute listened counting by the page estimate. */
export function pagesRead(books: readonly Book[], inside: (day: string) => boolean): number {
  let pages = 0
  for (const b of books)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!(amount > 0) || !inside(day)) continue
      const unit = amountUnit(b)
      if (unit === 'time') pages += (amount * b.minutes!) / MINUTES_PER_PAGE
      else if (unit === 'pages') pages += amount * b.pages!
    }
  return Math.round(pages)
}

const monthOf = (day: string) => day.slice(0, 7)

/** This month's progress towards the monthly goal. */
export function monthProgress(books: Book[], goal: NonNullable<MoreGoals['m']>, today = localDay()) {
  const ym = monthOf(today)
  const done =
    goal.k === 'b'
      ? periodStats(books, { kind: 'month', year: Number(ym.slice(0, 4)), month: Number(ym.slice(5, 7)) }).books
      : pagesRead(books, (d) => d.startsWith(`${ym}-`))
  return { done, goal: goal.n, share: Math.min(1, done / goal.n) }
}

/** A monthly goal suggested from her pace: the average of her last 3 full months, at least 1 book or 100 pages. */
export function suggestMonthly(books: Book[], kind: 'b' | 'p', today = localDay()): number {
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  const months = [1, 2, 3].map((k) => {
    const d = new Date(y, m - 1 - k, 1)
    return { year: d.getFullYear(), month: d.getMonth() + 1 }
  })
  const per = months.map(({ year, month }) =>
    kind === 'b'
      ? periodStats(books, { kind: 'month', year, month }).books
      : pagesRead(books, (d) => d.startsWith(`${year}-${String(month).padStart(2, '0')}-`)),
  )
  const avg = per.reduce((s, x) => s + x, 0) / per.length
  return kind === 'b' ? Math.max(1, Math.round(avg)) : Math.max(100, Math.round(avg / 50) * 50)
}

/** Pages read so far in a year. */
export const yearPages = (books: readonly Book[], year: number) => pagesRead(books, (d) => d.startsWith(`${year}-`))

/** Whether a book stood on her pile at the start of `day`: added before it, not yet started or finished. */
function onPileAt(b: Book, day: string): boolean {
  if (b.wish) return false
  if (localDay(new Date(b.addedAt)) >= day) return false
  // the big move to Someday (D-0133) doesn't count: the pile's start is the new, smaller pile
  if (pileStateAt(b, day) !== 'pile') return false
  const began = [...(b.started ?? []), ...(b.finished ?? []), ...Object.keys(b.readingLog ?? {})].sort()[0]
  if (began) return began >= day
  // nothing noted: on the pile while she still wants to read it
  return b.status === 'want'
}

/** How many books stood on her pile at the start of `day`, sleep reads left out (T-0253: a past year's pile). */
export function pileOnDay(books: Book[], day: string): number {
  const sleep = sleepShelfIds(books)
  return books.filter((b) => !sleep.has(b.id) && onPileAt(b, day)).length
}

/** The pile goal's progress: how many books smaller the pile is now than on 1 January. */
export function pileProgress(books: Book[], year: number, today = localDay()) {
  // a year that began before the Someday shelf starts counting on the day it began (D-0133)
  const from = `${year}-01-01` < SOMEDAY_FROM && today >= SOMEDAY_FROM ? SOMEDAY_FROM : `${year}-01-01`
  // sleep reads wait on the sleep shelf (3 December): left out on both sides, so the move to it
  // doesn't look like the pile shrank
  const sleep = sleepShelfIds(books)
  const start = books.filter((b) => !sleep.has(b.id) && onPileAt(b, from)).length
  const now = pileBooks(books, sleep).length
  return { start, now, shrunk: Math.max(0, start - now), past: today.slice(0, 4) !== String(year) }
}
