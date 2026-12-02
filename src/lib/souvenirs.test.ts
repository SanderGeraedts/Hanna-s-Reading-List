import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { souvenirOf } from './souvenirs'
import { cleanRoom } from './room'

const book = (extra: Partial<Book> = {}): Book => ({ id: 'b', title: 'A Book', authors: ['A'], color: '#335577', status: 'read', finished: ['2026-05-01'], addedAt: 1, ...extra })

describe('souvenirs tucked in books (Hanna, 29 November)', () => {
  it('a postcard from abroad, never from the Netherlands', () => {
    expect(souvenirOf(book({ places: ['Paris (France)'] }))).toEqual({ kind: 'postcard', country: 'France' })
    expect(souvenirOf(book({ places: ['Amsterdam'] }))).toBeUndefined()
  })
  it('a map scrap for a made-up world', () => {
    expect(souvenirOf(book({ places: ['Narnia (Imaginary place)'] }))?.kind).toBe('map')
  })
  it('a pressed flower in a 4 or 5 star romance or cosy book', () => {
    expect(souvenirOf(book({ genres: ['Romance'], rating: 5 }))?.kind).toBe('flower')
    expect(souvenirOf(book({ genres: ['Romance'], rating: 3 }))).toBeUndefined()
  })
  it('a receipt in a book bought from her wishlist', () => {
    expect(souvenirOf(book({ wasWished: true }))?.kind).toBe('receipt')
  })
  it('only one, the bookmark and Up next ribbon first, never on a wish or a CD case', () => {
    expect(souvenirOf(book({ places: ['Italy'], genres: ['Romance'], rating: 5 }))?.kind).toBe('postcard')
    expect(souvenirOf(book({ status: 'reading', wasWished: true }))).toBeUndefined()
    expect(souvenirOf(book({ status: 'want', finished: undefined, upNext: 1, wasWished: true }))).toBeUndefined()
    expect(souvenirOf(book({ wish: true, wasWished: true } as Partial<Book>))).toBeUndefined()
    expect(souvenirOf(book({ formats: ['storytel'], wasWished: true }))).toBeUndefined()
    // off the Digital bookcase an audiobook is a paper book, with the paper book's extras (Hanna, 2 Dec)
    expect(souvenirOf(book({ formats: ['storytel'], wasWished: true }), false)).toEqual({ kind: 'receipt' })
  })
  it('one switch, on unless she turned it off', () => {
    expect(cleanRoom({}).souvenirs).toBe(true)
    expect(cleanRoom({ souvenirs: false }).souvenirs).toBe(false)
  })
})
