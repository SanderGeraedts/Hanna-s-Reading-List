import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { hasFoil, spineCreases, spineEmblem, spineFace, spineParts, spineTitleRun, wearTier } from './bookLooks'
import { BOOK_HEIGHT, bookDims, bookHeightRange, bookThickness } from './shelfLayout'

/** T-0227 part 1, as Hanna chose it on 17 December 2026: the books themselves. */
const book = (over: Partial<Book> = {}): Book => ({ id: 'b1', title: 'A Book', authors: ['Ann Author'], color: '#336699', status: 'want', addedAt: 0, ...over })

describe('worn and loved, by times read', () => {
  it('read once is fresh, twice a hint, three or four times loved, five or more battered', () => {
    expect(wearTier(book())).toBe('fresh')
    expect(wearTier(book({ status: 'read' }))).toBe('fresh')
    expect(wearTier(book({ status: 'read', readCount: 2 }))).toBe('hint')
    expect(wearTier(book({ status: 'read', readCount: 3 }))).toBe('loved')
    expect(wearTier(book({ status: 'read', readCount: 4 }))).toBe('loved')
    expect(wearTier(book({ status: 'read', readCount: 5 }))).toBe('battered')
    expect(wearTier(book({ status: 'read', readCount: 40 }))).toBe('battered')
  })
  it('a wish is shop-new however often it was read', () => {
    expect(wearTier(book({ wish: true, readCount: 9 }))).toBe('fresh')
  })
  it('creases only from gently loved on, most on a soft paperback', () => {
    expect(spineCreases('fresh', 'gloss')).toBe(0)
    expect(spineCreases('hint', 'gloss')).toBe(0)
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

describe('lettering that suits the cover', () => {
  it('classics engraved, romance in script, thrillers bold, children rounded, the rest serif', () => {
    expect(spineFace(book({ genres: ['Classics'] }))).toBe('classic')
    expect(spineFace(book({ year: 1813 }))).toBe('classic')
    expect(spineFace(book({ genres: ['Romance'] }))).toBe('script')
    expect(spineFace(book({ genres: ['Romantasy'] }))).toBe('script')
    expect(spineFace(book({ genres: ['Thriller'] }))).toBe('bold')
    expect(spineFace(book({ genres: ['Crime'] }))).toBe('bold')
    expect(spineFace(book({ genres: ["Children's"] }))).toBe('rounded')
    expect(spineFace(book({ genres: ['Fantasy'] }))).toBe('serif')
    expect(spineFace(book())).toBe('serif')
  })
  it('gold foil on every hardcover and classic, as well as fantasy and romance', () => {
    expect(hasFoil(book({ formats: ['hardcover'] }))).toBe(true)
    expect(hasFoil(book({ genres: ['Classics'], formats: ['paperback'] }))).toBe(true)
    expect(hasFoil(book({ formats: ['paperback'] }))).toBe(false)
    expect(hasFoil(book({ formats: ['ebook'] }))).toBe(false)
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

describe('sizes vary by format and pages', () => {
  it('a paperback stands lower in the mix than a hardcover, both inside the old range', () => {
    const soft = bookHeightRange('gloss')
    const hard = bookHeightRange('jacket')
    expect(soft.min).toBe(BOOK_HEIGHT.min)
    expect(hard.max).toBe(BOOK_HEIGHT.max)
    expect(hard.min).toBeGreaterThan(soft.min)
    expect(hard.max).toBeGreaterThan(soft.max)
  })
  it("thicker with more pages, and a hardcover's boards add a little", () => {
    expect(bookThickness(600, 'gloss')).toBeGreaterThan(bookThickness(200, 'gloss'))
    expect(bookThickness(300, 'jacket')).toBeGreaterThan(bookThickness(300, 'gloss'))
    expect(bookThickness(5000, 'jacket')).toBeLessThanOrEqual(0.085)
    expect(bookThickness(10, 'gloss')).toBeGreaterThanOrEqual(0.015)
  })
  it('a long hardcover is taller than a short paperback of the same key', () => {
    const short = bookDims(book({ id: 'x', pages: 150, formats: ['paperback'] }))
    const long = bookDims(book({ id: 'x', pages: 700, formats: ['hardcover'] }))
    expect(long.h).toBeGreaterThan(short.h)
    expect(long.t).toBeGreaterThan(short.t)
  })
})
