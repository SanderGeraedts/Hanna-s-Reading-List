import { dayAt, dayOfYear } from '../keptDays'
import type { DartsPages } from './pages'
import { usualCalendarDay } from './pages'
import type { CalendarEvent } from './ical'
import { addDaysIso } from './ical'
import { PLAYERS, creatureName, drawField, drawPlayers, seeded, strengthOf } from './players'
import { OPEN_DRAW, SEEDING_FROM, seededBracket, shuffled, toughness } from './seeding'
import type { Partner } from './worldCup'
import { USUAL_PARTNER_POINTS, teamScore, walkPoints } from './worldCup'

/**
 * Tournaments from her darts calendar (D-0118 §5–§6). An event whose name contains a tournament's
 * name makes it run; events of one tournament less than 45 days apart are one window (the Worlds
 * cross New Year). Knock-outs of 32 creature players and the Premier League; nothing per game is
 * saved, only the windows (D-0117 `t`), and every game is worked out again from her pages.
 */

export type Format = 'ko' | 'pl'

export interface Tournament {
  /** one letter, the code in D-0117 `t` */
  code: string
  /** "Worlds": the dashboard line and the calendar band */
  short: string
  /** "World Championship": the heading */
  full: string
  format: Format
  /** lower-case names an event may contain */
  names: string[]
}

export const TOURNAMENTS: readonly Tournament[] = [
  { code: 'w', short: 'Worlds', full: 'World Championship', format: 'ko', names: ['world championship', 'world darts championship', 'worlds'] },
  { code: 'p', short: 'Premier League', full: 'Premier League', format: 'pl', names: ['premier league'] },
  { code: 'u', short: 'UK Open', full: 'UK Open', format: 'ko', names: ['uk open'] },
  { code: 'm', short: 'World Matchplay', full: 'World Matchplay', format: 'ko', names: ['world matchplay'] },
  { code: 'f', short: 'Players Championship Finals', full: 'Players Championship Finals', format: 'ko', names: ['players championship finals'] },
  { code: 'g', short: 'Grand Prix', full: 'World Grand Prix', format: 'ko', names: ['grand prix'] },
  { code: 's', short: 'Grand Slam', full: 'Grand Slam of Darts', format: 'ko', names: ['grand slam'] },
  { code: 'e', short: 'European Championship', full: 'European Championship', format: 'ko', names: ['european championship'] },
  { code: 'a', short: 'World Masters', full: 'World Masters', format: 'ko', names: ['world masters'] },
  { code: 'c', short: 'World Cup', full: 'World Cup', format: 'ko', names: ['world cup'] },
]

/** the World Cup: a pairs event with her dog when one is set up (`worldCup.ts`) */
export const WORLD_CUP = 'c'
/** the World Championship: its final is a big night (`worldsFinal.ts`) */
export const WORLDS = 'w'

export const GAP_DAYS = 45
export const PER_YEAR = 16
/**
 * A window in `t` is 4 characters (D-0117): the code, the start day of the year (base 36, 2) and
 * the length in days (base 36, 1). A window longer than 35 days (a Premier League season) is
 * written as length `z` followed by an **end piece** of 4 more characters: the same code, the end
 * day of the year and `0` (no window is 0 days long). So its real end survives saving (T-0152
 * test: a Premier League once ran all year through her weekly darts nights).
 */
const MAX_LEN = 35

export const tournamentOf = (code: string) => TOURNAMENTS.find((t) => t.code === code)

/** The tournament an event's name names, or null. */
export function tournamentIn(name: string): Tournament | null {
  const n = name.toLowerCase()
  return TOURNAMENTS.find((t) => t.names.some((x) => n.includes(x))) ?? null
}

export interface Window {
  code: string
  /** first day, yyyy-mm-dd */
  start: string
  /** last day, yyyy-mm-dd */
  end: string
}

export const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

/** The tournament windows among her calendar's events, oldest first. */
export function windowsFromEvents(events: readonly CalendarEvent[]): Window[] {
  const byCode = new Map<string, string[]>()
  for (const e of events) {
    const t = tournamentIn(e.name)
    if (t) byCode.set(t.code, [...(byCode.get(t.code) ?? []), e.day])
  }
  const out: Window[] = []
  for (const [code, days] of byCode) {
    const sorted = [...new Set(days)].sort()
    let cur: Window | null = null
    for (const day of sorted) {
      if (cur && dayDiff(cur.end, day) < GAP_DAYS) cur.end = day
      else {
        cur = { code, start: day, end: day }
        out.push(cur)
      }
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.code.localeCompare(b.code))
}

/** Windows written the D-0117 way: `yyyy` (the start's year) → 4 characters each (8 for a long one), at most 64. */
export function encodeWindows(windows: readonly Window[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const w of windows) {
    if (!tournamentOf(w.code)) continue
    const y = w.start.slice(0, 4)
    const days = dayDiff(w.start, w.end) + 1
    const doy = (d: string) => dayOfYear(d).toString(36).padStart(2, '0')
    const piece = days <= MAX_LEN ? w.code + doy(w.start) + days.toString(36) : w.code + doy(w.start) + 'z' + w.code + doy(w.end) + '0'
    if ((out[y] ?? '').length + piece.length <= PER_YEAR * 4) out[y] = (out[y] ?? '') + piece
  }
  return out
}

/**
 * The windows `t` holds. A long window ends on its end piece's day (in the next year when that
 * day of the year comes before its start); one saved without an end piece ends after 35 days.
 */
export function decodeWindows(t: Record<string, string> | undefined, _dartsDays?: ReadonlySet<string>): Window[] {
  const out: Window[] = []
  for (const [y, v] of Object.entries(t ?? {})) {
    let last: Window | null = null
    for (let i = 0; i + 4 <= v.length; i += 4) {
      const code = v[i]
      const doy = parseInt(v.slice(i + 1, i + 3), 36)
      const len = parseInt(v[i + 3], 36)
      if (!tournamentOf(code) || Number.isNaN(doy) || Number.isNaN(len)) continue
      if (len === 0) {
        // an end piece: the long window just before it ends on this day
        if (last && last.code === code) {
          const sameYear = dayAt(Number(y), doy)
          last.end = sameYear >= last.start ? sameYear : dayAt(Number(y) + 1, doy)
        }
        continue
      }
      const start = dayAt(Number(y), doy)
      last = { code, start, end: addDaysIso(start, len - 1) }
      out.push(last)
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start))
}

/** The window running on `day`, if any. */
export const runningOn = (windows: readonly Window[], day: string) => windows.find((w) => w.start <= day && day <= w.end) ?? null

/**
 * The countdown (D-0118 §6): "Worlds start in 12 days" from 30 days before a window, "… tomorrow"
 * at 1 day; nothing while one runs or when none is near.
 */
export function countdownText(windows: readonly Window[], today: string): string | null {
  if (runningOn(windows, today)) return null
  const next = windows.filter((w) => w.start > today).sort((a, b) => a.start.localeCompare(b.start))[0]
  if (!next) return null
  const days = dayDiff(today, next.start)
  if (days > 30) return null
  const t = tournamentOf(next.code)!
  const verb = t.short === 'Worlds' ? 'start' : 'starts'
  return `${t.short} ${verb} ${days === 1 ? 'tomorrow' : `in ${days} days`}`
}

// ---------------------------------------------------------------- the games

export const HER = -1
export const ROUNDS = ['Last 32', 'Last 16', 'Quarter-final', 'Semi-final', 'Final'] as const
export const ROUND_SHORT = ['32', '16', 'QF', 'SF', 'Final'] as const
export const ROUND_STEP = 0.05

/**
 * From this day (Hanna, 12 December 2026, T-0206: the first rounds felt too easy) a tournament
 * that starts on it or later has opponents aiming at her usual *darts* score (twice her usual
 * calendar day of normal pages plus sleep reads and podcasts, `hardPace`), rising from 0.85 of it
 * in the first round to 1.15 in the final. Tournaments that started before it never change.
 */
export const HARDER_FROM = '2026-12-13'
export const HARD_FIRST = 0.85
export const HARD_LAST = 1.15
/** the factor of round `r` of `R` rounds under the harder rule */
export const hardFactor = (r: number, R: number) => (R > 1 ? HARD_FIRST + ((HARD_LAST - HARD_FIRST) * r) / (R - 1) : HARD_LAST)

/**
 * The round names for a field of `size` players (Hanna's "How many players?", 8–1024): "Last 1024"
 * … "Last 16", then Quarter-final, Semi-final, Final. 32 gives `ROUNDS`.
 */
export function roundNames(size: number): string[] {
  const out: string[] = []
  for (let left = size; left >= 2; left /= 2)
    out.push(left === 2 ? 'Final' : left === 4 ? 'Semi-final' : left === 8 ? 'Quarter-final' : `Last ${left}`)
  return out
}

/** The short names for the bracket's round buttons: "1024" … "16", "QF", "SF", "Final". */
export const roundShort = (size: number) =>
  roundNames(size).map((n) => (n === 'Quarter-final' ? 'QF' : n === 'Semi-final' ? 'SF' : n === 'Final' ? 'Final' : n.slice(5)))

/**
 * A knock-out round as the round of a 32-player field, for the Order of Merit's points: the final
 * is always 4, the last 64 of a bigger field −1. The Premier League's `reached` is already this.
 */
export const stageOf = (r: { reached: number; ko?: { rounds: unknown[] } }) => (r.ko ? r.reached - (r.ko.rounds.length - ROUNDS.length) : r.reached)

export interface Game {
  /** player indexes; HER is her */
  a: number
  b: number
  sa: number
  sb: number
  /** decided: the winner's index */
  winner?: number
}

export interface Knockout {
  window: Window
  /** the field: 8 to 1024 players (32 unless she picked another) */
  size: number
  /** the rounds' names, `roundNames(size)` */
  names: string[]
  /** rounds[r]: the matches of round r, in bracket order (empty while not drawn yet) */
  rounds: Game[][]
  /** the darts days each round is played on */
  roundDays: string[][]
  /** her matches, one per round she has played or is playing */
  path: Array<{ round: number; game: Game }>
  /** the furthest round she has reached (0 = last 32) */
  reached: number
  /** she lost in `reached` */
  out: boolean
  champion: boolean
  /** the round being played today, or null when none is */
  current: number | null
  /**
   * Her opponent's final score in each round she is drawn in (T-0201): what they will have when the
   * round ends, by the same sum as their score so far (`opponentAfter`). A hole where she isn't in it.
   */
  targets: number[]
  /** the seeded players, best first (seeded windows only, `seeding.ts`) */
  seeds?: number[]
  /** an open draw every round (the UK Open) */
  open?: boolean
  /**
   * The World Cup with her dog (`worldCup.ts`): the dog's name, the team's boost and the dog's
   * points in each round so far. Left out: she plays alone.
   */
  pair?: { name: string; boost: number; points: number[] }
}

/**
 * How a knock-out is drawn (`seeding.ts`): `ranking` (best first) seeds it by the Order of Merit;
 * `open` draws every round afresh. Left out: the plain draw of the windows before seeding.
 */
export interface KnockoutOptions {
  ranking?: readonly number[]
  open?: boolean
  /** a pairs event (the World Cup): her partner's walk counts for the team */
  pair?: Partner
  /** the harder opponents (T-0206): her pace with sleep reads and podcasts, for a window from HARDER_FROM */
  hardPace?: DartsPages
}

/** her pages on the given days, up to today */
const pagesOn = (byDay: DartsPages, days: readonly string[], today: string) =>
  Math.round(days.filter((d) => d <= today).reduce((n, d) => n + (byDay[d]?.pages ?? 0), 0))

/**
 * Her opponent's knock-out score after `played` days of a round: their pace a day (with a partner's
 * walk in the World Cup) times the days played. With all the round's days it is the round's target.
 */
export const opponentAfter = (perDay: number, played: number) => Math.round(perDay * played)

/** a creature's score in a match without her: around 30–170 pages, by its strength */
const otherScore = (rnd: () => number, p: number) => Math.round((50 + rnd() * 70) * strengthOf(p))

function playOthers(rnd: () => number, a: number, b: number, decided: boolean): Game {
  const sa = otherScore(rnd, a)
  let sb = otherScore(rnd, b)
  if (sa === sb) sb -= 1
  return decided ? { a, b, sa, sb, winner: sa > sb ? a : b } : { a, b, sa: 0, sb: 0 }
}

/** The darts days inside a window. */
export const windowDays = (w: Window, dartsDays: ReadonlySet<string>) => [...dartsDays].filter((d) => d >= w.start && d <= w.end).sort()

/**
 * A knock-out (D-0118 §5): 32 players, her and 31 creatures drawn from the window's seed; the five
 * rounds spread evenly over the window's darts days. Her score in a round is her darts pages on its
 * days (`byDay`, darts nights already doubled); her opponent's is her usual calendar day (from
 * `paceByDay`, not doubled) × the round's days played × 1.05 per round. A round is decided after its
 * last day; a tie is hers (as in 501).
 */
export function knockout(
  w: Window,
  days: readonly string[],
  byDay: DartsPages,
  paceByDay: DartsPages,
  today: string,
  size = 32,
  opts: KnockoutOptions = {},
): Knockout {
  const seed = `${w.code}:${w.start}`
  const rnd = seeded(seed)
  const names = roundNames(size)
  const R = names.length
  let field: number[]
  let seeds: number[] | undefined
  if (opts.ranking && !opts.open) {
    ;({ field, seeds } = seededBracket(rnd, size, opts.ranking))
  } else {
    // 32 players draws exactly as before the size choice, so a running bracket never changes
    field = [HER, ...drawField(seed, size - 1)]
    // her place in the bracket, by the seed
    const at = Math.floor(rnd() * size)
    ;[field[0], field[at]] = [field[at], field[0]]
  }
  // seeded and open-draw brackets: a stronger opponent pushes her a little harder
  const drawn = !!opts.ranking || !!opts.open
  const n = days.length
  const roundDays = names.map((_, r) => {
    if (!n) return []
    const from = Math.min(n - 1, Math.floor((r * n) / R))
    const to = Math.max(from + 1, Math.floor(((r + 1) * n) / R))
    return days.slice(from, to)
  })
  const rounds: Game[][] = []
  const targets: number[] = []
  const pairPoints: number[] = []
  let alive = field
  const path: Knockout['path'] = []
  let reached = 0
  let out = false
  let current: number | null = null
  for (let r = 0; r < R; r++) {
    const rd = roundDays[r]
    const decided = rd.length > 0 && rd.at(-1)! < today
    const started = rd.length > 0 && rd[0] <= today
    if (started && !decided && current === null) current = r
    // an open draw: every round after the first is drawn afresh
    if (opts.open && r > 0) alive = shuffled(rnd, alive)
    const games: Game[] = []
    for (let i = 0; i < alive.length; i += 2) {
      const a = alive[i]
      const b = alive[i + 1]
      if (a === HER || b === HER) {
        const opp = a === HER ? b : a
        const base = opts.hardPace
          ? 2 * usualCalendarDay(opts.hardPace, rd[0] ?? w.start) * hardFactor(r, R)
          : usualCalendarDay(paceByDay, rd[0] ?? w.start) * (1 + ROUND_STEP) ** r
        const pace = base * (0.9 + rnd() * 0.2) * (drawn ? toughness(strengthOf(opp)) : 1)
        const played = rd.filter((d) => d <= today).length
        // the opposing pair's partner (the World Cup) brings a usual day's walk each day
        const perDay = opts.pair ? pace + USUAL_PARTNER_POINTS : pace
        let her = pagesOn(byDay, rd, today)
        const theirs = opponentAfter(perDay, played)
        // the score they end the round with (T-0201): the same sum, over all the round's days
        targets[r] = opponentAfter(perDay, rd.length)
        if (opts.pair) {
          // pairs (the World Cup): her dog's walk on the round's days, the team boosted by their friendship
          const pts = walkPoints(rd.filter((d) => d <= today).reduce((t, d) => t + opts.pair!.tenthsOn(d), 0))
          pairPoints[r] = pts
          her = teamScore(her, pts, opts.pair.boost)
        }
        const g: Game = a === HER ? { a, b, sa: her, sb: theirs } : { a, b, sa: theirs, sb: her }
        if (decided) g.winner = her >= theirs ? HER : opp
        games.push(g)
        if (started) {
          path.push({ round: r, game: g })
          reached = r
        }
        if (decided && g.winner !== HER) out = true
      } else games.push(playOthers(rnd, a, b, decided))
    }
    rounds.push(games)
    if (!decided) {
      // later rounds aren't known yet: the bracket shows them empty
      for (let k = r + 1; k < R; k++) rounds.push([])
      break
    }
    alive = games.map((g) => g.winner!)
  }
  const final = rounds[R - 1]?.[0]
  const champion = !!final && final.winner === HER
  const ko: Knockout = { window: w, size, names, rounds, roundDays, path, reached, out, champion, current, targets }
  if (seeds) ko.seeds = seeds
  if (opts.open) ko.open = true
  if (opts.pair) ko.pair = { name: opts.pair.name, boost: opts.pair.boost, points: pairPoints }
  return ko
}

export interface LeagueRow {
  player: number
  played: number
  won: number
  points: number
}

export interface PremierLeague {
  window: Window
  /** the nights, one match each (the last one is the final night when there are 2 or more) */
  nights: string[]
  /** her match of each league night, in order */
  her: Array<{ night: string; game: Game }>
  table: LeagueRow[]
  /** the final night's semi-finals (and the final once decided), when the league is over */
  final: Game[] | null
  finalNight: string | null
  /** the next league night still to come (or today), with her opponent */
  next: { night: string; opponent: number } | null
  champion: boolean
  /** her stage, as knock-out rounds for the points: 0 league, 3 semi-final, 4 final */
  reached: number
  over: boolean
}

/** The round-robin pairs of round k for 8 players (the circle method). */
function pairs(k: number): Array<[number, number]> {
  const ring = [1, 2, 3, 4, 5, 6, 7]
  const rot = ring.map((_, i) => ring[(i + k) % 7])
  const out: Array<[number, number]> = [[0, rot[0]]]
  for (let i = 1; i <= 3; i++) out.push([rot[i], rot[7 - i]])
  return out
}

/**
 * The Premier League (D-0118 §5): one match a night (each darts day in the window) against a
 * creature player, her darts pages of the 7 days up to that night against their score; 2 points a
 * win; a table of 8; the last night is the final night with the top 4.
 */
export function premierLeague(w: Window, nights: readonly string[], byDay: DartsPages, paceByDay: DartsPages, today: string, hardPace?: DartsPages): PremierLeague {
  const seed = `${w.code}:${w.start}`
  const rnd = seeded(seed)
  const field = [HER, ...drawPlayers(seed, 7)]
  const league = nights.length >= 2 ? nights.slice(0, -1) : [...nights]
  const finalNight = nights.length >= 2 ? nights.at(-1)! : null
  const rows = new Map<number, LeagueRow>(field.map((p) => [p, { player: p, played: 0, won: 0, points: 0 }]))
  const her: PremierLeague['her'] = []
  let next: PremierLeague['next'] = null
  const week = (night: string) => Array.from({ length: 7 }, (_, i) => addDaysIso(night, -i))
  const herScore = (night: string) => pagesOn(byDay, week(night), today)
  // the harder opponents (T-0206): her usual week of darts pages (6 days and the doubled night = 8 usual days), 1.15 on the final night
  const theirScore = (night: string) =>
    hardPace
      ? Math.round(usualCalendarDay(hardPace, night) * 8 * (night === finalNight ? HARD_LAST : 1) * (0.85 + rnd() * 0.3))
      : Math.round(usualCalendarDay(paceByDay, night) * 7 * (0.85 + rnd() * 0.3))
  league.forEach((night, i) => {
    const decided = night < today
    for (const [x, y] of pairs(i % 7)) {
      const a = field[x]
      const b = field[y]
      let g: Game
      if (a === HER) {
        const sb = theirScore(night)
        g = { a, b, sa: herScore(night), sb }
        if (decided) g.winner = g.sa >= sb ? HER : b
        her.push({ night, game: g })
        if (!decided && !next) next = { night, opponent: b }
      } else g = playOthers(rnd, a, b, decided)
      if (!decided) continue
      for (const p of [a, b]) {
        const row = rows.get(p)!
        row.played++
        if (g.winner === p) {
          row.won++
          row.points += 2
        }
      }
    }
  })
  const table = [...rows.values()].sort(
    (p, q) => q.points - p.points || q.won - p.won || (p.player === HER ? -1 : q.player === HER ? 1 : PLAYERS[p.player].localeCompare(PLAYERS[q.player])),
  )
  let final: Game[] | null = null
  let champion = false
  let reached = 0
  const leagueOver = league.every((n) => n < today)
  if (finalNight && leagueOver) {
    const top = table.slice(0, 4).map((r) => r.player)
    const decided = finalNight < today
    const play = (a: number, b: number): Game => {
      if (a !== HER && b !== HER) return playOthers(rnd, a, b, decided)
      const opp = a === HER ? b : a
      const sh = herScore(finalNight)
      const so = theirScore(finalNight)
      const g: Game = a === HER ? { a, b, sa: sh, sb: so } : { a, b, sa: so, sb: sh }
      if (decided) g.winner = sh >= so ? HER : opp
      return g
    }
    const s1 = play(top[0], top[3])
    const s2 = play(top[1], top[2])
    final = [s1, s2]
    if (top.includes(HER)) reached = 3
    if (decided) {
      const f = play(s1.winner!, s2.winner!)
      final.push(f)
      if (f.a === HER || f.b === HER) reached = 4
      champion = f.winner === HER
    }
  }
  const over = nights.length > 0 && nights.at(-1)! < today
  return { window: w, nights: [...nights], her, table, final, finalNight, next, champion, reached, over }
}

/** A player's name, with her nickname for her (extra entrants of a big field by `creatureName`). */
export const playerName = (p: number, nick: string) => (p === HER ? nick : creatureName(p))

/** What she reached in a window that has ended: "Worlds 2027: quarter-final", "… champion". */
export function resultText(t: Tournament, year: string, r: { champion: boolean; reached: number; ko?: { names: string[] } }): string {
  if (r.champion) return `${t.short} ${year}: champion`
  if (t.format === 'pl') return `${t.short} ${year}: ${r.reached === 4 ? 'final' : r.reached === 3 ? 'semi-final' : 'league'}`
  return `${t.short} ${year}: ${(r.ko?.names ?? ROUNDS)[r.reached].toLowerCase()}`
}

export interface TournamentResult {
  window: Window
  tournament: Tournament
  ko?: Knockout
  pl?: PremierLeague
  champion: boolean
  reached: number
  over: boolean
}

/**
 * Her "How many players?" choices (`entries.ts`, on this device): `code:start` → a field size, or
 * "skip". A skipped window isn't played at all: no points, no penalty.
 */
export type EntryChoices = Readonly<Record<string, number | 'skip'>>

/**
 * Her Order of Merit ranking (best first, her as -1) at the start of a window, from the results
 * before it (`season.ts`): the seeding of the knock-outs from `SEEDING_FROM` on.
 */
export type RankAt = (w: Window, before: readonly TournamentResult[]) => number[]

/**
 * Every window's game, worked out from her pages (darts nights doubled in `byDay`). From
 * `SEEDING_FROM` on, the UK Open is an open draw and the other knock-outs are seeded by `rank`.
 */
export function playTournaments(
  windows: readonly Window[],
  dartsDays: ReadonlySet<string>,
  byDay: DartsPages,
  paceByDay: DartsPages,
  today: string,
  entries: EntryChoices = {},
  rank?: RankAt,
  /** her dog, her partner in the World Cup (`worldCup.ts`); null: the World Cup is a normal knock-out */
  partner: Partner | null = null,
  /** her pace with sleep reads and podcasts: the harder opponents of windows from HARDER_FROM (T-0206) */
  hardPace?: DartsPages,
): TournamentResult[] {
  const out: TournamentResult[] = []
  for (const w of [...windows].sort((a, b) => a.start.localeCompare(b.start))) {
    const t = tournamentOf(w.code)
    if (!t || w.start > today) continue
    const days = windowDays(w, dartsDays)
    if (!days.length) continue
    if (t.format === 'pl') {
      const pl = premierLeague(w, days, byDay, paceByDay, today, hardPace && w.start >= HARDER_FROM ? hardPace : undefined)
      out.push({ window: w, tournament: t, pl, champion: pl.champion, reached: pl.reached, over: pl.over })
    } else {
      const entry = entries[`${w.code}:${w.start}`]
      if (entry === 'skip') continue
      const opts: KnockoutOptions =
        w.start < SEEDING_FROM ? {} : w.code === OPEN_DRAW ? { open: true } : rank ? { ranking: rank(w, out) } : {}
      if (w.code === WORLD_CUP && partner) opts.pair = partner
      if (hardPace && w.start >= HARDER_FROM) opts.hardPace = hardPace
      const ko = knockout(w, days, byDay, paceByDay, today, typeof entry === 'number' ? entry : 32, opts)
      out.push({ window: w, tournament: t, ko, champion: ko.champion, reached: ko.reached, over: days.at(-1)! < today })
    }
  }
  return out
}
