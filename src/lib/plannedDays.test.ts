import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { inHoliday, nextDay, planChoices, plannedDue, plannedOn, releaseReminders, releaseText } from './plannedDays'

const book = (id: string, extra: Partial<Book> = {}): Book =>
  ({ id, title: id, authors: [], status: 'want', addedAt: '2026-01-01', ...extra }) as Book

describe('planned days', () => {
  const books = [
    book('A', { planned: '2026-12-05' }),
    book('B', { planned: '2026-12-01' }),
    book('C', { planned: '2026-12-05', status: 'reading' }),
    book('D', { planned: '2026-12-03', finished: ['2026-12-02'], status: 'read' }),
    book('E', { wish: true }),
    book('F'),
  ]

  it('lists the books planned for a day, only while still unread', () => {
    expect(plannedOn(books, '2026-12-05').map((b) => b.id)).toEqual(['A'])
  })

  it('says which plans are due, a missed day too, oldest first', () => {
    expect(plannedDue(books, '2026-12-05').map((b) => b.id)).toEqual(['B', 'A'])
    expect(plannedDue(books, '2026-11-30')).toEqual([])
  })

  it('offers pile books only, no wishes', () => {
    expect(planChoices(books).map((b) => b.id)).toEqual(['A', 'B', 'F'])
  })

  it('steps to the next day across a month end', () => {
    expect(nextDay('2026-12-31')).toBe('2027-01-01')
  })
})

describe('release reminders', () => {
  it('shows a week before and on the day, soonest first', () => {
    const books = [
      book('soon', { releaseDate: '2026-12-08' }),
      book('today', { releaseDate: '2026-12-03', wish: true }),
      book('far', { releaseDate: '2026-12-20' }),
      book('read', { releaseDate: '2026-12-04', status: 'read', finished: ['2026-12-01'] }),
    ]
    const r = releaseReminders(books, '2026-12-03')
    expect(r.map((x) => [x.book.id, x.days, x.kind])).toEqual([
      ['today', 0, 'day'],
      ['soon', 5, 'week'],
    ])
    expect(releaseText(r[0])).toBe('Out today!')
    expect(releaseText({ days: 1 })).toBe('Out tomorrow')
    expect(releaseText(r[1])).toBe('Out in 5 days')
  })
})

describe('holiday days', () => {
  it('counts the dates, and stops on the day she ended it', () => {
    const h = { f: '2026-07-01', t: '2026-07-10', e: '2026-07-08' }
    expect(inHoliday(h, '2026-07-01')).toBe(true)
    expect(inHoliday(h, '2026-07-07')).toBe(true)
    expect(inHoliday(h, '2026-07-08')).toBe(false)
    expect(inHoliday(undefined, '2026-07-02')).toBe(false)
  })
})
