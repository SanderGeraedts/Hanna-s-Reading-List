import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { byteSize } from './extras'
import {
  NOOK_BUDGET,
  NOOK_YEARS_KEPT,
  PIECES,
  PIECE_COUNT,
  SPOTS,
  SPOT_COUNT,
  basketOf,
  cleanNook,
  closePast,
  cornerOf,
  describeCorner,
  earnedIn,
  emptyCorner,
  graceYear,
  headerLine,
  keepPiece,
  mergeNook,
  nextPieceText,
  nookLook,
  nookOpen,
  offerFor,
  packCorner,
  parseCorner,
  pastYears,
  pieceChar,
  placePiece,
  spotOf,
  waitingOf,
  withCorner,
} from './nook'
import type { Corner, Nook } from './nook'
import { NOOK_PREVIEWS, nookDemoBooks, nookDemoNook } from './nookDemo'

/** 🛋️ The Reading nook (T-0254): pieces, earning, the pick of three, placing, years and the saved key. */

const keepAll = (pieces: readonly number[]): Corner => pieces.reduce((c, p) => keepPiece(c, p).corner, emptyCorner())
const fin = (id: string, day: string, pages: number, extra: Partial<Book> = {}): Book => ({
  id,
  title: id,
  authors: [],
  color: '#000',
  status: 'read',
  addedAt: 1,
  editedAt: 1,
  pages,
  finished: [day],
  ...extra,
})

describe('the pieces', () => {
  it('12 spots of 5 pieces, every name at most 18 characters and different', () => {
    expect(SPOTS).toHaveLength(12)
    expect(PIECES).toHaveLength(60)
    expect(new Set(PIECES).size).toBe(60)
    for (const n of PIECES) expect(n.length).toBeLessThanOrEqual(18)
    expect(spotOf(0)).toBe(0)
    expect(spotOf(59)).toBe(11)
    expect(PIECES[spotOf(PIECES.indexOf('Sleeping dog')) * 5]).toBe('Book stack')
  })
})

describe('earning (derived from the books)', () => {
  it('a piece per finished book (re-reads and sleep reads count), per 300 pages and per 3 reading days, only in that year', () => {
    const books = [
      fin('a', '2027-01-03', 250, { readingLog: { '2027-01-01': 10, '2027-01-02': 10 } }),
      fin('b', '2027-02-03', 200, { finished: ['2027-02-03', '2027-03-03'], readCount: 2, readingLog: { '2027-02-01': 5 } }),
      fin('s', '2027-03-04', 30, { sleepRead: true }),
      fin('old', '2026-12-30', 900, { readingLog: { '2026-12-29': 40 } }),
    ]
    const e = earnedIn(books, 2027)
    expect(e.finished).toBe(4)
    expect(e.pages).toBe(250 + 400 + 30)
    expect(e.days).toBe(3)
    expect(e.earned).toBe(4 + 2 + 1)
    // kept days count as reading days
    expect(earnedIn(books, 2027, new Set(['2027-05-05', '2027-05-06', '2027-05-07'])).days).toBe(6)
    // nothing before 2027
    expect(earnedIn(books, 2026).earned).toBe(0)
  })

  it('says what the next piece needs', () => {
    expect(nextPieceText({ finished: 1, pages: 180, days: 2, earned: 1 })).toBe('Next piece: 120 more pages, 1 more reading day, or finish a book.')
    expect(nextPieceText({ finished: 0, pages: 0, days: 0, earned: 0 })).toBe('Next piece: 300 more pages, 3 more reading days, or finish a book.')
  })

  it('waiting is earned minus kept, never more than the pieces left', () => {
    const c = keepAll([0, 5, 10])
    expect(waitingOf({ finished: 9, pages: 0, days: 0, earned: 9 }, c)).toBe(6)
    expect(waitingOf({ finished: 2, pages: 0, days: 0, earned: 2 }, c)).toBe(0)
    expect(waitingOf({ finished: 99, pages: 0, days: 0, earned: 99 }, c)).toBe(57)
    expect(headerLine(2027, c, 6)).toBe('2027 · 3 pieces · 6 to pick')
    expect(headerLine(2027, keepAll([1]), 0)).toBe('2027 · 1 piece')
  })
})

describe('pick 1 of 3', () => {
  it('the same three on a reload, three different spots, none she kept', () => {
    const c = keepAll([0, 5, 32])
    const a = offerFor(2027, c)
    expect(a).toEqual(offerFor(2027, { ...c }))
    expect(a).toHaveLength(3)
    expect(new Set(a.map(spotOf)).size).toBe(3)
    for (const p of a) expect(c.kept).not.toContain(p)
    // the next pick (one more kept) and another year give other offers
    expect(offerFor(2027, keepPiece(c, a[0]).corner)).not.toEqual(a)
    expect(offerFor(2028, c)).not.toEqual(a)
  })

  it('fewer than three left: what is left; none left: nothing', () => {
    const all = Array.from({ length: PIECE_COUNT }, (_, i) => i)
    expect(offerFor(2027, keepAll(all.slice(0, 58))).sort()).toEqual([58, 59])
    expect(offerFor(2027, keepAll(all))).toEqual([])
  })

  it('a kept piece goes into its empty spot, otherwise into the Basket', () => {
    let r = keepPiece(emptyCorner(), 0)
    expect(r.placed).toBe(true)
    expect(r.corner.spots[0]).toBe(0)
    r = keepPiece(r.corner, 3)
    expect(r.placed).toBe(false)
    expect(r.corner.spots[0]).toBe(0)
    expect(basketOf(r.corner)).toEqual([3])
    // keeping the same piece twice does nothing
    expect(keepPiece(r.corner, 3).corner).toEqual(r.corner)
  })
})

describe('placing and swapping', () => {
  it('a swap sends the old piece back to the Basket; Leave empty empties the spot', () => {
    let c = keepAll([0, 3])
    c = placePiece(c, 0, 3)
    expect(c.spots[0]).toBe(3)
    expect(basketOf(c)).toEqual([0])
    c = placePiece(c, 0, null)
    expect(c.spots[0]).toBeNull()
    expect(basketOf(c)).toEqual([0, 3])
  })

  it("a piece only fits its own spot, and only once she kept it", () => {
    const c = keepAll([0, 5])
    expect(placePiece(c, 1, 0)).toBe(c)
    expect(placePiece(c, 0, 4)).toBe(c)
  })
})

describe('years', () => {
  it('opens on 1 January 2027; last year may be picked from until 7 January; past corners from 2027', () => {
    expect(nookOpen('2026-12-31')).toBe(false)
    expect(nookOpen('2027-01-01')).toBe(true)
    expect(graceYear('2027-01-03')).toBeNull()
    expect(graceYear('2028-01-07')).toBe(2027)
    expect(graceYear('2028-01-08')).toBeNull()
    expect(pastYears('2027-06-01')).toEqual([])
    expect(pastYears('2029-02-01')).toEqual([2028, 2027])
  })

  it('a year that is over (after its grace days) is closed to its spots, and still shows', () => {
    const c = keepAll([0, 3, 5])
    const nook: Nook = { at: 5, y: { 2027: packCorner(c) } }
    expect(closePast(nook, '2028-01-05')).toBe(nook)
    const closed = closePast(nook, '2028-01-08')!
    expect(closed.y['2027']).toBe(packCorner(c).split('|')[1])
    const back = cornerOf(closed, 2027)
    expect(back.closed).toBe(true)
    expect(back.spots).toEqual(c.spots)
    expect(basketOf(back)).toEqual([])
    // a closed corner takes no picks or swaps
    expect(keepPiece(back, 9).corner).toBe(back)
    expect(placePiece(back, 0, null)).toBe(back)
  })
})

describe('the saved key `nook`', () => {
  it('packs and parses a corner; bad pieces and wrong spots are dropped', () => {
    const c = keepAll([0, 5, 59, 3])
    expect(parseCorner(packCorner(c))).toEqual(c)
    // a piece in the wrong spot, a piece not kept, repeats and junk
    const odd = parseCorner(`05${pieceChar(5)}#|5${pieceChar(10)}-----------`)!
    expect(odd.kept).toEqual([0, 5])
    expect(odd.spots[0]).toBeNull()
    expect(odd.spots[1]).toBeNull()
    expect(parseCorner(42)).toBeUndefined()
    expect(parseCorner('short')).toBeUndefined()
  })

  it('cleans years before 2027 and anything that is not a year away', () => {
    expect(cleanNook({ at: 3, y: { 2026: '0|0-----------', x: 1 } })).toBeUndefined()
    expect(cleanNook('nope')).toBeUndefined()
    expect(cleanNook({ at: 3, y: { 2027: '0|0-----------' } })).toEqual({ at: 3, y: { 2027: '0|0-----------' } })
  })

  it("the worst case stays within 400 bytes: this year full, last year full, every older corner kept as far as it fits", () => {
    const all = Array.from({ length: PIECE_COUNT }, (_, i) => i)
    const full = packCorner({ ...keepAll(all), spots: Array.from({ length: SPOT_COUNT }, (_, s) => s * 5 + 4) })
    const y: Record<string, string> = {}
    for (let year = 2027; year < 2027 + 20; year++) y[year] = full
    const n = cleanNook({ at: Number.MAX_SAFE_INTEGER, y })!
    expect(byteSize(n)).toBeLessThanOrEqual(NOOK_BUDGET)
    const years = Object.keys(n.y).sort()
    expect(years.length).toBeLessThanOrEqual(NOOK_YEARS_KEPT)
    // the newest year is kept whole, the oldest went first
    expect(n.y[years[years.length - 1]]).toBe(full)
    expect(years[years.length - 1]).toBe('2046')
    // this year whole and twelve past corners fit
    const thirteen: Record<string, string> = {}
    for (let year = 2027; year <= 2039; year++) thirteen[year] = year === 2039 ? full : full.split('|')[1]
    expect(Object.keys(cleanNook({ at: Number.MAX_SAFE_INTEGER, y: thirteen })!.y)).toHaveLength(13)
  })

  it('merges per year: the longer kept wins, at a tie the newer copy; a closed corner beats an open one', () => {
    const a: Nook = { at: 10, y: { 2027: packCorner(keepAll([0, 5])), 2028: packCorner(keepAll([1])) } }
    const b: Nook = { at: 20, y: { 2027: packCorner(keepAll([0])), 2028: packCorner(keepAll([2])) } }
    const m = mergeNook(a, b)!
    expect(m.at).toBe(20)
    expect(cornerOf(m, 2027).kept).toEqual([0, 5])
    expect(cornerOf(m, 2028).kept).toEqual([2])
    expect(mergeNook(b, a)).toEqual(m)
    const closed: Nook = { at: 1, y: { 2027: packCorner({ ...keepAll([0]), closed: true }) } }
    expect(cornerOf(mergeNook(a, closed), 2027).closed).toBe(true)
    expect(mergeNook(undefined, a)).toEqual(cleanNook(a))
  })

  it('withCorner sets `at` to now, always after the last change', () => {
    const n = withCorner(undefined, 2027, keepAll([0]), 100)
    expect(n.at).toBe(100)
    expect(withCorner(n, 2027, keepAll([0, 5]), 50).at).toBe(101)
  })
})

describe('the look', () => {
  it('evening from 17:00; the season of the day; the dev server may force both', () => {
    expect(nookLook(new Date(2027, 4, 12, 16, 59))).toEqual({ evening: false, season: 'spring' })
    expect(nookLook(new Date(2027, 4, 12, 17, 0))).toEqual({ evening: true, season: 'spring' })
    expect(nookLook(new Date(2027, 11, 20, 10), '?nook=evening,summer', true)).toEqual({ evening: true, season: 'summer' })
    // only on the dev server
    expect(nookLook(new Date(2027, 11, 20, 10), '?nook=evening,summer', false)).toEqual({ evening: false, season: 'winter' })
  })

  it('describes a corner for a screen reader', () => {
    expect(describeCorner(2027, keepAll([0, 5]))).toBe('Your 2027 corner: rocking chair, heart cushion.')
    expect(describeCorner(2027, emptyCorner())).toBe('Your 2027 corner, without pieces of yours.')
  })
})

describe('the demos', () => {
  it('nook: 9 earned, 6 kept and placed, 3 waiting; full: every piece; next: 2 waiting from 2027', () => {
    for (const p of NOOK_PREVIEWS) expect(nookDemoBooks(p).every((b) => b.id.startsWith('demo-'))).toBe(true)
    const c = cornerOf(nookDemoNook('nook'), 2027)
    const e = earnedIn(nookDemoBooks('nook'), 2027)
    expect(e.earned).toBe(9)
    expect(c.kept).toHaveLength(6)
    expect(c.spots.filter((s) => s !== null)).toHaveLength(6)
    expect(waitingOf(e, c)).toBe(3)
    const full = cornerOf(nookDemoNook('nook-full'), 2027)
    expect(full.kept).toHaveLength(60)
    expect(full.spots.every((s) => s !== null)).toBe(true)
    expect(waitingOf(earnedIn(nookDemoBooks('nook-full'), 2027), full)).toBe(0)
    expect(waitingOf(earnedIn(nookDemoBooks('nook-next'), 2027), cornerOf(nookDemoNook('nook-next'), 2027))).toBe(2)
    expect(earnedIn(nookDemoBooks('nook-next'), 2028).earned).toBe(0)
    expect(nookDemoNook('nook-empty')).toBeUndefined()
  })
})
