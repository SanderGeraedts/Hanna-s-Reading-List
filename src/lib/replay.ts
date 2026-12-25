import type { Book } from './library'
import type { SortKey } from './sortKeys'
import { localDay, sortBooks, starsOf } from './library'
import { allSeries, splitCompleted } from './seriesPage'
import { notOutYet } from './upcoming'

/**
 * The shelf replay (T-0250, "Watch your shelf grow"): her reading year played back on a little
 * bookcase. This file works out what happened on which day; replayPlan.ts turns it into timing,
 * places on the shelves and the books' poses. Nothing here is saved.
 */

/** The first year with a replay: finish days only exist from November 2026 (T-0250). */
export const FIRST_REPLAY_YEAR = 2027

export type HighlightKind = 'first' | 'series' | 'five'

export interface Highlight {
  kind: HighlightKind
  /** what the highlight line shows */
  text: string
  /** what a screen reader says instead (the stars are hidden from it) */
  spoken: string
  /** the book's title, for the five-star line */
  title?: string
}

export interface ReplayEvent {
  day: string
  /** got: a pale book arrives on the bottom shelves; finished: it turns real and goes up */
  kind: 'got' | 'finished'
  id: string
  /** finished a book that came before 1 January: it appears straight on the top shelves */
  fromBefore?: boolean
  highlights: Highlight[]
}

const DAY = /^\d{4}-\d{2}-\d{2}/

/**
 * The books that take part: on her shelf, not a wish, out already, and not a copy that was merged
 * into another book (removed books are gone from the list already).
 */
export function replayBooks(books: readonly Book[], today: string): Book[] {
  const merged = new Set(books.flatMap((b) => b.mergedIds ?? []))
  return books.filter((b) => !b.wish && !merged.has(b.id) && !notOutYet(b, today))
}

/** The year's first finish day of a book, between `from` and `to` (yyyy-mm-dd, both included). */
function finishIn(b: Book, from: string, to: string): string | undefined {
  return (b.finished ?? [])
    .filter((d) => DAY.test(d))
    .map((d) => d.slice(0, 10))
    .filter((d) => d >= from && d <= to)
    .sort()[0]
}

/** Each completed series with the day and book that completed it (the Series page's logic). */
function seriesEnds(books: readonly Book[]): Array<{ name: string; day: string; id: string }> {
  const out: Array<{ name: string; day: string; id: string }> = []
  for (const row of splitCompleted(allSeries(books)).completed) {
    let last: { day: string; id: string } | undefined
    for (const s of row.slots) {
      if (!s.book) continue
      const days = (s.book.finished ?? []).filter((d) => DAY.test(d)).sort()
      const day = days[0]?.slice(0, 10) ?? localDay(new Date(s.book.addedAt || 0))
      if (!last || day >= last.day) last = { day, id: s.book.id }
    }
    if (last) out.push({ name: row.name, ...last })
  }
  return out
}

/**
 * Everything that happened in `year` up to `until` (included), day by day, in order: on each
 * day the books she got first (as she added them), then the books she finished (in `order`).
 * A book finished before it was added that year counts only as finished.
 */
export function replayEvents(books: readonly Book[], year: number, until: string, order?: ReadonlyMap<string, number>): ReplayEvent[] {
  const from = `${year}-01-01`
  const to = until < `${year}-12-31` ? until : `${year}-12-31`
  const shelf = replayBooks(books, to)
  const got: Array<ReplayEvent & { at: number }> = []
  const done: Array<ReplayEvent & { at: number }> = []
  for (const b of shelf) {
    const added = localDay(new Date(b.addedAt || 0))
    const gotDay = added >= from && added <= to ? added : undefined
    const finDay = finishIn(b, from, to)
    const rank = order?.get(b.id) ?? 0
    if (gotDay && !(finDay && finDay < gotDay)) got.push({ day: gotDay, kind: 'got', id: b.id, highlights: [], at: b.addedAt })
    if (finDay) done.push({ day: finDay, kind: 'finished', id: b.id, fromBefore: !gotDay || finDay < gotDay ? true : undefined, highlights: [], at: rank })
  }
  got.sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)
  done.sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)
  const events: ReplayEvent[] = []
  let gi = 0
  let di = 0
  while (gi < got.length || di < done.length) {
    const takeGot = gi < got.length && (di >= done.length || got[gi].day <= done[di].day)
    const { at: _at, ...e } = takeGot ? got[gi++] : done[di++]
    if (!e.fromBefore) delete e.fromBefore
    events.push(e)
  }
  addHighlights(events, shelf, year, books)
  return events
}

function addHighlights(events: ReplayEvent[], shelf: readonly Book[], year: number, all: readonly Book[]) {
  const byId = new Map(shelf.map((b) => [b.id, b]))
  const ends = seriesEnds(all)
  let first = true
  for (const e of events) {
    if (e.kind !== 'finished') continue
    const b = byId.get(e.id)!
    if (first) {
      e.highlights.push({ kind: 'first', text: `First book of ${year}`, spoken: `First book of ${year}` })
      first = false
    }
    for (const s of ends) {
      if (s.id === e.id && s.day === e.day) e.highlights.push({ kind: 'series', text: `Series finished: ${s.name}`, spoken: `Series finished: ${s.name}` })
    }
    if (starsOf(b) === 5) e.highlights.push({ kind: 'five', text: `★★★★★ ${b.title}`, spoken: `Five stars: ${b.title}`, title: b.title })
  }
}

/** Whether her year has begun: a book added or finished since 1 January, up to today. */
export function yearStarted(books: readonly Book[], year: number, today: string): boolean {
  return replayEvents(books, year, today).length > 0
}

/**
 * The order books stand in on each part of the little bookcase: her current Arrange by, or her
 * own shelf order (the order of `books`) when she arranged it by hand.
 */
export function replayOrder(books: readonly Book[], arrangement: SortKey | null | undefined): Map<string, number> {
  const sorted = arrangement ? sortBooks([...books], arrangement) : books
  return new Map(sorted.map((b, i) => [b.id, i]))
}

/** The titles she finished, in the order she finished them (the end's spoken sentence). */
export function finishedTitles(events: readonly ReplayEvent[], books: readonly Book[]): string[] {
  const byId = new Map(books.map((b) => [b.id, b]))
  return events.filter((e) => e.kind === 'finished').map((e) => byId.get(e.id)?.title ?? '')
}

/** A day as the ticker says it: "14 March" (en-GB, no year). */
export function tickerDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

const PAPER = [0xef, 0xe6, 0xd8]

/** An unread book's pale, wrapped look: its colour mixed 75 % toward paper (#efe6d8). */
export function paleColour(hex: string): string {
  const n = parseInt(/^#?[0-9a-f]{6}$/i.test(hex) ? hex.replace('#', '') : '888888', 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return `#${rgb.map((c, i) => Math.round(c * 0.25 + PAPER[i] * 0.75).toString(16).padStart(2, '0')).join('')}`
}
