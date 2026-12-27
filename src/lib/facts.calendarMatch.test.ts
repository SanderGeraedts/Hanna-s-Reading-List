import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { dailyFact, factForDay, unlockedSequence, readingDays } = await import('./facts')

/** The calendar's fact of a day is the dashboard's fact (Hanna, 27 December 2026: they differed). */

const book = (readingLog: Record<string, number>): Book => ({
  id: 'b',
  title: 'A book',
  authors: [],
  color: '#888888',
  status: 'reading',
  addedAt: 0,
  readingLog,
})

const LOG = { '2026-12-20': 0.1, '2026-12-22': 0.2, '2026-12-23': 0.3, '2026-12-26': 0.4, '2026-12-27': 0.5 }
const shelf = [book(LOG)]
const now = new Date(2026, 11, 27, 20, 0)
const darts = new Set(['2026-12-22', '2026-12-26'])
const dartsDay = (d: string) => darts.has(d)

describe('the calendar and the dashboard show the same fact', () => {
  it('today, with darts days in between', () => {
    const dash = dailyFact(shelf, now, undefined, undefined, 0, dartsDay).fact
    expect(factForDay(shelf, '2026-12-27', now, undefined, undefined, dartsDay)).toBe(dash)
  })

  it('today, when her mark is ahead of her reading days', () => {
    const dash = dailyFact(shelf, now, undefined, undefined, 9, dartsDay).fact
    expect(factForDay(shelf, '2026-12-27', now, undefined, undefined, dartsDay, 9)).toBe(dash)
  })

  it('a darts day before today keeps the darts fact it gave her', () => {
    const seq = unlockedSequence(readingDays(shelf, '2026-12-27'), undefined, undefined, undefined, 0, undefined, undefined, dartsDay)
    expect(factForDay(shelf, '2026-12-22', now, undefined, undefined, dartsDay)).toBe(seq[1])
  })
})
