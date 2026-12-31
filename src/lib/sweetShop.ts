import type { Book } from './library'
import { listenOnly, pagesFromMinutes } from './listening'
import { feltOf } from './nookQuilt'
import { sleepReadIds } from './sleepSeries'

/**
 * 🍬 The Sweet shop (Hanna, 25 December 2026, T-0265): one shop per year, a sweet jar on its
 * shelves for every book she finished that year, sized by its length and filled with sweets in its
 * cover colour. A sleep read's jar holds stars and crescent moons. Worked out from her books only,
 * never saved.
 */

export type JarSize = 'S' | 'M' | 'L' | 'XL'
export const JAR_SIZES: readonly JarSize[] = ['S', 'M', 'L', 'XL']

export type SweetShape = 'drop' | 'humbug' | 'heart' | 'gem' | 'twist' | 'star' | 'moon'
export const DAY_SHAPES: readonly SweetShape[] = ['drop', 'humbug', 'heart', 'gem', 'twist']
export const SLEEP_SHAPES: readonly SweetShape[] = ['star', 'moon']

export interface Sweet {
  shape: SweetShape
  /** centre across the jar's inside, 0 (left) to 1 (right) */
  x: number
  /** centre up the jar's inside, 0 (bottom) to 1 (top) */
  y: number
  /** radius, as a part of the jar's inside width */
  r: number
  /** turn in degrees */
  rot: number
  fill: string
  /** a darker edge in the same hue */
  edge: string
  /** a sleep read's few sweets that twinkle softly */
  twinkle?: boolean
}

export interface Jar {
  book: Book
  /** the day she finished it that year (yyyy-mm-dd) */
  day: string
  size: JarSize
  sleep: boolean
  lid: string
  sweets: Sweet[]
}

/** Her first finish of a book in `year`, or undefined. */
export function finishIn(book: Pick<Book, 'finished'>, year: number): string | undefined {
  return (book.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort()[0]
}

/** Every year she finished at least one book in, oldest first. */
export function shopYears(books: readonly Book[]): number[] {
  const years = new Set<number>()
  for (const b of books) for (const d of b.finished ?? []) if (/^\d{4}-/.test(d)) years.add(Number(d.slice(0, 4)))
  return [...years].sort((a, b) => a - b)
}

/** The years the arrows go through: every year with a finish, plus the year it opens on. */
export function shopYearList(books: readonly Book[], current: number): number[] {
  return [...new Set([...shopYears(books), current])].sort((a, b) => a - b)
}

/** The pages a book counts as for its jar: an audiobook she only listens to by its length. */
export function jarPages(book: Book): number | undefined {
  if (listenOnly(book) && book.minutes && book.minutes > 0) return pagesFromMinutes(book.minutes)
  return book.pages && book.pages > 0 ? book.pages : undefined
}

/** S under 200 pages, M under 350, L under 500, XL from 500; no pages or length is an M. */
export function jarSize(book: Book): JarSize {
  const p = jarPages(book)
  if (p === undefined) return 'M'
  if (p < 200) return 'S'
  if (p < 350) return 'M'
  if (p < 500) return 'L'
  return 'XL'
}

/** A number from a book id, the same every time. */
export function seedOf(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** A small seeded random (mulberry32): 0 ≤ n < 1. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const HEX = /^#([0-9a-f]{6})$/i
export const PASTELS = ['#f4b6c2', '#b8e0d2', '#d6c4f0', '#fde2a7', '#a7d3f4', '#f7c8a8']
export const SLEEP_FILLS = ['#f3dc8a', '#c9b6e8']
export const SLEEP_LID = '#2c3566'

const rgbOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const hexOf = (rgb: number[]) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')

/** Lighter (amount > 0, towards white) or darker (amount < 0, towards black). */
export function shade(hex: string, amount: number): string {
  const rgb = rgbOf(hex)
  return hexOf(rgb.map((v) => (amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))))
}

/** The book's softened cover colour, or a pastel (the same for the same book) without one. */
export function sweetColour(book: Pick<Book, 'id' | 'color'>): string {
  const c = typeof book.color === 'string' ? book.color.trim() : ''
  return HEX.test(c) ? feltOf(c).toLowerCase() : PASTELS[seedOf(book.id) % PASTELS.length]
}

/** How many sweets fit across a jar's inside, per size. */
const ACROSS: Record<JarSize, number> = { S: 3, M: 4, L: 4, XL: 5 }

/**
 * A plain jar's sweets (its picture has a heap of its own, src/lib/sweets/pictures.ts), random but the same for the same book: a loose pile filling the lower 70–85 %
 * of the jar. Day reads mix drops, humbugs, hearts, gems and twists in shades of the cover colour;
 * a sleep read gets only stars and crescent moons in pale gold and lavender, a few twinkling.
 */
export function sweetsOf(book: Book, size: JarSize = jarSize(book), sleep = !!book.sleepRead): Sweet[] {
  const rand = seeded(seedOf(book.id))
  const base = sweetColour(book)
  const across = ACROSS[size]
  const r = 0.5 / across
  const fill = 0.7 + rand() * 0.15
  const rowH = r * 1.7
  const out: Sweet[] = []
  for (let row = 0, y = r; y <= fill - r * 0.4; row++, y += rowH) {
    const offset = row % 2 ? r : 0
    const count = row % 2 ? across - 1 : across
    for (let i = 0; i < count; i++) {
      const shapes = sleep ? SLEEP_SHAPES : DAY_SHAPES
      const shape = shapes[Math.floor(rand() * shapes.length)]
      const jx = (rand() - 0.5) * r * 0.5
      const jy = (rand() - 0.5) * r * 0.4
      const colour = sleep ? SLEEP_FILLS[Math.floor(rand() * SLEEP_FILLS.length)] : shade(base, (rand() - 0.5) * 0.36)
      out.push({
        shape,
        x: Math.min(1 - r, Math.max(r, offset + r + i * 2 * r + jx)),
        y: Math.max(r * 0.9, y + jy),
        r: r * (0.85 + rand() * 0.2),
        rot: Math.round(rand() * 360),
        fill: colour,
        edge: shade(colour, -0.28),
        ...(sleep && out.length % 3 === 1 ? { twinkle: true } : {}),
      })
    }
  }
  return out
}

/** A book's jar for the year she finished it in; `sleep` also covers a book whose whole series is a sleep read. */
export function jarOf(book: Book, day: string, sleep = !!book.sleepRead): Jar {
  const size = jarSize(book)
  return { book, day, size, sleep, lid: sleep ? SLEEP_LID : sweetColour(book), sweets: sweetsOf(book, size, sleep) }
}

/** The books she finished in `year`, once each (a re-read counts once), in finish order then by title. */
export function finishesIn(books: readonly Book[], year: number): { book: Book; day: string }[] {
  const found: { book: Book; day: string }[] = []
  for (const b of books) {
    const day = finishIn(b, year)
    if (day) found.push({ book: b, day })
  }
  return found.sort((a, b) => (a.day === b.day ? a.book.title.localeCompare(b.book.title) : a.day < b.day ? -1 : 1))
}

/** The year's jars, in finish order (then by title): one per book she finished that year. */
export function jarsIn(books: readonly Book[], year: number): Jar[] {
  const sleep = sleepReadIds(books as Book[])
  return finishesIn(books, year).map(({ book, day }) => jarOf(book, day, sleep.has(book.id)))
}

/** The shop's shelves: `perShelf` jars each, a new shelf when one is full, at least `min` shelves. */
export function shelvesOf<T>(jars: readonly T[], perShelf: number, min = 3): T[][] {
  const per = Math.max(1, Math.floor(perShelf))
  const out: T[][] = []
  for (let i = 0; i < jars.length; i += per) out.push(jars.slice(i, i + per))
  while (out.length < min) out.push([])
  return out
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Finished 12 March 2026" */
export function finishedLabel(day: string): string {
  return `Finished ${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
}

/** "★★★★½" for a rating in halves, or '' without one. */
export function starRow(rating: number | undefined): string {
  if (!rating || rating <= 0) return ''
  const whole = Math.floor(rating)
  return '★'.repeat(whole) + (rating - whole >= 0.5 ? '½' : '')
}
