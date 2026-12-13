import { describe, expect, it } from 'vitest'
import { christmasDarts } from './christmasDarts'

/** Christmas hats and the Christmas break sign (Hanna, 12 December 2026, T-0203). */

describe('Christmas in darts', () => {
  it('hats from 20 to 26 December, every year', () => {
    expect(christmasDarts('2026-12-19').hats).toBe(false)
    expect(christmasDarts('2026-12-20').hats).toBe(true)
    expect(christmasDarts('2026-12-26').hats).toBe(true)
    expect(christmasDarts('2026-12-27').hats).toBe(false)
    expect(christmasDarts('2031-12-22').hats).toBe(true)
    expect(christmasDarts('2027-01-01').hats).toBe(false)
  })

  it('the Christmas break sign only on 24, 25 and 26 December', () => {
    expect(christmasDarts('2026-12-23')).toEqual({ hats: true, breakSign: false })
    expect(christmasDarts('2026-12-24')).toEqual({ hats: true, breakSign: true })
    expect(christmasDarts('2026-12-26')).toEqual({ hats: true, breakSign: true })
    expect(christmasDarts('2026-12-27').breakSign).toBe(false)
    expect(christmasDarts('2026-11-25').breakSign).toBe(false)
  })

  it('the dev preview shows both on any day', () => {
    expect(christmasDarts('2026-06-01', true)).toEqual({ hats: true, breakSign: true })
  })
})
