import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, matchAt, matchCount, newBracket, roundOf, scores, setName, setPeople, setPick, setResult } from './predict'
import type { Bracket, KeptBracket, Predict } from './predict'
import { demoGrandSlam, demoUkOpen } from './roundsDemo'
import { GROUPS, groupSettled, pickedGroupWinner } from './rounds'
import { seasonTable, seasonYears, stageOf, upsetLine } from './bracketSeason'

/** T-0245: the season table's sums (Hanna v Claude, per bracket, per round, the upsets). */

const TODAY = '2026-12-19'

/** An open World Matchplay bracket of 8 with Claude: three quarter-finals played. */
function openTree(): Bracket {
  let b = newBracket('m', '2026-07-12', { hand: true, size: 8 })
  for (const [s, n] of ['Ann One', 'Bob Two', 'Cid Three', 'Dan Four', 'Eve Five', 'Fay Six', 'Gus Seven', 'Hal Eight'].entries()) b = setName(b, s, n)
  b = { ...setPeople(b, ['Claude']), go: 1, seeds: { '0': 1, '2': 4, '3': 5 } }
  // QF 1: unseeded Bob beats seed 1 Ann; Hanna right, Claude wrong
  b = setPick(setPick(b, 0, 0, 1), 1, 0, 0)
  // QF 2: seed 5 Dan beats seed 4 Cid; both right
  b = setPick(setPick(b, 0, 1, 3), 1, 1, 3)
  // QF 3: Eve beats Fay (both unseeded); Hanna wrong, Claude right
  b = setPick(setPick(b, 0, 2, 5), 1, 2, 4)
  b = setResult(setResult(setResult(b, 0, 1, TODAY), 1, 3, TODAY), 2, 4, TODAY)
  return b
}

/** A past Grand Prix bracket: its last 16 kept, one match played that Hanna and Claude both called. */
function pastTree(): KeptBracket {
  const names = ['Luke Littler', 'Nobody Special', ...Array.from({ length: 14 }, (_, i) => `Player ${i + 3}`)]
  const res = Array(15).fill(-1)
  res[0] = 1
  const pick = Array(15).fill(-1)
  pick[0] = 1
  return {
    code: 'g',
    start: '2026-10-05',
    size: 16,
    names,
    res,
    picks: [pick, [...pick]],
    score: [
      { n: 'Hanna', pt: 0, ok: 20, of: 30 },
      { n: 'Claude', pt: 0, ok: 25, of: 30 },
    ],
  }
}

/** An open World Masters bracket without Claude, one match played that Hanna called. */
function withoutClaude(): Bracket {
  let b = newBracket('a', '2026-02-01', { hand: true, size: 8 })
  for (let s = 0; s < 8; s++) b = setName(b, s, `Masters ${s + 1}`)
  b = { ...setPeople(b, ['Sander']), go: 1 }
  b = setPick(b, 0, 0, 0)
  return setResult(b, 0, 0, TODAY)
}

const predict = (open: Bracket[], kept: KeptBracket[] = []): Predict => ({ ...EMPTY_PREDICT, open, kept })

describe('the season table (T-0245)', () => {
  it('an open tree bracket: right picks, the bracket winner, the round and the upsets', () => {
    const t = seasonTable(predict([openTree()]), 'Hanna', '2026')
    expect(t.hanna).toEqual({ ok: 2, of: 3 })
    expect(t.claude).toEqual({ ok: 2, of: 3 })
    expect(t.won).toEqual({ hanna: 0, claude: 0, level: 1 })
    expect(t.rows).toHaveLength(1)
    expect(t.rows[0]).toMatchObject({ name: 'World Matchplay', on: true, winner: 'level' })
    expect(t.perRound).toEqual([{ stage: 'qf', hanna: { ok: 2, of: 3 }, claude: { ok: 2, of: 3 } }])
    // biggest gap first: unseeded (33) over seed 1, then seed 5 over seed 4; Eve over Fay (both unseeded) is none
    expect(t.upsets.map((u) => u.gap)).toEqual([32, 1])
    expect(upsetLine(t.upsets[0])).toBe('B. Two beat 1 A. One · World Matchplay, Quarter-finals · Claude had One')
    expect(upsetLine(t.upsets[1])).toBe('5 D. Four beat 4 C. Three · World Matchplay, Quarter-finals · Claude had it too')
  })

  it('a past bracket counts its score in the totals and only its last 16 per round, seeds from the top 32', () => {
    const t = seasonTable(predict([openTree()], [pastTree()]), 'Hanna', '2026')
    expect(t.hanna).toEqual({ ok: 22, of: 33 })
    expect(t.claude).toEqual({ ok: 27, of: 33 })
    expect(t.won).toEqual({ hanna: 0, claude: 1, level: 1 })
    // newest first: the Grand Prix (October) before the Matchplay (July)
    expect(t.rows.map((r) => [r.name, r.on, r.winner])).toEqual([
      ['Grand Prix', false, 'claude'],
      ['World Matchplay', true, 'level'],
    ])
    expect(t.perRound).toEqual([
      { stage: 'l16', hanna: { ok: 1, of: 1 }, claude: { ok: 1, of: 1 } },
      { stage: 'qf', hanna: { ok: 2, of: 3 }, claude: { ok: 2, of: 3 } },
    ])
    // Littler is the top 32's number 1: unseeded over 1 is a gap of 32; the later round (the quarter-final) first
    expect(t.upsets[0].where).toBe('World Matchplay, Quarter-finals')
    expect(t.upsets[1]).toMatchObject({ loser: 'Luke Littler', loserSeed: 1, gap: 32, stage: 'l16', claude: 'same' })
  })

  it('a bracket without Claude: "—" in its row, not in his totals, counted as one he did not play', () => {
    const t = seasonTable(predict([openTree(), withoutClaude()]), 'Hanna', '2026')
    expect(t.noClaude).toBe(1)
    expect(t.hanna).toEqual({ ok: 3, of: 4 })
    expect(t.claude).toEqual({ ok: 2, of: 3 })
    expect(t.rows.find((r) => r.code === 'a')).toMatchObject({ claude: null, winner: null })
    expect(t.won).toEqual({ hanna: 0, claude: 0, level: 1 })
  })

  it('a UK Open: rounds 1 to 3 are early rounds, round 4 the last 64; the per-round rows add up to the totals', () => {
    let b = demoUkOpen(TODAY).open[0]
    b = setPeople(b, ['Claude', 'Mum'])
    expect([0, 1, 2, 3, 4, 8].map((r) => stageOf(b, r))).toEqual(['early', 'early', 'early', 'l64', 'l32', 'final'])
    const t = seasonTable(predict([b]), 'Hanna', '2026')
    const lines = scores(b, 'Hanna')
    expect(t.hanna).toEqual({ ok: lines[0].ok, of: lines[0].of })
    expect(t.claude).toEqual({ ok: lines[1].ok, of: lines[1].of })
    expect(t.perRound.map((x) => x.stage)).toEqual(['early', 'l64'])
    const sum = (k: 'hanna' | 'claude', f: 'ok' | 'of') => t.perRound.reduce((a, x) => a + x[k][f], 0)
    expect([sum('hanna', 'ok'), sum('hanna', 'of')]).toEqual([t.hanna.ok, t.hanna.of])
    expect([sum('claude', 'ok'), sum('claude', 'of')]).toEqual([t.claude.ok, t.claude.of])
    // played early-round matches: 96 of rounds 1-3 minus byes, 12 of round 4
    let early = 0
    for (let m = 0; m < matchCount(b); m++) if (b.res[m] >= 0 && roundOf(b, m).r < 3) early++
    expect(t.perRound[0].hanna.of).toBe(early)
    expect(t.perRound[1].hanna.of).toBe(12)
  })

  it('a Grand Slam: the group games and the settled group winners count in the Groups row', () => {
    let b = demoGrandSlam(TODAY).open[0]
    b = setPeople(b, ['Claude', 'Mum'])
    const t = seasonTable(predict([b]), 'Hanna', '2026')
    let games = 0
    let gamesRight = 0
    for (let m = 0; m < 48; m++)
      if (b.res[m] >= 0) {
        games++
        if (b.picks[0][m] === b.res[m]) gamesRight++
      }
    let groups = 0
    let groupsRight = 0
    for (let g = 0; g < GROUPS; g++) {
      const real = groupSettled(b, g)
      if (real < 0) continue
      groups++
      if (pickedGroupWinner(b, 0, g) === real) groupsRight++
    }
    expect(groups).toBeGreaterThan(0)
    expect(t.perRound[0]).toMatchObject({ stage: 'groups', hanna: { ok: gamesRight + groupsRight, of: games + groups } })
    expect(t.hanna).toEqual({ ok: scores(b, 'Hanna')[0].ok, of: scores(b, 'Hanna')[0].of })
    // the last 16 counts as the last 16 (the knockout's first round)
    expect(stageOf(b, 1)).toBe('l16')
    expect(matchAt(b, 1, 0)).toBe(48)
  })

  it('a past UK Open keeps only its score: in the totals, not per round', () => {
    const kept: KeptBracket = { code: 'u', start: '2026-03-06', size: 16, score: [{ n: 'Hanna', pt: 0, ok: 90, of: 150 }, { n: 'Claude', pt: 0, ok: 95, of: 150 }] }
    const t = seasonTable(predict([], [kept]), 'Hanna', '2026')
    expect(t.hanna).toEqual({ ok: 90, of: 150 })
    expect(t.perRound).toEqual([])
    expect(t.won.claude).toBe(1)
  })

  it('a bracket belongs to the year it starts in; seasons newest first; an empty season is empty', () => {
    const worlds = { ...newBracket('w', '2026-12-11', { hand: true }), go: 1 as const }
    const old: KeptBracket = { ...pastTree(), start: '2025-10-06' }
    const p = predict([worlds], [old])
    expect(seasonYears(p)).toEqual(['2026', '2025'])
    expect(seasonTable(p, 'Hanna', '2026').rows.map((r) => r.name)).toEqual(['Worlds'])
    const none = seasonTable(p, 'Hanna', '2024')
    expect(none.rows).toEqual([])
    expect(none.hanna).toEqual({ ok: 0, of: 0 })
    expect(none.upsets).toEqual([])
    // a bracket not set up yet doesn't count
    expect(seasonYears(predict([newBracket('w', '2027-12-10', { hand: true })]))).toEqual([])
  })
})
