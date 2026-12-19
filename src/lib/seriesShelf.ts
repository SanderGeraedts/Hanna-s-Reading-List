import { addDays } from './creatures/days'
import type { Book } from './library'
import { localDay } from './library'
import { knownRelease } from './nextInSeries'
import { seriesGroups } from './series'
import type { SeriesNext, SeriesRow } from './seriesPage'
import { isRead } from './seriesPage'
import { cleanReleaseDate, notOutYet, releaseFromPublished } from './upcoming'

/**
 * The knitted Series page (T-0242, Hanna's grill of 18 Dec 2026): the summary at the top, the
 * series left hanging, what comes out soon and the release-day note. Worked out from her books
 * each time; the one thing saved is the day she types for a series' next book
 * (`Book.seriesNextOut`, on the series' highest-numbered book on her shelf).
 */

/** A series counts as left hanging after this many calendar months without reading in it. */
export const HANG_MONTHS = 6
/** A typed day still counts this many days after it passed. */
const TYPED_GRACE = 7
/** The release-day note shows on the day and this many days after. */
const NOTE_DAYS = 6

const pad = (n: number) => String(n).padStart(2, '0')
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/** The day `n` calendar months before `day`: 19 Dec 2026 → 19 Jun 2026; 31 Aug → 28/29 Feb. */
export function monthsBefore(day: string, n: number): string {
  const t = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 - n
  const y = Math.floor(t / 12)
  const m = t - y * 12
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return `${y}-${pad(m + 1)}-${pad(Math.min(Number(day.slice(8, 10)), last))}`
}

const books = (row: SeriesRow): Book[] => row.slots.flatMap((s) => (s.book ? [s.book] : []))

/** Her last activity in a series: any finished day, reading-log day or start day of its books; '' for none. */
export function lastActivity(row: SeriesRow): string {
  let last = ''
  for (const b of books(row))
    for (const d of [...(b.finished ?? []), ...(b.started ?? []), ...Object.keys(b.readingLog ?? {})]) if (isDay(d) && d > last) last = d
  return last
}

/**
 * Left hanging: at least one book read, not done, nothing of it reading or paused, its next book
 * (read-next rules) on her shelf and out, and her last activity in it 6 calendar months ago or
 * longer. Never a sleep series. A series without any known day is never counted: nothing to say.
 */
export function isHanging(row: SeriesRow, next: SeriesNext, sleepKeys: ReadonlySet<string>, today = localDay()): boolean {
  if (sleepKeys.has(row.key) || row.read === 0 || row.read === row.total) return false
  if (next.kind !== 'book' || notOutYet(next.book, today)) return false
  const last = lastActivity(row)
  return !!last && last <= monthsBefore(today, HANG_MONTHS)
}

export interface SeriesSummary {
  done: number
  inProgress: number
  hanging: number
  notStarted: number
}

/** The counts at the top: each series in one of the four, over all series (not the search). */
export function seriesSummary(rows: readonly SeriesRow[], hangingKeys: ReadonlySet<string>): SeriesSummary {
  const out: SeriesSummary = { done: 0, inProgress: 0, hanging: 0, notStarted: 0 }
  for (const r of rows) {
    if (r.read === r.total) out.done++
    else if (hangingKeys.has(r.key)) out.hanging++
    else if (r.read > 0 || books(r).some((b) => b.status === 'reading' || b.status === 'paused')) out.inProgress++
    else out.notStarted++
  }
  return out
}

/** A book's own release day, when the day itself is known (past or to come). */
export function ownReleaseDay(b: Book): string | undefined {
  return cleanReleaseDate(b.releaseDate) ?? (b.published && isDay(b.published) ? cleanReleaseDate(b.published) : undefined)
}

/** Her shelf and wishlist books per series key, with their number in it. */
export function seriesMembers(shelf: readonly Book[], wishes: readonly Book[] = []): Map<string, Array<{ book: Book; index?: number; name: string }>> {
  const all = [...shelf, ...wishes]
  const groups = seriesGroups(all)
  const out = new Map<string, Array<{ book: Book; index?: number; name: string }>>()
  for (const b of all) {
    const g = groups.get(b.id)
    if (!g?.key) continue
    out.set(g.key, [...(out.get(g.key) ?? []), { book: b, index: g.index, name: g.name }])
  }
  return out
}

/** The book a typed day is saved on: the series' highest-numbered book on her shelf. */
export function nextOutCarrier(row: SeriesRow): Book | undefined {
  return books(row).at(-1)
}

export interface TypedDay {
  day: string
  /** the book it is saved on */
  carrier: Book
}

/**
 * The day she typed for a series' next book: the value on its highest-numbered book that has one,
 * while it is not more than 7 days past, and only until a book numbered higher than that book is
 * on her shelf or wishlist with its own release day (that day wins).
 */
export function typedNextOut(
  row: SeriesRow,
  members: ReadonlyArray<{ book: Book; index?: number }> = [],
  today = localDay(),
): TypedDay | undefined {
  const slot = row.slots.filter((s) => s.book && cleanReleaseDate(s.book.seriesNextOut)).at(-1)
  const day = slot?.book && cleanReleaseDate(slot.book.seriesNextOut)
  if (!slot?.book || !day || day < addDays(today, -TYPED_GRACE)) return undefined
  const from = slot.index
  if (from !== undefined && members.some((m) => m.index !== undefined && m.index > from && ownReleaseDay(m.book))) return undefined
  return { day, carrier: slot.book }
}

/**
 * What to save for a typed day (`null` removes it): the day on the carrier, and any older typed
 * day on another book of the series cleared, so one series has one day.
 */
export function typedDayPatches(row: SeriesRow, day: string | null): Array<[string, Partial<Book>]> {
  const carrier = nextOutCarrier(row)
  const clean = day === null ? undefined : cleanReleaseDate(day)
  const out: Array<[string, Partial<Book>]> = []
  for (const b of books(row)) {
    if (b === carrier && clean) out.push([b.id, { seriesNextOut: clean }])
    else if (b.seriesNextOut !== undefined) out.push([b.id, { seriesNextOut: undefined }])
  }
  return out
}

export type SoonItem =
  | { kind: 'book'; day: string; precision: 'day' | 'month' | 'year'; book: Book; series: string; index?: number }
  | { kind: 'typed'; day: string; precision: 'day'; series: string; key: string }

/**
 * Coming out soon, from what the app knows only: series books on her shelf or wishlist not out yet
 * (the day when known, else the month or year of its publication date), and typed days to come.
 */
export function comingSoon(rows: readonly SeriesRow[], shelf: readonly Book[], wishes: readonly Book[] = [], today = localDay()): SoonItem[] {
  const members = seriesMembers(shelf, wishes)
  const out: SoonItem[] = []
  for (const list of members.values()) {
    if (list.length < 2) continue
    for (const { book, index, name } of list) {
      if (!notOutYet(book, today)) continue
      const known = knownRelease(book, today)
      const day = known ?? releaseFromPublished(book, today)
      if (!day) continue
      const precision = known ? 'day' : book.published && /^\d{4}-\d{2}$/.test(book.published) ? 'month' : 'year'
      out.push({ kind: 'book', day, precision, book, series: name, index })
    }
  }
  for (const r of rows) {
    const t = typedNextOut(r, members.get(r.key), today)
    if (t && t.day > today) out.push({ kind: 'typed', day: t.day, precision: 'day', series: r.name, key: r.key })
  }
  const title = (x: SoonItem) => (x.kind === 'book' ? x.book.title : x.series)
  return out.sort((a, b) => a.day.localeCompare(b.day) || title(a).localeCompare(title(b)))
}

export type ReleaseNote =
  | { kind: 'book'; day: string; book: Book; series: string; index?: number }
  | { kind: 'typed'; day: string; series: string }

/**
 * The release-day note: a book of a series she has read at least one book of, not read itself,
 * whose release day (or the series' typed day) is today or up to 6 days ago. Newest first, at most 3.
 */
export function releaseNotes(rows: readonly SeriesRow[], shelf: readonly Book[], wishes: readonly Book[] = [], today = localDay()): ReleaseNote[] {
  const from = addDays(today, -NOTE_DAYS)
  const inWindow = (d?: string): d is string => !!d && d >= from && d <= today
  const members = seriesMembers(shelf, wishes)
  const out: ReleaseNote[] = []
  for (const list of members.values()) {
    if (list.length < 2 || !list.some((m) => !m.book.wish && isRead(m.book))) continue
    for (const { book, index, name } of list) {
      const day = ownReleaseDay(book)
      if (!isRead(book) && inWindow(day)) out.push({ kind: 'book', day, book, series: name, index })
    }
  }
  for (const r of rows) {
    if (r.read === 0) continue
    const t = typedNextOut(r, members.get(r.key), today)
    if (t && inWindow(t.day)) out.push({ kind: 'typed', day: t.day, series: r.name })
  }
  return out.sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3)
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const utc = (day: string) => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))))

/** "Tuesday" */
export const weekdayName = (day: string) => WEEKDAYS[utc(day).getUTCDay()]
/** "March 2026" */
export const monthYear = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
/** "Tue 14 Jan 2027" */
export const shortDay = (day: string) =>
  `${weekdayName(day).slice(0, 3)} ${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1].slice(0, 3)} ${day.slice(0, 4)}`

/** A Coming-out-soon date tag: "Tue 14 Jan 2027", "March 2027" or "2027". */
export function soonLabel(item: SoonItem): string {
  return item.precision === 'day' ? shortDay(item.day) : item.precision === 'month' ? monthYear(item.day) : item.day.slice(0, 4)
}
