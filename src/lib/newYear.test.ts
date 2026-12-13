import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { NEW_YEAR_SEEN_KEY, markNewYearSeen, msToMidnight, newYearDue, nyeCountdown, readNewYearSeen, yearTotals } from './newYear'
import { yearInOneLine } from './celebrationExtras'

/** New Year's Eve's countdown and New Year's fireworks (Hanna, 12 December 2026, T-0204). */

const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s)

describe("New Year's Eve's countdown", () => {
  it('counts down all day on 31 December, in hours and minutes to the new year', () => {
    expect(nyeCountdown(at(2026, 12, 31, 0, 0))).toBe('24 h 0 min to 2027')
    expect(nyeCountdown(at(2026, 12, 31, 19, 48))).toBe('4 h 12 min to 2027')
    expect(nyeCountdown(at(2026, 12, 31, 19, 47, 30))).toBe('4 h 13 min to 2027')
    expect(nyeCountdown(at(2026, 12, 31, 23, 15))).toBe('45 min to 2027')
    expect(nyeCountdown(at(2026, 12, 31, 23, 59, 30))).toBe('Less than a minute to 2027!')
  })

  it('is nothing on any other day', () => {
    expect(nyeCountdown(at(2026, 12, 30, 23, 0))).toBeNull()
    expect(nyeCountdown(at(2027, 1, 1, 0, 0))).toBeNull()
  })

  it('knows how long to midnight', () => {
    expect(msToMidnight(at(2026, 12, 31, 23, 59, 0))).toBe(60_000)
  })
})

describe("New Year's fireworks", () => {
  it('are due on 1 January, from midnight, once per device', () => {
    expect(newYearDue(at(2027, 1, 1, 0, 0), null)).toBe(2027)
    expect(newYearDue(at(2027, 1, 1, 18, 0), '2026')).toBe(2027)
    expect(newYearDue(at(2027, 1, 1, 18, 0), '2027')).toBeNull()
    expect(newYearDue(at(2026, 12, 31, 23, 59), null)).toBeNull()
    // a first visit on 2 January misses them
    expect(newYearDue(at(2027, 1, 2, 9, 0), null)).toBeNull()
  })

  it("note the year on this device and read it back; blocked storage doesn't break", () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(readNewYearSeen(storage)).toBeNull()
    markNewYearSeen(storage, 2027)
    expect(store.get(NEW_YEAR_SEEN_KEY)).toBe('2027')
    expect(newYearDue(at(2027, 1, 1, 10), readNewYearSeen(storage))).toBeNull()
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readNewYearSeen(blocked)).toBeNull()
    expect(() => markNewYearSeen(blocked, 2027)).not.toThrow()
  })
})

describe("the year's totals", () => {
  it('counts the books finished in the year that ended and their pages, like the one line', () => {
    const books = [
      { id: 'a', title: 'A', pages: 300, finished: ['2026-03-01'] },
      { id: 'b', title: 'B', pages: 200, finished: ['2026-12-31'] },
      { id: 'c', title: 'C', pages: 500, finished: ['2027-01-01'] },
      { id: 'd', title: 'D', pages: 100 },
    ] as unknown as Book[]
    expect(yearTotals(books, 2026)).toEqual({ books: 2, pages: 500 })
    expect(yearInOneLine(books, 2026)).toBe('2026: 2 books and 500 pages.')
    expect(yearTotals(books, 2025)).toEqual({ books: 0, pages: 0 })
  })
})
