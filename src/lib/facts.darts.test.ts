import { describe, expect, it } from 'vitest'
import { CHECKOUT_OF_THE_DAY, factRun, isDartsFact } from './facts'
import { DARTS_FACTS } from './interestFacts'
import { checkoutOfTheDay } from './darts/checkout'

/** Darts facts on darts days (T-0152, D-0119 §5). */

const book = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']
const general = ['g1', 'g2', 'g3']
const interests = [
  { id: 'dog', label: 'dog', facts: ['dog1', 'dog2'] },
  { id: 'darts', label: 'darts', facts: ['d1', 'd2'] },
]
const run = (days: string[], darts: string[]) =>
  factRun(days, book, general, '2026-01-01', 0, interests, '2026-01-01', (d) => darts.includes(d))

describe('darts facts on darts days', () => {
  it('a darts day always gets a darts fact, the other days take turns as before', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03']
    expect(run(days, []).facts).toEqual(['dog1', 'b1', 'd1'])
    expect(run(days, ['2026-12-02']).facts).toEqual(['dog1', 'd1', 'b1'])
    expect(run(days, ['2026-12-01', '2026-12-03']).facts).toEqual(['d1', 'dog1', 'd2'])
  })

  it('once every darts fact is seen, a darts day gets the Checkout of the day; other days carry on', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']
    const r = run(days, ['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(r.facts).toEqual(['d1', 'd2', CHECKOUT_OF_THE_DAY, 'dog1'])
    expect(r.seenAll).toContain('darts')
  })

  it('the checkout of the day is a valid finish, the same all day, different on other days', () => {
    const a = checkoutOfTheDay('2026-12-03')
    expect(a.score).toBeGreaterThanOrEqual(2)
    expect(a.score).toBeLessThanOrEqual(170)
    expect(checkoutOfTheDay('2026-12-03')).toEqual(a)
    const many = new Set(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05'].map((d) => checkoutOfTheDay(d).score))
    expect(many.size).toBeGreaterThan(1)
  })

  it('knows a darts fact from the others', () => {
    expect(isDartsFact(DARTS_FACTS[0])).toBe(true)
    expect(isDartsFact('A book fact')).toBe(false)
  })
})
