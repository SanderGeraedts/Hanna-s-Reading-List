import type { Book } from './library'
import { localDay } from './library'
import { LETTERS, alphabetYear } from './alphabet'

/**
 * The knitted scarf of the title A–Z plan (T-0249): one stripe for every finished title letter
 * of the year (D-0144's letter rule, a letter once, a sleep read never), in the order the letters
 * were finished. A stripe's yarn is the cover colour of the book that stands for its letter,
 * softened with cream; a book without a colour gives a cream stripe. Worked out from her books,
 * nothing is saved. The year's first alphabet (round 1) is the scarf.
 */

/** the knitted cream of T-0241 (`--yarn-cream`) */
export const YARN_CREAM = '#f5efe6'
/** the stitched letter's dark ink (the knit tag's text) */
export const SCARF_INK = '#4a3b5c'

export interface ScarfStripe {
  letter: string
  /** the book that stands for the letter (her pick on the A–Z card, else the first finished) */
  book: Book
  /** the day the letter was first done */
  day: string
  /** the stripe's yarn: the cover colour softened, or cream */
  yarn: string
  /** the stitched letter's colour, whichever of ink and cream reads better on the yarn */
  ink: string
}

export interface Scarf {
  year: number
  stripes: ScarfStripe[]
  /** all 26 letters */
  finished: boolean
  /** the day the 26th letter was done */
  finishedOn?: string
}

const firstIn = (b: Book, year: number) => (b.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort()[0]

export function azScarf(books: Book[], year: number, today = localDay()): Scarf {
  const a = alphabetYear(books, year, today, 'title')
  const stripes: ScarfStripe[] = []
  for (const [letter, hit] of a.done) {
    // the day the letter was first done: its first finished book (options are first finished first)
    const first = a.options.get(letter)?.[0]
    const day = (first && firstIn(first, year)) ?? hit.day
    const yarn = softYarn(hit.book.color)
    stripes.push({ letter, book: hit.book, day, yarn, ink: stitchInk(yarn) })
  }
  stripes.sort((x, y) => x.day.localeCompare(y.day) || x.letter.localeCompare(y.letter))
  const finished = stripes.length === LETTERS.length
  return { year, stripes, finished, ...(finished && { finishedOn: a.completedOn ?? stripes.at(-1)!.day }) }
}

type Rgb = [number, number, number]

/** "#abc" or "#aabbcc" (any case) as 0..255 channels, or undefined for anything else. */
export function parseHex(hex: unknown): Rgb | undefined {
  if (typeof hex !== 'string') return undefined
  let h = hex.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, (c) => c + c)
  if (!/^[0-9a-f]{6}$/i.test(h)) return undefined
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const toHex = (c: Rgb) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`

/** WCAG relative luminance of a colour. */
export function luminance(hex: string): number {
  const c = parseHex(hex) ?? [0, 0, 0]
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two colours (1 to 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Less saturated: each channel moves part of the way to the colour's grey. */
const desaturate = (c: Rgb, t: number): Rgb => {
  const grey = (Math.max(...c) + Math.min(...c)) / 2
  return mix(c, [grey, grey, grey], t)
}

/**
 * A cover colour as yarn (T-0249): about half cream and less saturated, so the scarf reads as
 * soft pastels. When neither ink nor cream would stitch its letter at 3:1, more cream goes in
 * until one does. No colour (or a broken one): cream.
 */
export function softYarn(color: string | undefined): string {
  const c = parseHex(color)
  if (!c) return YARN_CREAM
  const cream = parseHex(YARN_CREAM)!
  const base = desaturate(c, 0.15)
  for (let t = 0.5; t < 1; t += 0.05) {
    const yarn = toHex(mix(base, cream, t))
    if (contrast(stitchInk(yarn), yarn) >= 3) return yarn
  }
  return YARN_CREAM
}

/** The stitched letter's colour on a yarn: ink or cream, whichever has more contrast. */
export function stitchInk(yarn: string): string {
  return contrast(SCARF_INK, yarn) >= contrast(YARN_CREAM, yarn) ? SCARF_INK : YARN_CREAM
}
