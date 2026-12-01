import type { DartsPages } from './pages'
import { usualCalendarDay } from './pages'
import type { Window } from './tournaments'
import { HER } from './tournaments'
import { PLAYERS, seeded, strengthOf } from './players'
import { addDaysIso } from './ical'

/**
 * The Players Championship (Hanna, 29 November): not one knock-out but a ranking over the whole
 * darts season. Every darts night of the season that isn't a night of another tournament is a
 * Players Championship night: the 64 players (her and the 63 regulars) are drawn into pairs, she
 * plays one of them with her darts pages that night, and a win is 2 points. The table starts fresh
 * when a new season starts, the day after the Worlds end. The Players Championship *Finals* stays
 * a knock-out of its own (`tournaments.ts`). Nothing is saved: it is worked out from her darts
 * days, tournament windows and pages.
 */

export const PC_WIN = 2

export interface SeasonSpan {
  /** first day, yyyy-mm-dd */
  start: string
  /** the last Worlds day that ends this season; null while no Worlds is in her calendar yet */
  end: string | null
}

/**
 * The darts season `today` is in (Hanna: it ends after the Worlds, not on 1 January). It starts the
 * day after the last Worlds that ended before today, or at `from` (her kick-off) when there was
 * none, and ends on the last day of the next Worlds.
 */
export function seasonSpan(windows: readonly Window[], today: string, from: string): SeasonSpan {
  const worlds = windows.filter((w) => w.code === 'w').sort((a, b) => a.start.localeCompare(b.start))
  const before = worlds.filter((w) => w.end < today).at(-1)
  const next = worlds.find((w) => w.end >= today)
  const start = before ? addDaysIso(before.end, 1) : from
  return { start: start > from ? start : from, end: next?.end ?? null }
}

export interface PcRow {
  player: number
  played: number
  won: number
  points: number
  place: number
}

export interface PlayersChampionship {
  span: SeasonSpan
  /** the season's Players Championship nights up to today, oldest first */
  nights: string[]
  /** her game of each night (decided once the night is over) */
  her: Array<{ night: string; opponent: number; her: number; theirs: number; won?: boolean }>
  table: PcRow[]
  /** her row */
  me: PcRow
}

/** a creature's score on a night: about its usual night, by its strength */
const creatureNight = (rnd: () => number, p: number) => Math.round((25 + rnd() * 35) * strengthOf(p))

/**
 * The table on `today`. `byDay` are her darts pages with darts nights doubled (and the genre of
 * the night), `paceByDay` as read (her opponent's pace follows her own usual day, like The
 * Bookworm, so a slow month stays winnable).
 */
export function playersChampionship(
  dartsDays: ReadonlySet<string>,
  windows: readonly Window[],
  byDay: DartsPages,
  paceByDay: DartsPages,
  span: SeasonSpan,
  today: string,
): PlayersChampionship {
  const inOther = (d: string) => windows.some((w) => w.start <= d && d <= w.end)
  const nights = [...dartsDays].filter((d) => d >= span.start && (!span.end || d <= span.end) && d <= today && !inOther(d)).sort()
  const field = [HER, ...PLAYERS.map((_, i) => i)]
  const rows = new Map<number, PcRow>(field.map((p) => [p, { player: p, played: 0, won: 0, points: 0, place: 0 }]))
  const her: PlayersChampionship['her'] = []
  for (const night of nights) {
    const rnd = seeded(`pc:${night}`)
    const order = [...field]
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    const decided = night < today
    for (let i = 0; i < order.length; i += 2) {
      const a = order[i]
      const b = order[i + 1]
      let winner: number | undefined
      if (a === HER || b === HER) {
        const opp = a === HER ? b : a
        // her usual day, doubled like her darts night, a little up or down
        const theirs = Math.round(usualCalendarDay(paceByDay, night) * 2 * (0.8 + rnd() * 0.4))
        const mine = Math.round(byDay[night]?.pages ?? 0)
        const game: PlayersChampionship['her'][number] = { night, opponent: opp, her: mine, theirs }
        if (decided) {
          game.won = mine >= theirs
          winner = game.won ? HER : opp
        }
        her.push(game)
      } else {
        const sa = creatureNight(rnd, a)
        const sb = creatureNight(rnd, b)
        winner = sa >= sb ? a : b
      }
      if (!decided || winner === undefined) continue
      for (const p of [a, b]) {
        const row = rows.get(p)!
        row.played++
        if (winner === p) {
          row.won++
          row.points += PC_WIN
        }
      }
    }
  }
  const table = [...rows.values()].sort(
    (p, q) => q.points - p.points || q.won - p.won || (p.player === HER ? 1 : q.player === HER ? -1 : p.player - q.player),
  )
  table.forEach((r, i) => (r.place = i + 1))
  return { span, nights, her, table, me: rows.get(HER)! }
}

/** "2026/27": the season's name, by the years it runs in. */
export function seasonName(span: SeasonSpan, today: string): string {
  const a = span.start.slice(0, 4)
  const endYear = (span.end ?? (today > span.start ? today : span.start)).slice(0, 4)
  return a === endYear ? a : `${a}/${endYear.slice(2)}`
}
