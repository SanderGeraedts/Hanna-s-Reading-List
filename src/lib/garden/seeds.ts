import type { ChoiceEvent } from '../creatures/choices'
import { seededHash } from '../creatures/hash'
import { daysBetween } from '../creatures/days'
import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { placesByKey } from './logEvents'
import { HEDGE_BAND } from './pathView'
import type { GardenLayout } from './view'
import { BED_GAP } from './view'

/**
 * Flower seeds (handover TODO LIST part 2, item 10c): every book she finishes (not a sleep read)
 * drops a seed in its genre's colour. She plants it with one tap and it comes up in the flower
 * border along the hedge: a seed the day she plants it, a bud the next day, a flower from then on.
 *
 * Seeds come from books finished from `SEEDS_START`, so the border starts empty and fills with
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

// ---- the flower border along the hedge -------------------------------------------------

/** A place in the border, in garden units. */
export interface BorderSpot {
  x: number
  z: number
}

/** The grass strip between the hedge and the first row of beds: the path never comes here. */
const BORDER_Z0 = HEDGE_BAND + 0.1
const BORDER_Z1 = BED_GAP - 0.08
const STEP = 0.26

/**
 * The places in the border, spread out: the first few are far apart, so a handful of flowers
 * stand along the whole hedge instead of bunched at one end. Clear of the birdhouse on the right.
 */
export function borderSpots(layout: GardenLayout): BorderSpot[] {
  const x0 = 0.55
  const x1 = layout.width - 0.95
  const across = Math.max(1, Math.floor((x1 - x0) / STEP) + 1)
  const out: Array<BorderSpot & { order: number }> = []
  for (let i = 0; i < across; i++)
    for (let r = 0; r < 2; r++) {
      const x = x0 + i * STEP + (r ? STEP / 2 : 0)
      if (x > x1) continue
      const z = r ? BORDER_Z1 - 0.04 : BORDER_Z0 + 0.04
      // golden-ratio order: each new flower lands in the biggest gap left
      out.push({ x, z, order: ((i + r * 0.5) * 0.618034) % 1 })
    }
  return out.sort((a, b) => a.order - b.order).map(({ x, z }) => ({ x, z }))
}

/** Where a season's decoration stands: four places along the border, kept free of flowers. */
export function decorationSpots(layout: GardenLayout): BorderSpot[] {
  const z = (BORDER_Z0 + BORDER_Z1) / 2
  const x0 = 0.6
  const x1 = layout.width - 1.0
  return [0.1, 0.37, 0.63, 0.9].map((f) => ({ x: x0 + (x1 - x0) * f, z }))
}

export interface BorderFlower {
  x: number
  z: number
  colour: string
  stage: BloomStage
  /** a planted seed (true) or a wild flower from the garden jobs (false) */
  seed: boolean
}

/** The most flowers the border holds, so the 3D garden stays inside its triangles (D-0051 §6). */
export const MAX_BORDER_FLOWERS = 60

const WILD = ['#f7f3e8', '#f2d45c', '#e8a0c0', '#b9a4e6', '#f2a37a']

/**
 * The border's flowers: her planted seeds first, then the wild flowers from the garden jobs,
 * each in the next free place, clear of the decorations. More than fit: the oldest stay.
 */
export function borderFlowers(layout: GardenLayout, planted: readonly PlantedSeed[], wild: number, decorations: number): BorderFlower[] {
  const deco = decorationSpots(layout).slice(0, decorations)
  const free = borderSpots(layout)
    .filter((s) => deco.every((d) => Math.abs(d.x - s.x) > 0.22))
    .slice(0, MAX_BORDER_FLOWERS)
  const out: BorderFlower[] = []
  for (const p of planted) {
    const at = free[out.length]
    if (!at) return out
    out.push({ ...at, colour: p.colour, stage: p.stage, seed: true })
  }
  for (let i = 0; i < wild; i++) {
    const at = free[out.length]
    if (!at) return out
    out.push({ ...at, colour: WILD[i % WILD.length], stage: 'flower', seed: false })
  }
  return out
}
