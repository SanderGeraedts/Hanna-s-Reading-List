import { describe, expect, it } from 'vitest'
import { CHECKOUT_NUMBERS, checkoutFor, checkoutOfTheDay } from './checkout'

/** The checkout table (D-0116 §9). */

const value = (dart: string) => {
  if (dart === 'Bull') return 50
  if (dart.startsWith('T')) return 3 * Number(dart.slice(1))
  if (dart.startsWith('D')) return 2 * Number(dart.slice(1))
  return Number(dart)
}

describe('checkouts', () => {
  it('knows the classic finishes', () => {
    expect(checkoutFor(170)).toBe('T20 T20 Bull')
    expect(checkoutFor(167)).toBe('T20 T19 Bull')
    expect(checkoutFor(32)).toBe('D16')
    expect(checkoutFor(2)).toBe('D1')
    expect(checkoutFor(50)).toBe('Bull')
    expect(checkoutFor(100)).toBe('T20 D20')
  })

  it('has none for the numbers without a finish, nor outside 2–170', () => {
    for (const n of [169, 168, 166, 165, 163, 162, 159, 171, 1, 0, -5]) expect(checkoutFor(n)).toBeNull()
    expect(CHECKOUT_NUMBERS).toHaveLength(169 - 7)
  })

  it('every finish adds up, has at most three darts and ends on a double or the bull', () => {
    for (const n of CHECKOUT_NUMBERS) {
      const darts = checkoutFor(n)!.split(' ')
      expect(darts.length).toBeLessThanOrEqual(3)
      expect(darts.reduce((s, d) => s + value(d), 0)).toBe(n)
      expect(/^(D\d+|Bull)$/.test(darts.at(-1)!)).toBe(true)
    }
  })

  it('gives a checkout of the day that stays the same all day', () => {
    const a = checkoutOfTheDay('2026-12-05')
    expect(checkoutOfTheDay('2026-12-05')).toEqual(a)
    expect(checkoutFor(a.score)).toBe(a.route)
    expect(a.score).toBeGreaterThan(60)
  })
})
