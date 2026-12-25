import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { QUILT_LOOK_KEY, cellOf, coverColours, dayAt, dayDetails, dayLabel, feltOf, finishDays, quiltOf, quiltPaths, quiltSummary, readQuiltLook, writeQuiltLook, yearDays } from './nookQuilt'

/** 🛏️ The reading quilt on the nook's daybed (T-0262). */

const book = (over: Partial<Book>): Book => ({ id: 'b', title: 'Circe', authors: [], color: '#000', status: 'reading', addedAt: 1, editedAt: 1, ...over })

describe('the reading quilt', () => {
  it('has a square for every day of the year, leap years too', () => {
    expect(yearDays(2027)).toHaveLength(365)
    expect(yearDays(2028)).toHaveLength(366)
    expect(yearDays(2027)[0]).toBe('2027-01-01')
    expect(yearDays(2027).at(-1)).toBe('2027-12-31')
  })

  it('colours reading days paler to richer by amount, plain on non-reading days, all reading counts', () => {
    const books = [
      book({ id: 'a', pages: 300, readingLog: { '2027-03-01': 10 / 300, '2027-03-02': 100 / 300 } }),
      // an audiobook: a minute counts as a page
      book({ id: 'b', minutes: 600, readingLog: { '2027-03-03': 50 / 600 } }),
    ]
    const q = quiltOf(books, 2027, new Set(['2027-03-04']))
    const lv = (d: string) => q.days.find((x) => x.day === d)!.level
    expect(lv('2027-03-01')).toBe(1)
    expect(lv('2027-03-02')).toBe(4)
    expect(lv('2027-03-03')).toBe(3)
    expect(lv('2027-03-04')).toBe(1)
    expect(lv('2027-03-05')).toBe(0)
    expect(q.read).toBe(4)
  })

  it('puts a star on finish days, which count as reading days', () => {
    const books = [book({ pages: 200, finished: ['2026-12-31', '2027-02-14'], readingLog: { '2027-02-13': 0.5 } })]
    const q = quiltOf(books, 2027)
    expect(q.days.filter((d) => d.star).map((d) => d.day)).toEqual(['2027-02-14'])
    expect(q.days.find((d) => d.day === '2027-02-14')!.level).toBe(1)
    expect(q.stars).toBe(1)
    expect(q.read).toBe(2)
    expect(quiltSummary(q)).toBe('2027 quilt: 2 reading days, 1 star')
    expect([...finishDays(books, 2026)]).toEqual(['2026-12-31'])
  })

  it('maps days to a row per month and a column per date, and back', () => {
    expect(cellOf('2027-05-12')).toEqual({ col: 11, row: 4 })
    expect(dayAt(2027, 11, 4)).toBe('2027-05-12')
    expect(dayAt(2027, 29, 1)).toBeNull()
    expect(dayAt(2028, 28, 1)).toBe('2028-02-29')
    expect(dayAt(2027, 0, 12)).toBeNull()
    expect(dayAt(2027, -1, 0)).toBeNull()
  })

  it('draws hundreds of squares as one path per level plus one for the stars', () => {
    const q = quiltOf([book({ pages: 100, finished: ['2027-01-02'], readingLog: { '2027-01-01': 0.5 } })], 2027)
    const { levels, stars } = quiltPaths(q, 10)
    expect(levels).toHaveLength(5)
    expect(levels[0].match(/M/g)).toHaveLength(363)
    expect(levels[3].match(/M/g)).toHaveLength(1)
    expect(levels[1]).toContain('M10 0h9v9h-9Z')
    expect(stars.match(/M/g)).toHaveLength(1)
  })

  it('tells what she read on a day', () => {
    const books = [
      book({ id: 'a', title: 'Circe', pages: 300, readingLog: { '2027-05-12': 32 / 300 }, finished: ['2027-05-12'] }),
      book({ id: 'b', title: 'Dune', pages: 400, readingLog: { '2027-05-11': 0.1 } }),
    ]
    expect(dayLabel('2027-05-12')).toBe('Wednesday 12 May')
    expect(dayDetails(books, '2027-05-12')).toEqual(['Circe · 32 pages, finished ⭐'])
    expect(dayDetails(books, '2027-05-13')).toEqual([])
    expect(dayDetails(books, '2027-05-13', new Set(['2027-05-13']))).toEqual(['You read'])
  })
})

/** 🎨 The quilt's 'Cover colours' look (T-0264). */
describe('the cover colours look', () => {
  const red = '#c03030'
  const blue = '#3050c0'
  const green = '#30a050'

  it('gives a day the felt colour of the book with the most pages read that day', () => {
    const books = [
      book({ id: 'a', color: red, pages: 300, readingLog: { '2027-03-01': 30 / 300, '2027-03-02': 10 / 300 } }),
      book({ id: 'b', color: blue, pages: 100, readingLog: { '2027-03-01': 20 / 100, '2027-03-02': 50 / 100 } }),
    ]
    const c = coverColours(books, 2027)
    expect(c.get('2027-03-01')).toBe(feltOf(red))
    expect(c.get('2027-03-02')).toBe(feltOf(blue))
    // softened towards the fabric, not the bare cover colour
    expect(feltOf(red)).not.toBe(red)
    expect(feltOf(red)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('gives a sleep read or an audiobook its own cover colour', () => {
    const books = [
      book({ id: 's', color: green, pages: 120, sleepRead: true, readingLog: { '2027-04-01': 0.25 } }),
      book({ id: 'l', color: blue, minutes: 600, formats: ['audiobook'], readingLog: { '2027-04-02': 0.1 } }),
    ]
    const c = coverColours(books, 2027)
    expect(c.get('2027-04-01')).toBe(feltOf(green))
    expect(c.get('2027-04-02')).toBe(feltOf(blue))
  })

  it('leaves a day without a book (a podcast or kept day) to the how-much colour, and a day without reading plain', () => {
    const books = [book({ id: 'a', color: red, pages: 100, readingLog: { '2027-05-01': 0.5 } })]
    const kept = new Set(['2027-05-02'])
    const q = quiltOf(books, 2027, kept)
    const c = coverColours(books, 2027)
    expect(c.has('2027-05-02')).toBe(false)
    expect(c.has('2027-05-03')).toBe(false)
    const { levels, covers } = quiltPaths(q, 10, 1, c)
    // 1 May in its cover colour, 2 May still in the palest 'how much' felt, the rest plain fabric
    expect(covers).toEqual([[feltOf(red), 'M0 40h9v9h-9Z']])
    expect(levels[1]).toBe('M10 40h9v9h-9Z')
    expect(levels[0].match(/M/g)).toHaveLength(363)
  })

  it('lets a finish-only day take the finished book colour, and keeps its star', () => {
    const books = [book({ id: 'a', color: red, pages: 100, finished: ['2027-06-10'] })]
    const q = quiltOf(books, 2027)
    const { covers, stars } = quiltPaths(q, 10, 1, coverColours(books, 2027))
    expect(covers.map(([f]) => f)).toEqual([feltOf(red)])
    expect(stars.match(/M/g)).toHaveLength(1)
  })

  it('remembers the chosen look on this device, how much by default', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(readQuiltLook(storage)).toBe('amount')
    writeQuiltLook('covers', storage)
    expect(store.get(QUILT_LOOK_KEY)).toBe('covers')
    expect(readQuiltLook(storage)).toBe('covers')
    expect(readQuiltLook(undefined)).toBe('amount')
  })
})
