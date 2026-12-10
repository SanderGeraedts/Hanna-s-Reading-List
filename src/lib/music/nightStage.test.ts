import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const {
  BEATS_PER_BAR,
  LULLABY_BEAT,
  LULLABY_CHORDS,
  LULLABY_TUNE,
  NIGHTS_PER_INSTRUMENT,
  NIGHT_INSTRUMENTS,
  PICKUP,
  freq,
  isLate,
  lullaby,
  lullabyLength,
  nightOrder,
  nightStage,
  nightStageLine,
  nightLullabyLine,
} = await import('./nightStage')

describe('the Night page countdown under Lullabies (Hanna, 10 Dec 2026)', () => {
  const stage = (nights: number, instruments: number) =>
    ({ year: 2026, nights, instruments: Array.from({ length: instruments }, () => NIGHT_INSTRUMENTS[0]), toNext: 30 - (nights % 30) }) as never
  it('counts down to the first instrument and lullaby', () => {
    expect(nightLullabyLine(stage(0, 0), true)).toBe('30 more nights with a sleep read bring your first night instrument, and one more lullaby.')
    expect(nightLullabyLine(stage(29, 0), true)).toBe('1 more night with a sleep read brings your first night instrument, and one more lullaby.')
  })
  it('counts down to the next one, and says when every lullaby is known', () => {
    expect(nightLullabyLine(stage(65, 2), true)).toBe('2 night instruments from 65 sleep-read nights in 2026. 25 more nights with a sleep read bring the next one, and one more lullaby.')
    expect(nightLullabyLine(stage(250, 8), false)).toBe('8 night instruments from 250 sleep-read nights in 2026. 20 more nights with a sleep read bring the next one. The night stage knows every lullaby.')
  })
})
const { addDays } = await import('../creatures/days')
const { orchestraYears } = await import('./orchestra')
const { comboDays } = await import('../garden/music')

/** The night stage (TODO LIST parts 16 and 17). */

const TODAY = '2026-12-03'
const sleepRead = (id: string, days: string[]): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'reading',
  addedAt: 1,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
})
const nightsIn = (year: number, n: number, from = `${year}-01-01`) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('one night instrument per 30 sleep-read nights in a year', () => {
  it('counts per year, never a night still to come', () => {
    expect(nightStage([sleepRead('a', nightsIn(2026, 29))], 2026, TODAY).instruments).toHaveLength(0)
    expect(nightStage([sleepRead('a', nightsIn(2026, 30))], 2026, TODAY).instruments).toHaveLength(1)
    expect(nightStage([sleepRead('a', nightsIn(2026, 95))], 2026, TODAY).instruments).toHaveLength(3)
    // last year's nights make last year's stage, not this year's
    const both = [sleepRead('a', [...nightsIn(2025, 60), ...nightsIn(2026, 31)])]
    expect(nightStage(both, 2025, TODAY).instruments).toHaveLength(2)
    expect(nightStage(both, 2026, TODAY).instruments).toHaveLength(1)
    // nights after today wait
    expect(nightStage([sleepRead('a', nightsIn(2026, 30, '2026-11-20'))], 2026, TODAY).instruments).toHaveLength(0)
  })

  it('says which night brought each one and how many nights to the next', () => {
    const days = nightsIn(2026, 65)
    const stage = nightStage([sleepRead('a', days)], 2026, TODAY)
    expect(stage.instruments.map((i) => i.day)).toEqual([days[29], days[59]])
    expect(stage.toNext).toBe(25)
    expect(nightStageLine(stage)).toBe('2 night instruments from 65 sleep-read nights in 2026. 25 more nights with a sleep read bring the next night instrument.')
    expect(nightStageLine(nightStage([], 2026, TODAY))).toBe(
      'The night stage waits for its first instrument: 30 more nights with a sleep read bring the first night instrument.',
    )
  })

  it('picks them random but fixed: the same for a year on every device, soft ones, no repeats in a whole year', () => {
    expect(nightOrder(2026, 12)).toEqual(nightOrder(2026, 12))
    expect(nightOrder(2026, 5)).toEqual(nightOrder(2026, 12).slice(0, 5))
    expect(new Set(nightOrder(2026, 12)).size).toBe(12)
    // a year has at most 366 nights: 12 instruments, and there are 12 to choose from
    expect(Math.floor(366 / NIGHTS_PER_INSTRUMENT)).toBeLessThanOrEqual(NIGHT_INSTRUMENTS.length)
    const ids = new Set(NIGHT_INSTRUMENTS.map((n) => n.id))
    for (const id of nightOrder(2026, 12)) expect(ids.has(id)).toBe(true)
    for (const want of ['harp', 'celesta', 'music-box', 'glockenspiel', 'kalimba', 'wind-chimes', 'singing-bowl', 'lullaby-flute']) expect(ids.has(want as never)).toBe(true)
    // another year, another order
    const years = [2024, 2025, 2026, 2027].map((y) => nightOrder(y, 12).join())
    expect(new Set(years).size).toBeGreaterThan(1)
  })

  it('stays apart from the orchestra: sleep reads add no musician', () => {
    const books = [sleepRead('a', nightsIn(2026, 90))]
    const years = orchestraYears(books, new Set(), comboDays(books, new Set(), TODAY), TODAY)
    expect(years[0].music.musicians).toHaveLength(0)
    expect(years[0].music.bandstand).toBeNull()
  })

  it('glows after 22:00 until morning', () => {
    expect(isLate(22)).toBe(true)
    expect(isLate(2)).toBe(true)
    expect(isLate(21)).toBe(false)
    expect(isLate(12)).toBe(false)
  })
})

describe("Brahms' lullaby", () => {
  it('has a pickup and sixteen whole bars of three beats, no note across a bar line', () => {
    const beats = LULLABY_TUNE.reduce((n, [, b]) => n + b, 0)
    expect(beats).toBe(PICKUP + LULLABY_CHORDS.length * BEATS_PER_BAR)
    let at = 0
    for (const [name, b] of LULLABY_TUNE) {
      expect(b, name).toBeGreaterThan(0)
      const bar = Math.floor((at - PICKUP + 1e-9) / BEATS_PER_BAR)
      const endBar = Math.floor((at + b - PICKUP - 1e-9) / BEATS_PER_BAR)
      expect(endBar, `${name} at beat ${at}`).toBe(bar)
      at += b
    }
  })

  it('opens with the tune everyone knows and ends on the home note', () => {
    expect(LULLABY_TUNE.slice(0, 7).map(([n]) => n)).toEqual(['E4', 'E4', 'G4', 'E4', 'E4', 'G4', 'E4'])
    expect(LULLABY_TUNE.at(-1)).toEqual(['C4', 3])
    expect(freq('A4')).toBeCloseTo(440)
    expect(freq('C4')).toBeCloseTo(261.63, 1)
  })

  it('gives every instrument a part, all in tune and in time', () => {
    expect(lullaby(0)).toEqual([])
    for (let n = 1; n <= 12; n++) {
      const notes = lullaby(n)
      expect(new Set(notes.map((x) => x.part)).size, `${n} instruments`).toBe(n)
      for (const x of notes) {
        expect(Number.isFinite(x.f)).toBe(true)
        expect(x.f).toBeGreaterThan(60)
        expect(x.f).toBeLessThan(2200)
        expect(x.dur).toBeGreaterThan(0)
        expect(x.at).toBeGreaterThanOrEqual(0)
      }
      expect(lullabyLength(notes)).toBeCloseTo((PICKUP + LULLABY_CHORDS.length * BEATS_PER_BAR) * LULLABY_BEAT, 5)
    }
    // the first part is the tune itself
    expect(lullaby(1).map((x) => Math.round(x.f))).toEqual(LULLABY_TUNE.map(([n]) => Math.round(freq(n))))
  })
})
