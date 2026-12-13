import { describe, expect, it } from 'vitest'
import {
  EMPTY_PREDICT,
  LEG_COUNT_MAX,
  NINE_MAX,
  addLegDarts,
  addNineDarter,
  cleanPredict,
  legPlace,
  newBracket,
  recordsOf,
  resize,
  roundLegs,
  setName,
  setRecord,
  setResult,
} from './predict'
import type { Bracket, Predict } from './predict'
import { addNine, describeBrackets, fillLegDarts, fillRecords, keepsHerData } from './predictMcp'
import { dartsPerLeg, legBars, legsIn, nineWatch, quickestLegs } from './predictStats'
import { demoPredict } from './predictDemo'

/** T-0211 (Hanna, 13 Dec 2026): darts per leg per round, the 9-darters and their record; all only ever added to. */

const TODAY = '2026-12-13'
const NOW = 1_800_000_000_000
/** an 8-player draw: rounds 0 (4 matches), 1 (semi-finals), 2 (final) */
const drawn = () => {
  const b = newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })
  return b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b] })
/** counts by number of darts → by place */
const at = (o: Record<number, number>) => {
  const v: (number | null)[] = Array(32).fill(null)
  for (const [d, c] of Object.entries(o)) v[legPlace(Number(d))!] = c
  return v
}

describe('darts per leg', () => {
  it('per round, each count only going up; 40 and over share the last place', () => {
    expect([9, 15, 40, 55, 8, 9.5].map(legPlace)).toEqual([0, 6, 31, 31, null, null])
    let b = addLegDarts(drawn(), 0, at({ 11: 3, 15: 10 }))
    expect(b.legs).toEqual([[0, 0, 3, 0, 0, 0, 10], [], []])
    b = addLegDarts(b, 0, at({ 11: 2, 12: 4 }))
    expect(roundLegs(b, 0).slice(0, 7)).toEqual([0, 0, 3, 4, 0, 0, 10])
    expect(addLegDarts(b, 0, at({ 11: 3 }))).toBe(b)
    expect(addLegDarts(b, 3, at({ 11: 3 }))).toBe(b)
    expect(addLegDarts(b, 0, at({ 11: LEG_COUNT_MAX + 1 }))).toBe(b)
    b = addLegDarts(b, 1, at({ 10: 1, 14: 2 }))
    expect(legsIn(b, null).slice(0, 7)).toEqual([0, 1, 3, 4, 0, 2, 10])
    expect(legsIn(b, 1).slice(0, 7)).toEqual([0, 1, 0, 0, 0, 2, 0])
  })

  it('the cleaner keeps counts in range per round and drops an empty list; a new size clears them', () => {
    const b = addLegDarts(drawn(), 2, at({ 9: 1 }))
    expect(of(b).open[0].legs).toEqual([[], [], [1]])
    expect(of({ ...b, legs: [[1, -1, 'x', 5000, 2], 'no', [0]] as unknown as number[][] }).open[0].legs).toEqual([[1, 0, 0, 0, 2], [], []])
    expect(of({ ...b, legs: [[0, 0]] }).open[0].legs).toBeUndefined()
    expect(resize(b, 16).legs).toBeUndefined()
  })

  it('the quickest five, the bars from fewest to most darts (gaps kept) and the average', () => {
    const hist = legsIn(addLegDarts(drawn(), 0, at({ 10: 1, 11: 8, 12: 12, 13: 24, 14: 29, 15: 30, 18: 2 })), null)
    expect(quickestLegs(hist).map((x) => [x.darts, x.legs])).toEqual([
      [10, 1],
      [11, 8],
      [12, 12],
      [13, 24],
      [14, 29],
    ])
    const bars = legBars(hist)
    expect(bars.map((x) => x.darts)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18])
    expect(bars[6].legs).toBe(0)
    expect(dartsPerLeg(hist)!.toFixed(1)).toBe('13.6')
    expect(dartsPerLeg(legsIn(drawn(), null))).toBeNull()
    expect(legBars(at({ 40: 1 }).map((x) => x ?? 0))).toEqual([{ darts: 40, legs: 1, more: true }])
  })
})

describe('9-darters', () => {
  it('added once each, by slots of the draw, at most a dozen', () => {
    let b = addNineDarter(drawn(), 0, 1, 0)
    expect(b.nine).toEqual([[0, 1, 0]])
    expect(addNineDarter(b, 0, 1, 0)).toBe(b)
    expect(addNineDarter(b, 0, 0, 0)).toBe(b)
    expect(addNineDarter(b, 0, 9, 0)).toBe(b)
    expect(addNineDarter(b, 0, 1, 3)).toBe(b)
    b = addNineDarter(b, 2, 3, 0)
    expect(b.nine).toHaveLength(2)
    let full = drawn()
    for (let k = 0; k < NINE_MAX + 2; k++) full = addNineDarter(full, k % 8, (k + 1) % 8, Math.floor(k / 8))
    expect(full.nine).toHaveLength(NINE_MAX)
    expect(of({ ...b, nine: [[0, 1, 0], [0, 1, 0], [5, 5, 0], [1, 2, 7], 'x'] as unknown as number[][] }).open[0].nine).toEqual([[0, 1, 0]])
  })

  it('the watch: on track by the matches played, like the 180s', () => {
    let b = setResult(setResult(drawn(), 0, 0, TODAY), 1, 2, TODAY)
    // none in 2 of 7 matches: heading for 0, behind a record of 1
    expect(nineWatch(b, { n: [1, '2023/24'] })).toEqual({ total: 0, matches: 2, expected: 0, record: [1, '2023/24'], onTrack: false, pace: 0 })
    b = addNineDarter(b, 0, 1, 0)
    // one in 2 of 7: heading for 4 (3.5 rounded), above the record
    expect(nineWatch(b, { n: [3, '2023/24'] })).toMatchObject({ total: 1, expected: 4, onTrack: true })
    expect(nineWatch(drawn())).toMatchObject({ total: 0, matches: 0, expected: null, onTrack: false })
  })

  it('the demo has one, and darts per leg', () => {
    const p = demoPredict(TODAY)
    expect(p.open[0].nine).toHaveLength(1)
    expect(legsIn(p.open[0], null).some(Boolean)).toBe(true)
    expect(recordsOf(p, 'w').n).toEqual([2, '2022/23'])
  })
})

describe('the MCP tools only add', () => {
  it('set_leg_darts: the round’s totals, each count keeping the larger, never lowering', () => {
    const p = of(addLegDarts(drawn(), 0, at({ 12: 5 })))
    const c = fillLegDarts(p, 0, 1, { '12': 7, '11': 2, '45': 1, '8': 1, '13': 'x' }, TODAY, NOW)
    expect(roundLegs(c.predict.open[0], 0).slice(2, 5)).toEqual([2, 7, 0])
    expect(roundLegs(c.predict.open[0], 0)[31]).toBe(1)
    expect(c.done).toEqual([{ round: 'Quarter-finals', raised: ['11 darts 0 → 2', '12 darts 5 → 7', '40 darts 0 → 1'] }])
    expect(c.refused.map((r) => r.reason)).toEqual(['8: not a number of darts (9 or more)', '13: give the legs as a whole number up to 999'])
    const lower = fillLegDarts(c.predict, 0, 'Quarter-finals', { '12': 3 }, TODAY, NOW + 1)
    expect(lower.changed).toBe(false)
    expect(lower.refused).toEqual([{ reason: '12 darts: already 7, kept (counts only go up)' }])
    expect(() => fillLegDarts(p, 0, 9, {}, TODAY, NOW)).toThrow(/round/)
    expect(() => fillLegDarts(p, 0, 1, [1], TODAY, NOW)).toThrow(/counts/)
    expect(describeBrackets(c.predict, TODAY)[0].legs.darts_per_leg).toEqual({ 'Quarter-finals': { '11': 2, '12': 7, '40': 1 } })
  })

  it('add_nine_darter: by name or slot; the same one again is ignored', () => {
    const p = of(drawn())
    const c = addNine(p, 0, 'Player 3', 'p. 4', 'Quarter-finals', TODAY, NOW)
    expect(c.done).toEqual([{ player: 'Player 3', opponent: 'Player 4', round: 'Quarter-finals' }])
    expect(c.predict.open[0].nine).toEqual([[2, 3, 0]])
    const again = addNine(c.predict, 0, 2, 3, 1, TODAY, NOW + 1)
    expect(again.changed).toBe(false)
    expect(again.refused[0].reason).toMatch(/already there/)
    expect(() => addNine(p, 0, 'Nobody', 'Player 4', 1, TODAY, NOW)).toThrow(/player/)
    expect(() => addNine(p, 0, 'Player 4', 'Player 4', 1, TODAY, NOW)).toThrow(/opponent/)
    expect(describeBrackets(c.predict, TODAY)[0].legs.nine_darters).toEqual([{ player: 'Player 3', opponent: 'Player 4', round: 'Quarter-finals' }])
  })

  it('set_records takes the 9-darter record, only when not set', () => {
    const c = fillRecords(of(drawn()), [{ tournament: 'w', stat: 'nine_darters', count: 2, edition: '2022/23' }], TODAY, NOW)
    expect(recordsOf(c.predict, 'w').n).toEqual([2, '2022/23'])
    expect(describeBrackets(c.predict, TODAY)[0].records.most_nine_darters).toEqual({ count: 2, edition: '2022/23' })
    expect(fillRecords(c.predict, [{ tournament: 'w', stat: 'nine_darters', count: 3, edition: '2024/25' }], TODAY, NOW + 1).changed).toBe(false)
  })

  it('the guarantee refuses a lowered leg count, a removed 9-darter or a changed record', () => {
    const b = addNineDarter(addLegDarts(drawn(), 0, at({ 12: 5 })), 0, 1, 0)
    const p = setRecord(of(b), 'w', 'n', [2, '2022/23'])
    const open = (x: Bracket) => ({ ...p, open: [x] })
    expect(keepsHerData(p, open(addNineDarter(addLegDarts(b, 1, at({ 9: 1 })), 2, 3, 0)), TODAY)).toBeNull()
    expect(keepsHerData(p, open({ ...b, legs: [[0, 0, 0, 4]] }), TODAY)).toMatch(/darts per leg/)
    expect(keepsHerData(p, open({ ...b, nine: undefined }), TODAY)).toMatch(/9-darter/)
    expect(keepsHerData(p, setRecord(p, 'w', 'n', [3, '2022/23']), TODAY)).toMatch(/record/)
  })
})
