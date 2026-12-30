import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { AMOUNT_COLOURS, DAYS_LOOK_KEY, coverColours, dayDetails, dayLabel, feltOf, finishDays, monthLabel, monthsOf, patchColour, patchName, readDaysLook, readingPatches, readingYears, writeDaysLook } from './nookQuilt'

/** The days of the granny blanket (T-0293, before that the day grid of T-0262). */

const book = (over: Partial<Book>): Book => ({ id: 'b', title: 'Circe', authors: [], color: '#000', status: 'reading', addedAt: 1, editedAt: 1, ...over })

describe('the days with reading', () => {
  it('every day with reading has a patch and no other day has, paler to richer by how much; all reading counts', () => {
    const books = [
      book({ id: 'a', pages: 300, readingLog: { '2027-03-02': 100 / 300, '2027-03-01': 10 / 300, '2027-03-05': 0 } }),
      // an audiobook: a minute counts as a page
      book({ id: 'b', minutes: 600, readingLog: { '2027-03-03': 50 / 600, '2026-03-03': 0.1 } }),
    ]
    const days = readingPatches(books, 2027, new Set(['2027-03-04', '2026-01-01']))
    expect(days.map((d) => [d.day, d.level])).toEqual([
      ['2027-03-01', 1],
      ['2027-03-02', 4],
      ['2027-03-03', 3],
      ['2027-03-04', 1],
    ])
    expect(days.map((d) => patchColour(d))).toEqual(['#f2cbc3', '#9c3f4d', '#c96a6c', '#f2cbc3'])
  })

  it('a day she finished a book has a star, and counts as a reading day', () => {
    const books = [book({ pages: 200, finished: ['2026-12-31', '2027-02-14'], readingLog: { '2027-02-13': 0.5 } })]
    expect(readingPatches(books, 2027)).toEqual([
      { day: '2027-02-13', level: 4, star: false },
      { day: '2027-02-14', level: 1, star: true },
    ])
    expect([...finishDays(books, 2026)]).toEqual(['2026-12-31'])
  })

  it('knows the years and the months with reading, and only those', () => {
    const books = [book({ finished: ['2025-12-31'], readingLog: { '2027-02-13': 0.5, '2027-04-01': 0.1, '2027-02-20': 0.1, '2024-01-01': 0 } })]
    expect(readingYears(books, new Set(['2023-05-05']))).toEqual([2027, 2025, 2023])
    expect(readingYears([])).toEqual([])
    expect(monthsOf(readingPatches(books, 2027))).toEqual(['2027-02', '2027-04'])
    expect(monthLabel('2027-05')).toBe('May 2027')
  })

  it('leaves out a day that does not exist', () => {
    const odd = [{ id: 'o', title: 'Odd', authors: [], color: '#112233', status: 'read', addedAt: 1, finished: ['2027-13-45', '2027-02-30', '2027-05-10'], readingLog: { '2027-00-09': 0.2, '2024-14-01': 0.1 } } as Book]
    expect(monthsOf(readingPatches(odd, 2027))).toEqual(['2027-05'])
    expect(readingPatches(odd, 2027).map((d) => d.day)).toEqual(['2027-05-10'])
    expect(readingYears(odd)).toEqual([2027])
  })

  it('tells what she read on a day', () => {
    const books = [
      book({ id: 'a', title: 'Circe', pages: 300, readingLog: { '2027-05-12': 32 / 300 }, finished: ['2027-05-12'] }),
      book({ id: 'b', title: 'Dune', pages: 400, readingLog: { '2027-05-11': 0.1 } }),
    ]
    expect(dayLabel('2027-05-12')).toBe('Wednesday 12 May')
    expect(dayDetails(books, '2027-05-12')).toEqual(['Circe · 32 pages, finished ⭐'])
    expect(patchName('2027-05-12', dayDetails(books, '2027-05-12'))).toBe('Wednesday 12 May, Circe, 32 pages, finished')
    expect(dayDetails(books, '2027-05-13')).toEqual([])
    expect(dayDetails(books, '2027-05-13', new Set(['2027-05-13']))).toEqual(['You read'])
  })
})

describe('the cover colours look (T-0264)', () => {
  const red = '#c03030'
  const blue = '#3050c0'
  const green = '#30a050'

  it('gives a day the true colour of the book with the most pages read that day', () => {
    const books = [
      book({ id: 'a', color: red, pages: 300, readingLog: { '2027-03-01': 30 / 300, '2027-03-02': 10 / 300 } }),
      book({ id: 'b', color: blue, pages: 100, readingLog: { '2027-03-01': 20 / 100, '2027-03-02': 50 / 100 } }),
    ]
    const c = coverColours(books, 2027)
    expect(c.get('2027-03-01')).toBe(red)
    expect(c.get('2027-03-02')).toBe(blue)
    // the softened one stays for the Sweet shop and Macarons
    expect(feltOf(red)).toBe('#ce6660')
  })

  it('gives a sleep read or an audiobook its own cover colour', () => {
    const books = [
      book({ id: 's', color: green, pages: 120, sleepRead: true, readingLog: { '2027-04-01': 0.25 } }),
      book({ id: 'l', color: blue, minutes: 600, formats: ['audiobook'], readingLog: { '2027-04-02': 0.1 } }),
    ]
    expect([...coverColours(books, 2027)]).toEqual([
      ['2027-04-01', green],
      ['2027-04-02', blue],
    ])
  })

  it('gives a day without a book (a kept day) the first step, and a finish-only day the colour of that book', () => {
    const books = [
      book({ id: 'a', color: red, pages: 100, readingLog: { '2027-05-01': 0.5 }, finished: ['2027-06-10'] }),
      book({ id: 'n', color: '', pages: 100, readingLog: { '2027-05-03': 0.9 } }),
    ]
    const c = coverColours(books, 2027)
    expect(readingPatches(books, 2027, new Set(['2027-05-02'])).map((d) => [d.day, patchColour(d, c)])).toEqual([
      ['2027-05-01', red],
      ['2027-05-02', AMOUNT_COLOURS[0]],
      ['2027-05-03', AMOUNT_COLOURS[0]],
      ['2027-06-10', red],
    ])
  })

  it('remembers the chosen look on this device, how much by default', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(readDaysLook(storage)).toBe('amount')
    writeDaysLook('covers', storage)
    expect(store.get(DAYS_LOOK_KEY)).toBe('covers')
    expect(readDaysLook(storage)).toBe('covers')
    expect(readDaysLook(undefined)).toBe('amount')
  })
})
