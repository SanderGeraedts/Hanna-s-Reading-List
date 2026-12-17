import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { hasWeekCompare, weekCompare, weekLine } from './weekCompare'

/** Week compare on the Stats page (Hanna, 3 December 2026, TODO LIST part 2, item 9). */

let n = 0
const book = (extra: Partial<Book> = {}) => ({ id: `b${n++}`, title: 'T', authors: ['Ann'], color: '#333', status: 'reading', addedAt: 1, ...extra }) as Book

// Thursday 3 December 2026: this week runs from Monday 30 November; last week from 23 to 29 November
const TODAY = '2026-12-03'

describe('this week against last week', () => {
  it('compares this week so far with last week up to the same weekday, and gives last week in full', () => {
    const paper = book({ pages: 100, readingLog: { '2026-11-30': 0.2, '2026-12-03': 0.1, '2026-11-24': 0.1, '2026-11-26': 0.05, '2026-11-28': 0.5 } })
    const audio = book({ minutes: 600, format: 'audiobook', readingLog: { '2026-12-01': 0.1, '2026-11-29': 0.2 } })
    const c = weekCompare([paper, audio], TODAY)
    expect(c.from).toBe('2026-11-30')
    expect(c.weekday).toBe('Thursday')
    expect(c.now).toEqual({ pages: 30, minutes: 60 })
    // last week up to Thursday 26 November: 10 + 5 pages; Saturday and Sunday are not in it yet
    expect(c.lastSoFar).toEqual({ pages: 15, minutes: 0 })
    expect(c.lastFull).toEqual({ pages: 65, minutes: 120 })
    expect(hasWeekCompare(c)).toBe(true)
  })

  it('starts the week on Monday: on a Monday this week is just today', () => {
    const b = book({ pages: 100, readingLog: { '2026-11-30': 0.1, '2026-11-29': 0.3, '2026-11-23': 0.2 } })
    const c = weekCompare([b], '2026-11-30')
    expect(c.weekday).toBe('Monday')
    expect(c.now.pages).toBe(10)
    expect(c.lastSoFar.pages).toBe(20)
    expect(c.lastFull.pages).toBe(50)
  })

  it('leaves sleep reads out of pages and minutes, like the other stats', () => {
    const sleep = book({ pages: 100, sleepRead: true, readingLog: { '2026-12-01': 0.5, '2026-11-24': 0.5 } })
    const c = weekCompare([sleep], TODAY)
    expect(c.now).toEqual({ pages: 0, minutes: 0 })
    expect(c.lastFull).toEqual({ pages: 0, minutes: 0 })
    expect(hasWeekCompare(c)).toBe(false)
  })

  it('leaves wishes out', () => {
    const wish = book({ wish: true, pages: 100, readingLog: { '2026-12-01': 0.5 } })
    expect(weekCompare([wish], TODAY).now.pages).toBe(0)
  })
})

describe('the compare words', () => {
  it('reads up, down, the same, and nothing last week', () => {
    expect(weekLine(30, 15, 'pages')).toEqual({ text: '↑ 15 vs last week', spoken: '15 pages more than last week by this day', kind: 'up' })
    expect(weekLine(10, 15, 'pages').text).toBe('↓ 5 vs last week')
    expect(weekLine(15, 15, 'pages').kind).toBe('same')
    expect(weekLine(15, 0, 'pages')).toMatchObject({ text: 'last week: nothing', kind: 'none' })
  })
})

describe('podcasts in the week compare (Hanna, 17 Dec 2026)', () => {
  it('adds podcast minutes to this week, last week so far and last week in full', () => {
    // Thursday 17 December 2026: this week from Mon 14, last week Mon 7 to Sun 13
    const podcasts = { '2026-12-15': 40, '2026-12-08': 20, '2026-12-12': 30, '2026-12-01': 99 }
    const c = weekCompare([], '2026-12-17', podcasts)
    expect(c.now.minutes).toBe(40)
    expect(c.lastSoFar.minutes).toBe(20)
    expect(c.lastFull.minutes).toBe(50)
    expect(hasWeekCompare(c)).toBe(true)
  })
})
