import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, cleanPredict, closesAt, deadPick, dutchClock, newBracket, pathMatch, pathOptions, pickClosed, scores, sessionOf, setMatchDay, setMatchSession, setName, setPick, setResult } from './predict'
import type { Bracket, Predict } from './predict'
import { clockOn, describeRound, fillMatchDays, keepsHerData, setPlayerPicks } from './predictMcp'

/** T-0219 (Hanna, 13 Dec 2026): picks close at 11:59 / 17:59 Dutch time on the day; path picks for later rounds of one session. */

const D = '2026-12-20'
/** an 8-player bracket, every match on D in the evening: quarter-finals 0–3, semi-finals 4–5, the final 6 */
const evening = (session: 'a' | 'e' = 'e') => {
  let b: Bracket = newBracket('e', '2026-12-18', { size: 8 })
  b = b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
  for (let m = 0; m < 7; m++) b = setMatchSession(setMatchDay(b, m, D), m, session)
  return b
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['e'], open: [b] })
// 13:00 Dutch time on D (12:00 UTC in winter)
const AFTERNOON = Date.parse(`${D}T12:00:00Z`)

describe('picks close at the session (T-0219)', () => {
  it('Dutch time, winter and summer, from a fixed clock', () => {
    expect(dutchClock(new Date('2026-12-13T10:59:00Z'))).toEqual({ day: '2026-12-13', time: '11:59' })
    expect(dutchClock(new Date('2026-07-01T09:59:00Z'))).toEqual({ day: '2026-07-01', time: '11:59' })
    expect(dutchClock(new Date('2026-12-13T23:30:00Z'))).toEqual({ day: '2026-12-14', time: '00:30' })
    expect(clockOn(D, AFTERNOON)).toBe('13:00')
    expect(clockOn('2026-12-19', AFTERNOON)).toBeUndefined()
  })

  it('an afternoon match closes at 11:59 on its day, an evening one at 17:59; no session is afternoon', () => {
    const e = evening('e')
    const a = evening('a')
    const none = { ...a, sess: undefined }
    expect(sessionOf(none, 0)).toBe('a')
    expect(closesAt(e, 0)).toBe(`${D}T17:59`)
    expect(closesAt(none, 0)).toBe(`${D}T11:59`)
    expect(pickClosed(a, 0, D, '11:58')).toBe(false)
    expect(pickClosed(a, 0, D, '11:59')).toBe(true)
    expect(pickClosed(none, 0, D, '11:59')).toBe(true)
    expect(pickClosed(e, 0, D, '17:58')).toBe(false)
    expect(pickClosed(e, 0, D, '17:59')).toBe(true)
    expect(pickClosed(e, 0, '2026-12-19', '23:59')).toBe(false)
    expect(pickClosed(e, 0, '2026-12-21', '00:00')).toBe(true)
    // without a time, the whole day counts, as before
    expect(pickClosed(e, 0, D)).toBe(true)
    expect(setPick(e, 0, 0, 0, D, '17:00').picks[0][0]).toBe(0)
    expect(setPick(e, 0, 0, 0, D, '18:00')).toBe(e)
  })

  it('sessions are one letter a match, trimmed, cleaned, and old brackets without them still load', () => {
    let b = evening('a')
    b = setMatchSession(b, 6, 'e')
    expect(b.sess).toBe('aaaaaae')
    b = setMatchSession(setMatchSession(newBracket('e', '2026-12-18', { size: 8 }), 2, 'e'), 2, null)
    expect(b.sess).toBeUndefined()
    expect(cleanPredict(of({ ...evening(), sess: 'eex' })).open[0].sess).toBeUndefined()
    expect(cleanPredict(of({ ...evening(), sess: '-e' })).open[0].sess).toBe('-e')
    const old = { ...evening(), sess: undefined }
    expect(cleanPredict(of(old)).open[0]).toEqual(old)
  })
})

describe('path picks (T-0219)', () => {
  it('a later match in the same session is picked from your own winners before it', () => {
    let b = evening()
    expect(pathMatch(b, 4)).toBe(true)
    expect(pathMatch(b, 6)).toBe(true)
    expect(pathOptions(b, 0, 4)).toEqual([])
    b = setPick(setPick(b, 0, 0, 1, D, '12:00'), 0, 1, 2, D, '12:00')
    expect(pathOptions(b, 0, 4)).toEqual([1, 2])
    expect(setPick(b, 0, 4, 3, D, '12:00')).toBe(b)
    b = setPick(b, 0, 4, 2, D, '12:00')
    expect(b.picks[0][4]).toBe(2)
    // the final: from her semi-final picks
    expect(pathOptions(b, 0, 6)).toEqual([2])
    // closed at 17:59
    expect(setPick(b, 0, 4, 1, D, '17:59')).toBe(b)
  })

  it('a later match on another day or session is not a path match', () => {
    let b = evening()
    b = setMatchSession(setMatchDay(b, 4, '2026-12-21'), 4, 'a')
    expect(pathMatch(b, 4)).toBe(false)
    expect(setPick(b, 0, 4, 0, D, '12:00')).toBe(b)
  })

  it('scores when that player really wins the match; a player already out is a dead pick', () => {
    let b = evening()
    b = setPick(setPick(setPick(b, 0, 0, 0, D, '12:00'), 0, 1, 2, D, '12:00'), 0, 4, 2, D, '12:00')
    b = setResult(b, 0, 1, D)
    // Player 1 lost: her path to match 4 had Player 1, not Player 3, so her pick (Player 3) still lives
    expect(deadPick(b, 2, 4)).toBe(false)
    b = setResult(b, 1, 3, D)
    expect(deadPick(b, 2, 4)).toBe(true)
    b = setResult(b, 4, 3, D)
    expect(scores(b, 'Hanna')[0].ok).toBe(0)
    let c = evening()
    c = setPick(setPick(setPick(c, 0, 0, 0, D, '12:00'), 0, 1, 2, D, '12:00'), 0, 4, 2, D, '12:00')
    c = setResult(setResult(setResult(c, 0, 0, D), 1, 2, D), 4, 2, D)
    expect(scores(c, 'Hanna')[0].ok).toBe(3)
  })
})

describe('the MCP and sessions (T-0219)', () => {
  it('set_match_days takes a session only where none is set; the guarantee keeps hers', () => {
    let b = evening()
    b = { ...b, sess: undefined }
    b = setMatchSession(b, 1, 'e')
    const c = fillMatchDays(of(b), 0, [{ match: 0, session: 'evening' }, { match: 1, session: 'afternoon' }, { match: 2, session: 'night' }], '2026-12-13', AFTERNOON)
    expect(c.predict.open[0].sess).toBe('ee')
    expect(c.refused.map((r) => r.reason)).toEqual(['session: already evening, kept', 'session: "afternoon" or "evening"'])
    expect(keepsHerData(c.predict, { ...c.predict, open: [setMatchSession(c.predict.open[0], 1, 'a')] }, '2026-12-13')).toBe('a match session')
  })

  it('get_round shows the session, the closing time and path matches; Claude makes a path pick', () => {
    let b = evening()
    const p = setPlayerPicks(of(b), 0, [{ match: 0, player: 'Player 1' }, { match: 1, player: 'Player 4' }], D, AFTERNOON).predict
    const c = setPlayerPicks(p, 0, [{ match: 4, player: 'Player 4' }, { match: 5, player: 'Player 5' }], D, AFTERNOON)
    expect(c.done).toEqual([{ match: 4, player: 'Player 4' }])
    expect(c.refused[0].reason).toContain('not on your path')
    b = c.predict.open[0]
    const sf = describeRound(c.predict, 0, 1, D, AFTERNOON).matches[0]
    expect(sf).toMatchObject({ session: 'evening', picks_close: `${D}T17:59`, picks_closed: false, path_pick: true, claude_pick: 'Player 4' })
    expect(setPlayerPicks(c.predict, 0, [{ match: 5, player: 'Player 5' }], D, Date.parse(`${D}T17:00:00Z`)).refused[0].reason).toBe('picks closed: its session has started')
  })
})
