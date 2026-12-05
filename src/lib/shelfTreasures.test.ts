import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { ON_SHELF, keepsakeKind, shelfTreasures, splitTreasures, treasureAnchors, treasurePlaces, dogBookendEarned } from './shelfTreasures'
import { TREASURE, computeLayout, footprint, rowFloorY } from './shelfLayout'
import type { ShelfLayout } from './shelfLayout'
import { BOOKEND, SLIM_CD } from './shelfLife'

/** Shelf treasures (Hanna, 29 November 2026): earned from her books, the 12 newest on the shelf. */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A. Writer'], color: '#335577', status: 'want', pages: 280, addedAt: 0, ...extra })
const read = (id: string, day: string, extra: Partial<Book> = {}) => book(id, { status: 'read', finished: [day], ...extra })
const day = (n: number) => `2026-${String(1 + Math.floor(n / 28)).padStart(2, '0')}-${String(1 + (n % 28)).padStart(2, '0')}`

describe('keepsakes from 5-star books', () => {
  it('picks the object from genres and tropes', () => {
    expect(keepsakeKind(book('a', { genres: ['Fantasy'] }))).toBe('sword')
    expect(keepsakeKind(book('a', { genres: ['Cosy mystery'] }))).toBe('teacup')
    expect(keepsakeKind(book('a', { genres: ['Mystery'] }))).toBe('magnifier')
    expect(keepsakeKind(book('a', { tropes: ['Locked room'] }))).toBe('magnifier')
    expect(keepsakeKind(book('a', { tropes: ['Found family'] }))).toBe('teacup')
    expect(keepsakeKind(book('a', { genres: ['Science fiction'] }))).toBe('rocket')
    expect(keepsakeKind(book('a', { genres: ['Horror'] }))).toBe('ghost')
    expect(keepsakeKind(book('a', { genres: ['Romance'] }))).toBe('heart')
    expect(keepsakeKind(book('a', { tropes: ['Enemies to lovers'] }))).toBe('heart')
    expect(keepsakeKind(book('a', { genres: ['Adventure'] }))).toBe('compass')
    expect(keepsakeKind(book('a', { genres: ['Poetry'] }))).toBe('quill')
    expect(keepsakeKind(book('a'))).toBe('quill')
  })
  it('only for a finished 5-star book; never a sleep read, a wish or a lower rating', () => {
    const books = [
      read('five', '2026-03-01', { rating: 5, genres: ['Fantasy'] }),
      read('four', '2026-03-02', { rating: 4.5 }),
      read('sleep', '2026-03-03', { rating: 5, sleepRead: true }),
      book('reading', { status: 'reading', rating: 5 }),
      book('wish', { wish: true, status: 'read', rating: 5 }),
    ]
    const t = shelfTreasures(books)
    expect(t.map((x) => x.key)).toEqual(['keepsake:five'])
    expect(t[0]).toMatchObject({ kind: 'sword', bookIds: ['five'], day: '2026-03-01', label: 'A sword from Book five' })
  })
})

describe('series trophies', () => {
  const s = (id: string, n: number, extra: Partial<Book> = {}) => book(id, { title: `Dragon Saga ${n}`, series: 'Dragon Saga', seriesIndex: n, ...extra })
  it('a trophy once every book of a series on her shelf is read, dated when the last was finished', () => {
    const done = shelfTreasures([s('d1', 1, { status: 'read', finished: ['2026-01-05'] }), s('d2', 2, { status: 'read', finished: ['2026-02-07'] })])
    expect(done.filter((t) => t.group === 'series')).toEqual([expect.objectContaining({ kind: 'trophy', day: '2026-02-07', bookIds: ['d1', 'd2'] })])
    const open = shelfTreasures([s('d1', 1, { status: 'read', finished: ['2026-01-05'] }), s('d2', 2)])
    expect(open.filter((t) => t.group === 'series')).toEqual([])
  })
  it('never for a sleep series', () => {
    const t = shelfTreasures([s('d1', 1, { status: 'read', finished: ['2026-01-05'], sleepRead: true }), s('d2', 2, { status: 'read', finished: ['2026-02-07'], sleepRead: true })])
    expect(t).toEqual([])
  })
})

describe('milestones', () => {
  it('a lamp at 25, a globe at 50 and gold books at 100 finished books, next to the book that made it', () => {
    const books = Array.from({ length: 100 }, (_, i) => read(`r${i}`, day(i)))
    const t = shelfTreasures(books).filter((x) => x.group === 'milestone')
    expect(t.map((x) => [x.kind, x.bookIds[0]])).toEqual([
      ['gold-books', 'r99'],
      ['globe', 'r49'],
      ['lamp', 'r24'],
    ])
    expect(shelfTreasures(books.slice(0, 24))).toEqual([])
  })
  it('sleep reads do not count towards a milestone', () => {
    const books = Array.from({ length: 25 }, (_, i) => read(`r${i}`, day(i), i === 0 ? { sleepRead: true } : {}))
    expect(shelfTreasures(books)).toEqual([])
  })
})

describe('crowding: the 12 newest stand on the shelf, the rest in the collection', () => {
  const books = Array.from({ length: 15 }, (_, i) => read(`f${i}`, day(i), { rating: 5 }))
  it('newest first, undated ones last', () => {
    const t = shelfTreasures([...books, read('old', '', { rating: 5, finished: [] })])
    expect(t[0].bookIds).toEqual(['f14'])
    expect(t.at(-1)!.bookIds).toEqual(['old'])
    const { shelf, collection } = splitTreasures(t)
    expect(shelf).toHaveLength(ON_SHELF)
    expect(collection.map((x) => x.bookIds[0])).toEqual(['f2', 'f1', 'f0', 'old'])
  })
  it('the dog bookend is earned at Best friend', () => {
    expect(dogBookendEarned(899)).toBe(false)
    expect(dogBookendEarned(900)).toBe(true)
    expect(dogBookendEarned(undefined)).toBe(false)
  })
})

describe('where they stand', () => {
  it('a series trophy after the last of its books on the shelf, at most two by one book', () => {
    const order = [book('a'), book('b'), book('c')]
    const anchors = treasureAnchors(order, [
      { kind: 'trophy', bookIds: ['c', 'a'] },
      { kind: 'sword', bookIds: ['b'] },
      { kind: 'lamp', bookIds: ['b'] },
      { kind: 'globe', bookIds: ['b'] },
      { kind: 'heart', bookIds: ['gone'] },
    ])
    expect([...anchors].map(([id, list]) => [id, list.map((p) => p.kind)])).toEqual([
      ['c', ['trophy']],
      ['b', ['sword', 'lamp']],
    ])
  })

  type Box = { what: string; row: number; x0: number; x1: number }
  /** what stands along each row, as spans along the shelf (a leaning book by its corners) */
  const spans = (l: ShelfLayout): Box[] => {
    const out: Box[] = []
    for (const [id, s] of l.slots) {
      const f = footprint(l.dims.get(id)!, s.pose)
      const a = Math.abs(s.lean ?? 0)
      const half = (f.along * Math.cos(a) + f.up * Math.sin(a)) / 2
      out.push({ what: id, row: s.row, x0: s.x - half, x1: s.x + half })
    }
    for (const b of l.bookends ?? []) out.push({ what: 'bookend', row: b.row, x0: b.x - BOOKEND.w / 2, x1: b.x + BOOKEND.w / 2 })
    for (const c of l.companions ?? []) out.push({ what: `cd:${c.id}`, row: c.row, x0: c.x - SLIM_CD.h * Math.sin(c.lean) / 2 - SLIM_CD.t / 2, x1: c.x + SLIM_CD.h * Math.sin(c.lean) / 2 + SLIM_CD.t / 2 })
    return out
  }

  const many = Array.from({ length: 40 }, (_, i) =>
    read(`b${i}`, day(i), { rating: i % 3 === 0 ? 5 : 3, genres: [['Fantasy', 'Mystery', 'Romance', 'Horror'][i % 4]], ...(i % 7 === 0 && { formats: ['paperback', 'storytel'] }) }),
  )
  const places = treasurePlaces(splitTreasures(shelfTreasures(many)).shelf)

  it('stands right after its book, on its shelf, and never in a book, a CD case or a bookend', () => {
    const l = computeLayout(many, { innerWidth: 1.4, minRows: 3 }, undefined, [], { treasures: places })
    expect(l.treasures?.length).toBeGreaterThan(0)
    const others = spans(l)
    for (const t of l.treasures!) {
      const x0 = t.x - TREASURE.w / 2
      const x1 = t.x + TREASURE.w / 2
      expect(x0).toBeGreaterThanOrEqual(-l.innerWidth / 2 - 1e-6)
      expect(x1).toBeLessThanOrEqual(l.innerWidth / 2 + 1e-6)
      expect(t.floorY).toBeLessThanOrEqual(rowFloorY(t.row, l.rows) + 1e-9)
      expect(l.slots.get(t.id)!.row).toBe(t.row)
      for (const o of others) if (o.row === t.row) expect(Math.min(x1, o.x1) - Math.max(x0, o.x0), `${t.kind} after ${t.id} in ${o.what}`).toBeLessThan(2e-4)
    }
    // treasures never stand in each other either
    for (const a of l.treasures!) for (const b of l.treasures!) if (a !== b && a.row === b.row) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(TREASURE.w - 1e-9)
  })

  it('never adds a shelf, and not shown without life on the shelf', () => {
    const plain = computeLayout(many, { innerWidth: 0.6, minRows: 2 }, undefined, ['koala'], {})
    const withT = computeLayout(many, { innerWidth: 0.6, minRows: 2 }, undefined, ['koala'], { treasures: places })
    expect(withT.rows).toBe(plain.rows)
    expect(computeLayout(many, { innerWidth: 1.4, minRows: 3 }, undefined, [], null).treasures).toBeUndefined()
  })

  it('not next to a book she laid flat', () => {
    const books = [read('x', '2026-01-01', { rating: 5, pose: 'flat' }), book('y')]
    const l = computeLayout(books, { innerWidth: 1.4, minRows: 3 }, undefined, [], { treasures: treasurePlaces(shelfTreasures(books)) })
    expect(l.treasures).toBeUndefined()
  })
})
