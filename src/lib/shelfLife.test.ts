import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  ANIMAL_BOOKENDS,
  DOG_BEST_FRIEND,
  PLAIN_BOOKENDS,
  REAL_BOOKENDS,
  JUST_READ_DAYS,
  bookendMix,
  earnedBookends,
  hasListenCopy,
  justReadBook,
  leanAngle,
  leaned,
  LEAN,
  neighbourTips,
  seriesFinishedCount,
  stepDrop,
  tipOffset,
} from './shelfLife'

/** BOOKS B, life on the shelf: the pure parts (Hanna's choices of 29 November 2026). */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A. Writer'], color: '#335577', status: 'want', addedAt: 0, ...extra })

/** The corners of a w × h rectangle centred at (cx, cy), turned by `a` (positive: anticlockwise). */
function corners(cx: number, cy: number, w: number, h: number, a: number) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([x, y]) => ({ x: cx + x * c - y * s, y: cy + x * s + y * c }))
}

describe('a paper book she also listens to', () => {
  it('gets a slim CD case: paper plus Storytel or an audiobook', () => {
    expect(hasListenCopy(book('a', { formats: ['paperback', 'storytel'] }))).toBe(true)
    expect(hasListenCopy(book('b', { formats: ['hardcover', 'audiobook'] }))).toBe(true)
  })
  it('gets none when it is only paper, only a listen, or an e-book with a listen', () => {
    expect(hasListenCopy(book('a', { formats: ['paperback'] }))).toBe(false)
    expect(hasListenCopy(book('b', { formats: ['storytel'] }))).toBe(false)
    expect(hasListenCopy(book('c', { formats: ['ebook', 'audiobook'] }))).toBe(false)
    expect(hasListenCopy(book('d'))).toBe(false)
  })
})

describe('the just-read face-out', () => {
  const today = '2026-11-30'
  it('is her most recently finished book, for a week', () => {
    const books = [book('old', { status: 'read', finished: ['2026-11-20'] }), book('new', { status: 'read', finished: ['2026-01-02', '2026-11-28'] }), book('mid', { status: 'read', finished: ['2026-11-26'] })]
    expect(justReadBook(books, today)?.id).toBe('new')
  })
  it('counts sleep reads (looks, not a reward)', () => {
    expect(justReadBook([book('s', { status: 'read', sleepRead: true, finished: ['2026-11-29'] })], today)?.id).toBe('s')
  })
  it('is gone after 7 days, while she reads it again, and for a wish', () => {
    const last = `2026-11-${30 - JUST_READ_DAYS}`
    expect(justReadBook([book('a', { status: 'read', finished: [last] })], today)).toBeUndefined()
    expect(justReadBook([book('b', { status: 'reading', finished: ['2026-11-29'] })], today)).toBeUndefined()
    expect(justReadBook([book('c', { status: 'read', wish: true, finished: ['2026-11-29'] })], today)).toBeUndefined()
    expect(justReadBook([book('d', { status: 'read', finished: ['2026-12-01'] })], today)).toBeUndefined()
  })
  it('breaks a tie the same way every time', () => {
    const books = [book('b', { status: 'read', finished: ['2026-11-29'] }), book('a', { status: 'read', finished: ['2026-11-29'] })]
    expect(justReadBook(books, today)?.id).toBe(justReadBook([...books].reverse(), today)?.id)
  })
})

describe('a leaning book', () => {
  const t = 0.03
  const h = 0.3
  it('leaning left stands on its bottom corner and rests its left edge on a shorter neighbour', () => {
    const a = 0.12
    const contact = 0.22
    const l = leaned(t, h, a, contact)
    const c = corners(l.cx, l.cy, t, h, a)
    // its lowest corner is on the shelf floor, nothing below it
    expect(Math.min(...c.map((p) => p.y))).toBeCloseTo(0, 9)
    // its left edge passes through the neighbour's top corner at (0, contact): x = 0 there
    const [bl, , , tl] = c
    const k = (contact - bl.y) / (tl.y - bl.y)
    expect(bl.x + k * (tl.x - bl.x)).toBeCloseTo(0, 9)
    // and the right end is its bottom-right corner
    expect(l.end).toBeCloseTo(Math.max(...c.map((p) => p.x)), 9)
  })
  it('leaning left on a taller neighbour touches it with its own top corner', () => {
    const a = 0.1
    const l = leaned(t, h, a, 1)
    const c = corners(l.cx, l.cy, t, h, a)
    expect(Math.min(...c.map((p) => p.x))).toBeCloseTo(0, 9)
  })
  it('leaning right rests on the bookend whose face is at its end', () => {
    const a = -0.11
    const bookend = 0.16
    const l = leaned(t, h, a, bookend)
    const c = corners(l.cx, l.cy, t, h, a)
    expect(Math.min(...c.map((p) => p.y))).toBeCloseTo(0, 9)
    // its lifted bottom-left corner is where its room starts
    expect(Math.min(...c.map((p) => p.x))).toBeCloseTo(0, 9)
    // its right edge crosses the bookend's height exactly at `end`
    const [, br, tr] = c
    const k = (bookend - br.y) / (tr.y - br.y)
    expect(br.x + k * (tr.x - br.x)).toBeCloseTo(l.end, 9)
  })
  it('tips gently, 5 to 7.5 degrees, the same every time', () => {
    for (const id of ['a', 'b', 'xyz', 'demo-12']) {
      const a = leanAngle(id, 1)
      expect(a).toBeGreaterThanOrEqual(LEAN.min)
      expect(a).toBeLessThanOrEqual(LEAN.max)
      expect(leanAngle(id, -1)).toBe(-a)
      expect(leanAngle(id, 1)).toBe(a)
    }
  })
})

describe('neighbours tipping into the gap of a taken-out book', () => {
  it('keeps the bottom corner on the side it tips to where it was', () => {
    const t = 0.04
    const h = 0.3
    for (const a of [0.08, -0.08]) {
      const o = tipOffset(t, h, a)
      const c = corners(o.dx, h / 2 + o.dy, t, h, a)
      const pivot = a > 0 ? { x: -t / 2, y: 0 } : { x: t / 2, y: 0 }
      expect(c.some((p) => Math.abs(p.x - pivot.x) < 1e-9 && Math.abs(p.y - pivot.y) < 1e-9)).toBe(true)
    }
  })
  it('tips the left one right and the right one left, each into its half of the gap', () => {
    const row = [
      { id: 'l', t: 0.03, h: 0.3 },
      { id: 'open', t: 0.05, h: 0.28 },
      { id: 'r', t: 0.03, h: 0.25 },
      { id: 'far', t: 0.03, h: 0.25 },
    ]
    const tips = neighbourTips(row, 'open')
    expect(tips.get('l')!).toBeLessThan(0)
    expect(tips.get('r')!).toBeGreaterThan(0)
    expect(tips.has('far')).toBe(false)
    // the tops move at most 45% of the gap each, so they never meet
    expect(0.3 * Math.sin(-tips.get('l')!) + 0.25 * Math.sin(tips.get('r')!)).toBeLessThanOrEqual(0.05 * 0.9 + 1e-9)
  })
  it('tips nothing for a book that is not in the row, and only one side at a row end', () => {
    expect(neighbourTips([{ id: 'a', t: 0.03, h: 0.3 }], 'x').size).toBe(0)
    const tips = neighbourTips(
      [
        { id: 'a', t: 0.03, h: 0.3 },
        { id: 'b', t: 0.03, h: 0.3 },
      ],
      'a',
    )
    expect([...tips.keys()]).toEqual(['b'])
  })
})

describe('bookends', () => {
  it('earns her dog at Best friend, a darts trophy, one per 5 series and a grown creature', () => {
    expect(earnedBookends({})).toEqual([])
    expect(earnedBookends({ dogPoints: DOG_BEST_FRIEND - 1 })).toEqual([])
    expect(earnedBookends({ dogPoints: DOG_BEST_FRIEND, dartsTitle: true, seriesFinished: 11, creatureGrown: true })).toEqual(['dog', 'darts', 'series', 'series', 'creature'])
  })
  it('deals the earned ones out once each, mixed with the animals, the same every time', () => {
    const earned = earnedBookends({ dogPoints: 1000, dartsTitle: true, seriesFinished: 5 })
    const mix = bookendMix(earned, 9)
    expect(mix).toHaveLength(9)
    expect(mix).toEqual(bookendMix(earned, 9))
    for (const e of earned) expect(mix.filter((k) => k === e)).toHaveLength(1)
    expect(mix.filter((k) => (PLAIN_BOOKENDS as readonly string[]).includes(k))).toHaveLength(9 - earned.length)
  })
  it('still shows every earned one when there are only as many shelves as earned bookends', () => {
    const earned = earnedBookends({ dogPoints: 1000, dartsTitle: true })
    expect([...bookendMix(earned, 2)].sort()).toEqual(['darts', 'dog'])
  })
  it('without earned ones, only animals and real bookends', () => {
    expect(bookendMix([], 4).every((k) => (PLAIN_BOOKENDS as readonly string[]).includes(k))).toBe(true)
  })
  it('mixes real oak, iron and marble bookends in with the animals (T-0227, realer books)', () => {
    const mix = bookendMix([], PLAIN_BOOKENDS.length)
    // every plain kind once on as many shelves as there are kinds: the animals stay, the real ones join
    expect([...mix].sort()).toEqual([...PLAIN_BOOKENDS].sort())
    for (const real of REAL_BOOKENDS) expect(mix).toContain(real)
    for (const animal of ANIMAL_BOOKENDS) expect(mix).toContain(animal)
  })
  it('counts a series as finished when every book of it is read', () => {
    const books = [
      book('a1', { status: 'read' }),
      book('a2', { status: 'read', finished: ['2026-01-01'] }),
      book('b1', { status: 'read' }),
      book('b2', { status: 'want' }),
      book('c1', { status: 'want', readCount: 1 }),
    ]
    const key = (b: Book) => b.id[0]
    expect(seriesFinishedCount(books, key)).toBe(2)
  })
})

describe('a new book dropping into its place', () => {
  const run = (d: { height: number; wait: number; speed: number }, seconds: number, opts: { held?: boolean; skip?: boolean } = {}) => {
    for (let t = 0; t < seconds; t += 1 / 60) stepDrop(d, 1 / 60, opts)
    return d
  }
  it('waits while the Add dialog is open, then falls the whole way once it closes', () => {
    const d = { height: 0.5, wait: 0, speed: 0 }
    // added while the dialog is open: ten seconds later it still hangs above its place
    run(d, 10, { held: true })
    expect(d.height).toBe(0.5)
    // the dialog closes: now it falls, and is home within a second
    run(d, 0.1)
    expect(d.height).toBeLessThan(0.5)
    expect(d.height).toBeGreaterThan(0)
    run(d, 1)
    expect(d.height).toBe(0)
  })
  it('a batch falls one after another, like rain, counting the turns only once the shelf shows', () => {
    const first = { height: 0.5, wait: 0, speed: 0 }
    const third = { height: 0.5, wait: 0.28, speed: 0 }
    run(first, 5, { held: true })
    run(third, 5, { held: true })
    expect(third.wait).toBeCloseTo(0.28, 9)
    run(first, 0.25)
    run(third, 0.25)
    expect(first.height).toBeLessThan(0.5)
    expect(third.height).toBe(0.5)
    run(third, 1.2)
    expect(third.height).toBe(0)
  })
  it('a tap lands it at once', () => {
    expect(stepDrop({ height: 0.5, wait: 1, speed: 0 }, 1 / 60, { skip: true, held: true }).height).toBe(0)
  })
})
