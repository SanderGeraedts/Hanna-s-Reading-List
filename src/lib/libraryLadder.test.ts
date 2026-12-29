import { describe, expect, it } from 'vitest'
import { LADDER, LET_GO, TRAY, handHolds, ladderDragX, ladderOutAt, ladderReach, ladderShape, ladderShows, ladderStep, ladderTarget, scrollShare, trayHeight, trayOrder } from './libraryLadder'
import { BOOK_HEIGHT, MAX_COVER_W } from './shelfLayout'
import { STACK_JITTER } from './shelfNudges'

describe('the rolling library ladder (D-0134 §4)', () => {
  it('shows whenever her switch is on, on the phone too (4 Dec 2026)', () => {
    expect(ladderShows(true)).toBe(true)
    expect(ladderShows(false)).toBe(false)
  })

  it('rolls with the scroll: the left end at the floor, the right end at the top', () => {
    const reach = ladderReach(1.1)
    expect(ladderTarget({ innerWidth: 1.1, share: 0, panX: 0, zoomed: false, openX: null })).toBeCloseTo(-reach, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 1, panX: 0, zoomed: false, openX: null })).toBeCloseTo(reach, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 0.5, panX: 0, zoomed: false, openX: null })).toBeCloseTo(0, 9)
    expect(scrollShare(null, 0, 1)).toBe(0)
    expect(scrollShare(2, 1, 3)).toBe(0.5)
    expect(scrollShare(9, 1, 3)).toBe(1)
    expect(scrollShare(2, 2, 2)).toBe(0)
  })

  it('zoomed in it goes to the part in view; an opened book wins; never off the rail', () => {
    expect(ladderTarget({ innerWidth: 1.1, share: 0, panX: 0.2, zoomed: true, openX: null })).toBe(0.2)
    expect(ladderTarget({ innerWidth: 1.1, share: 0, panX: 0.2, zoomed: true, openX: -0.1 })).toBe(-0.1)
    const reach = ladderReach(1.1)
    expect(ladderTarget({ innerWidth: 1.1, share: 0, panX: 0, zoomed: false, openX: 0.54 })).toBe(reach)
    expect(reach + LADDER.w / 2).toBeLessThan(1.1 / 2)
  })

  it('slides eased, and jumps with reduced motion', () => {
    const one = ladderStep(0, 1, 1 / 60, false)
    expect(one).toBeGreaterThan(0)
    expect(one).toBeLessThan(0.1)
    expect(ladderStep(0, 1, 1 / 60, true)).toBe(1)
    let x = 0
    for (let i = 0; i < 400; i++) x = ladderStep(x, 1, 1 / 60, false)
    expect(x).toBe(1)
  })

  it('hangs from the rail, leans out to the floor, with rungs all the way up', () => {
    const s = ladderShape(3.11)
    expect(s.top).toBeCloseTo(3.11 - LADDER.railDown, 9)
    expect(s.foot).toBeGreaterThan(0.2)
    expect(s.foot).toBeLessThan(0.5)
    expect(s.length * Math.cos(s.angle)).toBeCloseTo(s.top, 9)
    expect(s.rungs[0]).toBeCloseTo(LADDER.rungEvery, 9)
    expect(s.rungs[s.rungs.length - 1]).toBeLessThan(s.top)
    expect(s.rungs.length).toBeGreaterThan(8)
    // the ladder's front comes out further near the floor
    expect(ladderOutAt(0, 3.11)).toBeGreaterThan(ladderOutAt(2, 3.11))
    expect(ladderOutAt(s.top, 3.11)).toBeCloseTo(LADDER.railOut, 9)
  })
})

describe('the tray on the ladder: her Now-reading books (Hanna, 2 December)', () => {
  const b = (id: string, extra: { readingLog?: Record<string, number>; started?: string[]; addedAt?: number } = {}) => ({ id, ...extra })

  it('carries the Now-reading books, the one she read most recently on top', () => {
    const books = [
      b('a', { readingLog: { '2026-11-20': 30, '2026-11-28': 12 } }),
      b('b', { readingLog: { '2026-12-01': 40 } }),
      b('c', { started: ['2026-11-30'] }),
    ]
    expect(trayOrder(books, ['a', 'b', 'c'])).toEqual(['b', 'c', 'a'])
  })

  it('only the stack’s books, in the stack’s order on a tie; a day with 0 pages does not count', () => {
    const books = [b('a', { readingLog: { '2026-12-02': 0, '2026-11-01': 5 } }), b('b', { readingLog: { '2026-11-01': 9 } }), b('x', { readingLog: { '2026-12-02': 50 } })]
    expect(trayOrder(books, ['b', 'a'])).toEqual(['b', 'a'])
    expect(trayOrder(books, ['a', 'b', 'gone'])).toEqual(['a', 'b'])
  })

  it('falls back to when the book was added', () => {
    const books = [b('old', { addedAt: Date.UTC(2026, 0, 1) }), b('new', { addedAt: Date.UTC(2026, 10, 1) }), b('none')]
    expect(trayOrder(books, ['none', 'old', 'new'])).toEqual(['new', 'old', 'none'])
  })

  it('hangs a little below the middle of the view, on the ladder', () => {
    expect(trayHeight(2, 3)).toBeCloseTo(1.7, 9)
    expect(trayHeight(0.4, 3)).toBe(LADDER.rungEvery * 2)
    expect(trayHeight(5, 3)).toBe(2.75)
  })

  it('the tray holds the tallest and the widest book of a stack laid by hand (T-0283)', () => {
    expect(TRAY.w / 2).toBeGreaterThanOrEqual(BOOK_HEIGHT.max / 2 + STACK_JITTER)
    expect(TRAY.d).toBeGreaterThanOrEqual(MAX_COVER_W)
  })

  it('moves by hand along the rail with her pointer, never off it (Hanna, 2 December)', () => {
    const reach = ladderReach(1.1)
    expect(ladderDragX(0, 0.2, 0.35, 1.1)).toBeCloseTo(0.15, 9)
    expect(ladderDragX(-0.1, 0.4, 0.2, 1.1)).toBeCloseTo(-0.3, 9)
    expect(ladderDragX(0, 0, 5, 1.1)).toBeCloseTo(reach, 9)
    expect(ladderDragX(0, 0, -5, 1.1)).toBeCloseTo(-reach, 9)
    expect(ladderDragX(0.1, 0.3, 0.3, 1.1)).toBeCloseTo(0.1, 9)
  })

  it('stays where she put it until she scrolls a fair bit or opens a book, then follows again', () => {
    const hand = { x: 0.2, scrollY: 1.5, panX: 0 }
    expect(handHolds(hand, { scrollY: 1.5, panX: 0 }, false)).toBe(true)
    expect(handHolds(hand, { scrollY: 1.5 + LET_GO * 0.8, panX: 0 }, false)).toBe(true)
    expect(handHolds(hand, { scrollY: 1.5 - LET_GO * 1.1, panX: 0 }, false)).toBe(false)
    expect(handHolds(hand, { scrollY: 1.5, panX: LET_GO * 1.1 }, false)).toBe(false)
    expect(handHolds(hand, { scrollY: 1.5, panX: 0 }, true)).toBe(false)
    expect(handHolds(null, { scrollY: 1.5, panX: 0 }, false)).toBe(false)
    // while it holds, the hand's place wins over the scroll; an open book wins over both
    const reach = ladderReach(1.1)
    expect(ladderTarget({ innerWidth: 1.1, share: 1, panX: 0, zoomed: false, openX: null, hand: -0.2 })).toBeCloseTo(-0.2, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 1, panX: 0, zoomed: false, openX: null, hand: null })).toBeCloseTo(reach, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 1, panX: 0, zoomed: false, openX: 0.1, hand: -0.2 })).toBeCloseTo(0.1, 9)
  })
})
