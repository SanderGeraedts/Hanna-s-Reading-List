import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { bigNumber, numberSentence, streakWords } from './bigNumber'
import { readToday } from './dayPart'

const TODAY = '2026-12-28' // a Monday
let n = 0
const book = (log: Record<string, number>, extra: Partial<Book> = {}) =>
  ({ id: `b${n++}`, title: `Book ${n}`, authors: ['Ann'], color: '#333', status: 'reading', addedAt: 1, pages: 100, readingLog: log, ...extra }) as Book
const audio = (log: Record<string, number>, extra: Partial<Book> = {}) => book(log, { pages: undefined, minutes: 100, ...extra })

describe('the big number on the greeting card (T-0275)', () => {
  it('is what readToday counts for that day', () => {
    const books = [book({ [TODAY]: 0.34, '2026-12-27': 0.5 }), book({ [TODAY]: 0.2 }), book({ [TODAY]: 0.4 }, { sleepRead: true })]
    expect(bigNumber(books, TODAY)).toMatchObject({ label: 'Today', today: true, value: 54, unit: 'pages', extra: null })
    expect(bigNumber(books, TODAY)!.value).toBe(readToday(books, TODAY).pages)
  })
  it('pages lead, with the minutes beside them; only listened: the minutes', () => {
    expect(bigNumber([book({ [TODAY]: 0.1 }), audio({ [TODAY]: 0.45 })], TODAY)).toMatchObject({ value: 10, unit: 'pages', extra: '+ 45 min listened' })
    expect(bigNumber([audio({ [TODAY]: 0.45 })], TODAY)).toMatchObject({ value: 45, unit: 'min listened', extra: null })
  })
  it.each([
    ['2026-12-27', 'Yesterday'],
    ['2026-12-25', 'Friday'],
    ['2026-12-22', 'Tuesday'],
    ['2026-12-21', 'Last time'],
    ['2026-12-18', 'Last time'],
  ])('nothing yet today, last read on %s: "%s"', (day, label) => {
    expect(bigNumber([book({ [day]: 0.84 })], TODAY)).toMatchObject({ label, today: false, value: 84, unit: 'pages' })
  })
  it('a sleep read only, or a book without a length, leaves the earlier number', () => {
    const before = book({ '2026-12-27': 0.84 })
    expect(bigNumber([before, book({ [TODAY]: 0.5 }, { sleepRead: true })], TODAY)).toMatchObject({ label: 'Yesterday', value: 84 })
    expect(bigNumber([before, book({ [TODAY]: 0.5 }, { pages: undefined })], TODAY)).toMatchObject({ label: 'Yesterday', value: 84 })
  })
  it('never read: no number', () => {
    expect(bigNumber([], TODAY)).toBeNull()
    expect(bigNumber([book({})], TODAY)).toBeNull()
  })
  it('one sentence for a screen reader', () => {
    const one = bigNumber([book({ [TODAY]: 0.01 })], TODAY)!
    expect(numberSentence(one, streakWords({ current: 22 }))).toBe('Today: 1 page. 22 days in a row.')
    expect(numberSentence(one, streakWords({ current: 0 }))).toBe('Today: 1 page.')
  })
})
