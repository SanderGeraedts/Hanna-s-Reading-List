import type { Book } from '../library'
import type { Season } from './season'
import type { DartsPages } from './pages'
import type { TournamentResult } from './tournaments'
import { HER, tournamentOf } from './tournaments'
import { addDaysIso } from './ical'
import { isRival, nicknameOf, winnerOf } from './rivals'
import { hashOf } from './players'

/**
 * Darts extras (Hanna, grilled 29 November 2026, built 3 December), all worked out from her
 * season, nothing saved:
 * - the live match score of the round she is playing ("Last 16 vs The Spiky Hedgehog · You 84 – 62");
 * - the result of a round on the day after it ("You beat The Spiky Hedgehog 212–180! Quarter-final
 *   next: The Lucky Otter" / "Out in the last 16. Next up: the Grand Prix in 3 weeks.");
 * - at most one short made-up news item a day ("The Lucky Otter wins the Grand Prix!");
 * - the Book of the tournament: the book with the most pages in a finished tournament.
 */

const name = (p: number) => (p === HER ? 'you' : nicknameOf(p))
const short = (r: TournamentResult) => tournamentOf(r.window.code)?.short ?? 'tournament'

/** The match she is playing now, as a line: "Last 16 vs The Spiky Hedgehog · You 84 – 62". */
export function liveScore(s: Pick<Season, 'tournaments'>): string | null {
  for (const r of s.tournaments) {
    const ko = r.ko
    if (!ko || ko.current === null || ko.out) continue
    const step = ko.path.find((p) => p.round === ko.current)
    if (!step || step.game.winner !== undefined) continue
    const g = step.game
    const herA = g.a === HER
    const opp = herA ? g.b : g.a
    const her = herA ? g.sa : g.sb
    const theirs = herA ? g.sb : g.sa
    return `${ko.names[ko.current]} vs ${name(opp)} · You ${her} – ${theirs}`
  }
  return null
}

/** "in 3 days", "in 2 weeks" */
const inDays = (from: string, to: string) => {
  const n = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
  return n <= 1 ? 'tomorrow' : n < 14 ? `in ${n} days` : `in ${Math.round(n / 7)} weeks`
}

/**
 * The round she finished yesterday, as one line for today (with `party` for a win), or null.
 * Only knock-outs; a Premier League night has its own table.
 */
export function roundResult(s: Pick<Season, 'tournaments' | 'windows'>, today: string): { line: string; party: boolean } | null {
  const yesterday = addDaysIso(today, -1)
  for (const r of s.tournaments) {
    const ko = r.ko
    if (!ko) continue
    for (const step of ko.path) {
      if (ko.roundDays[step.round]?.at(-1) !== yesterday || step.game.winner === undefined) continue
      const g = step.game
      const herA = g.a === HER
      const opp = herA ? g.b : g.a
      const score = `${herA ? g.sa : g.sb}–${herA ? g.sb : g.sa}`
      if (g.winner === HER) {
        if (step.round === ko.names.length - 1) return { line: `You won the ${short(r)}! 🏆 You beat ${name(opp)} ${score} in the final.`, party: true }
        const nextRound = ko.names[step.round + 1]
        const nextGame = ko.rounds[step.round + 1]?.find((x) => x.a === HER || x.b === HER)
        const nextOpp = nextGame ? (nextGame.a === HER ? nextGame.b : nextGame.a) : undefined
        return { line: `You beat ${name(opp)} ${score}! ${nextRound} next${nextOpp !== undefined ? `: ${name(nextOpp)}` : ''}.`, party: true }
      }
      const next = s.windows.filter((w) => w.start > today).sort((a, b) => a.start.localeCompare(b.start))[0]
      const nextText = next ? ` Next up: the ${tournamentOf(next.code)?.short ?? 'next tournament'} ${inDays(today, next.start)}.` : ''
      return { line: `Out in the ${ko.names[step.round].toLowerCase()} against ${name(opp)}, ${score}.${nextText}`, party: false }
    }
  }
  return null
}

/**
 * At most one short news item a day, the same all day: a rival's title in the last week, her
 * Order of Merit place, or a rival on a run. Null when there's nothing to tell.
 */
export function newsOfTheDay(s: Pick<Season, 'tournaments' | 'merit'>, today: string): string | null {
  const weekAgo = addDaysIso(today, -7)
  const items: string[] = []
  for (const r of s.tournaments) {
    if (!r.over || r.window.end < weekAgo || r.window.end >= today) continue
    const w = winnerOf(r)
    if (w !== undefined && isRival(w)) items.push(`${nicknameOf(w)} wins the ${short(r)}!`)
    else if (w === HER) items.push(`Champion! You won the ${short(r)}.`)
  }
  if (s.merit?.place) items.push(`You're ${ordinal(s.merit.place)} in the Order of Merit.`)
  if (!items.length) return null
  return items[hashOf(`news:${today}`) % items.length]
}

export function ordinal(n: number): string {
  const t = n % 100
  if (t >= 11 && t <= 13) return `${n}th`
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
}

/** The Book of the tournament: the book with the most darts pages over a tournament's days. */
export function bookOfTournament(r: TournamentResult, byDay: DartsPages, books: readonly Book[]): Book | null {
  const sum = new Map<string, number>()
  for (const [day, d] of Object.entries(byDay)) {
    if (day < r.window.start || day > r.window.end) continue
    for (const [id, p] of Object.entries(d.books)) sum.set(id, (sum.get(id) ?? 0) + p)
  }
  let best: string | null = null
  for (const [id, p] of sum) if (p > 0 && (!best || p > sum.get(best)! || (p === sum.get(best)! && id < best))) best = id
  return best ? (books.find((b) => b.id === best) ?? null) : null
}
