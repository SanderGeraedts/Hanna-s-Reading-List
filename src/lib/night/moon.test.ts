import { describe, expect, it } from 'vitest'
import { moonPath, moonPhase } from './moon'

describe("tonight's real moon, from the date alone", () => {
  it('knows real full and new moons', () => {
    // full moon 25 January 2024 and 13 January 2025; new moon 11 January 2024 and 29 January 2025
    expect(moonPhase('2024-01-25').name).toBe('Full moon')
    expect(moonPhase('2025-01-13').name).toBe('Full moon')
    expect(moonPhase('2024-01-11').name).toBe('New moon')
    expect(moonPhase('2025-01-29').name).toBe('New moon')
    expect(moonPhase('2024-01-25').lit).toBeGreaterThan(0.95)
    expect(moonPhase('2024-01-11').lit).toBeLessThan(0.05)
  })

  it('waxes after a new moon and wanes after a full one', () => {
    // first quarter 18 January 2024, last quarter 4 January 2024
    expect(moonPhase('2024-01-18')).toMatchObject({ name: 'First quarter', waxing: true })
    expect(moonPhase('2024-01-04')).toMatchObject({ name: 'Last quarter', waxing: false })
    expect(moonPhase('2024-01-14').name).toBe('Waxing crescent')
    expect(moonPhase('2024-01-29').name).toBe('Waning gibbous')
  })

  it('draws the lit part: nothing at new moon, a full disc at full moon, the right side when waxing', () => {
    expect(moonPath(50, 50, 10, { lit: 0, waxing: true })).toBe('')
    const full = moonPath(50, 50, 10, { lit: 1, waxing: false })
    expect(full).toContain('A 10 10 0 0 0 50 60')
    // down the left side and back up the right: the whole disc
    expect(full).toContain('A 10 10 0 0 0 50 40')
    const crescent = moonPath(50, 50, 10, { lit: 0.2, waxing: true })
    expect(crescent).toMatch(/^M 50 40 A 10 10 0 0 1 50 60 A 6 10 0 0 0 50 40 Z$/)
  })
})
