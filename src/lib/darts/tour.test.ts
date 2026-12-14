import { describe, expect, it } from 'vitest'
import {
  AVG_MAX,
  CHECKOUT_MAX,
  COUNT_MAX,
  DARTS_MAX,
  DOUBLE_MAX,
  EMPTY_PREDICT,
  FIRST9_DARTS_MAX,
  FISH_MAX,
  LEG_COUNT_MAX,
  LEG_DARTS_TOP,
  LEG_MAX,
  NICK_LEN,
  NINE_MAX,
  NONE,
  PCT_MAX,
  POINTS_MAX,
  PREDICT_BUDGET,
  SETS_MAX,
  TRIES_MAX,
  addBigFish,
  addDoubles,
  addLegDarts,
  addNineDarter,
  bracketOn,
  bracketsOn,
  cleanPredict,
  known,
  matchAt,
  matchCount,
  newBracket,
  playersOf,
  predictBytes,
  scores,
  seedOf,
  setMatchDay,
  setMatchSession,
  setName,
  setNickname,
  setPeople,
  setPick,
  setResult,
  setStat,
  tidyPredict,
  windowLabel,
} from './predict'
import type { Bracket, Predict, StatKind } from './predict'
import { ET, EVENTS_MAX, PC, RACE_MAX, addEvents, cleanTour, encodeEvent, eventLine, eventsOf, isBye, parseEvent, parseRace, seasonTotals, setRace, tourWindows } from './tour'
import type { TourEvent } from './tour'

const TODAY = '2026-09-13'
const long = (i: number) => `${i}`.padStart(30, 'x')
const MAX: Record<StatKind, number> = { avg: AVG_MAX, t: COUNT_MAX, f: COUNT_MAX, co: PCT_MAX, ch: COUNT_MAX, pt: POINTS_MAX, d: DARTS_MAX, tr: TRIES_MAX, q: LEG_MAX, q12: COUNT_MAX, hc: CHECKOUT_MAX, f9: POINTS_MAX, f9d: FIRST9_DARTS_MAX, ss: SETS_MAX, cbs: SETS_MAX, cbl: SETS_MAX }

/** a full season's worst case: every event with every field at its longest */
function fullSeason(code: typeof ET | typeof PC, year: number): TourEvent[] {
  return Array.from({ length: EVENTS_MAX[code] }, (_, k) => ({
    n: k + 1,
    name: 'n'.repeat(30),
    start: `${year}-03-0${(k % 9) + 1}`,
    end: `${year}-03-0${(k % 9) + 1}`,
    winner: long(k),
    runnerUp: long(k + 100),
    score: [99, 99],
    hc: [170, long(k + 200)],
    t: 9999,
    avg: [1800, long(k + 300)],
  }))
}

function fullTour(year: number) {
  let t = addEvents(undefined, ET, year, fullSeason(ET, year))
  t = addEvents(t, PC, year, fullSeason(PC, year))
  t = setRace(t, ET, year, `${year}-09-01`, Array.from({ length: RACE_MAX[ET] }, (_, i) => ({ name: long(i), money: 9_999_999, titles: 99 })))
  t = setRace(t, PC, year, `${year}-09-01`, Array.from({ length: RACE_MAX[PC] }, (_, i) => ({ name: long(i), money: 9_999_999, titles: 99 })))
  return t
}

/** a European Tour event with every value at its most, as the worst-case test does for the Worlds (D-0139) */
function fullEt(): Bracket {
  let b = newBracket(ET, '2026-09-11', { end: '2026-09-13' })
  b = setPeople(b, ['A'.repeat(30), 'B'.repeat(30), 'C'.repeat(30)])
  for (let s = 0; s < 64; s++) b = setName(b, s, long(s))
  b = { ...b, go: 1 }
  for (let m = 0; m < matchCount(64); m++) {
    if (isBye(b, m)) continue
    for (let who = 0; who < 4; who++) b = setPick(b, who, m, playersOf(b, m)[who % 2])
    b = setMatchSession(setMatchDay(b, m, '2026-09-12'), m, 'e')
    b = setResult(b, m, playersOf(b, m)[1], TODAY)
    for (const side of [0, 1] as const) for (const k of Object.keys(MAX) as StatKind[]) b = setStat(b, m, k, side, MAX[k])
  }
  for (let r = 0; r < 6; r++) b = addDoubles(b, r, Array(21).fill(DOUBLE_MAX), 32)
  for (let r = 0; r < 6; r++) b = addLegDarts(b, r, Array(LEG_DARTS_TOP - 8).fill(LEG_COUNT_MAX))
  for (let k = 0; k < NINE_MAX; k++) b = addNineDarter(b, 2 + 4 * (k % 16), 3, 0)
  for (let s = 0; s < 64; s++) b = setNickname(b, s, 'n'.repeat(NICK_LEN))
  for (let k = 0; k < FISH_MAX; k++) b = addBigFish(b, 2 + 4 * (k % 16), 3, 0)
  return b
}

describe('the size budget (T-0218, D-0139)', () => {
  it('a full year of short lines for both series, both races full, plus one full European Tour event with every value at its most stays under 31 kB, untouched by the cleaner', () => {
    const et = fullEt()
    const p: Predict = { ...EMPTY_PREDICT, at: 1, open: [et], tour: fullTour(2026) }
    const c = cleanPredict(p)
    expect(c.open[0]).toEqual(et)
    expect(c.tour).toEqual(p.tour)
    expect(eventsOf(c.tour!.y)).toHaveLength(EVENTS_MAX[PC])
    expect(parseRace(c.tour!.y)).toHaveLength(RACE_MAX[PC])
    const bytes = predictBytes(c)
    // 26,200 bytes on 14 December 2026, of which the year 16,769
    expect(bytes).toBeLessThanOrEqual(PREDICT_BUDGET)
    expect(bytes).toBeLessThan(32 * 1024)
  })

  it('a full year plus one full Players Championship (128 players, every stat at its most) stays under 31 kB', () => {
    let pc = newBracket(PC, '2026-09-15', { end: '2026-09-15' })
    for (let s = 0; s < 128; s++) pc = setName(pc, s, long(s))
    for (let m = 0; m < 127; m++) {
      pc = setResult(pc, m, playersOf(pc, m)[1], TODAY)
      for (const side of [0, 1] as const) for (const k of Object.keys(MAX) as StatKind[]) pc = setStat(pc, m, k, side, MAX[k])
    }
    for (let r = 0; r < 7; r++) pc = addDoubles(pc, r, Array(21).fill(DOUBLE_MAX), 64)
    for (let r = 0; r < 7; r++) pc = addLegDarts(pc, r, Array(LEG_DARTS_TOP - 8).fill(LEG_COUNT_MAX))
    const p: Predict = { ...EMPTY_PREDICT, at: 1, open: [pc], tour: fullTour(2026) }
    const c = cleanPredict(p)
    const bytes = predictBytes(c)
    // 29,056 bytes on 14 December 2026
    expect(c.open[0]).toEqual(pc)
    expect(bytes).toBeLessThanOrEqual(PREDICT_BUDGET)
  })
})

const ev = (n: number, start: string, end = start, more: Partial<TourEvent> = {}): TourEvent => ({ n, name: `Event ${n}`, start, end, ...more })

describe('the European Tour draw (T-0218)', () => {
  const b0 = [...Array(64).keys()].reduce((b, s) => setName(b, s, `P${s}`), newBracket(ET, '2026-09-11'))

  it('is a 64 draw with an empty bye slot after each of the 16 seeds; round 1 has 16 real matches', () => {
    expect(b0.size).toBe(64)
    expect(b0.names.filter(Boolean)).toHaveLength(48)
    const real = Array.from({ length: 32 }, (_, i) => i).filter((m) => !isBye(b0, m))
    expect(real).toHaveLength(16)
    expect(real.every((m) => known(b0, m))).toBe(true)
    expect(playersOf(b0, 0)).toEqual([NONE, NONE])
    expect(playersOf(b0, 1)).toEqual([2, 3])
  })

  it('in the last 32 a seed meets the winner of round-1 match k, and the seed shows its number', () => {
    const m = matchAt(64, 1, 4)
    expect(playersOf(b0, m)).toEqual([16, NONE])
    expect(known(b0, m)).toBe(false)
    const b = setResult(b0, 9, 19, TODAY)
    expect(playersOf(b, m)).toEqual([16, 19])
    expect(seedOf(b, 16)).toBe(5)
    expect(seedOf(b, 19)).toBe(null)
  })

  it('keeps byes out of the score and the cleaner keeps the draw as it is', () => {
    let b = setPeople(b0, ['Sander'])
    b = setPick(b, 0, 1, 2)
    b = setResult(b, 1, 2, TODAY)
    expect(scores(b, 'Hanna')[0]).toEqual({ n: 'Hanna', pt: 1, ok: 1, of: 1 })
    expect(cleanPredict({ ...EMPTY_PREDICT, open: [b] }).open[0]).toEqual(b)
    expect(cleanPredict({ ...EMPTY_PREDICT, open: [{ ...b, names: b.names.map((n, s) => n || `bye ${s}`) }] }).open[0].names[1]).toBe('')
  })

  it('a Players Championship keeps no people or picks', () => {
    const pc = { ...newBracket(PC, '2026-09-15'), people: ['Sander'], picks: [Array(127).fill(1), Array(127).fill(1)] }
    const c = cleanPredict({ ...EMPTY_PREDICT, open: [pc] }).open[0]
    expect(c.size).toBe(128)
    expect(c.people).toEqual([])
    expect(c.picks).toEqual([Array(127).fill(NONE)])
  })
})

describe('the seasons and the tabs (T-0218)', () => {
  it('a short line reads back as it was written', () => {
    const e = ev(8, '2026-09-11', '2026-09-13', { winner: 'Luke Humphries', runnerUp: 'Gerwyn Price', score: [8, 6], hc: [170, 'Luke Littler'], t: 41, avg: [1052, 'Luke Humphries'], nine: ['Luke Littler'] })
    expect(parseEvent(encodeEvent(e))).toEqual(e)
    expect(eventLine(ET, e, (d) => d)).toBe('ET 8 · Event 8 · Luke Humphries 8–6 Gerwyn Price · 🎯 170 · 180s: 41')
  })

  it('adding events only fills what is empty; an older race is ignored', () => {
    let t = addEvents(undefined, ET, 2026, [ev(1, '2026-03-01', '2026-03-03', { winner: 'A' })])
    t = addEvents(t, ET, 2026, [ev(1, '2026-03-01', '2026-03-03', { winner: 'B', runnerUp: 'C' }), ev(2, '2026-04-01')])
    expect(eventsOf(t.x).map((e) => [e.n, e.winner, e.runnerUp])).toEqual([[1, 'A', 'C'], [2, undefined, undefined]])
    t = setRace(t, ET, 2026, '2026-04-05', [{ name: 'A', money: 30000, titles: 1 }])
    t = setRace(t, ET, 2026, '2026-04-01', [{ name: 'Z', money: 1, titles: 0 }])
    expect(parseRace(t.x)).toEqual([{ name: 'A', money: 30000, titles: 1 }])
    expect(cleanTour(t)).toEqual(t)
  })

  it('a European Tour tab from 7 days before to 3 after; a PC pair is one tab from 2 days before; a major wins, then ET, then PC', () => {
    let t = addEvents(undefined, ET, 2026, [ev(5, '2026-09-11', '2026-09-13')])
    t = addEvents(t, PC, 2026, [ev(17, '2026-09-15'), ev(18, '2026-09-16')])
    expect(tourWindows(t).map((w) => [w.code, w.from, w.until, w.events.length])).toEqual([
      ['x', '2026-09-04', '2026-09-16', 1],
      ['y', '2026-09-13', '2026-09-19', 2],
    ])
    const p: Predict = { ...EMPTY_PREDICT, tour: t }
    expect(bracketOn(p, [], '2026-09-03')).toBe(null)
    expect(windowLabel(bracketOn(p, [], '2026-09-04')!)).toBe('Event 5 bracket')
    expect(bracketsOn(p, [], '2026-09-14').map((w) => windowLabel(w))).toEqual(['Event 5 bracket', '📊 PC 17'])
    expect(windowLabel(bracketOn(p, [], '2026-09-17')!)).toBe('📊 PC 17')
    expect(bracketOn(p, [], '2026-09-20')).toBe(null)
    const withMajor = { ...p, tick: ['m'] }
    expect(bracketOn(withMajor, [{ code: 'm', start: '2026-09-12', end: '2026-09-20' }], '2026-09-14')!.code).toBe('m')
  })

  it('after its window an event bracket folds into its short line and goes', () => {
    let b = newBracket(ET, '2026-09-11', { end: '2026-09-13' })
    b = setName(setName(setName(b, 2, 'A'), 3, 'B'), 0, 'S')
    b = setResult(b, 1, 2, TODAY)
    b = setStat(setStat(b, 1, 't', 0, 4), 1, 't', 1, 3)
    b = setStat(b, 1, 'hc', 1, 121)
    const p: Predict = { ...EMPTY_PREDICT, open: [b], tour: addEvents(undefined, ET, 2026, [ev(5, '2026-09-11', '2026-09-13')]) }
    expect(tidyPredict(p, [], '2026-09-16', 'Hanna')).toBe(p)
    const after = tidyPredict(p, [], '2026-09-17', 'Hanna')
    expect(after.open).toEqual([])
    expect(after.kept).toEqual([])
    expect(eventsOf(after.tour!.x)[0]).toMatchObject({ n: 5, t: 7, hc: [121, 'B'] })
  })

  it('the totals: 180s, 9-darters with who, the best checkout and average, the most titles', () => {
    const tot = seasonTotals([
      ev(1, '2026-03-01', '2026-03-01', { winner: 'A', t: 10, hc: [150, 'X'], avg: [1000, 'A'], nine: ['N'] }),
      ev(2, '2026-03-02', '2026-03-02', { winner: 'A', t: 5, hc: [170, 'Y'], avg: [990, 'B'] }),
      ev(3, '2026-03-03'),
    ])
    expect(tot).toEqual({ t: 15, nine: ['N'], hc: [170, 'Y'], avg: [1000, 'A'], titles: [2, ['A']] })
  })
})
