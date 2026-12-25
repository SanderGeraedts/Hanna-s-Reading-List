import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { addMonths, birthdayAge, bookBirthdayMarks, bookBirthdaysOn, longDay, monthRange, withBookBirthdays } from './bookBirthdays'

const book = (id: string, finished?: string[], extra: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished, ...extra }) as Book

describe('adding months to a finish day', () => {
  it('keeps the day when the month has it', () => {
    expect(addMonths('2026-11-07', 1)).toBe('2026-12-07')
    expect(addMonths('2026-11-07', 6)).toBe('2027-05-07')
    expect(addMonths('2026-11-07', 12)).toBe('2027-11-07')
  })
  it('falls back to the last day of a shorter month', () => {
    expect(addMonths('2026-08-31', 1)).toBe('2026-09-30')
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-12-31', 6)).toBe('2027-06-30')
  })
  it('gives 29 February its birthday on 28 February, and back on 29 February in a leap year', () => {
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28')
    expect(addMonths('2028-02-29', 48)).toBe('2032-02-29')
  })
})

describe('book birthdays', () => {
  const a = book('a', ['2026-11-07'], { rating: 4.5 })
  it('has a cupcake 1 and 6 months after the finish and a cake every year', () => {
    expect(bookBirthdaysOn([a], '2026-12-07')).toMatchObject([{ kind: 'little', months: 1, finished: '2026-11-07' }])
    expect(bookBirthdaysOn([a], '2027-05-07')).toMatchObject([{ kind: 'little', months: 6 }])
    expect(bookBirthdaysOn([a], '2027-11-07')).toMatchObject([{ kind: 'big', months: 12 }])
    expect(bookBirthdaysOn([a], '2030-11-07')).toMatchObject([{ kind: 'big', months: 48 }])
  })
  it('has none on the finish day itself, on other days or before', () => {
    expect(bookBirthdaysOn([a], '2026-11-07')).toEqual([])
    expect(bookBirthdaysOn([a], '2027-01-07')).toEqual([])
    expect(bookBirthdaysOn([a], '2025-11-07')).toEqual([])
    expect(bookBirthdaysOn([a], '2026-12-08')).toEqual([])
  })
  it('gives books without a known finish day none', () => {
    expect(bookBirthdaysOn([book('b'), book('c', [])], '2027-11-07')).toEqual([])
  })
  it('counts each finish day of a re-read, once', () => {
    const r = book('r', ['2025-11-07', '2026-11-07', '2026-11-07'])
    expect(bookBirthdaysOn([r], '2027-11-07').map((b) => b.months)).toEqual([24, 12])
  })
  it('puts the big cakes first on a shared day', () => {
    const b = book('b', ['2027-10-07'])
    expect(bookBirthdaysOn([b, a], '2027-11-07').map((x) => x.kind)).toEqual(['big', 'little'])
  })
})

describe('book birthday icons on the month', () => {
  const books = [book('a', ['2026-11-07']), book('b', ['2027-10-07']), book('c', ['2026-08-31'])]
  it('marks each day once with a cake and/or a cupcake', () => {
    const [from, to] = monthRange(2027, 11)
    const m = bookBirthdayMarks(books, from, to)
    expect(m.get('2027-11-07')).toEqual([
      { emoji: '🎂', name: 'Book birthday' },
      { emoji: '🧁', name: 'Little book birthday' },
    ])
    expect([...m.keys()]).toEqual(['2027-11-07'])
  })
  it('puts the month-end cupcake on the last day', () => {
    const [from, to] = monthRange(2026, 9)
    expect([...bookBirthdayMarks(books, from, to).keys()]).toEqual(['2026-09-30'])
  })
  it('adds them after the celebration days', () => {
    const marks = new Map([['2027-11-07', [{ emoji: '🎆', name: 'Party' }]]])
    expect(withBookBirthdays(marks, books, ...monthRange(2027, 11)).get('2027-11-07')!.map((x) => x.emoji)).toEqual(['🎆', '🎂', '🧁'])
    expect(marks.get('2027-11-07')).toHaveLength(1)
  })
})

describe('the words on the card', () => {
  it('says the day and how long ago', () => {
    expect(longDay('2026-11-07')).toBe('7 November 2026')
    expect(birthdayAge({ months: 1 })).toBe('1 month ago')
    expect(birthdayAge({ months: 6 })).toBe('6 months ago')
    expect(birthdayAge({ months: 12 })).toBe('1 year ago')
    expect(birthdayAge({ months: 36 })).toBe('3 years ago')
  })
  it('knows the length of a month', () => {
    expect(monthRange(2028, 2)).toEqual(['2028-02-01', '2028-02-29'])
  })
})
