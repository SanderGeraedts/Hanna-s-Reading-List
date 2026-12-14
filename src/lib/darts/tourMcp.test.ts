import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, newBracket, setResult, setName, withBracket } from './predict'
import type { Predict } from './predict'
import { McpInputError, describeTour, fillDraw, fillResults, fillTourEvents, fillTourResults, keepsHerData, setTourRace, startTourEvent } from './predictMcp'
import { ET, PC, eventsOf, parseRace } from './tour'

const TODAY = '2026-09-12'
const NOW = Date.parse('2026-09-12T10:00:00Z')
const season = (): Predict => {
  let p: Predict = { ...EMPTY_PREDICT, at: 1 }
  p = fillTourEvents(p, 'european_tour', 2026, [{ number: 5, name: 'Baltic Sea Open', start: '2026-09-11', end: '2026-09-13' }, { number: 6, name: 'Later Open', start: '2026-10-02', end: '2026-10-04' }], TODAY, NOW).predict
  p = fillTourEvents(p, 'players_championship', 2026, [{ number: 17, name: 'PC 17', start: '2026-09-08' }, { number: 18, name: 'PC 18', start: '2026-09-09' }], TODAY, NOW).predict
  return p
}

describe('the bracket MCP for the European Tour and the Players Championships (T-0218)', () => {
  it('adds events only once, and lists them', () => {
    const p = season()
    const again = fillTourEvents(p, 'et', 2026, [{ number: 5, name: 'Other', start: '2026-09-11', end: '2026-09-13' }], TODAY, NOW)
    expect(again.changed).toBe(false)
    expect(again.refused[0].reason).toMatch(/already there/)
    expect(describeTour(p).european_tour.events.map((e: { number: number }) => e.number)).toEqual([5, 6])
    expect(() => fillTourEvents(p, 'darts', 2026, [{}], TODAY, NOW)).toThrow(McpInputError)
  })

  it('fills a played short line only where empty, never an event still to come', () => {
    let p = season()
    p = fillTourResults(p, 'european_tour', 2026, [{ number: 5, winner: 'Luke Humphries', final_score: '8-6', one_eighties: 41 }], TODAY, NOW).predict
    const c = fillTourResults(p, 'european_tour', 2026, [{ number: 5, winner: 'Someone Else', runner_up: 'Gerwyn Price' }, { number: 6, winner: 'X' }], TODAY, NOW)
    expect(eventsOf(c.predict.tour!.x)[0]).toMatchObject({ winner: 'Luke Humphries', runnerUp: 'Gerwyn Price', score: [8, 6], t: 41 })
    expect(c.refused[0].reason).toMatch(/not played yet/)
  })

  it('a newer race replaces it, an older one is refused', () => {
    let p = season()
    p = setTourRace(p, 'players_championship', 2026, '2026-09-10', [{ name: 'A', prize_money: 100000, titles: 2 }], TODAY, NOW).predict
    expect(() => setTourRace(p, 'pc', 2026, '2026-09-01', [{ name: 'B', prize_money: 1 }], TODAY, NOW)).toThrow(/newer/)
    expect(parseRace(p.tour!.y)).toEqual([{ name: 'A', money: 100000, titles: 2 }])
  })

  it('opens an event bracket; set_draw never fills a bye slot; a new PC folds the one before', () => {
    let p = season()
    const c = startTourEvent(p, 'european_tour', 2026, 5, TODAY, NOW)
    expect(c.done).toEqual([{ bracket: `${ET}:2026-09-11`, size: 64 }])
    p = c.predict
    const d = fillDraw(p, `${ET}:2026-09-11`, [{ slot: 0, name: 'Luke Humphries' }, { slot: 1, name: 'Nobody' }, { slot: 2, name: 'A B' }], TODAY, NOW)
    expect(d.done.map((x) => x.slot)).toEqual([0, 2])
    expect(d.refused[0].reason).toMatch(/bye/)
    // a PC pair: 17 opened and played, then 18 opened folds 17 into its short line
    p = startTourEvent(d.predict, 'pc', 2026, 17, TODAY, NOW).predict
    const id17 = `${PC}:2026-09-08`
    p = fillDraw(p, id17, Array.from({ length: 128 }, (_, s) => ({ slot: s, name: `P ${s}` })), TODAY, NOW).predict
    p = fillResults(p, id17, [{ match: 0, winner: 'P 0' }], TODAY, NOW).predict
    p = startTourEvent(p, 'pc', 2026, 18, TODAY, NOW).predict
    expect(p.open.map((b) => b.code + ':' + b.start)).toEqual([`${ET}:2026-09-11`, `${PC}:2026-09-09`])
    expect(p.open[1].go).toBe(1)
  })

  it('her brackets stay: none of hers may go, only a tour bracket may be added', () => {
    const her = setName(setName(newBracket('m', '2026-07-18', { size: 16 }), 0, 'A'), 1, 'B')
    const before: Predict = withBracket(season(), her)
    expect(keepsHerData(before, { ...before, open: [] }, TODAY)).toBe('the open brackets')
    expect(keepsHerData(before, withBracket(before, newBracket(ET, '2026-09-11')), TODAY)).toBe(null)
    const lost = { ...before, tour: { ...before.tour, x: { ...before.tour!.x!, ev: [] } } }
    expect(keepsHerData(before, lost, TODAY)).toBe('an event of the year view')
    expect(keepsHerData({ ...before, open: [setResult(her, 0, 0, TODAY)] }, before, TODAY)).not.toBe(null)
  })
})
