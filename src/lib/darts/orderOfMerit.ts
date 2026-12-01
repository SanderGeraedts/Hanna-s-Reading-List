import { dayOfYear } from '../keptDays'
import type { Game } from './game'
import type { TournamentResult } from './tournaments'
import { stageOf } from './tournaments'
import { PLAYERS, strengthOf } from './players'

/**
 * The Order of Merit (D-0118 §7): a year-long ranking against the 63 creature players, each with a
 * fixed seeded season pace. She earns 1 point a leg won, 5 a match won, 2^round reached in a
 * tournament (2 for the last 32, 4 for the last 16, … 32 for the final) and 25 for a tournament
 * win. It starts again at 0 on 1 January; only her best-ever place is saved (D-0117 `m`).
 */

export const POINTS = { leg: 1, match: 5, win: 25 } as const
/** a creature's points per day at strength 1 */
export const SEASON_RATE = 0.45
export const FIELD = PLAYERS.length + 1

/** Tournament points for reaching round `r` (0 = last 32; a bigger field's earlier rounds are below 0 and give 1) and maybe winning it. */
export const tournamentPoints = (reached: number, champion: boolean) => Math.max(1, 2 ** (reached + 1)) + (champion ? POINTS.win : 0)

/** Her points in `year` up to `today`. */
export function herPoints(game: Game | null, tournaments: readonly TournamentResult[], year: string, today: string): number {
  let pts = 0
  const inYear = (d?: string) => !!d && d.startsWith(year) && d <= today
  for (const l of game?.legs ?? []) if (l.winner === 'her' && inYear(l.end)) pts += POINTS.leg
  for (const m of game?.matches ?? []) if (m.winner === 'her' && inYear(m.end)) pts += POINTS.match
  for (const t of tournaments) if (inYear(t.window.start)) pts += tournamentPoints(stageOf(t), t.champion)
  return pts
}

/** A creature's points on `today`: its season pace times the days of the year so far. */
export const creaturePoints = (i: number, today: string) => Math.floor(strengthOf(i) * SEASON_RATE * (dayOfYear(today) + 1))

export interface MeritRow {
  /** a creature's index, or -1 for her */
  player: number
  points: number
  place: number
}

export interface OrderOfMerit {
  rows: MeritRow[]
  /** her place, 1–64 */
  place: number
  points: number
}

/**
 * The table on `today`, best first. A creature level with her stands above her, so on 1 January
 * (everyone at 0) she starts at the bottom and climbs. `bonus`: the rivals' points from the
 * tournaments they won or reached the final of this year (`rivals.ts`), on top of their pace.
 */
export function orderOfMerit(points: number, today: string, bonus?: ReadonlyMap<number, number>): OrderOfMerit {
  const all = [{ player: -1, points }, ...PLAYERS.map((_, i) => ({ player: i, points: creaturePoints(i, today) + (bonus?.get(i) ?? 0) }))]
  all.sort((a, b) => b.points - a.points || (a.player === -1 ? 1 : b.player === -1 ? -1 : a.player - b.player))
  const rows = all.map((r, i) => ({ ...r, place: i + 1 }))
  return { rows, place: rows.find((r) => r.player === -1)!.place, points }
}

/** Her best-ever place to save (D-0117 `m`), or undefined when it doesn't change. Points 0 never count. */
export function betterBest(best: number | undefined, place: number, points: number): number | undefined {
  if (points <= 0) return undefined
  return best === undefined || place < best ? place : undefined
}

/**
 * The short table (T-0152 Design §6): the top 3, then two above her, her row and two below.
 * `null` marks the "…" between the two parts.
 */
export function shortTable(rows: readonly MeritRow[]): Array<MeritRow | null> {
  const at = rows.findIndex((r) => r.player === -1)
  const keep = new Set<number>([0, 1, 2])
  for (let i = at - 2; i <= at + 2; i++) if (i >= 0 && i < rows.length) keep.add(i)
  const out: Array<MeritRow | null> = []
  let last = -1
  for (const i of [...keep].sort((a, b) => a - b)) {
    if (i > last + 1) out.push(null)
    out.push(rows[i])
    last = i
  }
  return out
}
