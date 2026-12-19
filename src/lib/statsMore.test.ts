import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { allTimeRecords, bookDays, bookLengths, booksUpTo, median, pace, seriesRecords, yearNewRecords } from './statsMore'
import { rhythm } from './rhythm'
import { yearStory } from './yearStory'

/**
 * The new Stats numbers (T-0241): book lengths, pace, the weekday line with its count, the
 * all-time records with the day they were set and her series, and the year story's New records.
 * Each from sample shelves, the empty shelf and a one-book shelf included.
 */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'read', addedAt: 1, readCount: 1, ...extra })

describe('book lengths', () => {
  it('has nothing to show on an empty shelf', () => {
    const l = bookLengths([], 2026)
    expect(l).toMatchObject({ short: 0, medium: 0, long: 0, counted: 0, unknown: 0, average: 0 })
    expect(l.thickest).toBeUndefined()
  })

  it('works with one book: one bar of 1, the average its pages', () => {
    const l = bookLengths([book('one', { pages: 300, finished: ['2026-04-01'] })], 2026)
    expect(l).toMatchObject({ short: 0, medium: 1, long: 0, counted: 1, average: 300 })
    expect(l.thickest).toMatchObject({ pages: 300 })
  })

  it('sorts short (under 250), medium (250-449) and long (450+), leaves out books with no length', () => {
    const books = [
      book('s', { pages: 249, finished: ['2026-01-01'] }),
      book('m1', { pages: 250, finished: ['2026-01-02'] }),
      book('m2', { pages: 449, finished: ['2026-01-03'] }),
      book('l', { pages: 812, finished: ['2026-01-04'] }),
      book('none', { finished: ['2026-01-05'] }),
      // a listen counts by the estimate: 350 minutes is 200 pages
      book('ear', { formats: ['audiobook'], minutes: 350, finished: ['2026-01-06'] }),
      // another year: not in 2026, but in All years
      book('old', { pages: 500, finished: ['2025-06-01'] }),
    ]
    const l = bookLengths(books, 2026)
    expect(l).toMatchObject({ short: 2, medium: 2, long: 1, counted: 5, unknown: 1 })
    expect(l.average).toBe(Math.round((249 + 250 + 449 + 812 + 200) / 5))
    expect(l.thickest?.book.id).toBe('l')
    expect(bookLengths(books, 'all')).toMatchObject({ long: 2, counted: 6 })
  })
})

describe('pace', () => {
  it('shows nothing without reading days', () => {
    const p = pace([], 2026, '2026-12-10')
    expect(p.readingDays).toBe(0)
    expect(p.perReadingDay).toBe(0)
    expect(p.bookDays).toBeUndefined()
  })

  it('gives pages on a reading day and pages a calendar day', () => {
    const books = [book('a', { pages: 100, readingLog: { '2026-01-01': 0.5, '2026-01-02': 0.3 }, status: 'reading', readCount: 0 })]
    const p = pace(books, 2026, '2026-01-10')
    expect(p.readingDays).toBe(2)
    expect(p.pages).toBe(80)
    expect(p.perReadingDay).toBe(40)
    // ten calendar days so far this year
    expect(p.perDay).toBe(8)
  })

  it('takes the median days a book takes, from its start (or first logged day) to its finish', () => {
    const books = [
      book('one-day', { started: ['2026-03-01'], finished: ['2026-03-01'] }),
      book('five', { started: ['2026-03-01'], finished: ['2026-03-05'] }),
      // no start: the first reading-log day counts
      book('nine', { readingLog: { '2026-04-01': 0.5, '2026-04-09': 0.5 }, finished: ['2026-04-09'] }),
      // no known start at all: left out
      book('unknown', { finished: ['2026-05-01'] }),
    ]
    expect(bookDays(books, 2026).sort((a, b) => a - b)).toEqual([1, 5, 9])
    expect(pace(books, 2026, '2026-12-31').bookDays).toBe(5)
    expect(median([2, 4])).toBe(3)
    expect(median([])).toBeUndefined()
  })

  it('needs two timed books for "a book takes you" (one book: none)', () => {
    const p = pace([book('solo', { pages: 100, started: ['2026-03-01'], finished: ['2026-03-04'], readingLog: { '2026-03-04': 1 } })], 2026, '2026-12-31')
    expect(p.timedBooks).toBe(1)
    expect(p.bookDays).toBeUndefined()
    expect(p.perReadingDay).toBe(100)
  })

  it('compares this month so far with all of last month, in the current year only', () => {
    const books = [
      book('dec', { pages: 100, readingLog: { '2026-12-01': 0.5, '2026-12-10': 0.5 } }),
      book('nov', { pages: 100, readingLog: { '2026-11-05': 0.3 } }),
    ]
    const p = pace(books, 2026, '2026-12-10')
    expect(p.month).toEqual({ now: 10, last: 1, lastName: 'November' })
    expect(pace(books, 2025, '2026-12-10').month).toBeUndefined()
    // January: last month is last year's December
    expect(pace(books, 2027, '2027-01-05').month).toMatchObject({ lastName: 'December', last: 3 })
  })

  it('All years: pages on a reading day per year, newest first', () => {
    const books = [book('a', { pages: 100, readingLog: { '2025-05-01': 0.2, '2026-05-01': 0.5, '2026-05-02': 0.3 } })]
    const p = pace(books, 'all', '2026-12-10')
    expect(p.years).toEqual([
      { year: 2026, perReadingDay: 40 },
      { year: 2025, perReadingDay: 20 },
    ])
    expect(p.month).toBeUndefined()
  })
})

describe('when I read most, with the count', () => {
  it('says the top weekday with its number of days, and ties with "each"', () => {
    // 2026-11-01 is a Sunday, 2026-11-02 a Monday
    expect(rhythm([book('x', { readingLog: { '2026-11-01': 0.1, '2026-11-08': 0.1 } })], 2026, '2026-11-20', 'period').line).toBe('You read most on Sundays (2 days).')
    expect(rhythm([book('x', { readingLog: { '2026-11-01': 0.1, '2026-11-02': 0.1 } })], 2026, '2026-11-20', 'period').line).toBe('You read most on Mondays and Sundays (1 day each).')
    expect(rhythm([], 'all', '2026-11-20', 'period').line).toBeUndefined()
  })
})

describe('all-time records', () => {
  const now = new Date(2026, 11, 20, 12)

  it('has none on an empty shelf', () => {
    const r = allTimeRecords([], now)
    expect(r.personal).toEqual({})
    expect(r.series).toEqual({ finished: 0 })
    expect(r.newThisYear.size).toBe(0)
  })

  it('gives the day each was set; in her first records year none is "New this year"', () => {
    const books = [
      book('long', { pages: 812, started: ['2026-12-02'], readingLog: { '2026-12-02': 0.5, '2026-12-03': 0.5 }, finished: ['2026-12-03'] }),
      book('quick', { pages: 100, started: ['2026-12-05'], readingLog: { '2026-12-05': 1 }, finished: ['2026-12-05'] }),
    ]
    const r = allTimeRecords(books, now)
    expect(r.personal.longest).toMatchObject({ pages: 812, day: '2026-12-03' })
    expect(r.personal.fastest).toMatchObject({ days: 1, day: '2026-12-05' })
    expect(r.personal.streak).toBe(2)
    expect(r.personal.streakEnd).toBe('2026-12-03')
    expect(r.personal.pagesDay).toEqual({ day: '2026-12-02', pages: 406 })
    // all set in 2026, with nothing from an earlier year to beat (UX review: no tag in 2026)
    expect(r.newThisYear.size).toBe(0)
    expect(allTimeRecords(books, new Date(2027, 0, 5, 12)).newThisYear.size).toBe(0)
  })

  it('marks exactly the record a new year beat, as the ▶ Play story does', () => {
    const books = [
      book('long', { pages: 812, started: ['2026-12-02'], readingLog: { '2026-12-02': 0.5, '2026-12-03': 0.5 }, finished: ['2026-12-03'] }),
      book('quick', { pages: 100, started: ['2026-12-05'], readingLog: { '2026-12-05': 1 }, finished: ['2026-12-05'] }),
      // 2027: a longer book, read slowly on days apart: only Longest book is beaten
      book('longer', { pages: 900, started: ['2027-01-10'], readingLog: { '2027-01-10': 0.25, '2027-01-15': 0.25, '2027-01-20': 0.25, '2027-01-25': 0.25 }, finished: ['2027-01-25'] }),
    ]
    const later = new Date(2027, 1, 1, 12)
    expect([...allTimeRecords(books, later).newThisYear]).toEqual(['longest'])
    expect(yearNewRecords(books, 2027).map(([label]) => label)).toEqual(['Longest book'])
  })

  it('works with one book', () => {
    const r = allTimeRecords([book('one', { pages: 200, started: ['2026-12-04'], finished: ['2026-12-06'] })], now)
    expect(r.personal.longest?.book.id).toBe('one')
    expect(r.personal.fastest?.days).toBe(3)
    expect(r.series.finished).toBe(0)
    expect(r.series.longest).toBeUndefined()
  })

  it('counts finished series and the longest series read', () => {
    const books = [
      book('A1', { series: 'Alpha', seriesIndex: 1, finished: ['2025-05-01'] }),
      book('A2', { series: 'Alpha', seriesIndex: 2, finished: ['2026-05-03'] }),
      book('B1', { series: 'Beta', seriesIndex: 1, finished: ['2024-01-01'] }),
      book('B2', { series: 'Beta', seriesIndex: 2, finished: ['2024-02-01'] }),
      book('B3', { series: 'Beta', seriesIndex: 3, finished: ['2024-03-01'] }),
      book('C1', { series: 'Gamma', seriesIndex: 1, finished: ['2026-01-01'] }),
      book('C2', { series: 'Gamma', seriesIndex: 2, status: 'want', readCount: 0 }),
    ]
    const s = seriesRecords(books)
    expect(s.finished).toBe(2)
    expect(s.longest).toMatchObject({ name: 'Beta', books: 3, completed: true })
    // series completed before 2 December 2026 (RECORDS_FROM) are nothing to beat: no tag in 2026
    expect(allTimeRecords(books, now).newThisYear.size).toBe(0)
  })

  // tester send-back: a series finished before RECORDS_FROM made 2026's series records "new"
  const preStart = [
    book('P1', { series: 'Prior', seriesIndex: 1, finished: ['2025-03-01'] }),
    book('P2', { series: 'Prior', seriesIndex: 2, finished: ['2025-04-01'] }),
  ]
  const in2026 = [
    book('E1', { series: 'Eta', seriesIndex: 1, finished: ['2026-12-03'] }),
    book('E2', { series: 'Eta', seriesIndex: 2, finished: ['2026-12-05'] }),
    book('E3', { series: 'Eta', seriesIndex: 3, finished: ['2026-12-07'] }),
    book('T1', { series: 'Theta', seriesIndex: 1, finished: ['2026-12-10'] }),
    book('T2', { series: 'Theta', seriesIndex: 2, finished: ['2026-12-12'] }),
  ]

  it('a series finished in 2025 and two in 2026: no "New this year" and no records slide in 2026', () => {
    const books = [...preStart, ...in2026]
    expect(seriesRecords(books).finished).toBe(3)
    expect(allTimeRecords(books, now).newThisYear.size).toBe(0)
    expect(yearNewRecords(books, 2026)).toEqual([])
    expect(yearStory(books, 2026, '2026-12-31').slides.some((s) => s.kind === 'records')).toBe(false)
  })

  it('a 2027 that finished more and a longer series than 2026 is tagged', () => {
    const books = [
      ...preStart,
      ...in2026,
      book('D1', { series: 'Delta', seriesIndex: 1, finished: ['2027-02-01'] }),
      book('D2', { series: 'Delta', seriesIndex: 2, finished: ['2027-02-02'] }),
      book('D3', { series: 'Delta', seriesIndex: 3, finished: ['2027-02-03'] }),
      book('D4', { series: 'Delta', seriesIndex: 4, finished: ['2027-02-04'] }),
      book('K1', { series: 'Kappa', seriesIndex: 1, finished: ['2027-03-01'] }),
      book('K2', { series: 'Kappa', seriesIndex: 2, finished: ['2027-03-02'] }),
      book('L1', { series: 'Lambda', seriesIndex: 1, finished: ['2027-04-01'] }),
      book('L2', { series: 'Lambda', seriesIndex: 2, finished: ['2027-04-02'] }),
    ]
    expect([...allTimeRecords(books, new Date(2027, 5, 1, 12)).newThisYear].sort()).toEqual(['longestSeries', 'seriesFinished'])
    expect(yearNewRecords(books, 2027)).toContainEqual(['Series finished', '3 (new best)'])
    expect(allTimeRecords(books, now).newThisYear.size).toBe(0)
  })

  it('with no series completed: the series with the most books read so far', () => {
    const books = [
      book('G1', { series: 'Gamma', seriesIndex: 1, finished: ['2026-01-01'] }),
      book('G2', { series: 'Gamma', seriesIndex: 2, finished: ['2026-02-01'] }),
      book('G3', { series: 'Gamma', seriesIndex: 3, status: 'want', readCount: 0 }),
    ]
    expect(seriesRecords(books)).toMatchObject({ finished: 0, longest: { name: 'Gamma', books: 2, completed: false } })
  })
})

describe('new records in the ▶ Play year story', () => {
  // records count from 2 December 2026 (RECORDS_FROM): 2026 is her first year of records
  const books = [
    book('first', { pages: 300, started: ['2026-12-02'], readingLog: { '2026-12-02': 0.5, '2026-12-04': 0.5 }, finished: ['2026-12-04'] }),
    book('big', { pages: 812, started: ['2027-03-01'], readingLog: { '2027-03-01': 0.2, '2027-03-02': 0.2, '2027-03-03': 0.6 }, finished: ['2027-03-03'] }),
  ]

  it('cuts her shelf at the end of a day', () => {
    const cut = booksUpTo(books, '2026-12-31')
    expect(cut[1].finished).toEqual([])
    expect(cut[1].readingLog).toEqual({})
    expect(cut[0].finished).toEqual(['2026-12-04'])
  })

  it('shows none in her first year', () => {
    expect(yearNewRecords(books, 2026)).toEqual([])
    expect(yearStory(books, 2026, '2026-12-31').slides.some((s) => s.kind === 'records')).toBe(false)
  })

  it('lists the records a later year beat, up to four, on a slide before the summary', () => {
    const rows = yearNewRecords(books, 2027)
    expect(rows).toContainEqual(['Longest book', 'big, 812 pages'])
    expect(rows).toContainEqual(['Longest streak', '3 days'])
    expect(rows).toContainEqual(['Most pages in a day', '487'])
    expect(rows.length).toBeLessThanOrEqual(4)
    const story = yearStory(books, 2027, '2027-12-31')
    const at = story.slides.findIndex((s) => s.kind === 'records')
    expect(at).toBeGreaterThan(0)
    expect(story.slides[at]).toMatchObject({ title: 'New records', rows })
    expect(story.slides.at(-1)!.kind).toBe('summary')
    expect(story.facts).toContainEqual(['New records', String(rows.length)])
  })

  it('a year that beat nothing has no records slide; nor has a one-book shelf or an empty one', () => {
    const quiet = [...books, book('small', { pages: 100, started: ['2028-01-01'], readingLog: { '2028-01-01': 1 }, finished: ['2028-01-01'] })]
    // 2028: one day, a short book, but the fastest read yet (1 day against 3)
    expect(yearNewRecords(quiet, 2028)).toEqual([['Fastest read', 'small, one day']])
    expect(yearNewRecords([books[0]], 2026)).toEqual([])
    expect(yearNewRecords([], 2027)).toEqual([])
  })

  it('a year that finished more series than any year before says "new best"', () => {
    const s = [
      book('A1', { series: 'Alpha', seriesIndex: 1, finished: ['2026-12-03'] }),
      book('A2', { series: 'Alpha', seriesIndex: 2, finished: ['2026-12-04'] }),
      book('B1', { series: 'Beta', seriesIndex: 1, finished: ['2027-01-01'] }),
      book('B2', { series: 'Beta', seriesIndex: 2, finished: ['2027-02-01'] }),
      book('C1', { series: 'Gamma', seriesIndex: 1, finished: ['2027-03-01'] }),
      book('C2', { series: 'Gamma', seriesIndex: 2, finished: ['2027-04-01'] }),
    ]
    expect(yearNewRecords(s, 2027)).toContainEqual(['Series finished', '2 (new best)'])
    expect(yearNewRecords(s, 2026)).toEqual([])
  })
})
