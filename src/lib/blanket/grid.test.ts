import { describe, expect, it } from 'vitest'
import { TALL, WIDE, basketBody, drapeOn, edgeBoxes } from './bedShape'
import { STEPS, TAP, UNDER, dayGrid, gridOf, moveTo, nextStep, scrollFor, sideAt, stepOf } from './grid'

/** Rows, zoom steps and keys of the opened blanket, and the places to tap in the nook (T-0293, §4 to §6 of the design). */

describe('the rows of the opened blanket', () => {
  it('7 per row of 48 px at 390 px, 9 of 74 at 1280, never a square under 44 px', () => {
    expect(gridOf(43, 358)).toMatchObject({ cols: 7, rows: 7, start: 48 })
    expect(gridOf(43, 688)).toMatchObject({ cols: 9, rows: 5, start: 74 })
    expect(gridOf(43, 328)).toMatchObject({ cols: 6, start: 51 })
    expect(gridOf(43, 288)).toMatchObject({ cols: 6, start: 44 })
    for (let w = 260; w < 900; w++) {
      const g = gridOf(400, w)
      expect(g.start).toBeGreaterThanOrEqual(TAP)
      expect(g.cols * g.start).toBeLessThanOrEqual(w)
    }
  })

  it('fewer than ten squares lie three in a row, large but not larger than the window', () => {
    expect(gridOf(9, 358)).toMatchObject({ cols: 3, rows: 3, start: 110 })
    expect(gridOf(1, 688)).toMatchObject({ cols: 3, rows: 1, start: 150 })
    expect(gridOf(3, 288).start).toBe(88)
  })

  it("the days: 5 per row of 67 px at 390 px, 4 at 320, 7 of 92 at 1280; a short month is just its days", () => {
    expect(dayGrid(31, 358)).toMatchObject({ cols: 5, rows: 7, start: 67 })
    expect(dayGrid(31, 288)).toMatchObject({ cols: 4, start: 66 })
    expect(dayGrid(31, 688)).toMatchObject({ cols: 7, rows: 5, start: 92 })
    expect(dayGrid(3, 358)).toMatchObject({ cols: 3, rows: 1, start: 67 })
  })

  it('zooms in five equal steps to 88% of the width, also from between two steps', () => {
    const g = gridOf(43, 358)
    expect(g.full).toBe(315)
    const sides = Array.from({ length: STEPS }, (_, i) => sideAt(g, i))
    expect([sides[0], sides[4]]).toEqual([48, 315])
    for (let i = 1; i < STEPS; i++) expect(sides[i] / sides[i - 1]).toBeCloseTo((315 / 48) ** 0.25, 5)
    expect(stepOf(g, sides[2])).toBeCloseTo(2, 5)
    expect(nextStep(g, sides[1], 1)).toBe(2)
    expect(nextStep(g, (sides[1] + sides[2]) / 2, 1)).toBe(2)
    expect(nextStep(g, (sides[1] + sides[2]) / 2, -1)).toBe(1)
    expect([nextStep(g, 315, 1), nextStep(g, 48, -1)]).toEqual([4, 0])
  })

  it('the keys go through the squares, also into and out of a short last row', () => {
    const go = (key: string, i: number) => moveTo(key, i, 10, 4, 2)
    expect([go('ArrowRight', 3), go('ArrowRight', 9), go('ArrowLeft', 0)]).toEqual([4, 9, 0])
    expect([go('ArrowDown', 1), go('ArrowDown', 7), go('ArrowDown', 9), go('ArrowUp', 9), go('ArrowUp', 2)]).toEqual([5, 9, 9, 5, 2])
    expect([go('Home', 6), go('End', 6), go('PageDown', 1), go('PageDown', 3), go('PageUp', 9)]).toEqual([0, 9, 9, 7, 1])
    expect(go('Enter', 3)).toBeNull()
  })
})

describe('bringing a square into view', () => {
  // the window at 390 px, S 48, and its buttons: − from 250 to 294 and + from 302 to 346, 448 to 492 down
  const [w, h, side] = [358, 500, 48]
  it('keeps it clear of the zoom buttons', () => {
    for (const x of [205, 251, 299]) {
      const { y } = scrollFor({ x, y: 446, side }, w, h)
      expect(446 - y + side, `at ${x}`).toBeLessThanOrEqual(448)
    }
    // left of them it may lie as low as the window goes
    expect(scrollFor({ x: 107, y: 440, side }, w, h)).toEqual({ x: 0, y: 0 })
    // the last row can be scrolled that far: there is that much room under the blanket
    expect(h - UNDER).toBeLessThanOrEqual(446)
  })
  it('scrolls no further than needed, and shows the top left of one that does not fit', () => {
    expect(scrollFor({ x: 100, y: 200, side }, w, h)).toEqual({ x: 0, y: 0 })
    expect(scrollFor({ x: 100, y: -20, side }, w, h)).toEqual({ x: 0, y: -26 })
    expect(scrollFor({ x: 100, y: 470, side }, w, h)).toEqual({ x: 0, y: 24 })
    expect(scrollFor({ x: 40, y: 90, side: 600 }, w, h)).toEqual({ x: 34, y: 84 })
  })
})

describe('the bed and the basket in the nook', () => {
  it('the squares on the edge can each be tapped, 44 px or more and none over another, also at 320 px', () => {
    for (const [l, k] of [[TALL, 288 / 1098], [TALL, 358 / 1098], [WIDE, 692 / 2100], [WIDE, 1088 / 2100]] as const) {
      const boxes = edgeBoxes(l, 3, 44 / k)
      expect(boxes).toHaveLength(3)
      for (const b of boxes) {
        expect(b.w * k).toBeGreaterThanOrEqual(43.99)
        expect(b.h * k).toBeGreaterThanOrEqual(43.99)
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.x + b.w).toBeLessThanOrEqual(l.w)
      }
      const [front, left, right] = boxes
      expect(left.x + left.w).toBeLessThanOrEqual(front.x + 0.01)
      expect(right.x).toBeGreaterThanOrEqual(front.x + front.w - 0.01)
      // above them enough of the basket is left to open it whole
      expect((front.y - basketBody(l).y) * k).toBeGreaterThan(20)
    }
    expect(edgeBoxes(TALL, 1, 44)).toHaveLength(1)
  })

  it('the blanket begins at the foot end and grows to the left by a twelfth of its full length; older rows make a roll there', () => {
    const [two, full] = [drapeOn(WIDE, 2, 1).drape, drapeOn(WIDE, 12, 1).drape]
    expect([two.fold[1][0], full.fold[1][0]].map((x) => (x / WIDE.w) * 100)).toEqual([55.9, 55.9].map((x) => expect.closeTo(x)))
    expect([two.fold[0][0], full.fold[0][0]].map((x) => (x / WIDE.w) * 100)).toEqual([55.9 - 27.4 / 6, 28.5].map((x) => expect.closeTo(x)))
    expect(drapeOn(WIDE, 5, 1).roll).toBeUndefined()
    const rolled = drapeOn(TALL, 12, 0.5, true)
    expect(rolled.roll!.fold[1][0]).toBeGreaterThan(rolled.drape.fold[1][0])
    expect(rolled.drape.fold[0][0]).toBeGreaterThan(0)
  })
})
