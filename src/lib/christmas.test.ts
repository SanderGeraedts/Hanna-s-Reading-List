import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  BATCH_DONE_LINE,
  BATCH_TIME_LINE,
  DOOR_TREAT,
  MAX_ROOM_DECOR,
  adventSundays,
  batchLine,
  calendarStatus,
  christmasCollection,
  christmasDays,
  christmasGifts,
  christmasRoom,
  christmasSeason,
  collectionCount,
  doorState,
  litCandles,
  openDoors,
  roomDecorations,
  treeLights,
  windowSnow,
} from './christmas'
import { BATCHES, BATCH_2026 } from './christmasBatches'
import type { ChristmasBatch } from './christmasBatches'
import { seasonOf } from './roomExtras'
import { earnedThrough, readingDays } from './creatures/cookies'
import { KINDS } from './creatures/choices'
import type { ChoiceEvent } from './creatures/choices'
import { deriveCreatures } from './creatures/creature'
import { deriveShop, wearEvent } from './creatures/shop'

/** The Christmas rules of D-0113, each by name (T-0146 Done when 1). */

let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `b${next++}`, title: 'A book', authors: [], color: '#333', status: 'reading', addedAt: 0, pages: 10, ...over })
/** a book read a little on each of these days */
const readOn = (...days: string[]) => book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.01])) })
const dec = (n: number, year = 2026) => `${year}-12-${String(n).padStart(2, '0')}`
const doors = (books: Book[], today: string) => openDoors(christmasDays(books), Number(today.slice(0, 4)), today)

describe('doors', () => {
  it('no reading in December → all closed', () => {
    expect(doors([readOn('2026-11-28')], dec(5))).toBe(0)
    expect(doors([], dec(24))).toBe(0)
  })
  it('reading on 1, 2 and 5 December, checked on 5 December → doors 1 to 5 open', () => {
    expect(doors([readOn(dec(1), dec(2), dec(5))], dec(5))).toBe(5)
  })
  it('the same books checked on 4 December → doors 1 and 2 open (never early)', () => {
    expect(doors([readOn(dec(1), dec(2), dec(5))], dec(4))).toBe(2)
  })
  it('a sleep-read-only day opens its door', () => {
    const sleep = book({ id: 'sleep', title: 'Sleep story', sleepRead: true, readingLog: { [dec(3)]: 0.02 } })
    expect(doors([sleep], dec(3))).toBe(3)
  })
  it('a finish alone counts as a reading day', () => {
    expect(doors([book({ status: 'read', finished: [dec(2)] })], dec(2))).toBe(2)
  })
  it('reading on 26 December after missing 20 to 25 opens 20 to 24', () => {
    const books = [readOn(...Array.from({ length: 19 }, (_, i) => dec(i + 1)), dec(26))]
    expect(doors(books, dec(25))).toBe(19)
    expect(doors(books, dec(26))).toBe(24)
  })
  it('reading on 30 November opens nothing', () => {
    expect(doors([readOn('2026-11-30')], dec(1))).toBe(0)
  })
  it('a later year starts closed again', () => {
    const books = [readOn(dec(1), dec(24))]
    expect(doors(books, dec(31))).toBe(24)
    expect(doors(books, dec(3, 2027))).toBe(0)
  })
  it('changing nothing but the date never closes an open door within the same December', () => {
    const books = [readOn(dec(2), dec(7), dec(15))]
    let was = 0
    for (let d = 1; d <= 31; d++) {
      const n = doors(books, dec(d))
      expect(n).toBeGreaterThanOrEqual(was)
      was = n
    }
  })
  it('takes kept days of removed books like readingDayList (T-0143)', () => {
    expect(openDoors(christmasDays([], [dec(4)]), 2026, dec(4))).toBe(4)
  })
  it('door states: open, waiting (date come) and later', () => {
    expect(doorState(2, 2, dec(5))).toBe('open')
    expect(doorState(3, 2, dec(5))).toBe('waiting')
    expect(doorState(5, 2, dec(5))).toBe('waiting')
    expect(doorState(6, 2, dec(5))).toBe('later')
  })
})

describe('the calendar status line', () => {
  const days = (...d: string[]) => christmasDays([readOn(...d)])
  it('uses the Design words', () => {
    expect(calendarStatus(days(), dec(1))).toBe('Read today to open your first door.')
    expect(calendarStatus(days(dec(1), dec(2), dec(3), dec(4)), dec(5))).toBe('Read today to open door 5.')
    expect(calendarStatus(days(dec(1), dec(2)), dec(5))).toBe('Read today to open doors 3 to 5.')
    expect(calendarStatus(days(dec(4), dec(5)), dec(5))).toBe('Door 5 is open! +5 🍪')
    expect(calendarStatus(days(dec(2), dec(5)), dec(5))).toBe('Doors 3 to 5 are open! +15 🍪')
    expect(calendarStatus(days(dec(26)), dec(27))).toBe("You've opened every door!")
    expect(calendarStatus(days(dec(19)), dec(27))).toBe('Read today to open doors 20 to 24.')
    expect(calendarStatus(days(), '2026-11-28')).toBeNull()
  })
})

describe('door cookies', () => {
  it('each opened door adds 5 to earned on the day it opened', () => {
    // a book with almost no minutes, so only the doors count
    const books = [readOn(dec(1), dec(2), dec(5))]
    const e = (day: string) => earnedThrough(readingDays(books), day)
    expect(e('2026-11-30')).toBe(0)
    expect(e(dec(1))).toBe(DOOR_TREAT)
    expect(e(dec(2))).toBe(2 * DOOR_TREAT)
    expect(e(dec(4))).toBe(2 * DOOR_TREAT)
    expect(e(dec(5))).toBe(5 * DOOR_TREAT)
    expect(e(dec(31))).toBe(5 * DOOR_TREAT)
  })
  it('the creature balance includes them, and no new event kind is written', () => {
    const books = [readOn(dec(1), dec(2), dec(3))]
    const log: ChoiceEvent[] = [{ id: 'w', at: new Date(`${dec(1)}T08:00:00`).getTime(), kind: 'hatch', egg: 'welcome', species: 'cat' } as ChoiceEvent]
    const c = deriveCreatures(books, log, new Date(`${dec(3)}T20:00:00`))
    expect(c.balance).toBe(3 * DOOR_TREAT)
    for (const e of log) expect(KINDS as readonly string[]).toContain(e.kind)
  })
})

describe('outfit', () => {
  const now24 = new Date(`${dec(24)}T20:00:00`)
  it('door 24 open → the Christmas outfit is owned at price 0 and can be worn with wear', () => {
    const books = [readOn(dec(24))]
    const c = deriveCreatures(books, [], now24)
    expect(c.shop.owned.has('christmas-hat-scarf')).toBe(true)
    expect(c.shop.spent).toBe(0)
    const w = wearEvent(c.shop, 'pet-1', 'head', 'christmas-hat-scarf')
    expect(w.ok && w.event.kind).toBe('wear')
    // the wear is honoured when the log is derived again
    const shop = deriveShop(w.ok ? [{ id: 'x', at: 1, ...w.event } as ChoiceEvent] : [], christmasGifts(christmasDays(books), dec(24)))
    expect(shop.worn.get('pet-1')?.head).toBe('christmas-hat-scarf')
  })
  it('door 24 closed → not owned, and a wear is refused', () => {
    const c = deriveCreatures([readOn(dec(23))], [], new Date(`${dec(23)}T20:00:00`))
    expect(c.shop.owned.has('christmas-hat-scarf')).toBe(false)
    expect(wearEvent(c.shop, 'pet-1', 'head', 'christmas-hat-scarf').ok).toBe(false)
  })
  it('stays hers in a later year', () => {
    expect(christmasGifts(christmasDays([readOn(dec(28))]), '2027-07-01').has('christmas-hat-scarf')).toBe(true)
  })
  it('a buy event for it never counts', () => {
    const shop = deriveShop([{ id: 'b', at: 1, kind: 'buy', item: 'christmas-hat-scarf', price: 0 } as ChoiceEvent])
    expect(shop.owned.has('christmas-hat-scarf')).toBe(false)
  })
})

describe('Advent Sundays', () => {
  it('worked out for any year', () => {
    expect(adventSundays(2026)).toEqual(['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'])
    expect(adventSundays(2027)).toEqual(['2027-11-28', '2027-12-05', '2027-12-12', '2027-12-19'])
    // 24 December a Saturday
    expect(adventSundays(2022)).toEqual(['2022-11-27', '2022-12-04', '2022-12-11', '2022-12-18'])
    // 24 December a Sunday
    expect(adventSundays(2028)).toEqual(['2028-12-03', '2028-12-10', '2028-12-17', '2028-12-24'])
  })
  it('lit candles', () => {
    expect(litCandles('2026-11-28')).toBeNull()
    expect(litCandles('2026-11-29')).toBe(1)
    expect(litCandles(dec(13))).toBe(3)
    for (let d = 20; d <= 31; d++) expect(litCandles(dec(d))).toBe(4)
    expect(litCandles('2027-01-01')).toBe(4)
    expect(litCandles('2027-01-07')).toBeNull()
  })
})

describe('Christmas room', () => {
  it('1 and 31 December → Christmas room; the day before the season and 1 January → the D-0045 seasons as before', () => {
    expect(christmasRoom(new Date(2026, 11, 1, 10))).toBe(true)
    expect(christmasRoom(new Date(2026, 11, 31, 23))).toBe(true)
    expect(christmasRoom(new Date(2026, 10, 28, 10))).toBe(false)
    expect(seasonOf(new Date(2026, 10, 28, 10))).toBe('pumpkins')
    expect(christmasRoom(new Date(2027, 0, 1, 0))).toBe(true)
    expect(christmasRoom(new Date(2027, 0, 7, 0))).toBe(false)
    expect(seasonOf(new Date(2027, 0, 1, 0))).toBe('tree')
  })
  it('the tree’s lights grow with the doors opened and are full only with door 24 open', () => {
    expect(treeLights(0)).toEqual({ bulbs: 0, star: false })
    expect(treeLights(10)).toEqual({ bulbs: 10, star: false })
    expect(treeLights(23)).toEqual({ bulbs: 23, star: false })
    expect(treeLights(24)).toEqual({ bulbs: 24, star: true })
  })
})

describe('the Christmas season (Hanna, 29 November 2026)', () => {
  it('starts on the first Advent Sunday when that is before 1 December, else on 1 December', () => {
    expect(christmasSeason('2026-11-28')).toBe(false)
    expect(christmasSeason('2026-11-29')).toBe(true)
    expect(christmasRoom(new Date(2026, 10, 29, 9))).toBe(true)
    expect(christmasRoom(new Date(2026, 10, 30, 10))).toBe(true)
    // 2028: the first Advent Sunday is 3 December, so the season starts on 1 December
    expect(christmasSeason('2028-11-30')).toBe(false)
    expect(christmasSeason('2028-12-01')).toBe(true)
    expect(christmasSeason('2027-01-01')).toBe(true)
    expect(christmasSeason('2027-01-07')).toBe(false)
  })
  it('before 1 December the card shows door 1 to come, and no door is waiting or open', () => {
    const days = christmasDays([readOn('2026-11-29')])
    expect(calendarStatus(days, '2026-11-29')).toBe('Door 1 opens on 1 December.')
    expect(doorState(1, 0, '2026-11-29')).toBe('later')
    expect(openDoors(days, 2026, '2026-11-30')).toBe(0)
    expect(roomDecorations(days, '2026-11-30')).toEqual([])
  })
})

describe('batch line', () => {
  it('asks for a new batch when it is due, and only then', () => {
    expect(batchLine(dec(24), 24)).toBe(BATCH_DONE_LINE)
    expect(batchLine(dec(23), 23)).toBeNull()
    expect(batchLine('2027-10-31', 0)).toBeNull()
    expect(batchLine('2027-11-01', 0)).toBe(BATCH_TIME_LINE)
    expect(batchLine('2027-12-10', 5)).toBe(BATCH_TIME_LINE)
    const batch2027: ChristmasBatch = { ...BATCH_2026, year: 2027 }
    expect(batchLine('2027-11-01', 0, [BATCH_2026, batch2027])).toBeNull()
  })
})

describe('content', () => {
  it('24 different decorations, 24 different facts of at most 160 characters, no id shared between batches', () => {
    const ids = new Set<string>()
    for (const b of BATCHES) {
      expect(b.decorations).toHaveLength(24)
      expect(new Set(b.decorations.map((x) => x.id)).size).toBe(24)
      expect(new Set(b.decorations.map((x) => x.name)).size).toBe(24)
      expect(b.facts).toHaveLength(24)
      expect(new Set(b.facts).size).toBe(24)
      for (const f of b.facts) expect(f.length).toBeLessThanOrEqual(160)
      for (const x of b.decorations) {
        expect(x.name.length).toBeLessThanOrEqual(22)
        expect(ids.has(x.id)).toBe(false)
        ids.add(x.id)
      }
    }
  })
})

describe('collection', () => {
  const batch2027: ChristmasBatch = {
    ...BATCH_2026,
    year: 2027,
    decorations: BATCH_2026.decorations.map((x) => ({ ...x, id: x.id.replace('2026-', '2027-') })),
  }
  const TEST = [BATCH_2026, batch2027]
  const days = christmasDays([readOn(dec(1), dec(2), dec(3), dec(1, 2027))])
  const foundIds = (today: string, batches = TEST) =>
    christmasCollection(days, today, batches).flatMap((y) => y.tiles.filter((t) => t.state === 'found').map((t) => t.decoration.id))

  it('holds 2026’s decorations 1 to 3 and 2027’s decoration 1, and still in July 2028', () => {
    const want = [batch2027.decorations[0].id, ...BATCH_2026.decorations.slice(0, 3).map((x) => x.id)]
    expect(foundIds('2027-12-31')).toEqual(want)
    expect(foundIds('2028-07-15')).toEqual(want)
    expect(collectionCount(christmasCollection(days, '2028-07-15', TEST))).toBe(4)
  })
  it('groups newest first, with still-to-find this December and not-found in past years', () => {
    const c = christmasCollection(days, '2027-12-05', TEST)
    expect(c.map((y) => y.batch.year)).toEqual([2027, 2026])
    expect(c[0].tiles[1].state).toBe('to-find')
    expect(c[1].tiles[3].state).toBe('not-found')
  })
  it('a year with no new batch (2028 reusing 2027) adds nothing new', () => {
    const more = christmasDays([readOn(dec(1), dec(2), dec(3), dec(1, 2027), dec(20, 2028))])
    expect(collectionCount(christmasCollection(more, '2028-12-31', TEST))).toBe(4)
    expect(christmasCollection(more, '2028-12-31', TEST)).toHaveLength(2)
  })
  it('in December the room draws this year’s opened ones plus at most 6 older, the same all day, another pick on some other day', () => {
    const many = christmasDays([readOn(...Array.from({ length: 24 }, (_, i) => dec(i + 1)), dec(2, 2027))])
    const room = (today: string) => roomDecorations(many, today, TEST).map((x) => x.id)
    const today = room('2027-12-02')
    expect(today.slice(0, 2)).toEqual(batch2027.decorations.slice(0, 2).map((x) => x.id))
    expect(today).toHaveLength(2 + 6)
    expect(room('2027-12-02')).toEqual(today)
    const picks = new Set(Array.from({ length: 29 }, (_, i) => room(dec(i + 2, 2027)).slice(-6).join()))
    expect(picks.size).toBeGreaterThan(1)
    // at most 30 in all, and nothing outside December
    const full = christmasDays([readOn(...Array.from({ length: 24 }, (_, i) => dec(i + 1)), dec(24, 2027))])
    expect(roomDecorations(full, dec(24, 2027), TEST).length).toBeLessThanOrEqual(MAX_ROOM_DECOR)
    expect(roomDecorations(full, dec(24, 2027), TEST)).toHaveLength(30)
    expect(roomDecorations(full, '2028-01-07', TEST)).toEqual([])
  })
})

describe('window snow', () => {
  it('snow on the sill always in the Christmas room, falling when cloudy, rain, snow or no town', () => {
    expect(windowSnow({ sky: 'clear', live: true }, true)).toEqual({ sill: true, flakes: false })
    for (const sky of ['cloudy', 'rain', 'snow']) expect(windowSnow({ sky, live: true }, true).flakes).toBe(true)
    expect(windowSnow({ sky: 'clear', live: false }, true).flakes).toBe(true)
    expect(windowSnow({ sky: 'clear', live: true }, false)).toEqual({ sill: false, flakes: false })
    expect(windowSnow({ sky: 'snow', live: true }, false)).toEqual({ sill: true, flakes: true })
  })
})

describe('Christmas until Three Kings (4 Dec 2026)', async () => {
  const c = await import('./christmas')
  it('keeps the room, tree and wreath until 6 January; the calendar card ends on 31 December', () => {
    expect(c.christmasSeason('2027-01-06')).toBe(true)
    expect(c.christmasSeason('2027-01-07')).toBe(false)
    expect(c.adventSeason('2027-01-03')).toBe(false)
    expect(c.adventSeason('2026-12-31')).toBe(true)
    expect(c.litCandles('2027-01-02')).toBe(4)
    expect(c.litCandles('2027-01-07')).toBeNull()
    expect(c.calendarStatus(new Set(), '2027-01-02')).toBeNull()
  })

  it('counts 1 to 6 January as the December before', () => {
    expect(c.christmasYear('2027-01-05')).toBe(2026)
    expect(c.christmasYear('2027-01-07')).toBe(2027)
    expect(c.christmasYear('2026-12-24')).toBe(2026)
    expect(c.roomDecorations(['2026-12-01', '2026-12-02'], '2027-01-03').length).toBeGreaterThan(0)
  })
})
