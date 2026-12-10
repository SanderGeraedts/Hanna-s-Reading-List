import type { Book } from '../library'
import { PILE_CAP, pileBooks, sleepShelfIds, somedayBooks } from '../someday'
import { kindOf } from './plants'
import type { PlantKind } from './plants'

/**
 * The greenhouse in the garden's corner (T-0188, with Hanna, 10 December 2026): the books still to
 * come, before they are plants. Worked out from her books alone; nothing here is saved on a book.
 *
 * - **Seedlings**: one pot per pile book (`pileBooks`), and the book(s) she is reading now as the
 *   biggest seedlings, growing with `progress`.
 * - **Seed packets**: her Someday books, on a shelf of their own.
 * - A seedling is a young version of the plant the book will become (`kindOf`, genre + length),
 *   so planting it out is one continuous plant.
 * - Two marks live on this device only, like the garden's seen note (`seen.ts`): the day the
 *   seedlings were last watered, and which books stood in pots at her last visit (for planting
 *   out after a finish).
 */

export interface Seedling {
  book: Book
  /** the plant it will become: the same kind as its plant in the garden */
  kind: PlantKind
  /** she is reading it now: the biggest seedling, growing with progress */
  reading: boolean
  /** how big it is drawn, in the garden's own plant scale (1 = a full-grown plant) */
  scale: number
}

/** A pile book's seedling: a small sprout, all the same size. */
export const PILE_SCALE = 0.2
/** A book she is reading: at least this big, and up to READING_MAX at the end. */
export const READING_MIN = 0.35
export const READING_MAX = 0.85

const clamp01 = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0)

/** How big a seedling is: a book she is reading grows with its progress; a pile book is a sprout. */
export function seedlingScale(book: Book, reading: boolean): number {
  if (!reading) return PILE_SCALE
  return Math.round((READING_MIN + (READING_MAX - READING_MIN) * clamp01(book.progress)) * 1000) / 1000
}

const seedling = (book: Book, reading: boolean): Seedling => ({ book, kind: kindOf(book), reading, scale: seedlingScale(book, reading) })

/** The books she is reading now: the big seedlings, furthest along first. */
export function readingSeedlings(books: readonly Book[]): Seedling[] {
  return books
    .filter((b) => b.status === 'reading' && !b.wish)
    .sort((a, b) => clamp01(b.progress) - clamp01(a.progress))
    .map((b) => seedling(b, true))
}

/** One pot per pile book, Up next first (in its order), then the rest of the pile as it stands. */
export function pileSeedlings(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books)): Seedling[] {
  const pile = pileBooks(books, sleep)
  const up = pile.filter((b) => typeof b.upNext === 'number').sort((a, b) => (a.upNext ?? 0) - (b.upNext ?? 0))
  const rest = pile.filter((b) => typeof b.upNext !== 'number')
  return [...up, ...rest].map((b) => seedling(b, false))
}

/** The seed packets: her Someday books (without the sleep reads, which have a shelf of their own). */
export function seedPackets(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books)): Book[] {
  return somedayBooks(books, sleep)
}

/** The pile's pots: as many as the pile has places, the ones without a book standing empty. */
export const emptyPots = (pile: number, cap = PILE_CAP) => Math.max(0, cap - pile)

export interface GreenhouseView {
  reading: Seedling[]
  pile: Seedling[]
  packets: Book[]
  empty: number
}

export function greenhouse(books: readonly Book[]): GreenhouseView {
  const sleep = sleepShelfIds(books)
  const pile = pileSeedlings(books, sleep)
  return { reading: readingSeedlings(books), pile, packets: seedPackets(books, sleep), empty: emptyPots(pile.length) }
}

/** Every book standing in a pot now (reading and pile): the note kept for planting out. */
export const potIds = (view: Pick<GreenhouseView, 'reading' | 'pile'>): string[] => [...view.reading, ...view.pile].map((s) => s.book.id)

export const EMPTY_PILE = 'Your pile is empty'

// ---- watering: once a day, on this device, fun only ---------------------------------------------

/** Watered already today? A day she watered on another day (or never) leaves the can ready. */
export const wateredToday = (last: string | null | undefined, today: string) => last === today
export const canWater = (last: string | null | undefined, today: string) => !wateredToday(last, today)

/** A stored day read back: a yyyy-mm-dd string, or nothing. */
export function readWatered(raw: unknown): string | null {
  return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null
}

export const WATER_DONE = 'The seedlings perk up. 💧'
export const WATER_AGAIN = 'Watered for today. The can is ready again tomorrow.'

// ---- planting out: a finished book's pot is carried out to its plant -----------------------------

/** The pot note read back: a list of book ids, or nothing (a first visit). */
export function readPots(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter((id): id is string => typeof id === 'string')
}

/**
 * The books to plant out on this visit: the ones in a pot at her last visit that are no longer in a
 * pot and now have a plant in the garden (she finished them). A first visit, with no note, plants
 * nothing out, and a book she put aside (no plant) or moved to Someday simply leaves its pot.
 */
export function plantOutQueue(before: readonly string[] | null, nowInPots: ReadonlySet<string>, planted: ReadonlySet<string>): string[] {
  if (!before) return []
  const out: string[] = []
  for (const id of before) if (!nowInPots.has(id) && planted.has(id) && !out.includes(id)) out.push(id)
  return out
}

/** "Planted out: Dune", "Planted out: Dune and Emma", "Planted out: Dune, Emma and Circe". */
export function plantedOutLine(titles: readonly string[]): string {
  if (!titles.length) return ''
  const list = titles.length === 1 ? titles[0] : `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`
  return `Planted out: ${list}`
}

/** What the greenhouse button says for a screen reader. */
export function greenhouseLabel(view: GreenhouseView): string {
  const pots = view.reading.length + view.pile.length
  const packets = view.packets.length
  return `Greenhouse: ${pots} seedling${pots === 1 ? '' : 's'}, ${packets} seed packet${packets === 1 ? '' : 's'}`
}
