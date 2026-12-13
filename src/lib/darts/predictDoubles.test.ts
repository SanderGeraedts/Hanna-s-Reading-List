import { describe, expect, it } from 'vitest'
import { DOUBLES, DOUBLE_MAX, EMPTY_PREDICT, addDoubles, cleanPredict, doubleBit, doubleLabel, doublesOf, newBracket, resize, setName } from './predict'
import type { Bracket, Predict } from './predict'
import { describeBrackets, fillDoubles, keepsHerData } from './predictMcp'
import { demoPredict } from './predictDemo'

/** T-0210 (Hanna, 13 Dec 2026): the legs won per double in the tournament, which only ever go up. */

const TODAY = '2026-12-13'
const NOW = 1_800_000_000_000
const drawn = () => {
  const b = newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })
  return b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b] })
const counts = (o: Record<number, number>) => Array.from({ length: DOUBLES }, (_, i) => o[i] ?? null)

describe('the doubles in the bracket', () => {
  it('reads doubles the way they are written', () => {
    expect(['D20', 'd 16', '1', 'BULL', 'D25', 'DB', 'bull', 25, 20].map(doubleBit)).toEqual([19, 15, 0, 20, 20, 20, 20, 20, 19])
    expect(['D21', 'T20', '', 'S5', 0, 21].map(doubleBit)).toEqual([null, null, null, null, null, null])
    expect([0, 19, 20].map(doubleLabel)).toEqual(['D1', 'D20', 'Bull'])
  })

  it('per round, counts only go up, per double and for the round’s matches with data (at most the round’s matches)', () => {
    let b = addDoubles(drawn(), 0, counts({ 19: 5, 20: 1 }), 2)
    expect(doublesOf(b, 0)).toMatchObject({ used: [19, 20], legs: 6, matches: 2 })
    b = addDoubles(b, 0, counts({ 19: 3, 15: 4 }), 1)
    expect(doublesOf(b, 0).counts[19]).toBe(5)
    expect(doublesOf(b, 0).counts[15]).toBe(4)
    expect(doublesOf(b, 0).matches).toBe(2)
    expect(addDoubles(b, 0, counts({ 19: 5 }), 0)).toBe(b)
    // round 1 of an 8 draw has 4 matches
    expect(doublesOf(addDoubles(b, 0, [], 99), 0).matches).toBe(4)
    expect(addDoubles(b, 0, counts({ 1: DOUBLE_MAX + 1 }), 0)).toBe(b)
    expect(addDoubles(b, 0, counts({ 1: -1 }), 0)).toBe(b)
    expect(addDoubles(b, 3, counts({ 1: 1 }), 0)).toBe(b)
    // the semi-finals: the whole tournament is the sum of the rounds
    b = addDoubles(b, 1, counts({ 19: 2, 0: 1 }), 1)
    expect(doublesOf(b, 1)).toMatchObject({ used: [0, 19], legs: 3, matches: 1 })
    expect(doublesOf(b)).toMatchObject({ used: [0, 15, 19, 20], legs: 13, matches: 3 })
    expect(doublesOf(b).counts[19]).toBe(7)
  })

  it('the cleaner keeps 22 numbers per round in range, drops an empty one, and a new size clears them', () => {
    const b = addDoubles(drawn(), 1, counts({ 0: 2 }), 1)
    expect(b.dbl).toEqual([[], [2, ...Array(20).fill(0), 1], []])
    expect(of(b).open[0].dbl).toEqual(b.dbl)
    expect(of({ ...b, dbl: [[3, -1, 'x', ...Array(18).fill(0), 50]] as unknown as number[][] }).open[0].dbl).toEqual([[3, ...Array(20).fill(0), 4], [], []])
    expect(of({ ...b, dbl: [Array(22).fill(0)] }).open[0].dbl).toBeUndefined()
    // the flat form (never saved) is not read
    expect(of({ ...b, dbl: [3, 0, 1] as unknown as number[][] }).open[0].dbl).toBeUndefined()
    expect(of(drawn()).open[0].dbl).toBeUndefined()
    expect(resize(b, 16).dbl).toBeUndefined()
  })

  it('the demo has a few doubles in the rounds played, three still unused', () => {
    const b = demoPredict(TODAY).open[0]
    const d = doublesOf(b)
    expect(d.used).toHaveLength(18)
    expect(doublesOf(b, 0).legs).toBeGreaterThan(0)
    expect(d.legs).toBe(doublesOf(b, 0).legs + doublesOf(b, 1).legs + doublesOf(b, 2).legs)
  })
})

describe('set_doubles: per round, only goes up', () => {
  it('takes the round’s totals so far, keeps the larger per double, never lowers or clears', () => {
    const p = of(addDoubles(drawn(), 0, counts({ 19: 10, 15: 4 }), 3))
    const c = fillDoubles(p, 0, 1, { D20: 12, D16: 2, BULL: 1, T20: 4, D5: 'x' }, 2, TODAY, NOW)
    const d = doublesOf(c.predict.open[0], 0)
    expect(d.counts[19]).toBe(12)
    expect(d.counts[15]).toBe(4)
    expect(d.counts[20]).toBe(1)
    expect(d.matches).toBe(3)
    expect(c.done).toEqual([{ round: 'Quarter-finals', raised: ['D20 10 → 12', 'Bull 0 → 1'], legs: 17, matches_with_data: 3 }])
    expect(c.refused.map((r) => r.reason)).toEqual([
      'D16: already 4, kept (counts only go up)',
      'not a double: T20 (use D1 to D20 or BULL)',
      'D5: give the legs won on it as a whole number',
      'matches_with_data: already 3, kept (it only goes up)',
    ])
    // another round adds to the whole tournament
    const semi = fillDoubles(c.predict, 0, 'Semi-finals', { D20: 1 }, 1, TODAY, NOW + 1)
    expect(describeBrackets(semi.predict, TODAY)[0].doubles).toEqual({
      per_round: { 'Quarter-finals': { counts: { D16: 4, D20: 12, Bull: 1 }, matches_with_data: 3 }, 'Semi-finals': { counts: { D20: 1 }, matches_with_data: 1 } },
      counts: { D16: 4, D20: 13, Bull: 1 },
      legs: 18,
      matches_with_data: 4,
      matches_played: 0,
    })
  })

  it('the same totals again change nothing; bad input is a clear error', () => {
    const p = of(addDoubles(drawn(), 0, counts({ 19: 10 }), 3))
    expect(fillDoubles(p, 0, 1, { D20: 10 }, 3, TODAY, NOW).changed).toBe(false)
    expect(() => fillDoubles(p, 0, 1, ['D20'], 3, TODAY, NOW)).toThrow(/counts/)
    expect(() => fillDoubles(p, 0, 1, { D20: 11 }, -1, TODAY, NOW)).toThrow(/matches_with_data/)
    expect(() => fillDoubles(p, 0, 9, { D20: 11 }, 1, TODAY, NOW)).toThrow(/round/)
    expect(doublesOf(fillDoubles(p, 0, 1, { D3: 1 }, undefined, TODAY, NOW).predict.open[0], 0).matches).toBe(3)
  })

  it('the guarantee refuses a lowered count or fewer matches with data in any round', () => {
    const b = addDoubles(drawn(), 0, counts({ 19: 10 }), 3)
    const p = of(b)
    expect(keepsHerData(p, { ...p, open: [addDoubles(b, 1, counts({ 2: 1 }), 1)] }, TODAY)).toBeNull()
    const lower = b.dbl!.map((row) => [...row])
    lower[0][19] = 9
    expect(keepsHerData(p, { ...p, open: [{ ...b, dbl: lower }] }, TODAY)).toMatch(/doubles/)
    // moved to another round: the round's count went down
    expect(keepsHerData(p, { ...p, open: [{ ...b, dbl: [[], b.dbl![0], []] }] }, TODAY)).toMatch(/doubles/)
    expect(keepsHerData(p, { ...p, open: [{ ...b, dbl: undefined }] }, TODAY)).toMatch(/doubles/)
  })
})
