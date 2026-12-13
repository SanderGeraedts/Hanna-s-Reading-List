import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, cleanPredict, newBracket, setName, setResult, setStat, statsOf } from './predict'
import type { Bracket, Predict, StatKind } from './predict'
import { fillStats } from './predictMcp'
import { knockedOut, leaderboard } from './predictStats'
import { demoPredict } from './predictDemo'

/** T-0212 (Hanna, 13 Dec 2026): the players' tournament leaderboards from the per-match stats. */

const TODAY = '2026-12-13'
const NOW = 1_800_000_000_000
/** an 8-player draw: matches 0–3 round 1 (slot 2k v 2k+1), 4–5 semi-finals, 6 the final */
const drawn = () => {
  const b = newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })
  return b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b] })
const put = (b: Bracket, m: number, kind: StatKind, a: number | null, c: number | null) => setStat(setStat(b, m, kind, 0, a), m, kind, 1, c)
/** round 1 played, the first player of every match winning; Player 1 then wins semi-final 4 against Player 3 */
const played = () => {
  let b = [0, 1, 2, 3].reduce((x, m) => setResult(x, m, 2 * m, TODAY), drawn())
  return setResult(b, 4, 0, TODAY)
}

describe('the leaderboards', () => {
  it('Average: points ÷ darts × 3 over all matches, not a mean of the match averages', () => {
    let b = played()
    // Player 1: 300 points in 9 darts (100.0), then 1000 in 40 (75.0): exactly 1300 / 49 × 3 = 79.59, not the mean 87.5
    b = put(b, 0, 'pt', 300, 200)
    b = put(b, 0, 'd', 9, 9)
    b = put(b, 4, 'pt', 1000, 900)
    b = put(b, 4, 'd', 40, 36)
    // a match with points but no darts doesn't count
    b = put(b, 1, 'pt', 999, null)
    const rows = leaderboard(b, 'avg')
    // Player 3 (slot 2): 900 / 36 × 3 = 75; Player 2 (slot 1): 200 / 9 × 3 = 66.67
    expect(rows.map((r) => [r.slot, r.value.toFixed(2)])).toEqual([
      [0, '79.59'],
      [2, '75.00'],
      [1, '66.67'],
    ])
    expect(rows.find((r) => r.slot === 1)!.out).toBe(true)
    expect(rows.find((r) => r.slot === 0)!.out).toBe(false)
  })

  it('180s: added up; a tie goes to whoever reached it in an earlier match', () => {
    let b = played()
    b = put(b, 0, 't', 3, 4) // Player 2: 4 in match 0
    b = put(b, 1, 't', 4, 0) // Player 3: 4 in match 1
    b = put(b, 4, 't', 2, 1) // Player 1: 3 + 2 = 5; Player 3: 4 + 1 = 5, both in match 4
    const rows = leaderboard(b, 't')
    expect(rows.map((r) => [r.slot, r.value])).toEqual([
      [0, 5],
      [2, 5],
      [1, 4],
      [3, 0],
    ])
    // Player 1 and Player 3 both reached 5 in match 4: equal, so by draw slot
    expect(rows[0].at).toBe(4)
  })

  it('Checkout: hit ÷ tried over all matches, only with at least 10 tries', () => {
    let b = played()
    b = put(b, 0, 'ch', 3, 1)
    b = put(b, 0, 'tr', 6, 9)
    b = put(b, 4, 'ch', 3, 2)
    b = put(b, 4, 'tr', 6, 4)
    const rows = leaderboard(b, 'co')
    // Player 1: 6/12; Player 2: 1/9 (too few tries); Player 3: 2/4 (too few)
    expect(rows).toEqual([{ slot: 0, value: 0.5, hit: 6, tries: 12, out: false, at: 4 }])
  })

  it('Quickest: the quickest leg, then the most legs in 12 darts or fewer', () => {
    let b = played()
    b = put(b, 0, 'q', 11, 12)
    b = put(b, 0, 'q12', 1, 2)
    b = put(b, 1, 'q', 11, 15)
    b = put(b, 1, 'q12', 3, 0)
    b = put(b, 4, 'q', 13, 10)
    b = put(b, 4, 'q12', 2, 1)
    const rows = leaderboard(b, 'q')
    expect(rows.map((r) => [r.slot, r.value, r.count])).toEqual([
      [2, 10, 4],
      [0, 11, 3],
      [1, 12, 2],
      [3, 15, 0],
    ])
    // a quickest leg under 9 darts is not a leg
    expect(setStat(b, 0, 'q', 0, 8)).toBe(b)
  })

  it('knocked out: every player who lost a match with a result', () => {
    expect([...knockedOut(played())].sort()).toEqual([1, 2, 3, 5, 7])
    expect(leaderboard(drawn(), 'avg')).toEqual([])
  })

  it('the demo has all four boards, with a knocked-out player in them', () => {
    const b = demoPredict(TODAY).open[0]
    for (const tab of ['avg', 't', 'co', 'q'] as const) expect(leaderboard(b, tab).length).toBeGreaterThan(5)
    expect(leaderboard(b, 'avg').some((r) => r.out)).toBe(true)
  })
})

describe('set_stats fills the leaderboard values, only where empty', () => {
  it('points, darts, tries, quickest leg and legs in 12 or fewer for winner and loser; hers are kept', () => {
    // she typed the loser's (slot 1's) darts
    const b = setStat(played(), 0, 'd', 1, 60)
    const c = fillStats(
      of(b),
      0,
      [{ match: 0, winner_points: 1500, loser_points: 1300, winner_darts: 57, loser_darts: 61, winner_checkout_tries: 8, winner_quickest_leg: 11, loser_quickest_leg: 8, winner_legs_12_or_fewer: 2 }],
      TODAY,
      NOW,
    )
    const st = statsOf(c.predict.open[0], 0)
    expect(st.pt).toEqual([1500, 1300])
    expect(st.d).toEqual([57, 60])
    expect(st.tr).toEqual([8, null])
    expect(st.q).toEqual([11, null])
    expect(st.q12).toEqual([2, null])
    expect(c.refused.map((r) => r.reason)).toEqual(['loser_darts: already 60, kept', 'loser_quickest_leg: give a whole number from 9 to 99'])
    // base 36 at a fixed width, empty places as _ (D-0140)
    expect(c.predict.open[0].stats![0]).toMatch(/^[0-9a-z_]+$/)
  })
})

describe('ties', () => {
  it('the player who reached the value in an earlier match stays above', () => {
    const b0 = played()
    // Player 7 (slot 6) gets 4 in match 3; Player 1 (slot 0) gets 4 only in the semi-final (match 4): Player 7 reached it first
    let b = put(b0, 3, 't', 4, null)
    b = put(b, 4, 't', 4, null)
    expect(leaderboard(b, 't').map((r) => r.slot)).toEqual([6, 0])
  })
})

describe('one round or the whole tournament (Hanna, 13 Dec 2026)', () => {
  it('a round sums only its matches; knocked out still from every result', () => {
    let b = played()
    b = put(b, 0, 't', 3, 1)
    b = put(b, 4, 't', 2, 6)
    expect(leaderboard(b, 't', 0).map((r) => [r.slot, r.value])).toEqual([
      [0, 3],
      [1, 1],
    ])
    expect(leaderboard(b, 't', 1).map((r) => [r.slot, r.value, r.out])).toEqual([
      [2, 6, true],
      [0, 2, false],
    ])
    expect(leaderboard(b, 't').map((r) => [r.slot, r.value])).toEqual([
      [2, 6],
      [0, 5],
      [1, 1],
    ])
    expect(leaderboard(b, 't', 2)).toEqual([])
  })
})
