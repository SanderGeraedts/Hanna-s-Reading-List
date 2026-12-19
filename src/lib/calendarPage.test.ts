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

describe('the knitted month (T-0244)', () => {
  it('picks one mark a day, the highest in the Design order, and none on a plain day', async () => {
    const { dayMark, MARK_ORDER } = await import('./calendarPage')
    const all = {
      celebrations: [{ emoji: '🎂', name: 'Birthday' }, { emoji: '🎄', name: 'Christmas' }],
      concerts: [{ emoji: '🎼', name: 'Winter concert' }],
      out: true,
      planned: true,
      holiday: true,
      repaired: true,
      darts: true,
      tournament: 'Worlds',
      practised: true,
      note: true,
      sleep: true,
    }
    const field = (k: (typeof MARK_ORDER)[number]) => (k === 'celebration' ? 'celebrations' : k === 'concert' ? 'concerts' : k)
    const only = (k: (typeof MARK_ORDER)[number]) => ({ [field(k)]: all[field(k)] })
    expect(MARK_ORDER.map((k) => dayMark(only(k))?.symbol)).toEqual(['🎂', '🎼', 'out', '📅', '🧳', '🛡️', '✓', '🎯', '🎵', '✎', '🌙'])
    // each neighbouring pair: the higher wins
    for (let i = 0; i + 1 < MARK_ORDER.length; i++) {
      expect(dayMark({ ...only(MARK_ORDER[i]), ...only(MARK_ORDER[i + 1]) })?.kind).toBe(MARK_ORDER[i])
    }
    expect(dayMark(all)).toEqual({ kind: 'celebration', symbol: '🎂', label: 'Birthday' })
    expect(dayMark({})).toBeNull()
    expect(dayMark({ celebrations: [], concerts: [], tournament: '' })).toBeNull()
  })

  it('lists in the key only the marks that show, once each, in order', async () => {
    const { dayMark, marksShown } = await import('./calendarPage')
    const shown = marksShown([
      dayMark({ darts: true, practised: true }),
      dayMark({ planned: true, darts: true }),
      null,
      dayMark({ celebrations: [{ emoji: '🎂', name: 'Birthday' }], planned: true }),
      dayMark({ darts: true }),
    ])
    expect(shown.map((m) => `${m.symbol} ${m.label}`)).toEqual(['🎂 Birthday', '📅 planned to start', '✓ darts day'])
  })

  it('shades each day by how much she read, with the year view’s levels', async () => {
    const { monthLevels } = await import('./calendarPage')
    const shelf = [
      book('a', { pages: 100, readingLog: { '2026-12-01': 0.14, '2026-12-02': 0.15, '2026-12-03': 0.39, '2026-12-04': 0.4, '2026-12-05': 0.89, '2026-12-06': 0.9, '2026-11-30': 1 } }),
      // a minute of listening counts as a page
      book('l', { formats: ['storytel'], minutes: 100, readingLog: { '2026-12-07': 0.14, '2026-12-08': 0.9 } }),
    ]
    const levels = monthLevels(shelf, 2026, 12, new Set(['2026-12-10']))
    expect(Object.fromEntries(levels)).toEqual({
      '2026-12-01': 1,
      '2026-12-02': 2,
      '2026-12-03': 2,
      '2026-12-04': 3,
      '2026-12-05': 3,
      '2026-12-06': 4,
      '2026-12-07': 1,
      '2026-12-08': 4,
      // a kept day: read, the lowest level
      '2026-12-10': 1,
    })
    expect(levels.get('2026-12-09') ?? 0).toBe(0)
  })

  it('rounds the day’s pages before shading, as shares are saved to 4 decimals (tester, T-0244)', async () => {
    const { monthLevels } = await import('./calendarPage')
    // 40 of 300 is saved as 0.1333 (39.99 pages): still 40 pages, level 3
    expect(monthLevels([book('a', { pages: 300, readingLog: { '2026-12-05': 0.1333 } })], 2026, 12).get('2026-12-05')).toBe(3)
    // 15 of 151, 90 of 153 and 40 of 303, saved the same way
    const saved = (pages: number, read: number) => Math.round((read / pages) * 10000) / 10000
    expect(monthLevels([book('b', { pages: 151, readingLog: { '2026-12-06': saved(151, 15) } })], 2026, 12).get('2026-12-06')).toBe(2)
    expect(monthLevels([book('c', { pages: 153, readingLog: { '2026-12-07': saved(153, 90) } })], 2026, 12).get('2026-12-07')).toBe(4)
    expect(monthLevels([book('d', { pages: 303, readingLog: { '2026-12-08': saved(303, 40) } })], 2026, 12).get('2026-12-08')).toBe(3)
    // and the Year view agrees
    expect(yearLevels([book('a', { pages: 300, readingLog: { '2026-12-05': 0.1333 } })], 2026).get('2026-12-05')).toBe(3)
    // 14 pages stays a little
    expect(monthLevels([book('e', { pages: 300, readingLog: { '2026-12-09': saved(300, 14) } })], 2026, 12).get('2026-12-09')).toBe(1)
  })

  it('lists every other mark of a day in the panel, in order', async () => {
    const { dayPanelLines } = await import('./calendarPage')
    expect(dayPanelLines({ note: true, holiday: true, darts: true, tournament: 'Worlds', practised: true, repaired: true, kept: true })).toEqual([
      '🧳 Holiday',
      '🛡️ Repaired with a skip day',
      '✓ Darts day',
      '🎯 Worlds',
      '🎵 Practised',
      '✎ A note',
      '✓ You read (a book you removed)',
    ])
    expect(dayPanelLines({})).toEqual([])
  })
})

describe('the month card (T-0244)', () => {
  const now = '2026-12-19'

  it('counts books finished, pages, listening, reading days and the best day (earliest of a tie)', async () => {
    const { monthCard } = await import('./calendarPage')
    const shelf = [
      book('p', { pages: 200, finished: ['2026-11-05'], readingLog: { '2026-11-03': 0.5, '2026-11-05': 0.5 } }),
      book('l', { formats: ['storytel'], minutes: 350, readingLog: { '2026-11-04': 0.2 } }),
    ]
    const card = monthCard(shelf, 2026, 11, now, new Set(['2026-11-20']))
    expect(card).toMatchObject({ kind: 'full', finished: 1, pages: 200, minutes: 70, days: 4 })
    // 3 and 5 November both 100 pages: the 3rd, a Tuesday; 70 minutes are 40 pages
    expect(card!.kind === 'full' && card!.best).toEqual({ day: 3, weekday: 'Tue', pages: 100 })
  })

  it('leaves out the best day without pages, says so for an empty month, and has no card for a month to come', async () => {
    const { monthCard } = await import('./calendarPage')
    const keptOnly = monthCard([], 2026, 11, now, new Set(['2026-11-20']))
    expect(keptOnly).toMatchObject({ kind: 'full', days: 1 })
    expect(keptOnly!.kind === 'full' && keptOnly!.best).toBeUndefined()
    expect(monthCard([], 2026, 11, now)).toEqual({ kind: 'empty', text: 'Nothing read in November 2026.' })
    expect(monthCard([], 2026, 12, now)).toEqual({ kind: 'empty', text: 'Nothing read yet this month.' })
    expect(monthCard([], 2027, 1, now)).toBeNull()
  })

  it('picks one highlight, the first that applies', async () => {
    const { monthCard } = await import('./calendarPage')
    const hl = (shelf: Book[], month: number, completed: Array<{ name: string; day: string }> = []) => {
      const c = monthCard(shelf, 2026, month, now, undefined, completed)
      return c?.kind === 'full' ? c.highlight : undefined
    }
    const long = book('long', { title: 'Long', pages: 471, started: ['2026-12-03'], finished: ['2026-12-10'], readingLog: { '2026-12-10': 0.2 } })
    // 1. a series completed this month
    expect(hl([long], 12, [{ name: 'Wayward Children', day: '2026-12-10' }, { name: 'Old', day: '2026-11-02' }])).toEqual({ before: 'You finished the Wayward Children series.' })
    // 2. a record set this month: most pages in a day (94) before the longest book
    expect(hl([long], 12)).toEqual({ before: 'New record: most pages in a day, 94.' })
    // records count from 2 December 2026: in November, the longest book finished that month
    const nov = [
      book('a', { title: 'Short', pages: 120, finished: ['2026-11-04'], readingLog: { '2026-11-04': 0.5 } }),
      book('b', { title: 'Big', pages: 300, finished: ['2026-11-09'], readingLog: { '2026-11-09': 0.1 } }),
    ]
    const longest = hl(nov, 11)
    expect(longest).toMatchObject({ before: 'Longest book: ', after: ', 300 pages.' })
    expect(longest!.book!.id).toBe('b')
    // 4. a run of 5 or more reading days, when nothing was finished
    const run = Object.fromEntries(['01', '02', '03', '05', '06', '07', '08', '09', '10'].map((d) => [`2026-11-${d}`, 0.01]))
    expect(hl([book('r', { pages: 100, readingLog: run })], 11)).toEqual({ before: '6 days in a row.' })
    // 5. nothing: no line
    expect(hl([book('r', { pages: 100, readingLog: { '2026-11-01': 0.1, '2026-11-03': 0.1 } })], 11)).toBeUndefined()
  })

  it('says no streak record for a single day, and counts two days right (tester, T-0244)', async () => {
    const { monthCard } = await import('./calendarPage')
    const hl = (shelf: Book[]) => {
      const c = monthCard(shelf, 2026, 12, now)
      return c?.kind === 'full' ? c.highlight : undefined
    }
    const once = ['x', 'y', 'z'].map((id) => book(id, { readingLog: { '2026-12-05': 0.1 } }))
    expect(hl(once)).toBeUndefined()
    const twice = [book('x', { readingLog: { '2026-12-05': 0.1, '2026-12-06': 0.1 } })]
    expect(hl(twice)).toEqual({ before: 'New record: 2 days in a row.' })
  })
})
