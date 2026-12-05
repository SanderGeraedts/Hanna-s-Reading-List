import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  BATCH_DONE_LINE,
  BATCH_TIME_LINE,
  DOOR_TREAT,
  MAX_ROOM_DECOR,
  adventSundays,
  batchLine,
  christmasCollection,
  christmasDays,
  christmasGifts,
  christmasRoom,
  christmasSeason,
  collectionCount,
  doorTreatsThrough,
  litCandles,
  openDoors,
  roomDecorations,
} from './christmas'
import { BATCH_2026 } from './christmasBatches'
import type { ChristmasBatch } from './christmasBatches'
import { seasonOf } from './roomExtras'
import { earnedThrough, readingDays } from './creatures/cookies'
import { cookieMarkEvent } from './creatures/cookieMark'
import type { ChoiceEvent } from './creatures/choices'
import { deriveCreatures } from './creatures/creature'
import { deriveShop, wearEvent } from './creatures/shop'

/** The tester's attempts to break D-0113 (T-0146). */

let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `t${next++}`, title: 'A book', authors: [], color: '#333', status: 'reading', addedAt: 0, pages: 10, ...over })
const readOn = (...days: string[]) => book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.01])) })
const dec = (n: number, year = 2026) => `${year}-12-${String(n).padStart(2, '0')}`
const doors = (books: Book[], today: string) => openDoors(christmasDays(books), Number(today.slice(0, 4)), today)
const batchOf = (year: number): ChristmasBatch => ({
  ...BATCH_2026,
  year,
  decorations: BATCH_2026.decorations.map((x) => ({ ...x, id: x.id.replace('2026-', `${year}-`) })),
})
const allDec = (y: number) => Array.from({ length: 24 }, (_, i) => dec(i + 1, y))

describe('tester: doors only 1 to 24 December, catch-up to 31 December', () => {
  it('reading every day of November and checked on 30 November opens nothing', () => {
    const nov = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`)
    expect(doors([readOn(...nov)], '2026-11-30')).toBe(0)
  })
  it('never early: a reading day dated in the future does not open its door today', () => {
    expect(doors([readOn(dec(10))], dec(9))).toBe(0)
    expect(doors([readOn(dec(3), dec(10))], dec(9))).toBe(3)
  })
  it('reading only on 31 December opens all 24 doors (catch-up until 31 December)', () => {
    expect(doors([readOn(dec(31))], dec(31))).toBe(24)
  })
  it('reading on 1 January does not open last year missed doors', () => {
    const books = [readOn(dec(5), '2027-01-01')]
    expect(openDoors(christmasDays(books), 2026, '2027-01-01')).toBe(5)
    expect(doors(books, '2027-01-01')).toBe(0)
  })
  it('last December reading does not open this year doors', () => {
    expect(doors([readOn(dec(20, 2026))], dec(20, 2027))).toBe(0)
  })
  it('a door, once open, stays open all December and afterwards', () => {
    const books = [readOn(dec(3))]
    for (let d = 3; d <= 31; d++) expect(doors(books, dec(d))).toBe(3)
    expect(openDoors(christmasDays(books), 2026, '2027-06-01')).toBe(3)
  })
  it('a share of 0 or less is not a reading day', () => {
    expect(doors([book({ readingLog: { [dec(4)]: 0 } })], dec(4))).toBe(0)
    expect(doors([book({ readingLog: { [dec(4)]: -0.1 } })], dec(4))).toBe(0)
  })
  it('a sleep-read-only December opens its doors and earns their cookies too', () => {
    const sleep = book({ sleepRead: true, readingLog: { [dec(1)]: 0.001, [dec(4)]: 0.001 } })
    expect(doors([sleep], dec(4))).toBe(4)
    expect(earnedThrough(readingDays([sleep]), dec(4))).toBe(4 * DOOR_TREAT)
  })
})

describe('tester: door cookies are never taken back', () => {
  it('two Decembers add up, and January adds nothing more', () => {
    const days = christmasDays([readOn(dec(24), dec(2, 2027))])
    expect(doorTreatsThrough(days, dec(31))).toBe(24 * DOOR_TREAT)
    expect(doorTreatsThrough(days, '2027-01-15')).toBe(24 * DOOR_TREAT)
    expect(doorTreatsThrough(days, dec(2, 2027))).toBe(26 * DOOR_TREAT)
  })
  it('removing the book after the mark keeps the balance (D-0081)', () => {
    const books = [readOn(dec(1), dec(2), dec(3))]
    const hatch = { id: 'h', at: new Date(`${dec(1)}T08:00:00`).getTime(), kind: 'hatch', egg: 'welcome', species: 'cat' } as ChoiceEvent
    const now = new Date(`${dec(3)}T20:00:00`)
    expect(deriveCreatures(books, [hatch], now).balance).toBe(15)
    const mark = { id: 'm', at: now.getTime(), ...cookieMarkEvent(15) } as ChoiceEvent
    expect(deriveCreatures([], [hatch, mark], now).balance).toBe(15)
  })
})

describe('tester: door 24 outfit', () => {
  it('owned without any buy, and any pet can wear it', () => {
    const shop = deriveShop([], christmasGifts(christmasDays([readOn(dec(24))]), dec(24)))
    expect(shop.owned.has('christmas-hat-scarf')).toBe(true)
    expect(shop.spent).toBe(0)
    for (const pet of ['pet-1', 'pet-dog', 'egg:later:pet']) expect(wearEvent(shop, pet, 'head', 'christmas-hat-scarf').ok).toBe(true)
  })
  it('opened by catch-up on 26 December also gives it; reading on 23 December checked on 31 does not', () => {
    expect(christmasGifts(christmasDays([readOn(dec(26))]), dec(26)).size).toBe(1)
    expect(christmasGifts(christmasDays([readOn(dec(23))]), dec(31)).size).toBe(0)
  })
  it('not before its day', () => {
    expect(christmasGifts(christmasDays([readOn(dec(24))]), dec(23)).size).toBe(0)
  })
})

describe('tester: Christmas season and room', () => {
  it('starts on the first Advent Sunday when before 1 December, else 1 December, across years', () => {
    expect(christmasSeason('2025-11-29')).toBe(false)
    expect(christmasSeason('2025-11-30')).toBe(true)
    expect(christmasSeason('2024-11-30')).toBe(false)
    expect(christmasSeason('2024-12-01')).toBe(true)
    expect(christmasSeason('2023-11-30')).toBe(false)
    expect(christmasSeason('2023-12-01')).toBe(true)
    expect(christmasSeason('2027-11-27')).toBe(false)
    expect(christmasSeason('2027-11-28')).toBe(true)
  })
  it('ends at the last minute of 31 December; the winter tree is back on 1 January', () => {
    expect(christmasRoom(new Date(2026, 11, 31, 23, 59, 59))).toBe(true)
    expect(christmasRoom(new Date(2027, 0, 6, 23, 59, 59))).toBe(true)
    expect(christmasRoom(new Date(2027, 0, 7, 0, 0, 0))).toBe(false)
    expect(seasonOf(new Date(2027, 0, 1, 0, 0, 0))).toBe('tree')
    expect(seasonOf(new Date(2027, 1, 15, 12))).toBe('tree')
  })
})

describe('tester: Advent Sundays and candles for several years', () => {
  const cases: Record<number, string[]> = {
    2023: ['2023-12-03', '2023-12-10', '2023-12-17', '2023-12-24'],
    2024: ['2024-12-01', '2024-12-08', '2024-12-15', '2024-12-22'],
    2025: ['2025-11-30', '2025-12-07', '2025-12-14', '2025-12-21'],
    2029: ['2029-12-02', '2029-12-09', '2029-12-16', '2029-12-23'],
    2030: ['2030-12-01', '2030-12-08', '2030-12-15', '2030-12-22'],
    2031: ['2031-11-30', '2031-12-07', '2031-12-14', '2031-12-21'],
    2032: ['2032-11-28', '2032-12-05', '2032-12-12', '2032-12-19'],
  }
  for (const [year, want] of Object.entries(cases)) {
    it(`Advent Sundays ${year}`, () => {
      const got = adventSundays(Number(year))
      expect(got).toEqual(want)
      for (const s of got) expect(new Date(`${s}T12:00:00Z`).getUTCDay()).toBe(0)
    })
  }
  it('one more candle on each Sunday, never on the Saturday before', () => {
    for (const year of [2026, 2027, 2028, 2030]) {
      adventSundays(year).forEach((sunday, i) => {
        expect(litCandles(sunday)).toBe(i + 1)
        const sat = new Date(`${sunday}T12:00:00Z`)
        sat.setUTCDate(sat.getUTCDate() - 1)
        expect(litCandles(sat.toISOString().slice(0, 10))).toBe(i === 0 ? null : i)
      })
      expect(litCandles(`${year}-12-31`)).toBe(4)
      expect(litCandles(`${year + 1}-01-06`)).toBe(4)
      expect(litCandles(`${year + 1}-01-07`)).toBeNull()
    }
  })
})

describe('tester: batch line', () => {
  it('done line on 31 December 2026; nothing January to October; time line every later November and December', () => {
    expect(batchLine(dec(31), 24)).toBe(BATCH_DONE_LINE)
    expect(batchLine('2026-11-15', 0)).toBeNull()
    expect(batchLine('2027-01-02', 0)).toBeNull()
    expect(batchLine('2027-10-31', 0)).toBeNull()
    expect(batchLine('2027-11-01', 0)).toBe(BATCH_TIME_LINE)
    expect(batchLine('2028-11-01', 0)).toBe(BATCH_TIME_LINE)
    expect(batchLine('2027-12-24', 24)).toBe(BATCH_TIME_LINE)
  })
  it('a new batch for its own year takes over: done line only once its door 24 is open', () => {
    const bs = [BATCH_2026, batchOf(2027)]
    expect(batchLine('2027-12-10', 10, bs)).toBeNull()
    expect(batchLine('2027-12-24', 24, bs)).toBe(BATCH_DONE_LINE)
    expect(batchLine('2028-11-01', 0, bs)).toBe(BATCH_TIME_LINE)
  })
})

describe('tester: collection and the 30-decoration cap', () => {
  const bs = [BATCH_2026, batchOf(2027), batchOf(2028), batchOf(2029)]
  it('earlier years stay in the collection after new batches, long after', () => {
    const days = christmasDays([readOn(...allDec(2026), dec(5, 2027), dec(1, 2028))])
    const c = christmasCollection(days, '2035-03-01', bs)
    expect(c.map((y) => [y.batch.year, y.found])).toEqual([
      [2029, 0],
      [2028, 1],
      [2027, 5],
      [2026, 24],
    ])
    expect(collectionCount(c)).toBe(30)
  })
  it('with three full older years the room draws at most 30 (24 + 6), with no duplicates', () => {
    const days = christmasDays([readOn(...allDec(2026), ...allDec(2027), ...allDec(2028), ...allDec(2029))])
    for (let d = 1; d <= 31; d++) {
      const r = roomDecorations(days, dec(d, 2029), bs)
      expect(r.length).toBeLessThanOrEqual(MAX_ROOM_DECOR)
      expect(new Set(r.map((x) => x.id)).size).toBe(r.length)
      expect(r.length).toBe(Math.min(24, d) + 6)
    }
  })
  it('a year reusing the old batch shows its doors once, never doubled by older picks', () => {
    const days = christmasDays([readOn(...allDec(2026), dec(3, 2027))])
    const r = roomDecorations(days, dec(3, 2027), [BATCH_2026])
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length)
    expect(r.length).toBeLessThanOrEqual(MAX_ROOM_DECOR)
  })
})
