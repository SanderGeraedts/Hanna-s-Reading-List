import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { spineCreases, spineEmblem, spineParts, spineTitleRun, wearTier } from './bookLooks'

/** T-0227 part 1, as Hanna chose it on 17 December 2026: the books themselves. */
const book = (over: Partial<Book> = {}): Book => ({ id: 'b1', title: 'A Book', authors: ['Ann Author'], color: '#336699', status: 'want', addedAt: 0, ...over })

describe('worn and loved, by times read', () => {
  it('never finished is new, read once fresh, twice a hint, three or four times loved, five or more battered', () => {
    expect(wearTier(book())).toBe('new')
    expect(wearTier(book({ status: 'reading' }))).toBe('new')
    expect(wearTier(book({ status: 'read' }))).toBe('fresh')
    expect(wearTier(book({ status: 'read', readCount: 2 }))).toBe('hint')
    expect(wearTier(book({ status: 'read', readCount: 3 }))).toBe('loved')
    expect(wearTier(book({ status: 'read', readCount: 4 }))).toBe('loved')
    expect(wearTier(book({ status: 'read', readCount: 5 }))).toBe('battered')
    expect(wearTier(book({ status: 'read', readCount: 40 }))).toBe('battered')
    // the finished dates count too, whichever is more
    expect(wearTier(book({ status: 'read', readCount: 1, finished: ['2024-01-01', '2024-06-01', '2025-01-01', '2025-06-01', '2026-01-01'] }))).toBe('battered')
  })
  it('a wish is shop-new however often it was read', () => {
    expect(wearTier(book({ wish: true, readCount: 9 }))).toBe('new')
  })
  it('a new book has no creases; a read paperback a few, a hardcover only once loved; most on a paperback', () => {
    expect(spineCreases('new', 'gloss')).toBe(0)
    expect(spineCreases('fresh', 'gloss')).toBeGreaterThan(0)
    expect(spineCreases('fresh', 'jacket')).toBe(0)
    expect(spineCreases('hint', 'jacket')).toBe(0)
    expect(spineCreases('loved', 'gloss')).toBeGreaterThan(spineCreases('loved', 'jacket'))
    expect(spineCreases('battered', 'gloss')).toBeGreaterThan(spineCreases('loved', 'gloss'))
    expect(spineCreases('battered', 'leather')).toBeGreaterThan(0)
  })
  it('is the same every time for a book (no saved data)', () => {
    const b = book({ status: 'read', readCount: 3 })
    expect(spineParts(b)).toEqual(spineParts({ ...b }))
    expect(spineParts(b).tier).toBe('loved')
  })
})

describe('one modern sans and no gold', () => {
  it('no gold foil title, not even on a fantasy hardcover or a classic (Hanna, 17 December 2026)', () => {
    expect('foil' in spineParts(book({ formats: ['hardcover'], genres: ['Fantasy'] }))).toBe(false)
    expect('foil' in spineParts(book({ genres: ['Classics'], year: 1850 }))).toBe(false)
  })
})

describe('the little emblem at the bottom', () => {
  it('a moon for a sleep read, a star for five stars, a heart for a favourite', () => {
    expect(spineEmblem(book({ sleepRead: true, rating: 5 }))).toBe('moon')
    expect(spineEmblem(book({ rating: 5 }))).toBe('star')
    expect(spineEmblem(book({ rating: 4.5 }))).toBe('heart')
    expect(spineEmblem(book({ rating: 3, characters: [{ name: 'Fox', fav: true }] }))).toBe('heart')
    expect(spineEmblem(book({ rating: 4 }))).toBeUndefined()
    expect(spineEmblem(book())).toBeUndefined()
  })
})

describe('the title fits on the spine', () => {
  it('stays between the top pieces and the bottom pieces, with a hair of air', () => {
    const H = 800
    const { from, length } = spineTitleRun(H, 80, 700)
    expect(from).toBeGreaterThan(80)
    expect(from + length).toBeLessThan(700)
    expect(length).toBeGreaterThan(500)
  })
  it('never longer than 82% of the spine, never negative', () => {
    expect(spineTitleRun(1000, 0, 1000).length).toBeLessThanOrEqual(820)
    expect(spineTitleRun(1000, 600, 590).length).toBe(0)
  })
})

describe('a series shares a colour family', () => {
  it("has book 1's colour as its base, whatever the order on the shelf", async () => {
    const { seriesBase } = await import('./shelfLayout')
    const books = [book({ id: 's2', color: '#aa3300' }), book({ id: 's1', color: '#225588' }), book({ id: 'x', color: '#000000' })]
    const series = new Map([
      ['s1', { key: 'k', index: 1 }],
      ['s2', { key: 'k', index: 2 }],
      ['x', { key: '' }],
    ])
    expect([...seriesBase(books, series)]).toEqual([['k', '#225588']])
  })
})
