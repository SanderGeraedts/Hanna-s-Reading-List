import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import type { Darts } from './store'
import { setDartsDay } from './store'
import { encodeWindows } from './tournaments'
import { season } from './season'
import { checkoutOfTheDay } from './checkout'
import { matchProgramme, walkOnBook } from './programme'
import { addDaysIso } from './ical'

/** The match programme on a darts day (Hanna, 29 November). Made-up books only. */

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], status: 'want', addedAt: Date.parse('2026-01-01T12:00:00Z'), pileFrom: '2026-12-01', color: '#888888', ...over }) as Book
const log = (from: string, n: number, per: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [addDaysIso(from, i), per]))

describe('the walk-on book', () => {
  it('is the book she is reading now, the most recently read one; never a sleep read', () => {
    const books = [
      book('old', { status: 'reading', readingLog: { '2026-11-01': 0.1 } }),
      book('new', { status: 'reading', readingLog: { '2026-11-20': 0.1 } }),
      book('sleep', { status: 'reading', sleepRead: true, readingLog: { '2026-11-29': 0.1 } }),
      book('done', { status: 'read', readingLog: { '2026-11-30': 0.1 } }),
    ]
    expect(walkOnBook(books)?.id).toBe('new')
    expect(walkOnBook([book('w')])).toBeNull()
  })
})

describe('the programme', () => {
  const books = [book('r', { status: 'reading', pages: 3000, readingLog: log('2026-11-01', 60, 0.02) }), book('p', { genres: ['Fantasy'] })]

  it('is only there on a darts day', () => {
    const d: Darts = { k: '2026-11-01' }
    const s = season(books, d, '2026-12-02')
    expect(matchProgramme(s, books, '2026-12-02')).toBeNull()
  })

  it('a Players Championship night: the night, her opponent, the genre, the walk-on book and the checkout', () => {
    let d: Darts = { k: '2026-11-01' }
    for (const day of ['2026-11-26', '2026-12-03']) d = setDartsDay(d, day, true, '2026-11-20')
    const s = season(books, d, '2026-12-03')
    const p = matchProgramme(s, books, '2026-12-03')!
    expect(p.tournament).toBe('Players Championship')
    expect(p.round).toBe('Night 2')
    expect(p.opponent).toBeGreaterThanOrEqual(0)
    expect(p.genre).toBe('Fantasy')
    expect(p.walkOn?.id).toBe('r')
    expect(p.checkout).toBe(checkoutOfTheDay('2026-12-03').score)
  })

  it('a knock-out night: the tournament, the round and her opponent', () => {
    let d: Darts = { k: '2026-11-01', t: encodeWindows([{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]) }
    for (const day of ['2026-12-11', '2026-12-13', '2026-12-15', '2026-12-17', '2026-12-19']) d = setDartsDay(d, day, true, '2026-12-01')
    const s = season(books, d, '2026-12-11')
    const p = matchProgramme(s, books, '2026-12-11')!
    expect(p.tournament).toBe('World Championship')
    expect(p.round).toBe('Last 32')
    expect(p.opponent).not.toBeNull()
  })
})
