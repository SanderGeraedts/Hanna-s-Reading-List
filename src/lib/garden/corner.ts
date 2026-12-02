import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { christmasSeason } from '../christmas'
import type { Season } from './seasons'
import { seriesFinishes } from './path'

/**
 * The reading corner of a year garden (Garden part 1, Hanna's choices of 29 November 2026): the
 * year's reading tree, the series pond and the reading bench. Everything is worked out from her
 * books and the day; nothing is saved.
 *
 * - **The reading tree**: a sapling on 1 January that grows taller and fuller with every book
 *   finished that year (sleep reads never count), follows the season (blossom, green, golden, bare
 *   with snow, and lights at Christmas) and carries one tiny book-leaf per book in the book's
 *   colour. Each year keeps its own tree, as big as that year made it.
 * - **The pond**: appears after the year's first finished series and grows with each one; water
 *   lilies, a frog and ducks visit it (worked out from the day), and it freezes in winter.
 * - **The bench**: under the tree. On a reading day her things lie on it: the open book she is
 *   reading, her lilac mug and a blanket. Her dog lies beside it (drawn by the views).
 *
 * Hooks for part 2 (weather surprises, visiting animals, the dog walking and playing): the pond's
 * guests and the dog's place are each one function here and in `cornerView.ts`, to be extended.
 */

/** Height of the sapling on 1 January and of the tallest tree a year can grow, in garden units. */
export const SAPLING_HEIGHT = 0.4
export const TREE_MAX_HEIGHT = 1.9
/** How quickly the tree nears its full size: each book closes this share of what is left. */
export const TREE_GROWTH = 0.055
/** At most this many book-leaves are drawn (one per book); past it the tree is simply full. */
export const LEAF_CAP = 120
/** The pond's radius after the first series, the step per further series, and the largest it gets. */
export const POND_FIRST = 0.42
export const POND_STEP = 0.09
export const POND_MAX = 0.9

export type TreeLook = 'blossom' | 'green' | 'golden' | 'bare'

export interface ReadingTree {
  /** books finished in the year, sleep reads left out */
  books: number
  /** 0..1: how far the tree is from a sapling to full grown */
  growth: number
  /** in garden units, from the ground to the top */
  height: number
  look: TreeLook
  /** snow on the branches (winter) */
  snow: boolean
  /** fairy lights (the Christmas season) */
  lights: boolean
  /** one colour per book, in the order she finished them (at most `LEAF_CAP`) */
  leaves: string[]
}

export interface PondGuests {
  lilies: number
  frogs: number
  ducks: number
}

export interface SeriesPond {
  /** series finished in the year */
  series: number
  radius: number
  frozen: boolean
  guests: PondGuests
}

export interface BenchThings {
  /** the book she is reading, lying open: its colour and title */
  book: { title: string; color: string } | null
  mug: boolean
  blanket: boolean
}

export interface YearCorner {
  tree: ReadingTree
  pond: SeriesPond | null
  /** her things on the bench: only on a reading day, in today's year garden */
  bench: BenchThings | null
}

export const TREE_LOOK: Record<Season, TreeLook> = { spring: 'blossom', summer: 'green', autumn: 'golden', winter: 'bare' }

/** 0..1 from the number of books: every book adds a little, never quite all the way. */
export const treeGrowth = (books: number) => 1 - Math.pow(1 - TREE_GROWTH, Math.max(0, books))

/** The year's reading tree. */
export function readingTree(all: readonly Book[], year: number, season: Season, today: string): ReadingTree {
  const sleep = sleepReadIds(all as Book[])
  const seen = new Set<string>()
  const colours: string[] = []
  const finishes = allFinishes(all as Book[])
    .filter((f) => f.day && f.day.startsWith(`${year}-`) && f.day <= today && !sleep.has(f.book.id))
    .sort((a, b) => a.day!.localeCompare(b.day!))
  for (const f of finishes) {
    if (seen.has(f.book.id)) continue
    seen.add(f.book.id)
    colours.push(f.book.color || '#8a9a6a')
  }
  const books = seen.size
  const growth = treeGrowth(books)
  return {
    books,
    growth,
    height: SAPLING_HEIGHT + (TREE_MAX_HEIGHT - SAPLING_HEIGHT) * growth,
    look: TREE_LOOK[season],
    snow: season === 'winter',
    // the lights are Christmas's: only in this year's garden, and only in the Christmas season
    lights: today.startsWith(`${year}-`) && christmasSeason(today),
    leaves: colours.slice(0, LEAF_CAP),
  }
}

/** A small, steady number from a string: the same day always gives the same guests. */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Who visits the pond today (part 2 may add more visitors here): water lilies always float on it
 * outside winter, one per series up to five; a frog comes on most days in spring and summer; ducks
 * come every other day or so once there are two series. A frozen pond has no guests.
 */
export function pondGuests(series: number, season: Season, day: string): PondGuests {
  if (series <= 0 || season === 'winter') return { lilies: 0, frogs: 0, ducks: 0 }
  const lilies = Math.min(5, series)
  const warm = season === 'spring' || season === 'summer'
  const frogs = warm && hash(`${day}|frog`) % 3 !== 0 ? Math.min(2, 1 + Math.floor(series / 4)) : 0
  const ducks = series >= 2 && hash(`${day}|duck`) % 2 === 0 ? Math.min(3, 1 + Math.floor((series - 2) / 2)) : 0
  return { lilies, frogs, ducks }
}

/** The year's pond: none before the year's first finished series. */
export function seriesPond(all: readonly Book[], year: number, season: Season, today: string): SeriesPond | null {
  const series = seriesFinishes(all, today).filter((f) => f.day.startsWith(`${year}-`)).length
  if (series === 0) return null
  return {
    series,
    radius: Math.min(POND_MAX, POND_FIRST + POND_STEP * (series - 1)),
    frozen: season === 'winter',
    guests: pondGuests(series, season, today),
  }
}

const readToday = (b: Book, today: string) => (b.readingLog?.[today] ?? 0) > 0 || (b.finished ?? []).includes(today)

/**
 * Her things on the bench: only on a reading day (she read something today or finished a book),
 * and only in today's year garden. The open book is the one she is reading that she read today,
 * else the book she is reading that she last read; a sleep read only when there is no other.
 */
export function benchThings(all: readonly Book[], year: number, today: string): BenchThings | null {
  if (!today.startsWith(`${year}-`)) return null
  if (!all.some((b) => !b.wish && readToday(b, today))) return null
  const sleep = sleepReadIds(all as Book[])
  const lastRead = (b: Book) => Object.keys(b.readingLog ?? {}).filter((d) => d <= today).sort().pop() ?? ''
  const reading = all
    .filter((b) => b.status === 'reading' && !b.wish)
    .sort((a, b) => Number(sleep.has(a.id)) - Number(sleep.has(b.id)) || Number(readToday(b, today)) - Number(readToday(a, today)) || lastRead(b).localeCompare(lastRead(a)))
  const book = reading[0] ?? all.find((b) => (b.finished ?? []).includes(today)) ?? null
  return { book: book ? { title: book.title, color: book.color || '#8e6b54' } : null, mug: true, blanket: true }
}

/** The whole reading corner of a year garden. */
export function yearCorner(all: readonly Book[], year: number, season: Season, today: string): YearCorner {
  return {
    tree: readingTree(all, year, season, today),
    pond: seriesPond(all, year, season, today),
    bench: benchThings(all, year, today),
  }
}

/** For the garden's summary, read out by a screen reader: what the corner shows. */
export function cornerSentence(corner: YearCorner | null | undefined, dog = false): string {
  if (!corner) return ''
  const { tree, pond, bench } = corner
  const books = tree.books === 0 ? 'a sapling, waiting for the year’s first book' : `grown from ${tree.books} ${tree.books === 1 ? 'book' : 'books'}`
  const parts = [`The year’s reading tree is ${books}.`]
  if (pond) parts.push(`A ${pond.frozen ? 'frozen ' : ''}pond from ${pond.series} finished ${pond.series === 1 ? 'series' : 'series'}.`)
  if (bench) parts.push(`On the reading bench lie ${bench.book ? `${bench.book.title}, open, ` : ''}your lilac mug and a blanket.`)
  if (dog) parts.push('Your dog lies by the bench.')
  return parts.join(' ')
}
