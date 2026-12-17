import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { MAX_NIGHTS, bedtimeLook, eveningDay, moonPath, moonText, nightPieces, sleepMoons, sleepNights } from './bedtime'
import { nightText, pageLine, popupPages } from './popupBook'

let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: ['A. Writer'],
  color: '#456',
  status: 'reading',
  addedAt: next,
  ...over,
})
const sleepy = (log: Record<string, number>, over: Partial<Book> = {}) => book({ sleepRead: true, title: 'Bedtime Fox', readingLog: log, ...over })
const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min)

describe('sleep nights (T-0226)', () => {
  it('collects each night with a sleep read, the most read first, and ignores day reads and wishes', () => {
    const fox = sleepy({ '2027-01-04': 0.1, '2027-01-05': 0.02 })
    const owl = sleepy({ '2027-01-05': 0.2 }, { title: 'Owl Nights' })
    const day = book({ readingLog: { '2027-01-06': 0.3 } })
    const wish = sleepy({ '2027-01-07': 0.3 }, { wish: true })
    const nights = sleepNights([fox, owl, day, wish])
    expect([...nights.keys()]).toEqual(['2027-01-04', '2027-01-05'])
    expect(nights.get('2027-01-05')!.map((b) => b.title)).toEqual(['Owl Nights', 'Bedtime Fox'])
  })
  it('counts a sleep read finished that day as a night too', () => {
    const fox = sleepy({}, { status: 'read', finished: ['2027-02-01'] })
    expect([...sleepNights([fox]).keys()]).toEqual(['2027-02-01'])
  })
})

describe('bedtime in the room (T-0226)', () => {
  const fox = sleepy({ '2027-01-04': 0.1 })
  it('is on every evening from 19:00 to 07:00, only with Day & night on', () => {
    expect(bedtimeLook([], at(2027, 1, 4, 18, 59)).on).toBe(false)
    expect(bedtimeLook([], at(2027, 1, 4, 19)).on).toBe(true)
    expect(bedtimeLook([], at(2027, 1, 5, 6, 30)).on).toBe(true)
    expect(bedtimeLook([], at(2027, 1, 5, 7)).on).toBe(false)
    expect(bedtimeLook([], at(2027, 1, 4, 22), false).on).toBe(false)
  })
  it('puts the evening’s sleep read on the pillow, until morning; none on an evening without one', () => {
    expect(bedtimeLook([fox], at(2027, 1, 4, 22)).pillow?.id).toBe(fox.id)
    expect(eveningDay(at(2027, 1, 5, 2))).toBe('2027-01-04')
    expect(bedtimeLook([fox], at(2027, 1, 5, 2)).pillow?.id).toBe(fox.id)
    expect(bedtimeLook([fox], at(2027, 1, 5, 21)).pillow).toBeNull()
    expect(bedtimeLook([fox], at(2027, 1, 4, 12)).pillow).toBeNull()
  })
  it('the bedtime-read preview lends her latest sleep read for the pillow', () => {
    expect(bedtimeLook([fox], at(2027, 1, 9, 21), true, true).pillow?.id).toBe(fox.id)
    expect(bedtimeLook([], at(2027, 1, 9, 21), true, true).pillow).toBeNull()
  })
})

describe('the moons on Stats (T-0226)', () => {
  it('counts the nights per month of the year, the months after today still to come', () => {
    const fox = sleepy({ '2027-01-04': 0.1, '2027-01-05': 0.1, '2027-03-01': 0.1, '2026-12-31': 0.1, '2027-05-02': 0.1 })
    const moons = sleepMoons([fox], 2027, '2027-04-10')
    expect(moons).toHaveLength(12)
    expect(moons.map((m) => m.nights).slice(0, 5)).toEqual([2, 0, 1, 0, 0])
    expect(moons[0].fill).toBeCloseTo(2 / 31)
    expect(moons[3].future).toBe(false)
    expect(moons[4].future).toBe(true)
    expect(moonText(moons[0])).toBe('January: 2 nights read to sleep')
    expect(moonText(moons[1])).toBe('February: no sleep reads')
    expect(moonText(moons[2])).toBe('March: 1 night read to sleep')
    expect(moonText(moons[11])).toBe('December: still to come')
  })
  it('fills to a full moon when she read to sleep every night of the month', () => {
    const log = Object.fromEntries(Array.from({ length: 28 }, (_, i) => [`2027-02-${String(i + 1).padStart(2, '0')}`, 0.1]))
    expect(sleepMoons([sleepy(log)], 2027, '2027-03-01')[1].fill).toBe(1)
  })
  it('draws no moon when empty, a crescent, a half, a gibbous and a full one', () => {
    expect(moonPath(0, 10)).toBe('')
    expect(moonPath(0.25, 10)).toBe('M0 -10 A10 10 0 0 1 0 10 A5 10 0 0 0 0 -10 Z')
    expect(moonPath(0.5, 10)).toBe('M0 -10 A10 10 0 0 1 0 10 A0 10 0 0 1 0 -10 Z')
    expect(moonPath(0.75, 10)).toBe('M0 -10 A10 10 0 0 1 0 10 A5 10 0 0 1 0 -10 Z')
    expect(moonPath(1, 10)).toContain('A10 10 0 1 1')
  })
})

describe('night pieces in the Pop-up book (T-0226)', () => {
  it('a sleep-read night adds a glowing night piece to its season’s page, in turn a window, a lantern, a moon and stars', () => {
    const fox = sleepy({ '2026-12-03': 0.1, '2026-12-09': 0.1, '2027-01-02': 0.1, '2027-02-20': 0.1, '2027-03-05': 0.1 })
    const [winter, spring] = popupPages([fox], '2027-03-10')
    expect(winter.nights.map((n) => [n.day, n.kind])).toEqual([
      ['2026-12-03', 'window'],
      ['2026-12-09', 'lantern'],
      ['2027-01-02', 'moon'],
      ['2027-02-20', 'stars'],
    ])
    expect(spring.nights.map((n) => n.kind)).toEqual(['window'])
    expect(nightText(winter.nights[1])).toBe('A lantern: you read yourself to sleep with Bedtime Fox on 9 December 2026')
    expect(pageLine(spring)).toBe('1 reading day, 0 books, 1 night read to sleep')
  })
  it('keeps nights from before the book’s first page off it, and a sleep read never pops up as a book', () => {
    const fox = sleepy({ '2026-11-20': 0.1, '2026-12-05': 0.1 }, { status: 'read', finished: ['2026-12-05'] })
    const [winter] = popupPages([fox], '2026-12-20')
    expect(winter.nights.map((n) => n.day)).toEqual(['2026-12-05'])
    expect(winter.books).toEqual([])
  })
  it('shows at most MAX_NIGHTS pieces on a page', () => {
    const nights = new Map(Array.from({ length: 40 }, (_, i) => [`2027-01-${String(i + 1).padStart(2, '0')}`, [book()]]))
    expect(nightPieces(nights, '2027-01-01', '2027-12-31')).toHaveLength(MAX_NIGHTS)
    // the page's line still counts every night
    const log = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`2027-01-${String(i + 1).padStart(2, '0')}`, 0.1]))
    const [winter] = popupPages([sleepy(log)], '2027-02-01')
    expect(winter.nights).toHaveLength(MAX_NIGHTS)
    expect(pageLine(winter)).toContain('30 nights read to sleep')
  })
})
