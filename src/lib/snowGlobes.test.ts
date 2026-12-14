import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { lookSeason } from './seasonLook'
import {
  BIG_PIECES,
  FULL_DAYS,
  MEDIUM_PIECES,
  SMALL_PIECES,
  countLine,
  currentGlobe,
  globeDescription,
  globeLabel,
  globeLabelLines,
  globeOf,
  globeYears,
  roomButtonName,
  snowGlobes,
} from './snowGlobes'

let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: ['A. Writer'],
  color: '#333',
  status: 'reading',
  addedAt: next,
  ...over,
})

const winterOf = (books: Book[], today = '2026-12-20', kept: string[] = []) => currentGlobe(snowGlobes(books, today, kept), today)

describe('snow globes (D-0141)', () => {
  it('a reading day adds fill and one small piece', () => {
    const g = winterOf([book({ readingLog: { '2026-12-03': 0.1 } })])
    expect(g.days).toBe(1)
    expect(g.fill).toBeCloseTo(1 / FULL_DAYS)
    expect(g.small).toEqual([SMALL_PIECES.winter[0]])
    expect(g.medium).toEqual([])
  })

  it('a sleep-read day and a kept day count as reading days', () => {
    const g = winterOf([book({ sleepRead: true, readingLog: { '2026-12-04': 0.2 } })], '2026-12-20', ['2026-12-05'])
    expect(g.days).toBe(2)
    expect(g.small).toHaveLength(2)
  })

  it('a finished book adds a medium piece, a finished sleep read does not', () => {
    const g = winterOf([
      book({ status: 'read', finished: ['2026-12-06'], readCount: 1 }),
      book({ status: 'read', finished: ['2026-12-07'], readCount: 1, sleepRead: true }),
    ])
    expect(g.medium).toEqual([MEDIUM_PIECES.winter[0]])
    // both finishes are still reading days
    expect(g.days).toBe(2)
  })

  it('a finished series adds a big piece', () => {
    const g = winterOf([
      book({ title: 'Moon Song (Lanterns, #1)', status: 'read', finished: ['2026-12-02'], readCount: 1 }),
      book({ title: 'Star Song (Lanterns, #2)', status: 'read', finished: ['2026-12-09'], readCount: 1 }),
    ])
    expect(g.big).toEqual([BIG_PIECES.winter[0]])
    expect(g.medium).toHaveLength(2)
  })

  it('days before Winter 2026–27 add nothing', () => {
    const globes = snowGlobes([book({ status: 'read', finished: ['2026-11-30'], readCount: 1, readingLog: { '2026-11-29': 0.5 } })], '2026-12-20')
    expect(globes).toHaveLength(1)
    expect(globes[0]).toMatchObject({ season: 'winter', year: 2026, days: 0, medium: [] })
    expect(snowGlobes([], '2026-11-30')).toEqual([])
  })

  it('fill and pieces stop at full', () => {
    const log: Record<string, number> = {}
    for (let i = 0; i < 80; i++) log[new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)] = 0.01
    // a finish after the day the globe filled up adds nothing more
    const g = winterOf([book({ readingLog: log }), book({ status: 'read', finished: ['2027-02-25'], readCount: 1 })], '2027-02-27')
    expect(g.days).toBe(FULL_DAYS)
    expect(g.fill).toBe(1)
    expect(g.full).toBe(true)
    expect(g.small).toHaveLength(SMALL_PIECES.winter.length)
    expect(g.medium).toEqual([])
    expect(countLine(g)).toBe('Your globe is full!')
    // medium pieces stop at their list's end
    const many = Array.from({ length: 14 }, (_, i) => book({ status: 'read', finished: [`2026-12-${String(i + 1).padStart(2, '0')}`], readCount: 1 }))
    expect(winterOf(many).medium).toHaveLength(MEDIUM_PIECES.winter.length)
  })

  it("a day's season comes from lookSeason", () => {
    for (const d of ['2026-12-01', '2027-02-28', '2027-03-01', '2027-06-01', '2027-09-30', '2027-12-01']) expect(globeOf(d).season).toBe(lookSeason(d))
    expect(globeOf('2027-02-28').year).toBe(2026)
    expect(globeOf('2027-11-30').year).toBe(2026)
    expect(globeOf('2027-12-01').year).toBe(2027)
    const globes = snowGlobes([book({ readingLog: { '2027-03-02': 0.1 } })], '2027-03-10')
    expect(globes.map((g) => [g.season, g.days])).toEqual([
      ['winter', 0],
      ['spring', 1],
    ])
  })

  it('labels read "Winter 2026–27" and "Spring 2027"', () => {
    expect(globeLabel('winter', 2026)).toBe('Winter 2026–27')
    expect(globeLabel('spring', 2026)).toBe('Spring 2027')
    expect(globeLabelLines('winter', 2026)).toEqual(['Winter', '2026–27'])
    expect(globeLabelLines('autumn', 2026)).toEqual(['Autumn', '2027'])
  })

  it('a new globe year takes the next shelf, unreached seasons stay empty', () => {
    const years = globeYears(snowGlobes([], '2027-12-05'))
    expect(years.map((y) => y.year)).toEqual([2026, 2027])
    expect(years[1].globes.map((g) => g?.season ?? null)).toEqual(['winter', null, null, null])
  })

  it('words follow the design', () => {
    const g = winterOf([
      book({ readingLog: { '2026-12-03': 0.1, '2026-12-04': 0.1 } }),
      book({ status: 'read', finished: ['2026-12-04'], readCount: 1 }),
    ])
    expect(countLine(g)).toBe('2 of 60 days of snow')
    expect(countLine(currentGlobe([], '2027-03-02'))).toBe('A new globe for spring! Read today and the first petals fall.')
    expect(globeDescription(g)).toBe(`Winter 2026–27 snow globe: a cottage and a skater, a reading bench and ${g.small.length} small pieces. ${g.days} of 60 days of snow.`)
    expect(roomButtonName(g)).toBe(`Winter 2026–27 snow globe, ${g.days} of 60 days of snow. Zoom in`)
  })

  it('every season has 40 small, 10 medium and 4 big pieces', () => {
    for (const s of ['winter', 'spring', 'summer', 'autumn'] as const) {
      expect(SMALL_PIECES[s]).toHaveLength(40)
      expect(MEDIUM_PIECES[s]).toHaveLength(10)
      expect(BIG_PIECES[s]).toHaveLength(4)
    }
  })
})
