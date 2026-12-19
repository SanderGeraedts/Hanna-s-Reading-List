import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, NONE, cleanPredict, matchDay, newBracket, setMatchDay, setName, setPeople, setPick, setResult } from './predict'
import type { Bracket, Predict } from './predict'
import {
  McpInputError,
  PLAYER,
  commit,
  currentRound,
  describeBrackets,
  describeRound,
  describeTop,
  setTopList,
  fillDraw,
  fillMatchDays,
  fillResults,
  findBracket,
  keepsHerData,
  roundIndex,
  setPlayerPicks,
} from './predictMcp'

/** T-0172 (D-0137): what Claude may read and change in her brackets, and what it never may. */

const TODAY = '2026-12-12'
const NOW = 1_800_000_000_000
const named = (b: Bracket) => b.names.reduce((x, _, i) => setName(x, i, `Player ${i + 1}`), b)
/** an 8-player draw: matches 0–3 round 1, 4–5 semi-finals, 6 the final */
const drawn = () => named(newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' }))
const of = (...open: Bracket[]): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open })
/** Hanna and Sander have picked match 0; match 1 is today (closed) */
const withHer = () => {
  let b = setPeople(drawn(), ['Sander'])
  b = setPick(b, 0, 0, 0)
  b = setPick(b, 1, 0, 1)
  b = setMatchDay(b, 1, TODAY)
  return b
}

describe('finding brackets and rounds', () => {
  it('by id or index, else a clear error', () => {
    const p = of(drawn())
    expect(findBracket(p, 'w:2026-12-11')).toBe(0)
    expect(findBracket(p, 0)).toBe(0)
    expect(() => findBracket(p, 'w:2025-12-11')).toThrow(McpInputError)
    expect(() => findBracket(p, 3)).toThrow(McpInputError)
  })
  it('rounds by number or label', () => {
    expect(roundIndex(8, 1)).toBe(0)
    expect(roundIndex(8, 'final')).toBe(2)
    expect(roundIndex(8, 'Semi-finals')).toBe(1)
    expect(roundIndex(8, '2')).toBe(1)
    expect(() => roundIndex(8, 4)).toThrow(McpInputError)
  })
  it('the current round is the first with a match still open', () => {
    let b = drawn()
    expect(currentRound(b, TODAY)).toBe(0)
    for (const m of [0, 1, 2, 3]) b = setResult(b, m, 2 * m, TODAY)
    expect(currentRound(b, TODAY)).toBe(1)
  })
})

describe('reading', () => {
  it('lists the brackets with people, room and empty slots', () => {
    const b = setName(withHer(), 5, '')
    const [x] = describeBrackets(of(b), TODAY)
    expect(x).toMatchObject({ id: 'w:2026-12-11', tournament: 'World Championship', size: 8, people: ['Hanna', 'Sander'], claude_plays: false, room_for_claude: true, empty_slots: [5] })
    expect(x.current_round).toEqual({ number: 1, label: 'Quarter-finals' })
  })
  it("a round shows players, days, closed picks, winners and only Claude's pick", () => {
    const p = setPlayerPicks(of(withHer()), 0, [{ match: 2, player: 'Player 6' }], TODAY, NOW).predict
    const r = describeRound(p, 0, 0, TODAY)
    expect(r.matches[0]).toMatchObject({ match: 0, slots: [0, 1], picks_closed: false, winner: null, claude_pick: null })
    expect(r.matches[0].players[0]).toMatchObject({ slot: 0, name: 'Player 1' })
    expect(r.matches[1]).toMatchObject({ day: TODAY, picks_closed: true })
    expect(r.matches[2].claude_pick).toBe('Player 6')
    expect(JSON.stringify(r)).not.toContain('Sander')
  })
  it('an empty slot shows as a player without a name', () => {
    const r = describeRound(of(setName(drawn(), 1, '')), 0, 0, TODAY)
    expect(r.matches[0].players[1]).toEqual({ slot: 1, name: null, seed: null, country: null })
  })
})

describe("set_picks: only Claude's own picks", () => {
  it('adds Claude and sets its picks, leaving every other row alone', () => {
    const before = of(withHer())
    const c = setPlayerPicks(before, 0, [{ match: 0, player: 'Player 2' }, { match: 2, player: 4 }], TODAY, NOW)
    const b = c.predict.open[0]
    expect(b.people).toEqual(['Sander', PLAYER])
    expect(b.picks[2][0]).toBe(1)
    expect(b.picks[2][2]).toBe(4)
    expect(b.picks[0]).toEqual(before.open[0].picks[0])
    expect(b.picks[1]).toEqual(before.open[0].picks[1])
    expect(c.predict.at).toBe(NOW)
    expect(c.done).toEqual([{ match: 0, player: 'Player 2' }, { match: 2, player: 'Player 5' }])
  })
  it('refuses closed matches, results in, unknown players and outsiders, with reasons', () => {
    let b = withHer()
    b = setResult(b, 3, 6, TODAY)
    const c = setPlayerPicks(of(b), 0, [{ match: 1, player: 2 }, { match: 3, player: 7 }, { match: 4, player: 0 }, { match: 0, player: 'Player 3' }, { match: 99, player: 1 }], TODAY, NOW)
    expect(c.changed).toBe(false)
    expect(c.refused.map((r) => r.reason)).toEqual([
      'picks closed: its session has started',
      'its real result is in',
      'both players are not known yet',
      '"Player 3" does not play this match',
      'no such match',
    ])
    // nothing picked: Claude isn't added either
    expect(c.predict.open[0].people).toEqual(['Sander'])
  })
  it('uses the row of a Claude already there', () => {
    const b = setPeople(drawn(), ['Claude', 'Sander'])
    const c = setPlayerPicks(of(b), 0, [{ match: 0, player: 'P. 1' }], TODAY, NOW)
    expect(c.predict.open[0].people).toEqual(['Claude', 'Sander'])
    expect(c.predict.open[0].picks[1][0]).toBe(0)
  })
  it('no room with three others already', () => {
    const b = setPeople(drawn(), ['A', 'B', 'C'])
    expect(() => setPlayerPicks(of(b), 0, [{ match: 0, player: 0 }], TODAY, NOW)).toThrow(/no room for Claude/)
  })
  it('a newer at than before, even with a clock behind', () => {
    const p = of(drawn())
    expect(setPlayerPicks(p, 0, [{ match: 0, player: 0 }], TODAY, 5).predict.at).toBe(1001)
  })
  it('rejects a list that is missing or too long', () => {
    expect(() => setPlayerPicks(of(drawn()), 0, 'x', TODAY)).toThrow(McpInputError)
    expect(() => setPlayerPicks(of(drawn()), 0, Array(161).fill({ match: 0, player: 0 }), TODAY)).toThrow(McpInputError)
  })
})

describe('set_draw: only empty slots', () => {
  it('fills empty slots, refuses typed ones, and sets a country only for a name without one', () => {
    let b = setName(setName(drawn(), 2, ''), 3, '')
    b = setName(b, 4, '')
    const p = { ...of(b), flags: { 'New Two': 'be' } }
    const c = fillDraw(
      p,
      0,
      [
        { slot: 2, name: 'New One', country: 'nl' },
        { slot: 3, name: 'New Two', country: 'de' },
        { slot: 0, name: 'Someone' },
        { slot: 4, name: 'Player 2' },
        { slot: 8, name: 'X' },
      ],
      TODAY,
      NOW,
    )
    const out = c.predict.open[0]
    expect(out.names.slice(0, 5)).toEqual(['Player 1', 'Player 2', 'New One', 'New Two', ''])
    expect(c.predict.flags).toEqual({ 'New Two': 'be', 'New One': 'nl' })
    expect(c.done).toEqual([
      { slot: 2, name: 'New One', country: 'Netherlands' },
      { slot: 3, name: 'New Two', country: 'kept: this name already has a country' },
    ])
    expect(c.refused).toEqual([
      { slot: 0, reason: 'that slot already has a name' },
      { slot: 4, reason: 'that name is already in the draw' },
      { reason: 'no such slot: use 0 to 7' },
    ])
    expect(out.size).toBe(8)
    expect(out.seeds).toBeUndefined()
  })
  it('never sets a country over a top-32 one', () => {
    const c = fillDraw(of(setName(drawn(), 0, '')), 0, [{ slot: 0, name: 'Luke Littler', country: 'nl' }], TODAY, NOW)
    expect(c.predict.flags).toBeUndefined()
    expect(c.done[0].country).toMatch(/^kept/)
  })
})

describe('set_match_days: only open matches', () => {
  it('sets days of open matches and refuses closed ones and results', () => {
    let b = withHer()
    b = setResult(b, 2, 4, TODAY)
    const c = fillMatchDays(
      of(b),
      0,
      [
        { match: 0, day: '2026-12-14' },
        { match: 1, day: '2026-12-15' },
        { match: 2, day: '2026-12-15' },
        { match: 3, day: '14-12-2026' },
        { match: 6, day: '2027-01-03' },
      ],
      TODAY,
      NOW,
    )
    const out = c.predict.open[0]
    expect(matchDay(out, 0)).toBe('2026-12-14')
    expect(matchDay(out, 1)).toBe(TODAY)
    expect(matchDay(out, 6)).toBe('2027-01-03')
    expect(c.refused.map((r) => [r.match, r.reason])).toEqual([
      [1, 'picks closed: its session has started'],
      [2, 'its real result is in'],
      [3, 'give the day as yyyy-mm-dd'],
    ])
  })
  it('refuses a day that does not fit the tournament', () => {
    const c = fillMatchDays(of(drawn()), 0, [{ match: 0, day: '2030-12-14' }], TODAY, NOW)
    expect(c.refused[0].reason).toBe('that day does not fit the tournament')
  })
})

describe('set_results: only new, played results', () => {
  it('enters winners in match order, refusing existing, unknown and future ones', () => {
    let b = withHer()
    b = setResult(b, 0, 0, TODAY)
    b = setMatchDay(b, 3, '2026-12-20')
    const c = fillResults(
      of(b),
      0,
      [
        { match: 4, winner: 'Player 3' },
        { match: 1, winner: 'Player 3' },
        { match: 0, winner: 'Player 2' },
        { match: 3, winner: 'Player 7' },
        { match: 5, winner: 'Player 5' },
      ],
      TODAY,
      NOW,
    )
    const out = c.predict.open[0]
    expect(out.res[0]).toBe(0)
    expect(out.res[1]).toBe(2)
    expect(out.res[4]).toBe(2)
    expect(out.res[3]).toBe(NONE)
    expect(c.refused.map((r) => [r.match, r.reason])).toEqual([
      [0, 'it already has a result'],
      [3, 'not played yet: its day is 2026-12-20'],
      [5, 'both players are not known yet'],
    ])
    // picks unchanged
    expect(out.picks).toEqual(b.picks)
  })
})

describe('the guarantee', () => {
  const base = () => of(withHer())
  const changed = (f: (b: Bracket) => Bracket) => {
    const p = base()
    return { ...p, open: [f(p.open[0])] }
  }
  it('passes a change to Claude only', () => {
    const p = base()
    expect(keepsHerData(p, setPlayerPicks(p, 0, [{ match: 0, player: 0 }], TODAY, NOW).predict, TODAY)).toBeNull()
  })
  it("catches her picks, others' picks, names, seeds, results, people and closed days", () => {
    const p = base()
    expect(keepsHerData(p, changed((b) => setPick(b, 0, 0, 1)), TODAY)).toMatch(/picks/)
    expect(keepsHerData(p, changed((b) => setPick(b, 1, 0, 0)), TODAY)).toMatch(/picks/)
    expect(keepsHerData(p, changed((b) => setName(b, 0, 'Other')), TODAY)).toMatch(/name/)
    expect(keepsHerData(p, changed((b) => ({ ...b, seeds: { '0': 1 } })), TODAY)).toMatch(/seeds/)
    expect(keepsHerData(p, changed((b) => setPeople(b, ['Sandra'])), TODAY)).toMatch(/people/)
    expect(keepsHerData(p, changed((b) => setPeople(b, ['Sander', 'Bob'])), TODAY)).toMatch(/people/)
    expect(keepsHerData(p, changed((b) => setMatchDay(b, 1, '2026-12-20')), TODAY)).toMatch(/day/)
    const r = { ...p, open: [setResult(p.open[0], 0, 0, TODAY)] }
    expect(keepsHerData(r, { ...r, open: [{ ...r.open[0], res: r.open[0].res.map(() => NONE) }] }, TODAY)).toMatch(/result/)
    expect(keepsHerData({ ...p, flags: { A: 'nl' } }, { ...p, flags: { A: 'be' } }, TODAY)).toMatch(/country/)
    expect(keepsHerData(p, { ...p, tick: [] }, TODAY)).toMatch(/ticked/)
  })
  it('commit refuses a change that would lose her data', () => {
    const p = base()
    expect(() => commit(p, changed((b) => setPick(b, 0, 0, 1)), TODAY, NOW)).toThrow(/Refused/)
  })
})

describe('set_top32 and get_top32', () => {
  const players = () => Array.from({ length: 32 }, (_, i) => ({ name: i === 0 ? 'New One' : `Player Top ${i}`, country: i === 0 ? 'NL' : 'eng' }))
  it('saves a valid newer list, bumps at, and get_top32 shows it as saved', () => {
    const p = of(withHer())
    expect(describeTop(p).source).toBe('built-in')
    const c = setTopList(p, { updated: TODAY, players: players() }, TODAY, NOW)
    expect(c.changed).toBe(true)
    expect(c.predict.at).toBe(NOW)
    expect(c.predict.top?.players[0]).toEqual(['New One', 'nl'])
    expect(c.predict.open).toEqual(p.open)
    const t = describeTop(c.predict)
    expect(t).toMatchObject({ source: 'saved', updated: TODAY })
    expect(t.players[0]).toEqual({ seed: 1, name: 'New One', country: 'Netherlands' })
  })
  it('refuses a wrong count, unknown country, double name, bad, old or future day', () => {
    const p = of(drawn())
    const bad = (args: unknown) => () => setTopList(p, args, TODAY, NOW)
    expect(bad({ updated: TODAY, players: players().slice(1) })).toThrow(/exactly 32/)
    expect(bad({ updated: TODAY, players: players().map((x, i) => (i === 4 ? { ...x, country: 'zz' } : x)) })).toThrow(/unknown country/)
    expect(bad({ updated: TODAY, players: players().map((x, i) => (i === 4 ? { ...x, name: 'new one' } : x)) })).toThrow(/different/)
    expect(bad({ updated: '12-12-2026', players: players() })).toThrow(McpInputError)
    expect(bad({ updated: '2026-01-01', players: players() })).toThrow(/built-in/)
    expect(bad({ updated: '2027-01-01', players: players() })).toThrow(/after today/)
  })
  it('seeds shown by get_round follow the saved list', () => {
    let b = setName(drawn(), 0, 'New One')
    b = setName(b, 1, 'Luke Littler')
    const c = setTopList(of(b), { updated: TODAY, players: players() }, TODAY, NOW)
    const r = describeRound(c.predict, 0, 0, TODAY)
    expect(r.matches[0].players[0]?.seed).toBe(1)
    expect(r.matches[0].players[1]?.seed).toBeNull()
  })
})
