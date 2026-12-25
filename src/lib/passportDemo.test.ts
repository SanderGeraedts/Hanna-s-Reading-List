import { describe, expect, it } from 'vitest'
import { demoShelf } from './devDemo'
import { passportOf } from './passport'
import { passportDemoShelf } from './passportDemo'

describe('passport demo shelves (dev previews)', () => {
  it('passport: 7 countries, 2 imaginary lands, one book with no place', () => {
    const books = passportDemoShelf(demoShelf('2026-12-24'), '2027-09-15', 'passport')!
    const p = passportOf(books, 2027)
    expect(p.countries.map((s) => s.name)).toEqual(['France', 'Japan', 'United Kingdom', 'Italy', 'Iceland', 'Bosnia and Herz.', 'Argentina'])
    expect(p.countries[0].books).toHaveLength(3)
    expect(p.lands.map((s) => s.name)).toEqual(['Narnia', 'Middle Earth'])
    expect(p.unplaced).toHaveLength(1)
    expect(p.stamped).toBe(11)
  })

  it('passport-jan is empty; passport-next has 2027 and an empty 2028', () => {
    const jan = passportDemoShelf(demoShelf('2026-12-24'), '2027-01-01', 'passport-jan')!
    expect(passportOf(jan, 2027).stamped + passportOf(jan, 2027).unplaced.length).toBe(0)
    const next = passportDemoShelf(demoShelf('2026-12-24'), '2028-01-03', 'passport-next')!
    expect(passportOf(next, 2027).countries).toHaveLength(7)
    expect(passportOf(next, 2028).stamped + passportOf(next, 2028).unplaced.length).toBe(0)
  })

  it('never replaces a real shelf', () => {
    expect(passportDemoShelf([{ id: 'real-1' }], '2027-09-15', 'passport')).toBeNull()
    expect(passportDemoShelf([], '2027-09-15', 'passport')).toBeNull()
  })
})
