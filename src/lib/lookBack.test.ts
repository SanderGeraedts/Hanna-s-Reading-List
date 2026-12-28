import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import type { Guesses } from './predictYear'
import { endedSeasons, finishedSoFar, lookBackPredict, monthChips, seasonBooks, seasonChipLabel, seasonNowLine } from './lookBack'

const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: [], status: 'read', color: '#000', addedAt: 0, readCount: 1, ...b }) as Book

const sealed = (year: number, extra: object = {}): Guesses => ({ [year]: { s: 20, m: 3, sealed: 1, made: `${year}-01-03`, at: 1, ...extra } })

describe('🔮 Predict in Look back: only in its three windows (T-0273)', () => {
  it('1–14 January before sealing: make the guesses, or carry on', () => {
    expect(lookBackPredict(undefined, '2027-01-01')).toEqual({ kind: 'guess', year: 2027, started: false })
    expect(lookBackPredict({ 2027: { s: 10, at: 1 } }, '2027-01-14')).toEqual({ kind: 'guess', year: 2027, started: true })
    expect(lookBackPredict(undefined, '2027-01-15')).toBeNull()
    expect(lookBackPredict(sealed(2027), '2027-01-05')).toBeNull()
  })
  it('in July the sneak peek until seen', () => {
    expect(lookBackPredict(sealed(2027), '2027-07-10')).toEqual({ kind: 'peek', year: 2027 })
    expect(lookBackPredict(sealed(2027, { peek: 5 }), '2027-07-10')).toBeNull()
    expect(lookBackPredict(sealed(2027), '2027-08-01')).toBeNull()
  })
  it('from 31 December with sealed guesses: the story with the reveal (through January)', () => {
    expect(lookBackPredict(sealed(2027), '2027-12-30')).toBeNull()
    expect(lookBackPredict(sealed(2027), '2027-12-31')).toEqual({ kind: 'reveal', year: 2027 })
    // the new year's guessing comes first in its fortnight, then last year's reveal
    expect(lookBackPredict(sealed(2027), '2028-01-05')).toEqual({ kind: 'guess', year: 2028, started: false })
    expect(lookBackPredict({ ...sealed(2027), ...sealed(2028) }, '2028-01-20')).toEqual({ kind: 'reveal', year: 2027 })
    expect(lookBackPredict(sealed(2027), '2028-02-01')).toBeNull()
  })
  it('not on 28 December 2026, nor for a year without guesses', () => {
    expect(lookBackPredict(undefined, '2026-12-28')).toBeNull()
    expect(lookBackPredict(undefined, '2026-12-31')).toBeNull()
  })
})

describe('the cards’ numbers', () => {
  const books = [
    book({ id: 'a', finished: ['2027-01-03', '2027-02-01'] }),
    book({ id: 'b', finished: ['2027-02-10'] }),
    book({ id: 'c', finished: ['2026-12-20'] }),
    book({ id: 'w', finished: ['2027-01-05'], wish: true }),
  ]
  it('books finished so far this year, each once, up to today', () => {
    expect(finishedSoFar(books, 2027, '2027-02-05')).toBe(1)
    expect(finishedSoFar(books, 2027, '2027-03-01')).toBe(2)
  })
  it('the books of the season she is in', () => {
    expect(seasonBooks(books, '2027-01-10')).toEqual({ icon: '❄️', count: 2 })
  })
})

describe('month chips: latest first, only months with reading, this month so far', () => {
  const books = [
    book({ id: 'a', finished: ['2026-03-04'] }),
    book({ id: 'b', status: 'reading', readCount: 0, readingLog: { '2026-11-02': 0.2, '2026-12-01': 0.1 } }),
  ]
  it('this year up to this month', () => {
    const chips = monthChips(books, 2026, '2026-12-28')
    expect(chips.map((c) => c.label)).toEqual(['Dec so far', 'Nov', 'Mar'])
    expect(chips.map((c) => c.name)).toEqual(['December 2026 wrap-up', 'November 2026 wrap-up', 'March 2026 wrap-up'])
  })
  it('a past year has every month, none of them so far; an empty year has none', () => {
    expect(monthChips(books, 2026, '2027-01-02').map((c) => c.label)).toEqual(['Dec', 'Nov', 'Mar'])
    expect(monthChips(books, 2025, '2026-12-28')).toEqual([])
  })
})

describe('season chips: ended seasons, latest first, back to her first', () => {
  it('from autumn back to the season of her first reading day; the current season is not a chip', () => {
    const books = [book({ id: 'a', finished: ['2025-12-10'] })]
    const labels = endedSeasons(books, '2026-12-28').map(seasonChipLabel)
    expect(labels).toEqual(['🍂 Autumn 2026', '☀️ Summer 2026', '🌸 Spring 2026', '❄️ Winter 2025–26'])
    expect(endedSeasons([], '2026-12-28')).toEqual([])
  })
  it('says when the season she is in ends and its story is ready', () => {
    expect(seasonNowLine('2026-12-28')).toBe('❄️ Winter 2026–27 ends on 28 February; its story is ready on 1 March.')
    expect(seasonNowLine('2027-07-01')).toBe('☀️ Summer 2027 ends on 31 August; its story is ready on 1 September.')
  })
})
