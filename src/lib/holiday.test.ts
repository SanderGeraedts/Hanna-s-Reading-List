import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const h = await import('./holiday')
const { cleanHoliday, HOLIDAY_BUDGET } = await import('./holidayStore')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone Else'],
  color: '#888888',
  status: 'want',
  addedAt: 0, pileFrom: '2026-12-01',
  ...extra,
})
const read = (id: string, day: string, extra: Partial<Book> = {}) => book(id, { status: 'read', readCount: 1, finished: [day], ...extra })

describe('holiday dates', () => {
  const hol = { f: '2026-12-10', t: '2026-12-19' }

  it('switches on and off by itself', () => {
    expect(h.holidayPhase(undefined, '2026-12-01')).toBe('none')
    expect(h.holidayPhase(hol, '2026-12-09')).toBe('upcoming')
    expect(h.holidayPhase(hol, '2026-12-10')).toBe('on')
    expect(h.holidayPhase(hol, '2026-12-19')).toBe('on')
    expect(h.holidayPhase(hol, '2026-12-20')).toBe('over')
  })

  it('can be ended early, and then counts up to the day before', () => {
    const ended = h.endHoliday(hol, '2026-12-14')
    expect(ended.e).toBe('2026-12-14')
    expect(h.holidayPhase(ended, '2026-12-14')).toBe('over')
    expect(h.holidayPhase(ended, '2026-12-13')).toBe('on')
    expect(h.lastHolidayDay(ended)).toBe('2026-12-13')
    // ending one that isn't on changes nothing
    expect(h.endHoliday(hol, '2026-12-01')).toBe(hol)
  })

  it('new dates keep her packed books and badges, and her goal only for the same start', () => {
    const before = { ...hol, g: 4, p: ['a'], w: ['2026-07-01'], e: '2026-12-12' }
    expect(h.setHolidayDates(before, '2026-12-10', '2026-12-22')).toEqual({ w: ['2026-07-01'], f: '2026-12-10', t: '2026-12-22', g: 4, p: ['a'] })
    expect(h.setHolidayDates(before, '2027-01-02', '2027-01-05')).toEqual({ w: ['2026-07-01'], f: '2027-01-02', t: '2027-01-05', p: ['a'] })
    expect(h.setHolidayDates(before, '2026-12-10', '2026-12-01')).toBeNull()
    expect(h.setHolidayDates(before, '2026-12-01', '2027-03-01')).toBeNull()
    expect(h.clearHoliday(before)).toEqual({ w: ['2026-07-01'] })
    expect(h.clearHoliday(hol)).toBeUndefined()
  })
})

describe('holiday goal', () => {
  it('is suggested from her pace: about 3 books for 10 days at a book every 5 days', () => {
    // 73 books in the last year: one every 5 days
    const books = Array.from({ length: 73 }, (_, i) => read(`b${i}`, new Date(Date.UTC(2026, 10, 30) - i * 5 * 86_400_000).toISOString().slice(0, 10)))
    expect(h.suggestedGoal(books, 10, '2026-11-30')).toBe(3)
  })

  it('without finished books: one for every 5 days, at least 1', () => {
    expect(h.suggestedGoal([], 10, '2026-11-30')).toBe(2)
    expect(h.suggestedGoal([], 2, '2026-11-30')).toBe(1)
  })

  it('her own goal wins, and the books she finished on holiday count (not sleep reads, not before)', () => {
    const hol = { f: '2026-12-10', t: '2026-12-19', g: 2 }
    const books = [
      read('a', '2026-12-09'),
      read('b', '2026-12-11'),
      read('s', '2026-12-12', { sleepRead: true }),
      read('c', '2026-12-15'),
    ]
    expect(h.holidayGoal(hol, books, '2026-12-16')).toBe(2)
    expect(h.holidayFinished(hol, books, '2026-12-16').map((b) => b.id)).toEqual(['b', 'c'])
    expect(h.goalReachedOn(hol, books, '2026-12-16')).toBe('2026-12-15')
    expect(h.goalReachedOn(hol, books, '2026-12-14')).toBeNull()
    expect(h.holidayProgressLine(hol, books, '2026-12-12')).toBe('🏖️ Holiday · 1 of 2 books')
    expect(h.holidayProgressLine(hol, books, '2026-12-16')).toBe('🏖️ Holiday goal reached: 2 books!')
  })

  it('reaching it keeps the beach badge, once per holiday', () => {
    const hol = { f: '2026-12-10', t: '2026-12-19', g: 1 }
    const books = [read('b', '2026-12-11')]
    const won = h.withBeachWon(hol, books, '2026-12-12')
    expect(won?.w).toEqual(['2026-12-10'])
    expect(h.withBeachWon(won!, books, '2026-12-12')).toBeNull()
    expect(h.firstBeachDay(hol, books, '2026-12-12')).toBe('2026-12-11')
    expect(h.firstBeachDay({ w: ['2026-07-01'] }, books)).toBe('2026-07-01')
    expect(h.firstBeachDay(undefined, books)).toBeUndefined()
  })
})

describe('pack your books', () => {
  it('suggests pile books by the read-next rules, travel-friendly ones first', () => {
    const books = [
      book('heavy', { pages: 700 }),
      book('light', { pages: 200 }),
      book('ebook', { pages: 500, formats: ['ebook'] }),
      book('story', { formats: ['storytel'], minutes: 600 }),
      book('sleep', { pages: 100, sleepRead: true }),
      book('wish', { pages: 100, wish: true }),
      read('p1', '2026-01-01', { title: 'Percy Jackson, Teil 1: Titel 1', authors: ['Rick Riordan'], pages: 400 }),
      book('p2', { title: 'Percy Jackson, Teil 2: Titel 2', authors: ['Rick Riordan'], pages: 400 }),
      book('p3', { title: 'Percy Jackson, Teil 3: Titel 3', authors: ['Rick Riordan'], pages: 100 }),
    ]
    const picks = h.packSuggestions(books, '2026-11-30')
    const ids = picks.map((p) => p.book.id)
    expect(ids).not.toContain('sleep')
    expect(ids).not.toContain('wish')
    expect(ids).not.toContain('p3') // never book 3 before book 2
    expect(ids.at(-1)).toBe('heavy')
    expect(picks.find((p) => p.book.id === 'p2')?.why).toContain('next in the series')
    expect(picks.find((p) => p.book.id === 'story')?.why).toContain('Storytel')
    expect(picks.find((p) => p.book.id === 'light')?.why).toContain('light read')
    expect(picks.find((p) => p.book.id === 'ebook')?.why).toContain('e-book')
  })

  it('ticked books become her holiday reads', () => {
    const books = [book('a'), book('b')]
    let hol: { f?: string; t?: string; p?: string[] } = { f: '2026-12-10', t: '2026-12-19' }
    hol = h.togglePacked(hol, 'b')
    hol = h.togglePacked(hol, 'a')
    hol = h.togglePacked(hol, 'gone')
    expect(h.holidayReads(hol, books).map((b) => b.id)).toEqual(['b', 'a'])
    hol = h.togglePacked(hol, 'b')
    expect(hol.p).toEqual(['a', 'gone'])
  })
})

describe('saved holiday settings', () => {
  it('keeps only what makes sense', () => {
    expect(cleanHoliday(null)).toBeUndefined()
    expect(cleanHoliday({ f: '2026-12-10', t: '2026-12-01' })).toBeUndefined()
    expect(cleanHoliday({ f: '2026-12-10', t: '2026-12-19', g: 0, p: ['a', 'a', 5], e: '2027-01-01', x: 1 })).toEqual({
      f: '2026-12-10',
      t: '2026-12-19',
      p: ['a'],
    })
    expect(cleanHoliday({ w: ['2026-07-01', 'x'] })).toEqual({ w: ['2026-07-01'] })
  })

  it('stays within its budget', () => {
    const p = Array.from({ length: 30 }, (_, i) => `${'x'.repeat(60)}${i}`)
    const clean = cleanHoliday({ f: '2026-12-10', t: '2026-12-19', p, w: Array.from({ length: 30 }, (_, i) => `2020-01-${String(i + 1).padStart(2, '0')}`) })!
    expect(new TextEncoder().encode(JSON.stringify(clean)).length).toBeLessThanOrEqual(HOLIDAY_BUDGET)
    expect(clean.w).toHaveLength(20)
  })
})
