import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { badges } from '../badges'
import { dartsBadges } from './dartsBadges'
import type { Darts } from './store'
import { setDartsDay } from './store'
import { encodeWindows } from './tournaments'
import { addDaysIso } from './ical'

/** Darts badges inside the app's badges (Hanna, 29 November), all worked out, nothing saved. */

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], status: 'read', addedAt: Date.parse('2026-01-01T12:00:00Z'), color: '#888888', ...over }) as Book

// a 900-page book: 108 pages on the first day (a 180), then 54 a day; finished on day 9 (a nine-darter, a big fish)
const log: Record<string, number> = { '2026-11-01': 0.12 }
for (let i = 1; i < 9; i++) log[addDaysIso('2026-11-01', i)] = 0.06
const big = book('big', { pages: 900, readingLog: log, finished: ['2026-11-09'] })

// ten pile books (on the shelf since January) finished during a Grand Prix window
const gp = { code: 'g', start: '2026-09-01', end: '2026-09-16' }
const pileBooks = Array.from({ length: 10 }, (_, i) => book(`p${i}`, { pages: 50, readingLog: { [addDaysIso('2026-09-01', i)]: 1 }, finished: [addDaysIso('2026-09-01', i)] }))

function settings(): Darts {
  let d: Darts = { k: '2026-11-01', t: encodeWindows([gp]), m: 12 }
  for (let i = 0; i < 16; i++) d = setDartsDay(d, addDaysIso(gp.start, i), true, addDaysIso(gp.start, i))
  return d
}

describe('darts badges', () => {
  const books = [big, ...pileBooks]
  const today = '2026-11-20'

  it('none before the kick-off', () => {
    expect(dartsBadges(books, undefined, today)).toEqual([])
    expect(dartsBadges(books, { k: '2026-12-01' }, today)).toEqual([])
  })

  it('first leg, first 180, nine-darter, top 16, pile clearer and the big fish, from her pages and finishes', () => {
    const got = dartsBadges(books, settings(), today)
    const earned = got.filter((b) => b.earned).map((b) => b.id)
    expect(earned).toEqual(expect.arrayContaining(['darts-first-leg', 'darts-first-180', 'darts-nine-darter', 'darts-top-16', 'darts-pile-10', 'darts-big-fish']))
    expect(got.find((b) => b.id === 'darts-first-180')?.on).toBe('2026-11-01')
    expect(got.find((b) => b.id === 'darts-pile-10')?.on).toBe('2026-09-10')
    expect(earned).not.toContain('darts-every-title')
    expect(earned).not.toContain('darts-worlds')
  })

  it('the big ones show how far along she is; the secret ones are hidden with a riddle', () => {
    const got = dartsBadges(books, settings(), today)
    expect(got.find((b) => b.id === 'darts-every-title')?.progress?.goal).toBe(10)
    expect(got.find((b) => b.id === 'darts-every-rival')?.progress?.goal).toBe(63)
    const worlds = got.find((b) => b.id === 'darts-worlds')!
    expect(worlds.secret).toBe(true)
    expect(worlds.riddle).toBeTruthy()
    expect(got.filter((b) => b.secret)).toHaveLength(3)
  })

  it('a skipped tournament clears no pile books', () => {
    const got = dartsBadges(books, settings(), today, { 'g:2026-09-01': 'skip' })
    expect(got.find((b) => b.id === 'darts-pile-10')?.earned).toBe(false)
  })

  it('a pile book only counts when it waited on the shelf first, and a sleep read never', () => {
    const fresh = pileBooks.map((b) => ({ ...b, addedAt: Date.parse('2026-08-25T12:00:00Z') }))
    expect(dartsBadges([big, ...fresh], settings(), today).find((b) => b.id === 'darts-pile-10')?.earned).toBe(false)
    const sleepy = pileBooks.map((b) => ({ ...b, sleepRead: true }))
    expect(dartsBadges([big, ...sleepy], settings(), today).find((b) => b.id === 'darts-pile-10')?.earned).toBe(false)
  })

  it('join the app\'s badges, with a medal rim', () => {
    const all = badges(books, today, { darts: settings() })
    const leg = all.find((b) => b.id === 'darts-first-leg')!
    expect(leg.earned).toBe(true)
    expect(leg.tier).toBe('gold')
    expect(badges(books, today).some((b) => b.id.startsWith('darts-'))).toBe(false)
  })
})
