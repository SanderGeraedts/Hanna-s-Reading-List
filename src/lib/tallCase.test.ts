import { describe, expect, it } from 'vitest'
import { SHELF, caseHeightOf, rowFloorY } from './shelfLayout'
import {
  AVG_SPINE,
  BOOKS_PER_SHELF,
  READABLE_SPINE_PX,
  ROOM_BESIDE,
  TALL_WINDOW,
  booksPerShelf,
  caseScrolls,
  caseTopY,
  floorViewY,
  rowMiddleY,
  rowsToFill,
  shelfScrollY,
  tallCaseInnerWidth,
  tallScroll,
  tallWindow,
  viewStart,
} from './tallCase'

describe('the tall computer bookcase (D-0134)', () => {
  it('takes 25 to 30 books a shelf, more on a wider screen, as many as stay readable', () => {
    let last = 0
    for (const w of [800, 1024, 1280, 1440, 1680, 1920, 2560, 3840]) {
      const n = booksPerShelf(w)
      expect(n).toBeGreaterThanOrEqual(BOOKS_PER_SHELF.min)
      expect(n).toBeLessThanOrEqual(BOOKS_PER_SHELF.max)
      expect(n).toBeGreaterThanOrEqual(last)
      last = n
      // above the least, every spine is readable
      if (n > BOOKS_PER_SHELF.min) expect((AVG_SPINE * w) / (n * AVG_SPINE + 0.08 + ROOM_BESIDE)).toBeGreaterThanOrEqual(READABLE_SPINE_PX)
    }
    expect(booksPerShelf(1024)).toBe(BOOKS_PER_SHELF.min)
    expect(booksPerShelf(3840)).toBe(BOOKS_PER_SHELF.max)
  })

  it('the view starts at the floor, but at the top of a short scroll of the built-in case (T-0285 Review)', () => {
    expect(viewStart(0.8, 3, true)).toBe(0.8)
    expect(viewStart(0.8, 1.05, true)).toBe(1.05)
    expect(viewStart(0.8, 1.06, true)).toBe(0.8)
    expect(viewStart(0.8, 0.8, true)).toBe(0.8)
    // a phone on its side keeps starting at the floor
    expect(viewStart(0.8, 1, false)).toBe(0.8)
  })

  it('a width in 5 cm steps', () => {
    for (const w of [1024, 1920, 2560]) {
      const x = tallCaseInnerWidth(w)
      expect(Math.abs(x * 20 - Math.round(x * 20))).toBeLessThan(1e-9)
      expect(x).toBeGreaterThan(0.9)
      expect(x).toBeLessThan(1.15)
    }
  })

  it('a floor point nearer the camera sits lower on the screen, so it lets the camera look less high', () => {
    const tan = Math.tan((35 / 2) * (Math.PI / 180))
    const atCase = floorViewY([{ y: 0, dz: 0 }], 3, tan, 0.025)
    const near = floorViewY([{ y: 0, dz: 0.5 }], 3, tan, 0.025)
    expect(near).toBeLessThan(atCase)
    expect(floorViewY([{ y: 0, dz: 0.5 }, { y: 0, dz: 0 }], 3, tan, 0.025)).toBe(near)
    // the bottom edge at that depth is exactly the margin below the point
    const half = tan * (3 - 0.5)
    expect(near - half).toBeCloseTo(0 - 2 * 0.025 * half, 9)
  })

  it('scrolls from the floor strip up to the case top, or not at all when it fits', () => {
    expect(tallScroll(3, 0.8)).toEqual({ min: 0.8, max: 3 })
    expect(tallScroll(0.7, 0.8)).toEqual({ min: 0.7, max: 0.7 })
    expect(caseTopY(2, 0.1, 1.6, 0.14)).toBeCloseTo(2 + 0.1 - 1.6 * 0.36, 9)
    expect(caseScrolls(false, 0.8, 3)).toBe(true)
    expect(caseScrolls(false, 0.8, 0.82)).toBe(false)
    expect(caseScrolls(true, 0.8, 3)).toBe(false)
  })

  it('fills the view with shelves: no half screen of empty floor', () => {
    const o = { floorY: 0.8, viewH: 1.8, topShare: 0.14, rowHeight: SHELF.rowHeight, board: SHELF.board, base: SHELF.base, crown: 0.17, least: 3 }
    const rows = rowsToFill(o)
    const caseHeight = caseHeightOf(rows) + o.crown
    // at that height the top of the scroll is within half a shelf of its bottom
    expect(Math.abs(caseTopY(caseHeight, 0, o.viewH, o.topShare) - o.floorY)).toBeLessThanOrEqual(SHELF.rowHeight / 2 + 1e-9)
    expect(rowsToFill({ ...o, viewH: 0.5, floorY: 0.1 })).toBe(3)
  })

  it('goes to the middle of a shelf, within the scroll', () => {
    for (const rows of [3, 6, 9])
      for (let r = 0; r < rows; r++) {
        const mid = rowMiddleY(r, rows)
        expect(mid).toBeGreaterThan(rowFloorY(r, rows))
        expect(mid).toBeLessThan(rowFloorY(r, rows) + SHELF.rowHeight)
      }
    expect(rowMiddleY(0, 4, SHELF.rowHeight, SHELF.board, SHELF.base)).toBe(rowMiddleY(0, 4))
    expect(shelfScrollY(5, 0.8, 3)).toBe(3)
    expect(shelfScrollY(0.1, 0.8, 3)).toBe(0.8)
    expect(shelfScrollY(2, 0.8, 3)).toBe(2)
  })
})

describe('the tall window beside the case (Hanna, 2 December)', () => {
  it('grows with the case, its sill staying above the lamp and her basket', () => {
    let last = 0
    for (const top of [1.43, 1.87, 2.75, 3.63]) {
      const w = tallWindow(top)
      expect(w.sill).toBe(TALL_WINDOW.sill)
      expect(w.h).toBeGreaterThanOrEqual(last)
      last = w.h
      expect(w.sill + w.h).toBeLessThanOrEqual(Math.max(top - TALL_WINDOW.below, TALL_WINDOW.sill + TALL_WINDOW.least) + 1e-9)
      // taller than wide, a rectangle, with panes about 30 cm high
      expect(w.h).toBeGreaterThan(w.w)
      expect(w.panes).toBeGreaterThanOrEqual(2)
      if (w.panes > 2) expect(w.glassH / w.panes).toBeGreaterThan(0.2)
      expect(w.glassH / w.panes).toBeLessThan(0.5)
    }
    expect(tallWindow(3.63).h).toBeGreaterThan(2)
  })

  it('never shorter than 30 cm, never wider than 30 cm', () => {
    expect(tallWindow(1).h).toBe(TALL_WINDOW.least)
    expect(tallWindow(9).w).toBe(TALL_WINDOW.maxW)
    expect(tallWindow(1).w).toBe(TALL_WINDOW.minW)
  })
})
