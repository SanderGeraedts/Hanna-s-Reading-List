import type { Book } from './library'
import { seriesGroups } from './series'
import { thicknessPages } from './listening'
import type { NookThemeId } from './nookThemes'
import { poseOf } from './pose'
import { EREADER, cdCaseDims, hasBoards, mixedHash, paperOf, ribbonOf, roughOf, shapeInSeries, shapeOf, shelfKind, shelfPages, wearTier } from './bookLooks'
import type { BookRibbon, BookShape, Paper } from './bookLooks'
import type { BookPose } from './pose'
import { BOOKEND, CD_LEAN_SHARE, JITTER, LEAN, PILE, PULLED_OUT, SLIM_CD, bookendMix, hasListenCopy, hash as lifeHash, jitterOf, leanAngle, leaned } from './shelfLife'
import type { BookendKind, EarnedBookend } from './shelfLife'
import { treasureAnchors } from './shelfTreasures'
import { BUILT_IN_MIN_ROWS, POST_ROOM, POST_W, tallCaseInnerWidth } from './tallCase'
import type { TreasureKind, TreasurePlace } from './shelfTreasures'

/** World units: 1 unit ≈ 1 metre. */
export const SHELF = {
  innerWidth: 1.6,
  rowHeight: 0.44,
  board: 0.03,
  /** the plinth the lowest shelf lies on, on every device (T-0285) */
  base: 0.06,
  side: 0.04,
  depth: 0.3,
  gap: 0.004,
  minRows: 3,
}

export interface BookDims {
  /** width of the cover */
  w: number
  /** height */
  h: number
  /** thickness (spine width) */
  t: number
}

/**
 * A series shares a colour family whose base is the colour of its first book on this bookcase
 * (T-0227). Its shared shape and size come from the whole library instead (bookBodies).
 */
export function seriesBase(books: Book[], series: ReadonlyMap<string, { key: string; index?: number }>, digital = true): Map<string, string> {
  const first = new Map<string, Book>()
  const at = (b: Book) => series.get(b.id)?.index ?? 1e9
  for (const b of books) {
    const key = series.get(b.id)?.key
    if (!key || shelfKind(b, digital) !== 'paper') continue
    const have = first.get(key)
    if (!have || at(b) < at(have)) first.set(key, b)
  }
  return new Map([...first].map(([key, b]) => [key, b.color]))
}

/**
 * The size of each shape (D-0158): heights in four bands with nothing in between, because the steps
 * are what she sees; the width as a share of the height when no cover shape is known; the thickness
 * at 280 pages, per page more or less, and its limits.
 */
export const SHAPE_SIZE: Record<BookShape, { h: readonly [number, number]; aspect: readonly [number, number]; t: number; perPage: number; tMin: number; tMax: number }> = {
  pocket: { h: [0.205, 0.22], aspect: [0.6, 0.64], t: 0.031, perPage: 0.00009, tMin: 0.018, tMax: 0.055 },
  paperback: { h: [0.258, 0.28], aspect: [0.64, 0.68], t: 0.031, perPage: 0.00009, tMin: 0.014, tMax: 0.068 },
  hardcover: { h: [0.306, 0.326], aspect: [0.66, 0.7], t: 0.036, perPage: 0.00009, tMin: 0.025, tMax: 0.075 },
  tall: { h: [0.344, 0.36], aspect: [0.7, 0.76], t: 0.042, perPage: 0.00007, tMin: 0.042, tMax: 0.072 },
}
/** The lowest and the highest paper book. */
export const BOOK_HEIGHT = { min: SHAPE_SIZE.pocket.h[0], max: SHAPE_SIZE.tall.h[1] }
/** No cover is wider than this, so every book stays inside the case. */
export const MAX_COVER_W = 0.282
/** A book without a page count is as thick as one of about this many pages, by its hash. */
export const UNKNOWN_PAGES = { min: 230, max: 350 }
/** A book she read often is a little thicker: its pages have been open so many times. */
export const WEAR_SWELL = { new: 1, fresh: 1, hint: 1, loved: 1.03, battered: 1.06 } as const

/** What a paper book looks like, worked out once from her whole library: the same on every bookcase (D-0158). */
export interface BookBody {
  shape: BookShape
  dims: BookDims
  paper: Paper
  /** rough-cut pages */
  rough: boolean
  /** the ribbon and head band of a book with boards */
  ribbon?: BookRibbon
}

const within = (id: string, [min, max]: readonly [number, number]) => min + mixedHash(id) * (max - min)

/** A cover's shape: its own when known (never stretched), else one that fits the book's shape. */
const aspectOf = (book: Book, shape: BookShape) =>
  typeof book.coverAspect === 'number' && book.coverAspect > 0 ? Math.min(0.82, Math.max(0.58, book.coverAspect)) : within(`width:${book.id}`, SHAPE_SIZE[shape].aspect)

/** How thick a book of this shape is by its pages, before any wear. */
function thicknessOf(book: Book, shape: BookShape): number {
  const known = shelfPages(book, false)
  const pages = typeof known === 'number' && known > 0 ? known : within(`pages:${book.id}`, [UNKNOWN_PAGES.min, UNKNOWN_PAGES.max])
  const s = SHAPE_SIZE[shape]
  return Math.min(s.tMax, Math.max(s.tMin, s.t + (pages - 280) * s.perPage))
}

/** One paper book's body; in a series (`first`: the book of it she added first) it takes that book's shape, height and thickness. */
function bodyOf(book: Book, first: Book = book): BookBody {
  const lead = shapeOf(first)
  const shape = first === book ? lead : shapeInSeries(book, lead)
  // a wide, tall book gets lower instead of sticking out of the back of the case
  const h = Math.min(within(`height:${first.id}`, SHAPE_SIZE[lead].h), MAX_COVER_W / aspectOf(first, lead))
  return {
    shape,
    dims: { w: Math.min(MAX_COVER_W, h * aspectOf(book, shape)), h, t: thicknessOf(first, lead) * WEAR_SWELL[wearTier(book)] },
    paper: paperOf(book, shape),
    rough: roughOf(book, shape),
    ...(hasBoards(shape) && { ribbon: ribbonOf(book, shape) }),
  }
}

/**
 * Every book's body, worked out from her WHOLE library (D-0158 §3), for every bookcase, the reading
 * stack, the Up next pile and the shelf replay. A series stands as a matching set in the shape of
 * the book of it she added first (then the lowest id), so a new part never changes the ones there.
 */
export function bookBodies(library: readonly Book[]): Map<string, BookBody> {
  const series = seriesGroups([...library])
  const first = new Map<string, Book>()
  const before = (a: Book, b: Book) => (a.addedAt || 0) - (b.addedAt || 0) || (a.id < b.id ? -1 : 1)
  for (const b of library) {
    const key = series.get(b.id)?.key
    if (!key) continue
    const have = first.get(key)
    if (!have || before(b, have) < 0) first.set(key, b)
  }
  return new Map(library.map((b) => [b.id, bodyOf(b, first.get(series.get(b.id)?.key ?? ''))]))
}

/**
 * One book's size by itself, without its series. On the Digital bookcase (`digital`) an audiobook is
 * CD cases and an e-book an e-reader (bookKind), in their own sizes; elsewhere, and for every other
 * book, it is a paper book in its shape's size (Hanna, 2 and 28 Dec).
 */
export function bookDims(book: Book, digital = true): BookDims {
  const kind = shelfKind(book, digital)
  if (kind === 'cd') return cdCaseDims(thicknessPages(book))
  if (kind === 'ereader') return { ...EREADER }
  return bodyOf(book).dims
}

export interface Slot {
  x: number
  y: number
  z: number
  row: number
  /** the pose the shelf actually draws this book in (D-0044 §7: standing when its own doesn't fit) */
  pose: BookPose
  /**
   * BOOKS B: how far the book tips sideways, in radians round the shelf's depth (positive: its top
   * to the left), already counted in x and y. A leaning book's few degrees, or another standing
   * book's hair off upright; left out = straight up.
   */
  lean?: number
}

/** A bookend at the end of a row (BOOKS B): its centre x, the floor it stands on and its depth. */
export interface BookendSlot {
  kind: BookendKind
  x: number
  floorY: number
  z: number
  row: number
}

/**
 * A shelf treasure (shelfTreasures): a small earned object standing just after a book, in a
 * footprint of its own so it never overlaps a book, a CD case, a bookend or a decoration.
 */
export const TREASURE = { w: 0.05, h: 0.1, d: 0.05, gap: 0.005 }

/** Where a shelf treasure stands: its centre x, the floor it stands on and its depth. `id` is the book it stands after. */
export interface TreasureSlot {
  kind: TreasureKind
  /** which treasure it is (TreasurePlace.key, else the kind) */
  key: string
  id: string
  x: number
  floorY: number
  z: number
  row: number
}

/** The slim CD case leaning next to a paper book she also listens to (BOOKS B): `id` is that book's. */
export interface CompanionSlot {
  id: string
  x: number
  y: number
  z: number
  /** radians, positive: its top to the left, against the book */
  lean: number
  row: number
}

/**
 * How much room a book takes in each direction in a pose (D-0044 §4):
 * `along` the shelf, `up` from the shelf floor and `deep` into the case.
 */
export function footprint(d: BookDims, pose: BookPose): { along: number; up: number; deep: number } {
  if (pose === 'faceout') return { along: d.w, up: d.h, deep: d.t }
  if (pose === 'flat') return { along: d.h, up: d.t, deep: d.w }
  return { along: d.t, up: d.h, deep: d.w }
}

/** How far a stack of flat books may grow before it reaches the shelf above. */
export const stackRoom = () => SHELF.rowHeight - SHELF.board - SHELF.gap

/** A flat book in a stack is nudged a couple of millimetres along the shelf, alternately. */
export const STACK_SHIFT = 0.002

export type DecorKind = 'shelf-pet' | 'cassette' | 'koala' | 'succulent' | 'frame' | 'candle' | 'vase' | 'cat' | 'mug' | 'ivy' | ShopDecorKind
/** Decorations she buys in the creature shop (T-0031): on the shelves only once bought. */
export type ShopDecorKind = 'dragon-plush' | 'pennant' | 'egg-display' | 'snow-globe'

/**
 * Decorations in placement order and their footprint width. `'shelf-pet'` comes FIRST
 * so the favourite creature always gets the right-hand end of the top row (T-0033 §8a);
 * the koala and the rest follow on later shelves (the layout code pushes books along to
 * make room).
 */
export const DECOR: Array<{ kind: DecorKind; width: number }> = [
  { kind: 'shelf-pet', width: 0.17 },
  { kind: 'koala', width: 0.17 },
  // the newer ones first, so they get a shelf before the older ones
  { kind: 'cat', width: 0.18 },
  { kind: 'mug', width: 0.1 },
  { kind: 'ivy', width: 0.11 },
  { kind: 'candle', width: 0.08 },
  { kind: 'succulent', width: 0.11 },
  { kind: 'frame', width: 0.15 },
  { kind: 'vase', width: 0.11 },
]
/** The shop's decorations (T-0031 Design §2, each at most 0.16 wide), in shop order. */
export const SHOP_DECOR: Array<{ kind: ShopDecorKind; width: number }> = [
  { kind: 'dragon-plush', width: 0.16 },
  { kind: 'pennant', width: 0.16 },
  { kind: 'egg-display', width: 0.13 },
  { kind: 'snow-globe', width: 0.11 },
]
/** Her podcasts' cassette player and tape stack (Podcasts, 5 Dec 2026): only while she has a podcast. */
export const PODCAST_DECOR: Array<{ kind: DecorKind; width: number }> = [{ kind: 'cassette', width: 0.21 }]
const ALL_DECOR = [...DECOR, ...SHOP_DECOR, ...PODCAST_DECOR]
/** at most one decoration per shelf, so the books stay the main thing */
const DECOR_PER_ROW = 1
const DECOR_GAP = 0.05
const DECOR_MARGIN = 0.035

export interface DecorSlot {
  kind: DecorKind
  /** centre x, and the y of the shelf surface it stands on */
  x: number
  floorY: number
  row: number
}

/** A book nook: a little lit alley in a book-sized box, standing between groups of books. */
export const NOOK = { width: 0.12, height: 0.3, depth: 0.22, gap: 0.012 }

export interface NookSlot {
  /** id of the book the nook stands in front of */
  before: string
  /** the group that starts after the nook, painted on its hanging sign */
  label: string
  x: number
  floorY: number
  row: number
  /** every book of this series on the shelf is read (series only) */
  complete?: boolean
  /** a finished series: how many times every book has been read; the nook wears a medal for it */
  medal?: number
  /** the whole series is a sleep read: a moon on the sign */
  sleep?: boolean
  /** nooks: the scene inside, and this group's own version of it */
  theme?: NookThemeId
  variant?: number
}

/** A slim labelled marker standing before each series when sorted by series. */
export const DIVIDER = { width: 0.03, height: 0.2, depth: 0.15, gap: 0.008 }

export type DividerSlot = NookSlot

/** What stands just before a book: a nook (between reading-status groups) or a series divider. */
export interface Separator {
  kind: 'nook' | 'divider'
  label: string
  /** a series whose books on the shelf are all read: the divider turns gold */
  complete?: boolean
  /** a finished series: how many times every book has been read, for its medal */
  medal?: number
  /** the whole series is a sleep read */
  sleep?: boolean
  /** nooks: the scene inside, and this group's own version of it */
  theme?: NookThemeId
  variant?: number
}

export interface ShelfLayout {
  slots: Map<string, Slot>
  decor: DecorSlot[]
  nooks: NookSlot[]
  dividers: DividerSlot[]
  dims: Map<string, BookDims>
  /** the shape of each paper book (none for a CD case or an e-reader) */
  bodies: Map<string, BookBody>
  /** each book's series (key '' for a standalone), for the series number and box-set spines */
  series?: ReadonlyMap<string, { key: string; index?: number; base?: string }>
  /** BOOKS B: the bookends at the ends of the rows (only with ShelfLife) */
  bookends?: BookendSlot[]
  /** BOOKS B: the slim CD cases next to paper books she also listens to (only with ShelfLife) */
  companions?: CompanionSlot[]
  /** her shelf treasures (only with ShelfLife and treasures to show) */
  treasures?: TreasureSlot[]
  /**
   * A bookcase in parts (T-0259: the To read case's pile, sleep reads and Someday): each part's
   * first and last row (row 0 = top), in the order the parts were given. Only with `parts`.
   */
  parts?: Array<{ from: number; to: number }>
  innerWidth: number
  /** the middle post's width (D-0161): it stands in the case's middle and nothing touches it; none on a phone */
  post?: number
  rows: number
  caseWidth: number
  caseHeight: number
}

/** y of the top surface of the board books in `row` stand on (row 0 = top). */
export function rowFloorY(row: number, rows: number) {
  return SHELF.base + (rows - 1 - row) * SHELF.rowHeight + SHELF.board
}

/**
 * How far something centred at `x` (from the case's middle), reaching `half` to either side, moves along the
 * shelf to stay out of the middle post and the case's sides (D-0161); 0 when it stands clear already.
 */
export function woodShift(x: number, half: number, innerWidth: number, post = 0): number {
  const end = Math.max(0, innerWidth / 2 - half)
  let at = Math.min(end, Math.max(-end, x))
  if (post && Math.abs(at) < post / 2 + half) at = (x < 0 ? -1 : 1) * (post / 2 + half)
  return at - x
}

/** Whether something from `left` to `right` (from the case's middle) is clear of the middle post (D-0161). */
export const clearOfPost = (left: number, right: number, post = 0) => !post || right <= -post / 2 || left >= post / 2

/** The underside of the board above `row`: where its light strip and its part's back end. */
export const rowTopY = (row: number, rows: number) => rowFloorY(row, rows) + SHELF.rowHeight - SHELF.board

/** How tall a case with `rows` shelves is, without its crown. */
export const caseHeightOf = (rows: number) => SHELF.base + rows * SHELF.rowHeight + SHELF.board

export interface ShelfFit {
  innerWidth: number
  minRows: number
  /**
   * The digital look (Hanna, 2 Dec): e-books and audiobooks as e-readers and CD cases, on the
   * Digital bookcase or a digital-only filter (digitalView). Off, every book is a paper book.
   * Left out, the digital look, as the shelf always drew them before.
   */
  digital?: boolean
  /** every paper book's shape and size, worked out from her whole library (bookBodies); left out, from the books given */
  bodies?: ReadonlyMap<string, BookBody>
  /** the middle post's width on the computer's built-in case (D-0161); left out on a phone */
  post?: number
}

/** Header room and side margin the camera keeps around the bookcase. */
export const FRAME = { vertical: 1.28, horizontal: 1.12 }

/**
 * How high the crown stands on top of the bookcase (D-0161): the carved cornice of the computer's
 * built-in case, or the low mouldings of the phone's narrow one. What stands on the case asks here.
 */
export const crownHeight = (builtIn: boolean) => (builtIn ? 0.17 : 0.08)

/**
 * Scrolled to the top, how far the top of the view is above the top of the
 * case (world units). Without a header height (desktops): 14% of the view, as
 * before. On a phone the header's real height decides (#181): the crown and
 * the top shelf start below it, so the header never covers the top shelf.
 */
export function topGap(viewH: number, worldPerPx: number, headerPx: number) {
  const base = viewH * 0.14
  if (!(headerPx > 0)) return base
  return Math.max(base, (headerPx + 8) * worldPerPx + crownHeight(false))
}

/**
 * Shapes the bookcase to the screen: wide on desktop, narrow and taller on a
 * portrait phone so the camera can come closer and the books appear bigger.
 * Widths are quantised so small viewport changes (mobile URL bar) don't reflow.
 */
export function shelfFitFor(aspect: number): ShelfFit {
  const sides = SHELF.side * 2
  if (aspect < 0.8) {
    // phone held upright: a narrow case across the full width, scrolled vertically,
    // so the books come out large enough to read and tap
    const innerWidth = clamp(Math.floor(aspect * 1.25 * 20) / 20, 0.5, SHELF.innerWidth)
    const viewHeight = ((innerWidth + sides) * 1.09) / aspect
    return { innerWidth, minRows: Math.max(2, Math.ceil((viewHeight * 0.75) / SHELF.rowHeight)) }
  }
  // a pleasant width for this screen shape, and the case height that pairs with it
  const target = clamp(aspect * 1.45, 0.6, SHELF.innerWidth)
  const pairedHeight = ((target + sides) * FRAME.horizontal) / (aspect * FRAME.vertical)
  const minRows = Math.max(
    SHELF.minRows,
    Math.round((pairedHeight - SHELF.base - SHELF.board) / SHELF.rowHeight),
  )
  // now pick the width that makes exactly `minRows` shelves fill the screen
  const caseHeight = caseHeightOf(minRows)
  const fitted = (caseHeight * FRAME.vertical * aspect) / FRAME.horizontal - sides
  const innerWidth = clamp(Math.floor(fitted * 20) / 20, 0.6, SHELF.innerWidth)
  return { innerWidth, minRows }
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

/**
 * Life on the shelf (BOOKS B): what the scene asks the layout to work out for her shelf. Left out
 * (as the camera's trial layouts and the older tests do), the shelf is packed exactly as before.
 */
export interface ShelfLife {
  /** her most recently finished book (justReadBook): drawn face-out for a week, unless she posed it */
  justRead?: string
  /** her earned bookends (earnedBookends), mixed in with the animals */
  earned?: EarnedBookend[]
  /** the shelf treasures that stand on the shelf (shelfTreasures, the 12 newest) */
  treasures?: readonly TreasurePlace[]
}

/** What one packing pass is told to do (all of it drawn only, never written to a book, D-0044). */
interface Plan {
  /** a pose drawn for a book she gave none (the just-read face-out) */
  drawnPose: Map<string, BookPose>
  /** books lying in a gap pile, by pile number */
  pileOf: Map<string, number>
  /** a leaning book's angle: positive leans on its left neighbour, negative onto the bookend after it */
  lean: Map<string, number>
  /** a bookend stands right after this book (a book, or the last of a pile) */
  bookendAfter: Set<string>
  /** paper books with a slim CD case leaning next to them */
  companions: Set<string>
  /** books she is reading now, pulled out a little */
  pulled: Set<string>
  /** books with shelf treasures standing after them */
  treasures: Map<string, TreasurePlace[]>
  /** every other standing book pushed in a little and a hair off upright */
  jitter: boolean
}

const noPlan = (): Plan => ({ drawnPose: new Map(), pileOf: new Map(), lean: new Map(), bookendAfter: new Set(), companions: new Set(), pulled: new Set(), treasures: new Map(), jitter: false })

interface Placed {
  id: string
  row: number
  /** the centre, from the shelf's left inner side */
  x: number
  /** the centre's height above the shelf floor; the absolute y follows once `rows` is known */
  yUp: number
  z: number
  /** the right end of what it takes along the shelf */
  right: number
  /** how much it takes along the shelf (for a pile, the pile's width) */
  along: number
  /** how tall it stands */
  up: number
  pose: BookPose
  lean?: number
}

interface SepPlaced {
  before: string
  label: string
  row: number
  x: number
  kind: Separator['kind']
  complete?: boolean
  medal?: number
  sleep?: boolean
  theme?: NookThemeId
  variant?: number
}

/** Packs books left-to-right, top shelf first, wrapping to the next shelf. */
export function computeLayout(
  books: Book[],
  { innerWidth = SHELF.innerWidth, minRows = SHELF.minRows, digital = true, bodies: known, post = 0 }: Partial<ShelfFit> = {},
  /** book id -> what stands just before that book */
  separators: Map<string, Separator> = new Map(),
  /** the decorations she picked, in shelf order (Make the room yours); all of them (except the optional shelf-pet) by default */
  decorKinds: DecorKind[] = DECOR.map((d) => d.kind).filter((k) => k !== 'shelf-pet'),
  /** life on the shelf (BOOKS B): gap piles, leaning, bookends and the rest; left out, none of it */
  life: ShelfLife | null = null,
  /**
   * A bookcase in parts (T-0259): the book ids of each part, top part first. Each part starts on a
   * shelf of its own, and an empty part still gets one empty shelf (so a drop can land there). A
   * book in no part stays with the part before it. Left out, the shelf is packed as before.
   */
  parts: ReadonlyArray<readonly string[]> | null = null,
): ShelfLayout {
  const partOf = new Map<string, number>()
  parts?.forEach((ids, i) => ids.forEach((id) => partOf.set(id, i)))
  const decorList = decorKinds.map((k) => ALL_DECOR.find((d) => d.kind === k)!).filter(Boolean)
  const dims = new Map<string, BookDims>()
  const series = seriesGroups(books)
  // the shapes come from her whole library (D-0158); without it, from the books on this shelf
  const whole = known ?? bookBodies(books)
  const bodies = new Map<string, BookBody>()
  for (const b of books) {
    if (shelfKind(b, digital) === 'paper') {
      const body = whole.get(b.id) ?? bodyOf(b)
      bodies.set(b.id, body)
      dims.set(b.id, body.dims)
    } else dims.set(b.id, bookDims(b, digital))
  }
  const seriesLook = seriesBase(books, series, digital)
  const bookKind = (b: Book) => shelfKind(b, digital)
  // every shelf keeps a spot at its right end for its decoration (one per
  // shelf, in DECOR order), so full shelves still get their cat, mug or ivy
  const roomFor = (r: number) => innerWidth - (r < decorList.length ? decorList[r].width + DECOR_MARGIN * 2 : 0)
  /**
   * What a flat pile or a face-out book may use on any shelf: the whole inner width.
   * A decoration is only ever *placed* where the books left room for it (`placeDecor`
   * walks down the shelves), so letting a pose have the end of a shelf moves that
   * shelf's cat or mug down to the next one instead of standing on it (D-0073 §1).
   */
  const poseRoom = innerWidth - DECOR_MARGIN * 2
  // the middle post (D-0161), from the shelf's left inner side: a thing that would touch it starts right after it
  const postLeft = post ? (innerWidth - post) / 2 : Infinity
  const afterPost = post ? (innerWidth + post) / 2 + SHELF.gap : 0
  /** whether something from `x`, this wide, would be in the post */
  const inPost = (x: number, width: number) => x < afterPost && x + width > postLeft
  // the depth of a book's centre, so every pose's front face sits on the shelf's front line
  const depthZ = (deep: number) => SHELF.depth / 2 - deep / 2 - 0.012

  // A pose is drawn when a shelf of this bookcase has room for it at all (`poseRoom`, D-0073 §1,
  // widening D-0044 §7, which measured it against the most cramped shelf and so dropped the pose
  // on a phone, where a decoration takes nearly half the width — that is #271). Otherwise the
  // book stands, with her saved pose untouched, exactly as before. Her own pose always wins over
  // one drawn for her (the just-read face-out).
  const poseFor = (b: Book, plan: Plan): BookPose => {
    const own = poseOf(b)
    const want = own === 'standing' ? (plan.drawnPose.get(b.id) ?? own) : own
    if (want === 'standing') return want
    return footprint(dims.get(b.id)!, want).along <= Math.min(poseRoom, postLeft) ? want : 'standing'
  }

  const pack = (list: Book[], plan: Plan) => {
    const placed: Placed[] = []
    const sepPlaced: SepPlaced[] = []
    const ends: Array<{ row: number; x: number }> = []
    const comps: Array<{ id: string; row: number; x: number; yUp: number; z: number; lean: number; right: number }> = []
    const gems: Array<{ kind: TreasureKind; key: string; id: string; row: number; x: number }> = []
    let row = 0
    let x = 0
    // how tall the thing just left of `x` stands, for a book leaning on it
    let prevTop = 0
    // the part being packed, and the shelf each part starts on (T-0259)
    let part = 0
    const partFrom: number[] = parts ? [0] : []
    const nextPart = (to: number) => {
      // each part after the first starts on a new shelf, even after an empty part (its one empty shelf)
      while (part < to) {
        part++
        row++
        x = 0
        prevTop = 0
        partFrom.push(row)
      }
    }
    /** past the post, when something this wide would touch it here */
    const hop = (width: number) => {
      if (!inPost(x, width)) return
      x = afterPost
      prevTop = 0
    }
    /** `core`: the part that stays together, for something wider than half a shelf (a nook, a wide cover, its CD case and its treasures) */
    const fit = (width: number, roomy = false, core = width) => {
      const whole = width <= postLeft
      const at = whole ? (inPost(x, width) ? afterPost : x) : x
      const end = whole ? at + width : x + width + post + SHELF.gap
      if (x > 0 && end > (roomy ? poseRoom : roomFor(row))) {
        row++
        x = 0
        prevTop = 0
      }
      hop(whole ? width : core)
    }
    /** nothing stands left of it: the first on its shelf, or right after the post */
    const isFirst = () => x === 0 || x === afterPost
    const bookendAfter = (id: string, leaning: boolean) => {
      if (!plan.bookendAfter.has(id)) return
      // where the post stands it is left out
      if (inPost(x, BOOKEND.gap + BOOKEND.w)) return
      // a book leaning onto it touches it; otherwise it stands a little clear of the row
      const left = leaning ? x + 0.001 : x + BOOKEND.gap
      ends.push({ row, x: left + BOOKEND.w / 2 })
      x = left + BOOKEND.w + SHELF.gap
      prevTop = BOOKEND.h
    }
    /**
     * The books in placement order, grouped into items: one book on its own, or a
     * stack of neighbouring flat books (D-0044 §5). A separator starts a new item,
     * so a nook or divider is never swallowed by a stack, and a gap pile never takes
     * in a book she laid flat herself (or the other way round).
     */
    const items: Array<{ books: Book[]; pose: BookPose; pile?: number }> = []
    for (const b of list) {
      const pose = poseFor(b, plan)
      const pile = plan.pileOf.get(b.id)
      const last = items[items.length - 1]
      const joins = pose === 'flat' && last?.pose === 'flat' && !separators.has(b.id) && last.pile === pile
      if (joins) last.books.push(b)
      else items.push({ books: [b], pose, ...(pile !== undefined && { pile }) })
    }

    /** what stands with a book: its slim CD case and its treasures, and how far they and its lean reach */
    const roomOf = (b: Book, pose: BookPose) => {
      const f = footprint(dims.get(b.id)!, pose)
      const compRoom = plan.companions.has(b.id) ? leaned(SLIM_CD.t, SLIM_CD.h, SLIM_CD.lean, f.up).end + 0.003 : 0
      const gemRoom = (plan.treasures.get(b.id) ?? []).length * (TREASURE.gap + TREASURE.w + SHELF.gap)
      return { f, compRoom, gemRoom }
    }
    /** the first stack of a run of flat books: a stack never grows through the shelf above */
    const stackOf = (rest: Book[]) => {
      const stack: Book[] = []
      let height = 0
      for (const b of rest) {
        const up = footprint(dims.get(b.id)!, 'flat').up
        if (stack.length && height + up > stackRoom()) break
        stack.push(b)
        height += up
      }
      const along = Math.max(...stack.map((b) => footprint(dims.get(b.id)!, 'flat').along))
      // every book but the bottom one is nudged a little: beside the post that counts too
      return { stack, height, along, need: post && stack.length > 1 ? along + STACK_SHIFT : along }
    }

    for (const item of items) {
      const first = item.books[0]
      const inPart = partOf.get(first.id)
      if (inPart !== undefined && inPart > part) nextPart(inPart)
      const sep = separators.get(first.id)
      if (sep) {
        const { width, gap, height } = sep.kind === 'nook' ? NOOK : DIVIDER
        // keep the marker on the same shelf as the book it introduces
        const book = footprint(dims.get(first.id)!, poseFor(first, plan)).along
        if (!post) fit(width + gap * 2 + book)
        else {
          // the post never stands between them either, whatever comes with the book
          const r = roomOf(first, item.pose)
          const all = item.pose === 'flat' ? stackOf(item.books).need : book + r.compRoom + r.gemRoom
          fit(width + gap * 2 + all, false, width + gap * 2 + (item.pose === 'flat' ? all : book + r.compRoom))
        }
        sepPlaced.push({
          before: first.id,
          label: sep.label,
          kind: sep.kind,
          row,
          x: x + gap + width / 2,
          ...(sep.complete && { complete: true }),
          ...(sep.medal && { medal: sep.medal }),
          ...(sep.sleep && { sleep: true }),
          ...(sep.theme && { theme: sep.theme, variant: sep.variant }),
        })
        x += width + gap * 2
        prevTop = height
      }
      if (item.pose !== 'flat') {
        // a single standing or face-out book
        const { f, compRoom, gemRoom } = roomOf(first, item.pose)
        const comp = plan.companions.has(first.id)
        const gemKinds = plan.treasures.get(first.id) ?? []
        const want = item.pose === 'standing' ? (plan.lean.get(first.id) ?? 0) : 0
        // leaning right only ever onto a bookend
        let angle = want < 0 && !plan.bookendAfter.has(first.id) ? 0 : want
        if (post && angle !== 0) {
          // a lean (or the bookend it leans on) that would touch the post is not drawn, nor one of the first book after it
          const leans = f.along + compRoom + gemRoom + Math.abs(angle) * f.up + (angle < 0 ? BOOKEND.w + SHELF.gap : 0)
          if (inPost(x, leans) || (angle > 0 && isFirst())) angle = 0
        }
        // a leaning book was planned into room this shelf has (planRows): it may use the decoration's end
        fit(f.along + compRoom + gemRoom + Math.abs(angle) * f.up, item.pose === 'faceout' || angle !== 0, f.along + compRoom)
        const z = depthZ(f.deep)
        if (angle > 0 && !isFirst()) {
          // leaning on its left neighbour (what stood just before it on this shelf)
          const start = x - SHELF.gap + 0.0015
          const l = leaned(f.along, f.up, angle, prevTop)
          placed.push({ id: first.id, row, x: start + l.cx, yUp: l.cy, z, right: start + l.end, along: l.end, up: f.up, pose: 'standing', lean: angle })
          x = start + l.end + SHELF.gap
          prevTop = f.up * Math.cos(angle)
        } else if (angle < 0) {
          // leaning to the right, onto the bookend that follows it
          const l = leaned(f.along, f.up, angle, BOOKEND.h)
          placed.push({ id: first.id, row, x: x + l.cx, yUp: l.cy, z, right: x + l.end, along: l.end, up: f.up, pose: 'standing', lean: angle })
          x += l.end
        } else {
          const pulled = plan.pulled.has(first.id)
          // (the first book of a shelf stands straight against the case's side, or the post)
          // (nor one that ends exactly at the other side: a hair off upright, its top would be in the wood)
          const j = plan.jitter && item.pose === 'standing' && !pulled && !isFirst() && x + f.along + (f.up / 2) * JITTER.tilt <= innerWidth && !inPost(x, f.along + (f.up / 2) * JITTER.tilt) ? jitterOf(first.id) : null
          placed.push({
            id: first.id,
            row,
            x: x + f.along / 2,
            // a hair off upright still stands on the shelf, not a whisker in it
            yUp: f.up / 2 + (j ? (f.along / 2) * Math.sin(Math.abs(j.tilt)) : 0),
            z: z + (pulled ? PULLED_OUT : 0) - (j?.push ?? 0),
            right: x + f.along,
            along: f.along,
            up: f.up,
            pose: item.pose,
            ...(j && { lean: j.tilt }),
          })
          x += f.along + SHELF.gap
          prevTop = f.up
        }
        if (comp) {
          // the slim CD case, leaning on the paper book it belongs to
          const start = x - SHELF.gap + 0.0015
          const l = leaned(SLIM_CD.t, SLIM_CD.h, SLIM_CD.lean, f.up)
          comps.push({ id: first.id, row, x: start + l.cx, yUp: l.cy, z: depthZ(SLIM_CD.w), lean: SLIM_CD.lean, right: start + l.end })
          x = start + l.end + SHELF.gap
          prevTop = SLIM_CD.h * Math.cos(SLIM_CD.lean)
        }
        for (const gem of gemKinds) {
          // a shelf treasure, a little clear of what it stands next to (and past the post)
          hop(TREASURE.gap + TREASURE.w)
          gems.push({ kind: gem.kind, key: gem.key ?? gem.kind, id: first.id, row, x: x + TREASURE.gap + TREASURE.w / 2 })
          x += TREASURE.gap + TREASURE.w + SHELF.gap
          prevTop = TREASURE.h
        }
        bookendAfter(first.id, angle < 0)
        continue
      }
      // a run of flat books: one or more stacks, each as wide as its widest book
      let rest = item.books
      while (rest.length) {
        const { stack, height, along, need } = stackOf(rest)
        fit(need, true)
        const centre = x + along / 2
        let up = 0
        stack.forEach((b, i) => {
          const f = footprint(dims.get(b.id)!, 'flat')
          // stacked by hand, not machined: every book but the bottom one is nudged a little
          const cx = centre + (i === 0 ? 0 : i % 2 ? STACK_SHIFT : -STACK_SHIFT)
          placed.push({
            id: b.id,
            row,
            x: cx,
            yUp: up + f.up / 2,
            z: depthZ(f.deep),
            right: cx + f.along / 2,
            along: f.along,
            up: f.up,
            pose: 'flat',
          })
          up += f.up
        })
        x += along + SHELF.gap
        prevTop = height
        rest = rest.slice(stack.length)
        if (!rest.length) bookendAfter(stack[stack.length - 1].id, false)
      }
    }
    // right edge of everything on each shelf (books, nooks, CD cases, bookends)
    const usedEnd = (r: number) => {
      let end = 0
      for (const p of placed) if (p.row === r) end = Math.max(end, p.right)
      for (const c of comps) if (c.row === r) end = Math.max(end, c.right)
      for (const g of gems) if (g.row === r) end = Math.max(end, g.x + TREASURE.w / 2)
      for (const e of ends) if (e.row === r) end = Math.max(end, e.x + BOOKEND.w / 2)
      for (const n of sepPlaced) {
        const width = n.kind === 'nook' ? NOOK.width : DIVIDER.width
        if (n.row === r) end = Math.max(end, n.x + width / 2)
      }
      return end
    }
    // empty parts at the end still get their shelf
    if (parts) nextPart(parts.length - 1)
    return { placed, sepPlaced, ends, comps, gems, row, usedEnd, partFrom }
  }

  const base = noPlan()
  if (life) {
    base.jitter = true
    for (const b of books) {
      // the book she is reading stands in the row like the rest: only its ribbon marks it (Hanna, 17 December 2026)
      if (hasListenCopy(b)) base.companions.add(b.id)
    }
    if (life.justRead && dims.has(life.justRead)) base.drawnPose.set(life.justRead, 'faceout')
    // her shelf treasures; never next to a book she laid flat herself (a stack has no "next to")
    const byId = new Map(books.map((b) => [b.id, b]))
    for (const [id, kinds] of treasureAnchors(books, life.treasures ?? [])) if (poseOf(byId.get(id)!) !== 'flat') base.treasures.set(id, kinds)
  }
  let pass = pack(books, base)
  if (life && (base.companions.size > 0 || base.drawnPose.size > 0 || base.treasures.size > 0)) {
    // The just-read face-out and the slim CD cases take extra width. They never add a shelf by
    // themselves (tester, 1 December: a taller case makes the camera back off and every book look
    // up to 25% smaller, undoing #39). The case is fitted to the screen (fitShelf) without them, so
    // when they would need a shelf more: keep the face-out and as many CD cases as fit, in shelf
    // order; if not even the face-out fits, keep only the CD cases that do.
    const shelvesWithout = rowsNeeded(pack(books, { ...base, companions: new Set(), drawnPose: new Map(), treasures: new Map() }))
    if (rowsNeeded(pass) > shelvesWithout) {
      // the treasures first: as many as fit (in shelf order) without a shelf more; then the face-out
      // and the CD cases in the room that is left, as before
      const anchors = books.filter((b) => base.treasures.has(b.id)).map((b) => b.id)
      const someTreasures = (keep: number) => new Map(anchors.slice(0, keep).map((id) => [id, base.treasures.get(id)!]))
      const treasuresFit = (keep: number) => rowsNeeded(pack(books, { ...base, companions: new Set(), drawnPose: new Map(), treasures: someTreasures(keep) })) <= shelvesWithout
      if (!treasuresFit(anchors.length)) {
        let lo = 0
        let hi = anchors.length
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2)
          if (treasuresFit(mid)) lo = mid
          else hi = mid - 1
        }
        base.treasures = someTreasures(lo)
      }
      const cds = books.filter((b) => base.companions.has(b.id)).map((b) => b.id)
      const fits = (drawnPose: Map<string, BookPose>, keep: number) => {
        const tried = pack(books, { ...base, drawnPose, companions: new Set(cds.slice(0, keep)) })
        return rowsNeeded(tried) <= shelvesWithout ? tried : null
      }
      const most = (drawnPose: Map<string, BookPose>) => {
        if (!fits(drawnPose, 0)) return null
        // the most CD cases that still fit (more cases never take less room)
        let lo = 0
        let hi = cds.length
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2)
          if (fits(drawnPose, mid)) lo = mid
          else hi = mid - 1
        }
        return { drawnPose, keep: lo }
      }
      const best = most(base.drawnPose) ?? most(new Map())!
      base.drawnPose = best.drawnPose
      base.companions = new Set(cds.slice(0, best.keep))
      pass = pack(books, base)
    }
  }
  if (life) {
    const first = pass
    const rowOf = new Map(first.placed.map((p) => [p.id, p.row]))
    const shelves = rowsNeeded(first)
    const decorShown = placeDecor(shelves, first.usedEnd).length
    const attempt = (roomy: ReadonlySet<number>) => {
      const planned = planRows(books, first, roomy)
      if (!planned) return null
      const second = pack(planned.order, planned.plan)
      // the plan only uses room a shelf has left over, so no book changes shelf; if one would, the
      // shelf is drawn without it rather than reflowing; and every decoration keeps a place
      const ok = second.placed.every((p) => rowOf.get(p.id) === p.row) && rowsNeeded(second) <= shelves && placeDecor(shelves, second.usedEnd).length >= decorShown
      return ok ? second : null
    }
    // First the room the books left over. Then, shelf by shelf from the bottom, let the piles and
    // bookends also use the end a decoration had kept for itself: that decoration moves to a shelf
    // with room, as for her own poses (D-0073 §1) — kept only when no shelf is added and no
    // decoration loses its place.
    let roomy = new Set<number>()
    let best = attempt(roomy)
    const wide = [...new Set(first.placed.map((p) => p.row))]
      .filter((r) => roomFor(r) < poseRoom && poseRoom - first.usedEnd(r) >= BOOKEND.w + 0.03)
      .sort((a, b) => b - a)
    for (const r of wide) {
      const next = new Set(roomy).add(r)
      const tried = attempt(next)
      if (tried) {
        roomy = next
        best = tried
      }
    }
    if (best) pass = best
  }

  /** How many shelves a pass needs: its books, and always room for her first decoration. */
  function rowsNeeded(p: ReturnType<typeof pack>) {
    const rows = Math.max(minRows, p.row + 1)
    return decorList.length && !placeDecor(rows, p.usedEnd).some((d) => d.kind === decorList[0].kind) ? rows + 1 : rows
  }

  /** Fill free space at the right end of each shelf with decorations. */
  function placeDecor(rowCount: number, usedEnd: (r: number) => number) {
    const out: Array<Omit<DecorSlot, 'floorY'>> = []
    let next = 0
    for (let r = 0; r < rowCount && next < decorList.length; r++) {
      let right = innerWidth - DECOR_MARGIN
      const left = usedEnd(r) + DECOR_MARGIN
      for (let n = 0; n < DECOR_PER_ROW && next < decorList.length; n++) {
        const d = decorList[next]
        if (right - d.width < left) break
        out.push({ kind: d.kind, x: -innerWidth / 2 + right - d.width / 2, row: r })
        right -= d.width + DECOR_GAP
        next++
      }
    }
    return out
  }

  /** Gap piles, leaning books and bookends for each shelf, in the room the first pass left over. */
  function planRows(list: Book[], first: ReturnType<typeof pack>, roomy: ReadonlySet<number>) {
    const plan: Plan = { ...base, drawnPose: new Map(base.drawnPose), pileOf: new Map(), lean: new Map(), bookendAfter: new Set() }
    const byId = new Map(list.map((b) => [b.id, b]))
    const at = new Map(first.placed.map((p) => [p.id, p]))
    const rows = new Map<number, string[]>()
    for (const b of list) {
      const p = at.get(b.id)
      if (p) rows.set(p.row, [...(rows.get(p.row) ?? []), b.id])
    }
    const reorder = new Map<string, string[]>()
    let piles = 0
    for (const [r, ids] of rows) {
      let free = (roomy.has(r) ? poseRoom : roomFor(r)) - first.usedEnd(r) - 0.012
      if (free <= 0) continue
      const standing = (id: string) => at.get(id)!.pose === 'standing'
      // beside the middle post (D-0161): what a half has left, and which half a book stands in
      const isLeft = (id: string) => at.get(id)!.x < postLeft
      const leftEnd = post ? Math.max(0, ...ids.filter(isLeft).map((id) => at.get(id)!.right)) : 0
      const endsLeft = post > 0 && ids.every(isLeft)
      if (endsLeft) free = Math.min(free, postLeft - first.usedEnd(r) - SHELF.gap)
      if (free <= 0) continue
      /** whether the book's half has this much room beside the post */
      const besidePost = (id: string, room: number) => !post || endsLeft || !isLeft(id) || leftEnd + room + SHELF.gap <= postLeft
      // 1. the gap pile: the last few books of the row, lying down instead
      const candidates: string[] = []
      for (let i = ids.length - 1; i >= 0 && candidates.length < PILE.max; i--) {
        const id = ids[i]
        const b = byId.get(id)!
        const ok = standing(id) && poseOf(b) === 'standing' && bookKind(b) === 'paper' && !base.pulled.has(id) && !base.companions.has(id) && !base.treasures.has(id) && !separators.has(id) && id !== life?.justRead
        // a gap pile never takes books from both sides of the post
        if (!ok || (post && isLeft(id) !== isLeft(ids[ids.length - 1]))) break
        candidates.unshift(id)
      }
      let pile: string[] = []
      if (candidates.length >= PILE.min) {
        const target = Math.min(candidates.length, PILE.min + Math.floor(lifeHash(`pile:${ids[ids.length - 1]}`) * (PILE.max - PILE.min + 1)))
        for (let k = target; k >= PILE.min; k--) {
          const seg = candidates.slice(candidates.length - k)
          const ds = seg.map((id) => dims.get(id)!)
          const height = ds.reduce((s, d) => s + d.t, 0)
          const extra = Math.max(...ds.map((d) => d.h)) + SHELF.gap - ds.reduce((s, d) => s + d.t + SHELF.gap, 0)
          if (height <= stackRoom() - PILE.clear && extra <= free) {
            pile = seg
            free -= extra
            break
          }
        }
      }
      if (pile.length) {
        // biggest book at the bottom, smaller on top (Hanna, 29 November)
        const sorted = [...pile].sort((a, b) => {
          const da = dims.get(a)!
          const db = dims.get(b)!
          return db.h * db.w - da.h * da.w || a.localeCompare(b)
        })
        reorder.set(pile[0], sorted)
        for (const id of pile) {
          plan.pileOf.set(id, piles)
          plan.drawnPose.set(id, 'flat')
        }
        piles++
      }
      // 2. the book that leans: next to the pile, or the last one next to the empty space
      const leanAt = ids.length - pile.length - 1
      const leanId = leanAt >= 0 ? ids[leanAt] : undefined
      // never one with a treasure after it, nor one that would lean over a treasure
      const leaner =
        leanId && standing(leanId) && !base.pulled.has(leanId) && !base.companions.has(leanId) && !base.treasures.has(leanId) && !(leanAt > 0 && base.treasures.has(ids[leanAt - 1])) && (leanAt > 0 || separators.has(leanId)) && besidePost(leanId, dims.get(leanId)!.h * LEAN.max + 0.004)
          ? leanId
          : undefined
      const leanRoom = leaner ? dims.get(leaner)!.h * LEAN.max + 0.004 : 0
      const lastId = pile.length ? pile[pile.length - 1] : ids[ids.length - 1]
      const lastOk = pile.length > 0 || standing(lastId) || at.get(lastId)!.pose === 'faceout'
      // 3. now and then a CD case or box set leans on the book standing before it (Hanna, 1 Dec),
      // the same ones every time, one a row at most, while the row has room for its tip besides the
      // leaning book above
      for (let i = 1; i < ids.length; i++) {
        const id = ids[i]
        const prev = ids[i - 1]
        const b = byId.get(id)!
        if (id === leaner || plan.pileOf.has(id) || plan.pileOf.has(prev) || !standing(prev) || base.treasures.has(prev)) continue
        if (bookKind(b) !== 'cd' || !standing(id) || poseOf(b) !== 'standing' || base.pulled.has(id) || separators.has(id) || id === life?.justRead) continue
        if (lifeHash(`cd-lean:${id}`) >= CD_LEAN_SHARE) continue
        const room = dims.get(id)!.h * LEAN.max + 0.004
        if (free - leanRoom < room) break
        if (!besidePost(id, room)) continue
        plan.lean.set(id, leanAngle(id, 1))
        free -= room
        break
      }
      // 4. a bookend at the end of the row, when there is room for it
      if (lastOk && !base.companions.has(lastId) && free >= BOOKEND.w + BOOKEND.gap + SHELF.gap + leanRoom) {
        plan.bookendAfter.add(pile.length ? sorted(pile, reorder).at(-1)! : lastId)
        if (leaner) plan.lean.set(leaner, leanAngle(leaner, pile.length || leaner !== lastId ? 1 : -1))
      } else if (leaner && free >= leanRoom) {
        plan.lean.set(leaner, leanAngle(leaner, 1))
      }
    }
    if (!piles && !plan.lean.size && !plan.bookendAfter.size) return null
    const order: Book[] = []
    const skip = new Set<string>()
    for (const b of list) {
      if (skip.has(b.id)) continue
      const seg = reorder.get(b.id)
      if (!seg) {
        order.push(b)
        continue
      }
      for (const id of seg) {
        order.push(byId.get(id)!)
        skip.add(id)
      }
    }
    return { order, plan }
  }

  const { placed, sepPlaced, ends, comps, gems, row, usedEnd, partFrom } = pass

  let rows = Math.max(minRows, row + 1)
  let decor = placeDecor(rows, usedEnd)
  // there is always room for the first decoration she picked (the koala, unless she changed it): grow a shelf if needed
  if (decorList.length && !decor.some((d) => d.kind === decorList[0].kind)) {
    rows++
    decor = placeDecor(rows, usedEnd)
  }
  const placedOf = (kind: Separator['kind']) =>
    sepPlaced
      .filter((n) => n.kind === kind)
      .map(({ before, label, row, x, complete, medal, sleep, theme, variant }) => ({
        before,
        label,
        ...(complete && { complete }),
        ...(medal && { medal }),
        ...(sleep && { sleep }),
        ...(theme && { theme, variant }),
        row,
        x: -innerWidth / 2 + x,
        floorY: rowFloorY(row, rows),
      }))
  const slots = new Map<string, Slot>()
  for (const p of placed) {
    slots.set(p.id, {
      row: p.row,
      x: -innerWidth / 2 + p.x,
      y: rowFloorY(p.row, rows) + p.yUp,
      z: p.z,
      pose: p.pose,
      ...(p.lean && { lean: p.lean }),
    })
  }
  const kinds = bookendMix(life?.earned ?? [], ends.length)
  return {
    slots,
    decor: decor.map((d) => ({ ...d, floorY: rowFloorY(d.row, rows) })),
    nooks: placedOf('nook'),
    dividers: placedOf('divider'),
    dims,
    bodies,
    series: new Map([...series].map(([id, g]) => [id, { key: g.key, ...(g.index !== undefined && { index: g.index }), ...(seriesLook.get(g.key) && { base: seriesLook.get(g.key) }) }])),
    ...(life && {
      bookends: ends.map((e, i) => ({ kind: kinds[i], row: e.row, x: -innerWidth / 2 + e.x, floorY: rowFloorY(e.row, rows), z: depthZ(BOOKEND.d) })),
      companions: comps.map((c) => ({ id: c.id, row: c.row, x: -innerWidth / 2 + c.x, y: rowFloorY(c.row, rows) + c.yUp, z: c.z, lean: c.lean })),
      ...(gems.length > 0 && {
        treasures: gems.map((g) => ({ kind: g.kind, key: g.key, id: g.id, row: g.row, x: -innerWidth / 2 + g.x, floorY: rowFloorY(g.row, rows), z: depthZ(TREASURE.d) })),
      }),
    }),
    ...(parts && { parts: partFrom.map((from, i) => ({ from, to: i + 1 < partFrom.length ? partFrom[i + 1] - 1 : rows - 1 })) }),
    innerWidth,
    ...(post && { post }),
    rows,
    caseWidth: innerWidth + SHELF.side * 2,
    caseHeight: caseHeightOf(rows),
  }
}

const sorted = (pile: string[], reorder: Map<string, string[]>) => reorder.get(pile[0]) ?? pile

/**
 * The bookcase for this screen. Phones held upright keep the narrow, scrolling case (#39). On a
 * computer (D-0134, Hanna, 2 December 2026) the case keeps a fixed width where the spines are
 * readable, about 25 to 30 average books a shelf for a screen `widthPx` wide (tallCase), and grows
 * taller with more books instead of wider; the view scrolls up and down it. This replaces the case
 * that widened on big screens (#39's desktop part). `minRows` here is the least; BookshelfScene
 * raises it so the case fills the view (rowsToFill). The books no longer change the width. `builtIn`:
 * the computer's case against the wall, with its post in the middle (D-0161); not on a phone's side.
 */
export function fitShelf(_books: Book[], aspect: number, _separators: Map<string, Separator> = new Map(), _digital = true, widthPx = 1920, builtIn = false): ShelfFit {
  if (aspect < 0.8) return shelfFitFor(aspect)
  if (!builtIn) return { innerWidth: tallCaseInnerWidth(widthPx), minRows: SHELF.minRows }
  return { innerWidth: tallCaseInnerWidth(widthPx, POST_ROOM), minRows: BUILT_IN_MIN_ROWS, post: POST_W }
}
