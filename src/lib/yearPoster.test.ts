import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { POSTER, digitLayout, posterData, posterGrid } from './yearPoster'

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
  it('covers only: the year on one row of digits, finer when there are more books than spots', () => {
    const few = digitLayout(2026, 5)
    // "2026" on one row: four digits of 5 columns with one between, 7 rows
    expect(few).toMatchObject({ cols: 23, rows: 7 })
    // the digit 1 in the top-left corner of "2" (row 0: 01110) is a spot, the corner is not
    expect(few.slots).toContainEqual({ col: 1, row: 0 })
    expect(few.slots).not.toContainEqual({ col: 0, row: 0 })
    // nothing in the gap columns
    expect(few.slots.some((s) => s.col % 6 === 5)).toBe(false)
    // reading order: row by row
    const order = few.slots.map((s) => s.row * 100 + s.col)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    const many = digitLayout(2026, few.slots.length + 1)
    expect(many.cols).toBe(46)
    expect(many.slots.length).toBe(few.slots.length * 4)
    expect(digitLayout(2026, 100000).cols).toBe(69)
  })
})
