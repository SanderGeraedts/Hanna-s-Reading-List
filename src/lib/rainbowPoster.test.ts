import { describe, expect, it } from 'vitest'
import { dominantColour, hsl, isGrey, parseHex, rainbowLayout, rainbowOrder, spread, wheelPlace } from './rainbowPoster'
import type { Rgb } from './rainbowPoster'

const hex = (h: string) => parseHex(h)!
const px = (...cs: Array<[Rgb, number]>) => cs.flatMap(([c, n]) => Array.from({ length: n }, () => [c.r, c.g, c.b, 255]).flat())

describe('colours of the covers', () => {
  it('reads a book colour', () => {
    expect(parseHex('#335577')).toEqual({ r: 0x33, g: 0x55, b: 0x77 })
    expect(parseHex('#f00')).toEqual({ r: 255, g: 0, b: 0 })
    expect(parseHex('teal')).toBeNull()
    expect(parseHex(undefined)).toBeNull()
  })
  it('knows the hue', () => {
    expect(hsl(hex('#ff0000')).h).toBeCloseTo(0)
    expect(hsl(hex('#00ff00')).h).toBeCloseTo(120)
    expect(hsl(hex('#0000ff')).h).toBeCloseTo(240)
  })
  it('calls black, white and grey covers grey', () => {
    for (const g of ['#000000', '#ffffff', '#808080', '#2c2c2e', '#f4f2f0']) expect(isGrey(hex(g))).toBe(true)
    for (const c of ['#7b2d26', '#1f4e5f', '#c9a227', '#5a3d80']) expect(isGrey(hex(c))).toBe(false)
  })
  it('takes the main colour of a picture, not a muddy average', () => {
    const red = hex('#c0392b')
    const blue = hex('#2e86c1')
    const c = dominantColour(px([red, 60], [blue, 30], [hex('#ffffff'), 100]))!
    expect(wheelPlace(c)).toBeCloseTo(wheelPlace(red), 0)
  })
  it('gives a cover with hardly any colour a grey', () => {
    const c = dominantColour(px([hex('#111111'), 80], [hex('#eeeeee'), 80], [hex('#c0392b'), 5]))!
    expect(isGrey(c)).toBe(true)
  })
  it('skips see-through pixels and has no colour for an empty picture', () => {
    expect(dominantColour([255, 0, 0, 0])).toBeNull()
    expect(dominantColour([])).toBeNull()
  })
})

describe('the rainbow order', () => {
  it('goes red, orange, yellow, green, blue, purple; deep pink counts as red', () => {
    const list = ['#5a3d80', '#2f5d3a', '#e74c3c', '#2d4a7a', '#f1c40f', '#e67e22', '#e0115f'].map(hex)
    const { colours, greys } = rainbowOrder(list)
    expect(greys).toEqual([])
    expect(colours).toEqual([6, 2, 5, 4, 1, 3, 0])
  })
  it('puts the greys apart, dark to light, and a book without a colour with them', () => {
    const { colours, greys } = rainbowOrder([hex('#ffffff'), hex('#7b2d26'), null, hex('#000000')])
    expect(greys).toEqual([3, 2, 0])
    expect(colours).toEqual([1])
  })
})

describe('the rings', () => {
  const centre = { x: 540, y: 980 }
  const inside = (lay: ReturnType<typeof rainbowLayout>, outer: number) =>
    lay.slots.every((s) => Math.hypot(s.x - centre.x, s.y - centre.y) + lay.w * 0.75 <= outer + 1e-6)

  it('deals a ring list so each ring keeps the order and goes all the way round', () => {
    const out = spread([0, 1, 2, 3, 4, 5, 6, 7, 8], [3, 6])
    expect(out.map((l) => l.length)).toEqual([3, 6])
    for (const l of out) expect([...l].sort((a, b) => a - b)).toEqual(l)
    // the small ring has a cover from the start, the middle and the end of the wheel
    expect(out[0][0]).toBeLessThan(3)
    expect(out[0][2]).toBeGreaterThan(5)
  })
  it('draws one book big, at the top', () => {
    const lay = rainbowLayout({ greys: [], colours: [0] }, centre, 130, 484)
    expect(lay.slots).toHaveLength(1)
    expect(lay.slots[0].x).toBeCloseTo(centre.x)
    expect(lay.slots[0].y).toBeLessThan(centre.y)
    expect(lay.w).toBeGreaterThan(150)
    expect(inside(lay, 484)).toBe(true)
  })
  it('puts the greys in the inner ring and fits 160 covers on the poster', () => {
    const greys = Array.from({ length: 10 }, (_, i) => i)
    const colours = Array.from({ length: 150 }, (_, i) => i + 10)
    const lay = rainbowLayout({ greys, colours }, centre, 130, 484)
    expect(lay.slots).toHaveLength(160)
    expect(new Set(lay.slots.map((s) => s.index)).size).toBe(160)
    const ringOf = (i: number) => {
      const s = lay.slots.find((x) => x.index === i)!
      return Math.round(Math.hypot(s.x - centre.x, s.y - centre.y))
    }
    expect(Math.max(...greys.map(ringOf))).toBeLessThan(Math.min(...colours.map(ringOf)))
    expect(inside(lay, 484)).toBe(true)
    expect(lay.w).toBeGreaterThan(20)
    // covers on a ring stay apart, even at the ring's inner edge
    for (const r of lay.rings) {
      const on = lay.slots.filter((s) => Math.abs(Math.hypot(s.x - centre.x, s.y - centre.y) - r) < 1)
      if (on.length < 2) continue
      const innerGap = (2 * Math.PI * (r - lay.w * 0.75)) / on.length
      expect(innerGap).toBeGreaterThanOrEqual(lay.w)
    }
  })
  it('has nothing to draw without books', () => {
    expect(rainbowLayout({ greys: [], colours: [] }, centre, 130, 484).slots).toEqual([])
  })
})
