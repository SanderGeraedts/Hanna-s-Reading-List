import { afterEach, describe, expect, it } from 'vitest'
import {
  BASE_ITEMS,
  HIDDEN_ITEMS,
  MAX_ITEMS,
  OLD_PROGRESS_KEY,
  PROGRESS_KEY,
  ROOMS,
  ROOM_H,
  ROOM_W,
  SIZES,
  START_KEYS,
  TIDY_FROM,
  allPlaced,
  askForMoreLine,
  cleanProgress,
  cleanTidy,
  closedRooms,
  finishesSince,
  fits,
  freeSlot,
  hiddenLeft,
  hideRect,
  hintFor,
  homesFor,
  itemCount,
  jobRect,
  jobsLeft,
  keysEarned,
  keysLeft,
  mergeTidy,
  nearestSlot,
  openRoom,
  outlinesOn,
  placesIn,
  putIn,
  readProgress,
  roomById,
  roomDone,
  roomItems,
  roomSize,
  roomWaiting,
  rowSorted,
  setOutlines,
  slotAt,
  tidyRoom,
  tidyToSaveBack,
  zoneAtPoint,
  zoneRect,
} from './tidy'
import type { Item, Placed, Room, Tidy, Zone } from './tidy'
import { cleanExtras, extrasEntry, extrasOf } from './extras'

const read = (...finished: string[]) => ({ finished })
const T = (o: string[], t: string[] = []): Tidy => ({ v: 2, o, t })

afterEach(() => {
  localStorage.removeItem(PROGRESS_KEY)
  localStorage.removeItem(OLD_PROGRESS_KEY)
})

describe('tidy up: keys', () => {
  it('starts with 3 keys and no finishes', () => {
    expect(START_KEYS).toBe(3)
    expect(keysEarned([])).toBe(3)
    expect(keysLeft([], undefined)).toBe(3)
  })

  it('gives a key for every book finished on or after the launch day, on any shelf, a reread again', () => {
    expect(TIDY_FROM).toBe('2026-12-05')
    const books = [read('2026-12-04'), read('2026-12-05'), read('2025-01-01', '2026-12-20'), read('2026-12-06', '2027-01-02'), { finished: undefined }, read('not a day')]
    expect(finishesSince(books)).toBe(4)
    expect(keysEarned(books)).toBe(7)
  })

  it('every opened room spends a key', () => {
    expect(keysLeft([], T(['library', 'kitchen']))).toBe(1)
    expect(keysLeft([], T(['library', 'kitchen', 'nook', 'bakery']))).toBe(0)
  })
})

describe('tidy up: picking a room', () => {
  it('she picks which closed room a key opens', () => {
    let t = openRoom(undefined, 'bakery', [])
    expect(t).toEqual(T(['bakery']))
    t = openRoom(t, 'flowers', [])
    expect(t?.o).toEqual(['bakery', 'flowers'])
    expect(closedRooms(t)).toHaveLength(ROOMS.length - 2)
  })

  it('opening needs a key, and an open or unknown room stays as it is', () => {
    let t: Tidy | undefined
    for (const id of ['library', 'nook', 'kitchen']) t = openRoom(t, id, [])
    expect(openRoom(t, 'bakery', [])).toBe(t)
    expect(openRoom(t, 'bakery', [read('2026-12-07')])?.o).toContain('bakery')
    expect(openRoom(t, 'library', [read('2026-12-07')])).toBe(t)
    expect(openRoom(t, 'attic', [read('2026-12-07')])).toBe(t)
  })

  it('a new room is waiting while there is a key and a closed room', () => {
    expect(roomWaiting([], undefined)).toBe(true)
    const three = T(['library', 'nook', 'kitchen'])
    expect(roomWaiting([], three)).toBe(false)
    expect(roomWaiting([read('2026-12-10')], three)).toBe(true)
    expect(roomWaiting(Array.from({ length: 20 }, () => read('2026-12-10')), T(ROOMS.map((r) => r.id)))).toBe(false)
  })

  it('tidying a room marks it tidy (and opened)', () => {
    expect(tidyRoom(T(['nook']), 'nook')).toEqual(T(['nook'], ['nook']))
    expect(tidyRoom(undefined, 'nook')).toEqual(T(['nook'], ['nook']))
  })
})

describe('tidy up: the "ask for new rooms" note', () => {
  const tidied = (n: number): Tidy => T(
    ROOMS.map((r) => r.id),
    ROOMS.slice(0, n).map((r) => r.id),
  )
  it('stays away while more than 2 rooms are untidied, and shows when only 2 or fewer are left', () => {
    expect(askForMoreLine(undefined)).toBeNull()
    expect(askForMoreLine(tidied(ROOMS.length - 3))).toBeNull()
    expect(askForMoreLine(tidied(ROOMS.length - 2))).toBe('Only 2 rooms left to tidy. Time to ask for new rooms!')
    expect(askForMoreLine(tidied(ROOMS.length - 1))).toBe('Only one room left to tidy. Time to ask for new rooms!')
    expect(askForMoreLine(tidied(ROOMS.length))).toMatch(/Every room is tidy/)
  })
})

type Rect = { x: number; y: number; w: number; h: number }
const apart = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
const inside = (r: Rect) => r.x >= 0 && r.y >= 0 && r.x + r.w <= ROOM_W && r.y + r.h <= ROOM_H

describe('tidy up: the rooms', () => {
  it('has 10 rooms, each with its own id and resident, and room for 30 to 46 things', () => {
    expect(ROOMS).toHaveLength(10)
    expect(new Set(ROOMS.map((r) => r.id)).size).toBe(10)
    expect(new Set(ROOMS.map((r) => r.resident.species)).size).toBe(10)
    for (const room of ROOMS) expect(roomSize(room), room.id).toBeGreaterThanOrEqual(BASE_ITEMS)
  })

  it('draws every zone, hideaway and cleaning job inside the picture, none on top of another', () => {
    for (const room of ROOMS) {
      const parts: [string, Rect][] = [...room.zones.map((z) => [`zone ${z.id}`, zoneRect(z)] as [string, Rect]), ...room.hideaways.map((h) => [`hideaway ${h.id}`, hideRect(h)] as [string, Rect]), ...room.jobs.map((j) => [`job ${j.id}`, jobRect(j)] as [string, Rect])]
      for (const [name, r] of parts) expect(inside(r), `${room.id}: ${name}`).toBe(true)
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) expect(apart(parts[i][1], parts[j][1]), `${room.id}: ${parts[i][0]} and ${parts[j][0]}`).toBe(true)
    }
  })

  it('every room has rows to sort, two hideaways and two or three cleaning jobs', () => {
    for (const room of ROOMS) {
      expect(room.zones.some((z) => z.style === 'row'), room.id).toBe(true)
      expect(room.zones.every((z) => z.style !== 'row' || z.rows === 1), room.id).toBe(true)
      expect(room.hideaways).toHaveLength(2)
      expect(room.jobs.length).toBeGreaterThanOrEqual(2)
      expect(room.jobs.length).toBeLessThanOrEqual(3)
    }
  })

  it('never has a shelf and a box that both take the same thing (so nothing is ever left without a place)', () => {
    for (const room of ROOMS) {
      const boxed = new Set(room.zones.filter((z) => z.style === 'box').flatMap((z) => z.colours.map((c) => `${z.thing}:${c.hex}`)))
      for (const z of room.zones.filter((z) => z.style !== 'box')) for (const c of z.colours) expect(boxed.has(`${z.thing}:${c.hex}`), `${room.id}: ${z.id} ${c.name}`).toBe(false)
    }
  })
})

describe('tidy up: rooms grow with her', () => {
  const room = roomById('library')!
  it('starts with 32 things, 3 of them hidden', () => {
    expect(itemCount(room, undefined)).toBe(BASE_ITEMS)
    expect(BASE_ITEMS).toBe(32)
    expect(roomItems(room, BASE_ITEMS).filter((i) => i.hide)).toHaveLength(HIDDEN_ITEMS)
  })
  it('gets 2 more things for every other room tidied, up to what the room holds or 46', () => {
    expect(itemCount(room, T([], ['kitchen']))).toBe(34)
    expect(itemCount(room, T([], ['library']))).toBe(32)
    expect(itemCount(room, T([], ROOMS.map((r) => r.id)))).toBe(Math.min(32 + 18, MAX_ITEMS, roomSize(room)))
    expect(MAX_ITEMS).toBe(46)
  })
  it('shares the things over every zone', () => {
    for (const r of ROOMS) {
      const items = roomItems(r, BASE_ITEMS)
      expect(items).toHaveLength(Math.min(BASE_ITEMS, roomSize(r)))
      expect(new Set(items.map((i) => i.zone)).size).toBe(r.zones.length)
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    }
  })
})

describe('tidy up: things lie the same way for the same playthrough', () => {
  const room = ROOMS[3]
  it('is deterministic per room and playthrough, and lies differently on a replay', () => {
    expect(roomItems(room, 30, 0)).toEqual(roomItems(room, 30, 0))
    const pos = (items: Item[]) => items.map((i) => `${i.x},${i.y}`).join(' ')
    expect(pos(roomItems(room, 30, 1))).not.toBe(pos(roomItems(room, 30, 0)))
  })
  it('scatters on the floor, never on a hideaway or a cleaning job; the hidden ones lie in their hideaway', () => {
    for (const r of ROOMS)
      for (const it of roomItems(r, MAX_ITEMS, 2)) {
        expect(it.x).toBeGreaterThan(0)
        expect(it.x).toBeLessThan(ROOM_W)
        expect(it.y).toBeLessThan(ROOM_H)
        if (it.hide) {
          const h = r.hideaways.find((h) => h.id === it.hide)!
          expect(Math.abs(it.x - h.x)).toBeLessThan(40)
          continue
        }
        expect(it.y).toBeGreaterThan(185)
        for (const j of r.jobs) {
          const jr = jobRect(j)
          expect(it.x > jr.x - 2 && it.x < jr.x + jr.w + 2 && it.y > jr.y - 2 && it.y < jr.y + jr.h + 2, `${r.id}: ${it.id} on ${j.id}`).toBe(false)
        }
      }
  })
  it('things with a row come in sizes, said in their name', () => {
    const items = roomItems(roomById('kitchen')!, 40)
    const jars = items.filter((i) => i.thing === 'jar')
    expect(new Set(jars.map((i) => i.size)).size).toBeGreaterThan(1)
    for (const j of jars) expect(SIZES).toContain(j.size)
    expect(jars.some((j) => /^small /.test(j.label))).toBe(true)
    // mugs have no row in the kitchen: one size
    expect(new Set(items.filter((i) => i.thing === 'mug').map((i) => i.size))).toEqual(new Set([1]))
  })
})

/** A small made-up row to sort. */
function rowFixture() {
  const room = roomById('kitchen')!
  const plates = room.zones.find((z) => z.id === 'plates')!
  const mk = (k: number, colour: string, size: number): Item => ({ id: `plates-${k}`, zone: 'plates', thing: 'plate', colour, size, label: `plate ${k}`, x: 50, y: 250, rot: 0 })
  // blue, white, pink (the rainbow goes pink, blue, white), small to big
  const items = [mk(0, '#a8cbf2', 0.72), mk(1, '#fbf8f2', 1), mk(2, '#f4b6cf', 1.16)]
  return { room, plates, items }
}
const inRow = (zone: Zone, ...ids: string[]): Placed => Object.fromEntries(ids.map((id, s) => [id, { z: zone.id, s }]))

describe('tidy up: order matters in a row', () => {
  it('a row only counts once it is full and sorted, by colour or by size, either way round', () => {
    const { plates, items } = rowFixture()
    const order = (...ks: number[]) => inRow(plates, ...ks.map((k) => `plates-${k}`))
    expect(rowSorted(plates, items, order(2, 0))).toBeNull()
    // neither by colour nor by size
    expect(rowSorted(plates, items, order(0, 2, 1))).toBeNull()
    expect(rowSorted(plates, items, order(1, 2, 0))).toBeNull()
    // by colour, like a rainbow: pink, blue, white (or the other way)
    expect(rowSorted(plates, items, order(2, 0, 1))).toBe('colour')
    expect(rowSorted(plates, items, order(1, 0, 2))).toBe('colour')
    // by size: small to big (or the other way)
    expect(rowSorted(plates, items, order(0, 1, 2))).toBe('size')
    expect(rowSorted(plates, items, order(2, 1, 0))).toBe('size')
  })

  it('a thing goes anywhere in the row; one already there moves aside, and things in the row swap', () => {
    const { room, plates, items } = rowFixture()
    let p = putIn(room, items[0], plates, items, {}, 2)!
    expect(p['plates-0']).toEqual({ z: 'plates', s: 2 })
    // dropped on the taken place: the one there moves to the nearest free place
    p = putIn(room, items[1], plates, items, p, 2)!
    expect(p['plates-1']).toEqual({ z: 'plates', s: 2 })
    expect(p['plates-0']).toEqual({ z: 'plates', s: 1 })
    // without a place it takes the first free one
    p = putIn(room, items[2], plates, items, p)!
    expect(p['plates-2']).toEqual({ z: 'plates', s: 0 })
    // within the row: a swap
    p = putIn(room, items[2], plates, items, p, 2)!
    expect(p['plates-2']).toEqual({ z: 'plates', s: 2 })
    expect(p['plates-1']).toEqual({ z: 'plates', s: 0 })
    // the same place again: nothing to do
    expect(putIn(room, items[2], plates, items, p, 2)).toBeNull()
  })

  it('the nearest place to a point', () => {
    const { plates, items } = rowFixture()
    const at = slotAt(plates, 2)
    expect(nearestSlot(plates, items, at.x + 3, at.y)).toBe(2)
    expect(nearestSlot(plates, items, 0, 0)).toBe(0)
    expect(placesIn(plates, items)).toBe(3)
  })
})

describe('tidy up: dropping', () => {
  const room = ROOMS.find((r) => r.id === 'bookshop')!
  const items = roomItems(room, 40)
  const pink = items.find((i) => i.zone === 'pink')!
  const blue = room.zones.find((z) => z.id === 'blue')!
  const pinkCrate = room.zones.find((z) => z.id === 'pink')!

  it('snaps into the right box, in its first free place', () => {
    expect(putIn(room, pink, pinkCrate, items, {})?.[pink.id]).toEqual({ z: 'pink', s: 0 })
    const other = items.filter((i) => i.zone === 'pink')[1]
    expect(putIn(room, other, pinkCrate, items, { [pink.id]: { z: 'pink', s: 0 } })?.[other.id]).toEqual({ z: 'pink', s: 1 })
  })

  it('slides back from the wrong zone, from nowhere and when already in a box', () => {
    expect(putIn(room, pink, blue, items, {})).toBeNull()
    expect(putIn(room, pink, undefined, items, {})).toBeNull()
    expect(putIn(room, pink, pinkCrate, items, { [pink.id]: { z: 'pink', s: 0 } })).toBeNull()
    // a pink book goes in the Pink crate, not on a display shelf
    expect(fits(room, pink, room.zones.find((z) => z.id === 'display-left'))).toBe(false)
  })

  it('a book may go on either bookcase in the library', () => {
    const lib = roomById('library')!
    const book = roomItems(lib, 32).find((i) => i.zone === 'left')!
    expect(homesFor(lib, book).map((z) => z.id)).toEqual(['left', 'right', 'low', 'reading'])
  })

  it('finds the zone under a point', () => {
    const at = slotAt(blue, 4)
    expect(zoneAtPoint(room, at.x, at.y)?.id).toBe('blue')
    expect(zoneAtPoint(room, 200, 250)).toBeUndefined()
  })
})

describe('tidy up: hidden things and cleaning jobs', () => {
  const room = roomById('nook')!
  const items = roomItems(room, 32)
  it('counts the hidden things left until their hideaway is opened', () => {
    expect(hiddenLeft(items, [])).toBe(3)
    expect(hiddenLeft(items, ['curtain'])).toBe(1)
    expect(hiddenLeft(items, ['curtain', 'rug'])).toBe(0)
  })
  it('the hint names a thing first, then a hideaway, then a job, then a row', () => {
    const first = hintFor(room, items, {}, [], [])
    expect(first?.kind).toBe('item')
    const visibleHome = Object.fromEntries(
      items
        .filter((i) => !i.hide)
        .map((i, k) => [i.id, { z: '__', s: k }]),
    ) as Placed
    expect(hintFor(room, items, visibleHome, [], [])).toEqual({ kind: 'hideaway', hideaway: room.hideaways[0] })
    expect(hintFor(room, items, visibleHome, ['curtain', 'rug'], [])?.kind).toBe('item')
  })
  it('the room is done only with every thing home, every row sorted and every job done', () => {
    const plain: Room = { ...room, zones: room.zones.filter((z) => z.style !== 'row') }
    const its = roomItems(plain, 20)
    let placed: Placed = {}
    for (const it of its) {
      const z = homesFor(plain, it).find((z) => freeSlot(z, its, placed) >= 0)!
      placed = putIn(plain, it, z, its, placed)!
    }
    expect(allPlaced(its, placed)).toBe(true)
    expect(roomDone(plain, its, placed, [])).toBe(false)
    expect(jobsLeft(plain, ['dust'])).toHaveLength(2)
    expect(roomDone(plain, its, placed, plain.jobs.map((j) => j.id))).toBe(true)
  })
})

describe('tidy up: saved with her shelf (extras, D-0107)', () => {
  it('cleans what was saved: known shape, ids once, tidied rooms count as opened', () => {
    expect(cleanTidy(undefined)).toBeUndefined()
    expect(cleanTidy(T([]))).toBeUndefined()
    expect(cleanTidy({ v: 2, o: ['nook', 'nook', 'BAD ID', 3], t: ['kitchen'] })).toEqual(T(['nook', 'kitchen'], ['kitchen']))
    expect(cleanTidy('rooms')).toBeUndefined()
  })

  it('drops the first version safely: every room starts fresh', () => {
    expect(cleanTidy({ o: ['nook', 'kitchen'], t: ['nook'] })).toBeUndefined()
    expect(cleanTidy({ v: 1, o: ['nook'], t: [] })).toBeUndefined()
    expect(mergeTidy({ o: ['library'], t: ['library'] } as unknown as Tidy, T(['nook']))).toEqual(T(['nook']))
    expect(cleanExtras({ tidy: { o: ['nook'], t: ['nook'] } }, 2026).tidy).toBeUndefined()
  })

  it('merges phone and computer as a union', () => {
    const phone = T(['nook', 'kitchen'], ['nook'])
    const pc = T(['library'], ['library'])
    expect(mergeTidy(phone, pc)).toEqual(T(['nook', 'kitchen', 'library'], ['nook', 'library']))
    expect(mergeTidy(undefined, pc)).toEqual(pc)
  })

  it('saves back only when this device holds a room the server lacks', () => {
    const server = T(['nook'])
    expect(tidyToSaveBack(server, server)).toBeUndefined()
    expect(tidyToSaveBack(server, T(['nook'], ['nook']))).toEqual(T(['nook'], ['nook']))
    expect(tidyToSaveBack(undefined, T(['bakery']))).toEqual(T(['bakery']))
  })

  it('round-trips through the extras entry, and older entries without it still load', () => {
    const tidy = T(['nook', 'kitchen'], ['nook'])
    const entry = extrasEntry({ tidy }, 2026)
    const clean = cleanExtras(entry as unknown as Record<string, unknown>, 2026)
    expect(clean.tidy).toEqual(tidy)
    expect(extrasOf([{ ...entry, tidy: clean.tidy }]).tidy).toEqual(tidy)
    expect(cleanExtras({ treatEvery: 5, treatsFrom: Date.UTC(2026, 0, 1) }, 2026).tidy).toBeUndefined()
  })
})

describe('tidy up: on this device', () => {
  it('cleans stored progress, and a bad one reads as nothing', () => {
    expect(cleanProgress(null)).toEqual({ plays: {}, rooms: {}, lines: [] })
    expect(
      cleanProgress({
        plays: { nook: 2, bad: -1 },
        rooms: { nook: { p: 2, n: 32, placed: { 'seat-0': { z: 'seat', s: 0 }, 'shelf-1': 'x', 'shelf-2': 3 }, open: ['rug', 'BAD'], clean: ['dust'] }, kitchen: { p: 'no' } },
        lines: ['nook', 7],
      }),
    ).toEqual({
      plays: { nook: 2 },
      rooms: { nook: { p: 2, n: 32, placed: { 'seat-0': { z: 'seat', s: 0 } }, open: ['rug'], clean: ['dust'] } },
      lines: ['nook'],
    })
  })

  it("drops the first version's halfway rooms", () => {
    localStorage.setItem(OLD_PROGRESS_KEY, JSON.stringify({ plays: { nook: 1 }, rooms: { nook: { p: 0, n: 12, placed: { 'seat-0': 0 } } } }))
    expect(readProgress()).toEqual({ plays: {}, rooms: {}, lines: [] })
    expect(localStorage.getItem(OLD_PROGRESS_KEY)).toBeNull()
  })

  it('"Show outlines" is off until she switches it on, per room', () => {
    expect(outlinesOn('kitchen')).toBe(false)
    setOutlines('kitchen', true)
    expect(outlinesOn('kitchen')).toBe(true)
    expect(outlinesOn('nook')).toBe(false)
    setOutlines('kitchen', false)
    expect(outlinesOn('kitchen')).toBe(false)
  })
})
