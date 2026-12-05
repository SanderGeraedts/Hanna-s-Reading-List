import type { Book } from './library'
import { localDay, timesRead } from './library'
import { seriesGroups } from './series'
import { amountUnit } from './readingLog'
import { sleepReadIds } from './sleepSeries'
import { upNextList } from './upNext'
import type { Columns } from './dashboardLayout'
import { DEFAULT_LAYOUT } from './dashboardLayout'
import { concertLines } from './concerts'
import type { Concert } from './concerts'

/**
 * The dashboard's morning and evening view (Hanna, 29 November 2026): in the morning today's plan,
 * the fact of the day and the checkout puzzle come first; from 17:00 what she read today, her
 * streak and a "read a bit more?" nudge. Only the default order changes: a dashboard she arranged
 * herself keeps her order. Worked out from the clock and her books; nothing is saved.
 */

export type DayPart = 'morning' | 'evening'

/** The evening starts at 17:00 (her choice); a new day starts as a morning again. */
export const EVENING_HOUR = 17

export const dayPart = (now: Date = new Date()): DayPart => (now.getHours() >= EVENING_HOUR ? 'evening' : 'morning')

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i])

/** Whether the Today blocks are still in the app's own order (she never arranged them). */
export const isDefaultToday = (cols: Columns) => same(cols[0], DEFAULT_LAYOUT.sections.today[0]) && same(cols[1], DEFAULT_LAYOUT.sections.today[1])

/** `id` moved to straight after `after` (to the top when `after` isn't there). */
const moveAfter = <T extends string>(list: readonly T[], id: T, after: T): T[] => {
  if (!list.includes(id)) return [...list]
  const rest = list.filter((x) => x !== id)
  rest.splice(rest.indexOf(after) + 1, 0, id)
  return rest
}

/**
 * The Today blocks for this part of the day. Her own arrangement comes back untouched; the
 * default gets the fact of the day (with the checkout puzzle) up in the morning and down in the
 * evening, and Your week straight under Reading today in the evening.
 */
export function timeOfDayColumns(cols: Columns, part: DayPart): Columns {
  if (!isDefaultToday(cols)) return cols
  if (part === 'morning') return [[...cols[0]], moveAfter(cols[1], 'fact', 'waiting')] as Columns
  const right = cols[1].filter((x) => x !== 'fact')
  return [moveAfter(cols[0], 'yourweek', 'readingtoday'), cols[1].includes('fact') ? [...right, 'fact'] : right] as Columns
}

export interface ReadToday {
  /** any reading logged today, a sleep read too */
  read: boolean
  pages: number
  minutes: number
  /** the books she read in today, most first; no sleep reads */
  books: Book[]
}

/** What she read today, from the reading log (like Your week: sleep reads count as reading, not as pages). */
export function readToday(books: readonly Book[], today = localDay()): ReadToday {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  let read = false
  let pages = 0
  let minutes = 0
  const inBooks: Array<{ b: Book; amount: number }> = []
  for (const b of shelf) {
    const amount = b.readingLog?.[today] ?? 0
    if (!(amount > 0)) continue
    read = true
    if (sleep.has(b.id)) continue
    const unit = amountUnit(b)
    if (unit === 'pages') pages += amount * b.pages!
    else if (unit === 'time') minutes += amount * b.minutes!
    inBooks.push({ b, amount })
  }
  inBooks.sort((x, y) => y.amount - x.amount || x.b.title.localeCompare(y.b.title))
  return { read, pages: Math.round(pages), minutes: Math.round(minutes), books: inBooks.map((x) => x.b) }
}

const titles = (books: readonly Book[]) =>
  books.length <= 2 ? books.map((b) => b.title).join(' and ') : `${books[0].title}, ${books[1].title} and ${books.length - 2} more`

/** "Today you read 34 pages of Dune." — or null when she hasn't read yet today. */
export function eveningLine(r: ReadToday): string | null {
  if (!r.read) return null
  const parts = [r.pages > 0 && `${r.pages} ${r.pages === 1 ? 'page' : 'pages'}`, r.minutes > 0 && `${r.minutes} min listened`].filter(Boolean)
  if (r.books.length === 0) return 'Today you read before sleep. 🌙'
  return parts.length ? `Today you read ${parts.join(' and ')} of ${titles(r.books)}.` : `Today you read in ${titles(r.books)}.`
}

/** The evening nudge: gentle, never a must. */
export function nudgeLine(r: ReadToday, streak: number): string {
  if (!r.read) return streak > 0 ? `Read a bit more? A few pages tonight keeps your ${streak}-day streak going. 🔥` : 'Read a bit more? A few pages tonight starts a streak.'
  return 'Read a bit more? One more chapter before bed? 🌙'
}

/** The morning's plan: the books she is on, or else the first of Up next to start. */
export function morningPlan(books: readonly Book[]): string | null {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  const day = shelf.filter((b) => b.status === 'reading' && !sleep.has(b.id))
  if (day.length) {
    const b = day[0]
    const pct = Math.round((b.progress ?? 0) * 100)
    return day.length === 1 ? `Today's plan: read on in ${b.title}${pct > 0 ? ` (${pct}%)` : ''}.` : `Today's plan: read on in ${titles(day)}.`
  }
  const next = upNextList(books)[0]
  return next ? `Today's plan: start ${next.title}, first on Up next.` : null
}

/**
 * The darts night nudge (Hanna, 3 December 2026, TODO LIST part 2, item 8): on the morning of a
 * darts day (from her darts calendar) the strip says so. Only in the app; no push.
 */
export const DARTS_NIGHT_LINE = 'Darts night tonight: pages count double! 🎯'

/**
 * The morning strip's lines: her concert first (Hanna, 5 December 2026: "How did it go? 🎼" the
 * morning after, "Good luck tonight! 🎼" on the day, a countdown from two weeks before), then the
 * darts night nudge on a darts day, then today's plan.
 */
export function morningLines(books: readonly Book[], today = localDay(), dartsDays?: ReadonlySet<string>, concerts?: readonly Concert[]): string[] {
  return [...concertLines(concerts, today), dartsDays?.has(today) ? DARTS_NIGHT_LINE : null, morningPlan(books)].filter((x): x is string => !!x)
}

// ---- goodnight (Hanna, 3 December 2026, TODO LIST part 5, item 17) ------------------------------

/**
 * From 22:00 the evening strip says goodnight. Only the strip's words change: the dashboard's
 * order and the current-book logic stay the evening's (`dayPart` is still 'evening').
 */
export const NIGHT_HOUR = 22

/** The strip's words for this moment: 'night' from 22:00 until midnight. */
export const textPart = (now: Date = new Date()): DayPart | 'night' => (now.getHours() >= NIGHT_HOUR ? 'night' : dayPart(now))

/** "Tonight: The Sleepy Series, book 3 🌙": the sleep read she's on, or one she listened to today. */
export function tonightLine(books: readonly Book[], today = localDay()): string | null {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  const lastStart = (b: Book) => [...(b.started ?? [])].sort().at(-1) ?? ''
  const on =
    shelf.filter((b) => sleep.has(b.id) && b.status === 'reading').sort((a, b) => lastStart(b).localeCompare(lastStart(a)))[0] ??
    shelf.find((b) => sleep.has(b.id) && (b.readingLog?.[today] ?? 0) > 0)
  if (!on) return null
  const g = seriesGroups(shelf).get(on.id)
  if (g?.key) return `Tonight: ${g.name}${typeof g.index === 'number' && g.index > 0 ? `, book ${g.index}` : ''} 🌙`
  return `Tonight: ${on.title} 🌙`
}

/** The day after `day` (yyyy-mm-dd). */
const dayAfter = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** "Tomorrow: darts night 🎯 · start Dune 📅", or null when tomorrow holds nothing planned. */
export function tomorrowLine(books: readonly Book[], today = localDay(), dartsDays?: ReadonlySet<string>): string | null {
  const tomorrow = dayAfter(today)
  const bits: string[] = []
  if (dartsDays?.has(tomorrow)) bits.push('darts night 🎯')
  const planned = books.filter((b) => b.status === 'want' && timesRead(b) === 0 && b.planned === tomorrow).sort((a, b) => a.title.localeCompare(b.title))
  if (planned.length) bits.push(`start ${titles(planned)} 📅`)
  return bits.length ? `Tomorrow: ${bits.join(' · ')}` : null
}

/**
 * The goodnight lines, in order: tonight's sleep read, what she read today, her dog asleep in its
 * basket (her dog's name comes from her own saved data; no line without a dog), and tomorrow.
 */
export function goodnightLines(input: { books: readonly Book[]; today?: string; dogName?: string; dartsDays?: ReadonlySet<string> }): string[] {
  const today = input.today ?? localDay()
  const name = input.dogName?.trim()
  return [
    tonightLine(input.books, today),
    eveningLine(readToday(input.books, today)),
    name ? `${name} is fast asleep in the basket. 💤` : null,
    tomorrowLine(input.books, today, input.dartsDays),
  ].filter((x): x is string => !!x)
}
