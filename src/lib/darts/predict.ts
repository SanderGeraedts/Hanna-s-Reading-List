import { addDaysIso } from './ical'
import { isCountry } from './countries'
import { TOP32, plainName, top32Country, top32Seed } from './top32'
import type { TopList } from './top32'
import { cleanName } from './store'
import { TOURNAMENTS, tournamentOf } from './tournaments'
import type { Window } from './tournaments'
import type { CabinetTrophy } from './part2'
// a cycle (orderOfPlay imports this file), used only inside functions: the Worlds' sessions (T-0219)
import { matchTime } from './orderOfPlay'
// the European Tour and the Players Championships (T-0218); a cycle too, used only inside functions
import { ET, PC, TOUR_AFTER, cleanTour, eventOf, foldBracket, isByeSlot, isTourCode, tourLabel, tourWindows } from './tour'
import type { Tour, TourWindow } from './tour'
// a bracket of rounds, the UK Open and the Grand Slam (T-0217, D-0142); a cycle too, used only inside functions
import { GROUPS, ROUND_MATCHES, ROUND_NAMES, ROUND_SLOTS, SLAM, STATS_FROM, UK, cleanGt, cleanGw, cleanRd, groupSettled, isRounds, isRoundsCode, pickedGroupWinner, roundPlayers, statsRound } from './rounds'
import type { Shaped } from './rounds'

/**
 * Darts predictions (T-0170, D-0136): a bracket around a big real tournament. Hanna types the real
 * draw, picks winners round by round for herself and up to three other people, and enters the real
 * results. Pure; saved on this device always and under `predict` in the `games` field once the
 * server at Sander's home keeps it (`predictStore.ts`, `src/server/games.ts`). Never in the extras
 * entry.
 *
 * A match is a number: round 1's matches first (slot 1 meets slot 2, 3 meets 4 …), then round 2's,
 * up to the final. A player is a slot of the draw (0 … size-1); results and picks hold the winner's
 * slot, or -1.
 */

export const SIZES = [8, 16, 32, 64, 128] as const
/** the usual full draw per tournament (Hanna, 6 Dec 2026); the UK Open (u) and the Grand Slam (s) are brackets of rounds now (D-0142), their sizes here only for older trees */
export const DEFAULT_SIZE: Readonly<Record<string, number>> = { w: 128, f: 64, u: 128, m: 32, g: 32, e: 32, a: 32, s: 16, c: 32 }
/** the World Cup is played by countries */
export const TEAMS = 'c'
export const MAX_PEOPLE = 3
export const NAME_MAX = 30
export const BEFORE_DAYS = 7
export const AFTER_DAYS = 3
/** a bracket started by hand: its tab shows at most this long after its first day */
export const HAND_MAX_DAYS = 45
/** kept brackets keep their last-16 tree this long (by the tournament's start); after it only the score line */
export const FULL_YEARS = 2
/** 31 kB (D-0139, was 24 kB in D-0137): under the account server's own 32 kB cap for the brackets */
export const PREDICT_BUDGET = 31 * 1024
export const MAX_OPEN = 4
export const MAX_KEPT = 60
export const NONE = -1

export interface Bracket {
  code: string
  /** the tournament's first day, yyyy-mm-dd */
  start: string
  /** the calendar window's last day; left out for a bracket started by hand */
  end?: string
  /** started by hand in Darts settings */
  hand?: 1
  size: number
  /** the draw in draw order, '' while not typed */
  names: string[]
  /** the other people (up to three); she is person 0 and has no name here */
  people: string[]
  /** per match: the real winner's slot, or -1 */
  res: number[]
  /** picks[person][match]: the picked slot, or -1; person 0 is her */
  picks: number[][]
  /** the setup is done: the page shows the bracket */
  go?: 1
  /** the day the final's real result was entered */
  done?: string
  /** match days: 4 digits (mmdd) per match, '0000' for none (Hanna, 6 Dec 2026); see `matchDay` */
  days?: string
  /** seeds she typed in: draw slot → seed number (Hanna, 6 Dec 2026); the Order of Merit isn't fetched */
  seeds?: Record<string, number>
  /** the matches whose results were entered last, newest last, at most 5 (Latest results, Hanna, 6 Dec 2026) */
  last?: number[]
  /**
   * Per match its stats (T-0209, Hanna, 13 Dec 2026), '' for none: per kind of `STAT_KINDS` both
   * players' value, the match's first player first (`playersOf`), in base 36 at a fixed width per kind,
   * `_` for an empty place, empty places at the end left off (D-0140). Averages and checkout % in
   * tenths (1042 = 104.2). See `statsOf`.
   */
  stats?: string[]
  /**
   * The doubles legs were won on (T-0210, Hanna, 13 Dec 2026), per round: 22 numbers each, the legs won
   * on D1 … D20 and on the bull (21 counts), then the round's matches that throw data comes from
   * (trailing zeros left off). The whole tournament is their sum. Only ever goes up.
   */
  dbl?: number[][]
  /**
   * Darts per leg won, per round (T-0211, Hanna, 13 Dec 2026): per round the legs won in 9, 10, 11 …
   * darts (index 0 = 9 darts, the last place `LEG_DARTS_TOP` and over), trailing zeros left off. Only ever goes up.
   */
  legs?: number[][]
  /**
   * The session per match (T-0219, Hanna, 13 Dec 2026): one letter a match, `a` afternoon, `e` evening,
   * `-` not set (then the Worlds' order of play, else afternoon); trailing `-` left off. See `sessionOf`.
   */
  sess?: string
  /**
   * Darts nicknames per draw slot (T-0220, Hanna, 13 Dec 2026), joined by `|`, '' for none, trailing
   * empty ones left off; at most `NICK_LEN` characters each and `NICKS_CHARS` in all. See `nicknameOf`.
   */
  nk?: string
  /** the 9-darters (T-0211): [player's slot, opponent's slot, round] each, in the order they came */
  nine?: number[][]
  /** the big fishes (170 checkouts, T-0214): [player's slot, opponent's slot, round] each, in the order they came, at most `FISH_MAX` */
  fish?: number[][]
  /**
   * A bracket of rounds (T-0217, D-0142: the UK Open and the Grand Slam): per round its draw, two
   * entries a match (a slot, slot count + a match of the round before for its winner, -2 a bye, -1
   * not drawn), [] while none is typed. Without it a bracket is a tree. See `rounds.ts`.
   */
  rd?: number[][]
  /** the Grand Slam's group winners set by her or Claude, per group a slot or -1 (T-0217) */
  gw?: number[]
  /** the Grand Slam: per person per group the group winner chosen when their game picks tie 1-1-1 (T-0217) */
  gt?: number[][]
}

/** A tournament's records in one edition (T-0209): most 180s (`t`) and most big fishes (`f`), each [count, edition like "2024/25"]. */
export interface TourRecords {
  t?: [number, string]
  f?: [number, string]
  /** most 9-darters in one edition (T-0211) */
  n?: [number, string]
}

export const LAST_RESULTS = 5

/** The latest results, newest first: the ones entered last, else (an older bracket) the furthest-on matches played. */
export function latestResults(b: Pick<Bracket, 'res' | 'last'>): number[] {
  const kept = (b.last ?? []).filter((k) => b.res[k] >= 0)
  if (kept.length) return [...kept].reverse()
  const played: number[] = []
  for (let m = b.res.length - 1; m >= 0 && played.length < LAST_RESULTS; m--) if (b.res[m] >= 0) played.push(m)
  return played
}

export interface ScoreLine {
  /** the person's name */
  n: string
  /** points */
  pt: number
  /** right picks */
  ok: number
  /** matches with a real result */
  of: number
}

/** A bracket after its window: the last-16 part (dropped after two years) and the score line. */
export interface KeptBracket {
  code: string
  start: string
  /** 16, or 8 for an 8-player draw */
  size: number
  names?: string[]
  res?: number[]
  picks?: number[][]
  /** [0] is her */
  score: ScoreLine[]
  /** she won or shared the win */
  won?: 1
}

export interface Predict {
  /** when it last changed (ms): the newer of device and server wins */
  at: number
  /** the tournaments she ticked (codes), knock-outs only */
  tick: string[]
  open: Bracket[]
  kept: KeptBracket[]
  /** a player's country per name, picked once and remembered, newest last (Hanna, 6 Dec 2026) */
  flags?: Record<string, string>
  /** a newer PDC top 32 than the built-in one, set through the bracket MCP server (D-0137) */
  top?: TopList
  /** per tournament code its records, most 180s and most big fishes in one edition (T-0209) */
  records?: Record<string, TourRecords>
  /** the European Tour's and the Players Championships' seasons: short lines and the race (T-0218) */
  tour?: Tour
  /**
   * Trading cards banked from brackets that closed (T-0261): per season ("2026/27") one short list
   * `name*count*nickname|…` (nickname optional) of her right picks' winners, so no card goes when a
   * bracket is trimmed to its last 16 or folded into a short line. The two newest seasons only.
   */
  cards?: Record<string, string>
}

export const TOP_SIZE = 32

/** The top 32 in use: the saved one when it is as new as the built-in one or newer, else the built-in one. */
export const activeTop = (p?: Pick<Predict, 'top'> | null): TopList => (p?.top && p.top.updated >= TOP32.updated ? p.top : TOP32)
export const topSource = (p?: Pick<Predict, 'top'> | null): 'saved' | 'built-in' => (activeTop(p) === TOP32 ? 'built-in' : 'saved')

export const MAX_FLAGS = 200

/** "D. Van den Bergh" for "Dimitri Van den Bergh" (Hanna, 6 Dec 2026): on the match cards and in the trees; one word stays as it is. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return name.trim()
  const first = Array.from(parts[0])[0] ?? ''
  return `${first.toUpperCase()}. ${parts.slice(1).join(' ')}`
}

/** A name's remembered country, or null. */
export const flagOf = (p: Pick<Predict, 'flags' | 'top'>, name: string | undefined) =>
  (name && Object.hasOwn(p.flags ?? {}, name.trim()) ? p.flags![name.trim()] : null) || (name ? top32Country(name, activeTop(p)) : null)

/** A player's country set, changed (a player can switch countries) or taken away; the newest go last. */
export function setFlag(p: Predict, name: string, code: string | null): Predict {
  const n = cleanName(name)
  if (!n || (code !== null && !isCountry(code))) return p
  const flags = { ...(p.flags ?? {}) }
  delete flags[n]
  if (code) flags[n] = code
  const keys = Object.keys(flags)
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_FLAGS))) delete flags[k]
  const next: Predict = { ...p, flags }
  if (!Object.keys(flags).length) delete next.flags
  return next
}

export const EMPTY_PREDICT: Predict = { at: 0, tick: [], open: [], kept: [] }

/** The knock-out tournaments a bracket can be for: never the Premier League. */
export const KNOCKOUTS = TOURNAMENTS.filter((t) => t.format === 'ko')
export const isKnockout = (code: unknown): code is string => typeof code === 'string' && tournamentOf(code)?.format === 'ko'
/** a code a bracket can have: a knock-out, or a European Tour event or Players Championship (T-0218) */
export const isBracketCode = (code: unknown): code is string => isKnockout(code) || isTourCode(code)

export const bracketId = (code: string, start: string) => `${code}:${start}`
export const idOf = (b: { code: string; start: string }) => bracketId(b.code, b.start)

// ---------------------------------------------------------------- match and round maths

/**
 * A bracket's shape (D-0142): a tree by its draw size (a number, or a bracket without `rd`), or a
 * bracket of rounds (the UK Open and the Grand Slam, `rounds.ts`) with its own matches per round.
 */
export type Sized = number | Shaped
const treeSize = (x: Sized): number | null => (typeof x === 'number' ? x : isRounds(x) ? null : x.size)
const perRound = (x: Sized) => ROUND_MATCHES[(x as Shaped).code!]

export const roundCount = (x: Sized) => {
  const size = treeSize(x)
  return size !== null ? Math.round(Math.log2(size)) : perRound(x).length
}
/** the first match of round r */
export const roundStart = (x: Sized, r: number) => {
  const size = treeSize(x)
  return size !== null ? size - size / 2 ** r : perRound(x).slice(0, r).reduce((a, n) => a + n, 0)
}
export const matchesIn = (x: Sized, r: number) => {
  const size = treeSize(x)
  return size !== null ? size / 2 ** (r + 1) : (perRound(x)[r] ?? 0)
}
export const matchCount = (x: Sized) => {
  const size = treeSize(x)
  return size !== null ? size - 1 : perRound(x).reduce((a, n) => a + n, 0)
}
export const matchAt = (x: Sized, r: number, i: number) => roundStart(x, r) + i

export function roundOf(x: Sized, m: number): { r: number; i: number } {
  let r = 0
  while (r < roundCount(x) - 1 && m >= roundStart(x, r + 1)) r++
  return { r, i: m - roundStart(x, r) }
}

/** the match its winner plays next, or -1 after the final (or where a new draw decides it: a UK Open round) */
export function nextMatch(x: Sized, m: number): number {
  const { r, i } = roundOf(x, m)
  if (r >= roundCount(x) - 1) return -1
  if (isRounds(x)) return x.code === SLAM && r >= 1 ? matchAt(x, r + 1, i >> 1) : x.code === UK && r === roundCount(x) - 2 ? matchCount(x) - 1 : -1
  return matchAt(x, r + 1, i >> 1)
}

/** points for a right pick in round r: 1, 2, 4, 8 … (the final the most) */
export const pointsFor = (r: number) => 2 ** r

/** The rounds' names: R1, R2 … then Last 16, Quarter-finals, Semi-finals, Final. */
export function roundLabels(x: Sized): string[] {
  if (isRounds(x)) return [...ROUND_NAMES[x.code]]
  const size = treeSize(x)!
  return Array.from({ length: roundCount(size) }, (_, r) => {
    const left = size / 2 ** r
    return left === 2 ? 'Final' : left === 4 ? 'Semi-finals' : left === 8 ? 'Quarter-finals' : left === 16 ? 'Last 16' : left === 32 ? 'Last 32' : left === 64 ? 'Last 64' : `R${r + 1}`
  })
}

/** The match's two players (slots), -1 while one isn't known yet. */
export function playersOf(b: Pick<Bracket, 'size' | 'names' | 'res'> & { code?: string } & Partial<Pick<Bracket, 'rd' | 'gw' | 'go'>>, m: number): [number, number] {
  if (isRounds(b)) return roundPlayers(b, m)
  const { r, i } = roundOf(b.size, m)
  // a European Tour draw (T-0218): round 1's even matches are byes; in the last 32 the seed meets round-1 match i's winner
  if (b.code === ET && r === 0 && i % 2 === 0) return [NONE, NONE]
  if (b.code === ET && r === 1) return [b.names[4 * i] ? 4 * i : NONE, b.res[matchAt(b.size, 0, 2 * i + 1)] ?? NONE]
  if (r === 0) return [b.names[2 * i] ? 2 * i : NONE, b.names[2 * i + 1] ? 2 * i + 1 : NONE]
  return [b.res[matchAt(b.size, r - 1, 2 * i)] ?? NONE, b.res[matchAt(b.size, r - 1, 2 * i + 1)] ?? NONE]
}

/** Both players are known, so the match can be picked. */
export const known = (b: Pick<Bracket, 'size' | 'names' | 'res'> & { code?: string } & Partial<Pick<Bracket, 'rd' | 'gw' | 'go'>>, m: number) => playersOf(b, m).every((p) => p >= 0)

// ---------------------------------------------------------------- making and changing

export function newBracket(code: string, start: string, opts: { end?: string; hand?: boolean; size?: number } = {}): Bracket {
  // the UK Open and the Grand Slam: a bracket of rounds (T-0217, D-0142)
  if (isRoundsCode(code)) {
    const size = ROUND_SLOTS[code]
    const shape = { code, size, rd: ROUND_MATCHES[code].map((): number[] => []) }
    const b: Bracket = { ...shape, start, names: Array(size).fill(''), people: [], res: Array(matchCount(shape)).fill(NONE), picks: [Array(matchCount(shape)).fill(NONE)] }
    if (opts.end) b.end = opts.end
    if (opts.hand) b.hand = 1
    return b
  }
  const size = isTourCode(code) ? (code === ET ? 64 : 128) : (SIZES as readonly number[]).includes(opts.size ?? 0) ? opts.size! : (DEFAULT_SIZE[code] ?? 32)
  const b: Bracket = { code, start, size, names: Array(size).fill(''), people: [], res: Array(size - 1).fill(NONE), picks: [Array(size - 1).fill(NONE)] }
  if (opts.end) b.end = opts.end
  if (opts.hand) b.hand = 1
  return b
}

/** Another draw size: the names kept as far as they fit; results and picks start again. */
export function resize(b: Bracket, size: number): Bracket {
  if (!(SIZES as readonly number[]).includes(size) || size === b.size || isRounds(b)) return b
  const names = Array.from({ length: size }, (_, i) => b.names[i] ?? '')
  const next: Bracket = { ...b, size, names, res: Array(size - 1).fill(NONE), picks: b.picks.map(() => Array(size - 1).fill(NONE)) }
  delete next.done
  delete next.last
  delete next.days
  delete next.sess
  delete next.nk
  delete next.stats
  delete next.dbl
  delete next.legs
  delete next.nine
  delete next.fish
  return next
}

/** A slot's seed, or null. */
/**
 * A slot's seed (Hanna, 6 Dec 2026): the one she typed, or 0 when she cleared it; otherwise a
 * top-32 player's place in the Order of Merit by itself (`top32.ts`), unless she typed that number
 * for someone else or the draw is smaller.
 */
export function seedOf(b: Pick<Bracket, 'seeds' | 'names' | 'size'>, slot: number, top: TopList = TOP32): number | null {
  if (slot < 0) return null
  const typed = b.seeds?.[String(slot)]
  if (typed !== undefined) return typed || null
  // a European Tour draw (T-0218): the seed's slot says its number
  if ((b as { code?: string }).code === ET) return slot % 4 === 0 && b.names?.[slot] ? slot / 4 + 1 : null
  const auto = top32Seed(b.names?.[slot] ?? '', top)
  if (!auto || auto > b.size || Object.values(b.seeds ?? {}).includes(auto)) return null
  return auto
}

/** A seed set or taken away (empty or 0); a seed number is used once, so it moves from any other slot. */
export function setSeed(b: Bracket, slot: number, seed: number | null, top: TopList = TOP32): Bracket {
  if (slot < 0 || slot >= b.size) return b
  if (seed !== null && !(Number.isInteger(seed) && seed >= 1 && seed <= b.size)) return b
  const seeds: Record<string, number> = {}
  for (const [k, v] of Object.entries(b.seeds ?? {})) if (k !== String(slot) && (v !== seed || v === 0)) seeds[k] = v
  if (seed) seeds[String(slot)] = seed
  // clearing a top-32 player's seed is kept as 0, so the automatic seed doesn't come back
  else if (top32Seed(b.names[slot] ?? '', top)) seeds[String(slot)] = 0
  const next: Bracket = { ...b, seeds }
  if (!Object.keys(seeds).length) delete next.seeds
  return next
}

/**
 * A match's day (Hanna, 6 Dec 2026): set on 🏁 Results; picks for it can change until midnight
 * before it. Kept as 4 digits (mmdd) per match, '0000' for none; the year from the bracket's start
 * (a month well before the start's is the next year: the Worlds cross New Year).
 */
export function matchDay(b: Pick<Bracket, 'start' | 'days'>, m: number): string | null {
  const s = b.days?.slice(4 * m, 4 * m + 4)
  if (!s || s.length < 4 || s === '0000') return null
  const mm = Number(s.slice(0, 2))
  const y = Number(b.start.slice(0, 4)) + (mm < Number(b.start.slice(5, 7)) - 1 ? 1 : 0)
  const day = `${y}-${s.slice(0, 2)}-${s.slice(2)}`
  return isDay(day) ? day : null
}

export function setMatchDay(b: Bracket, m: number, day: string | null): Bracket {
  if (m < 0 || m >= matchCount(b)) return b
  if (day !== null && !isDay(day)) return b
  const all = (b.days && b.days.length === 4 * matchCount(b) ? b.days : '0000'.repeat(matchCount(b))).split('')
  const code = day ? day.slice(5, 7) + day.slice(8, 10) : '0000'
  all.splice(4 * m, 4, ...code.split(''))
  const days = all.join('')
  const next: Bracket = { ...b, days }
  if (/^0+$/.test(days)) delete next.days
  return next
}

/**
 * Winners to fill in (Hanna, 6 Dec 2026): matches whose day has passed, both players known, no result
 * yet. `yesterday` tells whether they were all played yesterday (the morning-after reminder).
 */
export function winnersToEnter(b: Bracket, today: string): { n: number; yesterday: boolean } {
  let n = 0
  let older = false
  for (let m = 0; m < matchCount(b); m++) {
    const d = matchDay(b, m)
    if (!d || d >= today || b.res[m] >= 0 || !known(b, m)) continue
    n++
    if (dayGap(d, today) > 1) older = true
  }
  return { n, yesterday: n > 0 && !older }
}
const dayGap = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

/**
 * Tomorrow's games still to pick (Hanna, 6 Dec 2026): matches on tomorrow's day, both players known,
 * where she or one of the others has no pick yet; picks close at midnight.
 */
export function picksForTomorrow(b: Bracket, today: string): number {
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  let n = 0
  for (let m = 0; m < matchCount(b); m++) {
    if (matchDay(b, m) !== tomorrow || b.res[m] >= 0 || !known(b, m)) continue
    const players = playersOf(b, m)
    if (Array.from({ length: b.people.length + 1 }, (_, p) => b.picks[p]?.[m] ?? NONE).some((x) => !players.includes(x))) n++
  }
  return n
}

/** Today's games (Hanna, 6 Dec 2026): the matches whose day is today, in match order. */
export function todaysGames(b: Pick<Bracket, 'size' | 'start' | 'days'> & { code?: string; rd?: number[][] }, today: string): number[] {
  const out: number[] = []
  for (let m = 0; m < matchCount(b); m++) if (matchDay(b, m) === today) out.push(m)
  return out
}

// ---------------------------------------------------------------- when picks close (T-0219)

export type Session = 'a' | 'e'
/** picks close on the match's day at this Dutch time: 11:59 for an afternoon session, 17:59 for an evening one (Hanna, 13 Dec 2026) */
export const CLOSES: Record<Session, string> = { a: '11:59', e: '17:59' }

/** The match's session: the one set (by her or Claude), else the Worlds' order of play, else afternoon. */
export function sessionOf(b: Pick<Bracket, 'sess' | 'code' | 'start' | 'size' | 'names' | 'res'>, m: number): Session {
  const c = b.sess?.[m]
  if (c === 'a' || c === 'e') return c
  return matchTime(b, m)?.session === 'Evening' ? 'e' : 'a'
}

/** The session set for a match, or null (not set). */
export const sessionSet = (b: Pick<Bracket, 'sess'>, m: number): Session | null => {
  const c = b.sess?.[m]
  return c === 'a' || c === 'e' ? c : null
}

export function setMatchSession(b: Bracket, m: number, s: Session | null): Bracket {
  if (m < 0 || m >= matchCount(b) || (s !== null && s !== 'a' && s !== 'e')) return b
  const all = (b.sess ?? '').padEnd(matchCount(b), '-').split('')
  all[m] = s ?? '-'
  const sess = all.join('').replace(/-+$/, '')
  const next: Bracket = { ...b, sess }
  if (!sess) delete next.sess
  return next
}

/** When picks for a match close, `yyyy-mm-ddThh:mm` Dutch time, or null without a day. */
export function closesAt(b: Pick<Bracket, 'sess' | 'code' | 'start' | 'size' | 'names' | 'res' | 'days'>, m: number): string | null {
  const d = matchDay(b, m)
  return d ? `${d}T${CLOSES[sessionOf(b, m)]}` : null
}

/** The day and time in the Netherlands now (or at `at`): picks close by Dutch time wherever she is. */
export function dutchClock(at: Date = new Date()): { day: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  )
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

/**
 * Picks for a match are closed once its result is in, and from its session's closing time on its day
 * (T-0219: 11:59 afternoon, 17:59 evening, Dutch time). Without `clock` (the time of `today`), from the
 * start of its day, as before.
 */
export function pickClosed(b: Pick<Bracket, 'start' | 'days' | 'res'> & Partial<Pick<Bracket, 'sess' | 'code' | 'size' | 'names'>>, m: number, today: string, clock?: string): boolean {
  if (b.res[m] >= 0) return true
  const d = matchDay(b, m)
  if (!d) return false
  if (!clock || b.size === undefined || !b.names) return today >= d
  return `${today}T${clock}` >= closesAt(b as Bracket, m)!
}

/** the two matches whose winners meet in match m (none in the first round) */
export function feeders(x: Sized, m: number): [number, number] | null {
  const { r, i } = roundOf(x, m)
  // a bracket of rounds (D-0142): only where the round before decides the players, the Grand Slam's tree after the last 16 and the UK Open's final
  if (isRounds(x)) {
    const drawn = (x.rd[r] ?? []).some((e) => e !== NONE)
    if (drawn || (x.code === SLAM ? r < 2 : r !== roundCount(x) - 1)) return null
    return x.code === UK ? [matchAt(x, r - 1, 0), matchAt(x, r - 1, 1)] : [matchAt(x, r - 1, 2 * i), matchAt(x, r - 1, 2 * i + 1)]
  }
  return r === 0 ? null : [matchAt(x, r - 1, 2 * i), matchAt(x, r - 1, 2 * i + 1)]
}

/**
 * A path pick (T-0219, Hanna, 13 Dec 2026): a match whose picks close before its players are known
 * (a feeder still to be played closes at the same moment, like a later round in the same evening).
 */
export function pathMatch(b: Bracket, m: number): boolean {
  if (known(b, m) || b.res[m] >= 0) return false
  const f = feeders(b, m)
  const at = closesAt(b, m)
  return !!f && !!at && f.some((k) => b.res[k] < 0 && (closesAt(b, k) === at || pathMatch(b, k)))
}

/** Who a person can pick in a path match: per side the known player, else their own pick there. */
export function pathOptions(b: Bracket, person: number, m: number): number[] {
  const f = feeders(b, m)
  if (!f) return playersOf(b, m).filter((x) => x >= 0)
  return f.map((k) => (b.res[k] >= 0 ? b.res[k] : (b.picks[person]?.[k] ?? NONE))).filter((x) => x >= 0)
}

/** A path pick whose player is already out (lost a match with a result): it can't score. */
export function deadPick(b: Pick<Bracket, 'size' | 'names' | 'res'>, slot: number, m: number): boolean {
  if (slot < 0 || b.res[m] >= 0) return false
  for (let k = 0; k < matchCount(b); k++) if (b.res[k] >= 0 && b.res[k] !== slot && playersOf(b, k).includes(slot)) return true
  return false
}

export function setName(b: Bracket, slot: number, name: string): Bracket {
  if (slot < 0 || slot >= b.size || isByeSlot(b, slot)) return b
  const names = [...b.names]
  names[slot] = cleanName(name) ?? ''
  const next = { ...b, names }
  // another player in the slot: the nickname was the old one's
  return names[slot] !== b.names[slot] && nicknameOf(b, slot) ? setNickname(next, slot, null) : next
}

// ---------------------------------------------------------------- nicknames (T-0220)

/** a nickname's length: "The Flying Scotsman" is 19 */
export const NICK_LEN = 24
/** all of a bracket's nicknames together (a Worlds' 128 average about 10 characters): keeps the worst case in the budget (D-0139) */
export const NICKS_CHARS = 2000

const nickList = (b: Pick<Bracket, 'nk' | 'size'>) => (b.nk ?? '').split('|').slice(0, b.size)

/** A player's nickname in this bracket, or null. */
export function nicknameOf(b: Pick<Bracket, 'nk' | 'size'>, slot: number): string | null {
  return nickList(b)[slot] || null
}

/** A nickname cleaned: trimmed, no `|`, at most NICK_LEN characters; null when empty. */
export function cleanNick(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const t = raw.replace(/[|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NICK_LEN).trim()
  return t || null
}

/** A nickname set (or cleared) for a named slot; refused (same bracket back) when all of them would pass NICKS_CHARS. */
export function setNickname(b: Bracket, slot: number, raw: string | null): Bracket {
  if (slot < 0 || slot >= b.size || (raw !== null && !b.names[slot])) return b
  const nick = raw === null ? null : cleanNick(raw)
  if (raw !== null && !nick) return b
  const list = nickList(b)
  while (list.length < b.size) list.push('')
  list[slot] = nick ?? ''
  const nk = list.join('|').replace(/\|+$/, '')
  if (nk.length > NICKS_CHARS) return b
  const next: Bracket = { ...b, nk }
  if (!nk) delete next.nk
  return next
}

function cleanNicks(raw: unknown, b: Pick<Bracket, 'size' | 'names'>): string | undefined {
  if (typeof raw !== 'string') return undefined
  const list = raw.split('|').slice(0, b.size).map((x, slot) => (b.names[slot] ? (cleanNick(x) ?? '') : ''))
  let nk = list.join('|').replace(/\|+$/, '')
  while (nk.length > NICKS_CHARS) nk = nk.slice(0, nk.lastIndexOf('|')).replace(/\|+$/, '')
  return nk || undefined
}

/** The other people: up to three names; their picks follow them by place. */
export function setPeople(b: Bracket, people: readonly string[]): Bracket {
  const list = people.map((p) => cleanName(p) ?? '').filter(Boolean).slice(0, MAX_PEOPLE)
  const blank = () => Array(matchCount(b)).fill(NONE)
  const next: Bracket = { ...b, people: list, picks: [b.picks[0] ?? blank(), ...list.map((_, i) => b.picks[i + 1] ?? blank())] }
  // the Grand Slam's choices on tied groups follow their person
  if (b.gt) next.gt = next.picks.map((_, p) => b.gt?.[p] ?? Array(GROUPS).fill(NONE))
  return next
}

/**
 * A pick: between the match's two known players, or (a path match, T-0219) between the players the
 * person has coming through; never once its real result is in or its picks have closed.
 */
export function setPick(b: Bracket, person: number, m: number, slot: number, today?: string, clock?: string): Bracket {
  if (person < 0 || person > b.people.length || m < 0 || m >= matchCount(b)) return b
  if (b.res[m] >= 0) return b
  if (known(b, m) ? !playersOf(b, m).includes(slot) : !(pathMatch(b, m) && pathOptions(b, person, m).includes(slot))) return b
  // closed from the session's closing time on the match's day (T-0219; before it from midnight, Hanna, 6 Dec 2026)
  if (today && pickClosed(b, m, today, clock)) return b
  const picks = b.picks.map((p) => [...p])
  while (picks.length <= person) picks.push(Array(matchCount(b)).fill(NONE))
  picks[person][m] = slot
  return { ...b, picks }
}

/** The real winner of a match: locks its picks. The final's result ends a bracket started by hand 3 days later. */
export function setResult(b: Bracket, m: number, slot: number, today: string): Bracket {
  if (m < 0 || m >= matchCount(b) || b.res[m] >= 0 || !known(b, m) || !playersOf(b, m).includes(slot)) return b
  const res = [...b.res]
  res[m] = slot
  const next: Bracket = { ...b, res, last: [...(b.last ?? []).filter((k) => k !== m), m].slice(-LAST_RESULTS) }
  if (m === matchCount(b) - 1) next.done = today
  return next
}

/** A wrong tap undone: the result goes, its picks unlock, and later results that depended on it go too. */
export function undoResult(b: Bracket, m: number): Bracket {
  if (m < 0 || m >= matchCount(b) || b.res[m] < 0) return b
  const res = [...b.res]
  const gone: number[] = []
  let rd = b.rd
  if (isRounds(b)) {
    // a bracket of rounds (D-0142): every later result whose winner no longer plays its match goes too;
    // where the next round's draw names the old winner of a match whose result goes, it becomes "the
    // winner of that match" again, so the loser doesn't stay drawn (T-0217, the tester)
    const clear = (k: number) => {
      const w = res[k]
      res[k] = NONE
      gone.push(k)
      const r = roundOf(b, k).r + 1
      if (b.code === UK && rd?.[r]?.includes(w) && r < roundCount(b) - 1) rd = rd.map((row, x) => (x === r ? row.map((e) => (e === w ? b.size + k : e)) : row))
    }
    clear(m)
    for (let k = m + 1; k < res.length; k++) if (res[k] >= 0 && !playersOf({ ...b, rd, res }, k).includes(res[k])) clear(k)
  } else
    for (let k = m; k >= 0 && res[k] >= 0; k = nextMatch(b.size, k)) {
      res[k] = NONE
      gone.push(k)
    }
  const next: Bracket = { ...b, res }
  if (rd !== b.rd) next.rd = rd
  // the later matches' stats go with their results (their players can change); this match's stay (a wrong tap)
  if (b.stats && gone.length > 1) {
    const stats = b.stats.map((x, k) => (k !== m && gone.includes(k) ? '' : x))
    if (stats.some(Boolean)) next.stats = stats
    else delete next.stats
  }
  const last = (b.last ?? []).filter((k) => res[k] >= 0)
  if (last.length) next.last = last
  else delete next.last
  if (res[matchCount(b) - 1] < 0) delete next.done
  return next
}

// ---------------------------------------------------------------- scores

/** Everyone's points and right picks, her first. */
export function scores(b: Pick<Bracket, 'size' | 'res' | 'picks' | 'people'> & Partial<Pick<Bracket, 'code' | 'rd' | 'gw' | 'gt' | 'names'>>, nick: string): ScoreLine[] {
  return [nick, ...b.people].map((n, p) => {
    let pt = 0
    let ok = 0
    let of = 0
    for (let m = 0; m < matchCount(b); m++) {
      if (b.res[m] < 0) continue
      of++
      if (b.picks[p]?.[m] === b.res[m]) {
        ok++
        pt += pointsFor(roundOf(b, m).r)
      }
    }
    // the Grand Slam (T-0217): a right group winner is one more right pick
    if (isRounds(b) && b.code === SLAM && b.names)
      for (let g = 0; g < GROUPS; g++) {
        const real = groupSettled(b as Bracket, g)
        if (real < 0) continue
        of++
        if (pickedGroupWinner(b as Bracket, p, g) === real) {
          ok++
          pt += 1
        }
      }
    return { n, pt, ok, of }
  })
}

/** Who leads (or won): the most points; equal points, the most right picks; still equal, a shared lead. */
export function leaders(lines: readonly ScoreLine[]): number[] {
  let best: ScoreLine | null = null
  // right picks only (Hanna, 6 Dec 2026): the most right picks wins; equal, a shared lead
  for (const l of lines) if (!best || l.ok > best.ok) best = l
  return best ? lines.flatMap((l, i) => (l.ok === best!.ok ? [i] : [])) : []
}

/** Matches she (or `person`) can still pick: both players known, no result yet, no pick between them. */
export function toFill(b: Bracket, person = 0, today?: string): number {
  let n = 0
  for (let m = 0; m < matchCount(b); m++) {
    if (b.res[m] >= 0 || !known(b, m) || (today && pickClosed(b, m, today))) continue
    if (!playersOf(b, m).includes(b.picks[person]?.[m] ?? NONE)) n++
  }
  return n
}

/** The final has a real result. */
export const finished = (b: Pick<Bracket, 'size' | 'res'> & { code?: string; rd?: number[][] }) => b.res[matchCount(b) - 1] >= 0

// ---------------------------------------------------------------- when the tab shows

export interface BracketWindow {
  id: string
  code: string
  start: string
  /** the calendar window's last day (calendar windows only) */
  end?: string
  /** the first and last day the tab shows */
  from: string
  until: string
  hand: boolean
  /** a European Tour event or a Players Championship pair (T-0218) */
  tour?: TourWindow
}

const minDay = (a: string, b: string) => (a < b ? a : b)

/** A bracket started by hand: until 3 days after the final's result, at most 45 days after its first day. */
const handUntil = (b: Bracket) => {
  const most = addDaysIso(b.start, HAND_MAX_DAYS)
  return b.done ? minDay(most, addDaysIso(b.done, AFTER_DAYS)) : most
}

/**
 * Every bracket window: a ticked knock-out's calendar window from 7 days before its start to 3
 * days after its end, and every bracket started by hand. Never the Premier League.
 */
export function bracketWindows(p: Predict, windows: readonly Window[]): BracketWindow[] {
  const out: BracketWindow[] = []
  const seen = new Set<string>()
  for (const w of windows) {
    if (!isKnockout(w.code) || !p.tick.includes(w.code)) continue
    const id = bracketId(w.code, w.start)
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ id, code: w.code, start: w.start, end: w.end, from: addDaysIso(w.start, -BEFORE_DAYS), until: addDaysIso(w.end, AFTER_DAYS), hand: false })
  }
  for (const b of p.open) {
    const id = idOf(b)
    if (seen.has(id)) continue
    if (b.hand) out.push({ id, code: b.code, start: b.start, from: addDaysIso(b.start, -BEFORE_DAYS), until: handUntil(b), hand: true })
    // a calendar bracket whose window left the calendar: by the window it was made for
    else if (p.tick.includes(b.code) && b.end) out.push({ id, code: b.code, start: b.start, end: b.end, from: addDaysIso(b.start, -BEFORE_DAYS), until: addDaysIso(b.end, AFTER_DAYS), hand: false })
    seen.add(id)
  }
  // the European Tour's events and the Players Championships' pairs, from their seasons (T-0218)
  for (const t of tourWindows(p.tour)) out.push({ id: bracketId(t.code, t.start), code: t.code, start: t.start, end: t.end, from: t.from, until: t.until, hand: false, tour: t })
  return out
}

/** the order when windows overlap (T-0218): by hand, the Worlds or another major, a European Tour event, a PC */
const rank = (w: BracketWindow) => (w.hand ? 0 : w.code === ET ? 2 : w.code === PC ? 3 : 1)

/** Every bracket window on today, the one shown first. */
export function bracketsOn(p: Predict, windows: readonly Window[], today: string): BracketWindow[] {
  return bracketWindows(p, windows)
    .filter((w) => w.from <= today && today <= w.until)
    .sort((a, b) => rank(a) - rank(b) || a.start.localeCompare(b.start))
}

/** The bracket window on today (one tab at most): one started by hand, a major, a European Tour event, a PC; else the earliest. */
export function bracketOn(p: Predict, windows: readonly Window[], today: string): BracketWindow | null {
  return bracketsOn(p, windows, today)[0] ?? null
}

export const bracketOf = (p: Predict, w: Pick<BracketWindow, 'id'>) => p.open.find((b) => idOf(b) === w.id)

/** The tab's name: "Worlds bracket". */
export const bracketLabel = (code: string) => `${tournamentOf(code)?.short ?? 'Darts'} bracket`
/** The tab's name for a window: "Worlds bracket", "Baltic Sea Open bracket", "📊 PC 17" (T-0218). */
export const windowLabel = (w: Pick<BracketWindow, 'code' | 'tour'>) => (w.tour ? tourLabel(w.tour) : bracketLabel(w.code))

/** A bracket put in (or replaced in) the open list; one pushed out of it banks its cards first (T-0261). */
export function withBracket(p: Predict, b: Bracket): Predict {
  const all = [...p.open.filter((x) => idOf(x) !== idOf(b)), b]
  const open = all.slice(-MAX_OPEN)
  let cards = p.cards
  for (const x of all.slice(0, all.length - open.length)) cards = bankCards(cards, x)
  const out: Predict = { ...p, open }
  if (cards) out.cards = cards
  return out
}

// ---------------------------------------------------------------- afterwards

/** The last-16 part (the whole draw when it is smaller) and the score line; the rest is cleared. */
export function archive(b: Bracket, nick: string): KeptBracket {
  // a bracket of rounds (D-0142) has no last-16 tree to keep: only the score line
  if (isRounds(b)) {
    const score = scores(b, nick)
    const k: KeptBracket = { code: b.code, start: b.start, size: 16, score }
    if (wins(b, score)) k.won = 1
    return k
  }
  const size = Math.min(16, b.size)
  const r0 = roundCount(b.size) - roundCount(size)
  // the slots that reached the kept part, in bracket order
  const slots = Array.from({ length: size }, (_, i) => (r0 === 0 ? (b.names[i] ? i : NONE) : (b.res[matchAt(b.size, r0 - 1, i)] ?? NONE)))
  const place = new Map(slots.flatMap((s, i) => (s >= 0 ? [[s, i] as const] : [])))
  const map = (s: number | undefined) => (s !== undefined && s >= 0 ? (place.get(s) ?? NONE) : NONE)
  const original = (m: number) => {
    const { r, i } = roundOf(size, m)
    return matchAt(b.size, r0 + r, i)
  }
  const res = Array.from({ length: size - 1 }, (_, m) => map(b.res[original(m)]))
  const picks = [0, ...b.people.map((_, i) => i + 1)].map((p) => Array.from({ length: size - 1 }, (_, m) => map(b.picks[p]?.[original(m)])))
  const score = scores(b, nick)
  const kept: KeptBracket = { code: b.code, start: b.start, size, names: slots.map((s) => (s >= 0 ? b.names[s] : '')), res, picks, score }
  if (wins(b, score)) kept.won = 1
  return kept
}

/** She won or shared the win: the final is in, someone else played, and she leads. */
const wins = (b: Pick<Bracket, 'size' | 'res' | 'people'> & { code?: string; rd?: number[][] }, score: readonly ScoreLine[]) => b.people.length > 0 && finished(b) && leaders(score).includes(0)

/** Two years after its start a kept bracket keeps only its score line. */
export function trimKept(k: KeptBracket, today: string): KeptBracket {
  if (!k.names || k.start >= `${Number(today.slice(0, 4)) - FULL_YEARS}${today.slice(4)}`) return k
  const { names: _n, res: _r, picks: _p, ...rest } = k
  return rest
}

// ---------------------------------------------------------------- trading cards (T-0261)

/** the trading cards count from the 2026/27 season */
export const CARDS_FROM = '2026-12-01'
/** a season's banked list at most this long (about 3 kB, the architect, 24 Dec 2026) */
export const CARDS_SEASON_CHARS = 3000
/** banked seasons kept: the current and the one before */
export const CARDS_SEASONS = 2
export const CARD_COUNT_MAX = 999
const SEASON = /^\d{4}\/\d{2}$/
export const isSeason = (x: unknown): x is string => typeof x === 'string' && SEASON.test(x)

/** The darts season of a day: 1 Dec to 30 Nov, named by its two years ("2026/27" from 1 Dec 2026). */
export function seasonOf(day: string): string {
  const y = Number(day.slice(0, 4))
  const s = day.slice(5, 7) === '12' ? y : y - 1
  return `${s}/${String((s + 1) % 100).padStart(2, '0')}`
}

/** The matches, in playing order, where her pick (person 0) is the real winner; none before CARDS_FROM. */
export function herRightPicks(b: Pick<Bracket, 'start' | 'size' | 'names' | 'res' | 'picks'> & { code?: string; rd?: number[][] }): number[] {
  if (b.start < CARDS_FROM) return []
  const out: number[] = []
  for (let m = 0; m < matchCount(b as Sized); m++) {
    const w = b.res[m]
    if (w >= 0 && b.picks[0]?.[m] === w && b.names[w]) out.push(m)
  }
  return out
}

export interface BankedCard {
  name: string
  count: number
  nick: string | null
}

const bankText = (s: string) => s.replace(/[*|\u0000-\u001f]/g, '').trim()

/** A season's banked list read: names, counts and nicknames, in their order. */
export function parseBank(text: string | undefined): BankedCard[] {
  const out: BankedCard[] = []
  for (const part of (text ?? '').split('|')) {
    const [rawName, rawCount, rawNick] = part.split('*')
    const name = cleanName(bankText(rawName ?? ''))
    const count = Number(rawCount)
    if (!name || !Number.isInteger(count) || count < 1) continue
    const nick = cleanNick(bankText(rawNick ?? ''))
    const known = out.find((x) => plainName(x.name) === plainName(name))
    if (known) {
      known.count = Math.min(CARD_COUNT_MAX, known.count + count)
      known.nick ??= nick
    } else out.push({ name, count: Math.min(CARD_COUNT_MAX, count), nick })
  }
  return out
}

/** A banked list written, under CARDS_SEASON_CHARS: nicknames go first (from the end), then the last entries. */
export function writeBank(list: readonly BankedCard[]): string {
  const items = list.map((c) => ({ ...c }))
  const text = () => items.map((c) => `${c.name}*${c.count}${c.nick ? `*${c.nick}` : ''}`).join('|')
  for (let i = items.length - 1; i >= 0 && text().length > CARDS_SEASON_CHARS; i--) items[i].nick = null
  while (items.length && text().length > CARDS_SEASON_CHARS) items.pop()
  return text()
}

/** A closing bracket's cards added to the bank of its season (the same object back when it gives none). */
export function bankCards(cards: Record<string, string> | undefined, b: Bracket): Record<string, string> | undefined {
  const wins = herRightPicks(b)
  if (!wins.length) return cards
  const season = seasonOf(b.start)
  const list = parseBank(cards?.[season])
  for (const m of wins) {
    const slot = b.res[m]
    const name = cleanName(bankText(b.names[slot]))
    if (!name) continue
    const nick = cleanNick(bankText(nicknameOf(b, slot) ?? ''))
    const known = list.find((x) => plainName(x.name) === plainName(name))
    if (known) {
      known.count = Math.min(CARD_COUNT_MAX, known.count + 1)
      if (nick) known.nick = nick
    } else list.push({ name, count: 1, nick })
  }
  return cleanCards({ ...(cards ?? {}), [season]: writeBank(list) })
}

/** The banked cards made safe: season keys, readable lists, the two newest seasons. */
export function cleanCards(raw: unknown): Record<string, string> | undefined {
  if (!isObj(raw)) return undefined
  const keys = Object.keys(raw)
    .filter((k) => isSeason(k) && typeof raw[k] === 'string')
    .sort()
    .slice(-CARDS_SEASONS)
  const out: Record<string, string> = {}
  for (const k of keys) {
    const text = writeBank(parseBank(raw[k] as string))
    if (text) out[k] = text
  }
  return Object.keys(out).length ? out : undefined
}

/** Every banked card of `before` is still there in `after` (the bracket MCP server's check). */
export function cardsKept(before: Pick<Predict, 'cards'>, after: Pick<Predict, 'cards'>): boolean {
  for (const [season, text] of Object.entries(before.cards ?? {})) {
    const now = parseBank(after.cards?.[season])
    for (const c of parseBank(text)) if ((now.find((x) => plainName(x.name) === plainName(c.name))?.count ?? 0) < c.count) return false
  }
  return true
}

/**
 * Brackets whose window has passed (the tab gone) are archived; one where nothing was typed is
 * dropped. Kept brackets older than two years keep only their score line. The same object back
 * when nothing changed.
 */
export function tidyPredict(p: Predict, windows: readonly Window[], today: string, nick: string): Predict {
  const all = bracketWindows(p, windows)
  const open: Bracket[] = []
  const kept = [...p.kept]
  let tour = p.tour
  let cards = p.cards
  let changed = false
  for (const b of p.open) {
    // a European Tour event or a PC (T-0218): after its window only its short line stays, in the year view
    if (isTourCode(b.code)) {
      const e = eventOf(p.tour, b)
      if (today <= addDaysIso(e?.end ?? b.end ?? b.start, TOUR_AFTER)) open.push(b)
      else {
        tour = foldBracket(tour, b)
        cards = bankCards(cards, b)
        changed = true
      }
      continue
    }
    const w = all.find((x) => x.id === idOf(b))
    const until = w ? w.until : b.hand ? handUntil(b) : addDaysIso(b.end ?? b.start, AFTER_DAYS)
    if (today <= until) {
      // a calendar window that grew: the bracket remembers its new end
      if (w?.end && !b.hand && w.end !== b.end) {
        open.push({ ...b, end: w.end })
        changed = true
      } else open.push(b)
      continue
    }
    changed = true
    // its cards are banked first, so none goes with the rounds the archive drops (T-0261)
    cards = bankCards(cards, b)
    if (b.names.some(Boolean)) kept.push(archive(b, nick))
  }
  const trimmed = kept.map((k) => trimKept(k, today))
  if (trimmed.some((k, i) => k !== kept[i])) changed = true
  if (!changed) return p
  trimmed.sort((a, b) => a.start.localeCompare(b.start))
  const out: Predict = { ...p, open, kept: trimmed.slice(-MAX_KEPT) }
  if (tour) out.tour = tour
  if (cards) out.cards = cards
  return out
}

/** A cabinet cup for every bracket she won or shared, newest first: `bk-<code>-<start>`. */
export function bracketTrophies(p: Predict, nick: string): CabinetTrophy[] {
  const won = [
    ...p.kept.filter((k) => k.won).map((k) => ({ code: k.code, start: k.start, end: k.start })),
    ...p.open.filter((b) => wins(b, scores(b, nick))).map((b) => ({ code: b.code, start: b.start, end: b.done ?? b.start })),
  ]
  return won
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((w) => ({ shelf: 'tournament' as const, id: `bk-${w.code}-${w.start}`, match: 0, her: 1, worm: 0, start: w.start, end: w.end }))
}

/** Names typed before, for suggestions while typing: this draw and every kept bracket. */
export function knownNames(p: Predict): string[] {
  const all = [...p.open.flatMap((b) => b.names), ...p.kept.flatMap((k) => k.names ?? [])].filter(Boolean)
  return [...new Set(all)].sort((a, b) => a.localeCompare(b))
}

// ---------------------------------------------------------------- match stats and records (T-0209)

/** a 3-dart average in tenths, up to 180.0 */
export const AVG_MAX = 1800
/** a checkout percentage in tenths, up to 100.0 */
export const PCT_MAX = 1000
/** 180s, big fishes or checkouts hit of one player in one match */
export const COUNT_MAX = 99
/** a tournament record (180s or big fishes in one edition) */
export const RECORD_MAX = 9999
/** average, 180s, big fishes, checkout % and checkouts hit (T-0209) */
/** points scored in one match by one player (T-0212); 36³ - 1, three base-36 places (a 13-set final is at most 65 legs × 501) */
export const POINTS_MAX = 46_655
/** darts thrown in one match by one player */
export const DARTS_MAX = 9_999
/** checkout tries (darts at a double) in one match by one player */
export const TRIES_MAX = 999
/** a leg's darts */
export const LEG_MAX = 99
/** the highest checkout (T-0216) */
export const CHECKOUT_MAX = 170
/** darts thrown in the first 9 of every leg of one match by one player (T-0216) */
export const FIRST9_DARTS_MAX = 999
/** sets (or legs, in a match without sets) in one match: one base-36 place */
export const SETS_MAX = 35
/**
 * average, 180s, big fishes, checkout % and checkouts hit (T-0209); points, darts thrown, checkout
 * tries, the quickest leg won (darts) and the legs won in 12 darts or fewer (T-0212)
 */
export type StatKind = 'avg' | 't' | 'f' | 'co' | 'ch' | 'pt' | 'd' | 'tr' | 'q' | 'q12' | 'hc' | 'f9' | 'f9d' | 'ss' | 'cbs' | 'cbl'
/**
 * in the order they are saved; T-0216 added the highest checkout (`hc`), the first-9 points and
 * darts (`f9`, `f9d`), the sets won (`ss`, legs in a match without sets), and the comeback: both
 * players' sets when the winner was furthest behind (`cbs`) and their legs in the deciding set
 * when the winner was furthest behind in it (`cbl`)
 */
export const STAT_KINDS: readonly StatKind[] = ['avg', 't', 'f', 'co', 'ch', 'pt', 'd', 'tr', 'q', 'q12', 'hc', 'f9', 'f9d', 'ss', 'cbs', 'cbl']
/** per kind both players' value, the match's first player first; null while not known; averages and checkout % in tenths */
export type MatchStats = Record<StatKind, [number | null, number | null]>

const STAT_MAX: Record<StatKind, number> = {
  avg: AVG_MAX,
  t: COUNT_MAX,
  f: COUNT_MAX,
  co: PCT_MAX,
  ch: COUNT_MAX,
  pt: POINTS_MAX,
  d: DARTS_MAX,
  tr: TRIES_MAX,
  q: LEG_MAX,
  q12: COUNT_MAX,
  hc: CHECKOUT_MAX,
  f9: POINTS_MAX,
  f9d: FIRST9_DARTS_MAX,
  ss: SETS_MAX,
  cbs: SETS_MAX,
  cbl: SETS_MAX,
}
export const statMax = (k: StatKind) => STAT_MAX[k]
/** the quickest leg takes at least 9 darts, a checkout at least 2; everything else can be 0 */
export const statMin = (k: StatKind) => (k === 'q' ? 9 : k === 'hc' ? 2 : 0)
/** each value's width in base-36 places: the most it can be, written in base 36 */
const STAT_WIDTH = Object.fromEntries(Object.entries(STAT_MAX).map(([k, max]) => [k, max.toString(36).length])) as Record<StatKind, number>
/** a match's stats text: base-36 values of fixed width, `_` for an empty place (D-0140) */
const STATS_TEXT = /^[0-9a-z_]{1,80}$/
/** "2024/25" or "2024" */
const EDITION = /^\d{4}(\/\d{2})?$/
export const isEdition = (x: unknown): x is string => typeof x === 'string' && EDITION.test(x)

/** A typed average ("104.2", "104,2") or checkout % ("64.3") in tenths, or null when it isn't one up to `max`. */
export function avgTenths(v: unknown, max = AVG_MAX): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d{1,3}([.,]\d+)?\s*%?\s*$/.test(v) ? Number(v.trim().replace(/\s*%$/, '').replace(',', '.')) : NaN
  if (!Number.isFinite(n)) return null
  const t = Math.round(n * 10)
  return t >= 0 && t <= max ? t : null
}
/** 1042 → "104.2" */
export const avgText = (tenths: number) => (tenths / 10).toFixed(1)

function parseStats(s: string | undefined): MatchStats {
  const text = s && STATS_TEXT.test(s) ? s : ''
  let at = 0
  const next = (k: StatKind): number | null => {
    const w = STAT_WIDTH[k]
    const part = text.slice(at, at + w)
    at += w
    if (part.length < w || !/^[0-9a-z]+$/.test(part)) return null
    const n = parseInt(part, 36)
    return n >= statMin(k) && n <= statMax(k) ? n : null
  }
  return Object.fromEntries(STAT_KINDS.map((k) => [k, [next(k), next(k)]])) as MatchStats
}

const encodeStats = (st: MatchStats) => {
  const parts = STAT_KINDS.flatMap((k) => st[k].map((x) => (x === null ? '_'.repeat(STAT_WIDTH[k]) : x.toString(36).padStart(STAT_WIDTH[k], '0'))))
  // empty places at the end left off
  return parts.join('').replace(/_+$/, '')
}

/** A match's stats (every value null when none are in). */
export const statsOf = (b: Pick<Bracket, 'stats'>, m: number): MatchStats => parseStats(b.stats?.[m])
export const hasStats = (st: MatchStats) => STAT_KINDS.some((k) => st[k].some((x) => x !== null))

/**
 * One stat set (an average in tenths, a count) or cleared (null), for the match's first (0) or second
 * (1) player; only once both players are known. Her own typing and Claude's filling both come here.
 */
export function setStat(b: Bracket, m: number, kind: StatKind, side: 0 | 1, value: number | null): Bracket {
  if (m < 0 || m >= matchCount(b) || !known(b, m) || !statsRound(b, roundOf(b, m).r) || !STAT_KINDS.includes(kind) || (side !== 0 && side !== 1)) return b
  if (value !== null && !(Number.isInteger(value) && value >= statMin(kind) && value <= statMax(kind))) return b
  const st = statsOf(b, m)
  if (st[kind][side] === value) return b
  st[kind][side] = value
  const stats = Array.from({ length: matchCount(b) }, (_, k) => (k === m ? encodeStats(st) : (b.stats?.[k] ?? '')))
  const next: Bracket = { ...b, stats }
  if (!stats.some(Boolean)) delete next.stats
  return next
}

/** Stats that fit: one text per match, only for matches whose players are known, each value in range. */
function cleanStats(raw: unknown, b: Bracket): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const stats = Array.from({ length: matchCount(b) }, (_, m) => (typeof raw[m] === 'string' && known(b, m) && statsRound(b, roundOf(b, m).r) ? encodeStats(parseStats(raw[m])) : ''))
  return stats.some(Boolean) ? stats : undefined
}

/** A tournament's records (both kinds unset when none). */
export const recordsOf = (p: Pick<Predict, 'records'>, code: string): TourRecords => (Object.hasOwn(p.records ?? {}, code) ? p.records![code] : {})

/** A record set ([count, edition]) or cleared (null) for a knock-out tournament. */
export type RecordKind = 't' | 'f' | 'n'
export const RECORD_KINDS: readonly RecordKind[] = ['t', 'f', 'n']

export function setRecord(p: Predict, code: string, kind: RecordKind, value: [number, string] | null): Predict {
  if (!isKnockout(code) || !RECORD_KINDS.includes(kind)) return p
  if (value !== null && !(Number.isInteger(value[0]) && value[0] >= 0 && value[0] <= RECORD_MAX && isEdition(value[1]))) return p
  const rec: TourRecords = { ...recordsOf(p, code) }
  if (value) rec[kind] = [value[0], value[1]]
  else delete rec[kind]
  const records = { ...(p.records ?? {}) }
  if (rec.t || rec.f || rec.n) records[code] = rec
  else delete records[code]
  const next: Predict = { ...p, records }
  if (!Object.keys(records).length) delete next.records
  return next
}

function cleanRecords(raw: unknown): Record<string, TourRecords> | undefined {
  if (!isObj(raw)) return undefined
  const out: Record<string, TourRecords> = {}
  for (const [code, r] of Object.entries(raw)) {
    if (!isKnockout(code) || !isObj(r)) continue
    const rec: TourRecords = {}
    for (const k of RECORD_KINDS) {
      const v = r[k]
      if (Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= 0 && v[0] <= RECORD_MAX && isEdition(v[1])) rec[k] = [v[0], v[1]]
    }
    if (rec.t || rec.f || rec.n) out[code] = rec
  }
  return Object.keys(out).length ? out : undefined
}

// ---------------------------------------------------------------- doubles used (T-0210)

/** D1–D20 are places 0–19, the bull (D25) place 20 */
export const DOUBLES = 21
/** legs won on one double in one tournament */
export const DOUBLE_MAX = 9999
/** "D20", "D7", or "Bull" for place 20 */
export const doubleLabel = (i: number) => (i === DOUBLES - 1 ? 'Bull' : `D${i + 1}`)

/** A double as Claude or a page writes it ("D20", "d 16", "20", "BULL", "D25", "DB") → its place, or null. */
export function doubleBit(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 1 && raw <= 20 ? raw - 1 : raw === 25 ? DOUBLES - 1 : null
  if (typeof raw !== 'string') return null
  const s = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (['BULL', 'BULLSEYE', 'DB', 'D25', '25', 'DBULL', 'INNERBULL'].includes(s)) return DOUBLES - 1
  const m = /^D?(\d{1,2})$/.exec(s)
  const n = m ? Number(m[1]) : 0
  return n >= 1 && n <= 20 ? n - 1 : null
}

/**
 * The legs won per double, the doubles used (count above 0), all legs, and the matches the data comes
 * from: one round's, or the whole tournament's (null, the sum of the rounds).
 */
export function doublesOf(b: Pick<Bracket, 'dbl'>, round: number | null = null): { counts: number[]; matches: number; used: number[]; legs: number } {
  const rows = round === null ? (b.dbl ?? []) : [b.dbl?.[round] ?? []]
  const counts = Array.from({ length: DOUBLES }, (_, i) => rows.reduce((x, row) => x + (row[i] ?? 0), 0))
  const used = counts.flatMap((c, i) => (c > 0 ? [i] : []))
  return { counts, matches: rows.reduce((x, row) => x + (row[DOUBLES] ?? 0), 0), used, legs: counts.reduce((x, y) => x + y, 0) }
}

/**
 * Only goes up (Hanna, 13 Dec 2026): the given counts are the round's totals so far, and each double
 * keeps the larger of what it had and what is given (null: unchanged); the same for the round's
 * matches with data, at most the round's matches.
 */
export function addDoubles(b: Bracket, round: number, counts: readonly (number | null)[], matches: number | null): Bracket {
  const ok = (v: number | null, max: number) => v === null || (Number.isInteger(v) && v >= 0 && v <= max)
  if (!Number.isInteger(round) || round < 0 || round >= roundCount(b) || !statsRound(b, round)) return b
  if (counts.length > DOUBLES || !counts.every((v) => ok(v, DOUBLE_MAX)) || !ok(matches, 100_000)) return b
  const now = doublesOf(b, round)
  const next = [...now.counts.map((c, i) => Math.max(c, counts[i] ?? 0)), Math.min(Math.max(now.matches, matches ?? 0), matchesIn(b, round))]
  if (next.every((v, i) => v === (i < DOUBLES ? now.counts[i] : now.matches))) return b
  const dbl = Array.from({ length: roundCount(b) }, (_, r) => (r === round ? next : [...(b.dbl?.[r] ?? [])]))
  return { ...b, dbl: dbl.map(trimZeros) }
}

function cleanDoubles(raw: unknown, size: Shaped): number[][] | undefined {
  if (!Array.isArray(raw)) return undefined
  const rows = Array.from({ length: roundCount(size) }, (_, r) => {
    const row = Array.isArray(raw[r]) && statsRound(size, r) ? (raw[r] as unknown[]) : []
    const v = Array.from({ length: DOUBLES + 1 }, (_, i) => (Number.isInteger(row[i]) && (row[i] as number) >= 0 && (row[i] as number) <= DOUBLE_MAX ? (row[i] as number) : 0))
    v[DOUBLES] = Math.min(v[DOUBLES], matchesIn(size, r))
    return trimZeros(v)
  })
  return rows.some((x) => x.length) ? rows : undefined
}

// ---------------------------------------------------------------- legs (T-0211)

/** the fewest darts a leg can take */
export const LEG_DARTS_MIN = 9
/** legs of this many darts or more share the last place */
export const LEG_DARTS_TOP = 40
/** legs won in one round in one number of darts */
export const LEG_COUNT_MAX = 999
/** 9-darters kept per bracket */
export const NINE_MAX = 12
const LEG_PLACES = LEG_DARTS_TOP - LEG_DARTS_MIN + 1

/** A round's legs won per number of darts (index 0 = 9 darts), always LEG_PLACES long. */
export const roundLegs = (b: Pick<Bracket, 'legs'>, r: number): number[] => Array.from({ length: LEG_PLACES }, (_, k) => b.legs?.[r]?.[k] ?? 0)

/** A number of darts → its place, or null (under 9 or not a whole number); 40 and over share the last place. */
export const legPlace = (darts: number) => (Number.isInteger(darts) && darts >= LEG_DARTS_MIN ? Math.min(darts, LEG_DARTS_TOP) - LEG_DARTS_MIN : null)

const trimZeros = (v: number[]) => {
  let n = v.length
  while (n > 0 && v[n - 1] === 0) n--
  return v.slice(0, n)
}

/**
 * Only goes up (Hanna, 13 Dec 2026): `counts` are the round's totals per place (null: unchanged), and
 * each place keeps the larger of what it had and what is given.
 */
export function addLegDarts(b: Bracket, r: number, counts: readonly (number | null)[]): Bracket {
  if (!Number.isInteger(r) || r < 0 || r >= roundCount(b) || !statsRound(b, r) || counts.length > LEG_PLACES) return b
  if (!counts.every((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= LEG_COUNT_MAX))) return b
  const now = roundLegs(b, r)
  const next = now.map((c, k) => Math.max(c, counts[k] ?? 0))
  if (next.every((c, k) => c === now[k])) return b
  const legs = Array.from({ length: roundCount(b) }, (_, k) => (k === r ? trimZeros(next) : trimZeros(roundLegs(b, k))))
  return { ...b, legs }
}

function cleanLegs(raw: unknown, size: Shaped): number[][] | undefined {
  if (!Array.isArray(raw)) return undefined
  const legs = Array.from({ length: roundCount(size) }, (_, r) =>
    trimZeros(Array.from({ length: LEG_PLACES }, (_, k) => {
      const v = Array.isArray(raw[r]) && statsRound(size, r) ? raw[r][k] : 0
      return Number.isInteger(v) && v >= 0 && v <= LEG_COUNT_MAX ? (v as number) : 0
    })),
  )
  return legs.some((x) => x.length) ? legs : undefined
}

/** A 9-darter added (once: the same player, opponent and round again is ignored), at most NINE_MAX. */
export function addNineDarter(b: Bracket, player: number, opp: number, r: number): Bracket {
  return addThrow(b, 'nine', NINE_MAX, player, opp, r)
}

/** the most big fishes kept per bracket (T-0214); a Worlds has had about 20 */
export const FISH_MAX = 40

/** A big fish added (T-0214): once (the same player, opponent and round again is ignored), at most FISH_MAX. */
export function addBigFish(b: Bracket, player: number, opp: number, r: number): Bracket {
  return addThrow(b, 'fish', FISH_MAX, player, opp, r)
}

function addThrow(b: Bracket, key: 'nine' | 'fish', max: number, player: number, opp: number, r: number): Bracket {
  const ok = (s: number) => Number.isInteger(s) && s >= 0 && s < b.size && !!b.names[s]
  if (!ok(player) || !ok(opp) || player === opp || !Number.isInteger(r) || r < 0 || r >= roundCount(b) || !statsRound(b, r)) return b
  const list = b[key] ?? []
  if (list.length >= max || list.some(([p, o, x]) => p === player && o === opp && x === r)) return b
  return { ...b, [key]: [...list, [player, opp, r]] }
}

function cleanNine(raw: unknown, b: Pick<Bracket, 'size' | 'names'> & { code?: string; rd?: number[][] }, max = NINE_MAX): number[][] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: number[][] = []
  for (const x of raw) {
    if (!Array.isArray(x) || out.length >= max) continue
    const [p, o, r] = x as unknown[]
    const slot = (s: unknown) => Number.isInteger(s) && (s as number) >= 0 && (s as number) < b.size && !!b.names[s as number]
    if (!slot(p) || !slot(o) || p === o || !Number.isInteger(r) || (r as number) < 0 || (r as number) >= roundCount(b) || !statsRound(b, r as number)) continue
    if (out.some(([a, c, d]) => a === p && c === o && d === r)) continue
    out.push([p as number, o as number, r as number])
  }
  return out.length ? out : undefined
}

// ---------------------------------------------------------------- the cleaner

const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const slotList = (raw: unknown, length: number, size: number) =>
  Array.from({ length }, (_, i) => {
    const v = Array.isArray(raw) ? raw[i] : NONE
    return Number.isInteger(v) && v >= 0 && v < size ? (v as number) : NONE
  })
const nameList = (raw: unknown, length: number) => Array.from({ length }, (_, i) => (Array.isArray(raw) ? (cleanName(raw[i]) ?? '') : ''))
const peopleList = (raw: unknown) => (Array.isArray(raw) ? raw.map((x) => cleanName(x)).filter((x): x is string => !!x).slice(0, MAX_PEOPLE) : [])

/** Results that fit the draw: each one a player of its match (in match order, so later ones follow earlier ones). */
function validResults(b: Pick<Bracket, 'size' | 'names'> & { code?: string } & Partial<Pick<Bracket, 'rd' | 'gw' | 'go'>>, raw: number[]): number[] {
  const res = Array(matchCount(b)).fill(NONE)
  for (let m = 0; m < res.length; m++) if (raw[m] >= 0 && known({ ...b, res }, m) && playersOf({ ...b, res }, m).includes(raw[m])) res[m] = raw[m]
  return res
}

function cleanBracket(raw: unknown): Bracket | null {
  if (!isObj(raw) || !isBracketCode(raw.code) || !isDay(raw.start)) return null
  // a bracket of rounds (D-0142): the UK Open or the Grand Slam with its draw per round; an older one without it stays a tree
  const rounds = isRoundsCode(raw.code) && Array.isArray(raw.rd)
  const size = rounds ? ROUND_SLOTS[raw.code] : (SIZES as readonly number[]).includes(raw.size as number) ? (raw.size as number) : null
  if (!size || (isTourCode(raw.code) && size !== (raw.code === ET ? 64 : 128))) return null
  const code = raw.code
  // the European Tour's bye slots stay empty; a Players Championship has no people or picks (T-0218)
  const names = nameList(raw.names, size).map((n, s) => (isByeSlot({ code }, s) ? '' : n))
  const people = code === PC ? [] : peopleList(raw.people)
  const shape: Pick<Bracket, 'code' | 'size' | 'names'> & Partial<Pick<Bracket, 'rd' | 'gw' | 'go'>> = { size, names, code }
  if (rounds) {
    shape.rd = cleanRd(raw.rd, { code, size })
    const gw = cleanGw(raw.gw, { code, names })
    if (gw) shape.gw = gw
    if (raw.go === 1) shape.go = 1
  }
  const n = matchCount(shape)
  const res = validResults(shape, slotList(raw.res, n, size))
  const picks = Array.from({ length: people.length + 1 }, (_, p) => (code === PC ? Array(n).fill(NONE) : slotList(Array.isArray(raw.picks) ? raw.picks[p] : null, n, size)))
  const b: Bracket = { code, start: raw.start, size, names, people, res, picks }
  if (shape.rd) b.rd = shape.rd
  if (shape.gw) b.gw = shape.gw
  if (rounds) {
    const gt = cleanGt(raw.gt, { code, people })
    if (gt) b.gt = gt
  }
  if (isDay(raw.end) && raw.end >= raw.start) b.end = raw.end
  if (raw.hand === 1) b.hand = 1
  if (raw.go === 1) b.go = 1
  if (isDay(raw.done) && finished(b)) b.done = raw.done
  if (typeof raw.days === 'string' && raw.days.length === 4 * n && /^\d+$/.test(raw.days) && !/^0+$/.test(raw.days)) b.days = raw.days
  if (typeof raw.sess === 'string' && raw.sess.length <= n && /^[ae-]*[ae]$/.test(raw.sess)) b.sess = raw.sess
  if (isObj(raw.seeds)) {
    const seeds: Record<string, number> = {}
    const used = new Set<number>()
    for (const [k, v] of Object.entries(raw.seeds)) {
      const slot = Number(k)
      if (!Number.isInteger(slot) || slot < 0 || slot >= size || !Number.isInteger(v) || (v as number) < 0 || (v as number) > size || ((v as number) > 0 && used.has(v as number))) continue
      used.add(v as number)
      seeds[String(slot)] = v as number
    }
    if (Object.keys(seeds).length) b.seeds = seeds
  }
  if (Array.isArray(raw.last)) {
    const last = [...new Set(raw.last.filter((k): k is number => Number.isInteger(k) && k >= 0 && k < n && res[k] >= 0))].slice(-LAST_RESULTS)
    if (last.length) b.last = last
  }
  const stats = cleanStats(raw.stats, b)
  if (stats) b.stats = stats
  const dbl = cleanDoubles(raw.dbl, b)
  if (dbl) b.dbl = dbl
  const legs = cleanLegs(raw.legs, b)
  if (legs) b.legs = legs
  const nine = cleanNine(raw.nine, b)
  if (nine) b.nine = nine
  const nk = cleanNicks(raw.nk, b)
  if (nk) b.nk = nk
  const fish = cleanNine(raw.fish, b, FISH_MAX)
  if (fish) b.fish = fish
  return b
}

/** A top 32: a day and exactly 32 different names, each with a known country; else none. */
export function cleanTop(raw: unknown): TopList | null {
  if (!isObj(raw) || !isDay(raw.updated) || !Array.isArray(raw.players) || raw.players.length !== TOP_SIZE) return null
  const players: [string, string][] = []
  const seen = new Set<string>()
  for (const x of raw.players) {
    const name = Array.isArray(x) ? cleanName(x[0]) : undefined
    const code: unknown = Array.isArray(x) ? x[1] : undefined
    if (!name || !isCountry(code) || seen.has(plainName(name))) return null
    seen.add(plainName(name))
    players.push([name, code])
  }
  return { updated: raw.updated, players }
}

const cleanCount = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100_000 ? (v as number) : 0)

function cleanKept(raw: unknown): KeptBracket | null {
  if (!isObj(raw) || !isKnockout(raw.code) || !isDay(raw.start) || !Array.isArray(raw.score)) return null
  const score = raw.score
    .filter(isObj)
    .slice(0, MAX_PEOPLE + 1)
    .map((s) => ({ n: cleanName(s.n) ?? '?', pt: cleanCount(s.pt), ok: cleanCount(s.ok), of: cleanCount(s.of) }))
  if (!score.length) return null
  const k: KeptBracket = { code: raw.code, start: raw.start, size: raw.size === 8 ? 8 : 16, score }
  if (Array.isArray(raw.names)) {
    k.names = nameList(raw.names, k.size)
    k.res = validResults({ size: k.size, names: k.names }, slotList(raw.res, k.size - 1, k.size))
    k.picks = score.map((_, p) => slotList(Array.isArray(raw.picks) ? raw.picks[p] : null, k.size - 1, k.size))
  }
  if (raw.won === 1) k.won = 1
  return k
}

/**
 * The saved value made safe: only known keys, each by its rule; at most 4 open and 60 kept
 * brackets; under 24 kB, the oldest kept brackets losing their tree first, then going.
 */
export function cleanPredict(raw: unknown): Predict {
  if (!isObj(raw)) return { ...EMPTY_PREDICT }
  const at = typeof raw.at === 'number' && Number.isFinite(raw.at) && raw.at > 0 ? Math.floor(raw.at) : 0
  const tick = Array.isArray(raw.tick) ? [...new Set(raw.tick.filter(isKnockout))] : []
  const open: Bracket[] = []
  for (const x of Array.isArray(raw.open) ? raw.open : []) {
    const b = cleanBracket(x)
    if (b && !open.some((o) => idOf(o) === idOf(b))) open.push(b)
  }
  const kept = (Array.isArray(raw.kept) ? raw.kept : [])
    .map(cleanKept)
    .filter((k): k is KeptBracket => !!k)
    .sort((a, b) => a.start.localeCompare(b.start))
  const out: Predict = { at, tick, open: open.slice(-MAX_OPEN), kept: kept.slice(-MAX_KEPT) }
  if (isObj(raw.flags)) {
    const flags: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw.flags)) {
      const n = cleanName(k)
      if (n && isCountry(v)) flags[n] = v
    }
    const keys = Object.keys(flags).slice(-MAX_FLAGS)
    if (keys.length) out.flags = Object.fromEntries(keys.map((k) => [k, flags[k]]))
  }
  const top = cleanTop(raw.top)
  if (top) out.top = top
  const records = cleanRecords(raw.records)
  if (records) out.records = records
  const tour = cleanTour(raw.tour)
  if (tour) out.tour = tour
  const cards = cleanCards(raw.cards)
  if (cards) out.cards = cards
  while (byteSize(out) > PREDICT_BUDGET) {
    const i = out.kept.findIndex((k) => k.names)
    if (i >= 0) {
      const { names: _n, res: _r, picks: _p, ...rest } = out.kept[i]
      out.kept = out.kept.map((k, j) => (j === i ? rest : k))
    } else if (out.kept.length) out.kept = out.kept.slice(1)
    // then the year views' races, then their oldest short lines (T-0218), never an open bracket first
    else if (out.tour?.y?.race || out.tour?.x?.race) {
      const code = out.tour.y?.race ? PC : ET
      const { race: _r, ru: _u, ...rest } = out.tour[code]!
      out.tour = { ...out.tour, [code]: rest }
    } else if (out.tour?.y?.ev.length || out.tour?.x?.ev.length) {
      const code = out.tour.y?.ev.length ? PC : ET
      out.tour = { ...out.tour, [code]: { ...out.tour[code]!, ev: out.tour[code]!.ev.slice(1) } }
    }
    // the older season's banked cards before an open bracket (T-0261)
    else if (out.cards && Object.keys(out.cards).length > 1) out.cards = Object.fromEntries(Object.entries(out.cards).sort(([a], [b]) => a.localeCompare(b)).slice(1))
    else if (out.open.length) out.open = out.open.slice(1)
    else break
  }
  return out
}

export const predictBytes = byteSize

// ---------------------------------------------------------------- device and server

/**
 * The device's copy and the server's: the newer by `at` wins (the server's when equal); a newer
 * device copy is sent up.
 */
export function mergePredict(device: Predict | null, server: Predict | null): { value: Predict; up: boolean } {
  if (!server) return { value: device ?? { ...EMPTY_PREDICT }, up: !!device && device.at > 0 }
  if (!device || device.at <= server.at) return { value: server, up: false }
  return { value: device, up: true }
}

/** The rounds' names for a bracket: a European Tour draw starts with "R1", not "Last 64" (T-0218). */
export const bracketRoundLabels = (b: Pick<Bracket, 'size' | 'code'> & { rd?: number[][] }) => (b.code === ET ? ['R1', ...roundLabels(b.size).slice(1)] : roundLabels(b))

/** The matches that keep stats (T-0217): all of a tree's, a bracket of rounds' from the last 32 on (D-0139's budget). */
export const statMatchCount = (b: Shaped) => (isRounds(b) ? matchCount(b) - roundStart(b, STATS_FROM[b.code]) : matchCount(b))
