import { describe, expect, it } from 'vitest'
import {
  AVG_MAX,
  CHECKOUT_MAX,
  FISH_MAX,
  addBigFish,
  setMatchSession,
  setNickname,
  NICK_LEN,
  NICKS_CHARS,
  DARTS_MAX,
  FIRST9_DARTS_MAX,
  SETS_MAX,
  LEG_MAX,
  POINTS_MAX,
  TRIES_MAX,
  DOUBLE_MAX,
  LEG_COUNT_MAX,
  LEG_DARTS_TOP,
  NINE_MAX,
  addDoubles,
  addLegDarts,
  addNineDarter,
  PCT_MAX,
  COUNT_MAX,
  EMPTY_PREDICT,
  KNOCKOUTS,
  MAX_FLAGS,
  NONE,
  PREDICT_BUDGET,
  RECORD_MAX,
  avgTenths,
  avgText,
  cleanPredict,
  matchAt,
  matchCount,
  mergePredict,
  newBracket,
  playersOf,
  predictBytes,
  recordsOf,
  resize,
  setFlag,
  setName,
  setPeople,
  setPick,
  setRecord,
  setResult,
  setSeed,
  setMatchDay,
  setStat,
  statsOf,
  undoResult,
} from './predict'
import type { Bracket, Predict } from './predict'
import { ROOM_BUDGET } from '../gamesRoom'
import { CHECKOUTS_MIN, averageBoard, averagesRound, checkoutBoard, checkoutRound, roundAverages, tournamentTotal } from './predictStats'

/** T-0209 (Hanna, 13 Dec 2026): per-match averages, 180s and big fishes, the records, and the two blocks' sums. */

const TODAY = '2026-12-13'
const named = (b: Bracket) => b.names.reduce((x, _, i) => setName(x, i, `Player ${i + 1}`), b)
/** an 8-player draw: matches 0–3 round 1, 4–5 semi-finals, 6 the final */
const drawn = () => named(newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' }))
/** round 1 played: the first player of every match wins */
const round1 = () => [0, 1, 2, 3].reduce((x, m) => setResult(x, m, 2 * m, TODAY), drawn())

describe('match stats in the bracket', () => {
  it('sets and clears each value, for either player, only once both players are known', () => {
    let b = round1()
    b = setStat(b, 0, 'avg', 0, 1042)
    b = setStat(b, 0, 't', 1, 3)
    expect(b.stats![0]).toBe('0sy_____03')
    expect(statsOf(b, 0)).toMatchObject({ avg: [1042, null], t: [null, 3], f: [null, null], co: [null, null], ch: [null, null] })
    expect(statsOf(b, 1)).toMatchObject({ avg: [null, null], t: [null, null], f: [null, null], co: [null, null], ch: [null, null] })
    // out of range, or the final whose players aren't known yet: nothing changes
    expect(setStat(b, 0, 'avg', 0, AVG_MAX + 1)).toBe(b)
    expect(setStat(b, 0, 't', 0, COUNT_MAX + 1)).toBe(b)
    expect(setStat(b, 0, 't', 0, 1.5)).toBe(b)
    expect(setStat(b, 6, 'avg', 0, 1000)).toBe(b)
    // cleared again: the whole key goes
    b = setStat(setStat(b, 0, 'avg', 0, null), 0, 't', 1, null)
    expect(b.stats).toBeUndefined()
  })

  it('reads typed averages to one decimal', () => {
    expect(avgTenths('104.2')).toBe(1042)
    expect(avgTenths('98,75')).toBe(988)
    expect(avgTenths(87)).toBe(870)
    expect(avgTenths('180.1')).toBeNull()
    expect(avgTenths('abc')).toBeNull()
    expect(avgText(1042)).toBe('104.2')
    expect(avgText(900)).toBe('90.0')
  })

  it('the cleaner keeps valid stats of known matches only, and older brackets without stats still load', () => {
    const b = round1()
    const stats = Array(7).fill('')
    stats[0] = '0sy0rf03010001' // 104.2 and 98.7, 3 and 1 180s, 0 and 1 big fishes (base 36, D-0140)
    stats[1] = 'zzz' // average out of range: that value goes
    stats[2] = 'junk'
    stats[6] = '0rs0rs01010000' // the final: players not known yet
    const c = cleanPredict({ ...EMPTY_PREDICT, open: [{ ...b, stats }] }).open[0]
    expect(c.stats).toEqual(['0sy0rf03010001', '', '', '', '', '', ''])
    expect(cleanPredict({ ...EMPTY_PREDICT, open: [{ ...b, stats: ['', 'x'] }] }).open[0].stats).toBeUndefined()
    expect(cleanPredict({ ...EMPTY_PREDICT, open: [b] }).open[0]).toEqual(b)
  })

  it('an undo keeps the match’s own stats (a wrong tap) but clears the later matches’ that depended on it; a new size clears them all', () => {
    let b = round1()
    b = setResult(b, 4, 0, TODAY)
    b = setStat(setStat(b, 0, 'avg', 0, 1000), 4, 'avg', 0, 1010)
    b = setStat(b, 1, 'avg', 0, 950)
    const u = undoResult(b, 0)
    expect(statsOf(u, 0).avg).toEqual([1000, null])
    expect(statsOf(u, 4).avg).toEqual([null, null])
    expect(statsOf(u, 1).avg).toEqual([950, null])
    expect(resize(b, 16).stats).toBeUndefined()
  })

  it('travels with the newer copy between device and server', () => {
    const b = setStat(round1(), 0, 'avg', 0, 1000)
    const device: Predict = { ...EMPTY_PREDICT, at: 2, open: [b], records: { w: { t: [10, '2024/25'] } } }
    const server: Predict = { ...EMPTY_PREDICT, at: 1, open: [round1()] }
    expect(mergePredict(device, server)).toEqual({ value: device, up: true })
    expect(mergePredict(server, device)).toEqual({ value: device, up: false })
  })
})

describe('records per tournament', () => {
  it('sets, clears and cleans them: knock-outs only, a count and an edition', () => {
    let p: Predict = { ...EMPTY_PREDICT }
    p = setRecord(p, 'w', 't', [1032, '2024/25'])
    p = setRecord(p, 'w', 'f', [8, '2019'])
    expect(recordsOf(p, 'w')).toEqual({ t: [1032, '2024/25'], f: [8, '2019'] })
    expect(setRecord(p, 'w', 't', [5, 'last year'])).toBe(p)
    expect(setRecord(p, 'w', 't', [RECORD_MAX + 1, '2024/25'])).toBe(p)
    expect(setRecord(p, 'pl', 't', [5, '2024'])).toBe(p)
    expect(cleanPredict(p).records).toEqual(p.records)
    expect(cleanPredict({ ...p, records: { w: { t: [5, 'x'], f: [3, '2020/21'] }, zz: { t: [1, '2020'] }, u: 'no' } }).records).toEqual({ w: { f: [3, '2020/21'] } })
    p = setRecord(setRecord(p, 'w', 't', null), 'w', 'f', null)
    expect(p.records).toBeUndefined()
  })
})

describe('the averages block', () => {
  /** round 1 with averages: match k's players average 90 + k and 100 + k */
  const withAverages = () => [0, 1, 2, 3].reduce((x, m) => setStat(setStat(x, m, 'avg', 0, 900 + 10 * m), m, 'avg', 1, 1000 + 10 * m), round1())

  it('lists every player-average of a played match with the opponent and whether it won', () => {
    const lines = roundAverages(withAverages(), 0)
    expect(lines).toHaveLength(8)
    expect(lines[0]).toEqual({ match: 0, slot: 0, opp: 1, avg: 900, won: true, round: 0 })
    expect(lines[1]).toEqual({ match: 0, slot: 1, opp: 0, avg: 1000, won: false, round: 0 })
  })

  it('top 5 highest first and lowest 5 lowest first, never one in both', () => {
    const { top, low } = averageBoard(withAverages(), 0)
    expect(top.map((l) => l.avg)).toEqual([1030, 1020, 1010, 1000, 930])
    expect(low.map((l) => l.avg)).toEqual([900, 910, 920])
    // a semi-final with one average: top only
    let b = setResult(withAverages(), 4, 0, TODAY)
    b = setStat(b, 4, 'avg', 1, 955)
    expect(averageBoard(b, 1)).toEqual({ top: [{ match: 4, slot: 2, opp: 0, avg: 955, won: false, round: 1 }], low: [] })
    // a played match without averages, or an average without a result, doesn't count
    expect(averageBoard(round1(), 0)).toEqual({ top: [], low: [] })
  })

  it('the whole tournament: every played match’s averages, each with its round (Hanna, 13 Dec 2026)', () => {
    let b = setResult(withAverages(), 4, 0, TODAY)
    b = setStat(b, 4, 'avg', 1, 1055)
    const { top, low } = averageBoard(b, null)
    expect(top.map((l) => [l.avg, l.round])).toEqual([
      [1055, 1],
      [1030, 0],
      [1020, 0],
      [1010, 0],
      [1000, 0],
    ])
    expect(low.map((l) => l.avg)).toEqual([900, 910, 920, 930])
  })

  it('opens on the round being played when it has averages, else the last round with averages', () => {
    const b = withAverages()
    // the semi-finals are being played, without averages yet: round 1
    expect(averagesRound(b)).toBe(0)
    const semi = setStat(setResult(b, 4, 0, TODAY), 4, 'avg', 0, 990)
    expect(averagesRound(semi)).toBe(1)
    expect(averagesRound(drawn())).toBe(0)
  })
})

describe('the best checkout % block', () => {
  it('top 5 of the round, only with at least 3 checkouts hit; opens like the averages block', () => {
    let b = round1()
    // match k: first player (the winner) 40% + k with 3 + k checkouts; second player 100% with 2 (too few) or 90% with 3
    for (const m of [0, 1, 2, 3]) {
      b = setStat(setStat(b, m, 'co', 0, 400 + 10 * m), m, 'ch', 0, 3 + m)
      b = setStat(setStat(b, m, 'co', 1, m < 2 ? 1000 : 900), m, 'ch', 1, m < 2 ? CHECKOUTS_MIN - 1 : CHECKOUTS_MIN)
    }
    // a percentage without the checkouts hit doesn't count either
    b = setStat(b, 1, 'ch', 0, null)
    const top = checkoutBoard(b, 0)
    expect(top.map((l) => [l.slot, l.avg, l.won])).toEqual([
      [5, 900, false],
      [7, 900, false],
      [6, 430, true],
      [4, 420, true],
      [0, 400, true],
    ])
    expect(top).toHaveLength(5)
    expect(top[0]).toMatchObject({ match: 2, slot: 5, opp: 4 })
    expect(checkoutRound(b)).toBe(0)
    expect(checkoutBoard(round1(), 0)).toEqual([])
  })

  it('the whole tournament: the best single-match checkout % of every round, with its round', () => {
    let b = setResult(round1(), 4, 0, TODAY)
    b = setStat(setStat(b, 0, 'co', 0, 500), 0, 'ch', 0, 3)
    b = setStat(setStat(b, 4, 'co', 1, 750), 4, 'ch', 1, 3)
    b = setStat(setStat(b, 4, 'co', 0, 900), 4, 'ch', 0, 2)
    expect(checkoutBoard(b, null).map((l) => [l.slot, l.avg, l.round])).toEqual([
      [2, 750, 1],
      [0, 500, 0],
    ])
  })

  it('stores checkout values in the longer form only once one is in, and cleans them', () => {
    let b = setStat(round1(), 0, 'avg', 0, 1000)
    expect(b.stats![0]).toBe('0rs')
    b = setStat(b, 0, 'co', 1, 643)
    expect(b.stats![0]).toBe('0rs_____________hv')
    expect(setStat(b, 0, 'co', 0, 1001)).toBe(b)
    const raw = { ...b, stats: ['0rs___________zzhv05', ...b.stats!.slice(1)] }
    expect(statsOf(cleanPredict({ ...EMPTY_PREDICT, open: [raw] }).open[0], 0)).toMatchObject({ avg: [1000, null], co: [null, 643], ch: [5, null] })
    expect(avgTenths('64.3%', PCT_MAX)).toBe(643)
    expect(avgTenths('100.1', PCT_MAX)).toBeNull()
  })
})

describe('the 180s and big fishes block', () => {
  it('adds them up and expects total ÷ matches with them × all matches; on track only above the record', () => {
    let b = round1()
    b = setStat(setStat(b, 0, 't', 0, 4), 0, 't', 1, 2)
    b = setStat(b, 1, 't', 0, 3) // the other player's still empty: counts as 0
    b = setStat(b, 2, 'f', 1, 1)
    // 9 in 2 matches of 7: 31.5, rounded 32
    expect(tournamentTotal(b, 't', { t: [31, '2024/25'] })).toEqual({ total: 9, matches: 2, expected: 32, record: [31, '2024/25'], onTrack: true, pace: 9 })
    expect(tournamentTotal(b, 't', { t: [32, '2024/25'] }).onTrack).toBe(false)
    expect(tournamentTotal(b, 't').onTrack).toBe(false)
    expect(tournamentTotal(b, 'f', { f: [5, '2020'] })).toEqual({ total: 1, matches: 1, expected: 7, record: [5, '2020'], onTrack: true, pace: 1 })
    expect(tournamentTotal(round1(), 'f', { f: [5, '2020'] })).toEqual({ total: 0, matches: 0, expected: null, record: [5, '2020'], onTrack: false, pace: 0 })
  })

  it('a 128 Worlds counts 127 matches', () => {
    let b = named(newBracket('w', '2026-12-11', { end: '2027-01-03' }))
    b = setStat(b, 0, 't', 0, 10)
    expect(tournamentTotal(b, 't').expected).toBe(1270)
  })
})

describe('the worst case fits (T-0209)', () => {
  it('a full 128 draw with every stat at its longest, every double counted, every darts-per-leg count and 12 9-darters, records for every tournament, 200 flags and a top 32 stays under the 31 kB budget (D-0139), untouched by the cleaner', () => {
    const long = (i: number) => `${i}`.padStart(30, 'x')
    let big = newBracket('w', '2026-12-11', { end: '2027-01-03' })
    big = setPeople(big, ['A'.repeat(30), 'B'.repeat(30), 'C'.repeat(30)])
    big = { ...big, names: big.names.map((_, i) => long(i)), go: 1 }
    for (let s = 0; s < 128; s++) big = setSeed(big, s, s + 1)
    for (let r = 0; r < 7; r++)
      for (let i = 0; i < 128 / 2 ** (r + 1); i++) {
        const m = matchAt(128, r, i)
        for (let who = 0; who < 4; who++) big = setPick(big, who, m, playersOf(big, m)[who % 2])
        big = setMatchDay(big, m, '2026-12-31')
        // and its session (T-0219)
        big = setMatchSession(big, m, 'e')
        big = setResult(big, m, playersOf(big, m)[1], TODAY)
        for (const side of [0, 1] as const) {
          big = setStat(big, m, 'avg', side, AVG_MAX)
          big = setStat(big, m, 't', side, COUNT_MAX)
          big = setStat(big, m, 'f', side, COUNT_MAX)
          big = setStat(big, m, 'co', side, PCT_MAX)
          big = setStat(big, m, 'ch', side, COUNT_MAX)
          // the leaderboards' values (T-0212)
          big = setStat(big, m, 'pt', side, POINTS_MAX)
          big = setStat(big, m, 'd', side, DARTS_MAX)
          big = setStat(big, m, 'tr', side, TRIES_MAX)
          big = setStat(big, m, 'q', side, LEG_MAX)
          big = setStat(big, m, 'q12', side, COUNT_MAX)
          // highest checkouts, first 9, sets and comebacks (T-0216)
          big = setStat(big, m, 'hc', side, CHECKOUT_MAX)
          big = setStat(big, m, 'f9', side, POINTS_MAX)
          big = setStat(big, m, 'f9d', side, FIRST9_DARTS_MAX)
          big = setStat(big, m, 'ss', side, SETS_MAX)
          big = setStat(big, m, 'cbs', side, SETS_MAX)
          big = setStat(big, m, 'cbl', side, SETS_MAX)
        }
      }
    // and every double at its most (T-0210)
    for (let r = 0; r < 7; r++) big = addDoubles(big, r, Array(21).fill(DOUBLE_MAX), 64)
    // and every darts-per-leg count at its most in every round, and a dozen 9-darters (T-0211)
    for (let r = 0; r < 7; r++) big = addLegDarts(big, r, Array(LEG_DARTS_TOP - 8).fill(LEG_COUNT_MAX))
    for (let k = 0; k < NINE_MAX; k++) big = addNineDarter(big, 100 + k, 1, 6)
    // and every nickname at its longest, up to the cap (T-0220)
    for (let slot = 0; slot < 128; slot++) big = setNickname(big, slot, 'n'.repeat(NICK_LEN))
    expect(big.nk!.length).toBeGreaterThan(NICKS_CHARS - NICK_LEN - 2)
    // and the big fishes list full (T-0214)
    for (let k = 0; k < FISH_MAX; k++) big = addBigFish(big, 60 + k, 1, 6)
    expect(big.fish).toHaveLength(FISH_MAX)
    expect(big.nine).toHaveLength(NINE_MAX)
    expect(big.stats!.every((s) => s === '1e01e02r2r2r2rrsrs2r2rzzzzzz7pr7prrrrr2r2r2r2r4q4qzzzzzzrrrrzzzzzz')).toBe(true)
    expect(big.res.every((x) => x !== NONE)).toBe(true)
    let p: Predict = { ...EMPTY_PREDICT, at: Date.now(), tick: KNOCKOUTS.map((t) => t.code), open: [big] }
    for (const t of KNOCKOUTS) p = setRecord(setRecord(setRecord(p, t.code, 't', [RECORD_MAX, '2024/25']), t.code, 'f', [RECORD_MAX, '2024/25']), t.code, 'n', [RECORD_MAX, '2024/25'])
    for (let i = 0; i < MAX_FLAGS; i++) p = setFlag(p, long(1000 + i), 'eng')
    p = { ...p, top: { updated: '2027-01-01', players: Array.from({ length: 32 }, (_, i) => [long(2000 + i), 'eng'] as [string, string]) } }

    const c = cleanPredict(p)
    expect(c.open[0]).toEqual(big)
    expect(c.records).toEqual(p.records)
    const bytes = predictBytes(c)
    // 28,931 bytes on 13 December 2026 (T-0216's stats in base 36, D-0140; T-0214's big fishes); 29,068 with the sessions (T-0219); 31,075 with every nickname (T-0220)
    // every per-match stat (T-0209, T-0212, T-0216) adds under 9 kB to a full draw
    expect(predictBytes(big) - predictBytes({ ...big, stats: undefined })).toBeLessThan(9 * 1024)
    expect(bytes).toBeLessThanOrEqual(PREDICT_BUDGET)
    // the account server's own cap on the brackets (32 kB), and the whole `games` field (64 kB) with the room at its most
    expect(bytes).toBeLessThan(32 * 1024)
    expect(bytes + ROOM_BUDGET + 64).toBeLessThan(64 * 1024)
  })

  it('matchCount of a 128 draw is 127', () => expect(matchCount(128)).toBe(127))
})
