import { NONE, bracketRoundLabels, matchCount, matchesIn, playersOf, roundLabels, roundOf, scores, seedOf, shortName } from './predict'
import type { Bracket, Predict, ScoreLine } from './predict'
import { TOP32, top32Seed } from './top32'
import type { TopList } from './top32'
import { GROUPS, SLAM, UK, groupSettled, isRounds, pickedGroupWinner } from './rounds'
import { ET } from './tour'
import { tournamentOf } from './tournaments'

/**
 * The season table on Darts › 📊 Season (T-0245, Hanna's grill of 18 Dec 2026): every bracket of a
 * year, her right picks against Claude's, the right picks per round and the best upsets she called.
 * A point is a right pick, as in every bracket's Score (Hanna, 6 Dec 2026). Pure; read only from the
 * bracket data the app already keeps (open brackets whole, past ones their last 16 and score line).
 */

/** Claude's name among a bracket's people (the bracket MCP server plays as "Claude"). */
export const CLAUDE = 'Claude'

/** The rows of "Right per round", in playing order. */
export const STAGES = ['groups', 'early', 'l64', 'l32', 'l16', 'qf', 'sf', 'final'] as const
export type Stage = (typeof STAGES)[number]
export const STAGE_NAMES: Readonly<Record<Stage, string>> = {
  groups: 'Groups',
  early: 'Early rounds',
  l64: 'Last 64',
  l32: 'Last 32',
  l16: 'Last 16',
  qf: 'Quarter-finals',
  sf: 'Semi-finals',
  final: 'Final',
}

/** An unseeded player counts as seed 33 for an upset's gap. */
export const UNSEEDED = 33
export const MAX_UPSETS = 5

export interface Tally {
  ok: number
  of: number
}

export interface SeasonRow {
  /** `code:start` */
  id: string
  code: string
  start: string
  /** "Worlds" */
  name: string
  /** an open bracket (still on), not a past one */
  on: boolean
  hanna: Tally
  /** null: Claude didn't play in it */
  claude: Tally | null
  /** who had the most right picks; null without Claude or without a result */
  winner: 'hanna' | 'claude' | 'level' | null
}

export interface Upset {
  winner: string
  loser: string
  /** seeds, null unseeded */
  winnerSeed: number | null
  loserSeed: number | null
  gap: number
  stage: Stage
  /** "UK Open, Round 4 · last 64" */
  where: string
  /** Claude's pick: the same winner, the loser, or none (didn't play or no pick) */
  claude: 'same' | 'other' | null
  start: string
}

export interface SeasonTable {
  year: string
  rows: SeasonRow[]
  hanna: Tally
  /** Claude's totals: only the brackets he played */
  claude: Tally
  won: { hanna: number; claude: number; level: number }
  /** brackets of the season Claude didn't play in */
  noClaude: number
  /** only rows with a result */
  perRound: { stage: Stage; hanna: Tally; claude: Tally }[]
  upsets: Upset[]
}

type Shape = Pick<Bracket, 'size' | 'code'> & { rd?: number[][] }

/** Which row of "Right per round" a round counts in. */
export function stageOf(b: Shape, r: number): Stage {
  if (isRounds(b)) {
    if (b.code === SLAM && r === 0) return 'groups'
    if (b.code === UK && r < 3) return 'early'
  }
  if (b.code === ET && r === 0) return 'early'
  const n = isRounds(b) ? matchesIn(b, r) : matchesIn(b.size, r)
  return n === 1 ? 'final' : n === 2 ? 'sf' : n === 4 ? 'qf' : n === 8 ? 'l16' : n === 16 ? 'l32' : n === 32 ? 'l64' : 'early'
}

/** The year a bracket belongs to: the one it starts in (the Worlds from December counts for that year). */
export const seasonOfStart = (start: string) => start.slice(0, 4)

/** The open brackets that count: set up (the draw is in). */
const openOnes = (p: Predict) => p.open.filter((b) => b.go)

/** Every season with a bracket, newest first. */
export function seasonYears(p: Predict): string[] {
  const all = [...openOnes(p).map((b) => b.start), ...p.kept.map((k) => k.start)].map(seasonOfStart)
  return [...new Set(all)].sort((a, b) => b.localeCompare(a))
}

const claudeIn = (lines: readonly ScoreLine[]) => lines.findIndex((l, i) => i > 0 && l.n === CLAUDE)

const add = (t: Tally, ok: boolean) => {
  t.of++
  if (ok) t.ok++
}

const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name

/** The season's table for `year`; `nick` is her name in the score lines. */
export function seasonTable(p: Predict, nick: string, year: string, top: TopList = TOP32): SeasonTable {
  const rows: SeasonRow[] = []
  const hanna: Tally = { ok: 0, of: 0 }
  const claude: Tally = { ok: 0, of: 0 }
  const won = { hanna: 0, claude: 0, level: 0 }
  const per = new Map<Stage, { hanna: Tally; claude: Tally }>(STAGES.map((s) => [s, { hanna: { ok: 0, of: 0 }, claude: { ok: 0, of: 0 } }]))
  const upsets: Upset[] = []
  let noClaude = 0

  const row = (code: string, start: string, on: boolean, lines: readonly ScoreLine[]) => {
    const c = claudeIn(lines)
    const h = { ok: lines[0]?.ok ?? 0, of: lines[0]?.of ?? 0 }
    const cl = c > 0 ? { ok: lines[c].ok, of: lines[c].of } : null
    hanna.ok += h.ok
    hanna.of += h.of
    if (cl) {
      claude.ok += cl.ok
      claude.of += cl.of
    } else noClaude++
    let winner: SeasonRow['winner'] = null
    if (cl && h.of > 0) {
      winner = h.ok > cl.ok ? 'hanna' : cl.ok > h.ok ? 'claude' : 'level'
      won[winner]++
    }
    rows.push({ id: `${code}:${start}`, code, start, name: tournamentOf(code)?.short ?? 'Darts', on, hanna: h, claude: cl, winner })
    return c
  }

  // one match of a bracket: its round's tallies, and an upset when she called it
  const match = (o: {
    shape: Shape
    r: number
    res: number
    pick: number
    claudePick: number | null
    players: [number, number]
    name: (slot: number) => string
    seed: (slot: number) => number | null
    where: string
    start: string
  }) => {
    const stage = stageOf(o.shape, o.r)
    const t = per.get(stage)!
    add(t.hanna, o.pick === o.res)
    if (o.claudePick !== null) add(t.claude, o.claudePick === o.res)
    if (o.pick !== o.res) return
    const loser = o.players[0] === o.res ? o.players[1] : o.players[0]
    if (loser < 0) return
    const ws = o.seed(o.res)
    const ls = o.seed(loser)
    const gap = (ws ?? UNSEEDED) - (ls ?? UNSEEDED)
    if (gap <= 0) return
    upsets.push({
      winner: o.name(o.res),
      loser: o.name(loser),
      winnerSeed: ws,
      loserSeed: ls,
      gap,
      stage,
      where: o.where,
      claude: o.claudePick === null ? null : o.claudePick === o.res ? 'same' : o.claudePick === loser ? 'other' : null,
      start: o.start,
    })
  }

  for (const b of openOnes(p)) {
    if (seasonOfStart(b.start) !== year) continue
    const c = row(b.code, b.start, true, scores(b, nick))
    const labels = bracketRoundLabels(b)
    const short = tournamentOf(b.code)?.short ?? 'Darts'
    for (let m = 0; m < matchCount(b); m++) {
      const res = b.res[m] ?? NONE
      if (res < 0) continue
      const { r } = roundOf(b, m)
      match({
        shape: b,
        r,
        res,
        pick: b.picks[0]?.[m] ?? NONE,
        claudePick: c > 0 ? (b.picks[c]?.[m] ?? NONE) : null,
        players: playersOf(b, m),
        name: (s) => b.names[s] ?? '',
        seed: (s) => seedOf(b, s, top),
        where: `${short}, ${labels[r]}`,
        start: b.start,
      })
    }
    // the Grand Slam: a right group winner is one more right pick, in the Groups row
    if (isRounds(b) && b.code === SLAM)
      for (let g = 0; g < GROUPS; g++) {
        const real = groupSettled(b, g)
        if (real < 0) continue
        const t = per.get('groups')!
        add(t.hanna, pickedGroupWinner(b, 0, g) === real)
        if (c > 0) add(t.claude, pickedGroupWinner(b, c, g) === real)
      }
  }

  for (const k of p.kept) {
    if (seasonOfStart(k.start) !== year) continue
    const c = row(k.code, k.start, false, k.score)
    // past UK Opens and Grand Slams (and past brackets after two years) keep only their score
    if (!k.names || !k.res || !k.picks) continue
    const names = k.names
    const res = k.res
    const tree = { size: k.size, names, res }
    const labels = roundLabels(k.size)
    const short = tournamentOf(k.code)?.short ?? 'Darts'
    for (let m = 0; m < k.size - 1; m++) {
      if ((res[m] ?? NONE) < 0) continue
      const { r } = roundOf(k.size, m)
      match({
        shape: { size: k.size, code: '' },
        r,
        res: res[m],
        pick: k.picks[0]?.[m] ?? NONE,
        claudePick: c > 0 ? (k.picks[c]?.[m] ?? NONE) : null,
        players: playersOf(tree, m),
        name: (s) => names[s] ?? '',
        // seeds from the Order of Merit's top 32 (a past bracket keeps no seeds)
        seed: (s) => (names[s] ? top32Seed(names[s], top) : null),
        where: `${short}, ${labels[r]}`,
        start: k.start,
      })
    }
  }

  rows.sort((a, b) => b.start.localeCompare(a.start) || a.code.localeCompare(b.code))
  // biggest gap first; equal gaps the later round first, then the newer bracket
  upsets.sort((a, b) => b.gap - a.gap || STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage) || b.start.localeCompare(a.start))
  return {
    year,
    rows,
    hanna,
    claude,
    won,
    noClaude,
    perRound: STAGES.flatMap((stage) => {
      const t = per.get(stage)!
      return t.hanna.of > 0 || t.claude.of > 0 ? [{ stage, hanna: t.hanna, claude: t.claude }] : []
    }),
    upsets: upsets.slice(0, MAX_UPSETS),
  }
}

/** "62%"; nothing to count reads "—" (T-0245 review: never "0%" of nothing). */
export const percent = (t: Tally) => (t.of ? `${Math.round((100 * t.ok) / t.of)}%` : '—')

/** An upset's line: "K. Huybrechts beat 24 R. Cross · UK Open, Round 4 · last 64 · Claude had Cross". */
export function upsetLine(u: Upset): string {
  const seeded = (s: number | null, n: string) => (s ? `${s} ${shortName(n)}` : shortName(n))
  const claude = u.claude === 'same' ? ' · Claude had it too' : u.claude === 'other' ? ` · Claude had ${surname(u.loser)}` : ''
  return `${seeded(u.winnerSeed, u.winner)} beat ${seeded(u.loserSeed, u.loser)} · ${u.where}${claude}`
}
