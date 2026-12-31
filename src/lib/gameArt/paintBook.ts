import { GAME_LIGHT, lightOf, shownAs } from './sheet'

/**
 * Paints a book to pack in its own colours (T-0280, D-0172): its light is what has no colour, plus a cover, trim and
 * bands of white times theirs (`sheet.ts`). Then the camera's own step (Khronos' neutral tone mapping, as three.js
 * has it) makes the photo of it, as for the Sweet shop's jars (D-0169).
 */

type Light = [r: number, g: number, b: number]
export interface BookColours {
  cover: Light
  trim: Light
  band: Light
}

const hex = (c: string): Light => {
  const n = parseInt(c.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => lightOf(v / 255)) as Light
}
/** Between two lights: 0 is the first, 1 the second. */
const mix = (a: Light, b: Light, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Light
export const lumOf = ([r, g, b]: Light) => 0.2126 * r + 0.7152 * g + 0.0722 * b

const PALE = hex('#f3d9c4')
const GREY = hex('#e4e2e4')
const PLUM = hex('#3a2030')
const GOLD = hex('#e3bd6c')
const HEX = /^#[0-9a-f]{6}$/i

/**
 * What a book's cover, its trim (ribs, the label's edge and lines) and its bands are painted in. The cover is its own
 * colour, a little softened; a dark one less and without the warm tint, or black would turn brown. The trim is a shade darker than the cover,
 * on a dark cover a shade lighter, so the ribs always show.
 */
export function coloursOf(colour: string, accent?: string): BookColours {
  const own = hex(HEX.test(colour) ? colour : '#8a7a9a')
  const much = Math.min(1, lumOf(own) / 0.25)
  const cover = mix(own, mix(GREY, PALE, much), 0.03 + 0.15 * much)
  const lum = lumOf(cover)
  // a little more on the darker and on the palest covers, where a shade is hardest to see
  const more = 0.12 * Math.max(0, 1 - (lum - 0.1) / 0.2) + 0.2 * Math.max(0, (lum - 0.5) / 0.5)
  return { cover, trim: lum < 0.1 ? mix(cover, PALE, 0.14) : mix(cover, PLUM, 0.25 + more), band: accent && HEX.test(accent) ? hex(accent) : GOLD }
}

const LIGHT = Float32Array.from({ length: 256 }, (_, v) => lightOf(v / 255) * GAME_LIGHT)
const STEPS = 4096
const SHOWN = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => shownAs(i / STEPS) * 255)
const START = 0.76
const SOFT = 0.15
/** The book's edge is this much darker, a few dots wide, so a pale one shows on the pale table. */
const EDGE = 0.8
const EDGE_WIDE = 3

/** `data`: the four pictures under each other, `w` wide and `h` high each. */
export function paintBook(data: Uint8ClampedArray, w: number, h: number, { cover, trim, band }: BookColours, out: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4)): Uint8ClampedArray {
  const one = w * h * 4
  const outside = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h || data[(y * w + x) * 4 + 3] < 128
  for (let i = 0; i < one; i += 4) {
    const a = data[i + 3]
    if (!a) continue
    const light = (k: number) => LIGHT[data[i + k]] + LIGHT[data[i + one + k]] * cover[k] + LIGHT[data[i + 2 * one + k]] * trim[k] + LIGHT[data[i + 3 * one + k]] * band[k]
    let r = light(0)
    let g = light(1)
    let b = light(2)
    const x = (i / 4) % w
    const y = (i / 4 - x) / w
    if (outside(x - EDGE_WIDE, y) || outside(x + EDGE_WIDE, y) || outside(x, y - EDGE_WIDE) || outside(x, y + EDGE_WIDE)) {
      r *= EDGE
      g *= EDGE
      b *= EDGE
    }
    const least = Math.min(r, g, b)
    const off = least < 0.08 ? least - 6.25 * least * least : 0.04
    r -= off
    g -= off
    b -= off
    const most = Math.max(r, g, b)
    if (most >= START) {
      const d = 1 - START
      const top = 1 - (d * d) / (most + d - START)
      const k = top / most
      const m = 1 - 1 / (SOFT * (most - top) + 1)
      r = r * k * (1 - m) + top * m
      g = g * k * (1 - m) + top * m
      b = b * k * (1 - m) + top * m
    }
    out[i] = SHOWN[(r * STEPS + 0.5) | 0]
    out[i + 1] = SHOWN[(g * STEPS + 0.5) | 0]
    out[i + 2] = SHOWN[(b * STEPS + 0.5) | 0]
    out[i + 3] = a
  }
  return out
}
