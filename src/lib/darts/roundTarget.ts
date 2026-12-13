import type { Book } from '../library'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, dayDiff } from './tournaments'
import type { Game, Knockout, PremierLeague } from './tournaments'

/**
 * Each tournament round's target (Hanna, 12 December 2026, T-0201), worked out from the game,
 * nothing saved:
 * - the round's preview: her opponent and the score they will end the round with ("Beat 186 by
 *   Sunday: about 47 a day"), before the round's first day and on its days;
 * - while it runs, how many pages she still needs: target minus her score (a tie is hers, so she
 *   needs to reach the target);
 * - after a round, its recap: both scores, the days played and her top book of the round.
 * A knock-out's target is `Knockout.targets` (the very sum of the opponent's score); a Premier
 * League night's is her opponent's score of that night, which is fixed for the night.
 */

export interface RoundTarget {
  /** "Last 16", "League night" */
  label: string
  opponent: number
  /** the opponent's final score of the round */
  target: number
  /** her score so far (her team's in the World Cup) */
  her: number
  /** the round's last day, yyyy-mm-dd */
  lastDay: string
  /** the round's days still to come, today included */
  daysLeft: number
  /** target − her, at least 0 */
  toWin: number
  /** about this much a day still to come (rounded up), 0 once she has reached the target */
  perDay: number
  /** the round has begun (its first day is today or before) */
  started: boolean
  /** the World Cup with her dog: points, not pages */
  team: boolean
}

const sides = (g: Game) => {
  const herA = g.a === HER
  return { her: herA ? g.sa : g.sb, theirs: herA ? g.sb : g.sa, opponent: herA ? g.b : g.a }
}

function target(label: string, g: Game, goal: number, days: readonly string[], today: string, team: boolean): RoundTarget {
  const { her, opponent } = sides(g)
  const daysLeft = days.filter((d) => d >= today).length
  const toWin = Math.max(0, goal - her)
  return {
    label,
    opponent,
    target: goal,
    her,
    lastDay: days.at(-1)!,
    daysLeft,
    toWin,
    perDay: toWin > 0 && daysLeft > 0 ? Math.ceil(toWin / daysLeft) : 0,
    started: days[0] <= today,
    team,
  }
}

/**
 * Her round to aim at in a knock-out: the one she plays today, or else the next one she is drawn in
 * (before its first day). Null when she is out, has won it, or no round of hers is to come.
 */
export function knockoutTarget(ko: Knockout, today: string): RoundTarget | null {
  if (ko.out || ko.champion) return null
  for (let r = 0; r < ko.rounds.length; r++) {
    const days = ko.roundDays[r]
    if (!days?.length || days.at(-1)! < today) continue
    const g = ko.rounds[r].find((x) => x.a === HER || x.b === HER)
    const goal = ko.targets[r]
    if (!g || goal === undefined) return null
    return target(ko.names[r], g, goal, days, today, !!ko.pair)
  }
  return null
}

/** The 7 days a league night counts: the night and the 6 days before it. */
export const leagueWeek = (night: string) => Array.from({ length: 7 }, (_, i) => addDaysIso(night, i - 6))

/** Her next Premier League night's target: their score that night against her pages of its 7 days. */
export function leagueTarget(pl: PremierLeague, today: string): RoundTarget | null {
  if (!pl.next) return null
  const h = pl.her.find((x) => x.night === pl.next!.night)
  if (!h) return null
  return target('League night', h.game, sides(h.game).theirs, leagueWeek(h.night), today, false)
}

const pages = (n: number, team: boolean) => (team ? `${n} more ${n === 1 ? 'point' : 'points'}` : `${n} more ${n === 1 ? 'page' : 'pages'}`)

/** "Sunday" within the week ahead, "tonight" on the day itself, else "Sun 20 Dec". */
export function byWhen(lastDay: string, today: string): string {
  const at = new Date(`${lastDay}T12:00:00Z`)
  if (lastDay === today) return 'tonight'
  if (dayDiff(today, lastDay) < 7) return at.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
  return at.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}

/** The preview line: "Beat 186 by Sunday: about 47 a day"; once she is past it, "Their target: 186 by Sunday". */
export function targetLine(t: RoundTarget, today: string): string {
  const when = byWhen(t.lastDay, today)
  const by = when === 'tonight' ? 'tonight' : `by ${when}`
  if (t.toWin === 0) return `Their target: ${t.target} ${by}`
  if (t.daysLeft <= 1) return `Beat ${t.target} ${by}`
  return `Beat ${t.target} ${by}: about ${t.perDay} a day`
}

/** While the round runs: "34 more pages to win this round", or "You're ahead of their target 🎯". */
export function toWinLine(t: RoundTarget): string | null {
  if (!t.started) return null
  if (t.her === t.target) return 'Level with their target: a tie is yours 🎯'
  return t.toWin > 0 ? `${pages(t.toWin, t.team)} to win this ${t.label === 'League night' ? 'night' : 'round'}` : "You're ahead of their target 🎯"
}

export interface RoundRecap {
  label: string
  opponent: number
  her: number
  theirs: number
  won: boolean
  /** the round's days */
  days: string[]
  /** the book with the most darts pages in the round's days */
  book: Book | null
}

/** The book with the most darts pages on the given days (a tie: the lower id), or null. */
export function topBookOn(byDay: DartsPages, days: readonly string[], books: readonly Book[]): Book | null {
  const sum = new Map<string, number>()
  for (const day of days) for (const [id, p] of Object.entries(byDay[day]?.books ?? {})) sum.set(id, (sum.get(id) ?? 0) + p)
  let best: string | null = null
  for (const [id, p] of sum) if (p > 0 && (!best || p > sum.get(best)! || (p === sum.get(best)! && id < best))) best = id
  return best ? (books.find((b) => b.id === best) ?? null) : null
}

const recap = (label: string, g: Game, days: readonly string[], byDay: DartsPages, books: readonly Book[]): RoundRecap => {
  const { her, theirs, opponent } = sides(g)
  return { label, opponent, her, theirs, won: g.winner === HER, days: [...days], book: topBookOn(byDay, days, books) }
}

/** Her last decided knock-out round, until the next round's result replaces it. */
export function knockoutRecap(ko: Knockout, byDay: DartsPages, books: readonly Book[]): RoundRecap | null {
  const last = ko.path.filter((p) => p.game.winner !== undefined).at(-1)
  return last ? recap(ko.names[last.round], last.game, ko.roundDays[last.round], byDay, books) : null
}

/** Her last decided league night (its 7 days). */
export function leagueRecap(pl: PremierLeague, byDay: DartsPages, books: readonly Book[]): RoundRecap | null {
  const last = pl.her.filter((h) => h.game.winner !== undefined).at(-1)
  return last ? recap('League night', last.game, leagueWeek(last.night), byDay, books) : null
}
