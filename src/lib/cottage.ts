import type { Book } from './library'
import { localDay } from './library'
import { pileBooks, pileFinishDays } from './someday'

/**
 * The cottage builder (Hanna, 4 December 2026), in place of the pile monster: every book she
 * finishes from her pile (pileFinishDays: only pile books, never Someday, never a sleep read) adds
 * the next piece to a cosy cottage. A cottage takes PIECES.length finished pile books; then one of
 * her creatures moves in, the cottage joins her village and a new plot starts. Next to the plot
 * lies a stack of building materials, one per book on her pile now. Everything here is worked out
 * from her books; nothing is saved but a device "seen" mark for the one-time pop-in of a new piece.
 */

/** The pieces of a cottage, in the order they are built. */
export const PIECES = [
  { id: 'foundation', label: 'the foundation' },
  { id: 'wall-low', label: 'the first walls' },
  { id: 'wall-high', label: 'the upper walls' },
  { id: 'door', label: 'the front door' },
  { id: 'window-left', label: 'a window' },
  { id: 'window-right', label: 'a second window' },
  { id: 'roof-beams', label: 'the roof beams' },
  { id: 'roof-left', label: 'roof tiles' },
  { id: 'roof-right', label: 'more roof tiles' },
  { id: 'chimney', label: 'the chimney' },
  { id: 'smoke', label: 'a wisp of smoke' },
  { id: 'attic', label: 'a round attic window' },
  { id: 'step', label: 'the doorstep and lamp' },
  { id: 'path', label: 'the garden path' },
  { id: 'flowers-left', label: 'flowers' },
  { id: 'flowers-right', label: 'more flowers' },
  { id: 'fence', label: 'a little fence' },
  { id: 'tree', label: 'a tree' },
  { id: 'mailbox', label: 'the letterbox' },
  { id: 'wreath', label: 'curtains and a door wreath' },
] as const

export type PieceId = (typeof PIECES)[number]['id']

/** Finished pile books per cottage. */
export const PIECES_PER_COTTAGE = PIECES.length

/** One finished pile book: the piece it built. */
export interface BuildStep {
  book: Book
  day: string
}

export interface Cottage {
  /** 0 for her first cottage */
  index: number
  /** the books that built it, in the order they were finished */
  steps: BuildStep[]
  /** how many pieces stand (PIECES_PER_COTTAGE when done) */
  pieces: number
  done: boolean
  /** the day its last piece went up */
  finishedOn?: string
  palette: CottagePalette
}

export interface Village {
  /** finished cottages, oldest first */
  done: Cottage[]
  /** the cottage being built now (it may have 0 pieces: a fresh plot) */
  current: Cottage
  /** all pieces ever built */
  total: number
}

/** Her finishes from the pile in build order: by day, then by when the book was added, then id (stable). */
export function buildSteps(books: readonly Book[], today = localDay()): BuildStep[] {
  return pileFinishDays(books, today).sort(
    (a, b) => a.day.localeCompare(b.day) || a.book.addedAt - b.book.addedAt || a.book.id.localeCompare(b.book.id),
  )
}

/** Splits build steps into cottages of PIECES_PER_COTTAGE: the finished ones and the one on the plot. */
export function villageFrom(steps: readonly BuildStep[]): Village {
  const done: Cottage[] = []
  let i = 0
  for (; i + PIECES_PER_COTTAGE <= steps.length; i += PIECES_PER_COTTAGE) {
    const part = steps.slice(i, i + PIECES_PER_COTTAGE)
    const index = done.length
    done.push({ index, steps: part, pieces: part.length, done: true, finishedOn: part.at(-1)!.day, palette: cottagePalette(index) })
  }
  const rest = steps.slice(i)
  const index = done.length
  return { done, current: { index, steps: rest, pieces: rest.length, done: false, palette: cottagePalette(index) }, total: steps.length }
}

/** Her village right now, worked out from her books. */
export function village(books: readonly Book[], today = localDay()): Village {
  return villageFrom(buildSteps(books, today))
}

/** The next piece to go up on the current plot (undefined never happens: a full cottage moves to the village). */
export function nextPiece(current: Pick<Cottage, 'pieces'>) {
  return PIECES[Math.min(current.pieces, PIECES_PER_COTTAGE - 1)]
}

/** "Piece 7 of 20" style progress for the plot, and a gentle next step. */
export function plotLine(current: Pick<Cottage, 'pieces' | 'index'>): string {
  const left = PIECES_PER_COTTAGE - current.pieces
  if (current.pieces === 0) return `A fresh plot: finish a book from your pile to lay ${PIECES[0].label}`
  return `${current.pieces} of ${PIECES_PER_COTTAGE} pieces · ${left} ${left === 1 ? 'book' : 'books'} to go`
}

/** The building materials beside the plot: one per book on her pile now. */
export function materialCount(books: readonly Book[]): number {
  return pileBooks(books).length
}

export function materialLine(count: number): string {
  if (count <= 0) return 'No materials waiting: your pile is empty'
  return `${count} ${count === 1 ? 'book' : 'books'} of materials on your pile`
}

// ---- looks: every cottage its own pastel palette ------------------------------------------------

export interface CottagePalette {
  wall: string
  roof: string
  door: string
  trim: string
  flowers: [string, string]
  /** the garden's flower kind */
  garden: 'tulips' | 'daisies' | 'roses'
  /** scalloped or straight roof tiles */
  tiles: 'scallop' | 'straight'
}

// prime lengths, so palettes repeat only after a long while and neighbours never match
const WALLS = ['#fbe3d0', '#e5f2dc', '#e3e8fb', '#fbe6ee', '#fff3c9', '#e6f4f4', '#efe3f8']
const ROOFS = ['#e58f8a', '#8fb8d9', '#b39ad8', '#e7a86b', '#86bfa0']
const DOORS = ['#9fc7e8', '#f2a7b8', '#a7d8b0', '#f5c77e', '#c4a8e6', '#e89a8a', '#8fcfc8']
const TRIMS = ['#ffffff', '#fff8ee', '#fdf2f6']
const FLOWERS: Array<[string, string]> = [
  ['#f49ab3', '#ffd66b'],
  ['#b99cf0', '#ffffff'],
  ['#ff9f80', '#fff3a0'],
  ['#8ec9f5', '#f7b6cf'],
  ['#ffd66b', '#f49ab3'],
]
const GARDENS: CottagePalette['garden'][] = ['tulips', 'daisies', 'roses']

/** The fixed look of cottage `index` (0 for her first): the same on every device, every visit. */
export function cottagePalette(index: number): CottagePalette {
  const i = Math.max(0, Math.floor(index))
  return {
    wall: WALLS[(i * 3) % WALLS.length],
    roof: ROOFS[(i * 2) % ROOFS.length],
    door: DOORS[(i * 4 + 1) % DOORS.length],
    trim: TRIMS[i % TRIMS.length],
    flowers: FLOWERS[(i * 3 + 2) % FLOWERS.length],
    garden: GARDENS[i % GARDENS.length],
    tiles: i % 2 === 0 ? 'scallop' : 'straight',
  }
}

// ---- who moves in ---------------------------------------------------------------------------------

/** The little that resident choice needs from a pet. */
export interface ResidentPet {
  id: string
  hatchDay: string
}

/**
 * Who moves into cottage `index`, finished on `finishedOn`: one of the pets she had hatched by then,
 * taking turns in hatch order (cottage 0 gets the first, cottage 1 the second, …). When she had none
 * yet, any of her pets; with no pets at all, nobody (the drawing shows a cute silhouette).
 */
export function residentFor<P extends ResidentPet>(index: number, finishedOn: string | undefined, pets: readonly P[]): P | undefined {
  if (pets.length === 0) return undefined
  const by = finishedOn ? pets.filter((p) => p.hatchDay <= finishedOn) : []
  const from = by.length > 0 ? by : pets
  return from[Math.max(0, index) % from.length]
}

// ---- the little builder -------------------------------------------------------------------------

const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000

/** Whole days since the last reading day up to `today` (0 = read today); undefined when she never read. */
export function daysSinceReading(readDays: Iterable<string>, today = localDay()): number | undefined {
  let last: string | undefined
  for (const d of readDays) if (d <= today && (!last || d > last)) last = d
  return last === undefined ? undefined : Math.round(dayNumber(today) - dayNumber(last))
}

/** The builder on the material stack: busy, drowsy after 2 days without reading, napping (zzz) after 4. Never cross. */
export type BuilderMood = 'busy' | 'drowsy' | 'napping'

export function builderMood(daysWithout: number | undefined): BuilderMood {
  if (daysWithout === undefined) return 'busy'
  if (daysWithout >= 4) return 'napping'
  if (daysWithout >= 2) return 'drowsy'
  return 'busy'
}

// ---- the one-time pop-in --------------------------------------------------------------------------

/** What this device should play: the newest piece popping in, or a resident moving in. */
export interface CottagePop {
  /** the piece that pops in on the current plot (0-based), when one does */
  piece?: number
  /** a cottage was finished since last time: its resident waves hello */
  movedIn: boolean
  /** the mark to remember on this device */
  seen: number
}

/**
 * What changed since this device last saw the plot (`prev`: total pieces then). The first time
 * nothing plays, it only remembers. A new piece pops in once; when a cottage was completed since,
 * the new resident waves instead. Fewer pieces than before (a finish undone) plays nothing.
 */
export function cottagePop(prev: number | undefined, now: Village): CottagePop {
  const seen = now.total
  if (prev === undefined || now.total <= prev) return { movedIn: false, seen }
  const doneBefore = Math.floor(prev / PIECES_PER_COTTAGE)
  if (now.done.length > doneBefore) return { movedIn: true, seen }
  return { piece: now.current.pieces - 1, movedIn: false, seen }
}

const SEEN_KEY = 'cottage.seen'

/** This device's seen mark (total pieces), read safely. */
export function readCottageSeen(): number | undefined {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (raw === null) return undefined
    const n = Number(raw)
    return Number.isInteger(n) && n >= 0 ? n : undefined
  } catch {
    return undefined
  }
}

export function writeCottageSeen(total: number) {
  try {
    localStorage.setItem(SEEN_KEY, String(total))
  } catch {
    /* storage blocked: it holds for this visit */
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "3 December 2026" */
export function longDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!m) return day
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ''} ${m[1]}`
}
