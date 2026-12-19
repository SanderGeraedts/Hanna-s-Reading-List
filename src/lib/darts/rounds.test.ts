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
  KNOCKOUTS,
  LEG_COUNT_MAX,
  LEG_DARTS_TOP,
  LEG_MAX,
  MAX_FLAGS,
  NICK_LEN,
  NINE_MAX,
  NONE,
  PCT_MAX,
  POINTS_MAX,
  PREDICT_BUDGET,
  RECORD_MAX,
  SETS_MAX,
  STAT_KINDS,
  TRIES_MAX,
  addBigFish,
  addDoubles,
  addLegDarts,
  addNineDarter,
  archive,
  cleanPredict,
  known,
  matchAt,
  matchCount,
  matchesIn,
  newBracket,
  playersOf,
  predictBytes,
  roundCount,
  roundLabels,
  roundOf,
  scores,
  setFlag,
  setMatchDay,
  setMatchSession,
  setName,
  setNickname,
  setPeople,
  setPick,
  setRecord,
  setResult,
  setSeed,
  setStat,
  statsOf,
  undoResult,
} from './predict'
import type { Bracket, Predict, StatKind } from './predict'
import {
  BYE,
  GROUPS,
  STATS_FROM,
  byeOf,
  drawOptions,
  drawable,
  groupSlots,
  groupTied,
  groupWinner,
  isRounds,
  pickTied,
  pickedGroupWinner,
  roundDrawn,
  setDrawEntry,
  setGroupPick,
  setGroupWinner,
  winnerOf,
} from './rounds'
import { demoGrandSlam, demoUkOpen } from './roundsDemo'
import { nineWatch } from './predictStats'

/** T-0217 (D-0142): the UK Open round by round from each new draw, and the Grand Slam's groups then its knockout. */

const TODAY = '2027-03-01'
const uk = (): Bracket => {
  let b = newBracket('u', '2027-02-28', { hand: true })
  for (let s = 0; s < 160; s++) b = setName(b, s, `Player ${s + 1}`)
  return { ...b, go: 1 }
}
const slam = (): Bracket => {
  let b = newBracket('s', '2027-11-07', { hand: true })
  for (let s = 0; s < 48; s++) b = setName(b, s, `Player ${s + 1}`)
  return { ...b, go: 1 }
}
/** plays every known match of round r, the first player winning */
const playRound = (b: Bracket, r: number) => {
  for (let i = 0; i < matchesIn(b, r); i++) {
    const m = matchAt(b, r, i)
    if (known(b, m)) b = setResult(b, m, playersOf(b, m)[0], TODAY)
  }
  return b
}

describe('the shape of a bracket of rounds', () => {
  it('the UK Open: 160 slots, nine rounds, 159 matches; round 4 is the last 64', () => {
    const b = uk()
    expect(isRounds(b)).toBe(true)
    expect([b.size, roundCount(b), matchCount(b), b.res.length, b.picks[0].length]).toEqual([160, 9, 159, 159, 159])
    expect(roundLabels(b)).toEqual(['Round 1', 'Round 2', 'Round 3', 'Round 4 · last 64', 'Last 32', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'])
    expect([matchAt(b, 4, 0), roundOf(b, 128), roundOf(b, 158)]).toEqual([128, { r: 4, i: 0 }, { r: 8, i: 0 }])
  })

  it('the Grand Slam: 48 slots, groups then a knockout of 16, 63 matches', () => {
    const b = slam()
    expect([b.size, roundCount(b), matchCount(b)]).toEqual([48, 5, 63])
    expect(roundLabels(b)).toEqual(['Groups', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'])
  })

  it('every other tournament stays a tree, and an older UK Open or Grand Slam bracket (no rd) still loads as one', () => {
    expect(isRounds(newBracket('w', TODAY))).toBe(false)
    const oldUk = { ...newBracket('w', '2026-03-01', { size: 128 }), code: 'u' }
    const oldSlam = { ...newBracket('w', '2026-11-10', { size: 16 }), code: 's', names: Array.from({ length: 16 }, (_, i) => `P${i}`), res: [0, ...Array(14).fill(NONE)] }
    const c = cleanPredict({ ...EMPTY_PREDICT, at: 1, open: [oldUk, oldSlam] })
    expect(c.open.map((b) => [b.code, b.size, isRounds(b), b.res.length])).toEqual([
      ['u', 128, false, 127],
      ['s', 16, false, 15],
    ])
    expect(c.open[1].res[0]).toBe(0)
  })
})

describe('the UK Open round by round (Hanna, 13 Dec 2026)', () => {
  it('round 1 in draw order; rounds 2 and 3 drawn before the event against "the winner of match …"', () => {
    let b = uk()
    expect(playersOf(b, 0)).toEqual([0, 1])
    // round 2, match 1: the winner of round 1's match 1 against the first player joining in round 2
    b = setDrawEntry(b, 1, 0, 0, b.size + 0)
    b = setDrawEntry(b, 1, 0, 1, 64)
    expect(playersOf(b, matchAt(b, 1, 0))).toEqual([NONE, 64])
    expect(known(b, matchAt(b, 1, 0))).toBe(false)
    b = setResult(b, 0, 1, TODAY)
    expect(playersOf(b, matchAt(b, 1, 0))).toEqual([1, 64])
    // picks once both are known
    b = setPick(b, 0, matchAt(b, 1, 0), 64)
    expect(b.picks[0][matchAt(b, 1, 0)]).toBe(64)
  })

  it('a round drawn after the one before: only who went through and who joins, each once', () => {
    let b = playRound(uk(), 0)
    const options = drawOptions(b, 1)
    // 32 joining, 32 winners of round 1, and a bye
    expect(options).toHaveLength(65)
    expect(options).toContain(64)
    expect(options).toContain(0)
    expect(options).not.toContain(1) // lost in round 1
    expect(options).not.toContain(96) // joins in round 3
    expect(setDrawEntry(b, 1, 0, 0, 1)).toBe(b)
    expect(setDrawEntry(b, 1, 0, 0, 96)).toBe(b)
    b = setDrawEntry(b, 1, 0, 0, 0)
    expect(drawOptions(b, 1)).not.toContain(0)
    expect(setDrawEntry(b, 1, 1, 0, 0)).toBe(b)
    expect(roundDrawn(b, 1)).toBe(false)
  })

  it('round 4: the round-3 winners against the top 32, then fresh draws to the semi-finals, and the final from the semi-finals', () => {
    let b = uk()
    for (const r of [1, 2])
      for (let i = 0; i < 32; i++) b = setDrawEntry(setDrawEntry(b, r, i, 0, b.size + matchAt(b, r - 1, i)), r, i, 1, 32 + 32 * r + i)
    for (const r of [0, 1, 2]) b = playRound(b, r)
    const through = Array.from({ length: 32 }, (_, i) => winnerOf(b, matchAt(b, 2, i)))
    for (let i = 0; i < 32; i++) b = setDrawEntry(setDrawEntry(b, 3, i, 0, 159 - i), 3, i, 1, through[i])
    expect(roundDrawn(b, 3)).toBe(true)
    // a later round, drawn: the winners of the round before only
    for (let r = 3; r < 8; r++) {
      b = playRound(b, r)
      if (r === 7) break
      const won = Array.from({ length: matchesIn(b, r) }, (_, i) => winnerOf(b, matchAt(b, r, i))).reverse()
      for (let i = 0; i < matchesIn(b, r + 1); i++) b = setDrawEntry(setDrawEntry(b, r + 1, i, 0, won[2 * i]), r + 1, i, 1, won[2 * i + 1])
    }
    expect(drawable(b, 8)).toBe(false)
    const final = matchCount(b) - 1
    expect(playersOf(b, final)).toEqual([winnerOf(b, matchAt(b, 7, 0)), winnerOf(b, matchAt(b, 7, 1))])
    b = setResult(b, final, playersOf(b, final)[1], TODAY)
    expect(b.done).toBe(TODAY)
  })

  it('a smaller field: an empty round-1 slot is a bye once the draw is done, and that player can be drawn in round 2', () => {
    let b = setName(uk(), 63, '')
    expect(byeOf(b, 31)).toBe(62)
    expect(known(b, 31)).toBe(false)
    expect(drawOptions(b, 1)).toContain(62)
    b = setDrawEntry(b, 1, 5, 0, 62)
    b = setDrawEntry(b, 1, 5, 1, BYE)
    expect(byeOf(b, matchAt(b, 1, 5))).toBe(62)
    expect(setDrawEntry(b, 1, 6, 0, BYE) === b).toBe(false)
    expect(setDrawEntry(setDrawEntry(b, 1, 6, 0, BYE), 1, 6, 1, BYE)).toEqual(setDrawEntry(b, 1, 6, 0, BYE))
  })

  it('a result undone takes every later result its winner played with it; her draw stays', () => {
    let b = uk()
    b = setDrawEntry(setDrawEntry(b, 1, 0, 0, b.size + 0), 1, 0, 1, 64)
    b = setResult(b, 0, 0, TODAY)
    const m = matchAt(b, 1, 0)
    b = setResult(b, m, 0, TODAY)
    b = undoResult(b, 0)
    expect([b.res[0], b.res[m]]).toEqual([NONE, NONE])
    expect(b.rd![1].slice(0, 2)).toEqual([b.size, 64])
  })

  it('a draw entry never changes once its match has a result, and the cleaner keeps the draw', () => {
    let b = setDrawEntry(setDrawEntry(uk(), 1, 0, 0, 160), 1, 0, 1, 64)
    b = setResult(setResult(b, 0, 0, TODAY), matchAt(b, 1, 0), 64, TODAY)
    expect(setDrawEntry(b, 1, 0, 1, NONE)).toBe(b)
    const c = cleanPredict({ ...EMPTY_PREDICT, at: 1, open: [b] }).open[0]
    expect(c).toEqual(b)
    // a reference to a match that isn't in the round before is dropped
    const bad = cleanPredict({ ...EMPTY_PREDICT, at: 1, open: [{ ...b, rd: b.rd!.map((row, r) => (r === 2 ? [160, 64, ...Array(62).fill(NONE)] : row)) }] }).open[0]
    expect(bad.rd![2]).toEqual([NONE, 64, ...Array(62).fill(NONE)])
  })
})

describe('the Grand Slam: groups, then the knockout (Hanna, 13 Dec 2026)', () => {
  it('three games per group; two wins win the group; a 1-1-1 tie needs the winner set', () => {
    let b = slam()
    expect([playersOf(b, 0), playersOf(b, 1), playersOf(b, 2), playersOf(b, 3)]).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
      [3, 4],
    ])
    b = setResult(setResult(b, 0, 0, TODAY), 1, 0, TODAY)
    expect(groupWinner(b, 0)).toBe(0)
    // group B: each wins one
    b = setResult(setResult(setResult(b, 3, 3, TODAY), 4, 5, TODAY), 5, 4, TODAY)
    expect([groupTied(b, 1), groupWinner(b, 1)]).toEqual([true, NONE])
    b = setGroupWinner(b, 1, 5)
    expect(groupWinner(b, 1)).toBe(5)
    expect(setGroupWinner(b, 1, 0)).toBe(b) // not in the group
  })

  it('the last 16 in the official order (A against B …), then a tree; or her own draw', () => {
    let b = slam()
    for (let g = 0; g < GROUPS; g++) b = setGroupWinner(b, g, groupSlots(g)[g % 3])
    expect(playersOf(b, matchAt(b, 1, 0))).toEqual([0, 4])
    expect(playersOf(b, matchAt(b, 1, 7))).toEqual([44, 45])
    b = playRound(b, 1)
    expect(playersOf(b, matchAt(b, 2, 0))).toEqual([0, 8])
    // her own draw of the last 16
    expect(drawOptions(b, 1)).toHaveLength(16)
    expect(drawable(b, 2)).toBe(false)
  })

  it('her group winner follows from her game picks; on a 1-1-1 tie she chooses; a right one is one more right pick', () => {
    let b = setPeople(slam(), ['Sander'])
    b = setPick(setPick(setPick(b, 0, 0, 0), 0, 1, 2), 0, 2, 1)
    expect(pickTied(b, 0, 0)).toBe(true)
    expect(pickedGroupWinner(b, 0, 0)).toBe(NONE)
    b = setGroupPick(b, 0, 0, 2)
    expect(pickedGroupWinner(b, 0, 0)).toBe(2)
    b = setPick(setPick(b, 1, 0, 0), 1, 1, 0)
    expect(pickedGroupWinner(b, 1, 0)).toBe(0)
    expect(setGroupPick(b, 1, 0, 1)).toBe(b) // Sander's picks don't tie
    // real: player 3 (slot 2) wins two
    b = setResult(setResult(setResult(b, 0, 0, TODAY), 1, 2, TODAY), 2, 2, TODAY)
    expect(groupWinner(b, 0)).toBe(2)
    const [her, sander] = scores(b, 'Hanna')
    // her: game 1 right, game 2 right, game 3 wrong, the group right; Sander: game 1 right, game 2 wrong, the group wrong
    expect(her).toMatchObject({ ok: 3, of: 4 })
    expect(sander).toMatchObject({ ok: 1, of: 4 })
    // the choice closes once the real winner is known
    expect(setGroupPick(b, 0, 0, 0)).toBe(b)
  })
})

describe('stats only from the last 32 on (Hanna, 14 Dec 2026; D-0139)', () => {
  it('match stats, doubles, darts per leg, 9-darters and big fishes are refused before it', () => {
    let b = playRound(uk(), 0)
    expect(STATS_FROM.u).toBe(4)
    expect(setStat(b, 0, 'avg', 0, 1000)).toBe(b)
    expect(addDoubles(b, 0, [1], 1)).toBe(b)
    expect(addLegDarts(b, 3, [1])).toBe(b)
    expect(addNineDarter(b, 0, 2, 0)).toBe(b)
    expect(addBigFish(b, 0, 2, 3)).toBe(b)
    const s = slam()
    expect(setStat(setResult(s, 0, 0, TODAY), 0, 't', 0, 3).stats).toBeUndefined()
    // and the cleaner drops any that came in anyway
    const c = cleanPredict({ ...EMPTY_PREDICT, at: 1, open: [{ ...b, stats: ['1e01e0'], dbl: [[1, 2]], legs: [[1]], nine: [[0, 2, 0]] }] }).open[0]
    expect([c.stats, c.dbl, c.legs, c.nine]).toEqual([undefined, undefined, undefined, undefined])
  })

  it('from the last 32 on they work as for any bracket', () => {
    const d = demoUkOpen(TODAY).open[0]
    let b = d
    for (let r = 3; r < 4; r++) {
      for (let i = 0; i < 32; i++) {
        const m = matchAt(b, r, i)
        if (b.res[m] < 0 && known(b, m)) b = setResult(b, m, playersOf(b, m)[0], TODAY)
      }
    }
    const won = Array.from({ length: 32 }, (_, i) => winnerOf(b, matchAt(b, 3, i)))
    for (let i = 0; i < 16; i++) b = setDrawEntry(setDrawEntry(b, 4, i, 0, won[2 * i]), 4, i, 1, won[2 * i + 1])
    const m = matchAt(b, 4, 0)
    b = setResult(b, m, playersOf(b, m)[0], TODAY)
    b = setStat(b, m, 'avg', 0, 1012)
    expect(statsOf(b, m).avg).toEqual([1012, null])
    expect(addDoubles(b, 4, [1], 1)).not.toBe(b)
  })
})

describe('the worst case fits the 31 kB budget (D-0139)', () => {
  /** every value at its longest: names, picks for four, days, sessions, seeds, nicknames, draws of every round, stats from the last 32 on */
  function fullest(b: Bracket): Bracket {
    const long = (i: number) => `${i}`.padStart(30, 'x')
    b = setPeople(b, ['A'.repeat(30), 'B'.repeat(30), 'C'.repeat(30)])
    b = { ...b, names: b.names.map((_, i) => long(i)), go: 1 }
    for (let s = 0; s < 32; s++) b = setSeed(b, b.code === 'u' ? 128 + s : s, s + 1)
    for (let r = 0; r < roundCount(b); r++) {
      // the draw of a round: who went through, reversed (the longest entries: three digits)
      if (drawable(b, r)) {
        const opts = drawOptions(b, r).filter((e) => e !== BYE).reverse()
        for (let i = 0; i < matchesIn(b, r); i++) b = setDrawEntry(setDrawEntry(b, r, i, 0, opts[2 * i]), r, i, 1, opts[2 * i + 1])
      }
      for (let i = 0; i < matchesIn(b, r); i++) {
        const m = matchAt(b, r, i)
        for (let who = 0; who < 4; who++) b = setPick(b, who, m, playersOf(b, m)[who % 2])
        b = setMatchSession(setMatchDay(b, m, '2027-03-01'), m, 'e')
        b = setResult(b, m, playersOf(b, m)[1], TODAY)
        for (const side of [0, 1] as const) for (const k of STAT_KINDS) b = setStat(b, m, k, side, MAXES[k])
      }
      b = addDoubles(b, r, Array(21).fill(DOUBLE_MAX), 64)
      b = addLegDarts(b, r, Array(LEG_DARTS_TOP - 8).fill(LEG_COUNT_MAX))
    }
    // the Grand Slam's tied-group choices for everyone
    if (b.code === 's') b = { ...b, gt: Array.from({ length: 4 }, () => Array.from({ length: GROUPS }, (_, g) => 3 * g + 2)), gw: Array.from({ length: GROUPS }, (_, g) => 3 * g + 2) }
    const last = roundCount(b) - 1
    for (let k = 0; k < NINE_MAX; k++) b = addNineDarter(b, 100 % b.size + k, 1 + k, last)
    for (let k = 0; k < FISH_MAX; k++) b = addBigFish(b, k, b.size - 1 - k, last)
    for (let slot = 0; slot < b.size; slot++) b = setNickname(b, slot, 'n'.repeat(NICK_LEN))
    return b
  }
  const MAXES: Record<StatKind, number> = { avg: AVG_MAX, t: COUNT_MAX, f: COUNT_MAX, co: PCT_MAX, ch: COUNT_MAX, pt: POINTS_MAX, d: DARTS_MAX, tr: TRIES_MAX, q: LEG_MAX, q12: COUNT_MAX, hc: CHECKOUT_MAX, f9: POINTS_MAX, f9d: FIRST9_DARTS_MAX, ss: SETS_MAX, cbs: SETS_MAX, cbl: SETS_MAX }

  for (const code of ['u', 's'])
    it(`a full ${code === 'u' ? 'UK Open' : 'Grand Slam'} with everything at its most, records, 200 flags and a top 32 stays under 31 kB and the server's 32 kB, untouched by the cleaner`, () => {
      const big = fullest(newBracket(code, '2027-02-28', { hand: true }))
      expect(big.res.every((x) => x !== NONE)).toBe(true)
      expect(big.stats!.filter(Boolean)).toHaveLength(code === 'u' ? 31 : 15)
      expect(big.nine).toHaveLength(NINE_MAX)
      expect(big.fish).toHaveLength(FISH_MAX)
      let p: Predict = { ...EMPTY_PREDICT, at: Date.now(), tick: KNOCKOUTS.map((t) => t.code), open: [big] }
      for (const t of KNOCKOUTS) p = setRecord(setRecord(setRecord(p, t.code, 't', [RECORD_MAX, '2024/25']), t.code, 'f', [RECORD_MAX, '2024/25']), t.code, 'n', [RECORD_MAX, '2024/25'])
      for (let i = 0; i < MAX_FLAGS; i++) p = setFlag(p, `${1000 + i}`.padStart(30, 'x'), 'eng')
      p = { ...p, top: { updated: '2027-01-01', players: Array.from({ length: 32 }, (_, i) => [`${2000 + i}`.padStart(30, 'x'), 'eng'] as [string, string]) } }
      const c = cleanPredict(p)
      expect(c.open[0]).toEqual(big)
      const bytes = predictBytes(c)
      // T-0217, 18 Dec 2026: the UK Open 26,390 bytes, the Grand Slam 17,374 (stats only from the last 32 on)
      expect(bytes).toBeLessThanOrEqual(PREDICT_BUDGET)
      expect(bytes).toBeLessThan(32 * 1024)
    })
})

describe('the demo (T-0217)', () => {
  it('a UK Open: rounds 1–3 drawn and played (two byes), round 4 drawn after round 3 and partly played, round 5 not drawn yet', () => {
    const p = demoUkOpen(TODAY)
    const b = p.open[0]
    expect(isRounds(b)).toBe(true)
    for (const r of [1, 2, 3]) expect(roundDrawn(b, r)).toBe(true)
    expect(roundDrawn(b, 4)).toBe(false)
    expect(Array.from({ length: 32 }, (_, i) => byeOf(b, i)).filter((x) => x >= 0)).toHaveLength(2)
    expect(b.res.slice(0, 96).filter((x) => x >= 0)).toHaveLength(94)
    const r4 = Array.from({ length: 32 }, (_, i) => b.res[matchAt(b, 3, i)])
    expect(r4.filter((x) => x >= 0)).toHaveLength(12)
    expect(scores(b, 'Hanna')[0].of).toBe(106)
  })

  it('a Grand Slam in the middle of its groups, one 1-1-1 tie to settle', () => {
    const b = demoGrandSlam(TODAY).open[0]
    expect(Array.from({ length: GROUPS }, (_, g) => groupWinner(b, g) >= 0).filter(Boolean)).toHaveLength(7 + Array.from({ length: 4 }, (_, g) => groupWinner(b, 8 + g) >= 0).filter(Boolean).length)
    expect(groupTied(b, 3)).toBe(true)
    expect(archive(b, 'Hanna')).toMatchObject({ code: 's', size: 16 })
    expect(archive(b, 'Hanna').names).toBeUndefined()
  })
})

describe('the tester’s send-back (T-0217, 19 Dec 2026)', () => {
  it('1. a group winner set before the games never beats the results; one who lost two is refused', () => {
    let b = setGroupWinner(slam(), 0, 0)
    expect(groupWinner(b, 0)).toBe(0) // provisional, before any game
    expect(scores(b, 'Hanna')[0].of).toBe(0) // not settled, so not scored
    b = setResult(setResult(b, 0, 1, TODAY), 2, 1, TODAY)
    expect(groupWinner(b, 0)).toBe(1) // the results decide: two wins for slot 1
    // slot 2 lost to 1, and to 0: ruled out even on a set winner
    let c = setGroupWinner(setResult(setResult(slam(), 1, 0, TODAY), 2, 1, TODAY), 0, 2)
    expect(groupWinner(c, 0)).toBe(NONE)
    c = setResult(c, 0, 1, TODAY)
    expect(groupWinner(c, 0)).toBe(1)
  })

  it('2. the 9-darter watch counts only matches from the last 32 on for a UK Open', () => {
    let b = demoUkOpen(TODAY).open[0]
    for (let i = 12; i < 32; i++) {
      const m = matchAt(b, 3, i)
      b = setResult(b, m, playersOf(b, m)[0], TODAY)
    }
    const won = Array.from({ length: 32 }, (_, i) => winnerOf(b, matchAt(b, 3, i)))
    for (let i = 0; i < 16; i++) b = setDrawEntry(setDrawEntry(b, 4, i, 0, won[2 * i]), 4, i, 1, won[2 * i + 1])
    const m = matchAt(b, 4, 0)
    b = setResult(b, m, playersOf(b, m)[0], TODAY)
    b = addNineDarter(b, playersOf(b, m)[0], playersOf(b, m)[1], 4)
    expect(nineWatch(b)).toMatchObject({ total: 1, matches: 1, expected: 31 })
  })

  it('3. an undone result takes its winner out of the next round’s draw (back to "the winner of match …")', () => {
    let b = setResult(uk(), 0, 0, TODAY)
    b = setDrawEntry(setDrawEntry(b, 1, 0, 0, 0), 1, 0, 1, 64)
    b = undoResult(b, 0)
    expect(b.rd![1].slice(0, 2)).toEqual([b.size + 0, 64])
    b = setResult(b, 0, 1, TODAY)
    expect(playersOf(b, matchAt(b, 1, 0))).toEqual([1, 64])
    // with a result in the next round too: both go, and the draw follows
    let c = setResult(uk(), 0, 0, TODAY)
    c = setDrawEntry(setDrawEntry(c, 1, 0, 0, 0), 1, 0, 1, 64)
    c = setResult(c, matchAt(c, 1, 0), 0, TODAY)
    c = undoResult(c, 0)
    expect([c.res[0], c.res[matchAt(c, 1, 0)], c.rd![1][0]]).toEqual([NONE, NONE, c.size])
  })

  it('4. a saved draw with a player twice in a round keeps only the first', () => {
    const b = playRound(uk(), 0)
    const row = [0, 64, 0, 65, ...Array(60).fill(NONE)]
    const c = cleanPredict({ ...EMPTY_PREDICT, at: 1, open: [{ ...b, rd: b.rd!.map((x, r) => (r === 1 ? row : x)) }] }).open[0]
    expect(c.rd![1].slice(0, 4)).toEqual([0, 64, NONE, 65])
  })
})
