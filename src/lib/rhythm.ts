import type { Book } from './library'
import { localDay } from './library'
import { readingDays } from './keptDays'
import { amountUnit } from './readingLog'
import { pagesByDay } from './statsMore'

/**
 * When I read most: on which weekdays and in which months the reading log
 * has days with reading.
 *
 * On the dashboard it was weekdays over the last twelve months and months of
 * this year (`scope: 'recent'`). On the Stats page (T-0080) both follow the
 * year she picked, or all of her reading for All time (`scope: 'period'`).
 */

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export interface Rhythm {
  /** reading days per weekday, Monday first */
  weekdays: number[]
  /** reading days per month of the year, January first */
  months: number[]
  /** "You read most on Sundays.", or undefined without reading days */
  line?: string
}

export function rhythm(
  books: Book[],
  year: number | 'all',
  today = localDay(),
  scope: 'recent' | 'period' = 'recent',
  kept?: ReadonlySet<string>,
): Rhythm {
  const days = readingDays(books, kept)
  const from = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`
  const prefix = year === 'all' ? '' : `${year}-`
  const weekdays = Array(7).fill(0)
  const months = Array(12).fill(0)
  for (const day of days) {
    const d = new Date(`${day}T12:00:00Z`)
    const counts = scope === 'period' ? day.startsWith(prefix) : day > from && day <= today
    if (counts) weekdays[(d.getUTCDay() + 6) % 7]++
    if (day.startsWith(prefix)) months[d.getUTCMonth()]++
  }
  const best = Math.max(...weekdays)
  if (best === 0) return { weekdays, months }
  const tops = weekdays.map((n, i) => (n === best ? WEEKDAY_NAMES[i] + 's' : null)).filter(Boolean) as string[]
  // with the count (T-0241): "You read most on Sundays (41 days)."
  const count = `${best} ${best === 1 ? 'day' : 'days'}`
  const line =
    tops.length === 1
      ? `You read most on ${tops[0]} (${count}).`
      : tops.length === 7
        ? 'You read just as often on every day of the week.'
        : `You read most on ${tops.slice(0, -1).join(', ')} and ${tops.at(-1)} (${count} each).`
  return { weekdays, months, line }
}

export interface WeekdayPages {
  /** average pages on each weekday, Monday first, rounded */
  pages: number[]
  /** "You read the most pages on Sundays: 34 on average." */
  line?: string
  /** too few days in the span yet to say much (under two weeks) */
  early: boolean
  /** books with reading in the span but no page count or length, so not counted */
  unknown: number
}

const dayNum = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000

/**
 * Pages per weekday (Hanna, 27 December 2026): the average pages she reads on each weekday,
 * counted over **every** Monday, Tuesday, … in the span (also the ones she didn't read on), so it
 * shows her habit and not only her good days. A year: 1 January up to today (a past year in
 * full); all years: from her first reading day; `recent`: the last twelve months. Listening
 * counts by the estimate, as in Pace; a book with no page count or length is left out.
 */
export function weekdayPages(books: Book[], year: number | 'all', today = localDay(), scope: 'recent' | 'period' = 'period'): WeekdayPages {
  const perDay = pagesByDay(books)
  const thisYear = Number(today.slice(0, 4))
  let from: string
  let to = today
  if (scope === 'recent') from = `${thisYear - 1}${today.slice(4)}`
  else if (year === 'all') from = [...perDay.keys()].filter((d) => d <= today).sort()[0] ?? today
  else {
    from = `${year}-01-01`
    if (year < thisYear) to = `${year}-12-31`
  }
  const sums = Array(7).fill(0)
  const counts = Array(7).fill(0)
  const start = dayNum(from)
  const end = dayNum(to)
  for (let n = start; n <= end; n++) counts[(new Date(n * 86_400_000).getUTCDay() + 6) % 7]++
  for (const [day, p] of perDay) {
    if (day < from || day > to) continue
    sums[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7] += p
  }
  const pages = sums.map((s, i) => (counts[i] ? Math.round(s / counts[i]) : 0))
  const unknown = books.filter(
    (b) => amountUnit(b) === 'percent' && Object.entries(b.readingLog ?? {}).some(([d, a]) => a > 0 && d >= from && d <= to),
  ).length
  const early = end - start + 1 < 14
  const best = Math.max(...pages)
  if (best === 0) return { pages, early, unknown }
  const tops = pages.map((n, i) => (n === best ? WEEKDAY_NAMES[i] + 's' : null)).filter(Boolean) as string[]
  const avg = `${best} ${best === 1 ? 'page' : 'pages'} on average`
  const line =
    tops.length === 1
      ? `You read the most pages on ${tops[0]}: ${avg}.`
      : tops.length === 7
        ? 'You read just as many pages on every day of the week.'
        : `You read the most pages on ${tops.slice(0, -1).join(', ')} and ${tops.at(-1)}: ${avg}.`
  return { pages, line, early, unknown }
}
