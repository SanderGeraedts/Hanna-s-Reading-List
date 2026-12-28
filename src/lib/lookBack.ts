import type { Book } from './library'
import { allFinishes } from './stats'
import { readingDays } from './keptDays'
import { guessStep, peekDue, revealDue } from './predictYear'
import type { Guesses } from './predictYear'
import { SEASON_ICON, previousSeasonSpan, seasonSpan, seasonSpanLabel } from './garden/seasons'
import type { SeasonSpan } from './garden/seasons'

/**
 * 🎞️ Look back, a tab of My year (Hanna, 28 December 2026, T-0273): the year so far, the year's
 * story, month wrap-ups, season stories, the Pop-up book and Predict your year in one place.
 * Everything here is worked out from her books and the existing "seen" marks; nothing is stored.
 */

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

/** What the 🔮 Predict card offers today, or null outside its three windows (Design 3). */
export type LookBackPredict =
  | { kind: 'guess'; year: number; started: boolean }
  | { kind: 'peek'; year: number }
  | { kind: 'reveal'; year: number }

/**
 * 1–14 January before the guesses are sealed: make them; July before the sneak peek was seen: the
 * peek; from 31 December with sealed guesses: the reveal in the year's story (through January,
 * when the new year's guessing isn't on).
 */
export function lookBackPredict(guesses: Guesses | undefined, today: string): LookBackPredict | null {
  const year = Number(today.slice(0, 4))
  const month = today.slice(5, 7)
  const day = Number(today.slice(8, 10))
  const g = guesses?.[year]
  if (month === '01' && day <= 14 && !g?.sealed) return { kind: 'guess', year, started: guessStep(g) > 0 }
  if (peekDue(g, year, today)) return { kind: 'peek', year }
  if (today.slice(5) === '12-31' && revealDue(g, year, today)) return { kind: 'reveal', year }
  if (month === '01' && revealDue(guesses?.[year - 1], year - 1, today)) return { kind: 'reveal', year: year - 1 }
  return null
}

/** Books finished in a year up to `today` (each book once). */
export function finishedSoFar(books: readonly Book[], year: number, today: string): number {
  const ids = new Set<string>()
  for (const f of allFinishes(books as Book[])) if (f.day && f.day.startsWith(`${year}-`) && f.day <= today && !f.book.wish) ids.add(f.book.id)
  return ids.size
}

export interface MonthChip {
  year: number
  month: number
  /** `Dec`, or `Dec so far` for this month */
  label: string
  /** `December 2026 wrap-up` */
  name: string
}

/**
 * The month wrap-ups to pick from, latest first: months up to this one, with a finished book or a
 * reading day.
 */
export function monthChips(books: readonly Book[], year: number, today: string, kept?: ReadonlySet<string>): MonthChip[] {
  const thisYear = Number(today.slice(0, 4))
  if (year > thisYear) return []
  const last = year === thisYear ? Number(today.slice(5, 7)) : 12
  const active = new Set<number>()
  for (const f of allFinishes(books as Book[])) if (f.day?.startsWith(`${year}-`) && !f.book.wish) active.add(Number(f.day.slice(5, 7)))
  for (const d of readingDays(books as Book[], kept)) if (d.startsWith(`${year}-`) && d <= today) active.add(Number(d.slice(5, 7)))
  const out: MonthChip[] = []
  for (let m = last; m >= 1; m--) {
    if (!active.has(m)) continue
    const now = year === thisYear && m === last
    out.push({ year, month: m, label: now ? `${MONTHS_SHORT[m - 1]} so far` : MONTHS_SHORT[m - 1], name: `${MONTHS_LONG[m - 1]} ${year} wrap-up` })
  }
  return out
}

/** The first day she finished a book or read, or null. */
function firstActivity(books: readonly Book[], kept?: ReadonlySet<string>): string | null {
  let first: string | null = null
  for (const f of allFinishes(books as Book[])) if (f.day && !f.book.wish && (!first || f.day < first)) first = f.day
  for (const d of readingDays(books as Book[], kept)) if (!first || d < first) first = d
  return first
}

/** Ended seasons, latest first, back to her first season with a finished book or reading day. */
export function endedSeasons(books: readonly Book[], today: string, kept?: ReadonlySet<string>): SeasonSpan[] {
  const first = firstActivity(books, kept)
  if (!first) return []
  const out: SeasonSpan[] = []
  for (let s = previousSeasonSpan(today); s && s.to >= first && out.length < 400; s = previousSeasonSpan(s.from)) out.push(s)
  return out
}

/** `🍂 Autumn 2026` */
export const seasonChipLabel = (s: SeasonSpan) => `${SEASON_ICON[s.season]} ${seasonSpanLabel(s)}`

const dayMonth = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS_LONG[Number(day.slice(5, 7)) - 1]}`

/** The day after `day` (yyyy-mm-dd). */
function nextDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** `❄️ Winter 2026–27 ends on 28 February; its story is ready on 1 March.` */
export function seasonNowLine(today: string): string | null {
  const now = seasonSpan(today)
  if (!now) return null
  return `${seasonChipLabel(now)} ends on ${dayMonth(now.to)}; its story is ready on ${dayMonth(nextDay(now.to))}.`
}

/** The season she is in, and how many books she finished in it so far. */
export function seasonBooks(books: readonly Book[], today: string): { icon: string; count: number } | null {
  const now = seasonSpan(today)
  if (!now) return null
  const ids = new Set<string>()
  for (const f of allFinishes(books as Book[])) if (f.day && f.day >= now.from && f.day <= today && !f.book.wish) ids.add(f.book.id)
  return { icon: SEASON_ICON[now.season], count: ids.size }
}
