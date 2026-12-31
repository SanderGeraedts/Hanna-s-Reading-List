import { describe, expect, it } from 'vitest'
import { coloursOf, lumOf, paintBook } from './paintBook'
import { GAME_LIGHT, sheetOf, shownAs } from './sheet'

/** A book to pack in its own colours, from pictures without any (T-0280, D-0172). */

const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const spot = (l: number) => { const v = shownAs(l / GAME_LIGHT) * 255; return [v, v, v, 255] }
/** Four spots of one dot: no colour, the cover's light, the trim's, the bands'. */
const sheet = (none: number, cover = 0, trim = 0, band = 0) => new Uint8ClampedArray([none, cover, trim, band].flatMap(spot))
const step = ['00', '1c', '40', '70', 'a0', 'd0', 'ff']
const everyColour = step.flatMap((r) => step.flatMap((g) => step.map((b) => `#${r}${g}${b}`)))

describe('a book’s colours', () => {
  it('the ribs show on every cover, the darkest and the palest too', () => {
    for (const c of everyColour) {
      const { cover, trim } = coloursOf(c)
      expect(ratio(lumOf(cover), lumOf(trim)), c).toBeGreaterThan(1.17)
    }
    for (const c of ['#000000', '#1c1c22', '#ffffff', '#f7f3ea']) expect(ratio(lumOf(coloursOf(c).cover), lumOf(coloursOf(c).trim)), c).toBeGreaterThan(1.4)
  })

  it('stays close to its own colour: black stays dark, white pale, red red', () => {
    expect(lumOf(coloursOf('#000000').cover)).toBeLessThan(0.03)
    expect(lumOf(coloursOf('#ffffff').cover)).toBeGreaterThan(0.85)
    const [r, g, b] = coloursOf('#c02020').cover
    expect(r).toBeGreaterThan(3 * Math.max(g, b))
  })

  it('has bands in the book’s accent, golden without one, and a colour for a broken value', () => {
    expect(coloursOf('#336699', '#ffffff').band).toEqual([1, 1, 1])
    expect(coloursOf('#336699').band).toEqual(coloursOf('#ff0000').band)
    for (const v of coloursOf('', 'red').cover) expect(v).toBeGreaterThan(0)
  })
})

describe('painting it', () => {
  const colours = coloursOf('#c02020', '#2030c0')
  const one = (data: Uint8ClampedArray) => [...paintBook(data, 1, 1, colours)]

  it('gives each part its own colour, and leaves the paper alone', () => {
    const [cr, cg] = one(sheet(0, 0.8))
    expect(cr).toBeGreaterThan(cg + 60)
    const [br, , bb] = one(sheet(0, 0, 0, 0.8))
    expect(bb).toBeGreaterThan(br + 60)
    const [pr, pg, pb] = one(sheet(0.7))
    expect(Math.max(pr, pg, pb) - Math.min(pr, pg, pb)).toBeLessThan(3)
  })

  it('is nothing where there is nothing', () => {
    expect([...paintBook(new Uint8ClampedArray(16), 1, 1, colours)]).toEqual([0, 0, 0, 0])
  })

  it('has a darker edge, so a pale book shows on the pale table', () => {
    const w = 11
    const data = new Uint8ClampedArray([0.5, 0, 0, 0].flatMap((l) => Array.from({ length: w * w }, () => spot(l)).flat()))
    const out = paintBook(data, w, w, colours)
    expect(out[(5 * w + 0) * 4]).toBeLessThan(out[(5 * w + 5) * 4] - 10)
  })

  it('the renderer’s four pictures hold what each colour adds', () => {
    const [none, cover, trim] = sheetOf([Uint8ClampedArray.from(spot(0.2)), Uint8ClampedArray.from(spot(0.7)), Uint8ClampedArray.from(spot(0.2)), Uint8ClampedArray.from(spot(0.2))])
    expect([...none]).toEqual([...Uint8ClampedArray.from(spot(0.2))])
    expect(Math.abs(cover[0] - spot(0.5)[0])).toBeLessThan(2)
    expect([...trim]).toEqual([0, 0, 0, 255])
  })
})
