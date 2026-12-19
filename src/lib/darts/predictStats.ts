import { LEG_DARTS_MIN, LEG_DARTS_TOP, NONE, matchAt, matchCount, matchesIn, playersOf, roundCount, roundLegs, roundOf, statMatchCount, statsOf } from './predict'
import type { Bracket, TourRecords } from './predict'

/**
 * The bracket's averages and totals blocks (T-0209, Hanna, 13 Dec 2026). Pure; the stats themselves
 * live per match in `Bracket.stats` (predict.ts), entered by her or filled by Claude through the
 * bracket MCP server.
 */

export const BOARD_SIZE = 5

/** One player's average in one played match: "Luke Littler · 104.2 · beat Ryan Joyce". */
export interface AverageLine {
  match: number
  slot: number
  opp: number
  /** tenths */
  avg: number
  won: boolean
  /** the round it was played in */
  round: number
}

/** Every player-average of a round's played matches (a result in and that player's average known). */
export function roundAverages(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number | null): AverageLine[] {
  // the whole tournament (Hanna, 13 Dec 2026): every round's
  if (r === null) return Array.from({ length: roundCount(b) }, (_, k) => roundAverages(b, k)).flat()
  const out: AverageLine[] = []
  if (r < 0 || r >= roundCount(b)) return out
  for (let i = 0; i < matchesIn(b, r); i++) {
    const m = matchAt(b, r, i)
    const win = b.res[m]
    if (win < 0) continue
    const players = playersOf(b, m)
    const avg = statsOf(b, m).avg
    players.forEach((slot, side) => {
      const a = avg[side]
      if (slot >= 0 && a !== null) out.push({ match: m, slot, opp: players[1 - side] ?? NONE, avg: a, won: slot === win, round: r })
    })
  }
  return out
}

/**
 * The round's best five averages, highest first, and its lowest five, lowest first; a player-average
 * is never in both (a round with ten or fewer shows each once).
 */
export function averageBoard(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number | null): { top: AverageLine[]; low: AverageLine[] } {
  const all = roundAverages(b, r)
  const top = [...all].sort((x, y) => y.avg - x.avg || x.match - y.match).slice(0, BOARD_SIZE)
  const low = all
    .filter((x) => !top.includes(x))
    .sort((x, y) => x.avg - y.avg || x.match - y.match)
    .slice(0, BOARD_SIZE)
  return { top, low }
}

/** a checkout % counts once the player hit at least this many checkouts in the match (3/3 = 100% doesn't top it) */
export const CHECKOUTS_MIN = 3

/** A player's checkout % (tenths, in `avg`) in one played match, with at least 3 checkouts hit. */
export function roundCheckouts(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number | null): AverageLine[] {
  if (r === null) return Array.from({ length: roundCount(b) }, (_, k) => roundCheckouts(b, k)).flat()
  const out: AverageLine[] = []
  if (r < 0 || r >= roundCount(b)) return out
  for (let i = 0; i < matchesIn(b, r); i++) {
    const m = matchAt(b, r, i)
    const win = b.res[m]
    if (win < 0) continue
    const players = playersOf(b, m)
    const st = statsOf(b, m)
    players.forEach((slot, side) => {
      const pct = st.co[side]
      const hit = st.ch[side]
      if (slot >= 0 && pct !== null && hit !== null && hit >= CHECKOUTS_MIN) out.push({ match: m, slot, opp: players[1 - side] ?? NONE, avg: pct, won: slot === win, round: r })
    })
  }
  return out
}

/** The round's best five checkout percentages, highest first. */
export const checkoutBoard = (b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number | null): AverageLine[] =>
  [...roundCheckouts(b, r)].sort((x, y) => y.avg - x.avg || x.match - y.match).slice(0, BOARD_SIZE)

/** The round the averages block opens on: the round being played now when it has averages, else the last one with averages, else the round being played. */
export const averagesRound = (b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>) => openingRound(b, roundAverages)
/** The same for the checkout block. */
export const checkoutRound = (b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>) => openingRound(b, roundCheckouts)

function openingRound(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, lines: (b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number) => AverageLine[]): number {
  const rounds = roundCount(b)
  let now = rounds - 1
  outer: for (let r = 0; r < rounds; r++)
    for (let i = 0; i < matchesIn(b, r); i++) {
      const m = matchAt(b, r, i)
      const [x, y] = playersOf(b, m)
      if (x >= 0 && y >= 0 && b.res[m] < 0) {
        now = r
        break outer
      }
    }
  if (lines(b, now).length) return now
  for (let r = rounds - 1; r >= 0; r--) if (lines(b, r).length) return r
  return now
}

export interface Total {
  /** 180s or big fishes so far */
  total: number
  /** matches with that stat in */
  matches: number
  /** total ÷ matches × all the tournament's matches, rounded; null before any */
  expected: number | null
  /** the tournament's record and its edition, when known */
  record: [number, string] | null
  /** expected beats the record */
  onTrack: boolean
  /** where the record's pace is by now (T-0214): record × matches ÷ all the tournament's matches, rounded; null without a record */
  pace: number | null
}

const paceOf = (record: [number, string] | null, matches: number, all: number) => (record ? Math.round((record[0] * matches) / all) : null)

/**
 * The tournament's 180s (`t`) or big fishes (`f`) so far: a match counts once either player's value
 * is in (the other then counts as 0). Expected = total ÷ matches with it × (size − 1); on track when
 * that beats the record.
 */
export function tournamentTotal(b: Pick<Bracket, 'size' | 'stats'>, kind: 't' | 'f', records: TourRecords = {}): Total {
  let total = 0
  let matches = 0
  for (let m = 0; m < matchCount(b); m++) {
    const [x, y] = statsOf(b, m)[kind]
    if (x === null && y === null) continue
    matches++
    total += (x ?? 0) + (y ?? 0)
  }
  const expected = matches ? Math.round((total / matches) * statMatchCount(b)) : null
  const record = records[kind] ?? null
  return { total, matches, expected, record, onTrack: expected !== null && record !== null && expected > record[0], pace: paceOf(record, matches, statMatchCount(b)) }
}

// ---------------------------------------------------------------- legs (T-0211)

/** Legs won per number of darts (index 0 = 9 darts): one round's, or the whole tournament's (null). */
export function legsIn(b: Pick<Bracket, 'size' | 'legs'>, round: number | null): number[] {
  if (round !== null) return roundLegs(b, round)
  const sum = roundLegs(b, 0).map(() => 0)
  for (let r = 0; r < roundCount(b); r++) roundLegs(b, r).forEach((c, k) => (sum[k] += c))
  return sum
}

export interface LegBar {
  darts: number
  legs: number
  /** the last place: this many darts or more */
  more: boolean
}

/** Every number of darts from the fewest to the most that occurred (zeros between them kept, for the chart). */
export function legBars(hist: readonly number[]): LegBar[] {
  const first = hist.findIndex((c) => c > 0)
  if (first < 0) return []
  let last = hist.length - 1
  while (hist[last] === 0) last--
  return hist.slice(first, last + 1).map((legs, k) => ({ darts: LEG_DARTS_MIN + first + k, legs, more: LEG_DARTS_MIN + first + k === LEG_DARTS_TOP }))
}

/** The quickest legs (Hanna, 13 Dec 2026): the five fewest numbers of darts that occurred, with how many legs each. */
export const quickestLegs = (hist: readonly number[], n = 5): LegBar[] => legBars(hist).filter((x) => x.legs > 0).slice(0, n)

/** Darts per leg on average (40 and over count as 40), or null without legs. */
export function dartsPerLeg(hist: readonly number[]): number | null {
  let legs = 0
  let darts = 0
  hist.forEach((c, k) => {
    legs += c
    darts += c * (LEG_DARTS_MIN + k)
  })
  return legs ? darts / legs : null
}

/** The 9-darter watch: how many so far, and, like the 180s, on track to beat the record by the matches played. */
export function nineWatch(b: Pick<Bracket, 'size' | 'res' | 'nine'> & { code?: string; rd?: number[][] }, records: TourRecords = {}): Total {
  const total = b.nine?.length ?? 0
  // a bracket of rounds keeps 9-darters only from the last 32 on (T-0217): only those matches count
  const from = matchCount(b) - statMatchCount(b)
  const matches = b.res.filter((x, m) => x >= 0 && m >= from).length
  const expected = matches ? Math.round((total / matches) * statMatchCount(b)) : null
  const record = records.n ?? null
  return { total, matches, expected, record, onTrack: expected !== null && record !== null && expected > record[0], pace: paceOf(record, matches, statMatchCount(b)) }
}

// ---------------------------------------------------------------- the leaderboards (T-0212)

export type LeaderTab = 'avg' | 't' | 'co' | 'q' | 'f9'
/** a player counts on the first-9 board only with this many legs (T-0216) */
export const FIRST9_LEGS_MIN = 5
/** legs of a first-9 total: 9 darts a leg, a leg ended sooner counted as one */
export const first9Legs = (darts: number) => Math.ceil(darts / 9)
/** a player counts on the checkout board only with this many tries */
export const TRIES_MIN = 10
/** "legs won in 12 darts or fewer" */
export const QUICK_DARTS = 12

export interface LeaderRow {
  slot: number
  /** avg: the exact tournament average; t: 180s; co: checkout share (0–1); q: the quickest leg's darts; f9: the first-9 average */
  value: number
  /** co: doubles hit and tried; q: legs won in 12 darts or fewer */
  hit?: number
  tries?: number
  count?: number
  /** knocked out: lost a match with a result */
  out: boolean
  /** the match they reached it in: on a tie the earlier one stays above */
  at: number
}

/** The players who lost a match with a result. */
export function knockedOut(b: Pick<Bracket, 'size' | 'names' | 'res'>): Set<number> {
  const out = new Set<number>()
  for (let m = 0; m < matchCount(b); m++) {
    const win = b.res[m]
    if (win < 0) continue
    for (const s of playersOf(b, m)) if (s >= 0 && s !== win) out.add(s)
  }
  return out
}

/**
 * A tournament leaderboard (Hanna, 13 Dec 2026), from the per-match stats, best first:
 * - avg: points ÷ darts × 3 over every match with both in (exact, not a mean of match averages);
 * - t: the 180s added up;
 * - co: checkouts hit ÷ tries over every match with both in, only with at least 10 tries;
 * - q: the quickest leg won, then the most legs won in 12 darts or fewer.
 * For the whole tournament (null) or one round. On a tie whoever reached it in an earlier match
 * stays above. Knocked-out players stay, marked `out` (from every result, whatever the round).
 */
export function leaderboard(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, tab: LeaderTab, round: number | null = null): LeaderRow[] {
  const out = knockedOut(b)
  const acc = new Map<number, { a: number; c: number; n: number; at: number; any: boolean }>()
  for (let m = 0; m < matchCount(b); m++) {
    // one round (Hanna, 13 Dec 2026): its matches only; null: the whole tournament
    if (round !== null && roundOf(b, m).r !== round) continue
    const st = statsOf(b, m)
    playersOf(b, m).forEach((slot, side) => {
      if (slot < 0) return
      const row = acc.get(slot) ?? { a: 0, c: 0, n: 0, at: -1, any: false }
      if (tab === 'avg' && st.pt[side] !== null && st.d[side] !== null && st.d[side]! > 0) {
        row.a += st.pt[side]!
        row.c += st.d[side]!
        row.at = m
        row.any = true
      } else if (tab === 't' && st.t[side] !== null) {
        row.a += st.t[side]!
        row.at = m
        row.any = true
      } else if (tab === 'co' && st.ch[side] !== null && st.tr[side] !== null) {
        row.a += st.ch[side]!
        row.c += st.tr[side]!
        row.at = m
        row.any = true
      } else if (tab === 'f9' && st.f9[side] !== null && st.f9d[side] !== null && st.f9d[side]! > 0) {
        // the first 9 (T-0216): points of the first three visits of every leg over the darts in them
        row.a += st.f9[side]!
        row.c += st.f9d[side]!
        row.at = m
        row.any = true
      } else if (tab === 'q' && (st.q[side] !== null || st.q12[side] !== null)) {
        const q = st.q[side]
        // the quickest leg: the first match it was reached in
        if (q !== null && (!row.a || q < row.a)) {
          row.a = q
          row.at = m
        }
        row.n += st.q12[side] ?? 0
        row.any = row.a > 0
      }
      acc.set(slot, row)
    })
  }
  const rows: LeaderRow[] = []
  for (const [slot, x] of acc) {
    if (!x.any) continue
    const base = { slot, out: out.has(slot), at: x.at }
    if (tab === 'avg') rows.push({ ...base, value: (x.a / x.c) * 3 })
    else if (tab === 'f9') {
      if (first9Legs(x.c) >= FIRST9_LEGS_MIN) rows.push({ ...base, value: (x.a / x.c) * 3, count: first9Legs(x.c) })
    }
    else if (tab === 't') rows.push({ ...base, value: x.a })
    else if (tab === 'co') {
      if (x.c >= TRIES_MIN) rows.push({ ...base, value: x.a / x.c, hit: x.a, tries: x.c })
    } else rows.push({ ...base, value: x.a, count: x.n })
  }
  return rows.sort((x, y) => {
    const by = tab === 'q' ? x.value - y.value || (y.count ?? 0) - (x.count ?? 0) : y.value - x.value
    return by || x.at - y.at || x.slot - y.slot
  })
}

// ---------------------------------------------------------------- highest checkouts and comebacks (T-0216)

/** One player's highest checkout in one match: "170 · Dobey vs Dekker · Round 1". */
export interface CheckoutLine {
  match: number
  slot: number
  opp: number
  value: number
  round: number
}

/** The highest checkouts of a round (null: the whole tournament), highest first; a tie: the earlier match first. */
export function highestCheckouts(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, r: number | null): CheckoutLine[] {
  const out: CheckoutLine[] = []
  for (let m = 0; m < matchCount(b); m++) {
    const round = roundOf(b, m).r
    if (r !== null && round !== r) continue
    const st = statsOf(b, m)
    const [a, c] = playersOf(b, m)
    if (a < 0 || c < 0) continue
    st.hc.forEach((v, side) => {
      if (v !== null) out.push({ match: m, slot: side ? c : a, opp: side ? a : c, value: v, round })
    })
  }
  return out.sort((x, y) => y.value - x.value || x.match - y.match || x.slot - y.slot)
}

/** A match won from behind: in sets (or legs) at some point, or by 2 or more legs in the deciding set. */
export interface Comeback {
  match: number
  winner: number
  loser: number
  round: number
  /** the final score, winner first, when known */
  score: [number, number] | null
  /** the sets when the winner was furthest behind, winner first; null when never behind */
  sets: [number, number] | null
  /** the deciding set's legs when the winner was furthest behind in it, winner first; null under 2 behind */
  legs: [number, number] | null
  /** a match without sets: "from 1-4 down to win 6-4" (T-0218) */
  legsOnly?: boolean
}

/** Every comeback with a result in, the biggest first (sets behind, then legs behind), a tie: the earlier match. */
export function comebacks(b: Pick<Bracket, 'size' | 'names' | 'res' | 'stats'>, legsOnly = false): Comeback[] {
  const out: Comeback[] = []
  for (let m = 0; m < matchCount(b); m++) {
    const won = b.res[m]
    if (won < 0) continue
    const [a, c] = playersOf(b, m)
    if (a < 0 || c < 0) continue
    const w = won === a ? 0 : 1
    const l = 1 - w
    const st = statsOf(b, m)
    const pair = (v: [number | null, number | null]): [number, number] | null => (v[w] !== null && v[l] !== null ? [v[w]!, v[l]!] : null)
    const cs = pair(st.cbs)
    const cl = pair(st.cbl)
    // a match without sets (the European Tour, the PCs; T-0218): the legs when furthest behind, the score in legs won
    const sets = !legsOnly && cs && cs[1] - cs[0] >= 1 ? cs : null
    const legs = cl && cl[1] - cl[0] >= 2 ? cl : null
    if (!sets && !legs) continue
    out.push({ match: m, winner: won, loser: won === a ? c : a, round: roundOf(b, m).r, score: pair(legsOnly ? st.ch : st.ss), sets, legs, ...(legsOnly && { legsOnly: true }) })
  }
  const behind = (x: [number, number] | null) => (x ? x[1] - x[0] : 0)
  return out.sort((x, y) => behind(y.sets) - behind(x.sets) || behind(y.legs) - behind(x.legs) || x.match - y.match)
}

/** "Cor Dekker beat Chris Dobey 3-2 from 1-2 down, and from 0-2 down in the deciding set" */
export function comebackLine(b: Pick<Bracket, 'names'>, x: Comeback): string {
  if (x.legsOnly && x.legs) return `${b.names[x.winner]} beat ${b.names[x.loser]} from ${x.legs[0]}-${x.legs[1]} down${x.score ? ` to win ${x.score[0]}-${x.score[1]}` : ''}`
  const parts = [x.sets && `from ${x.sets[0]}-${x.sets[1]} down`, x.legs && `from ${x.legs[0]}-${x.legs[1]} down in the deciding set`].filter(Boolean)
  return `${b.names[x.winner]} beat ${b.names[x.loser]}${x.score ? ` ${x.score[0]}-${x.score[1]}` : ''} ${parts.join(', and ')}`
}

// ---------------------------------------------------------------- records progress (T-0214)

/** "84 of record 120 · expected 70 by now"; without a record just the total */
export function progressText(x: Pick<Total, 'total' | 'record' | 'pace'>): string {
  if (!x.record) return `${x.total} · no record yet`
  return `${x.total} of record ${x.record[0]}${x.pace !== null ? ` · expected ${x.pace} by now` : ''}`
}

/** at or past the record's pace by now (green); behind it grey */
export const aheadOfPace = (x: Pick<Total, 'total' | 'pace'>) => x.pace !== null && x.total >= x.pace

/** The Stats section's one-line summary when it is closed: "16 matches · 84 180s". */
export function statsSummary(b: Pick<Bracket, 'size' | 'res' | 'stats'>): string {
  const played = b.res.filter((x) => x >= 0).length
  const t = tournamentTotal(b, 't').total
  return `${played} ${played === 1 ? 'match' : 'matches'} · ${t} 180s`
}
