import type { Book } from './library'
import { localDay } from './library'
import { addDay, lastSunday, yourWeek } from './yourWeek'
import type { CompareLine } from './yearCompare'

/**
 * Week compare on the Stats page (Hanna, 3 December 2026, TODO LIST part 2, item 9): this week
 * against last week, in pages and minutes. Weeks start on Monday. A fair comparison mid-week:
 * this week so far (Monday to today) against last week up to the same weekday, with last week's
 * full total beside it. Pages and minutes come from the reading log exactly as Your week counts
 * them, so sleep reads never add pages or time. Nothing is saved.
 */

export interface WeekAmount {
  pages: number
  minutes: number
}

export interface WeekCompare {
  /** Monday of this week */
  from: string
  /** today */
  today: string
  /** this week, Monday to today */
  now: WeekAmount
  /** last week, Monday to the same weekday as today */
  lastSoFar: WeekAmount
  /** all of last week, Monday to Sunday */
  lastFull: WeekAmount
  /** "Wednesday": today's weekday, for "by Wednesday" */
  weekday: string
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** Podcast minutes (T-0157) from Monday of the week of `to` up to `to` (Hanna, 17 Dec 2026: podcasts count as listened). */
const podcastMinutes = (podcasts: Readonly<Record<string, number>> | undefined, from: string, to: string) =>
  Math.round(Object.entries(podcasts ?? {}).reduce((sum, [day, m]) => (day >= from && day <= to && m > 0 ? sum + m : sum), 0))

const amount = (books: readonly Book[], to: string, podcasts?: Readonly<Record<string, number>>): WeekAmount => {
  const w = yourWeek(books, to)
  return { pages: w.pages, minutes: w.minutes + podcastMinutes(podcasts, w.from, to) }
}

/** `podcasts`: her podcast minutes per day; they add to the minutes listened. */
export function weekCompare(books: readonly Book[], today = localDay(), podcasts?: Readonly<Record<string, number>>): WeekCompare {
  const w = yourWeek(books, today)
  const weekdayIndex = w.days.findIndex((d) => d.day === today)
  return {
    from: w.from,
    today,
    now: amount(books, today, podcasts),
    lastSoFar: amount(books, addDay(today, -7), podcasts),
    lastFull: amount(books, lastSunday(today), podcasts),
    weekday: WEEKDAYS[weekdayIndex],
  }
}

/** Whether there is anything to show: reading this week or last week. */
export const hasWeekCompare = (c: WeekCompare) => c.now.pages + c.now.minutes + c.lastFull.pages + c.lastFull.minutes > 0

/**
 * This week's number against last week's at the same point: "↑ 12 vs last week". Like the year
 * compare, a last week with nothing reads "last week: nothing", and down is never a failure.
 */
export function weekLine(now: number, then: number, unit: string): CompareLine {
  if (then === 0) return { text: 'last week: nothing', spoken: 'nothing last week by this day', kind: 'none' }
  const diff = now - then
  const n = Math.abs(diff).toLocaleString('en-GB')
  if (diff === 0) return { text: 'same as last week', spoken: 'the same as last week by this day', kind: 'same' }
  if (diff > 0) return { text: `↑ ${n} vs last week`, spoken: `${n} ${unit} more than last week by this day`, kind: 'up' }
  return { text: `↓ ${n} vs last week`, spoken: `${n} ${unit} fewer than last week by this day`, kind: 'down' }
}
