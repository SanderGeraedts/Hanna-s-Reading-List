import type { Book } from './library'
import { localDay } from './library'
import { MINUTES_PER_PAGE, formatDuration, listenedText } from './listening'
import { bookPages, personalRecords } from './personalRecords'
import { amountUnit } from './readingLog'
import { cleanReleaseDate } from './upcoming'

/**
 * The Calendar page: books coming out, a month's summary and the year's
 * reading days. What was read, started and finished each day comes from
 * dayEntries (readingLog.ts), like the dashboard calendar.
 */

export interface Release {
  book: Book
  /** how exactly the release is known */
  precision: 'day' | 'month' | 'year'
  /** yyyy-mm-dd, yyyy-mm or yyyy */
  when: string
}

/**
 * When a book still comes out, if it does: an exact day (from Storytel or the
 * publication date), or only a month or a year. Books out before today are
 * left out; a year-only date counts only for a year still to come.
 */
export function releaseOf(b: Book, today = localDay()): Release | undefined {
  const published = b.published?.trim() ?? ''
  const exact = cleanReleaseDate(b.releaseDate) ?? (/^\d{4}-\d{2}-\d{2}$/.test(published) ? published : undefined)
  if (exact) return exact >= today ? { book: b, precision: 'day', when: exact } : undefined
  if (/^\d{4}-\d{2}$/.test(published)) {
    return published >= today.slice(0, 7) ? { book: b, precision: 'month', when: published } : undefined
  }
  const year = /^\d{4}$/.test(published) ? Number(published) : b.year
  if (year && year > Number(today.slice(0, 4))) return { book: b, precision: 'year', when: String(year) }
  return undefined
}

export interface MonthReleases {
  /** day of the month → books coming out that day */
  byDay: Map<number, Book[]>
  /** above the grid: books known to come out this month, or (in January) this year */
  vague: Array<{ book: Book; text: string }>
}

export function monthReleases(books: Book[], year: number, month: number, today = localDay()): MonthReleases {
  const key = `${year}-${String(month).padStart(2, '0')}`
  const byDay = new Map<number, Book[]>()
  const vague: MonthReleases['vague'] = []
  for (const b of books) {
    const r = releaseOf(b, today)
    if (!r) continue
    if (r.precision === 'day' && r.when.startsWith(`${key}-`)) {
      const d = Number(r.when.slice(8, 10))
      byDay.set(d, [...(byDay.get(d) ?? []), b])
    } else if (r.precision === 'month' && r.when === key) {
      vague.push({ book: b, text: 'coming this month' })
    } else if (r.precision === 'year' && month === 1 && r.when === String(year)) {
      vague.push({ book: b, text: `sometime in ${year}` })
    }
  }
  return { byDay, vague }
}

export interface MonthSummary {
  finished: number
  pages: number
  minutes: number
  /** days with any reading or listening in the log */
  days: number
}

/** A month in numbers, from the finishes and the reading log; sleep reads count too. */
export function monthSummary(books: Book[], year: number, month: number, kept?: ReadonlySet<string>): MonthSummary {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  // a kept day (T-0143, D-0110) is a reading day, with no pages or minutes
  const days = new Set([...(kept ?? [])].filter((d) => d.startsWith(prefix)))
  let finished = 0
  let pages = 0
  let minutes = 0
  for (const b of books) {
    finished += (b.finished ?? []).filter((d) => d.startsWith(prefix)).length
    const unit = amountUnit(b)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!day.startsWith(prefix) || !(amount > 0)) continue
      days.add(day)
      if (unit === 'pages') pages += amount * b.pages!
      else if (unit === 'time') minutes += amount * b.minutes!
    }
  }
  return { finished, pages: Math.round(pages), minutes: Math.round(minutes), days: days.size }
}

/**
 * How much was read each day of a year, as a level from 1 (a little) to 4
 * (a lot), for the dots of the year view. A minute of listening counts as a
 * page, as on the shelf; a book without a length counts as a little.
 */
export function yearLevels(books: Book[], year: number, kept?: ReadonlySet<string>): Map<string, number> {
  const amount = new Map<string, number>()
  // a kept day (T-0143, D-0110): read, the lowest level
  for (const day of kept ?? []) if (day.startsWith(`${year}-`)) amount.set(day, 0)
  for (const b of books) {
    const size = b.pages || b.minutes || 0
    for (const [day, part] of Object.entries(b.readingLog ?? {})) {
      if (!day.startsWith(`${year}-`) || !(part > 0)) continue
      amount.set(day, (amount.get(day) ?? 0) + (size ? part * size : 5))
    }
  }
  const out = new Map<string, number>()
  // shares are saved to 4 decimals (40 of 300 pages = 0.1333), so round the day's pages first
  for (const [day, raw] of amount) {
    const n = Math.round(raw)
    out.set(day, n < 15 ? 1 : n < 40 ? 2 : n < 90 ? 3 : 4)
  }
  return out
}

/** "6 books finished · 1,840 pages · 12 h listened · 21 reading days", leaving out what's zero. */
export function summaryText(s: MonthSummary): string {
  const parts = [
    s.finished > 0 && `${s.finished} ${s.finished === 1 ? 'book' : 'books'} finished`,
    s.pages > 0 && `${s.pages.toLocaleString('en-GB')} pages`,
    s.minutes > 0 && listenedText(s.minutes),
    `${s.days} reading ${s.days === 1 ? 'day' : 'days'}`,
  ].filter((p): p is string => !!p)
  return parts.join(' · ')
}

// ---- the week view (Hanna, 3 December 2026, TODO LIST part 3, item 11) ----------------------------

/** The Calendar page's view: a month, a week or the year. Remembered on this device. */
export type CalendarMode = 'month' | 'week' | 'year'

export const CALENDAR_MODE_KEY = 'hannas-reading-list:calendar-mode'

/** The view she last picked on this device; a month when nothing (or nonsense) is kept. */
export function readCalendarMode(): CalendarMode {
  try {
    const v = localStorage.getItem(CALENDAR_MODE_KEY)
    return v === 'week' || v === 'year' ? v : 'month'
  } catch {
    return 'month'
  }
}

export function writeCalendarMode(mode: CalendarMode) {
  try {
    if (mode === 'month') localStorage.removeItem(CALENDAR_MODE_KEY)
    else localStorage.setItem(CALENDAR_MODE_KEY, mode)
  } catch {
    /* storage blocked: the view holds for this visit only */
  }
}

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY

/** `day` (yyyy-mm-dd) moved by `n` days. */
export const shiftDay = (day: string, n: number) => new Date((dayNumber(day) + n) * MS_DAY).toISOString().slice(0, 10)

/** The seven days (Monday to Sunday) of the week `day` is in. */
export function weekDays(day: string): string[] {
  const weekday = (new Date(dayNumber(day) * MS_DAY).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => shiftDay(day, i - weekday))
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "30 November – 6 December 2026", "7 – 13 December 2026", "29 December 2026 – 4 January 2027". */
export function weekLabel(days: readonly string[]): string {
  const part = (d: string) => ({ day: Number(d.slice(8, 10)), month: MONTHS[Number(d.slice(5, 7)) - 1], year: d.slice(0, 4) })
  const x = part(days[0])
  const y = part(days[days.length - 1])
  if (x.year !== y.year) return `${x.day} ${x.month} ${x.year} – ${y.day} ${y.month} ${y.year}`
  if (x.month !== y.month) return `${x.day} ${x.month} – ${y.day} ${y.month} ${y.year}`
  return `${x.day} – ${y.day} ${y.month} ${y.year}`
}

/**
 * Pages and minutes read on one day, for the week view. Sleep reads show as a moon, not as pages
 * or time, like the morning strip and Your week.
 */
export function dayAmounts(books: readonly Book[], day: string, sleep: ReadonlySet<string> = new Set()): { pages: number; minutes: number } {
  let pages = 0
  let minutes = 0
  for (const b of books) {
    const amount = b.readingLog?.[day] ?? 0
    if (!(amount > 0) || sleep.has(b.id)) continue
    const unit = amountUnit(b)
    if (unit === 'pages') pages += amount * b.pages!
    else if (unit === 'time') minutes += amount * b.minutes!
  }
  return { pages: Math.round(pages), minutes: Math.round(minutes) }
}

/** "42 pages · 1 h 20 min listened", or '' on a day with none. */
export function amountsText({ pages, minutes }: { pages: number; minutes: number }): string {
  return [pages > 0 && `${pages} ${pages === 1 ? 'page' : 'pages'}`, minutes > 0 && `${formatDuration(minutes)} listened`]
    .filter((p): p is string => !!p)
    .join(' · ')
}

/** The exactly-known releases on the days of a week (which may span two months), by day. */
export function weekReleases(books: readonly Book[], days: readonly string[], today = localDay()): Map<string, Book[]> {
  const out = new Map<string, Book[]>()
  const inWeek = new Set(days)
  for (const b of books) {
    const r = releaseOf(b, today)
    if (r?.precision === 'day' && inWeek.has(r.when)) out.set(r.when, [...(out.get(r.when) ?? []), b])
  }
  return out
}

// ---- the month at a glance (T-0244, Hanna's grill of 18 December 2026) ----------------------------------

/**
 * The step of lilac of each day of a month: the year view's levels (1 a little … 4 a lot; a kept day 1),
 * for the days of `month` only. A day not in the map is level 0: nothing read.
 */
export function monthLevels(books: Book[], year: number, month: number, kept?: ReadonlySet<string>): Map<string, number> {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  return new Map([...yearLevels(books, year, kept)].filter(([day]) => day.startsWith(prefix)))
}

/** The level in words, for a screen reader: "read a lot", "read", or nothing. */
export const levelWords = (level: number) => (level >= 4 ? 'read a lot' : level > 0 ? 'read' : '')

/** The marks a day of the month can have, most important first: only the first shows on the day. */
export const MARK_ORDER = ['celebration', 'concert', 'out', 'planned', 'holiday', 'repaired', 'darts', 'tournament', 'practised', 'note', 'sleep'] as const
export type MarkKind = (typeof MARK_ORDER)[number]

export interface DayFlags {
  /** the celebration days on it (calendarMarks order), not her concerts */
  celebrations?: ReadonlyArray<{ emoji: string; name: string }>
  /** her concerts on it */
  concerts?: ReadonlyArray<{ emoji: string; name: string }>
  /** a book she waits for comes out */
  out?: boolean
  planned?: boolean
  holiday?: boolean
  /** repaired with a skip day */
  repaired?: boolean
  darts?: boolean
  /** the short name of the tournament on that day */
  tournament?: string
  practised?: boolean
  note?: boolean
  sleep?: boolean
}

export interface DayMark {
  kind: MarkKind
  /** the emoji, or "✓" / "out" */
  symbol: string
  /** what it says in the key */
  label: string
}

const FIXED: Record<Exclude<MarkKind, 'celebration' | 'concert'>, Omit<DayMark, 'kind'>> = {
  out: { symbol: 'out', label: 'a book comes out' },
  planned: { symbol: '📅', label: 'planned to start' },
  holiday: { symbol: '🧳', label: 'holiday' },
  repaired: { symbol: '🛡️', label: 'repaired with a skip day' },
  darts: { symbol: '✓', label: 'darts day' },
  tournament: { symbol: '🎯', label: 'tournament' },
  practised: { symbol: '🎵', label: 'practised' },
  note: { symbol: '✎', label: 'a note' },
  sleep: { symbol: '🌙', label: 'a sleep read' },
}

/** The one mark a day of the month shows (T-0244): the highest in MARK_ORDER, or null. */
export function dayMark(f: DayFlags): DayMark | null {
  const first = (list: DayFlags['celebrations'], kind: 'celebration' | 'concert'): DayMark | null =>
    list && list.length > 0 ? { kind, symbol: list[0].emoji, label: list[0].name } : null
  const party = first(f.celebrations, 'celebration') ?? first(f.concerts, 'concert')
  if (party) return party
  for (const kind of MARK_ORDER) {
    if (kind === 'celebration' || kind === 'concert') continue
    if (f[kind]) return { kind, ...FIXED[kind] }
  }
  return null
}

/** The key under the month: each mark that shows on at least one day, once, in MARK_ORDER. */
export function marksShown(marks: Iterable<DayMark | null>): DayMark[] {
  const seen = new Map<string, DayMark>()
  for (const m of marks) if (m && !seen.has(`${m.kind}:${m.label}`)) seen.set(`${m.kind}:${m.label}`, m)
  return [...seen.values()].sort((a, b) => MARK_ORDER.indexOf(a.kind) - MARK_ORDER.indexOf(b.kind))
}

/**
 * The lines the day panel adds for a day's marks that have no list of their own (celebrations,
 * releases, plans and sleep reads have one), in MARK_ORDER; then a kept day's line.
 */
export function dayPanelLines(f: DayFlags & { kept?: boolean }): string[] {
  return [
    f.holiday && '🧳 Holiday',
    f.repaired && '🛡️ Repaired with a skip day',
    f.darts && '✓ Darts day',
    f.tournament && `🎯 ${f.tournament}`,
    f.practised && '🎵 Practised',
    f.note && '✎ A note',
    f.kept && '✓ You read (a book you removed)',
  ].filter((l): l is string => !!l)
}

/** A line of the month card's highlight: text, the book's title as a link, more text. */
export interface Highlight {
  before: string
  book?: Book
  after?: string
}

export type MonthCard =
  | { kind: 'empty'; text: string }
  | {
      kind: 'full'
      finished: number
      pages: number
      minutes: number
      days: number
      /** the day with the most pages (listening by the estimate); the earliest of a tie */
      best?: { day: number; weekday: string; pages: number }
      highlight?: Highlight
    }

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/**
 * The card at the top of a month (T-0244): books finished, pages, best day, reading days and one
 * highlight. Null for a month still to come.
 */
export function monthCard(books: Book[], year: number, month: number, today = localDay(), kept?: ReadonlySet<string>, completed: ReadonlyArray<{ name: string; day: string }> = []): MonthCard | null {
  const key = `${year}-${String(month).padStart(2, '0')}`
  const prefix = `${key}-`
  if (key > today.slice(0, 7)) return null
  const s = monthSummary(books, year, month, kept)
  if (s.days === 0 && s.finished === 0) {
    return { kind: 'empty', text: key === today.slice(0, 7) ? 'Nothing read yet this month.' : `Nothing read in ${MONTHS[month - 1]} ${year}.` }
  }
  // pages per day, a listen by the estimate (as the records count)
  const perDay = new Map<string, number>()
  for (const b of books) {
    const unit = amountUnit(b)
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) {
      if (!day.startsWith(prefix) || !(amount > 0)) continue
      const p = unit === 'pages' ? amount * b.pages! : unit === 'time' ? (amount * b.minutes!) / MINUTES_PER_PAGE : 0
      perDay.set(day, (perDay.get(day) ?? 0) + p)
    }
  }
  let best: { day: string; pages: number } | undefined
  for (const [day, p] of [...perDay].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const pages = Math.round(p)
    if (pages > 0 && (!best || pages > best.pages)) best = { day, pages }
  }
  const card: MonthCard = { kind: 'full', finished: s.finished, pages: s.pages, minutes: s.minutes, days: s.days }
  if (best) {
    const d = Number(best.day.slice(8, 10))
    card.best = { day: d, weekday: WEEKDAY_SHORT[new Date(Date.UTC(year, month - 1, d)).getUTCDay()], pages: best.pages }
  }
  card.highlight = monthHighlight(books, year, month, today, kept, completed)
  return card
}

function monthHighlight(books: Book[], year: number, month: number, today: string, kept: ReadonlySet<string> | undefined, completed: ReadonlyArray<{ name: string; day: string }>): Highlight | undefined {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  const inMonth = (d?: string) => !!d && d.startsWith(prefix)
  // 1. a series she completed this month
  const series = completed.find((c) => inMonth(c.day))
  if (series) return { before: `You finished the ${series.name} series.` }
  // 2. a personal record set this month
  const r = personalRecords(books, new Date(`${today}T12:00:00`), kept)
  if (r.pagesDay && inMonth(r.pagesDay.day)) return { before: `New record: most pages in a day, ${r.pagesDay.pages.toLocaleString('en-GB')}.` }
  if (r.longest && inMonth(r.longest.day)) return { before: 'New record: longest book, ', book: r.longest.book, after: `, ${r.longest.pages.toLocaleString('en-GB')} pages.` }
  if (r.fastest && inMonth(r.fastest.day))
    return { before: 'New record: fastest read, ', book: r.fastest.book, after: ` in ${r.fastest.days === 1 ? 'one day' : `${r.fastest.days} days`}.` }
  // a run of one day is no record worth a line
  if (r.streak && r.streak >= 2 && inMonth(r.streakEnd)) return { before: `New record: ${r.streak} days in a row.` }
  // 3. the longest book finished this month
  let longest: { book: Book; pages: number } | undefined
  for (const b of books) {
    if (!(b.finished ?? []).some(inMonth)) continue
    const pages = bookPages(b)
    if (pages > 0 && (!longest || pages > longest.pages)) longest = { book: b, pages }
  }
  if (longest) return { before: 'Longest book: ', book: longest.book, after: `, ${longest.pages.toLocaleString('en-GB')} pages.` }
  // 4. her longest run of reading days within the month, 5 or more
  const days = new Set([...(kept ?? [])].filter((d) => d.startsWith(prefix)))
  for (const b of books) for (const [d, a] of Object.entries(b.readingLog ?? {})) if (a > 0 && d.startsWith(prefix)) days.add(d)
  let run = 0
  let most = 0
  for (let d = 1; d <= 31; d++) {
    run = days.has(`${prefix}${String(d).padStart(2, '0')}`) ? run + 1 : 0
    most = Math.max(most, run)
  }
  if (most >= 5) return { before: `${most} days in a row.` }
  return undefined
}
