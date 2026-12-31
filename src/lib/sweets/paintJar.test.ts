import { describe, expect, it } from 'vitest'
import { feltOf } from '../nookQuilt'
import { between, paintJar } from './paintJar'
import { SWEET_ART } from './sweetArt'

/** A cover's colour in a jar that was rendered without one (T-0279, D-0169). */

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const enc = (l: number) => Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255)
/** A sheet of one spot: its light in the dark jar and in the white one, alike in red, green and blue. */
const spot = (dark: number, white: number, a = 255) => {
  const v = (l: number) => enc(l / SWEET_ART.RAW)
  return { data: new Uint8ClampedArray([v(dark), v(dark), v(dark), a, v(white), v(white), v(white), a]), w: 1, h: 1 }
}

describe('painting a jar', () => {
  it('takes the dark jar for the darkest cover, the white one for a white cover, and lies between for the rest', () => {
    expect(between(SWEET_ART.LEVELS[0])).toBe(0)
    expect(between(255)).toBe(1)
    let last = -1
    for (let v = SWEET_ART.LEVELS[0]; v <= 255; v += 5) {
      expect(between(v)).toBeGreaterThan(last)
      last = between(v)
    }
  })

  it('no softened cover is darker than the dark jar', () => {
    for (const v of feltOf('#000000').match(/[0-9a-f]{2}/g)!) expect(parseInt(v, 16)).toBeGreaterThanOrEqual(SWEET_ART.LEVELS[0])
  })

  it('gives a sweet its cover’s colour: red more red, and black, white and grey without a tint', () => {
    const [r, g, b] = paintJar(spot(lin(SWEET_ART.LEVELS[0] / 255), 1), '#d05070')
    expect(r).toBeGreaterThan(b + 20)
    expect(b).toBeGreaterThan(g + 10)
    for (const c of ['#474440', '#808080', '#faf7f1']) {
      const p = paintJar(spot(0.04, 0.9), c)
      expect(Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]), c).toBeLessThan(16)
    }
  })

  it('leaves what has no cover colour alone, whatever the cover: the glass, the twine, the shine', () => {
    const shine = spot(1.4, 1.4)
    expect(paintJar(shine, '#3e3e3e')).toEqual(paintJar(shine, '#ff0066'))
    expect(paintJar(shine, '#3e3e3e')[0]).toBeGreaterThan(235)
  })

  it('keeps the glass as see-through as it is, and nothing where there is nothing (T-0311)', () => {
    expect(paintJar(spot(0.5, 0.5, 40), '#a03030')[3]).toBe(40)
    expect([...paintJar(spot(0.5, 0.5, 0), '#a03030')]).toEqual([0, 0, 0, 0])
  })
})
