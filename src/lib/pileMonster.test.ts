import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  EMPTY_SCALE,
  EMPTY_SPINES,
  MIN_SCALE,
  daysSinceReading,
  monsterChange,
  monsterMood,
  monsterNow,
  monsterScale,
  monsterSpines,
  munchLine,
  pastel,
} from './pileMonster'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})

describe('monsterScale', () => {
  it('is tiny when empty, small with one book and grows smoothly to full size', () => {
    expect(monsterScale(0)).toBe(EMPTY_SCALE)
    expect(monsterScale(1)).toBe(MIN_SCALE)
    let last = monsterScale(1)
    for (let n = 2; n <= 40; n++) {
      const s = monsterScale(n)
      expect(s).toBeGreaterThan(last)
      last = s
    }
    expect(monsterScale(40)).toBe(1)
    expect(monsterScale(400)).toBe(1)
  })
})

describe('munchLine', () => {
  it('counts books to munch', () => {
    expect(munchLine(12)).toBe('12 books to munch')
    expect(munchLine(1)).toBe('1 book to munch')
    expect(munchLine(0)).toMatch(/empty/)
  })
})

describe('mood', () => {
  it('days since reading', () => {
    expect(daysSinceReading([], '2026-12-02')).toBeUndefined()
    expect(daysSinceReading(['2026-12-02', '2026-11-20'], '2026-12-02')).toBe(0)
    expect(daysSinceReading(['2026-11-28'], '2026-12-02')).toBe(4)
    expect(daysSinceReading(['2026-12-05'], '2026-12-02')).toBeUndefined()
  })
  it('only gets sleepy, a party when empty', () => {
    expect(monsterMood(0, 10)).toBe('party')
    expect(monsterMood(5, undefined)).toBe('awake')
    expect(monsterMood(5, 1)).toBe('awake')
    expect(monsterMood(5, 2)).toBe('drowsy')
    expect(monsterMood(5, 4)).toBe('sleepy')
  })
})

describe('monsterChange', () => {
  const now = { count: 4, finishes: 2, joins: 3 }
  it('plays nothing the first time, only remembers', () => {
    const c = monsterChange(undefined, now)
    expect(c.event).toBe('none')
    expect(c.seen).toEqual({ ...now, party: undefined })
  })
  it('munches after a finish from the pile, starting from the old size', () => {
    const c = monsterChange({ count: 5, finishes: 1, joins: 3 }, now)
    expect(c).toMatchObject({ event: 'munch', fromCount: 5 })
  })
  it('a finish wins over a join', () => {
    expect(monsterChange({ count: 4, finishes: 1, joins: 2 }, now).event).toBe('munch')
  })
  it('gulps when a book joined', () => {
    expect(monsterChange({ count: 3, finishes: 2, joins: 2 }, now)).toMatchObject({ event: 'gulp', fromCount: 3 })
  })
  it('nothing when nothing changed, or a book only went to Someday', () => {
    expect(monsterChange(now, now).event).toBe('none')
    expect(monsterChange({ ...now, count: 5 }, now)).toMatchObject({ event: 'none', fromCount: 4 })
  })
  it('the empty-pile party plays once, and again after the pile had books', () => {
    const empty = { count: 0, finishes: 3, joins: 3 }
    const first = monsterChange(now, empty)
    expect(first).toMatchObject({ event: 'munch', party: true })
    expect(monsterChange(first.seen, empty).party).toBe(false)
    const refilled = monsterChange(first.seen, { count: 1, finishes: 3, joins: 4 })
    expect(refilled.seen.party).toBeUndefined()
    expect(monsterChange(refilled.seen, { count: 0, finishes: 4, joins: 4 }).party).toBe(true)
  })
})

describe('from her books', () => {
  it('counts only the pile, never Someday', () => {
    const books = [
      book('a'),
      book('b', { someday: { since: '2026-12-02' }, pileFrom: undefined }),
      book('c', { status: 'read', finished: ['2026-12-02'], readingLog: { '2026-12-02': 10 } }),
    ]
    expect(monsterNow(books, '2026-12-02').count).toBe(1)
    expect(monsterNow(books, '2026-12-02').finishes).toBe(1)
  })
  it('spines are pastel pile colours, newest first; soft defaults when empty', () => {
    const books = [book('a', { color: '#000000', addedAt: 1 }), book('b', { color: '#ffffff', addedAt: 2 })]
    expect(monsterSpines(books)).toEqual(['#ffffff', pastel('#000000')])
    expect(monsterSpines([])).toBe(EMPTY_SPINES)
    expect(monsterSpines(Array.from({ length: 30 }, (_, i) => book(`x${i}`))).length).toBe(14)
  })
  it('pastel lightens and survives a bad colour', () => {
    expect(pastel('#000000', 0.5)).toBe('#808080')
    expect(pastel('#fff')).toBe('#ffffff')
    expect(pastel('nope')).toMatch(/^#[0-9a-f]{6}$/)
  })
})
