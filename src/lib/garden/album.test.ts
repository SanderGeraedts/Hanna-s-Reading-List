import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { albumDays, newPage, nextPageLine, pageLine, yearAlbum } from './album'
import type { GardenPath, PathStone } from './path'
import { stonePlaces } from './snapshotImage'

/** The garden album (Garden part 2): a picture at the end of every season, worked out, never stored. */

let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `b${next++}`, title: `Book ${next}`, authors: [], color: '#aa3355', status: 'read', addedAt: next, ...over })
const stone = (day: string, gold = false): PathStone => ({ day, color: '#123456', book: {} as Book, marks: gold ? [{ kind: 'gold', books: [] }] : [], place: 0 })

const books = [book({ finished: ['2026-02-10'] }), book({ finished: ['2026-04-02'] }), book({ finished: ['2026-07-20'] }), book({ finished: ['2026-10-01'] })]
const path: GardenPath = {
  year: 2026,
  stones: [stone('2026-02-10', true), stone('2026-03-01'), stone('2026-04-02', true), stone('2026-07-20', true), stone('2026-10-01', true)],
  gold: 4,
  lanterns: 0,
  benches: 0,
}

describe('a year’s album', () => {
  it('has a page for every season that is over, the garden as it was on its last day', () => {
    const pages = yearAlbum(books, path, 2026, '2026-12-02')
    expect(pages.map((p) => p.label)).toEqual(['Winter 2026', 'Spring 2026', 'Summer 2026', 'Autumn 2026'])
    expect(pages.map((p) => p.tree.books)).toEqual([1, 2, 3, 4])
    expect(pages.map((p) => p.stones.length)).toEqual([1, 3, 4, 5])
    expect(pages[0].tree.look).toBe('bare')
    expect(pages[1].tree.look).toBe('blossom')
    expect(pages[3].tree.look).toBe('golden')
    expect(pageLine(pages[1])).toBe('2 books · 3 reading days')
  })

  it('adds the year’s end on 1 January, and a page only once its season is over', () => {
    expect(yearAlbum(books, path, 2026, '2027-01-01').map((p) => p.page)).toEqual(['winter', 'spring', 'summer', 'autumn', 'year-end'])
    expect(yearAlbum(books, path, 2026, '2026-05-31').map((p) => p.page)).toEqual(['winter'])
    expect(yearAlbum(books, path, 2026, '2026-06-01').map((p) => p.page)).toEqual(['winter', 'spring'])
    expect(yearAlbum(books, path, 0, '2026-06-01')).toEqual([])
  })

  it('knows 29 February in a leap year, and says when the next picture comes', () => {
    expect(albumDays(2028)[0].day).toBe('2028-02-29')
    expect(albumDays(2026)[0].day).toBe('2026-02-28')
    expect(nextPageLine(2026, '2026-12-02')).toBe('The next picture comes after 31 December.')
    expect(nextPageLine(2026, '2027-01-01')).toBeNull()
  })

  it('calls out a new page once, and never on the very first visit', () => {
    const pages = yearAlbum(books, path, 2026, '2026-12-02')
    expect(newPage(pages, null)).toBeNull()
    expect(newPage(pages, '2026-08-31')?.label).toBe('Autumn 2026')
    expect(newPage(pages, '2026-11-30')).toBeNull()
  })

  it('lays out a whole year of stones on the picture without leaving it', () => {
    for (const n of [1, 30, 200, 366]) {
      const s = stonePlaces(n)
      expect(s).toHaveLength(n)
      for (const p of s) {
        expect(p.x).toBeGreaterThan(0)
        expect(p.x).toBeLessThan(1080)
        expect(p.y).toBeLessThan(1350 - 120)
      }
    }
  })
})
