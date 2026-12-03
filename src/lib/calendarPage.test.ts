import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { monthReleases, monthSummary, releaseOf, summaryText, yearLevels } = await import('./calendarPage')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: 0,
  ...extra,
})
const today = '2026-11-20'

describe('the Calendar page', () => {
  it('knows how exactly a coming book is known, and leaves out books already out', () => {
    expect(releaseOf(book('d', { published: '2027-03-12' }), today)).toMatchObject({ precision: 'day', when: '2027-03-12' })
    expect(releaseOf(book('s', { releaseDate: '2026-12-01' }), today)).toMatchObject({ precision: 'day' })
    expect(releaseOf(book('m', { published: '2027-03' }), today)).toMatchObject({ precision: 'month', when: '2027-03' })
    expect(releaseOf(book('y', { published: '2027' }), today)).toMatchObject({ precision: 'year', when: '2027' })
    expect(releaseOf(book('old', { published: '2020-05-01' }), today)).toBeUndefined()
    expect(releaseOf(book('thisyear', { published: '2026' }), today)).toBeUndefined()
  })

  it('puts exact releases on their day and vague ones above the month, never on a wrong day', () => {
    const shelf = [
      book('day', { published: '2027-03-12' }),
      book('month', { published: '2027-03' }),
      book('year', { published: '2027' }),
    ]
    const march = monthReleases(shelf, 2027, 3, today)
    expect([...march.byDay.entries()].map(([d, bs]) => [d, bs.map((b) => b.id)])).toEqual([[12, ['day']]])
    expect(march.vague.map((v) => `${v.book.id}:${v.text}`)).toEqual(['month:coming this month'])
    expect(monthReleases(shelf, 2027, 1, today).vague.map((v) => `${v.book.id}:${v.text}`)).toEqual(['year:sometime in 2027'])
  })

  it("sums up a month: finishes, pages, listening and every day with any reading", () => {
    const shelf = [
      book('p', { pages: 300, finished: ['2026-11-10'], readingLog: { '2026-11-01': 0.5, '2026-11-10': 0.5 } }),
      book('a', { formats: ['storytel'], minutes: 600, readingLog: { '2026-11-02': 0.1, '2026-10-30': 0.9 } }),
      book('tiny', { pages: 400, readingLog: { '2026-11-03': 0.001 } }),
    ]
    const s = monthSummary(shelf, 2026, 11)
    expect(s).toEqual({ finished: 1, pages: 300, minutes: 60, days: 4 })
    expect(summaryText(s)).toBe('1 book finished · 300 pages · ~34 pages listened (1 h) · 4 reading days')
  })

  it('gives each reading day of the year a level for its dot', () => {
    const levels = yearLevels([book('p', { pages: 300, readingLog: { '2026-01-01': 0.01, '2026-01-02': 0.5 } })], 2026)
    expect(levels.get('2026-01-01')).toBe(1)
    expect(levels.get('2026-01-02')).toBe(4)
    expect(levels.has('2026-01-03')).toBe(false)
  })
})

describe('the Calendar week', () => {
  it('runs Monday to Sunday, across months and years, and steps by whole weeks', async () => {
    const { shiftDay, weekDays } = await import('./calendarPage')
    expect(weekDays('2026-12-03')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(weekDays('2026-11-30')[0]).toBe('2026-11-30')
    expect(weekDays('2026-12-06')[0]).toBe('2026-11-30')
    expect(weekDays('2027-01-01')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    // the clocks going back (25 October 2026) never shifts a day
    expect(weekDays('2026-10-25')[6]).toBe('2026-10-25')
    expect(shiftDay('2026-12-03', 7)).toBe('2026-12-10')
    expect(shiftDay('2026-03-02', -7)).toBe('2026-02-23')
  })

  it('names the week by its first and last day', async () => {
    const { weekDays, weekLabel } = await import('./calendarPage')
    expect(weekLabel(weekDays('2026-12-03'))).toBe('30 November – 6 December 2026')
    expect(weekLabel(weekDays('2026-12-09'))).toBe('7 – 13 December 2026')
    expect(weekLabel(weekDays('2026-12-30'))).toBe('28 December 2026 – 3 January 2027')
  })

  it('adds up the pages and minutes of a day, leaving sleep reads out', async () => {
    const { amountsText, dayAmounts } = await import('./calendarPage')
    const shelf = [
      book('p', { pages: 300, readingLog: { '2026-12-03': 0.1 } }),
      book('l', { formats: ['storytel'], minutes: 600, readingLog: { '2026-12-03': 0.1 } }),
      book('s', { pages: 200, readingLog: { '2026-12-03': 0.5 } }),
    ]
    expect(dayAmounts(shelf, '2026-12-03', new Set(['s']))).toEqual({ pages: 30, minutes: 60 })
    expect(dayAmounts(shelf, '2026-12-04')).toEqual({ pages: 0, minutes: 0 })
    expect(amountsText({ pages: 30, minutes: 60 })).toBe('30 pages · 1 h listened')
    expect(amountsText({ pages: 1, minutes: 0 })).toBe('1 page')
    expect(amountsText({ pages: 0, minutes: 0 })).toBe('')
  })

  it('puts the exactly-known releases on their day of the week, in either month', async () => {
    const { weekDays, weekReleases } = await import('./calendarPage')
    const shelf = [
      book('nov', { published: '2026-11-30' }),
      book('dec', { releaseDate: '2026-12-05' }),
      book('vague', { published: '2026-12' }),
      book('later', { published: '2026-12-20' }),
    ]
    const out = weekReleases(shelf, weekDays('2026-12-03'), today)
    expect([...out.keys()].sort()).toEqual(['2026-11-30', '2026-12-05'])
    expect(out.get('2026-12-05')!.map((b) => b.id)).toEqual(['dec'])
  })

  it('remembers the view picked on this device, a month by default', async () => {
    const { readCalendarMode, writeCalendarMode } = await import('./calendarPage')
    localStorage.clear()
    expect(readCalendarMode()).toBe('month')
    writeCalendarMode('week')
    expect(readCalendarMode()).toBe('week')
    writeCalendarMode('month')
    expect(readCalendarMode()).toBe('month')
    localStorage.setItem('hannas-reading-list:calendar-mode', 'nonsense')
    expect(readCalendarMode()).toBe('month')
  })
})
