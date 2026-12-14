import { describe, expect, it } from 'vitest'
import { HEAD_START, TWO_YEARS_FROM, headStart, meritPoints, orderOfMerit, twoYearsFrom } from './orderOfMerit'
import { PLAYERS, strengthOf } from './players'
import type { TournamentResult } from './tournaments'

/** The two-year Order of Merit with the creatures' made-up head start (Hanna, 14 December 2026, T-0221). */

const won = (start: string) => ({ window: { code: 'u', start, end: start }, reached: 4, champion: true }) as TournamentResult
const merit = (results: TournamentResult[], day: string) => {
  const { her, creatures } = meritPoints(results, day)
  return orderOfMerit(her, creatures)
}

describe('two-year Order of Merit (T-0221)', () => {
  it('before 14 December 2026 nothing changes: that year only, no head start', () => {
    expect(headStart('2026-12-13').size).toBe(0)
    const t = [won('2025-11-01'), won('2026-03-01')]
    expect(meritPoints(t, '2026-12-13').her).toBe(57)
    expect(meritPoints(t, '2026-12-13').creatures.size).toBe(0)
  })

  it('from 14 December her last two years count, older tournaments drop off, 1 January resets nothing', () => {
    expect(twoYearsFrom('2026-12-14')).toBe('2024-12-15')
    const t = [won('2024-12-01'), won('2025-11-01'), won('2026-03-01')]
    expect(meritPoints(t, TWO_YEARS_FROM).her).toBe(114)
    expect(meritPoints(t, '2027-01-01').her).toBe(114)
    expect(meritPoints(t, '2027-11-01').her).toBe(57)
  })

  it('the creatures start with a head start by strength, the strongest highest', () => {
    const h = headStart(TWO_YEARS_FROM)
    expect(h.size).toBe(PLAYERS.length)
    const order = [...h].sort((a, b) => b[1] - a[1]).map(([p]) => p)
    expect(strengthOf(order[0])).toBe(Math.max(...PLAYERS.map((_, i) => strengthOf(i))))
    expect(Math.max(...h.values())).toBe(HEAD_START.top)
    expect(Math.min(...h.values())).toBe(HEAD_START.bottom)
  })

  it('very tough: with a few tournament wins she is still last; it fades over two years', () => {
    const four = ['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01'].map(won)
    expect(merit(four, TWO_YEARS_FROM).place).toBe(64)
    // a year later the head start has halved
    const later = headStart('2027-12-14')
    expect(Math.max(...later.values())).toBe(HEAD_START.top / 2)
    // two years on it is gone
    expect(headStart('2028-12-13').size).toBe(0)
  })

  it('winning lots lifts her into the seeds (top 16) within the two years', () => {
    const wins = Array.from({ length: 20 }, (_, i) => won(`2027-${String((i % 12) + 1).padStart(2, '0')}-${String(1 + Math.floor(i / 12) * 14).padStart(2, '0')}`))
    expect(merit(wins, '2027-12-31').place).toBeLessThanOrEqual(16)
  })
})
