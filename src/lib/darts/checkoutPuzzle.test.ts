import { describe, expect, it } from 'vitest'
import { CHECKOUT_GAP, CHECKOUT_NUMBERS, WEEK_TIERS, checkoutOfTheDay, dailyFromPool } from './checkout'
import { allRoutes, checkWithRoutes, routeKey, routeWords, tableKey, wayToShow, withSolved } from './checkoutPuzzle'
import type { PuzzleDart } from './checkoutPuzzle'

const T20: PuzzleDart = { ring: 'T', n: 20 }
const S20: PuzzleDart = { ring: 'S', n: 20 }
const D20: PuzzleDart = { ring: 'D', n: 20 }
const D10: PuzzleDart = { ring: 'D', n: 10 }

const days = (from: string, n: number) =>
  Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10))

describe('checkout of the day cycle', () => {
  it('no number comes back within 30 days, and every number comes up', () => {
    const longest = Math.max(...WEEK_TIERS.map((t) => t.length))
    const seen = days('2026-11-30', 7 * longest).map((d) => checkoutOfTheDay(d).score)
    for (let i = 0; i + CHECKOUT_GAP <= seen.length; i += 7) expect(new Set(seen.slice(i, i + CHECKOUT_GAP)).size).toBe(CHECKOUT_GAP)
    expect(new Set(seen).size).toBe(CHECKOUT_NUMBERS.length)
  })
  it('is easy on Monday and hardest on Sunday', () => {
    expect(WEEK_TIERS.flat()).toEqual(CHECKOUT_NUMBERS)
    // 30 November 2026 is a Monday, 6 December a Sunday
    expect(WEEK_TIERS[0]).toContain(checkoutOfTheDay('2026-11-30').score)
    expect(WEEK_TIERS[6]).toContain(checkoutOfTheDay('2026-12-06').score)
    expect(checkoutOfTheDay('2026-11-30').score).toBeLessThan(checkoutOfTheDay('2026-12-06').score)
  })
  it('a small pool simply comes round sooner', () => {
    const seen = days('2026-12-01', 6).map((d) => dailyFromPool([40, 50, 60], d))
    expect(seen.slice(0, 3).sort()).toEqual([40, 50, 60])
    expect(seen.slice(3)).toEqual(seen.slice(0, 3))
  })
})

describe('routes', () => {
  it('the same darts in another order are one route, a different double is another', () => {
    expect(routeKey([T20, S20, D20])).toBe(routeKey([S20, T20, D20]))
    expect(routeKey([T20, D20])).not.toBe(routeKey([T20, S20, D10]))
    expect(tableKey('T20 20 D20')).toBe(routeKey([S20, T20, D20]))
  })
  it('writes a route biggest dart first, the double last', () => {
    expect(routeWords(routeKey([S20, T20, D20]))).toBe('T20, 20, D20')
    expect(routeWords(routeKey([D20]))).toBe('D20')
  })
  it('knows every route for small numbers', () => {
    expect(allRoutes(2)).toEqual([routeKey([{ ring: 'D', n: 1 }])])
    expect(allRoutes(40)).toContain(routeKey([D20]))
    expect(allRoutes(40)).toContain(routeKey([S20, { ring: 'D', n: 10 }]))
  })
  it('refuses a route she used before while others are left, and counts any once all are used', () => {
    const used = withSolved({}, 100, [T20, D20])
    expect(checkWithRoutes(100, [T20, D20], used)).toEqual({ kind: 'used', route: 'T20, D20' })
    expect(checkWithRoutes(100, [T20, S20, D10], used)).toEqual({ kind: 'shot' })
    const all = { 100: allRoutes(100) }
    expect(checkWithRoutes(100, [T20, D20], all)).toEqual({ kind: 'shot' })
    expect(withSolved(all, 100, [T20, D20])[100]).toEqual([routeKey([T20, D20])])
  })
  it('"Show a way" gives the table route, or one she hasn\'t used', () => {
    expect(wayToShow(100, 'T20 D20', {})).toBe('T20, D20')
    const way = wayToShow(100, 'T20 D20', withSolved({}, 100, [T20, D20]))
    expect(way).not.toBe('T20, D20')
    expect(way.split(', ').at(-1)).toMatch(/^D|Bull/)
  })
})
