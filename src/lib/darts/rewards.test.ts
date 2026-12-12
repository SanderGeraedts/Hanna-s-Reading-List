import { describe, expect, it } from 'vitest'
import type { Game, Leg } from './game'
import type { DartsRecord } from './rewards'
import { CHECKOUT_LEGS, FLIGHTS, flightHint, isEarned } from './rewards'
import { dartsRecord } from './part2'
import { seasonRecord } from './tournamentRewards'
import type { TournamentResult } from './tournaments'
import { TOURNAMENTS, roundNames } from './tournaments'

/** The nine flights of T-0202 (Hanna, 12 December 2026). */

const base: DartsRecord = { legsWon: 0, matchesWon: 0, had180: false, nineDarter: false }
const flight = (id: string) => FLIGHTS.find((f) => f.id === id)!

describe('the nine new flights', () => {
  it('are nine, with valid ids (D-0117), each its own design', () => {
    const ids = ['night-200', 'night-400', 'semi-final', 'finalist', 'title-win', 'checkout-50', 'matches-5', 'matches-10', 'matches-25']
    for (const id of ids) expect(flight(id), id).toBeTruthy()
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,12}$/)
    expect(new Set(FLIGHTS.map((f) => f.id)).size).toBe(FLIGHTS.length)
    const designs = FLIGHTS.map((f) => `${f.pattern}:${f.colours.join()}`)
    expect(new Set(designs).size).toBe(designs.length)
    for (const id of ids) expect(isEarned(flight(id), base), id).toBe(false)
  })

  it('best darts night 200+ and 400+', () => {
    expect(isEarned(flight('night-200'), { ...base, bestNight: 199 })).toBe(false)
    expect(isEarned(flight('night-200'), { ...base, bestNight: 200 })).toBe(true)
    expect(isEarned(flight('night-400'), { ...base, bestNight: 399 })).toBe(false)
    expect(isEarned(flight('night-400'), { ...base, bestNight: 400 })).toBe(true)
    expect(flightHint(flight('night-400'), base)).toBe('A darts night of 400 or more')
  })

  it('semi-final, final and any tournament won', () => {
    const at = (bestStage: number) => ['semi-final', 'finalist', 'title-win'].map((id) => isEarned(flight(id), { ...base, bestStage }))
    expect(at(2)).toEqual([false, false, false])
    expect(at(3)).toEqual([true, false, false])
    expect(at(4)).toEqual([true, true, false])
    expect(at(5)).toEqual([true, true, true])
    expect(flightHint(flight('finalist'), base)).toBe('Reach a final')
    expect(flightHint(flight('title-win'), base)).toBe('Win any tournament')
  })

  it('checkout 50% only after 10 legs on a finish', () => {
    const f = flight('checkout-50')
    expect(isEarned(f, { ...base, checkout: { won: 9, of: 9 } })).toBe(false)
    expect(isEarned(f, { ...base, checkout: { won: 5, of: CHECKOUT_LEGS } })).toBe(true)
    expect(isEarned(f, { ...base, checkout: { won: 6, of: 13 } })).toBe(false)
    expect(flightHint(f, { ...base, checkout: { won: 4, of: 4 } })).toBe('Checkout 50% after 10 legs on a finish (4 so far)')
  })

  it('5, 10 and 25 matches won against The Bookworm', () => {
    const at = (matchesWon: number) => ['matches-5', 'matches-10', 'matches-25'].map((id) => isEarned(flight(id), { ...base, matchesWon }))
    expect(at(4)).toEqual([false, false, false])
    expect(at(5)).toEqual([true, false, false])
    expect(at(10)).toEqual([true, true, false])
    expect(at(25)).toEqual([true, true, true])
    expect(flightHint(flight('matches-10'), { ...base, matchesWon: 9 })).toBe('1 more match won')
  })
})

const leg = (o: Partial<Leg>): Leg => ({ match: 1, set: 1, leg: 1, number: 1, start: '2026-12-01', startAt: 501, herLeft: 100, wormLeft: 100, moments: [], days: 1, readingDays: 1, pages: 0, average: null, rematch: false, ...o })

describe('filling the record', () => {
  it('dartsRecord carries the checkout record', () => {
    const game = { legs: [leg({ winner: 'her', herLeft: -3 }), leg({ winner: 'worm', herLeft: -1 }), leg({ winner: 'worm', herLeft: 40 })], matches: [] } as unknown as Game
    expect(dartsRecord(game).checkout).toEqual({ won: 1, of: 2 })
  })

  it('seasonRecord: best night on darts nights, the furthest stage, a title is 5', () => {
    const ko = (reached: number, champion = false): TournamentResult => {
      const names = roundNames(32)
      return { window: { code: 'u', start: '2026-03-01', end: '2026-03-05' }, tournament: TOURNAMENTS[2], ko: { names, rounds: names.map(() => []) } as unknown as TournamentResult['ko'], champion, reached, over: true }
    }
    const byDay = { '2026-03-01': { pages: 210.6, books: {} }, '2026-03-02': { pages: 500, books: {} } }
    const days = new Set(['2026-03-01'])
    expect(seasonRecord({ byDay, days, tournaments: [ko(1), ko(3)] }, '2026-12-12')).toEqual({ tournamentWins: [], bestNight: 211, bestStage: 3 })
    expect(seasonRecord({ byDay, days, tournaments: [ko(4, true)] }, '2026-12-12').bestStage).toBe(5)
    expect(seasonRecord({ byDay: {}, days: new Set(), tournaments: [] }, '2026-12-12')).toEqual({ tournamentWins: [], bestNight: 0, bestStage: 0 })
  })
})
