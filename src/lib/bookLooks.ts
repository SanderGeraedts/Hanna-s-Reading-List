import type { Book } from './library'
import { formatsOf, PHYSICAL_FORMATS, timesRead } from './library'
import { AUDIO_FORMATS, EBOOK_FORMATS, thicknessPages } from './listening'

/**
 * How a book looks on the shelf (BOOKS A, Hanna's choices of 29 November 2026,
 * docs/handover-2026-11-29.md "How the books look"). Everything here is worked
 * out from the book when it is drawn; nothing is written back to it (D-0044:
 * looks are drawn, never stored), and nothing here changes a spine colour
 * (D-0027).
 */

/** What stands on the shelf for a book: a paper book, an audiobook CD case or an e-reader in its case. */
export type BookKind = 'paper' | 'cd' | 'ereader'

/**
 * A paper copy wins (paper + Storytel is the paper book; paper + e-book too);
 * then an e-book (or Storytel 📖 read, also with Storytel 🎧 listen) is an
 * e-reader in a fabric case; an audiobook or Storytel 🎧 book is a CD case. A book without any format is a paper book, as it always was.
 */
export function bookKind(book: Pick<Book, 'formats' | 'format' | 'storytelId'>): BookKind {
  const formats = formatsOf(book as Book)
  if (formats.length === 0 || formats.some((f) => PHYSICAL_FORMATS.includes(f) || f === 'other')) return 'paper'
  if (formats.some((f) => EBOOK_FORMATS.includes(f))) return 'ereader'
  if (formats.some((f) => AUDIO_FORMATS.includes(f))) return 'cd'
  return 'paper'
}

/** First published before this year: a classic, bound in leather. */
export const CLASSIC_BEFORE = 1950

/** Genre "Classics", or first published before 1950. */
export function isClassic(book: Pick<Book, 'genres' | 'year'>): boolean {
  if (book.genres?.some((g) => g.toLowerCase() === 'classics')) return true
  return typeof book.year === 'number' && book.year > 0 && book.year < CLASSIC_BEFORE
}

/**
 * The finish of a paper book, by format only (Hanna, 29 November):
 * - `leather`: a classic, whatever its format;
 * - `jacket`: a hardcover, its cover a glossy paper dust jacket over cloth boards
 *   (the cloth shows as a sliver at the top and bottom of the spine);
 * - `library`: from the library or borrowed: a glossy plastic library cover and a label;
 * - `gloss`: a paperback (and a book without a format): a glossy card cover.
 */
export type Finish = 'gloss' | 'jacket' | 'leather' | 'library'

export function bookFinish(book: Book): Finish {
  if (isClassic(book)) return 'leather'
  const formats = formatsOf(book)
  if (formats.includes('library') || formats.includes('borrowed')) return 'library'
  if (formats.includes('hardcover')) return 'jacket'
  return 'gloss'
}

/** How shiny each finish is (a three.js roughness: low is glossy). */
export const FINISH_ROUGHNESS: Record<Finish | 'cd' | 'cardboard' | 'fabric', number> = {
  gloss: 0.32,
  jacket: 0.38,
  leather: 0.6,
  library: 0.16,
  cd: 0.08,
  cardboard: 0.85,
  fabric: 0.95,
}

/** The roughness of a book's spine and cover. */
export function coverRoughness(book: Book): number {
  const kind = bookKind(book)
  if (kind === 'cd') return cdLook(book) === 'boxset' ? FINISH_ROUGHNESS.cardboard : FINISH_ROUGHNESS.cd
  if (kind === 'ereader') return FINISH_ROUGHNESS.fabric
  return FINISH_ROUGHNESS[bookFinish(book)]
}

const YEAR_MS = 365.25 * 86_400_000

/**
 * How yellow the page edges are, 0 (white paper) to 1 (old, yellow paper):
 * mostly by the year it was published, a little more the longer she has had it.
 * A wish (shop-new) is always crisp.
 */
export function paperAge(book: Pick<Book, 'year' | 'addedAt' | 'wish'>, now: number): number {
  if (book.wish) return 0
  const nowYear = new Date(now).getUTCFullYear()
  const old = typeof book.year === 'number' && book.year > 0 ? Math.max(0, nowYear - book.year) : 0
  const byYear = Math.min(1, Math.max(0, (old - 3) / 70))
  const held = book.addedAt > 0 ? Math.max(0, (now - book.addedAt) / YEAR_MS) : 0
  const byHeld = Math.min(1, held / 8)
  return Math.min(1, byYear * 0.8 + byHeld * 0.2)
}

const NEW_PAPER: [number, number, number] = [255, 255, 255]
const OLD_PAPER: [number, number, number] = [236, 206, 150]

/**
 * The tint the page edges are multiplied with (the paper texture itself is a
 * fresh cream): white for new paper, a warm yellow for old paper.
 */
export function paperTint(age: number): string {
  const a = Math.min(1, Math.max(0, age))
  return `#${NEW_PAPER.map((v, i) => Math.round(v + (OLD_PAPER[i] - v) * a).toString(16).padStart(2, '0')).join('')}`
}

/**
 * How worn a book looks, 0 to 1: subtle, and more with every read (sleep reads
 * count: it's looks, not a reward). A wish is shop-new.
 */
export function wearLevel(book: Book): number {
  if (book.wish) return 0
  const reads = timesRead(book)
  if (reads === 0) return 0
  return Math.min(1, 0.25 + (reads - 1) * 0.25)
}

/** A very thin book: the spine only has room for a coloured strip and an initial. */
export const THIN_PAGES = 120

export function isThin(book: Pick<Book, 'pages' | 'formats' | 'format' | 'storytelId'>): boolean {
  return bookKind(book) === 'paper' && typeof book.pages === 'number' && book.pages > 0 && book.pages < THIN_PAGES
}

/** The initial on a thin book's spine: the first letter of the title, skipping "The", "A" and "An". */
export function spineInitial(title: string): string {
  const words = title.trim().split(/\s+/)
  const first = words.length > 1 && /^(the|a|an|de|het|een|der|die|das)$/i.test(words[0]) ? words[1] : words[0]
  return (first?.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()
}

/** A little foil shimmer on the titles of fantasy, romance and romantasy books. */
export function hasFoil(book: Pick<Book, 'genres'>): boolean {
  return !!book.genres?.some((g) => /fantas|romance|romantasy/i.test(g))
}

/**
 * World units (1 ≈ 1 m, books about 1.5× real size): a clear plastic jewel case, near square and a
 * bit shorter than the books. `single` is one CD's case, `max` the fattest case (10 hours).
 */
export const CD_CASE = { w: 0.205, h: 0.195, single: 0.016, max: 0.066 }

/**
 * Over 10 hours of listening, a cardboard box-set sleeve instead (Hanna, 1 Dec): a little bigger
 * than a case, still shorter than the books, and growing fast with every hour over 10.
 */
export const BOX_SET = { w: 0.215, h: 0.205, from: 600, min: 0.074, perHour: 0.008, max: 0.14 }

/** Roughly one CD per 75 minutes of listening, at least one. */
export const cdCount = (minutes: number | undefined) => Math.max(1, Math.ceil((minutes && minutes > 0 ? minutes : 0) / 75))

/** A listen of more than 10 hours: a box set. */
export const isBoxSet = (minutes: number | undefined) => typeof minutes === 'number' && minutes > BOX_SET.from

/** What an audiobook stands on the shelf in: a clear CD case, or a box set for a long listen. */
export type CdLook = 'case' | 'boxset'

export function cdLook(book: Book): CdLook {
  return isBoxSet(thicknessPages(book)) ? 'boxset' : 'case'
}

/**
 * A CD case's size: up to 10 hours a clear case that gets clearly fatter with every hour (even a
 * short listen grows a bit); over 10 hours a box set that grows fast with the hours (Hanna, 1 Dec).
 */
export function cdCaseDims(minutes: number | undefined) {
  const m = minutes && minutes > 0 ? minutes : 0
  if (isBoxSet(m)) {
    const t = Math.min(BOX_SET.max, BOX_SET.min + ((m - BOX_SET.from) / 60) * BOX_SET.perHour)
    return { w: BOX_SET.w, h: BOX_SET.h, t }
  }
  const t = CD_CASE.single + (Math.min(m, BOX_SET.from) / BOX_SET.from) * (CD_CASE.max - CD_CASE.single)
  return { w: CD_CASE.w, h: CD_CASE.h, t }
}

/** An e-reader in its fabric case. */
export const EREADER = { w: 0.195, h: 0.27, t: 0.022 }

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** The band pattern on a spine: 0 the usual gold pairs, 1 one broad band, 2 three fine lines. */
export type BandStyle = 0 | 1 | 2

/** What a paper book's spine shows, besides its colour, title and author. */
export interface SpineParts {
  finish: Finish
  /** a gold-foil title (fantasy, romance) */
  foil: boolean
  /** a very thin book: a coloured strip with an initial instead of the title */
  thin: boolean
  initial: string
  /** its number in a series, small at the bottom of the spine */
  seriesNumber?: number
  /** the series' shared band pattern (a box set); the usual pairs for a book on its own */
  bands: BandStyle
  /** the thin band in the cover's second colour (two-tone spines) */
  accent?: string
  /** the library label's letters, for a library or borrowed book */
  label?: string
  /** the price-tag sticker on a wish */
  priceTag?: string
  /** soft creases on a read paperback's spine: more for re-reads */
  creases: number
  wear: number
}

const HEX = /^#[0-9a-f]{6}$/i

/** A colour that's safe to paint, or undefined. */
export const cleanAccent = (c: unknown): string | undefined => (typeof c === 'string' && HEX.test(c) ? c.toLowerCase() : undefined)

export function spineParts(book: Book, series?: { key: string; index?: number }): SpineParts {
  const finish = bookFinish(book)
  const wear = wearLevel(book)
  const inSeries = !!series?.key
  const index = series?.index ?? book.seriesIndex
  const last = (book.authors[0] ?? '').trim().split(/\s+/).at(-1) ?? ''
  const letters = last.replace(/[^\p{L}]/gu, '').slice(0, 3).toUpperCase()
  return {
    finish,
    foil: hasFoil(book),
    thin: isThin(book),
    initial: spineInitial(book.title),
    ...(inSeries && typeof index === 'number' && index > 0 && Number.isFinite(index) && { seriesNumber: index }),
    bands: inSeries ? ((hash(series!.key) % 3) as BandStyle) : 0,
    ...(cleanAccent(book.accent) && { accent: cleanAccent(book.accent) }),
    ...(finish === 'library' && { label: letters || 'LIB' }),
    ...(book.wish && typeof book.price === 'number' && book.price > 0 && { priceTag: `€${book.price.toFixed(2)}` }),
    creases: finish === 'gloss' && !book.wish ? Math.min(8, timesRead(book) * 2) : 0,
    wear,
  }
}

/** A paperback (or a library paperback): a soft card cover, flush with the pages, not hard boards. */
export function isSoftcover(book: Book): boolean {
  if (bookKind(book) !== 'paper') return false
  const finish = bookFinish(book)
  if (finish === 'gloss') return true
  return finish === 'library' && !formatsOf(book).includes('hardcover')
}

/** The small ornament on a book's designed plain cover (no cover picture), by its first matching genre. */
export type Ornament = 'sword' | 'heart' | 'magnifier' | 'teacup' | 'moon' | 'star' | 'leaf' | 'quill' | 'flourish'

const ORNAMENTS: Array<[RegExp, Ornament]> = [
  [/fantas|mytholog|adventure/i, 'sword'],
  [/romance|romantasy/i, 'heart'],
  [/myster|crime|thriller|detective/i, 'magnifier'],
  [/cozy|cosy|humou?r/i, 'teacup'],
  [/horror|dystop|gothic/i, 'moon'],
  [/science|sci-?fi|young adult|children/i, 'star'],
  [/non-?fiction|self-help|biograph|nature/i, 'leaf'],
  [/classic|poetry|historical/i, 'quill'],
]

export function coverOrnament(book: Pick<Book, 'genres' | 'sleepRead'>): Ornament {
  for (const g of book.genres ?? []) for (const [re, o] of ORNAMENTS) if (re.test(g)) return o
  return book.sleepRead ? 'moon' : 'flourish'
}
