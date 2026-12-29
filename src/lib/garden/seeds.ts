import type { ChoiceEvent } from '../creatures/choices'
import { seededHash } from '../creatures/hash'
import { daysBetween } from '../creatures/days'
import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { placesByKey } from './logEvents'

/**
 * Flower seeds (handover TODO LIST part 2, item 10c): every book she finishes (not a sleep read)
 * drops a seed in its genre's colour. She plants it with one tap and it comes up in the grass
 * round the reading tree: a seed the day she plants it, a bud the next day, a flower from then on.
 *
 * Seeds come from books finished from `SEEDS_START`, so the meadow starts empty and fills with
 * what she reads from now on. Saved as one `place` event per planted seed, key `g:s:<hash of the
 * book id>` (a key stays short whatever the id), with the day it was planted.
 */

export const SEEDS_START = '2026-12-01'

export const SEED_KEY_PREFIX = 'g:s:'

export const seedKey = (bookId: string) => `${SEED_KEY_PREFIX}${seededHash(bookId).toString(36)}`

/** A genre's flower colour: warm and soft, one per genre. */
export const GENRE_SEED_COLOUR: Record<string, string> = {
  Fantasy: '#b48ee0',
  Romance: '#f08aa8',
  'Science fiction': '#7fb3e6',
  Dystopian: '#9aa3b5',
  Mystery: '#6f7fd0',
  Thriller: '#d9534f',
  Crime: '#b03a48',
  Horror: '#7a4b8c',
  Mythology: '#e6c25a',
  'Historical fiction': '#c98a5a',
  Adventure: '#f2a33a',
  'Young adult': '#ff9ec7',
  "Children's": '#ffd166',
  Classics: '#e8dcc0',
  Humour: '#ffe066',
  'Graphic novel': '#5ec4c4',
  Poetry: '#c9a6e6',
  Biography: '#a6c48a',
  'Self-help': '#8fd1a0',
  'Non-fiction': '#8fbf9f',
}

const SPARE = ['#e8a0b4', '#f2c46d', '#9fc9e6', '#b8d98f', '#c9a6e6', '#f2a37a']
/** A book without a genre gives a white seed. */
export const NO_GENRE_COLOUR = '#f6f2ea'

export function genreColour(genre: string | undefined): string {
  if (!genre) return NO_GENRE_COLOUR
  return GENRE_SEED_COLOUR[genre] ?? SPARE[seededHash(genre) % SPARE.length]
}

export interface Seed {
  bookId: string
  title: string
  genre: string | null
  colour: string
  /** the day the book was finished */
  day: string
}

/** Every seed she has had: one per book finished (not a sleep read) on or after the start. */
export function seedsOf(books: readonly Book[], start = SEEDS_START): Seed[] {
  const shelf = books.filter((b) => !b.wish) as Book[]
  const sleep = sleepReadIds(shelf)
  const first = new Map<string, { book: Book; day: string }>()
  for (const f of allFinishes(shelf)) {
    if (!f.day || f.day < start || sleep.has(f.book.id)) continue
    const had = first.get(f.book.id)
    if (!had || f.day < had.day) first.set(f.book.id, { book: f.book, day: f.day })
  }
  return [...first.values()]
    .sort((a, b) => a.day.localeCompare(b.day) || a.book.addedAt - b.book.addedAt)
    .map(({ book, day }) => {
      const genre = book.genres?.[0] ?? null
      return { bookId: book.id, title: book.title, genre, colour: genreColour(genre ?? undefined), day }
    })
}

export type BloomStage = 'seed' | 'bud' | 'flower'

export interface PlantedSeed extends Seed {
  planted: string
  stage: BloomStage
}

export const stageOn = (planted: string, today: string): BloomStage => {
  const d = daysBetween(planted, today)
  return d <= 0 ? 'seed' : d === 1 ? 'bud' : 'flower'
}

export interface SeedState {
  /** seeds waiting in her pocket, oldest first */
  waiting: Seed[]
  /** planted, in the order she planted them */
  planted: PlantedSeed[]
}

export function seedState(books: readonly Book[], log: readonly ChoiceEvent[], today: string): SeedState {
  const all = seedsOf(books)
  const placed = placesByKey(log, SEED_KEY_PREFIX)
  const waiting: Seed[] = []
  const planted: Array<PlantedSeed & { at: number }> = []
  for (const s of all) {
    const p = placed.get(seedKey(s.bookId))
    if (p) planted.push({ ...s, planted: p.day, stage: stageOn(p.day, today), at: p.at })
    else waiting.push(s)
  }
  planted.sort((a, b) => a.at - b.at || a.planted.localeCompare(b.planted))
  return { waiting, planted: planted.map(({ at: _at, ...rest }) => rest) }
}

/** The event body for planting the oldest waiting seed, or null when there is none. */
export function plantSeed(books: readonly Book[], log: readonly ChoiceEvent[], today: string) {
  const next = seedState(books, log, today).waiting[0]
  if (!next) return null
  return { event: { kind: 'place', key: seedKey(next.bookId), day: today } as const, seed: next }
}

// ---- the meadow round the reading tree -------------------------------------------------

const WILD = ['#f7f3e8', '#f2d45c', '#e8a0c0', '#b9a4e6', '#f2a37a']

/** The flowers of the meadow round the reading tree: hers from her seeds first, then the wild ones of the garden jobs. */
export function meadowFlowers(planted: readonly PlantedSeed[], wild: number): Array<{ stage: BloomStage; colour: string; wild?: boolean }> {
  const hers = planted.map((p) => ({ stage: p.stage, colour: p.colour }))
  const free = Array.from({ length: wild }, (_, i) => ({ stage: 'flower' as const, colour: WILD[i % WILD.length], wild: true }))
  return [...hers, ...free]
}
