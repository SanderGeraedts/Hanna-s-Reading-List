import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { MONTH_THEMES, THEME_TARGET, fitsTheme, monthStamp, stampsDone, themeOf, yearOfMonths } from './monthThemes'
import { challengeFor } from './monthChallenge'

/** The month's theme and the year of months (Hanna, 29 November 2026). */

const book = (id: string, day: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#888888',
  status: 'read',
  readCount: 1,
  addedAt: 0,
  finished: [day],
  ...extra,
})

describe('month themes', () => {
  it('has twelve, following the seasons: cosy mystery in November, wintry in December, beach in July', () => {
    expect(MONTH_THEMES).toHaveLength(12)
    expect(themeOf(11).name).toBe('Cosy mystery')
    expect(themeOf(12).season).toBe('winter')
    expect(themeOf(7).name).toBe('Beach read')
    expect(themeOf(4).season).toBe('spring')
  })

  it('fits by genre or trope, or by a season she gave the book herself', () => {
    expect(fitsTheme(book('a', '2026-11-02', { genres: ['Cozy Mystery'] }), themeOf(11))).toBe(true)
    expect(fitsTheme(book('b', '2026-11-02', { genres: ['Science fiction'] }), themeOf(11))).toBe(false)
    expect(fitsTheme(book('c', '2026-11-02', { seasons: ['autumn'] }), themeOf(11))).toBe(true)
  })
})

describe('the month stamp', () => {
  const cosy = (id: string, day: string, extra: Partial<Book> = {}) => book(id, day, { genres: ['Mystery'], ...extra })

  it(`needs ${THEME_TARGET} fitting books finished in the month`, () => {
    const one = monthStamp([cosy('a', '2026-11-03')], '2026-11', [], '2026-11-20')
    expect(one).toMatchObject({ done: 1, stamped: false, current: true })
    const two = monthStamp([cosy('a', '2026-11-03'), cosy('b', '2026-11-12'), cosy('c', '2026-11-15')], '2026-11', [], '2026-11-20')
    expect(two).toMatchObject({ done: 2, stamped: true, on: '2026-11-12' })
    expect(two.books.map((b) => b.id)).toEqual(['a', 'b', 'c'])
  })

  it('never counts a sleep read or a finish in another month', () => {
    const list = [cosy('s', '2026-11-03', { sleepRead: true }), cosy('o', '2026-10-30'), cosy('a', '2026-11-04')]
    expect(monthStamp(list, '2026-11', [], '2026-11-30')).toMatchObject({ done: 1, stamped: false })
  })

  it('is earned by her own book for the month too, also finished early', () => {
    const own = book('own', '2026-11-25', { challengeMonth: '2026-11', genres: ['Science fiction'] })
    const picks = [(y: number) => challengeFor([own], y)]
    expect(monthStamp([own], '2026-11', picks, '2026-11-26')).toMatchObject({ ownDone: true, stamped: true, on: '2026-11-25' })
    const early = book('early', '2026-10-01', { challengeMonth: '2026-11' })
    expect(monthStamp([early], '2026-11', [(y) => challengeFor([early], y)], '2026-11-02')).toMatchObject({ stamped: true, on: '2026-11-01' })
    // finished after the month: no stamp
    const late = book('late', '2026-12-02', { challengeMonth: '2026-11' })
    expect(monthStamp([late], '2026-11', [(y) => challengeFor([late], y)], '2026-12-05').stamped).toBe(false)
  })

  it('makes a year of twelve, past, current and future', () => {
    const year = yearOfMonths([cosy('a', '2026-11-01'), cosy('b', '2026-11-02')], 2026, [], '2026-12-02')
    expect(year).toHaveLength(12)
    expect(stampsDone(year)).toBe(1)
    expect(year[10]).toMatchObject({ month: '2026-11', stamped: true, past: true })
    expect(year[11]).toMatchObject({ current: true, stamped: false })
    expect(yearOfMonths([], 2027, [], '2026-12-02').every((m) => m.future)).toBe(true)
  })
})

describe('badges from the year of months and the world map', () => {
  it('gives A year of months for all twelve stamps', async () => {
    const { badges } = await import('./badges')
    const shelf = Array.from({ length: 12 }, (_, i) => {
      const m = String(i + 1).padStart(2, '0')
      return [book(`a${m}`, `2026-${m}-03`, { seasons: [themeOf(i + 1).season] }), book(`b${m}`, `2026-${m}-04`, { seasons: [themeOf(i + 1).season] })]
    }).flat()
    const all = badges(shelf, '2027-01-02')
    expect(all.find((b) => b.id === 'month-stamps')).toMatchObject({ earned: true, on: '2026-12-04' })
    const eleven = badges(shelf.filter((b) => !b.id.endsWith('12')), '2027-01-02')
    expect(eleven.find((b) => b.id === 'month-stamps')?.earned).toBe(false)
  })

  it('has a country badge at every 10 countries up to 50', async () => {
    const { badges } = await import('./badges')
    const ids = badges([], '2026-12-02').map((b) => b.id)
    for (const n of [10, 20, 30, 40, 50]) expect(ids).toContain(`countries-${n}`)
  })
})
