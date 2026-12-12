import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { dartsFinishes, dartsPagesByDay, pagesLeft, usualCalendarDay, usualReadingDay, withSleepAndPodcast } = await import('./pages')
const { readingDays } = await import('../keptDays')

/** Darts pages (T-0150, D-0116 §1–§2). */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  pages: 400,
  ...over,
})

describe('darts pages', () => {
  it('counts pages of every book but sleep reads', () => {
    const books = [
      book('a', { readingLog: { '2026-11-01': 0.25 } }),
      book('s', { sleepRead: true, readingLog: { '2026-11-01': 0.5 } }),
    ]
    const by = dartsPagesByDay(books)
    expect(by['2026-11-01'].pages).toBe(100)
    expect(by['2026-11-01'].books).toEqual({ a: 100 })
  })

  it('leaves out a book of a sleep series too', () => {
    const books = [
      book('s1', { series: 'Sleepy', seriesIndex: 1, sleepSeries: 'sleepy', readingLog: { '2026-11-01': 0.5 } }),
      book('s2', { series: 'Sleepy', seriesIndex: 2, readingLog: { '2026-11-02': 0.5 } }),
    ]
    const by = dartsPagesByDay(books)
    expect(by['2026-11-01']).toBeUndefined()
  })

  it('counts a listen-only minute as a page', () => {
    const listen = book('l', { pages: undefined, minutes: 600, formats: ['audiobook'], readingLog: { '2026-11-02': 0.1 } })
    expect(dartsPagesByDay([listen])['2026-11-02'].pages).toBe(60)
  })

  it('gives a kept day no pages (it is a reading day, but scores nothing)', () => {
    const kept = new Set(['2026-11-03'])
    const books = [book('a', { readingLog: { '2026-11-01': 0.1 } })]
    expect(readingDays(books, kept).has('2026-11-03')).toBe(true)
    expect(dartsPagesByDay(books)['2026-11-03']).toBeUndefined()
  })

  it('doubles a darts night only when asked', () => {
    const books = [book('a', { readingLog: { '2026-11-01': 0.1, '2026-11-02': 0.1 } })]
    const by = dartsPagesByDay(books, { double: (d) => d === '2026-11-02' })
    expect(by['2026-11-01'].pages).toBe(40)
    expect(by['2026-11-02'].pages).toBe(80)
  })

  it('works out her usual reading and calendar day from the 28 days before', () => {
    const log: Record<string, number> = {}
    for (let d = 1; d <= 14; d++) log[`2026-11-${String(d * 2).padStart(2, '0')}`] = 0.1 // 40 pages every other day
    const by = dartsPagesByDay([book('a', { readingLog: log })])
    expect(usualReadingDay(by, '2026-11-29')).toBeCloseTo(40)
    expect(usualCalendarDay(by, '2026-11-29')).toBeCloseTo((40 * 14) / 28)
    // nothing before: 30; tiny days: at least 10
    expect(usualReadingDay({}, '2026-11-29')).toBe(30)
    expect(usualReadingDay({ '2026-11-28': { pages: 2, books: {} } }, '2026-11-29')).toBe(10)
  })

  it('lists finishes, never of a sleep read, with the last book of a series marked', () => {
    const books = [
      book('w1', { series: 'Wheel', seriesIndex: 1, status: 'read', finished: ['2026-11-01'] }),
      book('w2', { series: 'Wheel', seriesIndex: 2, status: 'read', finished: ['2026-11-05'] }),
      book('z', { sleepRead: true, status: 'read', finished: ['2026-11-03'] }),
    ]
    const f = dartsFinishes(books)
    expect(f.map((x) => [x.bookId, x.lastOfSeries])).toEqual([
      ['w1', false],
      ['w2', true],
    ])
  })

  it('pages left: the pages minus her current page', () => {
    expect(pagesLeft(book('a', { pages: 400, progress: 0.92 }))).toBe(32)
    expect(pagesLeft(book('a', { pages: undefined }))).toBeNull()
  })
})

describe('checkout on the bookmark', async () => {
  const { bookCheckout } = await import('./bookmark')
  it('shows the checkout for 1 to 170 pages left on a book she is reading', () => {
    expect(bookCheckout(book('a', { pages: 400, progress: 0.92 }))).toBe('D16')
    expect(bookCheckout(book('a', { pages: 170, progress: 0 }))).toBe('T20 T20 Bull')
    expect(bookCheckout(book('a', { pages: 169, progress: 0 }))).toBeNull()
    expect(bookCheckout(book('a', { pages: 400, progress: 0 }))).toBeNull()
    expect(bookCheckout(book('a', { pages: 400, progress: 1 }))).toBeNull()
    expect(bookCheckout(book('a', { pages: 400, progress: 0.92, status: 'paused' }))).toBeNull()
  })
})

describe('tournament pages (Hanna, 12 December 2026)', () => {
  const books = [book('a', { readingLog: { '2026-11-01': 0.25 } }), book('s', { sleepRead: true, readingLog: { '2026-11-01': 0.1, '2026-11-02': 0.05 } })]
  const night = (d: string) => d === '2026-11-01'

  it('adds sleep reads and podcasts as they are: only the normal pages are doubled on a darts night', () => {
    const byDay = withSleepAndPodcast(dartsPagesByDay(books, { double: night, sleep: true }), { '2026-11-01': 10, '2026-11-03': 5 })
    // 100 pages doubled + 40 sleep pages + 10 podcast pages, none of those two doubled
    expect(byDay['2026-11-01'].pages).toBeCloseTo(200 + 40 + 10)
    expect(byDay['2026-11-02'].pages).toBeCloseTo(20)
    expect(byDay['2026-11-03'].pages).toBe(5)
    expect(byDay['2026-11-01'].books).toEqual({ a: 200 })
  })

  it('changes nothing without sleep reads or podcasts', () => {
    const plain = dartsPagesByDay([books[0]], { double: night, sleep: true })
    expect(withSleepAndPodcast(plain)).toEqual(plain)
  })
})
