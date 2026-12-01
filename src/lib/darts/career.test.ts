import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import type { Darts } from './store'
import { setDartsDay } from './store'
import { encodeWindows } from './tournaments'
import { season } from './season'
import { addDaysIso } from './ical'
import { REVIEW_DAYS, career, reviewSpan, seasonReview, seasonsOf } from './career'
import type { PuzzleLog } from './puzzleStats'

/** The season review and the career on the Darts tab (Hanna, 29 November). Made-up data only. */

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], status: 'want', addedAt: Date.parse('2026-01-01T12:00:00Z'), color: '#888888', ...over }) as Book
const log = (from: string, n: number, per: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [addDaysIso(from, i), per]))

const worlds = { code: 'w', start: '2026-12-11', end: '2027-01-03' }

describe('seasons', () => {
  it('end after each Worlds; the next starts the day after', () => {
    expect(seasonsOf([worlds], '2026-11-01', '2027-02-01')).toEqual([
      { start: '2026-11-01', end: '2027-01-03' },
      { start: '2027-01-04', end: null },
    ])
    expect(seasonsOf([], '2026-11-01', '2027-02-01')).toEqual([{ start: '2026-11-01', end: null }])
  })

  it(`the review shows once a season has ended, for ${REVIEW_DAYS} days`, () => {
    expect(reviewSpan([worlds], '2026-11-01', '2026-12-20')).toBeNull()
    expect(reviewSpan([worlds], '2026-11-01', '2027-01-04')).toEqual({ start: '2026-11-01', end: '2027-01-03' })
    expect(reviewSpan([worlds], '2026-11-01', addDaysIso('2027-01-03', REVIEW_DAYS + 1))).toBeNull()
    expect(reviewSpan([worlds], undefined, '2027-01-04')).toBeNull()
  })
})

describe('the season review and the career', () => {
  const books = [book('r', { status: 'reading', pages: 6000, readingLog: log('2026-11-01', 80, 0.01) })]
  let d: Darts = { k: '2026-11-01', t: encodeWindows([worlds]) }
  const nights = ['2026-11-19', '2026-11-26', '2026-12-11', '2026-12-13', '2026-12-15', '2026-12-17', '2026-12-19', '2027-01-03']
  for (const day of nights) d = setDartsDay(d, day, true, '2026-11-10')
  const today = '2027-01-10'
  const s = season(books, d, today)
  const puzzles: PuzzleLog = { '2026-11-20': 'n', '2026-12-01': 'h', '2026-12-02': 'x', '2027-01-05': 'n' }

  it('adds up the season that ended: matches, trophies, places, The Bookworm and the puzzles', () => {
    const r = seasonReview(s, puzzles, { start: '2026-11-01', end: '2027-01-03' }, today)
    expect(r.name).toBe('2026/27')
    // the two Players Championship nights and at least her first Worlds match
    expect(r.played).toBeGreaterThanOrEqual(3)
    expect(r.won).toBeLessThanOrEqual(r.played)
    expect(r.pcPlace).toBeGreaterThan(0)
    expect(r.puzzles).toBe(2)
    expect(r.trophies).toBe(r.titles.length + r.worm.you)
  })

  it('the career counts every season, the puzzle record and both head-to-heads', () => {
    const c = career(s, puzzles, '2026-11-01', today, 12)
    expect(c.seasons).toBe(2)
    expect(c.bestRuns.some((x) => x.startsWith('Worlds 2027: '))).toBe(true)
    expect(c.highestPlace).toBeLessThanOrEqual(12)
    expect(c.puzzles).toEqual({ solved: 3, noHint: 2, bestRun: 1 })
    expect(c.checkouts.you).toBe(3)
    expect(c.nineDarters).toBeGreaterThanOrEqual(0)
  })
})
