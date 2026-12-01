/**
 * The darts stuck in a dartboard (T-0153, Hanna's local test, 29 November): on the pastel board a
 * pale flight and a thin grey shaft vanished. A dart is drawn with a dark plum shaft and barrel,
 * its flight in a strong version of her pastel with a dark plum outline, so it stands out on
 * every segment (colours checked in dartColours.test.ts).
 */

/** The shaft, the barrel and the flight's outline: the darts plum (--darts-plum). */
export const DART_INK = '#3a2346'
/** The cream edge round the shaft, so the plum shows on a black segment too. */
export const DART_EDGE = '#f6efe0'

const hex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')

function toHsl(colour: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(colour.trim())
  const v = m ? parseInt(m[1], 16) : 0xc9b3f0
  const r = ((v >> 16) & 255) / 255
  const g = ((v >> 8) & 255) / 255
  const b = (v & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

function fromHsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return `#${hex(f(0) * 255)}${hex(f(8) * 255)}${hex(f(4) * 255)}`
}

const luminance = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Her flight's pastel made strong: the same hue, fully coloured, as light as it can be while it
 * still stands apart from the pale board (yellows and greens come out a little deeper; never grey).
 */
export function strongFlight(colour: string): string {
  const [h, s] = toHsl(colour)
  const sat = Math.max(0.75, s)
  for (let l = 0.9; l > 0.3; l -= 0.01) {
    const c = fromHsl(h, sat, l)
    // at most 0.4 luminance: bright on the black and the red, apart from the cream and the green,
    // and its plum outline sets it off wherever the colour alone is close (dartColours.test.ts)
    if (luminance(c) <= 0.4) return c
  }
  return fromHsl(h, sat, 0.3)
}
