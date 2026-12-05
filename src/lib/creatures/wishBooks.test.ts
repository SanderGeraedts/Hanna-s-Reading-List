import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { wishBooks } from './wishBooks'
import { wishOfTheDay } from './personality'

/** A creature's wish shows the books she could use for it (Hanna, 5 December 2026). */

const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: [], status: 'want', color: '#000', addedAt: Date.UTC(2026, 11, 10), ...b }) as Book

describe('wishBooks', () => {
  it('a genre wish: the book she is reading when it fits', () => {
    const books = [book({ id: 'now', status: 'reading', genres: ['Fantasy'] }), book({ id: 'pile', genres: ['Fantasy'] })]
    expect(wishBooks({ genre: 'fantasy' }, books)).toMatchObject({ kind: 'genre', genre: 'fantasy', reading: true, books: [{ id: 'now' }] })
  })

  it('else the books of that kind on her pile, Up next first; never read books, wishes or Someday books', () => {
    const books = [
      book({ id: 'now', status: 'reading', genres: ['Romance'] }),
      book({ id: 'b-pile', genres: ['Fantasy'] }),
      book({ id: 'a-pile', genres: ['Fantasy'] }),
      book({ id: 'z-up', genres: ['Fantasy'], upNext: 1 }),
      book({ id: 'read', status: 'read', readCount: 1, genres: ['Fantasy'] }),
      book({ id: 'wish', wish: true, genres: ['Fantasy'] }),
      book({ id: 'other', genres: ['Crime'] }),
      book({ id: 'someday', genres: ['Fantasy'], addedAt: 0 }),
    ]
    const fit = wishBooks({ genre: 'Fantasy' }, books)
    expect(fit.kind === 'genre' && fit.books.map((b) => b.id)).toEqual(['z-up', 'a-pile', 'b-pile'])
    expect(fit.kind === 'genre' && fit.reading).toBe(false)
  })

  it('none of that kind on her pile: an empty list (the dashboard offers the bookcase filtered on it)', () => {
    const fit = wishBooks({ genre: 'Horror' }, [book({ id: 'x', genres: ['Fantasy'] })])
    expect(fit).toEqual({ kind: 'genre', genre: 'Horror', books: [], reading: false })
  })

  it('a wish without a kind of book ("read 20 pages"): the book she is reading, or none', () => {
    const books = [book({ id: 'now', status: 'reading' }), book({ id: 'pile' })]
    expect(wishBooks({}, books)).toMatchObject({ kind: 'reading', book: { id: 'now' } })
    expect(wishBooks({}, [book({ id: 'pile' })])).toEqual({ kind: 'reading', book: null })
  })

  it('a genre wish of the day carries its genre', () => {
    const pets = [{ id: 'p1', name: 'Pip', hatchDay: '2026-01-01' }]
    const books = [book({ id: 'a', genres: ['Fantasy'] })]
    for (let d = 1; d <= 20; d++) {
      const day = `2026-12-${String(d).padStart(2, '0')}`
      const w = wishOfTheDay(pets, books, day)!
      if (w.text.includes('fantasy')) expect(w.genre).toBe('Fantasy')
      else expect(w.genre).toBeUndefined()
    }
  })
})
