import type { TournamentResult } from './tournaments'
import { HER, ROUNDS, stageOf } from './tournaments'
import { PLAYERS } from './players'

/**
 * The Order of Merit (D-0118 §7): a year-long ranking against the 63 creature players. From
 * 12 December 2026 (Hanna, T-0205: her 501 points weren't fair, the creatures can't play the 501)
 * everyone, her and every creature alike, earns points only from tournaments: 2^round reached
 * (2 for the last 32, 4 for the last 16, … 32 for the final) and 25 for a tournament win, worked out
 * from the brackets. It starts again at 0 on 1 January; only her best-ever place is saved
 * (D-0117 `m`).
 */

export const POINTS = { win: 25 } as const
export const FIELD = PLAYERS.length + 1

/** Tournament points for reaching round `r` (0 = last 32; a bigger field's earlier rounds are below 0 and give 1) and maybe winning it. */
export const tournamentPoints = (reached: number, champion: boolean) => Math.max(1, 2 ** (reached + 1)) + (champion ? POINTS.win : 0)

/** Her points in `year` up to `today`: her tournaments only. */
export function herPoints(tournaments: readonly TournamentResult[], year: string, today: string): number {
  let pts = 0
  for (const t of tournaments) if (t.window.start.startsWith(year) && t.window.start <= today) pts += tournamentPoints(stageOf(t), t.champion)
  return pts
}

/**
 * The creatures' points in `year`, from the same brackets and on the same scale as hers: in a
 * knock-out each player's furthest round (a decided win takes it into the next one) and the
 * champion's 25; in the Premier League 0 for the league, 3 for the semi-finals and 4 for the final.
 * Players outside the 63 of the table (a big field's extra entrants) are left out.
 */
export function creatureTournamentPoints(results: readonly TournamentResult[], year: string, today: string): Map<number, number> {
  const out = new Map<number, number>()
  for (const r of results) {
    if (!r.window.start.startsWith(year) || r.window.start > today) continue
    const reached = new Map<number, number>()
    let champ: number | undefined
    const reach = (p: number, stage: number) => reached.set(p, Math.max(reached.get(p) ?? -Infinity, stage))
    if (r.ko) {
      const shift = r.ko.rounds.length - ROUNDS.length
      const last = r.ko.rounds.length - 1
      r.ko.rounds.forEach((games, rd) => {
        for (const g of games) {
          reach(g.a, rd - shift)
          reach(g.b, rd - shift)
          if (g.winner === undefined) continue
          if (rd === last) champ = g.winner
          else reach(g.winner, rd + 1 - shift)
        }
      })
    } else if (r.pl) {
      for (const row of r.pl.table) reach(row.player, 0)
      const f = r.pl.final ?? []
      for (const g of f.slice(0, 2)) {
        reach(g.a, 3)
        reach(g.b, 3)
        if (g.winner !== undefined) reach(g.winner, 4)
      }
      if (f[2]) {
        reach(f[2].a, 4)
        reach(f[2].b, 4)
        champ = f[2].winner
      }
    }
    for (const [p, stage] of reached) {
      if (p === HER || p < 0 || p >= PLAYERS.length) continue
      out.set(p, (out.get(p) ?? 0) + tournamentPoints(stage, p === champ))
    }
  }
  return out
}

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
 * (everyone at 0) she starts at the bottom and climbs. `creatures`: the creatures' tournament
 * points this year (`creatureTournamentPoints`).
 */
export function orderOfMerit(points: number, creatures?: ReadonlyMap<number, number>): OrderOfMerit {
  const all = [{ player: -1, points }, ...PLAYERS.map((_, i) => ({ player: i, points: creatures?.get(i) ?? 0 }))]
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
