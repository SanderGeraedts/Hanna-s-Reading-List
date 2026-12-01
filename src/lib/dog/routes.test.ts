import { describe, expect, it } from 'vitest'
import { CAMINO, DUTCH_COAST, HIGHLAND, MAX_COUNTRY_STOPS, bookStops, booksRoute, routeLength } from './routes'

/** The walks' routes (T-0155, D-0123 §1). */
describe('routes', () => {
  it.each([
    [DUTCH_COAST, 500],
    [CAMINO, 800],
    [HIGHLAND, 150],
  ])('%s: towns in order with growing kilometres, within 10 % of its length', (route, stated) => {
    expect(route.towns[0].km).toBe(0)
    for (let i = 1; i < route.towns.length; i++) expect(route.towns[i].km).toBeGreaterThan(route.towns[i - 1].km)
    expect(Math.abs(routeLength(route) - stated)).toBeLessThanOrEqual(stated * 0.1)
    expect(new Set(route.towns.map((t) => t.name)).size).toBe(route.towns.length)
  })

  it('every route has its own badge and letter', () => {
    const all = [DUTCH_COAST, CAMINO, HIGHLAND, booksRoute('NLFR')!]
    expect(new Set(all.map((r) => r.badge.id)).size).toBe(4)
    expect(new Set(all.map((r) => r.letter)).size).toBe(4)
  })
})

describe("past her books' countries", () => {
  const many = ['Japan', 'France', 'United Kingdom', 'Italy', 'Spain', 'Germany', 'Norway', 'Sweden', 'Greece', 'Canada', 'United States of America', 'Mexico', 'Brazil', 'India', 'China', 'Australia', 'Kenya', 'Egypt', 'Ireland', 'Iceland']

  it('starts from the Netherlands, with at most 16 stops', () => {
    const b = bookStops(many)!
    expect(b.slice(0, 2)).toBe('NL')
    expect(b.length / 2).toBeLessThanOrEqual(MAX_COUNTRY_STOPS)
    const route = booksRoute(b)!
    expect(route.towns[0].name).toBe('The Netherlands')
    expect(route.towns.length).toBeLessThanOrEqual(16)
    for (let i = 1; i < route.towns.length; i++) expect(route.towns[i].km).toBe(i * 120)
  })

  it('goes to the nearest country next', () => {
    expect(bookStops(['Japan', 'Belgium', 'France'])).toBe('NLBEFRJP')
  })

  it('has no route without a country besides the Netherlands', () => {
    expect(bookStops([])).toBeUndefined()
    expect(bookStops(['Netherlands'])).toBeUndefined()
    expect(booksRoute(undefined)).toBeUndefined()
  })

  it("doesn't change when a book is added after it was picked", () => {
    const b = bookStops(['France', 'Italy'])!
    const before = booksRoute(b)
    // a new book set in Japan: the saved stops `b` are what the route is built from
    void bookStops(['France', 'Italy', 'Japan'])
    expect(booksRoute(b)).toEqual(before)
  })
})
