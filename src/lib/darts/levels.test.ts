import { describe, expect, it } from 'vitest'
import { addDays } from '../insightsMore'
import type { DartsFinish, DartsPages } from './pages'
import { play501 } from './game'
import type { Game } from './game'
import { LEVELS_MAX, cleanLevels, levelOf, levelsOf, mergeLevels, setLevel, withLevels } from './levels'
import type { MatchLevels } from './levels'
import { dartsRecord } from './part2'
import { FLIGHTS, flightHint, isEarned } from './rewards'
import { matchHistory } from './history'
import { cleanDarts } from './store'
import type { Darts } from './store'
import { mergeRoom } from '../gamesRoom'

/** Easy, normal or hard per 501 match (T-0207, Hanna 13 December 2026). */

const FROM = '2026-01-01'
const day = (n: number) => addDays(FROM, n)
function history(per: number): DartsPages {
  const out: DartsPages = {}
  for (let i = 1; i <= 28; i++) out[addDays(FROM, -i)] = { pages: per, books: { old: per } }
  return out
}
const finish = (n: number): DartsFinish => ({ day: day(n), bookId: 'a', title: 'Book a', pages: 300, lastOfSeries: false })
/** she wins a leg every day: 9 legs, match 1 won on day 8 */
function winning(days = 9) {
  const by = history(30)
  const fin: DartsFinish[] = []
  for (let i = 0; i < days; i++) {
    by[day(i)] = { pages: 600, books: { a: 600 } }
    fin.push(finish(i))
  }
  return { by, fin }
}
const at = (l: Partial<Record<number, 'e' | 'n' | 'h'>>) => (n: number) => {
  const c = l[n]
  return c === 'e' || c === 'h' ? c : undefined
}
const levels = (s: number, x: string, a = 1): MatchLevels => ({ a, s, x })

describe('The Bookworm on easy, normal and hard', () => {
  it("easy scales The Bookworm's day by 0.8, hard by 1.2, normal as it was", () => {
    const by = history(30)
    const play = (l?: 'e' | 'h') => play501(by, [], { from: FROM, today: day(1), ...(l && { level: at({ 1: l }) }) })
    expect(play().legs[0].wormLeft).toBe(501 - 30)
    expect(play('e').legs[0].wormLeft).toBe(501 - 24)
    expect(play('h').legs[0].wormLeft).toBe(501 - 36)
    expect(play('e').matches[0].level).toBe('e')
    expect(play().matches[0]).not.toHaveProperty('level')
    // for the whole match: still × 0.8 ten days in
    const ten = play501(by, [], { from: FROM, today: day(10), level: at({ 1: 'e' }) })
    const normalTen = play501(by, [], { from: FROM, today: day(10) })
    expect((501 - ten.current.wormLeft) / (501 - normalTen.current.wormLeft)).toBeCloseTo(0.8, 1)
    // so The Bookworm takes longer to win a leg on easy, and less long on hard
    const firstWin = (l?: 'e' | 'h') => play501(by, [], { from: FROM, today: day(80), ...(l && { level: at({ 1: l }) }) }).legs[0].end!
    expect(firstWin('e') > firstWin()).toBe(true)
    expect(firstWin('h') < firstWin()).toBe(true)
  })

  it('on top of its factor', () => {
    const g = play501(history(30), [], { from: FROM, today: day(1), factorStart: 1.25, level: at({ 1: 'h' }) })
    expect(g.legs[0].wormLeft).toBe(501 - Math.round(30 * 1.25 * 1.2))
  })

  it("an easy match leaves The Bookworm's factor alone, won or lost; hard moves it as usual", () => {
    const { by, fin } = winning()
    expect(play501(by, fin, { from: FROM, today: day(9) }).factor).toBeCloseTo(1.05)
    expect(play501(by, fin, { from: FROM, today: day(9), level: at({ 1: 'e' }) }).factor).toBe(1)
    expect(play501(by, fin, { from: FROM, today: day(9), level: at({ 1: 'h' }) }).factor).toBeCloseTo(1.05)
    const lostEasy = play501(history(30), [], { from: FROM, today: day(250), level: at({ 1: 'e' }) })
    expect(lostEasy.matches[0].winner).toBe('worm')
    expect(lostEasy.matches[1].factor).toBe(1)
    expect(play501(history(30), [], { from: FROM, today: day(250) }).matches[1].factor).toBeCloseTo(0.95)
  })

  it('only the chosen match: the next one is normal again', () => {
    const { by, fin } = winning(12)
    const g = play501(by, fin, { from: FROM, today: day(12), level: at({ 1: 'h' }) })
    expect(g.matches[0].level).toBe('h')
    expect(g.matches[1]).not.toHaveProperty('level')
  })
})

describe('rewards on easy and hard', () => {
  const won = (l?: 'e' | 'h'): Game => {
    const { by, fin } = winning()
    return play501(by, fin, { from: FROM, today: day(9), ...(l && { level: at({ 1: l }) }) })
  }

  it("easy wins don't count for match flights or the match-winner barrel; legs still do", () => {
    expect(dartsRecord(won()).matchesWon).toBe(1)
    const easy = dartsRecord(won('e'))
    expect(easy.matchesWon).toBe(0)
    expect(easy.hardWins ?? 0).toBe(0)
    expect(easy.legsWon).toBe(9)
  })

  it('a hard win counts as a match won and as a hard win', () => {
    const r = dartsRecord(won('h'))
    expect(r.matchesWon).toBe(1)
    expect(r.hardWins).toBe(1)
  })

  it('5 hard wins unlock the Strong arm flight', () => {
    const f = FLIGHTS.find((x) => x.hard === 5)!
    expect(f.id).toMatch(/^[a-z0-9-]{1,12}$/)
    const base = { legsWon: 0, matchesWon: 5, had180: false, nineDarter: false }
    expect(isEarned(f, { ...base, hardWins: 4 })).toBe(false)
    expect(flightHint(f, { ...base, hardWins: 4 })).toBe('1 more hard match won')
    expect(isEarned(f, { ...base, hardWins: 5 })).toBe(true)
    const designs = FLIGHTS.map((x) => `${x.pattern}:${x.colours.join()}`)
    expect(new Set(designs).size).toBe(designs.length)
  })

  it('the match history marks a hard win 💪', () => {
    expect(matchHistory(won('h'))[0]).toMatchObject({ won: true, level: 'h', hardWin: true })
    expect(matchHistory(won('e'))[0]).toMatchObject({ won: true, level: 'e' })
    expect(matchHistory(won('e'))[0]).not.toHaveProperty('hardWin')
    expect(matchHistory(won())[0]).not.toHaveProperty('level')
  })
})

describe('saving her choices', () => {
  it('only on the match’s first day: a choice made after day 1 is ignored', () => {
    const first = setLevel(undefined, 12, 'e', { start: '2026-12-13', today: '2026-12-13', at: 5 })
    expect(first).toEqual({ a: 5, s: 12, x: 'e' })
    // changing it on day 1 is fine
    const switched = setLevel(first, 12, 'h', { start: '2026-12-13', today: '2026-12-13', at: 6 })
    expect(levelOf(switched, 12)).toBe('h')
    // day 2: locked, nothing changes
    expect(setLevel(switched, 12, 'e', { start: '2026-12-13', today: '2026-12-14', at: 7 })).toBe(switched)
    expect(setLevel(undefined, 13, 'h', { start: '2026-12-13', today: '2026-12-14', at: 7 })).toBeUndefined()
  })

  it('one character per match, from the first one answered', () => {
    let l = setLevel(undefined, 12, 'e', { start: 'd', today: 'd', at: 1 })
    l = setLevel(l, 15, 'h', { start: 'd', today: 'd', at: 2 })
    l = setLevel(l, 16, 'n', { start: 'd', today: 'd', at: 3 })
    expect(l).toEqual({ a: 3, s: 12, x: 'e..hn' })
    expect([11, 12, 13, 15, 16, 17].map((n) => levelOf(l, n))).toEqual([undefined, 'e', undefined, 'h', 'n', undefined])
    // play501 only plays easy and hard; normal is normal
    const f = levelsOf({ x: l })
    expect([12, 13, 15, 16].map(f)).toEqual(['e', undefined, 'h', undefined])
  })

  it('two devices: every answer kept, a match both answered goes to the copy changed last', () => {
    const phone = levels(12, 'e..h', 100)
    const laptop = levels(15, 'nh', 200)
    expect(mergeLevels(phone, laptop)).toEqual({ a: 200, s: 12, x: 'e..nh' })
    expect(mergeLevels(laptop, phone)).toEqual({ a: 200, s: 12, x: 'e..nh' })
    expect(mergeLevels(phone, undefined)).toBe(phone)
    // merging again changes nothing
    const m = mergeLevels(phone, laptop)
    expect(mergeLevels(m, laptop)).toEqual(m)
    // and in the games room
    expect(mergeRoom({ lv: phone }, { lv: laptop }).lv).toEqual(m)
  })

  it('a saved copy is cleaned; the oldest go first past LEVELS_MAX', () => {
    expect(cleanLevels({ a: 1, s: 3, x: '..e.' })).toEqual({ a: 1, s: 5, x: 'e' })
    expect(cleanLevels({ a: 1, s: 3, x: '...' })).toBeUndefined()
    expect(cleanLevels({ a: 1, s: 0, x: 'e' })).toBeUndefined()
    expect(cleanLevels({ a: 1, s: 1, x: 'ex' })).toBeUndefined()
    expect(cleanLevels({ a: -1, s: 1, x: 'e' })).toBeUndefined()
    expect(cleanLevels('e')).toBeUndefined()
    const long = cleanLevels({ a: 1, s: 1, x: 'e' + 'h'.repeat(LEVELS_MAX) })!
    expect(long.x).toHaveLength(LEVELS_MAX)
    expect(long.s).toBe(2)
  })

  it('is held in memory with the darts settings, never saved in the extras entry', () => {
    const l = levels(1, 'h')
    const d = withLevels<Darts>({ k: FROM }, l)
    expect(d.x).toBe(l)
    expect(cleanDarts(d)).toEqual({ k: FROM })
    expect(withLevels(d, l)).toBe(d)
    expect(withLevels(d, undefined)).toEqual({ k: FROM })
  })
})
