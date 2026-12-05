import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { christmasDays } from './christmas'
import { ON_SHELF, shelfTreasures, treasureAnchors, treasurePlaces } from './shelfTreasures'
import type { Treasure } from './shelfTreasures'
import { KEEPSAKE_STAYS_DAYS, allShelfTreasures, arrangeShelf, celebrationTreasures } from './shelfArrange'
import {
  MAX_BOOK,
  MAX_HIDDEN,
  MAX_KEY,
  MAX_PLACED,
  arrangementToSaveBack,
  cleanArrangement,
  clearArrangement,
  mergeArrangement,
  placeTreasure,
  treasureToCollection,
} from './arrangeStore'
import type { Arrangement } from './arrangeStore'
import { KEEPSAKES } from './celebrationKeepsakes'
import { CELEBRATIONS } from './celebrations'
import { KEEPSAKE_MODELS, keepsakeModel } from './keepsakeModels'
import { byteSize, cleanExtras, extrasEmpty, extrasEntry, extrasOf } from './extras'
import { cleanChallenges } from './ownChallenges'

/** Keepsakes on the shelf and Arrange treasures (Hanna, 5 December 2026). */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A. Writer'], color: '#335577', status: 'want', pages: 280, addedAt: 0, ...extra })
const read = (id: string, day: string, extra: Partial<Book> = {}) => book(id, { status: 'read', finished: [day], ...extra })

describe('holiday keepsakes join the shelf', () => {
  // she read "s" on 1 December 2026 (Sinterklaas: from the intocht to 6 December): the chocolate letter H
  const books = [read('s', '2026-12-01'), book('other', { status: 'reading', readingLog: { '2026-11-02': 1 } })]
  const days = christmasDays(books)

  it('a found keepsake stands next to the book she read that day, as its own felt toy', () => {
    const k = celebrationTreasures(books, days, '2026-12-05')
    expect(k).toEqual([
      expect.objectContaining({ key: 'celebration:sinterklaas:2026', group: 'celebration', kind: 'choc-letter', emoji: '🍫', bookIds: ['s'], day: '2026-12-01', until: '2026-12-20' }),
    ])
    expect(k[0].label).toBe('A chocolate letter H from Sinterklaas 2026')
  })

  it('stands on the shelf during the holiday and two weeks after it, then moves to the collection by itself', () => {
    const all = (today: string) => allShelfTreasures(shelfTreasures(books), celebrationTreasures(books, days, today))
    expect(KEEPSAKE_STAYS_DAYS).toBe(14)
    expect(arrangeShelf(all('2026-12-05'), undefined, '2026-12-05').shelf.map((t) => t.key)).toEqual(['celebration:sinterklaas:2026'])
    expect(arrangeShelf(all('2026-12-20'), undefined, '2026-12-20').shelf.map((t) => t.key)).toEqual(['celebration:sinterklaas:2026'])
    const after = arrangeShelf(all('2026-12-21'), undefined, '2026-12-21')
    expect(after.shelf).toEqual([])
    expect(after.collection.map((t) => t.key)).toEqual(['celebration:sinterklaas:2026'])
  })

  it('unless she placed it herself: then it stays', () => {
    const k = celebrationTreasures(books, days, '2027-02-01')
    const a = placeTreasure(undefined, 'celebration:sinterklaas:2026', 'other', 1)
    const s = arrangeShelf(k, a, '2027-02-01', new Set(['s', 'other']))
    expect(s.shelf).toEqual([expect.objectContaining({ key: 'celebration:sinterklaas:2026', bookIds: ['other'] })])
    expect(s.placed.has('celebration:sinterklaas:2026')).toBe(true)
  })

  it('not before she found it; her birthday present comes with the day, next to the last book she read', () => {
    expect(celebrationTreasures([book('x')], new Set(), '2026-12-05')).toEqual([])
    const k = celebrationTreasures(books, days, '2027-01-10', { birthday: '01-09' })
    // the birthday on 9 January 2027 (the 2027 dart), the oliebol needs reading on 31 Dec or 1 Jan
    expect(k.map((t) => [t.key, t.kind, t.bookIds])).toEqual([
      ['celebration:birthday:2027', 'dart', ['s']],
      ['celebration:sinterklaas:2026', 'choc-letter', ['s']],
    ])
  })

  it('every keepsake has a felt model of its own; one without stands as a little present', () => {
    for (const { id } of CELEBRATIONS) for (const year of Object.keys(KEEPSAKES[id] ?? {})) expect(KEEPSAKE_MODELS[id]?.[Number(year)], `${id} ${year}`).toBeTruthy()
    expect(keepsakeModel('halloween', 2099)).toBe('gift')
  })

  it('a keepsake without a book stands after the last book of the shelf', () => {
    const anchors = treasureAnchors([book('a'), book('b')], [{ kind: 'candle', bookIds: [], key: 'celebration:winter-start:2026' }])
    expect([...anchors.keys()]).toEqual(['b'])
  })
})

describe('Arrange treasures: what stands on the shelf', () => {
  const t = (key: string, day: string, extra: Partial<Treasure> = {}): Treasure => ({ key, group: 'keepsake', kind: 'sword', emoji: '⚔️', label: key, bookIds: [key.slice(2)], day, ...extra })
  const all = Array.from({ length: 16 }, (_, i) => t(`k:${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`)).reverse()

  it('without an arrangement: the 12 newest, as before', () => {
    const s = arrangeShelf(all, undefined, '2026-12-05')
    expect(s.shelf.map((x) => x.key)).toEqual(all.slice(0, ON_SHELF).map((x) => x.key))
    expect(s.collection.map((x) => x.key)).toEqual(['k:3', 'k:2', 'k:1', 'k:0'])
    expect(MAX_PLACED).toBe(ON_SHELF)
  })

  it('hers first, next to the book she chose; the free spots fill with the newest; moved back ones stay off', () => {
    let a = placeTreasure(undefined, 'k:0', 'b7', 1)
    a = treasureToCollection(a, 'k:15', 2)
    const s = arrangeShelf(all, a, '2026-12-05')
    expect(s.shelf[0]).toMatchObject({ key: 'k:0', bookIds: ['b7'] })
    expect(s.shelf).toHaveLength(ON_SHELF)
    expect(s.shelf.map((x) => x.key)).not.toContain('k:15')
    expect(s.shelf.slice(1).map((x) => x.key)).toEqual(['k:14', 'k:13', 'k:12', 'k:11', 'k:10', 'k:9', 'k:8', 'k:7', 'k:6', 'k:5', 'k:4'])
    expect(s.collection.map((x) => x.key)).toContain('k:15')
    // the layout gets hers first, so they win the room by a book
    expect(treasurePlaces(s.shelf)[0]).toEqual({ kind: 'sword', bookIds: ['b7'], key: 'k:0' })
  })

  it('her book gone from the shelf: it stands where it would by itself', () => {
    const a = placeTreasure(undefined, 'k:0', 'gone', 1)
    expect(arrangeShelf(all, a, '2026-12-05', new Set(['0'])).shelf[0]).toMatchObject({ key: 'k:0', bookIds: ['0'] })
  })

  it('a treasure that is no longer hers (the book lost its 5 stars) is simply left out', () => {
    const a = placeTreasure(undefined, 'k:gone', 'b1', 1)
    expect(arrangeShelf(all, a, '2026-12-05').placed.size).toBe(0)
  })
})

describe('Arrange treasures: her arrangement', () => {
  it('placing moves it out of the collection; a third by one book bumps the oldest there; at most 12', () => {
    let a = treasureToCollection(undefined, 'x', 1)
    a = placeTreasure(a, 'x', 'b', 2)
    expect(a).toEqual({ p: [['x', 'b']], h: [], u: 2 })
    a = placeTreasure(a, 'y', 'b', 3)
    a = placeTreasure(a, 'z', 'b', 4)
    expect(a!.p).toEqual([
      ['y', 'b'],
      ['z', 'b'],
    ])
    for (let i = 0; i < 20; i++) a = placeTreasure(a, `t${i}`, `b${i}`, 10 + i)
    expect(a!.p).toHaveLength(MAX_PLACED)
    expect(a!.p.at(-1)).toEqual(['t19', 'b19'])
  })

  it('moving one back takes it off the shelf; at most 16 kept', () => {
    let a = placeTreasure(undefined, 'x', 'b', 1)
    a = treasureToCollection(a, 'x', 2)
    expect(a).toEqual({ p: [], h: ['x'], u: 2 })
    for (let i = 0; i < 40; i++) a = treasureToCollection(a, `h${i}`, 3 + i)
    expect(a!.h).toHaveLength(MAX_HIDDEN)
    expect(a!.h.at(-1)).toBe('h39')
  })

  it('"Let the shelf choose" keeps an empty arrangement with its time, so an older one elsewhere does not come back', () => {
    const old = placeTreasure(undefined, 'x', 'b', 5)
    const cleared = clearArrangement(old, 10)
    expect(cleared).toEqual({ p: [], h: [], u: 10 })
    expect(mergeArrangement(old, cleared)).toEqual(cleared)
    expect(cleanArrangement(cleared)).toEqual(cleared)
  })

  it('two devices: the newest change wins, as a whole; the newer copy here is saved back', () => {
    const phone = placeTreasure(undefined, 'x', 'b', 5)
    const computer = placeTreasure(undefined, 'y', 'c', 9)
    expect(mergeArrangement(phone, computer)).toEqual(computer)
    expect(mergeArrangement(computer, phone)).toEqual(computer)
    expect(arrangementToSaveBack(phone, computer)).toEqual(computer)
    expect(arrangementToSaveBack(computer, phone)).toBeUndefined()
    expect(arrangementToSaveBack(undefined, undefined)).toBeUndefined()
  })

  it('made safe: bad entries, doubles and too-long keys dropped; nonsense is nothing', () => {
    expect(cleanArrangement(null)).toBeUndefined()
    expect(cleanArrangement({ p: [], h: [] })).toBeUndefined()
    const long = 'k'.repeat(MAX_KEY + 1)
    expect(cleanArrangement({ p: [['a', 'b'], ['a', 'c'], ['x'], [long, 'b'], [1, 2]], h: ['a', 'h', 'h', 3], u: 7.4 })).toEqual({ p: [['a', 'b']], h: ['h'], u: 7 })
  })

  it('rides in the synced extras and comes back the same, under 3 kB when full', () => {
    let arrange: Arrangement | undefined
    for (let i = 0; i < 30; i++) arrange = placeTreasure(arrange, `${i}`.padStart(MAX_KEY, 'k'), `${i}`.padStart(MAX_BOOK, 'b'), 1 + i)
    for (let i = 0; i < 30; i++) arrange = treasureToCollection(arrange, `h${i}`.padStart(MAX_KEY, 'k'), 100 + i)
    // the moved-back ones took some of the placed ones off
    const entry = extrasEntry({ arrange }, 2026)
    expect(extrasEmpty({ arrange })).toBe(false)
    expect(cleanExtras(JSON.parse(JSON.stringify(entry)), 2026).arrange).toEqual(arrange)
    expect(extrasOf(cleanChallenges([entry])).arrange).toEqual(arrange)
    const full: Arrangement = { p: Array.from({ length: MAX_PLACED }, (_, i) => [`${i}`.padStart(MAX_KEY, 'k'), `${i}`.padStart(MAX_BOOK, 'b')]), h: Array.from({ length: MAX_HIDDEN }, (_, i) => `${i}`.padStart(MAX_KEY, 'h')), u: Date.now() }
    expect(cleanArrangement(full)).toEqual(full)
    expect(byteSize(full)).toBeLessThan(3 * 1024)
    // as it really is (book ids of 36 characters, short keys): well under 1 kB
    const usual: Arrangement = { p: Array.from({ length: MAX_PLACED }, (_, i) => [`keepsake:${'b'.repeat(35)}${i}`, `${'c'.repeat(35)}${i}`]), h: [], u: Date.now() }
    expect(byteSize(usual)).toBeLessThan(1200)
  })
})

describe('on the shelf layout', () => {
  it('each treasure on the shelf carries its key, so a tap picks up that one; hers win the room by a book', async () => {
    const { computeLayout } = await import('./shelfLayout')
    const books = [read('a', '2026-01-01', { rating: 5 }), read('b', '2026-01-02', { rating: 5 }), read('c', '2026-01-03', { rating: 5 }), book('d')]
    const all = shelfTreasures(books)
    let a = placeTreasure(undefined, 'keepsake:a', 'd', 1)
    a = placeTreasure(a, 'keepsake:b', 'd', 2)
    const s = arrangeShelf(all, a, '2026-12-05', new Set(books.map((b) => b.id)))
    const l = computeLayout(books, { innerWidth: 1.4, minRows: 3 }, undefined, [], { treasures: treasurePlaces(s.shelf) })
    expect(l.treasures?.map((t) => [t.key, t.id]).sort()).toEqual([
      ['keepsake:a', 'd'],
      ['keepsake:b', 'd'],
      ['keepsake:c', 'c'],
    ])
  })
})
