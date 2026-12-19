import { describe, expect, it } from 'vitest'
import {
  EMPTY_PREDICT,
  NONE,
  PREDICT_BUDGET,
  archive,
  bracketOn,
  bracketTrophies,
  bracketWindows,
  cleanPredict,
  known,
  knownNames,
  leaders,
  matchAt,
  matchCount,
  mergePredict,
  newBracket,
  nextMatch,
  playersOf,
  predictBytes,
  resize,
  roundCount,
  roundLabels,
  roundOf,
  scores,
  setName,
  setPeople,
  setPick,
  setResult,
  tidyPredict,
  toFill,
  undoResult,
  withBracket,
} from './predict'
import type { Bracket, KeptBracket, Predict } from './predict'
import type { Window } from './tournaments'

const TODAY = '2026-12-06'
const named = (b: Bracket) => b.names.reduce((x, _, i) => setName(x, i, `Player ${i + 1}`), b)
const drawn = (code = 'w', size = 8) => named(newBracket(code, '2026-12-11', { size, end: '2027-01-03' }))
const p = (over: Partial<Predict> = {}): Predict => ({ ...EMPTY_PREDICT, tick: ['w'], ...over })
/** plays a whole round: the top player wins every match */
const playRound = (b: Bracket, r: number) => {
  let x = b
  for (let i = 0; i < b.size / 2 ** (r + 1); i++) {
    const m = matchAt(b.size, r, i)
    x = setResult(x, m, playersOf(x, m)[0], TODAY)
  }
  return x
}

describe('match and round maths', () => {
  it('numbers the matches round by round and knows where each winner goes', () => {
    expect(roundCount(128)).toBe(7)
    expect(matchCount(128)).toBe(127)
    expect(roundOf(8, 0)).toEqual({ r: 0, i: 0 })
    expect(roundOf(8, 4)).toEqual({ r: 1, i: 0 })
    expect(roundOf(8, 6)).toEqual({ r: 2, i: 0 })
    expect(nextMatch(8, 0)).toBe(4)
    expect(nextMatch(8, 3)).toBe(5)
    expect(nextMatch(8, 6)).toBe(-1)
    expect(matchAt(128, 3, 2)).toBe(64 + 32 + 16 + 2)
  })

  it('names the rounds R1 … then Last 16, Quarter-finals, Semi-finals, Final', () => {
    expect(roundLabels(128)).toEqual(['R1', 'Last 64', 'Last 32', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'])
    expect(roundLabels(16)).toEqual(['Last 16', 'Quarter-finals', 'Semi-finals', 'Final'])
    expect(roundLabels(8)).toEqual(['Quarter-finals', 'Semi-finals', 'Final'])
  })

  it('pairs slot 1 with 2 in round 1 and the winners after it', () => {
    let b = drawn()
    expect(playersOf(b, 0)).toEqual([0, 1])
    expect(playersOf(b, 4)).toEqual([NONE, NONE])
    b = setResult(b, 0, 1, TODAY)
    expect(playersOf(b, 4)).toEqual([1, NONE])
    b = setResult(b, 1, 2, TODAY)
    expect(playersOf(b, 4)).toEqual([1, 2])
  })

  it('uses the usual draw size per tournament; the UK Open and the Grand Slam are brackets of rounds (T-0217)', () => {
    expect(newBracket('w', TODAY).size).toBe(128)
    expect(newBracket('f', TODAY).size).toBe(64)
    expect(newBracket('s', TODAY).size).toBe(48)
    expect(newBracket('u', TODAY).size).toBe(160)
    expect(newBracket('c', TODAY).size).toBe(32)
    expect(newBracket('w', TODAY, { size: 32 }).size).toBe(32)
    expect(resize(drawn('w', 8), 16).names.slice(0, 9)).toEqual([...drawn('w', 8).names, ''])
  })
})

describe('picks', () => {
  it('only between the two known players', () => {
    let b = newBracket('w', TODAY, { size: 8 })
    b = setName(b, 0, 'Luke')
    expect(known(b, 0)).toBe(false)
    expect(setPick(b, 0, 0, 0)).toBe(b)
    b = setName(b, 1, 'Michael')
    expect(setPick(b, 0, 0, 0).picks[0][0]).toBe(0)
    // a player from another match, and a later round still unknown
    expect(setPick(b, 0, 0, 2)).toBe(b)
    expect(setPick(b, 0, 4, 0)).toBe(b)
  })

  it('for her and each of up to three people', () => {
    let b = setPeople(drawn(), ['Sander', 'Mum', '  ', 'Dad', 'Too many'])
    expect(b.people).toEqual(['Sander', 'Mum', 'Dad'])
    b = setPick(b, 2, 0, 1)
    expect(b.picks[2][0]).toBe(1)
    expect(b.picks[0][0]).toBe(NONE)
    expect(setPick(b, 4, 0, 1)).toBe(b)
  })

  it('lock when the real result is in, and unlock when it is undone', () => {
    let b = setPick(drawn(), 0, 0, 0)
    b = setResult(b, 0, 1, TODAY)
    expect(setPick(b, 0, 0, 1)).toBe(b)
    expect(setResult(b, 0, 0, TODAY)).toBe(b)
    b = undoResult(b, 0)
    expect(b.res[0]).toBe(NONE)
    expect(setPick(b, 0, 0, 1).picks[0][0]).toBe(1)
  })

  it('an undo clears the later results that depended on it, not the others', () => {
    let b = playRound(playRound(playRound(drawn(), 0), 1), 2)
    expect(b.done).toBe(TODAY)
    b = undoResult(b, 0)
    expect(b.res[0]).toBe(NONE)
    expect(b.res[4]).toBe(NONE)
    expect(b.res[6]).toBe(NONE)
    expect(b.res[1]).toBe(2)
    expect(b.res[5]).toBe(4)
    expect(b.done).toBeUndefined()
  })

  it('counts the picks still to fill in', () => {
    let b = drawn()
    expect(toFill(b)).toBe(4)
    b = setPick(b, 0, 0, 0)
    b = setResult(b, 1, 2, TODAY)
    expect(toFill(b)).toBe(2)
  })
})

describe('scores', () => {
  it('doubles the points per round and counts right picks of the decided matches', () => {
    let b = setPeople(drawn(), ['Sander'])
    // she picks every top player, Sander every bottom one
    for (let m = 0; m < 4; m++) {
      b = setPick(b, 0, m, playersOf(b, m)[0])
      b = setPick(b, 1, m, playersOf(b, m)[1])
    }
    b = playRound(b, 0)
    b = setPick(b, 0, 4, 0)
    b = setPick(b, 1, 4, 2)
    b = setResult(b, 4, 0, TODAY)
    const s = scores(b, 'Hanna')
    expect(s[0]).toEqual({ n: 'Hanna', pt: 4 + 2, ok: 5, of: 5 })
    expect(s[1]).toEqual({ n: 'Sander', pt: 0, ok: 0, of: 5 })
    expect(leaders(s)).toEqual([0])
  })

  it('equal points: more right picks wins; still equal: a shared win', () => {
    expect(leaders([{ n: 'a', pt: 4, ok: 2, of: 7 }, { n: 'b', pt: 4, ok: 3, of: 7 }])).toEqual([1])
    expect(leaders([{ n: 'a', pt: 4, ok: 3, of: 7 }, { n: 'b', pt: 4, ok: 3, of: 7 }, { n: 'c', pt: 1, ok: 1, of: 7 }])).toEqual([0, 1])
  })
})

describe('when the tab shows', () => {
  const worlds: Window = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
  const pl: Window = { code: 'p', start: '2026-11-01', end: '2026-12-20' }

  it('only for a ticked tournament, from 7 days before its start to 3 days after its end', () => {
    expect(bracketOn(p({ tick: [] }), [worlds], TODAY)).toBeNull()
    expect(bracketOn(p(), [worlds], '2026-12-03')).toBeNull()
    expect(bracketOn(p(), [worlds], '2026-12-04')).toMatchObject({ id: 'w:2026-12-11', from: '2026-12-04', until: '2027-01-06' })
    expect(bracketOn(p(), [worlds], '2027-01-06')).not.toBeNull()
    expect(bracketOn(p(), [worlds], '2027-01-07')).toBeNull()
  })

  it('never for the Premier League, even ticked', () => {
    expect(bracketWindows(p({ tick: ['w', 'p'] }), [pl])).toEqual([])
    expect(cleanPredict({ tick: ['p', 'w', 'x', 'w'] }).tick).toEqual(['w'])
  })

  it('a bracket started by hand: 7 days before, until 3 days after the final or at most 45 days', () => {
    const hand = newBracket('m', '2026-12-10', { hand: true, size: 8 })
    const q = p({ tick: [], open: [hand] })
    expect(bracketOn(q, [], '2026-12-02')).toBeNull()
    expect(bracketOn(q, [], '2026-12-03')).toMatchObject({ hand: true, code: 'm' })
    expect(bracketOn(q, [], '2027-01-24')).not.toBeNull()
    expect(bracketOn(q, [], '2027-01-25')).toBeNull()
    const done = playRound(playRound(playRound(named(hand), 0), 1), 2)
    const finishedOn = { ...done, done: '2026-12-20' }
    expect(bracketOn(p({ open: [finishedOn] }), [], '2026-12-23')).not.toBeNull()
    expect(bracketOn(p({ open: [finishedOn] }), [], '2026-12-24')).toBeNull()
  })

  it('shows one tab: a hand bracket before a calendar one', () => {
    const hand = newBracket('u', '2026-12-08', { hand: true })
    expect(bracketOn(p({ open: [hand] }), [worlds], TODAY)?.code).toBe('u')
  })
})

describe('afterwards', () => {
  const worlds: Window = { code: 'w', start: '2026-12-11', end: '2027-01-03' }

  it('keeps the last-16 part and the score line, and clears the full draw', () => {
    let b = setPeople(named(newBracket('w', '2026-12-11', { size: 32, end: '2027-01-03' })), ['Sander'])
    for (let m = 0; m < 16; m++) b = setPick(b, 0, m, playersOf(b, m)[0])
    b = playRound(b, 0)
    // the last 16: she picks the bottom player of the first match, Sander the top
    b = setPick(b, 0, 16, playersOf(b, 16)[1])
    b = setPick(b, 1, 16, playersOf(b, 16)[0])
    b = playRound(b, 1)
    const k = archive(b, 'Hanna')
    expect(k.size).toBe(16)
    expect(k.names).toEqual(Array.from({ length: 16 }, (_, i) => `Player ${2 * i + 1}`))
    expect(k.res!.slice(0, 8)).toEqual([0, 2, 4, 6, 8, 10, 12, 14])
    expect(k.picks![0][0]).toBe(1)
    expect(k.picks![1][0]).toBe(0)
    expect(k.score[0]).toEqual({ n: 'Hanna', pt: 16, ok: 16, of: 24 })
    expect(k.won).toBeUndefined()
  })

  it('archives when the window has passed, then keeps only the score line after two years', () => {
    const b = drawn()
    const q = p({ open: [b] })
    expect(tidyPredict(q, [worlds], '2027-01-06', 'Hanna')).toBe(q)
    const after = tidyPredict(q, [worlds], '2027-01-07', 'Hanna')
    expect(after.open).toEqual([])
    expect(after.kept).toHaveLength(1)
    expect(after.kept[0].names).toHaveLength(8)
    const later = tidyPredict(after, [], '2028-12-11', 'Hanna')
    expect(later.kept[0].names).toHaveLength(8)
    const old = tidyPredict(after, [], '2028-12-12', 'Hanna')
    expect(old.kept[0]).toEqual({ code: 'w', start: '2026-12-11', size: 8, score: after.kept[0].score })
  })

  it('drops a bracket nothing was typed in', () => {
    const q = p({ open: [newBracket('w', '2026-12-11', { end: '2027-01-03' })] })
    expect(tidyPredict(q, [worlds], '2027-02-01', 'Hanna')).toMatchObject({ open: [], kept: [] })
  })

  it('a trophy when she wins or shares the win, none when someone else wins or she played alone', () => {
    let b = setPeople(drawn(), ['Sander'])
    for (let m = 0; m < 4; m++) b = setPick(b, 0, m, playersOf(b, m)[0])
    b = playRound(playRound(playRound(b, 0), 1), 2)
    expect(bracketTrophies(p({ open: [b] }), 'Hanna')).toMatchObject([{ shelf: 'tournament', id: 'bk-w-2026-12-11', start: '2026-12-11' }])
    expect(archive(b, 'Hanna').won).toBe(1)
    const shared = setPeople(b, ['Sander'])
    const sanderToo = { ...shared, picks: [shared.picks[0], shared.picks[0]] }
    expect(archive(sanderToo, 'Hanna').won).toBe(1)
    const lost = { ...b, picks: [b.picks[1], b.picks[0]] }
    expect(archive(lost, 'Hanna').won).toBeUndefined()
    expect(bracketTrophies(p({ open: [lost] }), 'Hanna')).toEqual([])
    expect(archive(setPeople(b, []), 'Hanna').won).toBeUndefined()
  })

  it('suggests names typed before, from the draw and every kept bracket', () => {
    const k: KeptBracket = { code: 'm', start: '2026-07-18', size: 8, names: ['Gerwyn', '', 'Luke', 'Rob', 'A', 'B', 'C', 'D'], score: [{ n: 'Hanna', pt: 0, ok: 0, of: 0 }] }
    const names = knownNames(p({ open: [setName(newBracket('w', TODAY, { size: 8 }), 0, 'Luke')], kept: [k] }))
    expect(names).toEqual(['A', 'B', 'C', 'D', 'Gerwyn', 'Luke', 'Rob'])
  })
})

describe('the cleaner', () => {
  it('turns bad input into an empty game and drops what does not fit', () => {
    expect(cleanPredict(null)).toEqual(EMPTY_PREDICT)
    expect(cleanPredict('x')).toEqual(EMPTY_PREDICT)
    expect(cleanPredict({ at: -5, open: [{ code: 'p', start: TODAY, size: 8 }, { code: 'w', start: 'soon', size: 8 }, { code: 'w', start: TODAY, size: 12 }] })).toEqual(EMPTY_PREDICT)
    const c = cleanPredict({
      at: 5,
      extra: 1,
      open: [{ code: 'w', start: TODAY, size: 8, names: ['A'.repeat(50), 3, 'B'], people: ['S', 'T', 'U', 'V'], res: [1, 99, 'x', 0, 0], picks: [[0, 1], [7, 'a']], go: 1, done: TODAY }],
    })
    const b = c.open[0]
    expect(c.at).toBe(5)
    expect(b.names[0]).toHaveLength(30)
    expect(b.names.slice(1, 3)).toEqual(['', 'B'])
    expect(b.people).toEqual(['S', 'T', 'U'])
    // a result for a match whose players aren't both known is dropped, and so is the final's day
    expect(b.res).toEqual(Array(7).fill(NONE))
    expect(b.done).toBeUndefined()
    expect(b.picks).toHaveLength(4)
    expect(b.picks[1].slice(0, 2)).toEqual([7, NONE])
    expect(b.go).toBe(1)
    expect('extra' in c).toBe(false)
  })

  it('keeps results only as players of their matches', () => {
    const b = drawn()
    expect(cleanPredict({ open: [{ ...b, res: [1, 2, 4, 6, 1, 3, NONE] }] }).open[0].res).toEqual([1, 2, 4, 6, 1, NONE, NONE])
  })

  it('stays under 24 kB in the worst case, the oldest kept brackets losing their tree first', () => {
    const long = (i: number) => `${i}`.padStart(30, 'x')
    let big = newBracket('w', '2026-12-11', { end: '2027-01-03' })
    big = setPeople(big, ['A'.repeat(30), 'B'.repeat(30), 'C'.repeat(30)])
    big = { ...big, names: big.names.map((_, i) => long(i)), go: 1 }
    for (let r = 0; r < 7; r++) {
      for (let i = 0; i < 128 / 2 ** (r + 1); i++) for (let who = 0; who < 4; who++) big = setPick(big, who, matchAt(128, r, i), playersOf(big, matchAt(128, r, i))[who % 2])
      big = playRound(big, r)
    }
    const keptOne = (start: string): KeptBracket => ({
      ...archive({ ...big, start }, 'N'.repeat(30)),
      score: [0, 1, 2, 3].map(() => ({ n: 'N'.repeat(30), pt: 99_999, ok: 99_999, of: 99_999 })),
    })
    // nine knock-outs a year for two years, and four more started by hand
    const kept = Array.from({ length: 22 }, (_, i) => keptOne(`2025-${String((i % 12) + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`))
    // and a saved top 32 of 30-letter names (D-0137)
    const top = { updated: '2027-01-01', players: Array.from({ length: 32 }, (_, i) => [long(1000 + i), 'eng'] as [string, string]) }
    const raw = { at: Date.now(), tick: ['w', 'u', 'm', 'f', 'g', 's', 'e', 'a', 'c'], open: [big], kept, top }
    expect(predictBytes(raw)).toBeGreaterThan(PREDICT_BUDGET)
    const c = cleanPredict(raw)
    expect(predictBytes(c)).toBeLessThanOrEqual(PREDICT_BUDGET)
    expect(c.top).toEqual(top)
    expect(c.open[0]).toEqual(big)
    expect(c.kept).toHaveLength(22)
    expect(c.kept[0].names).toBeUndefined()
    expect(c.kept.at(-1)!.names).toHaveLength(16)
    // a full 128 draw alone, with four people, fits well within it
    expect(predictBytes({ ...raw, kept: [] })).toBeLessThan(PREDICT_BUDGET / 2)
  })

  it('keeps at most four open brackets', () => {
    const open = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01'].map((d) => newBracket('w', d, { size: 8 }))
    expect(cleanPredict({ open }).open.map((b) => b.start)).toEqual(['2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01'])
    expect(withBracket(p({ open: open.slice(0, 4) }), open[4]).open).toHaveLength(4)
  })
})

describe('device and server', () => {
  const at = (n: number) => ({ ...EMPTY_PREDICT, at: n })
  it('the newer copy wins, and a newer device copy goes up', () => {
    expect(mergePredict(at(5), at(3))).toEqual({ value: at(5), up: true })
    expect(mergePredict(at(3), at(5))).toEqual({ value: at(5), up: false })
    expect(mergePredict(at(5), at(5))).toEqual({ value: at(5), up: false })
    expect(mergePredict(null, at(5))).toEqual({ value: at(5), up: false })
    expect(mergePredict(at(5), null)).toEqual({ value: at(5), up: true })
    expect(mergePredict(at(0), null)).toEqual({ value: at(0), up: false })
  })
})

/* Hanna, 6 Dec 2026: right picks only, match days that close picks, latest results, the morning-after reminder */
import { latestResults, matchDay, newBracket as nb, pickClosed, playersOf as po, scores as sc, setMatchDay, setName as sn, setPick as sp, setResult as sr, undoResult as ur, winnersToEnter } from './predict'

describe('6 December changes', () => {
  const four = () => ({ ...['A', 'B', 'C', 'D'].reduce((x, n, i) => sn(x, i, n), nb('m', '2026-12-11', { hand: true, size: 8 })), people: ['S'], picks: [Array(7).fill(-1), Array(7).fill(-1)] })

  it('the most right picks leads, whatever round they were in', () => {
    let b = four()
    b = sp(sp(b, 0, 0, 0), 1, 0, 1)
    b = sp(sp(b, 0, 1, 2), 1, 1, 2)
    b = sr(sr(b, 0, 0, '2026-12-12'), 1, 2, '2026-12-12')
    b = sp(b, 1, 4, 2)
    b = sr(b, 4, 2, '2026-12-13')
    const lines = sc(b, 'H')
    expect(lines.map((l) => l.ok)).toEqual([2, 2])
    expect(leaders(lines)).toEqual([0, 1])
  })

  it('a match day closes its picks from midnight, and crosses New Year', () => {
    let b = setMatchDay(four(), 0, '2026-12-12')
    b = setMatchDay(b, 6, '2027-01-03')
    expect(matchDay(b, 0)).toBe('2026-12-12')
    expect(matchDay(b, 6)).toBe('2027-01-03')
    expect(matchDay(b, 1)).toBeNull()
    expect(pickClosed(b, 0, '2026-12-11')).toBe(false)
    expect(pickClosed(b, 0, '2026-12-12')).toBe(true)
    expect(sp(b, 0, 0, 0, '2026-12-12').picks[0][0]).toBe(-1)
    expect(sp(b, 0, 0, 0, '2026-12-11').picks[0][0]).toBe(0)
    expect(setMatchDay(b, 0, 'nonsense')).toBe(b)
    expect(matchDay(setMatchDay(b, 0, null), 0)).toBeNull()
  })

  it('reminds the morning after, until the winners are in', () => {
    let b = setMatchDay(setMatchDay(four(), 0, '2026-12-12'), 1, '2026-12-12')
    expect(winnersToEnter(b, '2026-12-12')).toEqual({ n: 0, yesterday: false })
    expect(winnersToEnter(b, '2026-12-13')).toEqual({ n: 2, yesterday: true })
    expect(winnersToEnter(b, '2026-12-15')).toEqual({ n: 2, yesterday: false })
    b = sr(b, 0, 1, '2026-12-13')
    expect(winnersToEnter(b, '2026-12-13').n).toBe(1)
  })

  it('lists the latest results entered, newest first, and forgets an undone one', () => {
    let b = four()
    b = sr(b, 1, 3, '2026-12-12')
    b = sr(b, 0, 0, '2026-12-12')
    expect(latestResults(b)).toEqual([0, 1])
    b = ur(b, 0)
    expect(latestResults(b)).toEqual([1])
    expect(po(b, 4)[1]).toBe(3)
  })
})

import { picksForTomorrow, todaysGames } from './predict'
describe("today's and tomorrow's games", () => {
  const eight = () => ({ ...['A', 'B', 'C', 'D'].reduce((x, n, i) => sn(x, i, n), nb('m', '2026-12-11', { hand: true, size: 8 })), people: ['S'], picks: [Array(7).fill(-1), Array(7).fill(-1)] })
  it("lists today's games and counts tomorrow's without everyone's picks", () => {
    let b = setMatchDay(setMatchDay(eight(), 0, '2026-12-12'), 1, '2026-12-13')
    expect(todaysGames(b, '2026-12-12')).toEqual([0])
    expect(picksForTomorrow(b, '2026-12-12')).toBe(1)
    b = sp(b, 0, 1, 2)
    expect(picksForTomorrow(b, '2026-12-12')).toBe(1)
    b = sp(b, 1, 1, 3)
    expect(picksForTomorrow(b, '2026-12-12')).toBe(0)
  })
})

import { MAX_FLAGS, flagOf, setFlag } from './predict'
describe("players' flags (Hanna, 6 Dec 2026)", () => {
  it('remembers a country per name, can change it or take it away, and drops unknown countries', () => {
    let p = setFlag({ ...EMPTY_PREDICT }, 'Kaya Baysal', 'eng')
    expect(flagOf(p, 'Kaya Baysal')).toBe('eng')
    p = setFlag(p, 'Kaya Baysal', 'tr')
    expect(flagOf(p, 'Kaya Baysal')).toBe('tr')
    expect(setFlag(p, 'X', 'atlantis')).toBe(p)
    expect(flagOf(setFlag(p, 'Kaya Baysal', null), 'Kaya Baysal')).toBeNull()
    expect(cleanPredict({ ...p, flags: { 'Kaya Baysal': 'tr', Bad: 'zz' } }).flags).toEqual({ 'Kaya Baysal': 'tr' })
  })

  it(`keeps at most ${MAX_FLAGS} names, the newest, and the worst case stays within the budget`, () => {
    let p = { ...EMPTY_PREDICT }
    for (let i = 0; i < MAX_FLAGS + 20; i++) p = setFlag(p, `${i}`.padStart(30, 'x'), 'nl')
    expect(Object.keys(p.flags!)).toHaveLength(MAX_FLAGS)
    expect(flagOf(p, `${MAX_FLAGS + 19}`.padStart(30, 'x'))).toBe('nl')
    expect(predictBytes(cleanPredict(p))).toBeLessThanOrEqual(PREDICT_BUDGET)
  })
})

import { seedOf, setSeed } from './predict'
describe('seeds she types in (Hanna, 6 Dec 2026)', () => {
  it('sets, moves and takes away a seed, and the cleaner keeps only sensible ones', () => {
    let b = nb('w', '2026-12-11', { size: 8 })
    b = setSeed(b, 0, 1)
    expect(seedOf(b, 0)).toBe(1)
    b = setSeed(b, 4, 1)
    expect(seedOf(b, 0)).toBeNull()
    expect(seedOf(b, 4)).toBe(1)
    expect(setSeed(b, 2, 99)).toBe(b)
    expect(seedOf(setSeed(b, 4, null), 4)).toBeNull()
    const c = cleanPredict({ ...EMPTY_PREDICT, open: [{ ...b, seeds: { '4': 1, '5': 1, '6': 0, '99': 2, '7': 3 } }] })
    expect(c.open[0].seeds).toEqual({ '4': 1, '6': 0, '7': 3 })
  })
})

import { TOP32, top32Seed } from './top32'
import { isCountry } from './countries'
describe('Order of Merit seeds by themselves (Hanna, 6 Dec 2026)', () => {
  it('a top-32 name typed in the draw gets its seed, unless the slot or the number is taken', () => {
    expect(TOP32.players).toHaveLength(32)
    expect(new Set(TOP32.players.map(([n]) => n)).size).toBe(32)
    expect(TOP32.players.every(([, c]) => isCountry(c))).toBe(true)
    expect(top32Seed('  luke   LITTLER ')).toBe(1)
    expect(top32Seed('Someone Else')).toBeNull()
    expect(top32Seed('littler')).toBe(1)
    expect(top32Seed('Van Gerwen')).toBe(6)
    expect(top32Seed('Luke')).toBeNull()
    let b = sn(sn(nb('w', '2026-12-11', { size: 128 }), 0, 'Luke Littler'), 9, 'Gian van Veen')
    expect(seedOf(b, 0)).toBe(1)
    expect(seedOf(b, 9)).toBe(2)
    // a typed seed wins, and its number isn't given automatically to anyone else
    b = setSeed(b, 9, 7)
    expect(seedOf(b, 9)).toBe(7)
    b = setSeed(b, 20, 1)
    expect(seedOf(b, 0)).toBeNull()
    // clearing a top-32 player's seed keeps it cleared
    b = setSeed(b, 9, null)
    expect(seedOf(b, 9)).toBeNull()
    expect(cleanPredict({ ...EMPTY_PREDICT, open: [b] }).open[0].seeds?.['9']).toBe(0)
    // a smaller draw gets no seed above its size
    expect(seedOf(sn(nb('m', '2026-12-11', { size: 8 }), 0, 'Joe Cullen'), 0)).toBeNull()
  })
})

import { shortName } from './predict'
describe('short names on the cards and in the trees (Hanna, 6 Dec 2026)', () => {
  it('keeps the first initial and the whole surname', () => {
    expect(shortName('Dimitri Van den Bergh')).toBe('D. Van den Bergh')
    expect(shortName('Gary Anderson')).toBe('G. Anderson')
    expect(shortName('  Krzysztof   Ratajski ')).toBe('K. Ratajski')
    expect(shortName('England')).toBe('England')
  })
})
