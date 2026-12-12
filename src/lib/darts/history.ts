import type { Game, Match, Side } from './game'
import type { DartsPages } from './pages'
import type { TournamentResult } from './tournaments'
import { stageOf } from './tournaments'

/**
 * More darts stats (T-0200, Hanna 12 December 2026): her best darts night, the average per month,
 * a record card per tournament, the checkout % and the match history. All worked out from her
 * books and the 501 timeline; nothing saved (D-0116).
 */

export interface BestNight {
  day: string
  /** the night's game score (`season().byDay`: darts night doubled, genre boost, sleep reads and podcasts as they are) */
  score: number
  /** the books that made it, the biggest first */
  books: Array<{ bookId: string; title: string; pages: number }>
}

/**
 * Her highest game score on one darts night ever (a tournament day, `days`), up to today. Null
 * before a darts night with pages. A tie keeps the first night.
 */
export function bestNight(byDay: DartsPages, days: ReadonlySet<string>, today: string, titleOf: (bookId: string) => string | undefined): BestNight | null {
  let best: { day: string; score: number } | null = null
  for (const day of [...days].sort()) {
    if (day > today) continue
    const score = byDay[day]?.pages ?? 0
    if (score > 0 && (!best || score > best.score)) best = { day, score }
  }
  if (!best) return null
  const books = Object.entries(byDay[best.day].books)
    .filter(([, p]) => p > 0)
    .map(([bookId, pages]) => ({ bookId, title: titleOf(bookId) ?? 'a book', pages }))
    .sort((a, b) => b.pages - a.pages)
  return { day: best.day, score: Math.round(best.score), books }
}

export interface MonthAverage {
  /** yyyy-mm */
  month: string
  pages: number
  /** reading days that month (from the kick-off) */
  days: number
  /** pages per reading day; null in a month without one */
  average: number | null
}

/**
 * One row per month from the kick-off's month to today's, with the average of that month: the
 * same pages as the 3-dart average (sleep reads and podcasts in, never doubled).
 */
export function monthlyAverages(byDay: DartsPages, from: string, today: string): MonthAverage[] {
  if (from > today) return []
  const rows = new Map<string, MonthAverage>()
  for (let m = from.slice(0, 7); m <= today.slice(0, 7); m = nextMonth(m)) rows.set(m, { month: m, pages: 0, days: 0, average: null })
  for (const [day, d] of Object.entries(byDay)) {
    if (day < from || day > today || !(d.pages > 0)) continue
    const row = rows.get(day.slice(0, 7))!
    row.pages += d.pages
    row.days++
  }
  return [...rows.values()].map((r) => ({ ...r, pages: Math.round(r.pages), average: r.days ? r.pages / r.days : null }))
}

const nextMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`
}

const ORDINAL = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`

export interface RecordLine {
  year: string
  /** "semi-final", "champion 🏆", "3rd place", "still playing" */
  text: string
  /** her best result of this tournament */
  best: boolean
}

export interface TournamentRecord {
  code: string
  name: string
  lines: RecordLine[]
}

/** How far she got, as a number to compare: the stage of a 32-player field, a title on top. */
const rankOf = (r: TournamentResult) => (r.champion ? 10 : stageOf(r))

/** One result as a line: champion, the round she reached, or her Premier League place. */
export function resultText(r: TournamentResult): string {
  if (r.champion) return 'champion 🏆'
  if (!r.over) return 'still playing'
  if (r.pl) {
    if (r.reached >= 4) return 'final'
    if (r.reached >= 3) return 'semi-final'
    const place = r.pl.table.findIndex((row) => row.player === -1) + 1
    return place > 0 ? `${ORDINAL(place)} place` : 'league'
  }
  return (r.ko?.names[r.reached] ?? 'played').toLowerCase()
}

/**
 * A card per tournament she played (skipped entries aren't in `results`), in the order she first
 * played them, one line a year; her best result marked (the first time she reached it).
 */
export function tournamentRecord(results: readonly TournamentResult[]): TournamentRecord[] {
  const out = new Map<string, { record: TournamentRecord; ranks: number[] }>()
  for (const r of [...results].sort((a, b) => a.window.start.localeCompare(b.window.start))) {
    const code = r.window.code
    const e = out.get(code) ?? { record: { code, name: r.tournament.full, lines: [] }, ranks: [] }
    e.record.lines.push({ year: r.window.start.slice(0, 4), text: resultText(r), best: false })
    e.ranks.push(r.over || r.champion ? rankOf(r) : -1)
    out.set(code, e)
  }
  return [...out.values()].map(({ record, ranks }) => {
    const top = Math.max(...ranks)
    const at = top >= 0 && record.lines.length > 1 ? ranks.indexOf(top) : -1
    return { ...record, lines: record.lines.map((l, i) => (i === at ? { ...l, best: true } : l)) }
  })
}

export interface CheckoutRate {
  /** legs she checked out */
  won: number
  /** decided legs in which she reached 0 */
  of: number
  /** 0–100, rounded; null before any */
  pct: number | null
}

/**
 * Of the decided 501 legs in which she reached 0 (a finish to go), the share she checked out
 * before The Bookworm. Her pages only count down (no bust), so a leg ending at or below 0 reached
 * it; a leg still playing or ended by the season's end is left out.
 */
export function checkoutRate(game: Game | null): CheckoutRate {
  const legs = (game?.legs ?? []).filter((l) => l.winner && l.herLeft <= 0)
  const won = legs.filter((l) => l.winner === 'her').length
  return { won, of: legs.length, pct: legs.length ? Math.round((won / legs.length) * 100) : null }
}

/** "62% · 8 of 13", or "–" before any. */
export const checkoutText = (c: CheckoutRate) => (c.pct === null ? '–' : `${c.pct}%`)

export interface HistoryLeg {
  number: number
  winner: Side
  checkout?: { bookId: string; title: string; quarter?: number }
}

export interface HistoryMatch {
  number: number
  start: string
  end: string
  her: number
  worm: number
  won: boolean
  /** she chose it easy or hard (T-0207); left out: normal */
  level?: 'e' | 'h'
  /** won on hard: the 💪 Hard win mark (T-0207) */
  hardWin?: true
  sets: Array<{ set: number; her: number; worm: number; legs: HistoryLeg[] }>
}

/** Every finished 501 match, newest first, with each set's legs and the books that checked them out. */
export function matchHistory(game: Game | null): HistoryMatch[] {
  return (game?.matches ?? [])
    .filter((m): m is Match & { winner: Side; end: string } => !!m.winner && !!m.end)
    .map((m) => ({
      number: m.number,
      start: m.start,
      end: m.end,
      her: m.her,
      worm: m.worm,
      won: m.winner === 'her',
      ...(m.level && { level: m.level }),
      ...(m.level === 'h' && m.winner === 'her' && { hardWin: true as const }),
      sets: m.sets.map((s) => ({
        set: s.set,
        her: s.her,
        worm: s.worm,
        legs: s.legs
          .filter((l) => l.winner)
          .map((l) => ({
            number: l.number,
            winner: l.winner!,
            ...(l.checkout && { checkout: { bookId: l.checkout.bookId, title: l.checkout.title, ...(l.checkout.quarter && { quarter: l.checkout.quarter }) } }),
          })),
      })),
    }))
    .reverse()
}
