import { SWEET_ART } from './sweetArt'

/**
 * Paints a day read's jar in its cover's colour (T-0279, D-0169). The picture holds the same jar twice,
 * for a dark grey cover and for a white one, as plain light. A spot's red light grows evenly with how red
 * the cover is, and so for green and blue: every cover lies between those two. Then the camera's own
 * step (Khronos' neutral tone mapping, as three.js has it) makes the photo of it. Whatever has no cover
 * colour (glass, twine, the shine) is the same in both, and stays as it is.
 */

/** The dark jar above the white one, `h` rows each. */
export interface Sheet {
  data: Uint8ClampedArray
  w: number
  h: number
}

const lightOf = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const shownAs = (l: number) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)
const { LEVELS, RAW } = SWEET_ART
const LIGHT = Float32Array.from({ length: 256 }, (_, v) => lightOf(v / 255) * RAW)
const STEPS = 4096
const SHOWN = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => shownAs(i / STEPS) * 255)

/** The sweets of one jar are a little lighter and darker than its cover, on the whole this much lighter. */
const LIGHTER = 0.07
const partOf = (v: number) => lightOf((v + (255 - v) * LIGHTER) / 255)
const [DARK, WHITE] = LEVELS.map(partOf)
/** How far a cover's red, green or blue (0 to 255) lies from the dark jar to the white one. */
export const between = (v: number) => Math.min(1, Math.max(0, (partOf(v) - DARK) / (WHITE - DARK)))

const START = 0.76
const SOFT = 0.15
export function paintJar({ data, w, h }: Sheet, colour: string, out: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4)): Uint8ClampedArray {
  const n = parseInt(colour.slice(1), 16)
  const [kr, kg, kb] = [n >> 16, (n >> 8) & 255, n & 255].map(between)
  const white = w * h * 4
  for (let i = 0; i < white; i += 4) {
    const a = data[i + 3]
    if (!a) continue
    const j = i + white
    let r = LIGHT[data[i]] * (1 - kr) + LIGHT[data[j]] * kr
    let g = LIGHT[data[i + 1]] * (1 - kg) + LIGHT[data[j + 1]] * kg
    let b = LIGHT[data[i + 2]] * (1 - kb) + LIGHT[data[j + 2]] * kb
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
