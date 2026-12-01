import { addDaysIso } from './ical'
import type { Checkout, Game } from './game'
import type { SeasonSpan } from './playersChampionship'
import { seasonName } from './playersChampionship'
import type { PuzzleLog } from './puzzleStats'
import { headToHead, puzzleStats } from './puzzleStats'
import type { Season } from './season'
import { meritOf, pcOf } from './season'
import type { TournamentResult, Window } from './tournaments'
import { dayDiff, resultText, stageOf } from './tournaments'
import { tournamentGames } from './rivals'

/**
 * The season review and the career (Hanna, 29 November). A darts season ends after the Worlds
 * (`playersChampionship.ts`, `seasonSpan`). Once one has ended, a short review shows on the Darts
 * tab; the career adds every season up. Both are worked out from the season the tab already has
 * (her pages, darts days and tournament windows) and the checkout puzzle's record, which lives on
 * this device only (`puzzleStats.ts`). Nothing new is saved.
 */

/** the review shows this many days after the Worlds that ended the season */
export const REVIEW_DAYS = 60

/** Every season from her kick-off: ended ones with their last Worlds day, then the one running (end null or still to come). */
export function seasonsOf(windows: readonly Window[], kickoff: string, today: string): SeasonSpan[] {
  const worlds = windows.filter((w) => w.code === 'w' && w.end >= kickoff).sort((a, b) => a.start.localeCompare(b.start))
  const out: SeasonSpan[] = []
  let start = kickoff
  for (const w of worlds) {
    if (start > today) break
    out.push({ start, end: w.end })
    start = addDaysIso(w.end, 1)
  }
  if (start <= today) out.push({ start, end: null })
  return out
}

const within = (day: string | undefined, span: SeasonSpan) => !!day && day >= span.start && (!span.end || day <= span.end)

/** A tournament belongs to the season it ends in. */
const resultsIn = (results: readonly TournamentResult[], span: SeasonSpan) => results.filter((r) => r.over && within(r.window.end, span))

/** 501 matches against The Bookworm that ended in the span. */
function wormRecord(game: Game | null, span: SeasonSpan | null): { you: number; worm: number } {
  const ms = (game?.matches ?? []).filter((m) => m.winner && (!span || within(m.end, span)))
  return { you: ms.filter((m) => m.winner === 'her').length, worm: ms.filter((m) => m.winner === 'worm').length }
}

function bestCheckoutIn(game: Game | null, span: SeasonSpan | null): Checkout | null {
  // the real checkout, 2–170 (Hanna, 30 November); a bigger finish isn't a checkout
  const legs = (game?.legs ?? []).filter((l) => l.winner === 'her' && l.checkout?.score !== undefined && (!span || within(l.end, span)))
  return legs.sort((a, b) => b.checkout!.score! - a.checkout!.score!)[0]?.checkout ?? null
}

const solvedIn = (log: PuzzleLog, span: SeasonSpan) =>
  Object.entries(log).filter(([d, m]) => (m === 'n' || m === 'h') && within(d, span)).length

/**
 * The Order of Merit is a yearly table that starts again on 1 January, and the Worlds end in early
 * January: a season's place is its table on the last day before that restart (or its end day).
 */
const meritDay = (end: string) => (end.slice(5, 7) === '01' ? `${Number(end.slice(0, 4)) - 1}-12-31` : end)

export interface SeasonReview {
  /** "2026/27" */
  name: string
  span: SeasonSpan
  /** tournament and Players Championship matches */
  won: number
  played: number
  /** tournament titles and 501 matches won */
  trophies: number
  titles: string[]
  bestCheckout: Checkout | null
  /** Order of Merit place at the season's end; null with no points */
  place: number | null
  /** Players Championship place */
  pcPlace: number | null
  worm: { you: number; worm: number }
  puzzles: number
}

export function seasonReview(s: Season, log: PuzzleLog, span: SeasonSpan, today: string): SeasonReview {
  const results = resultsIn(s.tournaments, span)
  const games = tournamentGames(results)
  const pc = pcOf(s, span, today)
  const pcDone = pc.her.filter((g) => g.won !== undefined)
  const titles = results.filter((r) => r.champion).map((r) => `${r.tournament.full} ${r.window.end.slice(0, 4)}`)
  const worm = wormRecord(s.game, span)
  const end = span.end ?? today
  const merit = meritOf(s.game, s.tournaments, meritDay(end))
  return {
    name: seasonName(span, today),
    span,
    won: games.filter((g) => g.won).length + pcDone.filter((g) => g.won).length,
    played: games.length + pcDone.length,
    trophies: titles.length + worm.you,
    titles,
    bestCheckout: bestCheckoutIn(s.game, span),
    place: merit.points > 0 ? merit.place : null,
    pcPlace: pc.nights.length ? pc.me.place : null,
    worm,
    puzzles: solvedIn(log, span),
  }
}

/** The season whose review shows today: the last one that ended, for `REVIEW_DAYS` after its Worlds. */
export function reviewSpan(windows: readonly Window[], kickoff: string | undefined, today: string): SeasonSpan | null {
  if (!kickoff || kickoff > today) return null
  const ended = seasonsOf(windows, kickoff, today).filter((x) => x.end && x.end < today).at(-1)
  if (!ended?.end) return null
  return dayDiff(ended.end, today) <= REVIEW_DAYS ? ended : null
}

export interface Career {
  seasons: number
  /** "World Matchplay 2027", "Players Championship 2026/27", newest first */
  titles: string[]
  /** her best run in each tournament she has played: "UK Open 2027: semi-final" */
  bestRuns: string[]
  /** her best-ever Order of Merit place; null with no points yet */
  highestPlace: number | null
  nineDarters: number
  oneEighties: number
  bestCheckout: Checkout | null
  puzzles: { solved: number; noHint: number; bestRun: number }
  worm: { you: number; worm: number }
  checkouts: { you: number; worm: number }
}

/** Her darts career across every season. `best`: her best-ever place (D-0117 `m`). */
export function career(s: Season, log: PuzzleLog, kickoff: string, today: string, best?: number, repaired?: ReadonlySet<string>): Career {
  const spans = seasonsOf(s.windows, kickoff, today)
  const titles: Array<[string, string]> = s.tournaments
    .filter((r) => r.champion && r.over)
    .map((r) => [r.window.end, `${r.tournament.full} ${r.window.end.slice(0, 4)}`])
  for (const span of spans) {
    if (!span.end || span.end >= today) continue
    const pc = pcOf(s, span, today)
    if (pc.nights.length && pc.me.place === 1) titles.push([span.end, `Players Championship ${seasonName(span, today)}`])
  }
  const bestOf = new Map<string, TournamentResult>()
  for (const r of s.tournaments.filter((x) => x.over)) {
    const was = bestOf.get(r.tournament.code)
    const score = (x: TournamentResult) => stageOf(x) + (x.champion ? 1 : 0)
    if (!was || score(r) > score(was)) bestOf.set(r.tournament.code, r)
  }
  const moments = (s.game?.legs ?? []).flatMap((l) => l.moments)
  const p = puzzleStats(log, today, repaired)
  const place = best ?? (s.merit.points > 0 ? s.merit.place : undefined)
  return {
    seasons: spans.length,
    titles: titles.sort((a, b) => b[0].localeCompare(a[0])).map(([, t]) => t),
    bestRuns: [...bestOf.values()]
      .sort((a, b) => a.tournament.full.localeCompare(b.tournament.full))
      .map((r) => resultText(r.tournament, r.window.end.slice(0, 4), r)),
    highestPlace: place !== undefined ? Math.min(place, s.merit.points > 0 ? s.merit.place : place) : null,
    nineDarters: moments.filter((m) => m.kind === 'nine-darter').length,
    oneEighties: moments.filter((m) => m.kind === '180').length,
    bestCheckout: bestCheckoutIn(s.game, null),
    puzzles: { solved: p.solved, noHint: p.noHint, bestRun: p.bestRun },
    worm: wormRecord(s.game, null),
    checkouts: headToHead(log),
  }
}
