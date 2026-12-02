import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { WELCOME_LINE, WELCOME_TEXT, WELCOME_TITLE, lengthText, missedDays, welcomeBook, welcomeKind } from './welcomeBack'

/** Welcome back (T-0137, D-0105 §6–10). Today is Saturday 28 November 2026. */

const TODAY = '2026-11-28'

let n = 0
const book = (over: Partial<Book>): Book =>
  ({ id: `b${++n}`, title: `Book ${n}`, authors: ['A'], color: '#123', status: 'reading', addedAt: 1, pileFrom: '2026-12-01', ...over }) as Book
const readOn = (day: string, over: Partial<Book> = {}) => book({ readingLog: { [day]: 0.05 }, ...over })

describe('the welcome', () => {
  it('last reading yesterday → no welcome; the day before yesterday → the short welcome (1 missed day)', () => {
    expect(welcomeKind([readOn('2026-11-27')], TODAY)).toBe('none')
    expect(missedDays([readOn('2026-11-26')], TODAY)).toBe(1)
    expect(welcomeKind([readOn('2026-11-26')], TODAY)).toBe('short')
  })

  it('2 missed days → short; 3 or more → full; no reading ever → none', () => {
    expect(welcomeKind([readOn('2026-11-25')], TODAY)).toBe('short')
    expect(welcomeKind([readOn('2026-11-24')], TODAY)).toBe('full')
    expect(welcomeKind([readOn('2026-10-01')], TODAY)).toBe('full')
    expect(missedDays([book({})], TODAY)).toBeNull()
    expect(welcomeKind([book({})], TODAY)).toBe('none')
    expect(welcomeKind([], TODAY)).toBe('none')
  })

  it('a sleep read yesterday (and nothing else) → no welcome, since a sleep-read day is a reading day', () => {
    const sleep = readOn('2026-11-27', { sleepRead: true })
    const old = readOn('2026-11-01')
    expect(welcomeKind([sleep, old], TODAY)).toBe('none')
  })

  it('goes as soon as anything is logged today', () => {
    expect(welcomeKind([readOn('2026-11-20'), readOn(TODAY)], TODAY)).toBe('none')
  })
})

describe('the easiest way back', () => {
  it('the reading book with the least left, never a sleep read or a paused book', () => {
    const long = book({ title: 'Long', pages: 1000, progress: 0.5 })
    const short = book({ title: 'Short', pages: 190, progress: 0.8 })
    const sleep = book({ title: 'Sleepy', pages: 100, progress: 0.9, sleepRead: true })
    const paused = book({ title: 'Paused', status: 'paused', pages: 100, progress: 0.95 })
    expect(welcomeBook([long, short, sleep, paused], TODAY)).toEqual({ book: short, line: '38 pages left' })
  })

  it('with no reading book: the shortest out-already want-to-read book that is not a wish', () => {
    const want = book({ title: 'Want', status: 'want', pages: 190 })
    const longer = book({ title: 'Longer', status: 'want', pages: 400 })
    const wish = book({ title: 'Wish', status: 'want', pages: 50, wish: true })
    const later = book({ title: 'Later', status: 'want', pages: 60, releaseDate: '2027-03-01' })
    const sleep = book({ title: 'Sleepy', status: 'want', pages: 40, sleepRead: true })
    const nolength = book({ title: 'No length', status: 'want' })
    expect(welcomeBook([longer, wish, later, sleep, nolength, want], TODAY)).toEqual({ book: want, line: '190 pages' })
    const audio = book({ title: 'Audio', status: 'want', minutes: 260, formats: ['audiobook'] })
    expect(welcomeBook([audio], TODAY)).toEqual({ book: audio, line: '~149 pages (4 h 20 min)' })
  })

  it('with neither, no book', () => {
    expect(welcomeBook([book({ status: 'read' }), book({ status: 'want', wish: true })], TODAY)).toBeNull()
  })

  it('a length for a book, or nothing', () => {
    expect(lengthText(book({ pages: 1 }))).toBe('1 page')
    expect(lengthText(book({}))).toBe('')
  })
})

describe('no guilt', () => {
  it('none of the welcome texts contains "streak", "missed", "again", "lost" or a number of days', () => {
    for (const text of [WELCOME_TITLE, WELCOME_TEXT, WELCOME_LINE]) {
      expect(text).not.toMatch(/streak|missed|again|lost/i)
      expect(text).not.toMatch(/\d/)
    }
  })
})

describe('kept days count for the welcome (T-0153: T-0143 with T-0137, D-0110)', () => {
  it('a kept day yesterday means no welcome, though no book has it any more', () => {
    const kept = new Set(['2026-11-27'])
    expect(welcomeKind([readOn('2026-11-20')], TODAY)).toBe('full')
    expect(welcomeKind([readOn('2026-11-20')], TODAY, kept)).toBe('none')
    expect(missedDays([], TODAY, kept)).toBe(0)
  })
})
