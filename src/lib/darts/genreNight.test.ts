import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { GENRE_BOOST, genreBoost, genreOfNight, nightGenres, onPileOn, pileBookFor, pileGenres } from './genreNight'
import { dartsPagesByDay } from './pages'

/** The genre of the night (Hanna, 29 November): from her want-to-read pile, ×1.25 in darts. */

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], status: 'want', addedAt: Date.parse('2026-01-01T12:00:00Z'), pileFrom: '2026-12-01', color: '#888888', ...over }) as Book

const none = new Set<string>()

describe('the pile on a night', () => {
  it("holds books on the shelf by then that weren't begun yet; never wishes, sleep reads or books without a genre", () => {
    expect(onPileOn(book('a', { genres: ['Fantasy'] }), '2026-06-01', none)).toBe(true)
    expect(onPileOn(book('a', { genres: ['Fantasy'], addedAt: Date.parse('2026-07-01T12:00:00Z') }), '2026-06-01', none)).toBe(false)
    expect(onPileOn(book('a', { genres: ['Fantasy'], wish: true }), '2026-06-01', none)).toBe(false)
    expect(onPileOn(book('a', { genres: ['Fantasy'] }), '2026-06-01', new Set(['a']))).toBe(false)
    expect(onPileOn(book('a', { genres: [] }), '2026-06-01', none)).toBe(false)
  })

  it('a book she started later was still on the pile that night, so a past night keeps its genre', () => {
    const later = book('a', { genres: ['Romance'], status: 'read', started: ['2026-08-01'], finished: ['2026-08-10'] })
    expect(onPileOn(later, '2026-06-01', none)).toBe(true)
    expect(onPileOn(later, '2026-08-05', none)).toBe(false)
    // a read book with no days at all: not known to be on the pile
    expect(onPileOn(book('b', { genres: ['Romance'], status: 'read' }), '2026-06-01', none)).toBe(false)
  })
})

describe('the pick', () => {
  const pile = [
    ...Array.from({ length: 9 }, (_, i) => book(`f${i}`, { genres: ['Fantasy'] })),
    book('r', { genres: ['Romance'] }),
    book('s', { genres: ['Thriller'], sleepRead: true }),
  ]

  it("counts the pile's genres, leaving sleep reads out", () => {
    expect(Object.fromEntries(pileGenres(pile, '2026-06-01'))).toEqual({ Fantasy: 9, Romance: 1 })
  })

  it('is fixed per day, and a genre with more pile books comes up more often', () => {
    expect(genreOfNight(pile, '2026-06-02')).toBe(genreOfNight(pile, '2026-06-02'))
    const days = Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2026, 5, 1) + i * 86_400_000).toISOString().slice(0, 10))
    const picks = days.map((d) => genreOfNight(pile, d))
    expect(picks.filter((g) => g === 'Fantasy').length).toBeGreaterThan(150)
    expect(picks.filter((g) => g === 'Romance').length).toBeGreaterThan(0)
    expect(picks).not.toContain('Thriller')
  })

  it('is none without pile genres', () => {
    expect(genreOfNight([book('x')], '2026-06-01')).toBeNull()
  })
})

describe('×1.25 in darts', () => {
  it("pages that night in a book of that genre count ×1.25, on top of the double; other books and other days don't", () => {
    const fantasy = book('f', { genres: ['Fantasy'], status: 'reading', pages: 100, readingLog: { '2026-06-01': 0.4, '2026-06-02': 0.4 } })
    const other = book('o', { genres: ['Romance'], status: 'reading', pages: 100, readingLog: { '2026-06-01': 0.2 } })
    const boost = genreBoost(new Map([['2026-06-01', 'Fantasy']]))
    const byDay = dartsPagesByDay([fantasy, other], { double: (d) => d === '2026-06-01', boost })
    expect(byDay['2026-06-01'].books.f).toBeCloseTo(40 * 2 * GENRE_BOOST)
    expect(byDay['2026-06-01'].books.o).toBeCloseTo(20 * 2)
    expect(byDay['2026-06-02'].books.f).toBeCloseTo(40)
  })

  it('a sleep read of that genre never counts', () => {
    const sleepy = book('z', { genres: ['Fantasy'], status: 'reading', pages: 100, sleepRead: true, readingLog: { '2026-06-01': 0.5 } })
    const byDay = dartsPagesByDay([sleepy], { boost: genreBoost(new Map([['2026-06-01', 'Fantasy']])) })
    expect(byDay['2026-06-01']).toBeUndefined()
  })

  it('every darts night gets its genre', () => {
    const pile = [book('a', { genres: ['Fantasy'] })]
    expect([...nightGenres(pile, ['2026-06-01', '2026-06-03'])]).toEqual([
      ['2026-06-01', 'Fantasy'],
      ['2026-06-03', 'Fantasy'],
    ])
  })
})

describe('the suggested pile book', () => {
  it('is one of that genre, never book 3 of a series before book 2', () => {
    const books = [
      book('one', { title: 'Saga 1', series: 'Saga', seriesIndex: 1, genres: ['Fantasy'], status: 'read', finished: ['2026-01-05'] }),
      book('three', { title: 'Saga 3', series: 'Saga', seriesIndex: 3, genres: ['Fantasy'] }),
      book('two', { title: 'Saga 2', series: 'Saga', seriesIndex: 2, genres: ['Fantasy'] }),
      book('rom', { genres: ['Romance'] }),
    ]
    for (const day of ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04']) expect(pileBookFor(books, 'Fantasy', day)?.id).toBe('two')
    expect(pileBookFor(books, 'Horror', '2026-06-01')).toBeNull()
  })
})
