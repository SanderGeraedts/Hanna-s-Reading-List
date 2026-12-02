import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { allSeries, sortSeries } from './seriesPage'

let n = 0
const book = (title: string, extra: Partial<Book> = {}) =>
  ({ id: `b${n++}`, title, authors: ['Ann Author'], color: '#333', status: 'want', addedAt: 1, pileFrom: '2026-12-01', ...extra }) as Book

describe('the Series page (T-0132)', () => {
  const shelf = [
    book('Dune', { series: 'Dune', seriesIndex: 1, status: 'read', finished: ['2026-01-02'], authors: ['Frank Herbert'] }),
    book('Dune Messiah', { series: 'Dune', seriesIndex: 2, status: 'reading', authors: ['Frank Herbert'] }),
    book('God Emperor', { series: 'Dune', seriesIndex: 4, authors: ['Frank Herbert'] }),
    book('Alpha', { series: 'Alpha', seriesIndex: 1, status: 'read', finished: ['2026-05-01'], authors: ['Zed'] }),
    book('Alpha Two', { series: 'Alpha', seriesIndex: 2, status: 'read', finished: ['2026-05-03'], authors: ['Zed'] }),
    book('Lonely', { series: 'Lonely', seriesIndex: 1 }),
    book('Wish', { series: 'Alpha', seriesIndex: 3, wish: true }),
  ]

  it('shows every series of two books or more, A–Z, its books in order with the numbers it skips', () => {
    const rows = allSeries(shelf)
    expect(rows.map((r) => r.name)).toEqual(['Alpha', 'Dune'])
    const dune = rows.find((r) => r.name === 'Dune')!
    expect(dune.slots.map((s) => (s.book ? s.book.title : `#${s.index} missing`))).toEqual(['Dune', 'Dune Messiah', '#3 missing', 'God Emperor'])
    expect([dune.read, dune.total]).toEqual([1, 3])
    // the wishlist doesn't count
    expect(rows.find((r) => r.name === 'Alpha')!.total).toBe(2)
  })

  it('sorts as she chooses', () => {
    const rows = allSeries(shelf)
    expect(sortSeries(rows, 'az').map((r) => r.name)).toEqual(['Alpha', 'Dune'])
    // Dune is under way, Alpha is finished
    expect(sortSeries(rows, 'progress').map((r) => r.name)).toEqual(['Dune', 'Alpha'])
    expect(sortSeries(rows, 'author').map((r) => r.name)).toEqual(['Dune', 'Alpha'])
    expect(sortSeries(rows, 'recent').map((r) => r.name)).toEqual(['Alpha', 'Dune'])
  })
})

describe('Read the series opens the next unread book (T-0132)', async () => {
  const { nextInSeries } = await import('./seriesChallenge')
  it('picks the first book in series order she has not read', () => {
    const a = book('One', { series: 'S', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] })
    const b = book('Three', { series: 'S', seriesIndex: 3 })
    const c = book('Two', { series: 'S', seriesIndex: 2 })
    expect(nextInSeries({ books: [b, a, c] }, [a, b, c])?.title).toBe('Two')
    const done = book('Done', { series: 'T', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] })
    expect(nextInSeries({ books: [done] }, [done])).toBeUndefined()
  })
})

describe('Series page: next book up and the Completed shelf (Hanna, 29 Nov)', async () => {
  const { seriesNext, splitCompleted } = await import('./seriesPage')
  const { readNextChoices } = await import('./readNext')
  const next = (books: Book[], name: string) => {
    const ids = new Set(readNextChoices(books).map((b) => b.id))
    return seriesNext(allSeries(books).find((r) => r.name === name)!, ids)
  }

  it('offers the first unread book, on her pile, when the books before it are read', () => {
    const books = [
      book('A1', { series: 'A', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] }),
      book('A3', { series: 'A', seriesIndex: 3 }),
      book('A2', { series: 'A', seriesIndex: 2 }),
    ]
    const n = next(books, 'A')
    expect(n.kind === 'book' && n.book.title).toBe('A2')
    expect(n.kind === 'book' && n.canPile).toBe(true)
  })

  it('never offers book 3 when book 2 is not on her shelf', () => {
    const books = [book('B1', { series: 'B', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] }), book('B3', { series: 'B', seriesIndex: 3 })]
    expect(next(books, 'B')).toEqual({ kind: 'missing', index: 2 })
  })

  it('has nothing to offer while she is reading one, and says done when all are read', () => {
    const reading = [book('C1', { series: 'C', seriesIndex: 1, status: 'reading' }), book('C2', { series: 'C', seriesIndex: 2 })]
    expect(next(reading, 'C').kind).toBe('reading')
    const done = [
      book('D1', { series: 'D', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] }),
      book('D2', { series: 'D', seriesIndex: 2, status: 'read', finished: ['2026-01-02'] }),
    ]
    expect(next(done, 'D').kind).toBe('done')
  })

  it('shows the book but no pile button when the rules say not yet (not out yet)', () => {
    const books = [
      book('E1', { series: 'E', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] }),
      book('E2', { series: 'E', seriesIndex: 2, releaseDate: '2099-01-01' }),
    ]
    const n = next(books, 'E')
    expect(n.kind === 'book' && n.book.title).toBe('E2')
    expect(n.kind === 'book' && n.canPile).toBe(false)
  })

  it('puts finished series on the Completed shelf', () => {
    const books = [
      book('Dune', { series: 'Dune', seriesIndex: 1, status: 'read', finished: ['2026-01-02'] }),
      book('Dune Messiah', { series: 'Dune', seriesIndex: 2 }),
      book('Alpha', { series: 'Alpha', seriesIndex: 1, status: 'read', finished: ['2026-05-01'] }),
      book('Alpha Two', { series: 'Alpha', seriesIndex: 2, status: 'read', finished: ['2026-05-03'] }),
    ]
    const { open, completed } = splitCompleted(allSeries(books))
    expect(open.map((r) => r.name)).toEqual(['Dune'])
    expect(completed.map((r) => r.name)).toEqual(['Alpha'])
  })
})
