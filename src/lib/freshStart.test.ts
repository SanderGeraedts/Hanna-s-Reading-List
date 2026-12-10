import { describe, expect, it } from 'vitest'
import { cleanMoreGoals } from './moreGoalsStore'
import { choices, freshStartDone, freshStartYear, howItWent, stepBase, withStep } from './freshStart'
import type { LastYear } from './freshStart'

describe('the fresh start card (T-0174)', () => {
  it('waits from 1 January until she finishes or skips it, and not in the rest of the year', () => {
    expect(freshStartYear(undefined, '2027-01-01')).toBe(2027)
    expect(freshStartYear(undefined, '2027-01-03')).toBe(2027)
    expect(freshStartYear(undefined, '2027-03-31')).toBe(2027)
    expect(freshStartYear(undefined, '2027-04-01')).toBeNull()
    // built in December: nothing is asked before the next 1 January
    expect(freshStartYear(undefined, '2026-12-09')).toBeNull()
    expect(freshStartYear(freshStartDone(undefined, 2027), '2027-01-02')).toBeNull()
    // every year, not only 2027
    expect(freshStartYear(freshStartDone(undefined, 2027), '2028-01-01')).toBe(2028)
  })

  it('keeps the done mark when the goals are cleaned for saving', () => {
    expect(cleanMoreGoals({ fs: 2027 })).toEqual({ fs: 2027 })
    expect(cleanMoreGoals({ fs: 'x' })).toBeUndefined()
  })

  it('offers Cosy, Same and Stretch around last year, nicely rounded', () => {
    expect(choices(42, 'books')).toEqual({ cosy: 36, same: 42, stretch: 48 })
    expect(choices(12345, 'pages')).toEqual({ cosy: 10500, same: 12500, stretch: 14500 })
    expect(choices(1, 'monthBooks')).toEqual({ cosy: 1, same: 1, stretch: 2 })
    expect(choices(3.5, 'monthBooks')).toEqual({ cosy: 3, same: 4, stretch: 5 })
    // nothing to go on: a gentle start
    expect(choices(0, 'books').same).toBe(12)
    expect(choices(0, 'pile').same).toBe(5)
  })

  it('says kindly how last year went', () => {
    expect(howItWent(52, 50, 'books')).toBe('52 of 50 books: goal met! 🎉')
    expect(howItWent(42, 50, 'books')).toBe('42 of 50 books: so close!')
    expect(howItWent(20, 50, 'books')).toBe('20 of 50 books, and every one of them counted.')
    expect(howItWent(42.5, null, 'books')).toBe('42½ books.')
    expect(howItWent(12500, null, 'pages')).toBe('12,500 pages.')
  })

  it('starts each step from last year, or from its goal when nothing was read', () => {
    const ly: LastYear = {
      year: 2026,
      books: { done: 42.5, goal: 50 },
      pages: { done: 0, goal: 15000 },
      month: { kind: 'p', perMonth: 1100, goal: 1000 },
      pile: { shrunk: 0, goal: null },
    }
    expect(stepBase(ly, 'books')).toEqual({ last: 43, shape: 'books' })
    expect(stepBase(ly, 'pages')).toEqual({ last: 15000, shape: 'pages' })
    expect(stepBase(ly, 'month')).toEqual({ last: 1100, shape: 'monthPages' })
    expect(stepBase(ly, 'pile')).toEqual({ last: 0, shape: 'pile' })
  })

  it("saves a step's number for the new year and keeps last year's", () => {
    const g = { p: { '2026': 15000 }, m: { k: 'p' as const, n: 1000 } }
    expect(withStep(g, 'pages', 2027, 16000).p).toEqual({ '2026': 15000, '2027': 16000 })
    expect(withStep(g, 'month', 2027, 1200).m).toEqual({ k: 'p', n: 1200 })
    expect(withStep(undefined, 'pile', 2027, 8)).toEqual({ pile: { '2027': 8 } })
  })
})
