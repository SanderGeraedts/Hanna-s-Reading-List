import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { demoShelf } from './devDemo'
import { cleanRoom, mergeRoom } from './gamesRoom'
import {
  ID_KEPT,
  PICKS_KEPT,
  cleanSleepPicks,
  lastMonthOf,
  mergeSleepPicks,
  monthName,
  monthSleepReads,
  sleepMonthCard,
  sleepMonthDemo,
  sleepMonthShelf,
  spotLabel,
  withPick,
} from './sleepMonth'

/** 🌙 Sleep read of the month (T-0258). */

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], status: 'read', sleepRead: true, ...over }) as Book
const night = (...days: string[]) => Object.fromEntries(days.map((d) => [d, 0.2]))

describe('the month’s sleep reads', () => {
  it('counts a sleep read listened to or finished that month, the highest-rated first, then the most nights', () => {
    const books = [
      book('a', { rating: 3, readingLog: night('2026-12-01', '2026-12-02', '2026-12-03') }),
      book('b', { rating: 4.5, finished: ['2026-12-20'] }),
      book('c', { readingLog: night('2026-12-05', '2026-12-06') }),
      book('d', { readingLog: night('2026-12-07') }),
      book('e', { sleepRead: false, rating: 5, readingLog: night('2026-12-07') }),
      book('f', { rating: 5, readingLog: night('2026-11-30') }),
      book('g', { wish: true, rating: 5, readingLog: night('2026-12-07') }),
    ]
    expect(monthSleepReads(books, '2026-12').map((b) => b.id)).toEqual(['b', 'a', 'c', 'd'])
  })

  it('last month and the month names', () => {
    expect(lastMonthOf('2027-01-01')).toBe('2026-12')
    expect(lastMonthOf('2027-08-31')).toBe('2027-07')
    expect(monthName('2026-12')).toBe('December 2026')
    expect(monthName('2027-03', false)).toBe('Mar')
  })
})

describe('the card', () => {
  const two = [book('a', { rating: 3, finished: ['2026-12-04'] }), book('b', { rating: 5, finished: ['2026-12-09'] })]

  it('asks from 1 January about December 2026, the highest-rated suggested, until she picks', () => {
    const card = sleepMonthCard(two, undefined, '2027-01-01')
    expect(card?.month).toBe('2026-12')
    expect(card?.reads.map((b) => b.id)).toEqual(['b', 'a'])
    // it waits: still there weeks later
    expect(sleepMonthCard(two, undefined, '2027-01-28')?.month).toBe('2026-12')
    expect(sleepMonthCard(two, withPick(undefined, '2026-12', 'a', 5), '2027-01-02')).toBeNull()
  })

  it('a lone sleep read wins without a card; no card before December 2026 nor without sleep reads', () => {
    expect(sleepMonthCard([two[0]], undefined, '2027-01-02')).toBeNull()
    expect(sleepMonthCard([], undefined, '2027-01-02')).toBeNull()
    const nov = [book('a', { finished: ['2026-11-04'] }), book('b', { finished: ['2026-11-09'] })]
    expect(sleepMonthCard(nov, undefined, '2026-12-02')).toBeNull()
  })
})

describe('the shelf', () => {
  it('a row per year, newest first, from December 2026 to last month: picks, lone winners, moons and the waiting month', () => {
    const books = [
      book('lone', { finished: ['2026-12-10'] }),
      book('x', { rating: 5, readingLog: night('2027-01-02'), finished: ['2027-02-02'] }),
      book('y', { rating: 3, readingLog: night('2027-01-03', '2027-02-03') }),
    ]
    const picks = withPick(undefined, '2027-01', 'y', 9)
    const rows = sleepMonthShelf(books, picks, '2027-04-05')
    expect(rows.map((r) => r.year)).toEqual([2027, 2026])
    expect(rows[1].spots).toMatchObject([{ month: '2026-12', kind: 'book', how: 'lone', book: { id: 'lone' } }])
    expect(rows[0].spots).toMatchObject([
      { month: '2027-01', kind: 'book', how: 'picked', book: { id: 'y' }, canChange: false },
      // never picked and the month after is over: the suggestion
      { month: '2027-02', kind: 'book', how: 'suggested', book: { id: 'x' } },
      // last month without sleep reads: a sleeping moon
      { month: '2027-03', kind: 'moon' },
    ])
    expect(spotLabel(rows[0].spots[2])).toBe('March 2027: no sleep reads')
    expect(spotLabel(rows[1].spots[0])).toBe('December 2026: lone (the only sleep read that month)')
  })

  it('last month waits for the card, and once picked she can change it during the month after', () => {
    const books = [book('x', { rating: 5, finished: ['2027-02-02'] }), book('y', { rating: 3, finished: ['2027-02-12'] })]
    expect(sleepMonthShelf(books, undefined, '2027-03-05')[0].spots.at(-1)).toEqual({ month: '2027-02', kind: 'waiting' })
    const picks = withPick(undefined, '2027-02', 'y', 9)
    expect(sleepMonthShelf(books, picks, '2027-03-31')[0].spots.at(-1)).toMatchObject({ how: 'picked', book: { id: 'y' }, canChange: true })
    expect(sleepMonthShelf(books, picks, '2027-04-01')[0].spots[1]).toMatchObject({ how: 'picked', canChange: false })
  })

  it('nothing before 1 January 2027', () => {
    expect(sleepMonthShelf([book('a', { finished: ['2026-12-01'] })], undefined, '2026-12-24')).toEqual([])
  })
})

describe('saving the picks', () => {
  it('keeps only real months from December 2026 and ids cut short; a pick still finds its book', () => {
    const id = crypto.randomUUID()
    const s = cleanSleepPicks({ p: { '2026-11': 'a', '2026-12': id, '2027-13': 'b', '2027-01': 'bad id!', '2027-02': 7 }, at: 5 })!
    expect(s).toEqual({ p: { '2026-12': id.slice(0, ID_KEPT) }, at: 5 })
    expect(cleanSleepPicks({ p: { '2027-01': 'a' } })).toBeUndefined()
    expect(cleanSleepPicks(null)).toBeUndefined()
    const books = [book(id, { finished: ['2026-12-01'] }), book('other', { rating: 5, finished: ['2026-12-02'] })]
    expect(sleepMonthShelf(books, s, '2027-03-01')[1].spots[0]).toMatchObject({ how: 'picked', book: { id } })
  })

  it('keeps the newest twelve months', () => {
    const p = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`${2027 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, `b${i}`]))
    const s = cleanSleepPicks({ p, at: 1 })!
    expect(Object.keys(s.p)).toHaveLength(PICKS_KEPT)
    expect(Object.keys(s.p)[0]).toBe('2027-04')
  })

  it('two devices: months only one has are kept, the newer copy wins a month both picked, from either side', () => {
    const phone = { p: { '2026-12': 'a', '2027-01': 'b' }, at: 10 }
    const laptop = { p: { '2027-01': 'c', '2027-02': 'd' }, at: 20 }
    const want = { p: { '2026-12': 'a', '2027-01': 'c', '2027-02': 'd' }, at: 20 }
    expect(mergeSleepPicks(phone, laptop)).toEqual(want)
    expect(mergeSleepPicks(laptop, phone)).toEqual(want)
    expect(mergeSleepPicks(undefined, phone)).toEqual(phone)
    // through the games room, as the server merges it
    expect(mergeRoom({ sm: phone }, { sm: laptop }).sm).toEqual(want)
    expect(cleanRoom({ sm: phone }).sm).toEqual(phone)
  })

  it('a new pick moves `at` on, even when the clock is behind', () => {
    expect(withPick({ p: { '2027-01': 'a' }, at: 100 }, '2027-01', 'b', 50)).toEqual({ p: { '2027-01': 'b' }, at: 101 })
  })
})

describe('the dev preview', () => {
  it('on the demo shelf: a card for July, lone winners, picks, a suggestion and a moon; nothing for a real shelf', () => {
    const shelf = demoShelf('2027-08-02')
    const { books, picks } = sleepMonthDemo(shelf, '2027-08-02')
    expect(books.every((b) => shelf.some((s) => s.id === b.id))).toBe(true)
    expect(sleepMonthCard(books, picks, '2027-08-02')?.reads).toHaveLength(3)
    const rows = sleepMonthShelf(books, picks, '2027-08-02')
    const kinds = rows[0].spots.map((s) => (s.kind === 'book' ? s.how : s.kind))
    expect(kinds).toEqual(['picked', 'lone', 'moon', 'picked', 'lone', 'suggested', 'waiting'])
    expect(rows[1].spots[0]).toMatchObject({ how: 'lone' })
    expect(sleepMonthCard(sleepMonthDemo(shelf, '2027-01-02').books, undefined, '2027-01-02')?.month).toBe('2026-12')
    expect(sleepMonthDemo([book('real')], '2027-08-02').books).toEqual([])
  })
})
