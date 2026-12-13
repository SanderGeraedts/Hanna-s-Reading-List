import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, FISH_MAX, addBigFish, cleanPredict, newBracket, resize, setName, setResult, setStat, statsOf } from './predict'
import type { Bracket, Predict, StatKind } from './predict'
import { addFish, fillStats, keepsHerData } from './predictMcp'
import { aheadOfPace, comebackLine, comebacks, highestCheckouts, leaderboard, progressText, statsSummary, tournamentTotal } from './predictStats'
import { demoPredict } from './predictDemo'

/** T-0214 (records progress and who threw them) and T-0216 (highest checkouts, first 9, comebacks), Hanna, 13 Dec 2026. */

const TODAY = '2026-12-13'
const NOW = 1_800_000_000_000
const drawn = () => {
  const b = newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })
  return b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b] })
const put = (b: Bracket, m: number, kind: StatKind, a: number | null, c: number | null) => setStat(setStat(b, m, kind, 0, a), m, kind, 1, c)
/** round 1 played, the first player of every match winning, but Player 4 beats Player 3 in match 1 */
const played = () => [0, 1, 2, 3].reduce((x, m) => setResult(x, m, m === 1 ? 3 : 2 * m, TODAY), drawn())

describe('records progress (T-0214)', () => {
  it('the pace marker is the record × matches played ÷ all matches; green at or past it', () => {
    let b = played()
    b = put(put(b, 0, 't', 10, 4), 1, 't', 6, 0)
    const t = tournamentTotal(b, 't', { t: [70, '2024/25'] })
    // 20 in 2 of 7 matches: the record's pace by now is 70 × 2 ÷ 7 = 20
    expect(t.pace).toBe(20)
    expect(aheadOfPace(t)).toBe(true)
    expect(progressText(t)).toBe('20 of record 70 · expected 20 by now')
    expect(aheadOfPace(tournamentTotal(b, 't', { t: [71, '2024/25'] }))).toBe(true)
    expect(aheadOfPace(tournamentTotal(b, 't', { t: [80, '2024/25'] }))).toBe(false)
    expect(progressText(tournamentTotal(b, 't'))).toBe('20 · no record yet')
    expect(statsSummary(b)).toBe('4 matches · 20 180s')
  })

  it('big fishes are kept by draw slots, once each, at most FISH_MAX, cleaned, cleared by a new size', () => {
    let b = played()
    b = addBigFish(b, 0, 1, 0)
    expect(addBigFish(b, 0, 1, 0)).toBe(b)
    expect(addBigFish(b, 0, 0, 0)).toBe(b)
    expect(addBigFish(b, 0, 1, 9)).toBe(b)
    expect(b.fish).toEqual([[0, 1, 0]])
    let full = b
    for (let k = 0; k < FISH_MAX + 5; k++) full = { ...full, fish: [...(full.fish ?? []), [k % 8, (k + 1) % 8, k % 3]] }
    const c = cleanPredict(of(full)).open[0].fish!
    expect(c.length).toBeLessThanOrEqual(FISH_MAX)
    expect(new Set(c.map((x) => x.join())).size).toBe(c.length)
    expect(cleanPredict(of({ ...b, fish: [[0, 1, 0], ['x'], [0, 99, 0]] as number[][] })).open[0].fish).toEqual([[0, 1, 0]])
    expect(resize(b, 16).fish).toBeUndefined()
  })

  it('add_big_fish adds by name or slot, ignores the same one, and the guarantee refuses a removed one', () => {
    const p = of(played())
    const c = addFish(p, 0, 'Player 1', 'player 2', 1, TODAY, NOW)
    expect(c.predict.open[0].fish).toEqual([[0, 1, 0]])
    const again = addFish(c.predict, 0, 0, 1, 'Quarter-finals', TODAY, NOW)
    expect(again.changed).toBe(false)
    expect(again.refused[0].reason).toContain('already there')
    expect(() => addFish(p, 0, 'Nobody', 'Player 2', 1, TODAY, NOW)).toThrow()
    expect(keepsHerData(c.predict, { ...c.predict, open: [{ ...c.predict.open[0], fish: [] }] }, TODAY)).toBe('a big fish')
  })
})

describe('highest checkouts, first 9 and comebacks (T-0216)', () => {
  it('the new stats are stored compactly and filled add-only through set_stats', () => {
    const b = put(played(), 0, 'hc', 170, 2)
    expect(statsOf(b, 0).hc).toEqual([170, 2])
    expect(setStat(b, 0, 'hc', 0, 171)).toBe(b)
    expect(setStat(b, 0, 'hc', 0, 1)).toBe(b)
    const c = fillStats(
      of(b),
      0,
      [{ match: 1, winner_highest_checkout: 121, winner_first9_points: 1000, winner_first9_darts: 45, winner_sets: 3, loser_sets: 2, winner_sets_when_most_behind: 1, loser_sets_when_most_behind: 2, winner_deciding_set_legs_when_most_behind: 0, loser_deciding_set_legs_when_most_behind: 2 }, { match: 0, winner_highest_checkout: 100 }],
      TODAY,
      NOW,
    )
    const st = statsOf(c.predict.open[0], 1)
    // Player 4 (slot 3, the match's second player) won match 1
    expect(st.hc).toEqual([null, 121])
    expect(st.f9).toEqual([null, 1000])
    expect(st.ss).toEqual([2, 3])
    expect(st.cbs).toEqual([2, 1])
    expect(st.cbl).toEqual([2, 0])
    expect(c.refused.map((r) => r.reason)).toEqual(['winner_highest_checkout: already 170, kept'])
  })

  it('highest checkouts: highest first, a tie the earlier match first, per round or the whole tournament', () => {
    let b = put(put(played(), 0, 'hc', 121, 40), 2, 'hc', 121, 170)
    b = setResult(b, 4, 0, TODAY)
    b = put(b, 4, 'hc', 96, null)
    expect(highestCheckouts(b, null).map((l) => [l.value, l.slot, l.match])).toEqual([[170, 5, 2], [121, 0, 0], [121, 4, 2], [96, 0, 4], [40, 1, 0]])
    expect(highestCheckouts(b, 1).map((l) => l.value)).toEqual([96])
  })

  it('the first-9 average: points ÷ darts × 3 over all legs, only from 5 legs', () => {
    let b = put(played(), 0, 'f9', 1200, 500)
    b = put(b, 0, 'f9d', 36, 18) // 4 legs and 2 legs
    expect(leaderboard(b, 'f9')).toEqual([])
    b = setResult(b, 4, 0, TODAY)
    b = put(b, 4, 'f9', 300, null)
    b = put(b, 4, 'f9d', 9, null)
    const [top] = leaderboard(b, 'f9')
    expect(top.slot).toBe(0)
    expect(top.value).toBeCloseTo(((1200 + 300) / 45) * 3)
    expect(top.count).toBe(5)
    expect(leaderboard(b, 'f9', 0)).toEqual([])
  })

  it('comebacks: from behind in sets, or 2+ legs down in the deciding set; the biggest first', () => {
    let b = played()
    // match 1: Player 4 beat Player 3 3-2 from 1-2 down
    b = put(put(b, 1, 'ss', 2, 3), 1, 'cbs', 2, 1)
    // match 2: Player 5 beat Player 6 3-2 from 0-2 down, and from 0-2 down in the deciding set
    b = put(put(put(b, 2, 'ss', 3, 2), 2, 'cbs', 0, 2), 2, 'cbl', 0, 2)
    // match 3: only from 1-2 down in the deciding set (not 2 behind): no comeback; match 0: only the legs
    b = put(b, 3, 'cbl', 1, 2)
    b = put(b, 0, 'cbl', 0, 3)
    const list = comebacks(b)
    expect(list.map((x) => x.match)).toEqual([2, 1, 0])
    expect(comebackLine(b, list[0])).toBe('Player 5 beat Player 6 3-2 from 0-2 down, and from 0-2 down in the deciding set')
    expect(comebackLine(b, list[1])).toBe('Player 4 beat Player 3 3-2 from 1-2 down')
    expect(comebackLine(b, list[2])).toBe('Player 1 beat Player 2 from 0-3 down in the deciding set')
  })

  it('the demo has highest checkouts, a first-9 board, comebacks and big fishes', () => {
    const b = demoPredict('2026-12-13').open[0]
    expect(highestCheckouts(b, null).length).toBeGreaterThan(5)
    expect(leaderboard(b, 'f9').length).toBeGreaterThan(5)
    expect(comebacks(b).length).toBeGreaterThan(2)
    expect(b.fish?.length).toBeGreaterThan(1)
  })
})
