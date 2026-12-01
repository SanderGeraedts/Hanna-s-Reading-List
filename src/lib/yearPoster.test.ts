import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { POSTER, posterData, posterGrid } from './yearPoster'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'read', addedAt: 1, pages: 300, ...extra })

describe('the year poster (Hanna, 29 November)', () => {
  it('has the year’s books in reading order, each once, the pages, and the best book', () => {
    const books = [
      book('late', { finished: ['2026-11-01'], rating: 5 }),
      book('early', { finished: ['2026-02-01', '2026-08-01'], rating: 4 }),
      book('old', { finished: ['2025-05-01'], rating: 5 }),
      book('listen', { formats: ['storytel'], pages: undefined, minutes: 350, finished: ['2026-05-01'], rating: 5 }),
    ]
    const d = posterData(books, 2026)
    expect(d.books.map((b) => b.id)).toEqual(['early', 'listen', 'late'])
    expect(d.pages).toBe(800)
    // the highest rated, the last finished of those
    expect(d.best!.id).toBe('late')
    expect(posterData(books, 2024)).toMatchObject({ books: [], pages: 0 })
  })
  it('fits any number of covers in the box, 2:3 and as big as fits', () => {
    const box = { x: 0, y: 0, w: POSTER.w - 112, h: 900 }
    for (const n of [1, 12, 40, 120]) {
      const g = posterGrid(n, box)
      const rows = Math.ceil(n / g.cols)
      expect(g.cell.h).toBeCloseTo(g.cell.w * 1.5)
      if (n <= 120) expect(rows * g.cell.h + (rows - 1) * g.gap).toBeLessThanOrEqual(box.h + 1e-6)
    }
    expect(posterGrid(12, box).cell.w).toBeGreaterThan(posterGrid(120, box).cell.w)
  })
})
