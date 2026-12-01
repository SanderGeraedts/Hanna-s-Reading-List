import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Book } from './library'
import type { OwnChallenge } from './ownChallenges'
import type { Treat } from './extras'
import { treatStart } from './extras'
import { earnedNow, treatEarned, treatEarning, treatState, treatWhat, wishlistTreats } from './treats'

/** Treat yourself (T-0139, D-0107): what her books earn. */

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-28T12:00:00'))
})
afterAll(() => vi.useRealTimers())

const at = (day: string) => new Date(`${day}T12:00:00`).getTime()
/** a treat made on that day (its id carries the moment) */
const made = (day: string) => `t${at(day).toString(36)}abcd`

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#335577',
  status: 'read',
  addedAt: at('2026-01-01'),
  finished: ['2026-11-10'],
  ...extra,
})

const ON = at('2026-11-01')
const x3 = { treatEvery: 3, treatsFrom: ON }

describe('a wishlist book every N books', () => {
  it('is off until she turns it on', () => {
    expect(wishlistTreats([book('a')], {})).toMatchObject({ on: false, waiting: 0 })
  })

  it('three first reads after turning it on unlock one', () => {
    const books = [book('a'), book('b', { finished: ['2026-11-12'] }), book('c', { finished: ['2026-11-15'] })]
    expect(wishlistTreats(books, x3)).toEqual({ on: true, every: 3, progress: 0, waiting: 1, unlocked: 1, lastUnlock: '2026-11-15' })
    expect(wishlistTreats(books.slice(0, 2), x3)).toMatchObject({ progress: 2, waiting: 0 })
  })

  it('a re-read, a sleep read and a finish before it was turned on count for nothing', () => {
    const books = [
      book('a'),
      book('b', { finished: ['2026-11-12'] }),
      // a re-read: first read long ago
      book('re', { finished: ['2025-03-01', '2026-11-15'], readCount: 2 }),
      // a re-read whose first read has no day
      book('re2', { finished: ['2026-11-16'], readCount: 2 }),
      book('sleep', { finished: ['2026-11-17'], sleepRead: true }),
      book('before', { finished: ['2026-10-20'] }),
    ]
    expect(wishlistTreats(books, x3)).toMatchObject({ progress: 2, waiting: 0, unlocked: 0 })
  })

  it('a wish bought after it was turned on uses one', () => {
    const books = [
      book('a'),
      book('b', { finished: ['2026-11-12'] }),
      book('c', { finished: ['2026-11-15'] }),
      book('bought', { status: 'want', finished: undefined, wasWished: true, addedAt: at('2026-11-20') }),
    ]
    expect(wishlistTreats(books, x3)).toMatchObject({ waiting: 0, unlocked: 1 })
  })

  it('a wish bought while none is waiting does not use up the next one, and never goes below 0', () => {
    const books = [
      book('early', { status: 'want', finished: undefined, wasWished: true, addedAt: at('2026-11-05') }),
      book('a'),
      book('b', { finished: ['2026-11-12'] }),
      book('c', { finished: ['2026-11-15'] }),
      // bought before it was turned on: nothing
      book('old', { status: 'want', finished: undefined, wasWished: true, addedAt: at('2026-10-05') }),
    ]
    expect(wishlistTreats(books, x3)).toMatchObject({ waiting: 1, unlocked: 1 })
  })

  it('wishes on the list are not books she read', () => {
    expect(wishlistTreats([book('a'), book('b'), book('w', { wish: true })], x3)).toMatchObject({ progress: 2 })
  })
})

const ctx = (challenges: OwnChallenge[] = [], goals: Record<number, number> = {}) => ({ challenges, goals, today: '2026-11-28' })
const treat = (on: Treat['on'], value?: Treat['value'], day = '2026-11-01', had?: number): Treat => ({
  id: made(day),
  text: 'Spa day',
  on,
  ...(value !== undefined && { value }),
  ...(had !== undefined && { had }),
})

describe('her own treats', () => {
  const tog = (n: number, extra: Partial<Book> = {}) =>
    book(`tog${n}`, { title: `Book ${n} (Throne of Glass, #${n})`, finished: [`2026-11-1${n}`], ...extra })
  const acotar = (n: number, extra: Partial<Book> = {}) =>
    book(`ac${n}`, { title: `Part ${n} (ACOTAR, #${n})`, finished: [`2026-11-2${n}`], ...extra })

  it('reads the moment a treat was made from its id', () => {
    expect(treatStart({ id: made('2026-11-01') })).toBe(at('2026-11-01'))
    expect(treatStart({ id: 'nonsense' })).toBe(Infinity)
  })

  it('any series: two series finished give 2; one not finished gives nothing', () => {
    const books = [tog(1), tog(2), acotar(1), acotar(2), book('x', { title: 'Lone (Other, #1)' }), book('y', { title: 'Lone 2 (Other, #2)', status: 'want', finished: undefined })]
    expect(treatEarned(treat('series'), books, ctx())).toBe(2)
  })

  it('a specific series counts only that one', () => {
    const books = [tog(1), tog(2), acotar(1), acotar(2)]
    expect(treatEarned(treat('series', 'throne of glass'), books, ctx())).toBe(1)
    expect(treatWhat(treat('series', 'throne of glass'), books, [])).toBe('Finish Throne of Glass')
  })

  it('a series finished before the treat was made, or a sleep series, does not count', () => {
    const books = [tog(1), tog(2)]
    expect(treatEarned(treat('series', undefined, '2026-11-20'), books, ctx())).toBe(0)
    expect(treatEarned(treat('series'), [tog(1, { sleepRead: true }), tog(2)], ctx())).toBe(0)
  })

  it('a streak: the days in a row since it was made, a sleep read moving is no reading day', () => {
    const log = (from: number, to: number) =>
      Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`2026-11-${String(from + i).padStart(2, '0')}`, 0.01]))
    const reading = book('r', { status: 'reading', finished: undefined, readingLog: log(2, 8) })
    expect(treatEarned(treat('streak', 7), [reading], ctx())).toBe(1)
    expect(treatEarned(treat('streak', 3), [reading], ctx())).toBe(2)
    // the current run: up to today
    const now = book('n', { status: 'reading', finished: undefined, readingLog: log(20, 28) })
    expect(treatState(treat('streak', 30), [now], ctx()).progress).toEqual({ done: 9, of: 30 })
    const sleepy = book('s', { status: 'reading', finished: undefined, sleepRead: true, readingLog: log(2, 8) })
    expect(treatEarned(treat('streak', 7), [sleepy], ctx())).toBe(0)
    // days before the treat was made don't count
    expect(treatEarned(treat('streak', 7, '2026-11-05'), [reading], ctx())).toBe(0)
  })

  it('a book: each finish since it was made, never a sleep read', () => {
    const babel = book('babel', { title: 'Babel', finished: ['2026-11-03', '2026-11-20'], readCount: 2 })
    expect(treatEarned(treat('book', 'babel'), [babel], ctx())).toBe(2)
    expect(treatEarned(treat('book', 'babel', '2026-11-10'), [babel], ctx())).toBe(1)
    expect(treatEarned(treat('book', 'babel'), [{ ...babel, sleepRead: true }], ctx())).toBe(0)
    expect(treatWhat(treat('book', 'babel'), [babel], [])).toBe('Finish Babel')
  })

  it('a challenge: once it is finished after the treat was made; deleted, it has ended', () => {
    const c: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 2, year: 2026, rule: 'any' }
    const books = [book('a'), book('b', { finished: ['2026-11-12'] })]
    expect(treatEarned(treat('challenge', 'c1'), books, ctx([c]))).toBe(1)
    expect(treatEarned(treat('challenge', 'c1'), books.slice(0, 1), ctx([c]))).toBe(0)
    expect(treatState(treat('challenge', 'c1'), books.slice(0, 1), ctx([c])).progress).toEqual({ done: 1, of: 2 })
    // a sleep read doesn't count toward it
    expect(treatEarned(treat('challenge', 'c1'), [book('a'), book('b', { sleepRead: true })], ctx([c]))).toBe(0)
    expect(treatState(treat('challenge', 'c1'), books, ctx([])).ended).toBe(true)
    expect(treatWhat(treat('challenge', 'c1'), books, [c])).toBe('Finish Fantasy year')
    // removed: the name kept on the treat, or plainly that it is gone (1 Dec 2026)
    expect(treatWhat({ ...treat('challenge', 'c1'), label: 'Fantasy year' }, books, [])).toBe('Finish Fantasy year (removed)')
    expect(treatWhat(treat('challenge', 'c1'), books, [])).toBe('A challenge you removed')
  })

  it('the year goal: once reached after it was made, sleep reads aside; no goal set says so', () => {
    const books = [book('a'), book('b', { finished: ['2026-11-12'] }), book('z', { finished: ['2026-11-13'], sleepRead: true })]
    expect(treatEarned(treat('goal', 2026), books, ctx([], { 2026: 2 }))).toBe(1)
    expect(treatEarned(treat('goal', 2026), books, ctx([], { 2026: 3 }))).toBe(0)
    expect(treatState(treat('goal', 2026), books, ctx([], { 2026: 3 })).progress).toEqual({ done: 2, of: 3 })
    expect(treatState(treat('goal', 2026), books, ctx()).noGoal).toBe(true)
    // reached before the treat was made
    expect(treatEarned(treat('goal', 2026, '2026-11-20'), books, ctx([], { 2026: 2 }))).toBe(0)
  })

  it('waiting is earned minus had, never below 0', () => {
    const books = [tog(1), tog(2), acotar(1), acotar(2)]
    expect(treatState(treat('series', undefined, '2026-11-01', 1), books, ctx())).toMatchObject({ earned: 2, had: 1, waiting: 1 })
    expect(treatState(treat('series', undefined, '2026-11-01', 5), books, ctx())).toMatchObject({ waiting: 0 })
  })
})

describe('what waits in Waiting for you', () => {
  it('oldest earned first: a treat earned before the wishlist book comes before it', () => {
    const books = [
      book('a', { finished: ['2026-11-03'] }),
      book('b', { finished: ['2026-11-12'] }),
      book('c', { finished: ['2026-11-15'] }),
    ]
    const early: Treat = { id: made('2026-11-01'), text: 'Cake', on: 'book', value: 'a' }
    const lines = earnedNow(books, { ...x3, treats: [early] }, ctx())
    expect(lines.map((l) => l.treat?.text ?? 'wishlist')).toEqual(['Cake', 'wishlist'])
    expect(lines.map((l) => l.day)).toEqual(['2026-11-03', '2026-11-15'])
  })

  it('knows the day a streak and a series were last earned', () => {
    const log = Object.fromEntries(['2026-11-02', '2026-11-03', '2026-11-04'].map((d) => [d, 0.01]))
    const r = book('r', { status: 'reading', finished: undefined, readingLog: log })
    expect(treatEarning(treat('streak', 3), [r], ctx())).toEqual({ n: 1, last: '2026-11-04' })
    const s1 = book('s1', { title: 'One (Saga, #1)', finished: ['2026-11-05'] })
    const s2 = book('s2', { title: 'Two (Saga, #2)', finished: ['2026-11-09'] })
    expect(treatEarning(treat('series'), [s1, s2], ctx())).toEqual({ n: 1, last: '2026-11-09' })
  })
})
