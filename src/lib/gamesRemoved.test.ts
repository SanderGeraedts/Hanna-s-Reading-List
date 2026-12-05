import { describe, expect, it } from 'vitest'
import { cleanExtras, extrasOf } from './extras'
import type { OwnChallenge } from './ownChallenges'

/** Tidy up and the Kitchen were taken out with her saved rooms and bakes (Hanna, 5 Dec 2026, T-0166). */
describe('Tidy up and the Kitchen are gone', () => {
  const raw = {
    tidy: { v: 2, o: ['library', 'nook'], t: ['library'] },
    bakes: ['abc1234:b01b02'],
    pack: ['2026-11'],
  }

  it('drops her saved rooms and bakes, and keeps her other games', () => {
    const x = cleanExtras(raw, 2026) as Record<string, unknown>
    expect(x.tidy).toBeUndefined()
    expect(x.bakes).toBeUndefined()
    expect(x.pack).toEqual(['2026-11'])
  })

  it('does not carry them from a saved extras entry either', () => {
    const entry = { kind: 'extras', ...raw } as unknown as OwnChallenge
    const x = extrasOf([entry]) as Record<string, unknown>
    expect(x.tidy).toBeUndefined()
    expect(x.bakes).toBeUndefined()
    expect(x.pack).toEqual(['2026-11'])
  })
})
