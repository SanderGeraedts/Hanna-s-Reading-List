import type { Book } from './library'
import { localDay, timesRead } from './library'
import type { Holiday } from './holidayStore'
import { releaseOf } from './calendarPage'

/**
 * Calendar extras (Hanna, grilled 29 November 2026, built 3 December):
 *
 * - Plan ahead: any pile book can go on a future day (`Book.planned`, an optional field, D-0002,
 *   so it syncs with the book and needs nothing from the server). Planning also puts it in Up
 *   next. On the day, Waiting for you says "Today you planned to start …" with Start and Not today.
 * - Release reminders: a card a week before a wanted book comes out, and on the day.
 * - Holiday dates as a small mark on the calendar.
 */

/** A book that can be planned: on her pile or Someday (or a wish), never read or started. */
export const plannable = (b: Book) => b.status === 'want' && timesRead(b) === 0

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)

/** The day this book is planned for, if it still counts. */
export const plannedDay = (b: Book): string | undefined => (plannable(b) && isDay(b.planned) ? b.planned : undefined)

/** Books planned for a day, by title. */
export function plannedOn(books: readonly Book[], day: string): Book[] {
  return books.filter((b) => plannedDay(b) === day).sort((a, b) => a.title.localeCompare(b.title))
}

/** Planned books whose day has come (today, or a day she let pass): oldest plan first. */
export function plannedDue(books: readonly Book[], today = localDay()): Book[] {
  return books
    .filter((b) => {
      const d = plannedDay(b)
      return !!d && d <= today
    })
    .sort((a, b) => a.planned!.localeCompare(b.planned!) || a.title.localeCompare(b.title))
}

/** Books she could plan: the pile (unread want books, no wishes), by title. */
export function planChoices(books: readonly Book[]): Book[] {
  return books.filter((b) => plannable(b) && !b.wish).sort((a, b) => a.title.localeCompare(b.title))
}

/** The day after `day` (yyyy-mm-dd). */
export function nextDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

export interface ReleaseReminder {
  book: Book
  /** the release day */
  when: string
  /** days to go: 0 = out today */
  days: number
  /** which card: the week before, or the day itself (each can be put away on its own) */
  kind: 'week' | 'day'
}

/** Wanted books (pile or wishlist) coming out today or within a week, soonest first. */
export function releaseReminders(books: readonly Book[], today = localDay()): ReleaseReminder[] {
  const out: ReleaseReminder[] = []
  for (const b of books) {
    if (b.status !== 'want' || timesRead(b) > 0) continue
    const r = releaseOf(b, today)
    if (!r || r.precision !== 'day') continue
    const days = daysBetween(today, r.when)
    if (days < 0 || days > 7) continue
    out.push({ book: b, when: r.when, days, kind: days === 0 ? 'day' : 'week' })
  }
  return out.sort((a, b) => a.days - b.days || a.book.title.localeCompare(b.book.title))
}

/** "Out today!", "Out tomorrow", "Out in 5 days". */
export function releaseText(r: Pick<ReleaseReminder, 'days'>): string {
  return r.days === 0 ? 'Out today!' : r.days === 1 ? 'Out tomorrow' : `Out in ${r.days} days`
}

/** The key that remembers she put a reminder away. */
export const releaseSeenKey = (r: ReleaseReminder) => `${r.book.id}@${r.when}@${r.kind}`

/** Whether a day falls in her holiday (Holiday mode's dates; ended early = over from that day). */
export function inHoliday(h: Holiday | undefined, day: string): boolean {
  if (!h?.f || !h.t) return false
  if (day < h.f || day > h.t) return false
  return !(h.e && day >= h.e)
}
