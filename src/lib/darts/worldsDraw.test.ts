import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, flagOf, matchAt, matchDay, newBracket, seedOf, setFlag, setName } from './predict'
import { isCountry } from './countries'
import { TOP32 } from './top32'
import { WORLDS_2027, fillOfficialDraw, officialDrawFits } from './worldsDraw'

/** The official 2026/27 Worlds draw, filled in with one button (Hanna, 9 Dec 2026). */
describe('the official Worlds draw', () => {
  it('has 64 first-round matches, 128 different players, known countries and December days', () => {
    expect(WORLDS_2027.matches).toHaveLength(64)
    const names = WORLDS_2027.matches.flatMap(([a, , c]) => [a, c])
    expect(new Set(names).size).toBe(128)
    for (const [, ca, , cc, day] of WORLDS_2027.matches) {
      for (const c of [ca, cc]) expect(c === '' || isCountry(c)).toBe(true)
      expect(day >= '2026-12-11' && day <= '2026-12-19').toBe(true)
    }
    // every top-32 player is in it
    for (const [n] of TOP32.players) expect(names).toContain(n)
  })

  it('fills names, countries and days, gives the seeds by themselves and keeps what she filled in', () => {
    let b = newBracket('w', '2026-12-11', { hand: true, size: 128 })
    expect(officialDrawFits(b)).toBe(true)
    b = setName(b, 2, 'My own name')
    let p = setFlag({ ...EMPTY_PREDICT }, 'Christian Kist', 'de')
    const r = fillOfficialDraw(p, b)
    expect(r.filled).toBe(127)
    expect(r.bracket.names[0]).toBe('Luke Littler')
    expect(r.bracket.names[2]).toBe('My own name')
    expect(r.bracket.names[127]).toBe('Lisa Ashton')
    expect(seedOf(r.bracket, 0)).toBe(1)
    expect(seedOf(r.bracket, 64)).toBe(2) // Gian van Veen
    expect(flagOf(r.predict, 'Christian Kist')).toBe('de')
    expect(flagOf(r.predict, 'Kaya Baysal')).toBe('tr')
    expect(matchDay(r.bracket, 0)).toBe('2026-12-11')
    expect(matchDay(r.bracket, matchAt(128, 4, 0))).toBe('2027-01-01')
    expect(matchDay(r.bracket, matchAt(128, 6, 0))).toBe('2027-01-03')
    expect(matchDay(r.bracket, matchAt(128, 1, 0))).toBeNull()
    // a second time changes nothing
    p = r.predict
    const again = fillOfficialDraw(p, r.bracket)
    expect(again.filled).toBe(0)
    expect(again.bracket).toEqual(r.bracket)
  })

  it('is only for the 128-player Worlds of December 2026', () => {
    expect(officialDrawFits(newBracket('w', '2026-12-11', { size: 64 }))).toBe(false)
    expect(officialDrawFits(newBracket('m', '2026-12-11', { size: 128 }))).toBe(false)
    expect(officialDrawFits(newBracket('w', '2027-12-10', { size: 128 }))).toBe(false)
  })
})
