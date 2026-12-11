import { describe, expect, it } from 'vitest'
import { streakCandle } from './streakCandle'

describe('streakCandle', () => {
  it('is out with no streak, without scolding', () => {
    const c = streakCandle({ current: 0, best: 0, today: false })
    expect(c.lit).toBe(false)
    expect(c.label).toBe('🕯️ Your candle is waiting. A page today lights it.')
  })
  it('names her best when it went out', () => {
    expect(streakCandle({ current: 0, best: 12, today: false }).label).toContain('Your best: 12 days')
  })
  it('burns with the number while the streak runs', () => {
    const c = streakCandle({ current: 12, best: 40, today: true })
    expect(c).toEqual({ lit: true, label: '🕯️ 12 days in a row' })
  })
  it('says one day, and a best ever', () => {
    expect(streakCandle({ current: 1, best: 1, today: true }).label).toBe('🕯️ 1 day in a row')
    expect(streakCandle({ current: 41, best: 41, today: true }).label).toBe('🕯️ 41 days in a row · your best ever!')
  })
  it('still burns before today’s reading', () => {
    const c = streakCandle({ current: 5, best: 9, today: false })
    expect(c.lit).toBe(true)
    expect(c.label).toContain('a page today keeps it lit')
  })
})
