import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { allSeries, seriesNext } from './seriesPage'
import {
  comingSoon,
  isHanging,
  monthsBefore,
  releaseNotes,
  seriesMembers,
  seriesSummary,
  shortDay,
  soonLabel,
  typedDayPatches,
  typedNextOut,
} from './seriesShelf'

/** The knitted Series page (T-0242). */

const TODAY = '2026-12-19'
let n = 0
const book = (title: string, extra: Partial<Book> = {}) =>
  ({ id: `b${n++}`, title, authors: ['Ann'], color: '#333', status: 'want', addedAt: 1, pileFrom: '2026-12-01', ...extra }) as Book
const read = (day: string) => ({ status: 'read' as const, finished: [day] })
const NONE = new Set<string>()

const hangs = (books: Book[], today = TODAY) => {
  const row = allSeries(books)[0]
  return isHanging(row, seriesNext(row, new Set(books.map((b) => b.id))), NONE, today)
}

describe('left hanging (6 calendar months)', () => {
  const series = (lastDay: string, next: Partial<Book> = {}) => [
    book('Moon 1', { series: 'Moon', seriesIndex: 1, ...read(lastDay) }),
    book('Moon 2', { series: 'Moon', seriesIndex: 2, ...next }),
  ]

  it('counts six calendar months back from today', () => {
    expect(monthsBefore('2026-12-19', 6)).toBe('2026-06-19')
    expect(monthsBefore('2026-08-31', 6)).toBe('2026-02-28')
    expect(monthsBefore('2026-03-15', 6)).toBe('2025-09-15')
  })

  it('hangs on 19 Jun 2026 and earlier, not on 20 Jun', () => {
    expect(hangs(series('2026-06-19'))).toBe(true)
    expect(hangs(series('2026-03-01'))).toBe(true)
    expect(hangs(series('2026-06-20'))).toBe(false)
  })

  it('counts any activity in the series: a start or a reading-log day', () => {
    expect(hangs([...series('2026-01-01'), book('Moon 3', { series: 'Moon', seriesIndex: 3, started: ['2026-08-01'] })])).toBe(false)
    expect(hangs([...series('2026-01-01'), book('Moon 4', { series: 'Moon', seriesIndex: 4, readingLog: { '2026-07-10': 0.1 } })])).toBe(false)
  })

  it('never while a book of it is reading or paused, or when the next book is not out', () => {
    expect(hangs(series('2026-01-01', { status: 'reading' }))).toBe(false)
    expect(hangs(series('2026-01-01', { status: 'paused' }))).toBe(false)
    expect(hangs(series('2026-01-01', { releaseDate: '2027-02-01' }))).toBe(false)
  })

  it('never with nothing read, or all of it read, or the next number not on her shelf', () => {
    expect(hangs([book('Sun 1', { series: 'Sun', seriesIndex: 1 }), book('Sun 2', { series: 'Sun', seriesIndex: 2 })])).toBe(false)
    expect(hangs([book('Sun 1', { series: 'Sun', seriesIndex: 1, ...read('2025-01-01') }), book('Sun 2', { series: 'Sun', seriesIndex: 2, ...read('2025-02-01') })])).toBe(false)
    expect(hangs([book('Sun 1', { series: 'Sun', seriesIndex: 1, ...read('2025-01-01') }), book('Sun 3', { series: 'Sun', seriesIndex: 3 })])).toBe(false)
  })

  it('never a sleep series', () => {
    const books = series('2026-01-01')
    const row = allSeries(books)[0]
    expect(isHanging(row, seriesNext(row, new Set()), new Set([row.key]), TODAY)).toBe(false)
  })

  it('sums up done, in progress, left hanging and not started', () => {
    const books = [
      ...series('2026-01-01'),
      book('Fox 1', { series: 'Fox', seriesIndex: 1, ...read('2026-12-01') }),
      book('Fox 2', { series: 'Fox', seriesIndex: 2 }),
      book('Owl 1', { series: 'Owl', seriesIndex: 1, ...read('2026-12-01') }),
      book('Owl 2', { series: 'Owl', seriesIndex: 2, ...read('2026-12-02') }),
      book('Elk 1', { series: 'Elk', seriesIndex: 1 }),
      book('Elk 2', { series: 'Elk', seriesIndex: 2 }),
      book('Yak 1', { series: 'Yak', seriesIndex: 1, status: 'reading' }),
      book('Yak 2', { series: 'Yak', seriesIndex: 2 }),
    ]
    const rows = allSeries(books)
    const ids = new Set(books.map((b) => b.id))
    const hanging = new Set(rows.filter((r) => isHanging(r, seriesNext(r, ids), NONE, TODAY)).map((r) => r.key))
    expect(seriesSummary(rows, hanging)).toEqual({ done: 1, inProgress: 2, hanging: 1, notStarted: 1 })
  })
})

describe('the release day she types for a series', () => {
  const shelf = () => [
    book('Star 1', { series: 'Star', seriesIndex: 1, ...read('2026-11-01') }),
    book('Star 2', { series: 'Star', seriesIndex: 2 }),
  ]

  it('is saved, cleaned, on the series’ highest-numbered book, and one day per series', () => {
    const books = shelf()
    books[0].seriesNextOut = '2026-01-01'
    const row = allSeries(books)[0]
    expect(typedDayPatches(row, '2027-01-14T00:00')).toEqual([
      [books[0].id, { seriesNextOut: undefined }],
      [books[1].id, { seriesNextOut: '2027-01-14' }],
    ])
    // removing clears it
    books[1].seriesNextOut = '2027-01-14'
    expect(typedDayPatches(allSeries(books)[0], null)).toEqual([
      [books[0].id, { seriesNextOut: undefined }],
      [books[1].id, { seriesNextOut: undefined }],
    ])
  })

  it('shows under Coming out soon as "your date", and in the series', () => {
    const books = shelf()
    books[1].seriesNextOut = '2027-01-14'
    const rows = allSeries(books)
    expect(typedNextOut(rows[0], [], TODAY)?.day).toBe('2027-01-14')
    const soon = comingSoon(rows, books, [], TODAY)
    expect(soon).toEqual([{ kind: 'typed', day: '2027-01-14', precision: 'day', series: 'Star', key: rows[0].key }])
    expect(soonLabel(soon[0])).toBe('Thu 14 Jan 2027')
    expect(shortDay('2027-01-12')).toBe('Tue 12 Jan 2027')
  })

  it('ignores a day not a day, and one more than 7 days past', () => {
    const books = shelf()
    books[1].seriesNextOut = 'soon'
    expect(typedNextOut(allSeries(books)[0], [], TODAY)).toBeUndefined()
    books[1].seriesNextOut = '2026-12-12'
    expect(typedNextOut(allSeries(books)[0], [], TODAY)?.day).toBe('2026-12-12')
    books[1].seriesNextOut = '2026-12-11'
    expect(typedNextOut(allSeries(books)[0], [], TODAY)).toBeUndefined()
  })

  it('gives way to a real release day of a higher book on her shelf or wishlist', () => {
    const books = shelf()
    books[1].seriesNextOut = '2027-01-14'
    const wish = book('Star 3', { series: 'Star', seriesIndex: 3, wish: true, releaseDate: '2027-02-02' })
    const rows = allSeries(books)
    const members = seriesMembers(books, [wish])
    expect(typedNextOut(rows[0], members.get(rows[0].key), TODAY)).toBeUndefined()
    // the real day shows instead
    expect(comingSoon(rows, books, [wish], TODAY).map((x) => [x.kind, x.day])).toEqual([['book', '2027-02-02']])
    // a higher book with no day of its own leaves her date standing
    const noDay = { ...wish, releaseDate: undefined }
    expect(typedNextOut(rows[0], seriesMembers(books, [noDay]).get(rows[0].key), TODAY)?.day).toBe('2027-01-14')
  })
})

describe('Coming out soon', () => {
  it('lists series books not out yet by day, a month or a year when only that is known', () => {
    const books = [
      book('Leaf 1', { series: 'Leaf', seriesIndex: 1, ...read('2026-01-01') }),
      book('Leaf 2', { series: 'Leaf', seriesIndex: 2, published: '2027-03' }),
      book('Leaf 3', { series: 'Leaf', seriesIndex: 3, releaseDate: '2027-01-05' }),
      book('Leaf 4', { series: 'Leaf', seriesIndex: 4, year: 2028 }),
      book('Alone', { releaseDate: '2027-01-02' }),
    ]
    const soon = comingSoon(allSeries(books), books, [], TODAY)
    expect(soon.map(soonLabel)).toEqual(['Tue 5 Jan 2027', 'March 2027', '2028'])
  })
})

describe('the release-day note', () => {
  const books = (releaseDate: string) => [
    book('Rain 1', { series: 'Rain', seriesIndex: 1, ...read('2026-10-01') }),
    book('Rain 2', { series: 'Rain', seriesIndex: 2, releaseDate }),
  ]
  const note = (b: Book[], wishes: Book[] = []) => releaseNotes(allSeries(b), b, wishes, TODAY)

  it('shows on the day and the 6 days after, then is gone', () => {
    expect(note(books('2026-12-19')).map((x) => x.day)).toEqual(['2026-12-19'])
    expect(note(books('2026-12-13')).map((x) => x.day)).toEqual(['2026-12-13'])
    expect(note(books('2026-12-12'))).toEqual([])
    expect(note(books('2026-12-20'))).toEqual([])
  })

  it('only for a series she has read a book of, and never a book she has read', () => {
    const b = books('2026-12-18')
    b[0].status = 'want'
    b[0].finished = undefined
    expect(note(b)).toEqual([])
    const done = books('2026-12-18')
    Object.assign(done[1], read('2026-12-18'))
    expect(note(done)).toEqual([])
  })

  it('counts a wishlist book and her typed day, newest first, at most 3', () => {
    const b = books('2026-12-14')
    const wish = book('Rain 3', { series: 'Rain', seriesIndex: 3, wish: true, releaseDate: '2026-12-19' })
    expect(note(b, [wish]).map((x) => (x.kind === 'book' ? x.book.title : x.series))).toEqual(['Rain 3', 'Rain 2'])
    const typed = [
      book('Hail 1', { series: 'Hail', seriesIndex: 1, ...read('2026-10-01') }),
      book('Hail 2', { series: 'Hail', seriesIndex: 2, seriesNextOut: '2026-12-17' }),
    ]
    expect(note(typed)).toEqual([{ kind: 'typed', day: '2026-12-17', series: 'Hail' }])
    const many = [...b, ...typed, book('Rain 4', { series: 'Rain', seriesIndex: 4, releaseDate: '2026-12-15' })]
    expect(note(many, [wish]).length).toBe(3)
  })
})
