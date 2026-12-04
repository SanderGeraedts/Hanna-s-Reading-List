import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'
import type { DartsPages } from './pages'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { dartsFinishes, dartsQuarters, nextQuarter, QUARTER_FROM } = await import('./pages')
const { play501 } = await import('./game')
const { callerLine, callerText } = await import('./caller')
const { dartsStats } = await import('./stats')
const { addDays } = await import('../insightsMore')

/** Quarter-mark checkouts (Hanna, 4 December 2026): passing 25/50/75 % of a book checks out a leg too. */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  pages: 1000,
  ...over,
})
const d = (n: number) => addDays(QUARTER_FROM, n)

describe('quarter marks', () => {
  it('gives the highest mark passed on a day, from QUARTER_FROM only', () => {
    const b = book('a', { readingLog: { [d(-1)]: 0.3, [d(0)]: 0.1, [d(1)]: 0.4 }, progress: 0.8 })
    // 30 % before the rule (no mark), 40 % on day 0 (nothing new), 80 % on day 1: 50 and 75 → 75
    expect(dartsQuarters([b]).map((f) => [f.day, f.quarter])).toEqual([[d(1), 75]])
  })

  it('never marks a finish day, a sleep read or a wish', () => {
    const books = [
      book('f', { readingLog: { [d(0)]: 1 }, finished: [d(0)], status: 'read', progress: 1 }),
      book('s', { sleepRead: true, readingLog: { [d(0)]: 0.6 } }),
      book('w', { wish: true, readingLog: { [d(0)]: 0.6 } }),
    ]
    expect(dartsQuarters(books)).toEqual([])
    expect(dartsFinishes(books).filter((f) => f.quarter)).toEqual([])
  })

  it('leaves out books under 500 pages', () => {
    expect(dartsQuarters([book('s', { pages: 499, readingLog: { [d(0)]: 0.6 } })])).toEqual([])
    expect(dartsQuarters([book('l', { pages: 500, readingLog: { [d(0)]: 0.6 } })]).map((f) => f.quarter)).toEqual([50])
    expect(nextQuarter([book('s', { pages: 300, progress: 0.1 })])).toBeNull()
  })

  it('starts again after a finish (a reread)', () => {
    const b = book('r', { readingLog: { [d(0)]: 0.9, [d(1)]: 0.1, [d(2)]: 0.3 }, finished: [d(1)], progress: 0.3 })
    expect(dartsQuarters([b]).map((f) => [f.day, f.quarter])).toEqual([
      [d(0), 75],
      [d(2), 25],
    ])
  })

  it('lifts the open read to the bookmark set by hand', () => {
    // the bookmark at 30 % with only today's 10 % logged: the read began at 20 %, so today passes 25 %
    const b = book('h', { readingLog: { [d(0)]: 0.1 }, progress: 0.3 })
    expect(dartsQuarters([b]).map((f) => f.quarter)).toEqual([25])
    const c = book('h', { readingLog: { [d(0)]: 0.1 }, progress: 0.55 })
    expect(dartsQuarters([c]).map((f) => f.quarter)).toEqual([50])
  })

  it('names the nearest next mark of the books she reads', () => {
    const books = [book('a', { progress: 0.6 }), book('b', { pages: 600, progress: 0.2 }), book('z', { status: 'want' })]
    expect(nextQuarter(books)).toMatchObject({ bookId: 'b', quarter: 25, page: 150, away: 30 })
    expect(nextQuarter([book('x', { progress: 0.8 })])).toBeNull()
  })
})

describe('a leg checked out at a quarter mark', () => {
  const by: DartsPages = {}
  for (let i = 0; i < 3; i++) by[d(i)] = { pages: 200, books: { a: 200 } }
  const quarter = { day: d(2), bookId: 'a', title: 'The Long One', pages: 1000, lastOfSeries: true, quarter: 50 as const }

  it('wins the leg once she is at or below 0, but no big fish or bullseye', () => {
    const g = play501(by, [quarter], { from: d(0), today: d(2) })
    const leg = g.legs[0]
    expect(leg.winner).toBe('her')
    expect(leg.checkout).toMatchObject({ bookId: 'a', quarter: 50 })
    expect(leg.moments.map((m) => m.kind)).not.toContain('big-fish')
    expect(leg.moments.map((m) => m.kind)).not.toContain('bullseye')
    const ev = g.events.find((e) => e.kind === 'leg-her')!
    expect(callerText(ev, 'Han', 'Worm')).toBe('Game shot, and the leg, to Han! Checked out at the halfway mark of The Long One!')
    // the biggest checkout book stays a finished one
    expect(dartsStats(g, by, d(0), d(2)).biggestBook).toBeNull()
  })

  it('does nothing above 0', () => {
    const g = play501(by, [{ ...quarter, day: d(1) }], { from: d(0), today: d(2) })
    expect(g.legs[0].winner).toBeUndefined()
    expect(callerLine(g, 'Han', 'Worm', d(2))).toBe('Han, you require a finished book or a quarter mark.')
  })

  it('prefers a finished book on the same day', () => {
    const done = { day: d(2), bookId: 'b', title: 'Short', pages: 180, lastOfSeries: false }
    const g = play501(by, [quarter, done], { from: d(0), today: d(2) })
    expect(g.legs[0].checkout).toMatchObject({ bookId: 'b' })
    expect(g.legs[0].checkout?.quarter).toBeUndefined()
    expect(g.legs[0].moments.map((m) => m.kind)).toContain('big-fish')
  })
})
