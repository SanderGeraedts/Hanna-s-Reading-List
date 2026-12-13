import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, cleanPredict, newBracket, recordsOf, setName, setRecord, setResult, setStat, statsOf } from './predict'
import type { Bracket, Predict } from './predict'
import { describeBrackets, describeRound, fillRecords, fillResults, fillStats, keepsHerData } from './predictMcp'

/** T-0209: Claude fills match stats and records through the bracket MCP server, only where they are empty. */

const TODAY = '2026-12-13'
const NOW = 1_800_000_000_000
const named = (b: Bracket) => b.names.reduce((x, _, i) => setName(x, i, `Player ${i + 1}`), b)
/** an 8-player draw: matches 0–3 round 1; match 0 won by its second player (slot 1) */
const played = () => setResult(named(newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })), 0, 1, TODAY)
const of = (b: Bracket, extra: Partial<Predict> = {}): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b], ...extra })

describe('set_results with stats', () => {
  it('enters the result and its stats, winner and loser in the right places', () => {
    const c = fillResults(
      of(played()),
      0,
      [{ match: 1, winner: 'Player 4', winner_average: 101.37, loser_average: '95.5', winner_180s: 6, loser_180s: 2, winner_big_fishes: 1, loser_big_fishes: 0 }],
      TODAY,
      NOW,
    )
    expect(c.changed).toBe(true)
    // match 1 is slot 2 v slot 3; slot 3 (Player 4) won, so the second side is the winner
    expect(statsOf(c.predict.open[0], 1)).toMatchObject({ avg: [955, 1014], t: [2, 6], f: [0, 1], co: [null, null], ch: [null, null] })
    expect(c.done[0]).toMatchObject({ match: 1, winner: 'Player 4', stats: ['winner_average', 'loser_average', 'winner_180s', 'loser_180s', 'winner_big_fishes', 'loser_big_fishes'] })
  })

  it('without stats it is as before', () => {
    const c = fillResults(of(played()), 0, [{ match: 1, winner: 'Player 3' }], TODAY, NOW)
    expect(c.predict.open[0].stats).toBeUndefined()
  })
})

describe('set_stats: only empty values of played matches', () => {
  it('fills what is empty, keeps what she typed and reports it, refuses matches without a result', () => {
    // she typed the winner's (slot 1's) average
    const b = setStat(played(), 0, 'avg', 1, 1000)
    const c = fillStats(
      of(b),
      0,
      [
        { match: 0, winner_average: 99.9, loser_average: 88.8, winner_180s: 4, loser_big_fishes: 120 },
        { match: 1, winner_average: 90 },
        { match: 9, loser_180s: 1 },
        { match: 0 },
      ],
      TODAY,
      NOW,
    )
    const st = statsOf(c.predict.open[0], 0)
    expect(st.avg).toEqual([888, 1000])
    expect(st.t).toEqual([null, 4])
    expect(st.f).toEqual([null, null])
    expect(c.done).toEqual([{ match: 0, set: ['loser_average', 'winner_180s'] }])
    expect(c.refused.map((r) => r.reason)).toEqual([
      'winner_average: already 100, kept',
      'loser_big_fishes: give a whole number from 0 to 99',
      'no result yet: enter it with set_results (stats can go along)',
      'no such match',
      expect.stringMatching(/^give at least one of/),
    ])
    expect(c.predict.at).toBe(NOW)
  })

  it('checkout % and checkouts hit too, only where empty (Hanna, 13 Dec 2026)', () => {
    // she typed the loser's (slot 0's) checkouts hit
    const b = setStat(played(), 0, 'ch', 0, 2)
    const c = fillStats(of(b), 0, [{ match: 0, winner_checkout_pct: '64.3', loser_checkout_pct: 101, winner_checkouts: 4, loser_checkouts: 3 }], TODAY, NOW)
    expect(statsOf(c.predict.open[0], 0)).toMatchObject({ co: [null, 643], ch: [2, 4] })
    expect(c.done).toEqual([{ match: 0, set: ['winner_checkout_pct', 'winner_checkouts'] }])
    expect(c.refused.map((r) => r.reason)).toEqual(['loser_checkout_pct: give a percentage from 0 to 100 (one decimal)', 'loser_checkouts: already 2, kept'])
    expect(describeRound(c.predict, 0, 0, TODAY).matches[0].stats).toMatchObject({ winner: { checkout_pct: 64.3, checkouts: 4 }, loser: { checkout_pct: null, checkouts: 2 } })
  })

  it('the same value again changes nothing', () => {
    const b = setStat(played(), 0, 't', 0, 2)
    const c = fillStats(of(b), 0, [{ match: 0, loser_180s: 2 }], TODAY, NOW)
    expect(c.changed).toBe(false)
    expect(c.refused).toEqual([])
  })

  it('get_round shows the stats of played matches per winner and loser', () => {
    const b = setStat(setStat(played(), 0, 'avg', 1, 1042), 0, 't', 0, 3)
    const r = describeRound(of(b), 0, 0, TODAY)
    expect(r.matches[0].stats).toMatchObject({
      winner: { average: 104.2, one_eighties: null, big_fishes: null, checkout_pct: null, checkouts: null },
      loser: { average: null, one_eighties: 3, big_fishes: null, checkout_pct: null, checkouts: null },
    })
    expect(r.matches[1].stats).toBeUndefined()
  })
})

describe('set_records: only records not set yet', () => {
  it('fills by code or bracket id, keeps a record she set, refuses bad input', () => {
    const p = setRecord(of(played()), 'w', 'f', [9, '2021/22'])
    const c = fillRecords(
      p,
      [
        { tournament: 'w:2026-12-11', stat: '180s', count: 1032, edition: '2024/25' },
        { tournament: 'w', stat: 'big_fishes', count: 10, edition: '2024/25' },
        { tournament: 'pl', stat: '180s', count: 5, edition: '2024' },
        { tournament: 'u', stat: 'darts', count: 5, edition: '2024' },
        { tournament: 'u', stat: '180s', count: 5, edition: 'last year' },
      ],
      TODAY,
      NOW,
    )
    expect(recordsOf(c.predict, 'w')).toEqual({ t: [1032, '2024/25'], f: [9, '2021/22'] })
    expect(c.done).toEqual([{ tournament: 'w', stat: '180s', count: 1032, edition: '2024/25' }])
    expect(c.refused.map((r) => r.reason)).toEqual([
      'w big_fishes: already 9 (2021/22), kept',
      'give the tournament as its code from list_brackets (like "w")',
      'u: stat is "180s", "big_fishes" or "nine_darters"',
      'u 180s: give count as a whole number and edition like "2024/25"',
    ])
    expect(describeBrackets(c.predict, TODAY)[0]).toMatchObject({ code: 'w', records: { most_180s: { count: 1032, edition: '2024/25' }, most_big_fishes: { count: 9, edition: '2021/22' } } })
  })
})

describe('the guarantee covers stats and records', () => {
  it('a changed or cleared stat or record is refused; a filled empty one passes', () => {
    const b = setStat(played(), 0, 'avg', 0, 900)
    const p = of(b, { records: { w: { t: [100, '2024/25'] } } })
    const withOpen = (x: Bracket) => ({ ...p, open: [x] })
    expect(keepsHerData(p, withOpen(setStat(b, 0, 'avg', 1, 950)), TODAY)).toBeNull()
    expect(keepsHerData(p, withOpen(setStat(b, 0, 'avg', 0, 950)), TODAY)).toMatch(/stat/)
    expect(keepsHerData(p, withOpen(setStat(b, 0, 'avg', 0, null)), TODAY)).toMatch(/stat/)
    expect(keepsHerData(p, setRecord(p, 'w', 't', [101, '2024/25']), TODAY)).toMatch(/record/)
    expect(keepsHerData(p, setRecord(p, 'w', 't', null), TODAY)).toMatch(/record/)
    expect(keepsHerData(p, setRecord(p, 'w', 'f', [3, '2020']), TODAY)).toBeNull()
  })
})
