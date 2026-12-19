import type { Bracket } from './predict'
// a cycle (predict.ts imports this file): used only inside functions
import { NONE, dutchClock, matchAt, matchesIn, pickClosed, roundCount, roundOf } from './predict'

/**
 * The second bracket kind (T-0217, D-0142): a bracket of rounds, each with its own pairings, instead
 * of one tree that halves every round. Only the UK Open and the Grand Slam; every other bracket, and
 * an older UK Open or Grand Slam bracket without `rd`, stays a tree.
 *
 * The UK Open (`u`, Hanna, 13 Dec 2026): 160 slots, the players of round 1 (0–63, drawn in pairs like
 * any draw: 1 meets 2), then those joining in round 2 (64–95), round 3 (96–127) and round 4, the top
 * 32 (128–159). From round 2 on every round's pairings are typed by her or filled by Claude
 * (`rd[r]`, two entries a match): a slot, the winner of a match of the round before (slot count +
 * match, for rounds drawn before the round before is played), a bye, or nothing yet. The final needs
 * no draw.
 *
 * The Grand Slam (`s`): 48 slots in 16 groups of 3 (A: 0–2, B: 3–5 …), each group three games
 * (round 0, the first and second player, the first and third, the second and third); only the group
 * winner goes on, to a knockout of 16 (round 1) in the official order (A's winner meets B's, C's
 * meets D's …) unless she typed its draw, then a tree to the final.
 *
 * Match numbers, results, picks, days, sessions and stats work as for a tree (`predict.ts`): matches
 * round by round, the functions there read the shape through `roundCount`, `matchesIn`, `roundOf` and
 * `playersOf`, which come here for a bracket of rounds.
 */

export const UK = 'u'
export const SLAM = 's'
/** a draw entry: this side has a bye (the other player goes through) */
export const BYE = -2
/** matches per round */
export const ROUND_MATCHES: Readonly<Record<string, readonly number[]>> = { u: [32, 32, 32, 32, 16, 8, 4, 2, 1], s: [48, 8, 4, 2, 1] }
/** the slots of the draw */
export const ROUND_SLOTS: Readonly<Record<string, number>> = { u: 160, s: 48 }
export const ROUND_NAMES: Readonly<Record<string, readonly string[]>> = {
  u: ['Round 1', 'Round 2', 'Round 3', 'Round 4 · last 64', 'Last 32', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  s: ['Groups', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'],
}
/** short names for the round buttons */
export const ROUND_SHORT: Readonly<Record<string, readonly string[]>> = {
  u: ['R1', 'R2', 'R3', 'R4', 'Last 32', 'Last 16', 'QF', 'SF', 'Final'],
  s: ['Groups', 'Last 16', 'QF', 'SF', 'Final'],
}
/** match stats, doubles, darts per leg, 9-darters and big fishes only from this round on (Hanna, 14 Dec 2026: the last 32 on; D-0139's budget) */
export const STATS_FROM: Readonly<Record<string, number>> = { u: 4, s: 1 }
/** the UK Open's players joining per round: [first slot, how many] */
export const UK_ENTRANTS: readonly (readonly [number, number])[] = [
  [0, 64],
  [64, 32],
  [96, 32],
  [128, 32],
]
export const GROUPS = 16
/** a group's games: its first player against its second, the first against the third, the second against the third */
export const GROUP_GAMES: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
]

export interface Shaped {
  size: number
  code?: string
  rd?: number[][]
}

export const isRoundsCode = (code: unknown): code is string => code === UK || code === SLAM
/** a bracket of rounds (not a tree): a UK Open or Grand Slam bracket with its per-round draw */
export const isRounds = (b: unknown): b is Shaped & { code: string; rd: number[][] } => !!b && typeof b === 'object' && Array.isArray((b as Shaped).rd) && isRoundsCode((b as Shaped).code)

type B = Pick<Bracket, 'code' | 'size' | 'names' | 'res'> & Partial<Pick<Bracket, 'rd' | 'gw' | 'go' | 'picks' | 'gt'>>

const named = (b: Pick<Bracket, 'names'>, s: number) => (s >= 0 && b.names[s] ? s : NONE)

// ---------------------------------------------------------------- groups (the Grand Slam)

export const groupSlots = (g: number) => [3 * g, 3 * g + 1, 3 * g + 2]
export const groupLabel = (g: number) => `Group ${String.fromCharCode(65 + g)}`
/** "A" … "P", or 1 … 16 → the group's index, or null */
export function groupIndex(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 1 && raw <= GROUPS ? raw - 1 : null
  if (typeof raw !== 'string') return null
  const s = raw.trim().toUpperCase().replace(/^GROUP\s*/, '')
  if (/^\d+$/.test(s)) return groupIndex(Number(s))
  const g = s.length === 1 ? s.charCodeAt(0) - 65 : -1
  return g >= 0 && g < GROUPS ? g : null
}

/** the player with two wins of the group's three games, or -1 */
function twoWins(g: number, winner: (m: number) => number): number {
  const wins = new Map<number, number>()
  for (let j = 0; j < 3; j++) {
    const w = winner(3 * g + j)
    if (w >= 0) wins.set(w, (wins.get(w) ?? 0) + 1)
  }
  for (const [s, n] of wins) if (n >= 2) return s
  return NONE
}

/**
 * The real group winner: the player who won two games; while the results don't decide it (a 1-1-1
 * tie, or games still to play) the one set by her or by Claude, unless the results rule them out (two
 * games lost); -1 while not known. The results always win over a set winner (T-0217, the tester).
 */
export function groupWinner(b: B, g: number): number {
  const real = twoWins(g, (m) => b.res[m] ?? NONE)
  if (real >= 0) return real
  const set = b.gw?.[g] ?? NONE
  return set >= 0 && groupSlots(g).includes(set) && b.names[set] && !lostTwo(b, g, set) ? set : NONE
}

/** The group winner for the score: only once it is settled, by two wins or a 1-1-1 tie with its winner set; a set winner before the games are played is provisional. */
export const groupSettled = (b: B, g: number): number => {
  const real = twoWins(g, (m) => b.res[m] ?? NONE)
  return real >= 0 ? real : groupTied(b, g) ? groupWinner(b, g) : NONE
}

/** A player of the group who lost two games: the results rule them out as its winner. */
export function lostTwo(b: B, g: number, slot: number): boolean {
  let lost = 0
  for (let j = 0; j < 3; j++) {
    const m = 3 * g + j
    const w = b.res[m] ?? NONE
    if (w >= 0 && w !== slot && roundPlayers(b, m).includes(slot)) lost++
  }
  return lost >= 2
}

/** All three games played and each player won one: the winner must be set (by her, or by Claude). */
export const groupTied = (b: B, g: number) => [0, 1, 2].every((j) => (b.res[3 * g + j] ?? NONE) >= 0) && twoWins(g, (m) => b.res[m]) < 0

const pickIn = (b: B, person: number, m: number) => b.picks?.[person]?.[m] ?? NONE

/** A person's three game picks of a group give each player one win: they choose the group winner. */
export const pickTied = (b: B, person: number, g: number) => [0, 1, 2].every((j) => pickIn(b, person, 3 * g + j) >= 0) && twoWins(g, (m) => pickIn(b, person, m)) < 0

/** A person's group winner (Hanna, 13 Dec 2026): who their game picks give two wins, or on a 1-1-1 tie the one they chose; else -1. */
export function pickedGroupWinner(b: B, person: number, g: number): number {
  const two = twoWins(g, (m) => pickIn(b, person, m))
  if (two >= 0) return two
  const t = b.gt?.[person]?.[g] ?? NONE
  return pickTied(b, person, g) && groupSlots(g).includes(t) ? t : NONE
}

/** The group-winner choice on a 1-1-1 tie of picks: closed once the real winner is known or all three games' picks closed. */
export function setGroupPick(b: Bracket, person: number, g: number, slot: number, today?: string, clock?: string): Bracket {
  if (!isRounds(b) || b.code !== SLAM || g < 0 || g >= GROUPS || person < 0 || person > b.people.length) return b
  if (!pickTied(b, person, g) || !groupSlots(g).includes(slot) || groupWinner(b, g) >= 0) return b
  if (today && [0, 1, 2].every((j) => pickClosed(b, 3 * g + j, today, clock))) return b
  const gt = Array.from({ length: b.people.length + 1 }, (_, p) => Array.from({ length: GROUPS }, (_, k) => b.gt?.[p]?.[k] ?? NONE))
  gt[person][g] = slot
  return { ...b, gt }
}

/** The real group winner set (her or Claude, a 1-1-1 tie or before the results), or cleared (null). */
export function setGroupWinner(b: Bracket, g: number, slot: number | null): Bracket {
  if (!isRounds(b) || b.code !== SLAM || g < 0 || g >= GROUPS) return b
  if (slot !== null && !(groupSlots(g).includes(slot) && b.names[slot])) return b
  const gw = Array.from({ length: GROUPS }, (_, k) => b.gw?.[k] ?? NONE)
  gw[g] = slot ?? NONE
  const next: Bracket = { ...b, gw }
  if (gw.every((x) => x < 0)) delete next.gw
  return next
}

// ---------------------------------------------------------------- the players of a match

/** A draw entry's player: a slot once named, the winner of a match of the round before, else -1 (not drawn, a bye). */
export function entryPlayer(b: B, e: number): number {
  if (e >= b.size) return winnerOf(b, e - b.size)
  return e >= 0 ? named(b, e) : NONE
}

const entries = (b: B, r: number, i: number): [number, number] => {
  const row = b.rd?.[r] ?? []
  return [row[2 * i] ?? NONE, row[2 * i + 1] ?? NONE]
}

/** The players of a match in a bracket of rounds; -1 while one isn't known. */
export function roundPlayers(b: B, m: number): [number, number] {
  const { r, i } = roundOf(b, m)
  if (b.code === SLAM && r === 0) {
    const [x, y] = GROUP_GAMES[i % 3]
    const g = Math.floor(i / 3)
    return [named(b, 3 * g + x), named(b, 3 * g + y)]
  }
  const [e0, e1] = entries(b, r, i)
  if (e0 !== NONE || e1 !== NONE) return [entryPlayer(b, e0), entryPlayer(b, e1)]
  if (b.code === UK) {
    if (r === 0) return [named(b, 2 * i), named(b, 2 * i + 1)]
    // the final: the two semi-final winners
    if (r === roundCount(b) - 1) return [winnerOf(b, matchAt(b, r - 1, 0)), winnerOf(b, matchAt(b, r - 1, 1))]
    return [NONE, NONE]
  }
  if (r === 1) return [groupWinner(b, 2 * i), groupWinner(b, 2 * i + 1)]
  return [winnerOf(b, matchAt(b, r - 1, 2 * i)), winnerOf(b, matchAt(b, r - 1, 2 * i + 1))]
}

/**
 * A bye's player (a smaller field, Hanna, 13 Dec 2026): drawn against a bye, or in the UK Open's
 * round 1 against an empty slot once the draw is done; else -1.
 */
export function byeOf(b: B, m: number): number {
  if (!isRounds(b) || m < 0) return NONE
  const { r, i } = roundOf(b, m)
  if (b.code === SLAM && r === 0) return NONE
  const [e0, e1] = entries(b, r, i)
  if (e0 === BYE || e1 === BYE) return e0 === BYE && e1 === BYE ? NONE : entryPlayer(b, e0 === BYE ? e1 : e0)
  if (b.code === UK && r === 0 && b.go && e0 === NONE && e1 === NONE) {
    const x = named(b, 2 * i)
    const y = named(b, 2 * i + 1)
    return (x >= 0) !== (y >= 0) ? Math.max(x, y) : NONE
  }
  return NONE
}

/** Who goes through from a match: its real winner, or the player with a bye. */
export const winnerOf = (b: B, k: number): number => (k >= 0 && (b.res[k] ?? NONE) >= 0 ? b.res[k] : byeOf(b, k))

// ---------------------------------------------------------------- the draw of a round

/** A round whose draw is typed (or filled by Claude): the UK Open's rounds 2 to the semi-finals, the Grand Slam's last 16. */
export const drawable = (b: unknown, r: number) => isRounds(b) && (b.code === UK ? r >= 1 && r < ROUND_MATCHES.u.length - 1 : r === 1)

/** The players joining in a round (the UK Open): their slots. */
export const entrantSlots = (code: string, r: number): number[] => {
  const e = code === UK ? UK_ENTRANTS[r] : undefined
  return e ? Array.from({ length: e[1] }, (_, k) => e[0] + k) : []
}

/** The round a UK Open slot joins in. */
export const joinsIn = (slot: number) => UK_ENTRANTS.findIndex(([from, n]) => slot >= from && slot < from + n)

/**
 * What can still go into a round's draw: the players joining in it (named), who went through from the
 * round before (its winner, or "the winner of match …" while it isn't played), and a bye; never one
 * already in the round's draw. For the Grand Slam's last 16: the known group winners.
 */
export function drawOptions(b: Bracket, r: number): number[] {
  if (!drawable(b, r)) return []
  const used = new Set<number>()
  for (const e of b.rd?.[r] ?? []) {
    if (e === NONE || e === BYE) continue
    used.add(e)
    const p = entryPlayer(b, e)
    if (p >= 0) used.add(p)
  }
  const out: number[] = []
  if (b.code === UK) {
    for (const s of entrantSlots(UK, r)) if (b.names[s]) out.push(s)
    for (let k = 0; k < matchesIn(b, r - 1); k++) {
      const m = matchAt(b, r - 1, k)
      const w = winnerOf(b, m)
      out.push(w >= 0 ? w : b.size + m)
    }
    return [...out.filter((e) => !used.has(e)), BYE]
  }
  for (let g = 0; g < GROUPS; g++) {
    const w = groupWinner(b, g)
    if (w >= 0 && !used.has(w)) out.push(w)
  }
  return out
}

/** One side of a match in a round's draw set (or cleared with -1); never once the match has a result. */
export function setDrawEntry(b: Bracket, r: number, i: number, side: 0 | 1, e: number): Bracket {
  if (!drawable(b, r) || !Number.isInteger(i) || i < 0 || i >= matchesIn(b, r) || (side !== 0 && side !== 1)) return b
  const m = matchAt(b, r, i)
  if (b.res[m] >= 0) return b
  const now = entries(b, r, i)[side]
  if (e === now) return b
  if (e !== NONE && !drawOptions(b, r).includes(e)) return b
  // a bye against a bye is no match
  if (e === BYE && entries(b, r, i)[1 - side] === BYE) return b
  const rd = Array.from({ length: roundCount(b) }, (_, k) => [...(b.rd?.[k] ?? [])])
  if (!rd[r].length) rd[r] = Array(2 * matchesIn(b, r)).fill(NONE)
  rd[r][2 * i + side] = e
  if (rd[r].every((x) => x === NONE)) rd[r] = []
  return { ...b, rd }
}

/** The draw entry of one side, for the page: -1 (none yet), a bye, a slot or a match's winner. */
export const drawEntry = (b: Pick<Bracket, 'rd'>, r: number, i: number, side: 0 | 1) => b.rd?.[r]?.[2 * i + side] ?? NONE

/** A round's draw is in: every match of it has both players known or a bye. */
export function roundDrawn(b: Bracket, r: number): boolean {
  for (let i = 0; i < matchesIn(b, r); i++) {
    const m = matchAt(b, r, i)
    const [x, y] = roundPlayers(b, m)
    if ((x < 0 || y < 0) && byeOf(b, m) < 0) return false
  }
  return true
}

// ---------------------------------------------------------------- stats only from the last 32 (D-0139's budget)

/** Stats are kept for this round (always for a tree). */
export const statsRound = (b: Shaped, r: number) => !isRounds(b) || r >= (STATS_FROM[b.code] ?? 0)

// ---------------------------------------------------------------- the cleaner

const isInt = (v: unknown): v is number => Number.isInteger(v)

/** The draw rows that fit: per round [] or two entries per match, each a slot, the winner of a match of the round before, a bye or -1. */
export function cleanRd(raw: unknown, b: Pick<Bracket, 'code' | 'size'>): number[][] {
  const per = ROUND_MATCHES[b.code]
  const shaped = { code: b.code, size: b.size, rd: [] as number[][] }
  return per.map((n, r) => {
    const row = Array.isArray(raw) && Array.isArray(raw[r]) ? (raw[r] as unknown[]) : []
    if (!row.length || !drawable(shaped, r)) return []
    const prev = matchAt(shaped, r - 1, 0)
    const ok = (v: unknown) => isInt(v) && (v === NONE || v === BYE || (v >= 0 && v < b.size) || (b.code === UK && v >= b.size + prev && v < b.size + prev + matchesIn(shaped, r - 1)))
    // a player (or a match's winner) twice in one round: only the first stays (T-0217, the tester)
    const seen = new Set<number>()
    const out = Array.from({ length: 2 * n }, (_, k) => {
      const v = ok(row[k]) ? (row[k] as number) : NONE
      if (v === NONE || v === BYE) return v
      if (seen.has(v)) return NONE
      seen.add(v)
      return v
    })
    return out.every((x) => x === NONE) ? [] : out
  })
}

/** The group winners set: one slot of the group, or -1. */
export function cleanGw(raw: unknown, b: Pick<Bracket, 'code' | 'names'>): number[] | undefined {
  if (b.code !== SLAM || !Array.isArray(raw)) return undefined
  const gw = Array.from({ length: GROUPS }, (_, g) => (isInt(raw[g]) && groupSlots(g).includes(raw[g] as number) && b.names[raw[g] as number] ? (raw[g] as number) : NONE))
  return gw.some((x) => x >= 0) ? gw : undefined
}

/** The group-winner choices on tied picks, per person. */
export function cleanGt(raw: unknown, b: Pick<Bracket, 'code' | 'people'>): number[][] | undefined {
  if (b.code !== SLAM || !Array.isArray(raw)) return undefined
  const gt = Array.from({ length: b.people.length + 1 }, (_, p) =>
    Array.from({ length: GROUPS }, (_, g) => {
      const v = Array.isArray(raw[p]) ? raw[p][g] : NONE
      return isInt(v) && groupSlots(g).includes(v) ? v : NONE
    }),
  )
  return gt.some((row) => row.some((x) => x >= 0)) ? gt : undefined
}

/** the Dutch time now when it is still `today` there */
export const clockToday = (today: string) => {
  const c = dutchClock()
  return c.day === today ? c.time : undefined
}
