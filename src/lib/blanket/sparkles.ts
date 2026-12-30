import { hash, seeded } from '../seeded'
import { LINEAR_OF, SIDE, byteOf } from './paintSquare'
import { lightOf, luminance } from './yarnColours'

/** The soft sparkles on a sleep read (T-0293): little stars that fade out to nothing, no hard dots. */

export interface Sparkle {
  /** Its middle and its width, as a share of the square. */
  x: number
  y: number
  size: number
  colour: string
  /** On pale yarn: the thin gold light round it, else white can't be seen there. */
  glow?: string
  strength: number
}

const ON_DARK = ['#ffffff', '#fff1c4', '#ffe3a0']
const ON_LIGHT = ['#ffffff']
const GLOW = '#ffc02e'

/** Always the same places for a book: on rings 3 and 4 only, clear of the moon and of each other. */
export function sparklesOf(id: string, main: string, many = 10): Sparkle[] {
  const next = seeded(hash('sparkles' + id))
  const light = luminance(main) > 0.5
  const colours = light ? ON_LIGHT : ON_DARK
  const out: Sparkle[] = []
  const edge = [2.45 / SIDE, 4.15 / SIDE]
  for (let tries = 0; out.length < many && tries < 400; tries++) {
    const [x, y] = [(next() * 2 - 1) * edge[1], (next() * 2 - 1) * edge[1]]
    if (Math.max(Math.abs(x), Math.abs(y)) < edge[0]) continue
    if (Math.hypot(x - 3 / SIDE, y + 3 / SIDE) < 0.12) continue
    if (out.some((s) => Math.hypot(s.x - 0.5 - x, s.y - 0.5 - y) < 0.115)) continue
    const faint = out.length % 2 === 1
    out.push({ x: x + 0.5, y: y + 0.5, size: faint ? 0.04 + next() * 0.025 : 0.055 + next() * 0.015, colour: colours[(next() * colours.length) | 0], strength: faint ? 0.6 : 1, ...(light && { glow: GLOW }) })
  }
  return out
}

/** How bright a star is at `x`, `y` from its middle, both -1 to 1: a bright middle, four fine points, a glow. */
export function starAt(x: number, y: number): number {
  const r = Math.hypot(x, y)
  if (r >= 1) return 0
  const fade = (1 - r) ** 1.5
  const points = Math.exp(-Math.abs(x) * 16 - Math.abs(y) * 1.2) + Math.exp(-Math.abs(y) * 16 - Math.abs(x) * 1.2)
  return Math.min(1, fade * (points * 1.1 + 0.38 * Math.exp(-r * r * 6)) + 0.9 * Math.exp(-r * r * 90))
}

/** A star on pale yarn: a crisp white four-pointed `core`, and a thin `glow` close round it that fades out. */
export function glowingStarAt(x: number, y: number): { core: number; glow: number } {
  const r = Math.hypot(x, y)
  if (r >= 1) return { core: 0, glow: 0 }
  // 0 in the middle, 1 on the outline of the star
  const out = (Math.sqrt(Math.abs(x)) + Math.sqrt(Math.abs(y))) / 0.84
  const core = Math.min(1, Math.max(0, (1.04 - out) / 0.12))
  return { core, glow: 0.9 * Math.exp(-((Math.max(0, out - 1) / 0.22) ** 2)) * (1 - r ** 3) }
}

export function paintSparkles(out: Uint32Array, w: number, sparkles: Sparkle[]): void {
  const h = out.length / w
  for (const s of sparkles) {
    const [c, gold] = [lightOf(s.colour), s.glow ? lightOf(s.glow) : null]
    // drawn twice the named size, because its outer half is only a breath of light
    const r = Math.max(2.2, s.size * w * 0.95)
    const [cx, cy] = [s.x * w, s.y * h]
    for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(h, cy + r); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(w, cx + r); x++) {
        const [u0, v0] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r]
        const star = gold ? glowingStarAt(u0, v0) : { core: starAt(u0, v0), glow: 0 }
        const [a, b] = [star.core * s.strength, star.glow * s.strength]
        if (a + b < 0.004) continue
        const p = y * w + x
        const u = out[p]
        const at = (k: number, shift: number) => byteOf(c[k] * a + ((gold ? gold[k] * b : 0) + LINEAR_OF[(u >> shift) & 255] * (1 - b)) * (1 - a)) << shift
        out[p] = ((u & 0xff000000) | at(2, 16) | at(1, 8) | at(0, 0)) >>> 0
      }
  }
}
