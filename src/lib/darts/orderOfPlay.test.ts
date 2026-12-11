import { describe, expect, it } from 'vitest'
import { ORDER_OF_PLAY_2027, inPlayingOrder, localStart, matchTime, matchTimeLine } from './orderOfPlay'
import { WORLDS_2027, fillOfficialDraw } from './worldsDraw'
import { matchAt, newBracket, setResult } from './predict'
import type { Predict } from './predict'

const filled = () => fillOfficialDraw({} as Predict, newBracket('w', '2026-12-11', { size: 128 })).bracket
const AMS = 'Europe/Amsterdam'

describe('the Worlds order of play (Hanna, 11 Dec 2026, T-0194)', () => {
  it('has every first-round match once, on the same day as the draw', () => {
    const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const seen = new Map<string, string>()
    for (const s of ORDER_OF_PLAY_2027) for (const [a, c] of s.matches) seen.set([plain(a), plain(c)].sort().join('|'), s.day)
    expect(seen.size).toBe(64)
    for (const [a, , c, , day] of WORLDS_2027.matches) expect(seen.get([plain(a), plain(c)].sort().join('|'))).toBe(day)
  })

  it('opening night: Littler v Kist is the evening session\'s third match, from 20:00 in the Netherlands', () => {
    const b = filled()
    const t = matchTime(b, 0, AMS)
    expect(t).toMatchObject({ session: 'Evening', no: 3, of: 4, from: '20:00' })
    expect(matchTimeLine(t!)).toBe('Evening · match 3 of 4 · from 20:00')
  })

  it('an afternoon match starts 13:30 Dutch time', () => {
    // match 4 in bracket order: Scott Williams v Jeffrey de Zwaan, Saturday afternoon's first
    expect(matchTime(filled(), 3, AMS)).toMatchObject({ session: 'Afternoon', no: 1, of: 4, from: '13:30' })
  })

  it('shows nothing for a match whose order of play is not out yet, or whose players are not known', () => {
    let b = filled()
    expect(matchTime(b, matchAt(128, 1, 0), AMS)).toBeNull()
    b = setResult(setResult(b, 0, 0, '2026-12-12'), 1, 2, '2026-12-12')
    expect(matchTime(b, matchAt(128, 1, 0), AMS)).toBeNull()
  })

  it('finds a later-round match by its players once it is added', () => {
    let b = filled()
    b = setResult(setResult(b, 0, 0, '2026-12-12'), 1, 2, '2026-12-12')
    const later = [{ day: '2026-12-20', gmt: '19:00', matches: [['Someone', 'Else'], ['Maik Kuivenhoven', 'Luke Littler']] as const }]
    expect(matchTime(b, matchAt(128, 1, 0), AMS, later)).toMatchObject({ session: 'Evening', no: 2, of: 2, from: '20:00' })
  })

  it('only for the official Worlds bracket', () => {
    expect(matchTime({ ...filled(), code: 'x' }, 0, AMS)).toBeNull()
  })

  it('converts the UK start to the device clock', () => {
    expect(localStart({ day: '2027-01-03', gmt: '20:00' }, AMS)).toBe('21:00')
    expect(localStart({ day: '2027-01-03', gmt: '20:00' }, 'Europe/London')).toBe('20:00')
  })
})

describe("today's games in playing order (Hanna, 11 Dec 2026)", () => {
  it('opening night: Cullen, Hopp, Littler, De Graaf; a match without a time goes last', () => {
    const b = filled()
    // bracket order on 11 Dec: Littler (0), Cullen (2), De Graaf (11), Hopp (61); plus a round-2 match
    const r2 = matchAt(128, 1, 0)
    expect(inPlayingOrder(b, [0, 2, r2, 11, 61], AMS)).toEqual([2, 61, 0, 11, r2])
  })
})
