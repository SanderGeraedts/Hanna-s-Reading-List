import type { Book } from './library'
import { formatsOf, PHYSICAL_FORMATS, timesRead } from './library'
import { AUDIO_FORMATS, EBOOK_FORMATS, listenOnly, pagesFromMinutes, thicknessPages } from './listening'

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

/**
 * What stands on this bookcase for a book (CD/E-READER TAKE 2, Hanna, 2 Dec): its own kind on the
 * Digital bookcase and when the filter shows only digital formats (`digital`, see digitalView in
 * shelfFilter.ts); everywhere else every book is a paper book, e-books and audiobooks too.
 */
export function shelfKind(book: Pick<Book, 'formats' | 'format' | 'storytelId'>, digital = true): BookKind {
  return digital ? bookKind(book) : 'paper'
}

/**
 * The pages a book stands as. An audiobook she only listens to, drawn as a paper book, is as thick
 * as its estimated pages (1.75 minutes a page, listening.ts): a 10-hour listen is a ~340-page book.
 * A CD case goes by its minutes (thicknessPages), every other book by its pages.
 */
export function shelfPages(book: Book, digital = true): number | undefined {
  if (shelfKind(book, digital) === 'paper' && listenOnly(book)) {
    const minutes = book.minutes && book.minutes > 0 ? book.minutes : book.pages && book.pages > 0 ? book.pages : undefined
    return minutes ? pagesFromMinutes(minutes) : undefined
  }
  return thicknessPages(book)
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

/**
 * How shiny each finish is (a three.js roughness: low is glossy). Books are matte paper and cloth
 * (T-0227, Hanna 17 December 2026: less "plastic block"); only a CD case still shines.
 */
export const FINISH_ROUGHNESS: Record<Finish | 'cd' | 'cardboard' | 'fabric', number> = {
  gloss: 0.86,
  jacket: 0.9,
  leather: 0.8,
  library: 0.7,
  cd: 0.08,
  cardboard: 0.85,
  fabric: 0.95,
}

/** The roughness of a book's spine and cover. */
export function coverRoughness(book: Book, digital = true): number {
  const kind = shelfKind(book, digital)
  if (kind === 'cd') return cdLook(book) === 'boxset' ? FINISH_ROUGHNESS.cardboard : FINISH_ROUGHNESS.cd
  if (kind === 'ereader') return FINISH_ROUGHNESS.fabric
  return FINISH_ROUGHNESS[bookFinish(book)]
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

export function isThin(book: Book, digital = true): boolean {
  if (shelfKind(book, digital) !== 'paper') return false
  const pages = listenOnly(book) ? shelfPages(book, digital) : book.pages
  return typeof pages === 'number' && pages > 0 && pages < THIN_PAGES
}

/** The initial on a thin book's spine: the first letter of the title, skipping "The", "A" and "An". */
export function spineInitial(title: string): string {
  const words = title.trim().split(/\s+/)
  const first = words.length > 1 && /^(the|a|an|de|het|een|der|die|das)$/i.test(words[0]) ? words[1] : words[0]
  return (first?.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()
}

/**
 * How worn and loved a book looks (T-0227, Hanna 17 December 2026), by how often she read it:
 * once (or not yet) fresh; twice only a hint (a barely softer colour); three or four times gently
 * loved (softer, a little faded, a rounded spine, a few fine creases, a bumped corner); five times
 * or more really battered (clear creases, a faded spine, worn edges, a little tape repair).
 * The same every time for a book; nothing is saved (D-0044). A wish is shop-new.
 */
export type WearTier = 'new' | 'fresh' | 'hint' | 'loved' | 'battered'

/** Never finished (on the pile, a wish, reading it now): crisp and new from the bookshop (Hanna, 17 December 2026). */
export function wearTier(book: Pick<Book, 'wish' | 'readCount' | 'status'> & Partial<Pick<Book, 'finished'>>): WearTier {
  if (book.wish) return 'new'
  // the times read, or the finished dates she logged, whichever is more
  const reads = Math.max(timesRead(book as Book), book.finished?.length ?? 0)
  if (reads === 0) return 'new'
  if (reads >= 5) return 'battered'
  if (reads >= 3) return 'loved'
  if (reads === 2) return 'hint'
  return 'fresh'
}

/** The little emblem at the bottom of the spine: a moon for a sleep read, a star for five stars, a heart for a favourite. */
export type SpineEmblem = 'moon' | 'star' | 'heart'

export function spineEmblem(book: Pick<Book, 'sleepRead' | 'rating' | 'characters'>): SpineEmblem | undefined {
  if (book.sleepRead) return 'moon'
  if (typeof book.rating === 'number' && book.rating >= 5) return 'star'
  if ((typeof book.rating === 'number' && book.rating >= 4.5) || book.characters?.some((c) => c.fav)) return 'heart'
  return undefined
}

/**
 * Where the title goes on a spine `H` pixels long (T-0227): between the top's bands and series
 * number (`start`) and the emblem, medal or price tag at the bottom (`end`), never longer than
 * 82% of the spine, with a hair of air at both ends. No author on the spine (Hanna, 17 December).
 */
export function spineTitleRun(H: number, start: number, end: number): { from: number; length: number } {
  const air = H * 0.012
  const from = start + air
  const length = Math.max(0, Math.min(H * 0.82, end - air - from))
  return { from, length }
}

/**
 * World units (1 ≈ 1 m, books about 1.5× real size): one thin clear jewel case in a real case's
 * proportions (142 × 125 × 10 mm; CD/E-READER TAKE 2, Hanna, 2 Dec), a bit shorter than the books.
 */
export const CD_CASE = { w: 0.213, h: 0.1875, t: 0.015 }

/** About one thin case for every 3 hours of listening (Hanna, 2 Dec). */
export const MINUTES_PER_CASE = 180

/** At most this many cases (in a box set, about 48 hours), so even an endless listen fits a shelf. */
export const MAX_CASES = 16

/**
 * Over 10 hours, a cardboard box-set sleeve round the cases instead (Hanna, 1 and 2 Dec): a little
 * bigger than a case, still shorter than the books, as wide as the cases inside plus its card.
 */
export const BOX_SET = { w: 0.222, h: 0.196, from: 600, card: 0.004 }

/** Roughly one CD per 75 minutes of listening, at least one (the "4 CD" on a box set's spine). */
export const cdCount = (minutes: number | undefined) => Math.max(1, Math.ceil((minutes && minutes > 0 ? minutes : 0) / 75))

/** How many thin cases a listen is: one per 3 hours, rounded up, at least one. */
export const caseCount = (minutes: number | undefined) =>
  Math.min(MAX_CASES, Math.max(1, Math.ceil((minutes && minutes > 0 ? minutes : 0) / MINUTES_PER_CASE)))

/** A listen of more than 10 hours: a box set. */
export const isBoxSet = (minutes: number | undefined) => typeof minutes === 'number' && minutes > BOX_SET.from

/** What an audiobook stands on the shelf in: thin clear CD cases, or a box set for a long listen. */
export type CdLook = 'case' | 'boxset'

export function cdLook(book: Book): CdLook {
  return isBoxSet(thicknessPages(book)) ? 'boxset' : 'case'
}

/** How many thin cases stand together for this audiobook (or sit in its box set). */
export const casesOf = (book: Book) => caseCount(thicknessPages(book))

/**
 * The size of what an audiobook stands in (Hanna, 2 Dec, replacing 1 Dec's one case that grew
 * fatter): up to 10 hours several thin real cases standing together, one per 3 hours, drawn as one
 * block; over 10 hours a box set as wide as the cases that would be inside, so it keeps growing.
 */
export function cdCaseDims(minutes: number | undefined) {
  const t = caseCount(minutes) * CD_CASE.t
  if (isBoxSet(minutes)) return { w: BOX_SET.w, h: BOX_SET.h, t: t + BOX_SET.card }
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
  /** creases down the spine: none while fresh, more the more she re-read it (T-0227) */
  creases: number
  wear: number
  /** fresh, a hint, gently loved or battered (wearTier) */
  tier: WearTier
  /** the little emblem at the bottom (spineEmblem) */
  emblem?: SpineEmblem
}

/**
 * Creases by wear: a soft paperback creases most, boards and leather a little. A paperback she
 * read once already has a few fine reading creases; a hardcover's square spine has none yet.
 */
export function spineCreases(tier: WearTier, finish: Finish): number {
  const soft = finish === 'gloss' || finish === 'library'
  if (tier === 'battered') return soft ? 9 : 5
  if (tier === 'loved') return soft ? 4 : 2
  if (tier === 'fresh' || tier === 'hint') return soft ? 2 : 0
  return 0
}

const HEX = /^#[0-9a-f]{6}$/i

/** A colour that's safe to paint, or undefined. */
export const cleanAccent = (c: unknown): string | undefined => (typeof c === 'string' && HEX.test(c) ? c.toLowerCase() : undefined)

export function spineParts(book: Book, series?: { key: string; index?: number; base?: string }, digital = true): SpineParts {
  const finish = bookFinish(book)
  const wear = wearLevel(book)
  const inSeries = !!series?.key
  const index = series?.index ?? book.seriesIndex
  const last = (book.authors[0] ?? '').trim().split(/\s+/).at(-1) ?? ''
  const letters = last.replace(/[^\p{L}]/gu, '').slice(0, 3).toUpperCase()
  return {
    finish,
    thin: isThin(book, digital),
    initial: spineInitial(book.title),
    ...(inSeries && typeof index === 'number' && index > 0 && Number.isFinite(index) && { seriesNumber: index }),
    bands: inSeries ? ((hash(series!.key) % 3) as BandStyle) : 0,
    ...(cleanAccent(book.accent) && { accent: cleanAccent(book.accent) }),
    ...(finish === 'library' && { label: letters || 'LIB' }),
    ...(book.wish && typeof book.price === 'number' && book.price > 0 && { priceTag: `€${book.price.toFixed(2)}` }),
    creases: spineCreases(wearTier(book), finish),
    wear,
    tier: wearTier(book),
    ...(spineEmblem(book) && { emblem: spineEmblem(book) }),
  }
}

/**
 * The four shapes of a paper book (D-0158): a small chubby pocket book, a floppy paperback, a stiff
 * hardcover and a tall, thick hardcover. Worked out from the book when it is drawn, never saved.
 */
export type BookShape = 'pocket' | 'paperback' | 'hardcover' | 'tall'
export const BOOK_SHAPES: readonly BookShape[] = ['pocket', 'paperback', 'hardcover', 'tall']

/** Boards round the pages (hardcover, tall), or a soft card cover flush with them (pocket, paperback). */
export const hasBoards = (shape: BookShape) => shape === 'hardcover' || shape === 'tall'

/**
 * A number from 0 to 1 out of a text, its bits mixed at the end: the plain hash gives ids that
 * differ only in their last letter nearly the same number, so neighbours would all look alike.
 */
export function mixedHash(s: string): number {
  let x = hash(s)
  x ^= x >>> 16
  x = Math.imul(x, 0x45d9f3b)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

const goodNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0
const hasGenre = (book: Pick<Book, 'genres'>, names: readonly string[]) => !!book.genres?.some((g) => typeof g === 'string' && names.includes(g.trim().toLowerCase()))

/** How likely each shape is, by genre: pocket, paperback, hardcover, tall (percent). The first row that fits counts. */
type Shares = readonly [number, number, number, number]
const GENRE_SHARES: ReadonlyArray<readonly [readonly string[], Shares]> = [
  [["children's", 'graphic novel'], [0, 25, 45, 30]],
  [['crime', 'mystery', 'thriller', 'horror', 'humour'], [40, 40, 15, 5]],
  [['romance', 'young adult'], [25, 50, 20, 5]],
  [['fantasy', 'science fiction', 'dystopian', 'mythology', 'adventure', 'historical fiction'], [15, 40, 25, 20]],
  [['classics', 'poetry'], [45, 20, 30, 5]],
  [['biography', 'self-help', 'non-fiction'], [5, 40, 30, 25]],
]

/**
 * A paper book's shape on its own (D-0158 §2): a filled-in Hardcover or Paperback decides the
 * binding; the rest follows from its length, year and genre, with a pick fixed by its id.
 */
export function shapeOf(book: Book): BookShape {
  const pages = shelfPages(book, false)
  const shares: number[] = goodNumber(pages) && pages >= 560
    ? [0, 35, 25, 40]
    : goodNumber(book.year) && book.year < 1990
      ? [45, 20, 30, 5]
      : [...(GENRE_SHARES.find(([names]) => hasGenre(book, names))?.[1] ?? [20, 45, 22, 13])]
  // a short book is never a tall, thick one
  if (goodNumber(pages) && pages < 200) {
    shares[0] += shares[3]
    shares[3] = 0
  }
  const formats = formatsOf(book)
  if (formats.includes('hardcover')) shares[0] = shares[1] = 0
  else if (formats.includes('paperback')) shares[2] = shares[3] = 0
  let pick = mixedHash(`shape:${book.id}`) * shares.reduce((a, b) => a + b, 0)
  for (let i = 0; i < shares.length; i++) {
    pick -= shares[i]
    if (pick < 0) return BOOK_SHAPES[i]
  }
  return 'paperback'
}

/**
 * The shape of a book in a series that stands in `shape`: the same, unless its own filled-in
 * format says otherwise, then it keeps its own binding (at the series' height).
 */
export function shapeInSeries(book: Book, shape: BookShape): BookShape {
  const formats = formatsOf(book)
  if (formats.includes('hardcover')) return hasBoards(shape) ? shape : 'hardcover'
  if (formats.includes('paperback')) return hasBoards(shape) ? 'paperback' : shape
  return shape
}

/** The three papers (D-0158): a clear step apart, instead of a slowly sliding yellow. */
export type Paper = 'white' | 'cream' | 'yellowed'
/** What the near-white paper picture is multiplied with. */
export const PAPER_TINT: Record<Paper, string> = { white: '#ffffff', cream: '#f3e2bd', yellowed: '#e3bd7a' }

export function paperOf(book: Book, shape: BookShape): Paper {
  if (book.wish) return 'white'
  if (goodNumber(book.year) && (book.year < 1990 || (shape === 'pocket' && book.year < 2005))) return 'yellowed'
  if (wearTier(book) === 'battered') return 'yellowed'
  if (hasGenre(book, ['non-fiction', 'self-help', 'biography', "children's", 'graphic novel'])) return 'white'
  return hasBoards(shape) && mixedHash(`paper:${book.id}`) < 0.35 ? 'white' : 'cream'
}

/** Rough-cut pages: some of the prettier hardcovers. */
export function roughOf(book: Book, shape: BookShape): boolean {
  return hasBoards(shape) && hasGenre(book, ['fantasy', 'historical fiction', 'mythology', 'classics', 'poetry']) && mixedHash(`rough:${book.id}`) < 0.35
}

/** The ribbons' colours: burgundy, deep blue, moss. */
export const RIBBONS = ['#9c2f45', '#2f4a8c', '#4d6b3a'] as const

/** A hardcover's ribbon colour (its head band has it too), and whether it has a ribbon at all. */
export interface BookRibbon {
  colour: 0 | 1 | 2
  ribbon: boolean
}

/** Ribbon and head band: only between boards; the prettier genres more often. Never the colour nearest the spine's. */
export function ribbonOf(book: Book, shape: BookShape): BookRibbon | undefined {
  if (!hasBoards(shape)) return undefined
  const share = (shape === 'tall' ? 0.6 : 0.3) + (hasGenre(book, ['classics', 'poetry', 'fantasy', 'mythology', 'romance']) ? 0.25 : 0)
  const away = (c: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) - (parseInt(book.color?.slice(i, i + 2) ?? '', 16) || 0))
    return r * r + g * g + b * b
  }
  const clear = ([0, 1, 2] as Array<0 | 1 | 2>).sort((a, b) => away(RIBBONS[b]) - away(RIBBONS[a])).slice(0, 2)
  return { colour: clear[mixedHash(`ribbon-colour:${book.id}`) < 0.5 ? 0 : 1], ribbon: mixedHash(`ribbon:${book.id}`) < share }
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
