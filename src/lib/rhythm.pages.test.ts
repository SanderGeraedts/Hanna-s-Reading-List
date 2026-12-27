import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { weekdayPages } from './rhythm'

/** Pages per weekday on When I read most (Hanna, 27 December 2026). */

const book = (readingLog: Record<string, number>, patch: Partial<Book> = {}): Book => ({
  id: Math.random().toString(36),
  title: 'A book',
  authors: [],
  color: '#888888',
  status: 'reading',
  addedAt: 0,
  pages: 300,
  readingLog,
  ...patch,
})

describe('pages per weekday', () => {
  it('averages over every one of that weekday in the span, also the ones she did not read', () => {
    // 1–28 December 2025: four of each weekday; she read 60 pages on two Sundays (7th and 14th)
    const shelf = [book({ '2025-12-07': 0.1, '2025-12-14': 0.1 })]
    const r = weekdayPages(shelf, 2025, '2026-12-27')
    // all of 2025: 52 Sundays, 60 pages
    expect(r.pages[6]).toBe(Math.round(60 / 52))
    expect(r.pages.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0])
    expect(r.early).toBe(false)
  })

  it('names the best weekday, with the average', () => {
    const shelf = [book({ '2026-12-20': 0.5, '2026-12-21': 0.1 })]
    const r = weekdayPages(shelf, 'all', '2026-12-27')
    // from her first reading day (Sunday 20th) to Sunday 27th: two Sundays, one Monday
    expect(r.pages[6]).toBe(75)
    expect(r.pages[0]).toBe(30)
    expect(r.line).toBe('You read the most pages on Sundays: 75 pages on average.')
    expect(r.early).toBe(true)
  })

  it('leaves out a book with no page count and says how many', () => {
    const shelf = [book({ '2026-03-01': 0.2 }), book({ '2026-03-02': 0.2 }, { pages: undefined })]
    expect(weekdayPages(shelf, 2026, '2026-12-27').unknown).toBe(1)
  })

  it('no reading: no line', () => {
    const r = weekdayPages([], 2026, '2026-12-27')
    expect(r.line).toBeUndefined()
    expect(r.pages).toEqual([0, 0, 0, 0, 0, 0, 0])
  })
})
