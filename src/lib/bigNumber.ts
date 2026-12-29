import type { Book } from './library'
import { localDay } from './library'
import type { Streak } from './insights'
import { readToday } from './dayPart'

/**
 * The big number on the dashboard's greeting card (T-0275 Design 5a): the pages she read today or,
 * until she logs, the last day that had a number. All counted by `readToday`, so a sleep read never
 * adds pages. Never a 0 and never how long ago (D-0105).
 */
export interface BigNumber {
  /** "Today", "Yesterday", "Friday" (within the last 6 days) or "Last time" */
  label: string
  day: string
  /** today's own number; an earlier day's is shown in a softer colour */
  today: boolean
  value: number
  unit: string
  /** "+ 45 min listened", on a day with pages and minutes */
  extra: string | null
  /** the books of that day, most read first */
  books: Book[]
}

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY

const labelOf = (day: string, today: string) => {
  const ago = dayNumber(today) - dayNumber(day)
  if (ago === 0) return 'Today'
  if (ago === 1) return 'Yesterday'
  if (ago <= 6) return new Date(dayNumber(day) * MS_DAY).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
  return 'Last time'
}

export function bigNumber(books: readonly Book[], today = localDay()): BigNumber | null {
  const days = new Set<string>()
  for (const b of books) for (const [d, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0 && d <= today) days.add(d)
  for (const day of [...days].sort().reverse()) {
    const r = readToday(books, day)
    if (!r.pages && !r.minutes) continue
    return {
      label: labelOf(day, today),
      day,
      today: day === today,
      value: r.pages || r.minutes,
      unit: r.pages ? (r.pages === 1 ? 'page' : 'pages') : 'min listened',
      extra: r.pages && r.minutes ? `+ ${r.minutes.toLocaleString('en-GB')} min listened` : null,
      books: r.books,
    }
  }
  return null
}

/** "22 days in a row", or null without a streak. */
export const streakWords = (s: Pick<Streak, 'current'>): string | null =>
  s.current > 0 ? `${s.current} ${s.current === 1 ? 'day' : 'days'} in a row` : null

/** What a screen reader hears: "Today: 343 pages. 22 days in a row." */
export function numberSentence(n: BigNumber, streak: string | null): string {
  const extra = n.extra ? `, ${n.extra.replace('+ ', 'and ')}` : ''
  return `${n.label}: ${n.value.toLocaleString('en-GB')} ${n.unit}${extra}.${streak ? ` ${streak}.` : ''}`
}
