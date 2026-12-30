import { hash } from '../seeded'

/**
 * Which colour each ring of a granny square has (T-0293, D-0157; the table in §2 of
 * docs/task-notes/T-0293.md). The cover's true colours, never softened. The lightness steps work on
 * linear light, as in the pictures Hanna approved: on ordinary sRGB numbers they give other colours.
 */

/** Red, green and blue in linear light, 0 to 1. */
export type Light = readonly [number, number, number]

export const CREAM = '#efe4cd'
/** What shows through the holes; the lighter one lies under a dark square, so its holes stay visible. */
export const BACKING = '#4a3a3b'
export const BACKING_UNDER_DARK = '#7a625c'

/** For a book without any colour: `PASTELS` of the Sweet shop, kept here so painting needs no other page. */
export const PASTELS = ['#f4b6c2', '#b8e0d2', '#d6c4f0', '#fde2a7', '#a7d3f4', '#f7c8a8']

const HEX = /^#[0-9a-f]{6}$/i

const toLinear = (s: number) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)
const toSrgb = (l: number) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function lightOf(hex: string): Light {
  const n = parseInt(hex.slice(1), 16)
  return [toLinear(((n >> 16) & 255) / 255), toLinear(((n >> 8) & 255) / 255), toLinear((n & 255) / 255)]
}

export function hexOfLight(c: Light): string {
  return '#' + c.map((v) => Math.round(toSrgb(clamp01(v)) * 255).toString(16).padStart(2, '0')).join('')
}

/** WCAG relative luminance. */
export const luminance = (hex: string): number => {
  const [r, g, b] = lightOf(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Hue (0 to 1), saturation and lightness of linear light. */
function hslOf([r, g, b]: Light): [number, number, number] {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l <= 0.5 ? d / (max + min) : d / (2 - max - min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}

function lightOfHsl(h: number, s: number, l: number): Light {
  if (s === 0) return [l, l, l]
  const p = l <= 0.5 ? l * (1 + s) : l + s - l * s
  const q = 2 * l - p
  const ch = (t0: number) => {
    const t = (t0 + 1) % 1
    if (t < 1 / 6) return q + (p - q) * 6 * t
    if (t < 1 / 2) return p
    if (t < 2 / 3) return q + (p - q) * 6 * (2 / 3 - t)
    return q
  }
  return [ch(h + 1 / 3), ch(h), ch(h - 1 / 3)]
}

/** A step in saturation and lightness, in linear light; the lightness stays between 0.045 and 0.95. */
export function step(hex: string, ds: number, dl: number): string {
  const [h, s, l] = hslOf(lightOf(hex))
  return hexOfLight(lightOfHsl(h, clamp01(s + ds), Math.min(0.95, Math.max(0.045, l + dl))))
}

/** `share` of the other colour through this one, as paint programs mix (sRGB). */
function mix(hex: string, other: string, share: number): string {
  const [a, b] = [parseInt(hex.slice(1), 16), parseInt(other.slice(1), 16)]
  const ch = (at: number) => Math.round(((a >> at) & 255) * (1 - share) + ((b >> at) & 255) * share)
  return '#' + [16, 8, 0].map((at) => ch(at).toString(16).padStart(2, '0')).join('')
}

/** Very dark and very light covers move just far enough to show stitches (fallbacks 2 and 3). */
function workable(hex: string): string {
  let out = hex.toLowerCase()
  for (let k = 0.02; luminance(out) < 0.012; k += 0.02) out = mix(hex, '#ffffff', k)
  for (let k = 0.01; luminance(out) > 0.86; k += 0.01) out = mix(hex, '#000000', k)
  return out
}

function tooAlike(a: string, b: string): boolean {
  if (contrast(a, b) >= 1.25) return false
  const d = Math.abs(hslOf(lightOf(a))[0] - hslOf(lightOf(b))[0]) * 360
  return Math.min(d, 360 - d) <= 20
}

export interface YarnColours {
  /** The cover's main colour, after the fallbacks: the colour of its ball of wool. */
  main: string
  /** Rings 1 to 4, from the middle out. */
  rings: [string, string, string, string]
  backing: string
}

/**
 * The four ring colours of a book. `shape` is the main colour of the season's shape on ring 1; without
 * one (an undated or unfinished square) ring 1 is only held against ring 2.
 */
export function yarnColours(book: { id: string; color?: string; accent?: string }, shape?: string): YarnColours {
  const colour = book.color && HEX.test(book.color) ? book.color : undefined
  const accent = book.accent && HEX.test(book.accent) ? book.accent : undefined
  const main = workable(colour ?? accent ?? PASTELS[hash(book.id) % PASTELS.length])
  const own = colour && accent ? workable(accent) : undefined
  const second = own && !tooAlike(main, own) ? own : luminance(main) <= 0.35 ? mix(main, '#ffffff', 0.5) : mix(main, '#000000', 0.35)

  let first = step(main, 0, 0.22)
  if ((shape && contrast(first, shape) < 1.25) || contrast(first, second) < 1.2) first = step(second, 0, -0.1)

  // almost cream (fallback 5): only this ring gets darker, ring 3 stays true
  let last = step(main, 0.02, -0.1)
  if (luminance(main) > 0.5) while (contrast(last, CREAM) < 1.25) last = mix(last, '#000000', 0.01)
  return { main, rings: [first, second, main, last], backing: luminance(main) < 0.06 ? BACKING_UNDER_DARK : BACKING }
}

/** A day's patch (§8 of the design): one colour round a cream middle, where the date stands. */
export function patchColours(color: string): YarnColours {
  const yarn = yarnColours({ id: '', color })
  return { ...yarn, rings: [CREAM, step(yarn.main, 0, 0.22), yarn.main, yarn.rings[3]] }
}
