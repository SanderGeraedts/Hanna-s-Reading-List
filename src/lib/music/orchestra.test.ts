import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { comboDays, yearMusic } from '../garden/music'
import { SERIES_POOL, instrumentForSeries } from './instruments'
import {
  BEAT,
  bandstandLine,
  broughtBy,
  comboRun,
  familiesOf,
  nextMusician,
  nextMusicianLine,
  orchestraYears,
  piece,
  pieceLength,
  practiceMonth,
  shiftMonth,
} from './orchestra'

/** The 🎻 Orchestra tab's logic (Hanna, 2 Dec 2026). */

const TODAY = '2026-12-02'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `o${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'reading',
  addedAt: next,
  ...over,
})
function series(name: string, n: number, last: string, over: Partial<Book> = {}): Book[] {
  return Array.from({ length: n }, (_, i) =>
    book({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, status: 'read', finished: [i === n - 1 ? last : addDays(last, -(n - i))], ...over }),
  )
}
const set = (days: string[]) => new Set(days)

describe('the years on the Orchestra tab', () => {
  it('this year first even when quiet, then earlier years with music, newest first', () => {
    const books = [...series('Old', 2, '2024-05-01'), ...series('Older', 2, '2023-02-01')]
    const years = orchestraYears(books, set(['2025-06-01']), new Set(), TODAY)
    expect(years.map((y) => y.year)).toEqual([2026, 2025, 2024, 2023])
    expect(years[0].music.musicians).toEqual([])
    expect(years[2].music.musicians.map((m) => m.series)).toEqual(['Old'])
  })
  it('never a year after today', () => {
    expect(orchestraYears([], set(['2027-01-01']), new Set(), TODAY).map((y) => y.year)).toEqual([2026])
  })
})

describe('who brought each musician and who comes next', () => {
  it('names the series and the day', () => {
    const m = yearMusic(series('Throne of Glass', 2, '2026-05-03', { genres: ['Fantasy'] }), 2026, new Set(), new Set(), TODAY).musicians[0]
    expect(broughtBy(m)).toBe('Brought by finishing the Throne of Glass series on 3 May')
  })
  it('the started series with the fewest books to go, with its instrument', () => {
    const a = [book({ series: 'Long', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] }), book({ series: 'Long', seriesIndex: 2, status: 'want' }), book({ series: 'Long', seriesIndex: 3, status: 'want' })]
    const b = [book({ series: 'Short', seriesIndex: 1, status: 'read', finished: ['2026-01-01'], genres: ['Fantasy'] }), book({ series: 'Short', seriesIndex: 2, status: 'want', genres: ['Fantasy'] })]
    const unstarted = [book({ series: 'New', seriesIndex: 1, status: 'want' }), book({ series: 'New', seriesIndex: 2, status: 'want' })]
    const n = nextMusician([...a, ...b, ...unstarted], TODAY)
    // its own random, fixed instrument (Hanna, 3 December 2026), not one by genre
    expect(n).toMatchObject({ series: 'Short', left: 1 })
    expect(SERIES_POOL).toContain(n!.instrument)
    expect(nextMusicianLine(n)).toMatch(/^Finish Short \(1 book to go\) and an? [a-z ]+ joins\.$/)
  })
  it('a finished series, a sleep series and a wish never count', () => {
    const done = series('Done', 2, '2026-03-01')
    const sleep = [book({ series: 'Moomins', seriesIndex: 1, status: 'read', finished: ['2026-01-01'], sleepSeries: 'moomins' }), book({ series: 'Moomins', seriesIndex: 2, status: 'want', sleepSeries: 'moomins' })]
    expect(nextMusician([...done, ...sleep, book({ series: 'Done', seriesIndex: 3, wish: true })], TODAY)).toBeNull()
    expect(nextMusicianLine(null)).toContain('Finish a series')
  })
  it('"an" before a vowel', () => {
    expect(nextMusicianLine({ series: 'X', left: 2, instrument: 'oboe' })).toBe('Finish X (2 books to go) and an oboe joins.')
  })
})

describe('the bandstand run', () => {
  it('counts combo days in a row up to today, or up to yesterday while today has none', () => {
    expect(comboRun(set(['2026-11-29', '2026-11-30', '2026-12-01']), TODAY)).toBe(3)
    expect(comboRun(set(['2026-11-30', '2026-12-01', '2026-12-02']), TODAY)).toBe(3)
    expect(comboRun(set(['2026-11-29', '2026-11-30']), TODAY)).toBe(0)
  })
  it('never runs over New Year', () => {
    expect(comboRun(set(['2025-12-31', '2026-01-01']), '2026-01-01')).toBe(1)
  })
  it('the line says how far it has come, or when it was earned', () => {
    const quiet = yearMusic([], 2026, new Set(), new Set(), TODAY)
    expect(bandstandLine(quiet, 0)).toContain('7 days in a row')
    expect(bandstandLine(quiet, 3)).toBe("3 of 7 days in a row of reading and practising: 4 more for this year's bandstand.")
    const days = Array.from({ length: 7 }, (_, i) => addDays('2026-03-01', i))
    const books = [book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.1])) })]
    const combo = comboDays(books, set(days), TODAY)
    expect(bandstandLine(yearMusic(books, 2026, set(days), combo, TODAY), 0)).toBe('Bandstand earned on 7 March 🎪')
  })
})

describe('the practice calendar', () => {
  it('a month from Monday with practised days, never a future one', () => {
    const m = practiceMonth('2026-12', set(['2026-12-01', '2026-12-02', '2026-12-03', '2026-11-30']), TODAY)
    // 1 December 2026 is a Tuesday
    expect(m.weeks[0][0]).toBeNull()
    expect(m.weeks[0][1]).toMatchObject({ day: '2026-12-01', practised: true })
    expect(m.weeks[0][2]).toMatchObject({ day: '2026-12-02', today: true, practised: true })
    expect(m.weeks[0][3]).toMatchObject({ future: true, practised: false })
    expect(m.count).toBe(2)
    expect(m.weeks.every((w) => w.length === 7)).toBe(true)
  })
  it('moves a month back and forth over the year', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
  })
})

describe('the short piece on ▶ Play', () => {
  it('her oboe always leads; each family with a musician joins', () => {
    const solo = piece([])
    expect(new Set(solo.map((n) => n.voice))).toEqual(new Set(['oboe']))
    const full = piece(['strings', 'woodwinds', 'brass', 'percussion'])
    expect(new Set(full.map((n) => n.voice))).toEqual(new Set(['oboe', 'strings', 'woodwinds', 'brass', 'percussion']))
  })
  it('is short: under ten seconds, in time order, every note audible', () => {
    const p = piece(familiesOf([{ instrument: 'harp' }, { instrument: 'tuba' }]))
    expect(pieceLength(p)).toBeLessThan(10)
    expect(pieceLength(p)).toBeGreaterThan(16 * BEAT)
    expect(p.every((n, i) => i === 0 || p[i - 1].at <= n.at)).toBe(true)
    expect(p.every((n) => n.f > 50 && n.f < 2000 && n.dur > 0)).toBe(true)
  })
})

describe('a random instrument per series (Hanna, 3 December 2026)', () => {
  it('is fixed for a series, never the oboe, and skips ones already taken while it can', () => {
    const a = instrumentForSeries('throne of glass')
    expect(instrumentForSeries('Throne of Glass')).toBe(a)
    expect(a).not.toBe('oboe')
    expect(instrumentForSeries('throne of glass', new Set([a]))).not.toBe(a)
    expect(instrumentForSeries('x', new Set(SERIES_POOL))).toBe(instrumentForSeries('x'))
  })
  it('spreads ten fantasy series over many instruments, not ten harps', () => {
    const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map((k) => `fantasy saga ${k}`)
    expect(new Set(keys.map((k) => instrumentForSeries(k))).size).toBeGreaterThan(4)
  })
})
