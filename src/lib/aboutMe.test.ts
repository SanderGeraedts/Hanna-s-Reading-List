import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { halfStars, kindsOf, measuredBooks, readerLine, readerOf, addStart, dropStart, slowHint, slowStarsLine, suggestedStart, timeText, timedFinishes, usableBooks, usableLine, yearsSide } from './aboutMe'
import { sleepReadIds } from './sleepSeries'

/** 🪞 About me (T-0294): every claim on small, normal and lopsided shelves. */

const NO = new Set<string>()
const TODAY = '2026-12-31'
const DAY = 86_400_000
const add = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

let n = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `b${n++}`, title: `Book ${n}`, authors: [`Author ${n}`], color: '#123456', status: 'want', addedAt: 1, ...over })
/** A finished book of `pages` read at `pace` pages a day. */
const read = (pages: number, pace: number, over: Partial<Book> = {}, end = '2026-06-30'): Book =>
  book({ status: 'read', readCount: 1, pages, started: [add(end, 1 - Math.round(pages / pace))], finished: [end], ...over })
const many = (k: number, make: (i: number) => Book) => Array.from({ length: k }, (_, i) => make(i))

/** 8 slow long books, 7 quick mysteries, 8 others at the usual pace. */
const normal = () => [
  ...many(8, () => read(600, 20, { genres: ['Fantasy'], rating: 4.5 })),
  ...many(7, () => read(300, 60, { genres: ['Mystery'], rating: 4 })),
  ...many(8, (i) => read(300, 30, { genres: [i % 2 ? 'Romance' : 'Horror'], rating: 4 })),
]

describe('how long a book took', () => {
  it('from its start to its finish, both included', () => {
    expect(timedFinishes(book({ started: ['2026-01-01'], finished: ['2026-01-10'] }), TODAY)).toEqual([{ day: '2026-01-10', days: 10 }])
    expect(timedFinishes(book({ started: ['2026-01-01'], finished: ['2026-01-01'] }), TODAY)).toEqual([{ day: '2026-01-01', days: 1 }])
  })
  it('a read again without a start day of its own is not counted from the first start', () => {
    expect(timedFinishes(book({ started: ['2025-01-01'], finished: ['2025-01-10', '2026-01-10'] }), TODAY)).toEqual([{ day: '2025-01-10', days: 10 }])
  })
  it('without a start day: the first logged day, only when the log covers the book', () => {
    expect(timedFinishes(book({ finished: ['2026-01-04'], readingLog: { '2026-01-03': 0.5, '2026-01-04': 0.5 } }), TODAY)).toEqual([{ day: '2026-01-04', days: 2 }])
    expect(timedFinishes(book({ finished: ['2026-01-04'], readingLog: { '2026-01-04': 0.1 } }), TODAY)).toEqual([])
    expect(timedFinishes(book({ finished: ['2026-01-04'] }), TODAY)).toEqual([])
  })
  it('a start after the finish, a day in the future and nonsense are left out', () => {
    expect(timedFinishes(book({ started: ['2026-02-01'], finished: ['2026-01-04'] }), TODAY)).toEqual([])
    expect(timedFinishes(book({ started: ['2027-01-01'], finished: ['2027-01-04'] }), TODAY)).toEqual([])
    expect(timedFinishes(book({ started: ['soon'], finished: ['yesterday'] }), TODAY)).toEqual([])
  })
})

describe('the books that count', () => {
  it('leaves out sleep reads (whole series too), wishes, books without a length or a start', () => {
    const shelf = [
      read(300, 30),
      read(300, 30, { sleepRead: true }),
      read(300, 30, { series: 'Night', seriesIndex: 1, sleepSeries: 'night' }),
      read(300, 30, { series: 'Night', seriesIndex: 2, sleepSeries: 'night' }),
      read(300, 30, { wish: true }),
      read(300, 30, { pages: undefined }),
      read(300, 30, { started: undefined }),
      book({ status: 'reading', pages: 300, started: ['2026-01-01'] }),
    ]
    expect(measuredBooks(shelf, sleepReadIds(shelf), TODAY).map((m) => m.book.id)).toEqual([shelf[0].id])
  })
  it('a book read more often counts once', () => {
    const b = book({ status: 'read', pages: 100, started: ['2026-01-01', '2026-03-01', '2026-05-01'], finished: ['2026-01-10', '2026-03-05', '2026-05-20'] })
    expect(measuredBooks([b], NO, TODAY)).toMatchObject([{ pace: 10, last: '2026-05-20' }])
  })
  it('an audiobook goes by the pages estimated from its minutes', () => {
    expect(measuredBooks([book({ formats: ['audiobook'], minutes: 350, pages: 350, started: ['2026-01-01'], finished: ['2026-01-02'] })], NO, TODAY)[0].pages).toBe(200)
  })
})

describe('kinds of books', () => {
  it('names the slow and the fast kind on a normal shelf', () => {
    const r = readerOf(normal(), NO, TODAY)
    expect(r.slow.map((k) => [k.label, k.books.length, k.pace])).toEqual([['Long books', 8, 20]])
    expect(r.fast.map((k) => [k.label, k.books.length, k.pace])).toEqual([['Mystery', 7, 60]])
    expect(r.usual).toBe(30)
    expect(readerLine(r)).toBe('You take your time with long books, and mysteries fly by.')
    expect(slowStarsLine(r)).toBe('Slow doesn’t mean less fun: you gave these 4½ stars on average.')
  })
  it('long books that are all fantasy are one finding, not two', () => {
    expect(readerOf(normal(), NO, TODAY).slow).toHaveLength(1)
  })
  it('says nothing with 11 books, and something with 12', () => {
    const shelf = [...many(6, () => read(600, 10)), ...many(6, () => read(300, 30))]
    expect(readerOf(shelf.slice(1), NO, TODAY)).toMatchObject({ slow: [], fast: [], even: false })
    expect(readerOf(shelf, NO, TODAY).slow[0].label).toBe('Long books')
  })
  it('never names a kind of 4 books, or with 4 books outside it', () => {
    const rest = () => many(12, () => read(300, 30))
    expect(readerOf([...many(4, () => read(600, 10)), ...rest()], NO, TODAY).slow).toEqual([])
    expect(readerOf([...many(5, () => read(600, 10)), ...rest()], NO, TODAY).slow).toHaveLength(1)
    expect(readerOf([...many(12, () => read(600, 10)), ...many(4, () => read(300, 30))], NO, TODAY).slow).toEqual([])
  })
  it('never names a kind under 25% apart', () => {
    const shelf = [...many(8, () => read(600, 25)), ...many(8, () => read(300, 30))]
    const r = readerOf(shelf, NO, TODAY)
    expect([r.slow, r.fast]).toEqual([[], []])
    expect(r.even).toBe(true)
    expect(readerLine(r)).toBe('You read all kinds of books at about the same pace.')
  })
  it('a fast kind never takes more days than the others, nor a slow kind fewer', () => {
    // long books: 13 days at 46 pages a day, the others 10 days at 30
    const longer = [...many(8, () => read(600, 46)), ...many(9, () => read(300, 30))]
    expect(readerOf(longer, NO, TODAY).fast).toEqual([])
    expect(readerLine(readerOf(longer, NO, TODAY))).toBe('No kind of book stands out yet. Every book you finish tells a little more.')
    // short books: 9 days at 20 pages a day, the others 12 days at 30
    const sooner = [...many(8, () => read(180, 20)), ...many(9, () => read(360, 30))]
    expect(readerOf(sooner, NO, TODAY).slow).toEqual([])
    expect(slowHint(book({ pages: 150 }), sooner, NO, TODAY)).toBeNull()
    // just as many days is fine for both
    expect(readerOf([...many(8, () => read(600, 60)), ...many(9, () => read(300, 30))], NO, TODAY).fast).toHaveLength(1)
    expect(readerOf([...many(8, () => read(150, 15)), ...many(9, () => read(300, 30))], NO, TODAY).slow).toHaveLength(1)
  })
  it('a kind within 15% of "Your usual" as shown is not named', () => {
    // English books far from the rest, but they are most of the shelf, so close to her usual
    const shelf = (en: number, usual: number, other: number) => [
      ...many(12, (i) => read(300, i < 6 ? usual : en, { language: 'en' })),
      ...many(6, () => read(300, other, { language: 'de' })),
    ]
    const near = readerOf(shelf(30, 30, 15), NO, TODAY)
    expect(near.usual).toBe(30)
    expect(near.fast).toEqual([])
    expect(near.slow.map((k) => k.label)).toEqual(['German books'])
    for (const [pace, named] of [[17, 1], [18, 0]] as const) {
      // 17 is 15% under 20, 18 is not; the rest reads at 30 pages a day
      const r = readerOf([...many(9, () => read(pace * 20, pace, { language: 'en' })), ...many(1, () => read(400, 20)), ...many(9, () => read(300, 30, { language: 'de' }))], NO, TODAY)
      expect([r.usual, r.slow.filter((k) => k.id === 'language:en').length]).toEqual([20, named])
    }
    for (const [pace, named] of [[23, 1], [22, 0]] as const) {
      const r = readerOf([...many(9, () => read(pace * 15, pace, { language: 'en' })), ...many(1, () => read(200, 20)), ...many(9, () => read(300, 10, { language: 'de' }))], NO, TODAY)
      expect([r.usual, r.fast.filter((k) => k.id === 'language:en').length]).toEqual([20, named])
    }
  })
  it('needs 2 in 3 of its books on that side', () => {
    // the middle book is slow, but 4 of the 9 aren't
    const shelf = [...many(5, () => read(600, 10)), ...many(4, () => read(600, 60)), ...many(8, () => read(300, 30))]
    const r = readerOf(shelf, NO, TODAY)
    expect(r.slow).toEqual([])
    // and "all about the same" would not be true either
    expect(readerLine(r)).toBe('No kind of book stands out yet. Every book you finish tells a little more.')
  })
  it('one genre only: no genre is named, nor "all kinds of books"', () => {
    const shelf = many(20, (i) => read(300, i % 2 ? 10 : 50, { genres: ['Fantasy'], formats: ['paperback'], language: 'en' }))
    const r = readerOf(shelf, NO, TODAY)
    expect([r.slow, r.fast, r.even]).toEqual([[], [], false])
  })
  it('sleep reads change nothing', () => {
    const shelf = normal()
    const asleep = [...shelf, ...many(30, () => read(600, 600, { sleepRead: true, rating: 1 }))]
    const a = readerOf(asleep, sleepReadIds(asleep), TODAY)
    expect(readerLine(a)).toBe(readerLine(readerOf(shelf, NO, TODAY)))
    expect(a.measured).toHaveLength(shelf.length)
    expect(slowHint(book({ pages: 600 }), asleep, sleepReadIds(asleep), TODAY)).toBe(slowHint(book({ pages: 600 }), shelf, NO, TODAY))
  })
  it('a book she has on paper and to listen to has no format', () => {
    expect(kindsOf(book({ formats: ['paperback', 'storytel'] }))).toEqual([])
    expect(kindsOf(book({ formats: ['paperback', 'library'] })).map((k) => k.many)).toEqual(['paper books'])
    expect(kindsOf(book({ formats: ['storytel'], minutes: 900 })).map((k) => k.many)).toEqual(['long books', 'audiobooks'])
    expect(kindsOf(book({ language: 'de', genres: ['Fantasy', 'Romance'] })).map((k) => k.one)).toEqual(['a fantasy book', 'a German book'])
    expect(kindsOf(book({ genres: ['BookTok books'] })).map((k) => k.many)).toEqual(['BookTok books'])
  })
  it('no line about stars when they are few, low, or lower than the rest', () => {
    const rated = (slow: number | undefined, rest: number | undefined) =>
      slowStarsLine(readerOf([...many(6, () => read(600, 10, { rating: slow })), ...many(8, () => read(300, 30, { rating: rest }))], NO, TODAY))
    expect(rated(4, 4)).toBeTruthy()
    expect(rated(4, 4.5)).toBeUndefined()
    expect(rated(3, 2)).toBeUndefined()
    expect(rated(undefined, 4)).toBeUndefined()
    expect(rated(5, undefined)).toBeUndefined()
  })
  it('stars in halves', () => {
    expect([4.4, 4.2, 5, 4.75].map(halfStars)).toEqual(['4½', '4', '5', '5'])
  })
})

describe('the hint before a slow kind of book', () => {
  it('says how long this one may take, and that she loves them', () => {
    expect(slowHint(book({ pages: 700 }), normal(), NO, TODAY)).toBe('Long books take you a little longer: this one maybe 5 weeks. You often love them, with 4½ stars on average.')
  })
  it('only for a want-to-read book of a slow kind, not a wish or a sleep read', () => {
    const shelf = normal()
    expect(slowHint(book({ pages: 300, genres: ['Mystery'] }), shelf, NO, TODAY)).toBeNull()
    expect(slowHint(book({ pages: 700, status: 'reading' }), shelf, NO, TODAY)).toBeNull()
    expect(slowHint(book({ pages: 700, wish: true }), shelf, NO, TODAY)).toBeNull()
    const asleep = book({ pages: 700 })
    expect(slowHint(asleep, shelf, new Set([asleep.id]), TODAY)).toBeNull()
  })
  it('no slow kind: no hint', () => {
    expect(slowHint(book({ pages: 700 }), many(20, () => read(300, 30)), NO, TODAY)).toBeNull()
    expect(slowHint(book({ pages: 700 }), [], NO, TODAY)).toBeNull()
  })
  it('without a length it names no time; low stars are not named', () => {
    const shelf = [...many(6, () => read(300, 10, { genres: ['Horror'], rating: 3 })), ...many(8, () => read(300, 30, { genres: ['Romance'] }))]
    expect(slowHint(book({ genres: ['Horror'] }), shelf, NO, TODAY)).toBe('Horror books take you a little longer.')
  })
  it('a slow kind that takes just as many days is not said to take longer', () => {
    const shelf = [...many(6, () => read(100, 10)), ...many(8, () => read(300, 30))]
    expect(slowHint(book({ pages: 100 }), shelf, NO, TODAY)).toBe('You read short books a little more slowly: this one maybe 10 days.')
  })
  it('names no days when this one is done sooner than her other books', () => {
    // paper books: 20 days at 15 pages a day; the others take 10 days
    const shelf = [...many(6, () => read(300, 15, { formats: ['paperback'] })), ...many(8, () => read(300, 30, { formats: ['ebook'] }))]
    const hint = (pages: number) => slowHint(book({ pages, formats: ['paperback'] }), shelf, NO, TODAY)
    expect(hint(75)).toBe('Paper books take you a little longer.')
    expect(hint(135)).toBe('Paper books take you a little longer.')
    expect(hint(150)).toBe('Paper books take you a little longer: this one maybe 10 days.')
  })
  it('days under two weeks, else whole weeks', () => {
    expect([0.2, 1, 13.4, 14, 17, 35].map(timeText)).toEqual(['1 day', '1 day', '13 days', '2 weeks', '2 weeks', '5 weeks'])
  })
})

describe('this year next to last year', () => {
  /** books read before last year, so the shelf knows which authors are not new */
  const history = () => many(8, () => read(300, 30, {}, '2024-05-05'))
  const year = (k: number, end: string, pages: number, pace: number, over: Partial<Book> = {}) => many(k, () => read(pages, pace, over, end))

  it('compares both years up to the same day', () => {
    const shelf = [...history(), ...year(8, '2025-03-10', 300, 30, { genres: ['Fantasy'], formats: ['paperback'] }), ...year(10, '2026-03-10', 400, 50, { genres: ['Mystery'], formats: ['audiobook'], pages: undefined, minutes: 700 })]
    const y = yearsSide(shelf, NO, TODAY)
    expect(y).toMatchObject({ upTo: '31 December', year: 2026, now: 10, then: 8, enough: true, genres: 'Most read in 2025: Fantasy. In 2026: Mystery.' })
    expect(y.parts.map((p) => [p.title, p.then, p.now])).toEqual([
      ['Your books got longer', 300, 400],
      ['You finish them sooner', 10, 8],
      ['You listen more', 0, 100],
      ['More new authors', 8, 10],
    ])
  })
  it('leaves out what came later last year', () => {
    const shelf = [...year(8, '2025-03-10', 300, 30), ...year(9, '2025-12-30', 900, 30), ...year(8, '2026-03-10', 300, 30)]
    const y = yearsSide(shelf, NO, '2026-12-29')
    expect(y.then).toBe(8)
    expect(y.parts[0]).toMatchObject({ title: 'Book length: about the same', then: 300, now: 300 })
    expect(yearsSide(shelf, NO, TODAY).then).toBe(17)
  })
  it('from 1 January the last two whole years, until this year can stand next to last year', () => {
    const shelf = [...history(), ...year(9, '2025-11-10', 300, 30, { formats: ['paperback'] }), ...year(8, '2026-02-10', 300, 15, { formats: ['audiobook'] }), ...year(4, '2026-12-31', 300, 15, { formats: ['audiobook'] })]
    const y = yearsSide(shelf, NO, '2027-01-01')
    expect(y).toMatchObject({ whole: true, year: 2026, now: 12, then: 9, enough: true })
    expect(y.parts.map((p) => [p.title, p.then, p.now])).toEqual([
      ['Book length: about the same', 300, 300],
      ['You took more time for a book', 10, 20],
      ['You listened more', 0, 100],
      ['More new authors', 9, 12],
    ])
    // the same numbers as the day before; what she finishes in the new year changes nothing
    const eve = yearsSide(shelf, NO, '2026-12-31')
    expect(eve.whole).toBeUndefined()
    expect(y.parts.map((p) => [p.then, p.now])).toEqual(eve.parts.map((p) => [p.then, p.now]))
    const seven = [...shelf, ...year(7, '2027-02-01', 900, 30)]
    expect(yearsSide(seven, NO, '2027-02-10')).toEqual(y)
    // the 8th book of 2027, and 2026 had 8 by that day too
    const eight = [...seven, ...year(1, '2027-02-10', 900, 30)]
    expect(yearsSide(eight, NO, '2027-02-09').whole).toBe(true)
    expect(yearsSide(eight, NO, '2027-02-10')).toMatchObject({ year: 2027, now: 8, then: 8, upTo: '10 February' })
    expect(yearsSide(eight, NO, '2027-02-10').whole).toBeUndefined()
  })
  it('without two full years there is nothing to compare on 1 January, and it says so with true numbers', () => {
    const shelf = [...year(20, '2026-03-10', 300, 30), ...year(1, '2026-01-01', 300, 300)]
    expect(yearsSide(shelf, NO, '2027-01-01')).toMatchObject({ upTo: '1 January', year: 2027, now: 0, then: 1, enough: false, parts: [] })
  })
  it('on 29 February last year goes up to its 28th', () => {
    const shelf = [...year(8, '2027-02-28', 300, 30), ...year(3, '2027-03-01', 300, 30), ...year(8, '2028-02-29', 300, 30)]
    expect(yearsSide(shelf, NO, '2028-02-29')).toMatchObject({ then: 8, now: 8, enough: true })
  })
  it('no last year, or 7 books in it: no comparison', () => {
    expect(yearsSide(year(20, '2026-03-10', 300, 30), NO, TODAY).enough).toBe(false)
    expect(yearsSide([...year(7, '2025-03-10', 300, 30), ...year(20, '2026-03-10', 300, 30)], NO, TODAY).enough).toBe(false)
  })
  it('a part without 8 books that have what it measures is left out', () => {
    const shelf = [
      ...year(8, '2025-03-10', 300, 30, { started: undefined }),
      ...many(8, (i) => read(300, 30, { pages: i ? 300 : undefined, authors: [] }, '2026-03-10')),
    ]
    expect(yearsSide(shelf, NO, TODAY)).toMatchObject({ enough: true, parts: [] })
  })
  it('new authors only when the shelf knows what came before last year', () => {
    const both = [...year(8, '2025-03-10', 300, 30), ...year(8, '2026-03-10', 300, 30)]
    const part = (shelf: Book[]) => yearsSide(shelf, NO, TODAY).parts.find((p) => p.id === 'authors')
    expect(part(both)).toBeUndefined()
    expect(part([...history(), ...both])).toMatchObject({ title: 'New authors: about the same', then: 8, now: 8 })
  })
  it('an author read before, asleep, or on a day never noted, is not new', () => {
    const last = year(8, '2025-03-10', 300, 30)
    const now = year(8, '2026-03-10', 300, 30, { authors: ['Known'] })
    const asleep = read(200, 20, { authors: ['Known'], sleepRead: true }, '2023-01-01')
    const undated = book({ status: 'read', authors: ['Known'] })
    for (const b of [asleep, undated]) {
      const shelf = [...history(), ...last, ...now, b]
      expect(yearsSide(shelf, sleepReadIds(shelf), TODAY).parts.find((p) => p.id === 'authors')).toMatchObject({ title: 'Fewer new authors', then: 8, now: 0 })
    }
  })
  it('names a most read genre only when one is clearly on top, and not on a shelf of one genre', () => {
    const genres = (a: string[], b: string[]) => [...a.map((g) => read(300, 30, { genres: [g] }, '2025-03-10')), ...b.map((g) => read(300, 30, { genres: [g] }, '2026-03-10'))]
    const eight = (x: string, y: string, k = 5) => [...Array<string>(k).fill(x), ...Array<string>(8 - k).fill(y)]
    const line = (shelf: Book[]) => yearsSide(shelf, NO, TODAY).genres
    expect(line(genres(eight('Fantasy', 'Crime'), eight('Fantasy', 'Horror')))).toBe('Most read in both years: Fantasy.')
    expect(line(genres(eight('Fantasy', 'Crime', 4), eight('Fantasy', 'Horror')))).toBeUndefined()
    expect(line(genres(eight('Fantasy', 'Fantasy'), eight('Fantasy', 'Fantasy')))).toBeUndefined()
  })
  it('a book read twice in a year is one book; sleep reads are none', () => {
    const shelf = [...year(8, '2025-03-10', 300, 30), ...year(8, '2026-03-10', 300, 30), ...year(5, '2026-03-10', 300, 30, { sleepRead: true })]
    shelf[8] = { ...shelf[8], finished: ['2026-03-10', '2026-08-01'], readCount: 2 }
    expect(yearsSide(shelf, sleepReadIds(shelf), TODAY).now).toBe(8)
  })
})

describe('which finished books can be used', () => {
  const lacks = (over: Partial<Book>) => usableBooks([read(300, 30, over)], NO, TODAY).missing[0]?.lacks
  it('says what each one is missing', () => {
    expect(lacks({})).toBeUndefined()
    expect(lacks({ started: undefined })).toEqual(['No start date'])
    expect(lacks({ finished: undefined })).toEqual(['No finish date'])
    expect(lacks({ pages: undefined })).toEqual(['No page count'])
    expect(lacks({ started: undefined, finished: undefined, pages: undefined })).toEqual(['No start date', 'No finish date', 'No page count'])
    expect(lacks({ started: ['2026-07-02'] })).toEqual(['Start date is after the finish date'])
    expect(lacks({ finished: ['2027-02-01'] })).toEqual(['Finish date is in the future'])
    // being read again: the start is of this time, the one before has none
    expect(lacks({ started: ['2026-12-20'], status: 'reading' })).toEqual(['No start date'])
  })
  it('counts add up, usable is what the page measures, wishes and unread books are out', () => {
    const shelf = [
      ...normal(),
      read(300, 30, { sleepRead: true, started: undefined }),
      read(300, 30, { wish: true }),
      book(),
      book({ status: 'reading', started: ['2026-12-01'] }),
      read(300, 30, { title: 'Zebra', finished: undefined }),
      read(300, 30, { title: 'Apple', finished: undefined }),
      read(300, 30, { title: 'Early', started: undefined }, '2025-01-01'),
      read(300, 30, { title: 'Late', started: undefined }, '2026-12-01'),
    ]
    const u = usableBooks(shelf, sleepReadIds(shelf), TODAY)
    expect(u.usable).toBe(measuredBooks(shelf, sleepReadIds(shelf), TODAY).length)
    expect(u.finished).toBe(u.usable + u.sleep + u.missing.length)
    expect(u.missing.map((m) => m.book.title)).toEqual(['Late', 'Early', 'Apple', 'Zebra'])
    expect(usableLine(u)).toBe('You finished 28 books. 23 can be used, 4 are missing something, and 1 is a sleep read.')
  })
  it('the line with one book, and without sleep reads', () => {
    expect(usableLine(usableBooks([read(300, 30, { pages: undefined })], NO, TODAY))).toBe('You finished 1 book. 0 can be used and 1 is missing something.')
  })
})

describe('a start date from her calendar', () => {
  const b = (over: Partial<Book>) => read(300, 30, { started: undefined, finished: ['2026-11-20'], ...over })
  it('is the first day in the reading log before the finish', () => {
    expect(suggestedStart(b({ progress: 0.8, readingLog: { '2026-11-12': 0.3, '2026-11-10': 0.2, '2026-11-20': 0.3 } }), TODAY)).toEqual({ day: '2026-11-10' })
  })
  it('says how much was read before it', () => {
    const s = suggestedStart(b({ progress: 1, readingLog: { '2026-11-08': 0.2, '2026-11-20': 0.3 } }), TODAY)!
    expect(s.day).toBe('2026-11-08')
    expect(s.before).toBeCloseTo(0.5)
  })
  it('none without a log, a finish, or when only the finish day is there', () => {
    expect(suggestedStart(b({}), TODAY)).toBeUndefined()
    expect(suggestedStart(b({ finished: undefined, readingLog: { '2026-11-10': 0.2 } }), TODAY)).toBeUndefined()
    expect(suggestedStart(b({ readingLog: { '2026-11-20': 0.2 } }), TODAY)).toBeUndefined()
    expect(suggestedStart(b({ readingLog: { '2026-11-25': 0.2 } }), TODAY)).toBeUndefined()
  })
  it('a book read again: only days after the finish before', () => {
    expect(suggestedStart(b({ finished: ['2026-11-15', '2026-12-20'], readingLog: { '2026-11-10': 0.2, '2026-12-01': 0.5 } }), TODAY)).toEqual({ day: '2026-12-01' })
  })
  it('her yes makes the book count, and can be taken back', () => {
    const it = b({ progress: 1, readingLog: { '2026-11-10': 0.2 } })
    const day = usableBooks([it], NO, TODAY).missing[0].suggest!.day
    const yes = { ...it, ...addStart(day)(it) }
    expect(usableBooks([yes], NO, TODAY)).toMatchObject({ usable: 1, missing: [] })
    expect(addStart(day)(yes)).toEqual({})
    expect({ ...yes, ...dropStart(day)(yes) }).toEqual(it)
  })
})
