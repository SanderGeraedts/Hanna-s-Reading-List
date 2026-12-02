import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { cleanMoreGoals, monthProgress, pagesRead, pileProgress, suggestMonthly, yearPages } from './moreGoals'
import { cleanExtras, extrasEntry } from './extras'
import { marksOf, newRecords, personalRecords } from './personalRecords'

const day = (s: string) => new Date(`${s}T12:00:00`).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'read', addedAt: day('2025-01-01'), pages: 300, ...extra })

describe('more goals (Hanna, 29 November)', () => {
  it('are cleaned to known values, the newest three years', () => {
    expect(cleanMoreGoals({ m: { k: 'p', n: 2000 }, p: { 2023: 1, 2024: 2, 2025: 3, 2026: 15000, nope: 4 }, pile: { 2026: 0 } })).toEqual({ m: { k: 'p', n: 2000 }, p: { 2024: 2, 2025: 3, 2026: 15000 } })
    expect(cleanMoreGoals({ m: { k: 'x', n: 3 } })).toBeUndefined()
  })
  it('travel in the extras entry', () => {
    const x = cleanExtras(extrasEntry({ goals: { m: { k: 'b', n: 4 }, pile: { 2026: 10 } } }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(x.goals).toEqual({ m: { k: 'b', n: 4 }, pile: { 2026: 10 } })
  })
  it('count pages from the reading log, a minute listened by the estimate', () => {
    const books = [
      book('p', { readingLog: { '2026-12-01': 0.5 } }),
      book('a', { formats: ['storytel'], pages: undefined, minutes: 350, readingLog: { '2026-12-01': 0.5 } }),
    ]
    expect(pagesRead(books, () => true)).toBe(250)
    expect(yearPages(books, 2026)).toBe(250)
  })
  it('the monthly ring counts books or pages this month, and the suggestion follows her pace', () => {
    const books = [book('a', { finished: ['2026-12-01'] }), book('b', { finished: ['2026-11-03'] }), book('c', { finished: ['2026-10-03'] }), book('d', { finished: ['2026-09-03'] })]
    expect(monthProgress(books, { k: 'b', n: 3 }, '2026-12-05')).toEqual({ done: 1, goal: 3, share: 1 / 3 })
    expect(suggestMonthly(books, 'b', '2026-12-05')).toBe(1)
    expect(suggestMonthly([], 'p', '2026-12-05')).toBe(100)
  })
  it('the pile goal counts how much smaller the pile is than on 1 January', () => {
    const books = [
      book('w1', { status: 'want', pileFrom: '2026-12-01' }),
      book('w2', { status: 'read', started: ['2026-03-01'], finished: ['2026-03-09'] }),
      book('w3', { status: 'reading', started: ['2026-05-01'] }),
      book('new', { status: 'want', addedAt: day('2026-06-01'), pileFrom: '2026-12-01' }),
      book('wish', { status: 'want', wish: true } as Partial<Book>),
    ]
    expect(pileProgress(books, 2026, '2026-12-01')).toMatchObject({ start: 3, now: 2, shrunk: 1 })
  })

  it('the big move to Someday (D-0133) is no shrinking: the pile goal starts on the new pile', () => {
    const books = [
      // on Someday by the rule: not on the pile at the start, nor now
      book('s1', { status: 'want' }),
      book('s2', { status: 'want' }),
      // in Up next at the big move: on the pile, then finished
      book('u', { status: 'read', upNext: 1, started: ['2026-12-05'], finished: ['2026-12-09'] }),
      // in Up next, still waiting
      book('u2', { status: 'want', upNext: 2 }),
    ]
    expect(pileProgress(books, 2026, '2026-12-10')).toMatchObject({ start: 2, now: 1, shrunk: 1 })
  })
})

describe('personal records', () => {
  const books = [
    book('a', { started: ['2027-03-01'], finished: ['2027-03-01'], readingLog: { '2027-03-01': 1 } }),
    book('b', { pages: 800, started: ['2027-04-01'], finished: ['2027-04-20'], readingLog: { '2027-04-02': 0.25 } }),
  ]
  it('finds the best day, month, fastest and longest book', () => {
    const r = personalRecords(books, new Date('2027-12-01T12:00:00'))
    expect(r.pagesDay).toEqual({ day: '2027-03-01', pages: 300 })
    expect(r.fastest).toMatchObject({ days: 1 })
    expect(r.fastest!.book.id).toBe('a')
    expect(r.longest!.book.id).toBe('b')
    expect(r.booksMonth).toEqual({ month: '2027-03', books: 1 })
  })
  it('says nothing new the first time, then names what went up', () => {
    const r = personalRecords(books, new Date('2027-12-01T12:00:00'))
    expect(newRecords(r, null)).toEqual([])
    expect(newRecords(r, marksOf(r))).toEqual([])
    expect(newRecords(r, { ...marksOf(r), pagesDay: 100 })).toEqual(['300 pages in one day!'])
  })
})
