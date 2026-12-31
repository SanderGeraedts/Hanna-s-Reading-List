import { describe, expect, it } from 'vitest'
import { TAP, flareAt, isTap, lampLit, lampTap, sparkAt, swayAt, tapAnswer, tapPoints, toyAt } from './roomTaps'

describe('who gets a tap (T-0287)', () => {
  const thing = { thing: 'koala' }
  it('a tap is short and stays where it is; a drag, a swipe or a hold never is one', () => {
    for (const touch of [false, true]) {
      const down = { x: 100, y: 100, t: 0, touch }
      const { px, ms } = touch ? TAP.touch : TAP.mouse
      expect(isTap(down, { x: 100, y: 100 + px, t: ms })).toBe(true)
      expect(isTap(down, { x: 100, y: 101 + px, t: 50 })).toBe(false)
      expect(isTap(down, { x: 100, y: 100, t: ms + 1 })).toBe(false)
    }
  })
  it('a book always wins: under the middle it has its own tap, within a finger of it the tap opens it', () => {
    expect(tapAnswer([{ book: 'a' }, thing])).toBeNull()
    expect(tapAnswer([thing, thing, { book: 'a' }, { book: 'b' }])).toEqual({ open: 'a' })
    expect(tapAnswer([thing, {}, thing])).toEqual({ move: 'koala' })
  })
  it('what opens something keeps doing only that; bare wall and wood do nothing, but beside a book they open it', () => {
    expect(tapAnswer([{ own: true }, thing, { book: 'a' }])).toBeNull()
    expect(tapAnswer([{}, {}])).toBeNull()
    // the view may still be easing back under a quick tap (T-0287, tester)
    expect(tapAnswer([{}, { book: 'a' }])).toEqual({ open: 'a' })
    expect(tapAnswer([])).toBeNull()
  })
  it('the ladder and the lemon tree move by the tap they already take', () => {
    expect(tapAnswer([{ thing: 'ladder', front: true }, { book: 'a' }])).toEqual({ move: 'ladder' })
  })
  it('a finger reaches further than a pointer, the nearest points first', () => {
    const far = (touch: boolean) => tapPoints(touch).map(([x, y]) => Math.hypot(x, y))
    expect(far(true)[0]).toBe(0)
    expect(Math.max(...far(true))).toBeCloseTo(22)
    expect(Math.max(...far(false))).toBeLessThan(10)
    expect(far(true).map(Math.round)).toEqual(far(true).map(Math.round).sort((a, b) => a - b))
  })
})

describe('the movements (T-0287)', () => {
  it('begin and end exactly at rest', () => {
    for (const k of [-1, 0, 1, 2]) {
      expect([swayAt(k), flareAt(k), toyAt(k).tip, toyAt(k).hop, sparkAt(k, 3).size]).toEqual([0, 0, 0, 0, 0])
    }
  })
  it('sway out, back and a last little; the toy tips one way, hops, and tips the other', () => {
    expect(swayAt(1 / 6)).toBeGreaterThan(0.9)
    expect(swayAt(0.5)).toBeLessThan(-0.5)
    expect(swayAt(5 / 6)).toBeGreaterThan(0.1)
    expect([toyAt(0.2).tip > 0.15, toyAt(0.2).hop, toyAt(0.5).hop > 0.02, toyAt(0.8).tip < -0.15, toyAt(0.8).hop]).toEqual([true, 0, true, true, expect.closeTo(0)])
  })
})

describe("the lamp's switch and the evening (T-0287, D-0168)", () => {
  it('goes out and on by her tap in the evening', () => {
    const out = lampTap(null, 1)
    expect(lampLit(out, 1)).toBe(0)
    expect(lampLit(lampTap(out, 1), 1)).toBe(1)
  })
  it('stays out while the evening glides on: only her tap lights it again', () => {
    const out = lampTap(null, 0.1)
    for (const lamps of [0.1, 0.4, 1, 0.5, 0, 0.3, 1]) expect(lampLit(out, lamps)).toBe(0)
  })
  it('by day it lights, and a second tap gives it back to the evening', () => {
    const lit = lampTap(null, 0)
    expect(lampLit(lit, 0)).toBe(1)
    expect(lampTap(lit, 0)).toBeNull()
    expect(lampLit(lit, 0.5)).toBe(1)
  })
})
