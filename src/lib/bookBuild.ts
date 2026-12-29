import { hasBoards } from './bookLooks'
import type { BookShape, WearTier } from './bookLooks'
import type { BookDims } from './shelfLayout'

/**
 * How a paper book is put together (D-0158): the thickness of its boards or card, the grooves beside
 * its spine and what wear does to its body. Pure sums, shared by the geometry (bookGeometry.ts) and
 * the painted spine (textures.ts), so a painted groove always lies in the real one.
 */

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * What wear does to the body: `corner` how far the outer corners are rounded off, `lift` how uneven
 * the pages lie, `fan` how far the covers open towards the fore-edge (each side, and never more than
 * a twentieth of the book), inside the book's own thickness so it never reaches a neighbour.
 */
export const BODY_WEAR: Record<WearTier, { corner: number; lift: number; fan: number }> = {
  new: { corner: 0, lift: 0, fan: 0 },
  fresh: { corner: 0, lift: 0, fan: 0 },
  hint: { corner: 0.0015, lift: 0, fan: 0 },
  loved: { corner: 0.003, lift: 0.001, fan: 0 },
  battered: { corner: 0.006, lift: 0.0015, fan: 0.002 },
}

/** How far the raised panel of a stiff spine stands out in front of the book's own size. */
export const PANEL_PROUD = 0.002
/** The white core of a soft cover's card, a hair-thin pale line down both edges of its spine. */
export const CARD = 0.0011

export interface BodySizes {
  boards: boolean
  /** thickness of a cover */
  board: number
  /** how far the covers stand out past the pages */
  over: number
  /** the outer corners' rounding: a stiff board is never quite sharp */
  corner: number
  fan: number
  /** the thickness at the spine: the book's own less what the covers open at the fore-edge */
  spineT: number
  /** a stiff spine: the board's edge, then the groove, each side of the raised panel; 0 on a soft one */
  edge: number
  groove: number
  grooveDepth: number
  /** how far a soft spine bows out in the middle */
  bow: number
}

export function bodySizes(dims: BookDims, shape: BookShape, tier: WearTier = 'new'): BodySizes {
  const boards = hasBoards(shape)
  const wear = BODY_WEAR[tier]
  const fan = Math.min(wear.fan, dims.t * 0.05)
  const spineT = dims.t - 2 * fan
  const board = boards ? clamp(spineT * 0.12, 0.004, 0.0055) : CARD
  return {
    boards,
    board,
    over: boards ? 0.007 : 0.0007,
    corner: Math.max(boards ? 0.0015 : 0, Math.min(wear.corner, spineT * 0.2)),
    fan,
    spineT,
    edge: boards ? clamp(spineT * 0.11, 0.003, 0.0055) : 0,
    groove: boards ? clamp(spineT * 0.07, 0.002, 0.004) : 0,
    grooveDepth: Math.min(0.004, board * 0.9),
    bow: boards ? 0 : spineT * 0.03,
  }
}

/** Where things are on the spine's picture, as shares of its width. */
export function spineZones(dims: BookDims, shape: BookShape, tier: WearTier = 'new') {
  const s = bodySizes(dims, shape, tier)
  const edge = s.edge / s.spineT
  const groove = s.groove / s.spineT
  return {
    boards: s.boards,
    edge,
    groove,
    /** the white core line of a soft cover's card */
    core: s.boards ? 0 : CARD / s.spineT,
    /** the part the title and labels may use: the raised panel, or the spine between its core lines */
    panel: s.boards ? 1 - 2 * (edge + groove) : 1 - (2 * CARD) / s.spineT,
  }
}

/** How far the front of the spine stands out past the book's own size, for what is pinned to it (the medal). */
export const spineOut = (dims: BookDims, shape: BookShape, tier: WearTier = 'new') => (hasBoards(shape) ? PANEL_PROUD + 0.0005 : bodySizes(dims, shape, tier).bow)

/** In the hand: the size of each shape, as a share of the height a book gets in the view. */
export const HAND_SIZE: Record<BookShape, number> = { tall: 1, hardcover: 0.95, paperback: 0.88, pocket: 0.8 }

/** The creases of a read soft spine: where they stand (shares of its width), never in the middle 42 % where the title is. */
export const CREASE_AT = [0.17, 0.83, 0.24, 0.76, 0.1] as const
/** How many of them, how wide (book units) and how clear, by wear. A stiff spine has none. */
export const CREASES: Record<WearTier, { count: number; w: number; alpha: number }> = {
  new: { count: 0, w: 0, alpha: 0 },
  fresh: { count: 1, w: 0.0008, alpha: 0.4 },
  hint: { count: 2, w: 0.0015, alpha: 0.7 },
  loved: { count: 3, w: 0.0015, alpha: 0.7 },
  battered: { count: 5, w: 0.0015, alpha: 0.7 },
}

/** In the hand: where the shade of a stiff cover's hinge (or a soft one's fold) lies, as shares of the cover's width. */
export const COVER_FOLD = { from: 0.046, to: 0.076 }
/** The frame on a painted cover (640 wide): how far it stands from the edges, and from the spine's edge when there is a hinge or fold to keep clear of. */
export const COVER_FRAME = { w: 640, edge: 36, clear: 56 }

/** The paper pictures: the pages use this share of the width, the strip of ribbon colours the rest. */
export const PAPER_U = 0.75
