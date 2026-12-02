import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { nextInSeries } = await import('./nextInSeries')

/** Next in the series after a finish (T-0134, D-0102 §6). */

const TODAY = '2026-12-01'

const wot = (n: number, over: Partial<Book> = {}): Book => ({
  id: `w${n}`,
  title: `Wheel of Time ${n}`,
  series: 'Wheel of Time',
  seriesIndex: n,
  authors: ['Robert Jordan'],
  color: '#333',
  status: 'want',
  addedAt: 0, pileFrom: '2026-12-01',
  ...over,
})
const read = (n: number, over: Partial<Book> = {}) => wot(n, { status: 'read', finished: ['2026-11-30'], ...over })

describe('next in the series', () => {
  it('books 1–2 of a 4-book series read and book 3 want on the shelf → book 3, to start', () => {
    const shelf = [read(1), read(2), wot(3), wot(4)]
    expect(nextInSeries(shelf[1], shelf, [], TODAY)).toEqual({ kind: 'start', book: shelf[2], index: 3 })
  })

  it('book 3 not on the shelf → "Book 3", to add to the wishlist', () => {
    const shelf = [read(1), read(2), wot(4)]
    expect(nextInSeries(shelf[1], shelf, [], TODAY)).toEqual({
      kind: 'wish',
      index: 3,
      series: 'Wheel of Time',
      query: 'Wheel of Time 3 Robert Jordan',
    })
  })

  it('book 3 only a wish → says it is on the wishlist', () => {
    const shelf = [read(1), read(2), wot(4)]
    const wish = wot(3, { wish: true })
    expect(nextInSeries(shelf[1], shelf, [wish], TODAY)).toEqual({ kind: 'wished', book: wish, index: 3 })
  })

  it('book 2 unread when book 1 is finished and book 3 is on the shelf → book 2, never book 3', () => {
    const shelf = [read(1), wot(2), wot(3)]
    expect(nextInSeries(shelf[0], shelf, [], TODAY)).toMatchObject({ kind: 'start', book: { id: 'w2' } })
    // and with book 2 not on the shelf: "Book 2"
    const gap = [read(1), wot(3)]
    expect(nextInSeries(gap[0], gap, [], TODAY)).toMatchObject({ kind: 'wish', index: 2 })
  })

  it('the last book → no offer', () => {
    const shelf = [read(1), read(2), read(3)]
    expect(nextInSeries(shelf[2], shelf, [], TODAY)).toBeNull()
  })

  it('a standalone → no offer', () => {
    const alone = { ...wot(1), id: 'x', title: 'Piranesi', series: undefined, seriesIndex: undefined, status: 'read' as const }
    expect(nextInSeries(alone, [alone, wot(2)], [], TODAY)).toBeNull()
  })

  it('a sleep series (or a sleep read) → no offer', () => {
    const shelf = [read(1, { sleepSeries: 'wheel of time' }), wot(2, { sleepSeries: 'wheel of time' })]
    expect(nextInSeries(shelf[0], shelf, [], TODAY)).toBeNull()
    const ticked = [read(1, { sleepRead: true }), wot(2)]
    expect(nextInSeries(ticked[0], ticked, [], TODAY)).toBeNull()
  })

  it('a next book not out yet → no offer to start it; only its release day when that day is known', () => {
    const noDay = [read(1), wot(2, { year: 2027 })]
    expect(nextInSeries(noDay[0], noDay, [], TODAY)).toBeNull()
    const withDay = [read(1), wot(2, { releaseDate: '2027-03-03' })]
    expect(nextInSeries(withDay[0], withDay, [], TODAY)).toEqual({ kind: 'later', book: withDay[1], date: '2027-03-03', index: 2 })
  })

  it('a next book she is already reading or has paused → no offer', () => {
    for (const status of ['reading', 'paused'] as const) {
      const shelf = [read(1), wot(2, { status })]
      expect(nextInSeries(shelf[0], shelf, [], TODAY)).toBeNull()
    }
  })

  it('a series without numbers: the first unread book on the shelf', () => {
    const hp = (id: string, title: string, year: number, over: Partial<Book> = {}): Book => ({
      ...wot(1),
      id,
      title,
      series: 'Harry Potter',
      seriesIndex: undefined,
      authors: ['J.K. Rowling'],
      year,
      ...over,
    })
    const shelf = [hp('a', 'Stone', 1997, { status: 'read', finished: ['2026-11-30'] }), hp('b', 'Chamber', 1998)]
    expect(nextInSeries(shelf[0], shelf, [], TODAY)).toMatchObject({ kind: 'start', book: { id: 'b' } })
  })
})
