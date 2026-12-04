import type { Game } from './game'
import type { DartsPages } from './pages'
import type { Moment } from './moments'

/**
 * Darts stats (D-0116 §8), worked out from the 501 timeline and her darts pages: averages,
 * head-to-head, the best run of legs and the checkout records. Nothing saved.
 */
export interface DartsStats {
  /** her darts pages per reading day since the kick-off; null before a reading day */
  average: number | null
  /** the best average of a leg she finished (won or lost) */
  bestLeg: number | null
  /** this calendar year's darts pages per reading day since the kick-off */
  season: number | null
  seasonYear: number
  matches: { her: number; worm: number }
  sets: { her: number; worm: number }
  legs: { her: number; worm: number }
  /** her longest run of legs won in a row */
  bestRun: number
  /** the biggest real checkout (2–170, Hanna 30 November) and the book that made it */
  biggestCheckout: { score: number; title: string; bookId: string } | null
  /** the longest book that won a leg */
  biggestBook: { pages: number; title: string; bookId: string } | null
  moments: Record<Moment, number>
}

const perDay = (pages: number, days: number) => (days ? pages / days : null)

export function dartsStats(game: Game, byDay: DartsPages, from: string, today: string): DartsStats {
  let pages = 0
  let days = 0
  let seasonPages = 0
  let seasonDays = 0
  const year = today.slice(0, 4)
  for (const [day, d] of Object.entries(byDay)) {
    if (day < from || day > today || !(d.pages > 0)) continue
    pages += d.pages
    days++
    if (day.startsWith(year)) {
      seasonPages += d.pages
      seasonDays++
    }
  }
  const finished = game.legs.filter((l) => l.winner)
  const moments: Record<Moment, number> = { '180': 0, 'ton-forty': 0, ton: 0, 'nine-darter': 0, 'big-fish': 0, bullseye: 0, whitewash: 0 }
  for (const l of game.legs) for (const m of l.moments) moments[m.kind]++
  let run = 0
  let bestRun = 0
  for (const l of finished) {
    run = l.winner === 'her' ? run + 1 : 0
    bestRun = Math.max(bestRun, run)
  }
  let biggest: DartsStats['biggestCheckout'] = null
  let biggestBook: DartsStats['biggestBook'] = null
  for (const l of finished) {
    const c = l.checkout
    if (!c) continue
    if (c.score !== undefined && (!biggest || c.score > biggest.score)) biggest = { score: c.score, title: c.title, bookId: c.bookId }
    // the biggest checkout book is a finished one, never a quarter mark (Hanna, 4 December 2026)
    if (!c.quarter && (!biggestBook || c.pages > biggestBook.pages)) biggestBook = { pages: c.pages, title: c.title, bookId: c.bookId }
  }
  const count = <T extends { winner?: 'her' | 'worm' }>(list: T[]) => ({
    her: list.filter((x) => x.winner === 'her').length,
    worm: list.filter((x) => x.winner === 'worm').length,
  })
  const bestLeg = finished.reduce<number | null>((best, l) => (l.average !== null && (best === null || l.average > best) ? l.average : best), null)
  return {
    average: perDay(pages, days),
    bestLeg,
    season: perDay(seasonPages, seasonDays),
    seasonYear: Number(year),
    matches: count(game.matches),
    sets: count(game.matches.flatMap((m) => m.sets)),
    legs: count(game.legs),
    bestRun,
    biggestCheckout: biggest,
    biggestBook,
    moments,
  }
}

/** "28.4", or "–" before there is a reading day. */
export const averageText = (n: number | null) => (n === null ? '–' : n.toFixed(1))
