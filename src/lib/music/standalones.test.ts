import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { interludes, orchestra, standaloneFinishes, standalonesToGo, yearMusic } from '../garden/music'
import { concertFrom, programmeInterludes, programmePieces } from './concert'
import { broughtBy, orchestraYears, standalonesLine } from './orchestra'

/** Standalones in the orchestra (Hanna, 3 Dec 2026). */

const TODAY = '2027-01-20'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `s${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: next,
  ...over,
})
const standalone = (title: string, ...finished: string[]) => book({ title, finished })

describe('standalones in the orchestra', () => {
  it('counts only books without a series name, rereads too, never sleep reads, wishes or the future', () => {
    const books = [
      standalone('A', '2026-03-01', '2026-06-01'),
      book({ title: 'One-book series', series: 'Lonely', seriesIndex: 1, finished: ['2026-04-01'] }),
      book({ title: 'Sleepy', finished: ['2026-04-02'], sleepRead: true }),
      book({ title: 'Wish', finished: ['2026-04-03'], wish: true }),
      standalone('Later', '2027-02-01'),
      book({ title: 'Unread', status: 'want' }),
    ]
    expect(standaloneFinishes(books, TODAY).map((f) => `${f.book.title} ${f.day}`)).toEqual(['A 2026-03-01', 'A 2026-06-01'])
  })

  it('brings a musician for every 5, carrying the count over into the next year', () => {
    const books = [
      standalone('One', '2026-12-01'),
      standalone('Two', '2026-12-05'),
      standalone('Three', '2026-12-09'),
      standalone('Four', '2027-01-02'),
      standalone('Five', '2027-01-10'),
      standalone('Six', '2027-01-11'),
    ]
    expect(orchestra(books, 2026, TODAY)).toEqual([])
    const [m, ...rest] = orchestra(books, 2027, TODAY)
    expect(rest).toEqual([])
    expect(m.series).toBe('Standalones')
    expect(m.day).toBe('2027-01-10')
    expect(m.standalones).toEqual(['One', 'Two', 'Three', 'Four', 'Five'])
    expect(m.instrument).not.toBe('oboe')
    expect(broughtBy(m)).toBe('Brought by finishing 5 standalones, the last on 10 January')
    // the same instrument every time
    expect(orchestra(books, 2027, TODAY)[0].instrument).toBe(m.instrument)
    expect(standalonesToGo(books, TODAY)).toBe(4)
    expect(standalonesLine(books, TODAY)).toBe('4 more standalones and a musician joins.')
    expect(orchestraYears(books, new Set(), new Set(), TODAY).map((y) => y.year)).toEqual([2027])
  })

  it('says "1 more standalone" and "5 more" with none yet', () => {
    expect(standalonesLine([], TODAY)).toBe('5 more standalones and a musician joins.')
    const four = ['a', 'b', 'c', 'd'].map((t, i) => standalone(t, `2027-01-0${i + 1}`))
    expect(standalonesLine(four, TODAY)).toBe('1 more standalone and a musician joins.')
  })

  it('lists the year\'s standalones as Interludes, apart from the series pieces', () => {
    const books = [
      ...['a', 'b', 'c', 'd', 'e'].map((t, i) => standalone(t, `2027-01-0${i + 1}`)),
      book({ title: 'S1', series: 'Saga', seriesIndex: 1, finished: ['2027-01-03'] }),
      book({ title: 'S2', series: 'Saga', seriesIndex: 2, finished: ['2027-01-04'] }),
      standalone('Old', '2026-05-05'),
    ]
    expect(interludes(books, 2027, TODAY)).toEqual(['a', 'b', 'c', 'd', 'e'])
    const music = yearMusic(books, 2027, new Set(), new Set(), TODAY)
    expect(music.musicians.map((m) => m.series)).toEqual(['Saga', 'Standalones'])
    expect(programmePieces(music.musicians)).toEqual(['1. Saga'])
    expect(programmeInterludes(music)).toEqual(['1. a', '2. b', '3. c', '4. d', '5. e'])
    expect(concertFrom(music.musicians)).toBe('From: Saga, your standalones')
  })
})
