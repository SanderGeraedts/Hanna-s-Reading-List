import { CASE } from './bookcase'
import { SHELF } from './shelfLayout'

/**
 * Where the book room's wall is (D-0166). The ONE place that says so: everything on the wall, in it
 * or standing before it asks here.
 *
 * On a computer (`builtIn`) the bookcase stands in an alcove: the wall runs a little before the
 * boards' front edge and slants back to the wood, plinth and cornice run from side to side, and a
 * ceiling lies on the cornice. A phone, upright or on its side, has a flat wall behind the case, as before.
 *
 * Pure sums only; roomWallGeometry.ts draws them.
 */

/** the boards' front edge */
export const CASE_FRONT = SHELF.depth / 2
/** the plane the wood meets behind the case; on a phone it is the whole wall */
export const CASE_BACK = -SHELF.depth / 2 - 0.02

export const NICHE = {
  /** how far the wall stands before the boards' front edge */
  deep: 0.08,
  /** how much each side slants outwards on the way there */
  splay: 0.05,
  /** the plaster's rounded corner */
  corner: 0.012,
  /** where the plaster meets the wood, outside the case's inner width: the columns' outer edge */
  side: CASE.pilaster.side,
} as const

/** The wall's front, where things hang: its z. */
export const wallFront = (builtIn: boolean): number => (builtIn ? CASE_FRONT + NICHE.deep : CASE_BACK)

/** The alcove's half width at `out` in front of the boards' front edge. */
export function openingHalf(innerWidth: number, out = 0): number {
  return innerWidth / 2 + NICHE.side + (NICHE.splay * Math.min(NICHE.deep, Math.max(0, out))) / NICHE.deep
}

/** From the case's middle to where the flat wall begins, past the rounded corner; `caseWidth` is its outside width. */
export const flatWallFrom = (caseWidth: number): number => openingHalf(caseWidth - SHELF.side * 2, NICHE.deep) + NICHE.corner

/** The least height of a ceiling; over a lower case the wall closes, for a ceiling there would cut through window and pictures. */
export const CEILING_FROM = 1.9

/** The ceiling's height on a computer, right on the cornice (`crownTop`); null: the wall goes on up. */
export const ceilingAt = (crownTop: number, builtIn: boolean): number | null => (builtIn && crownTop >= CEILING_FROM ? crownTop : null)

/** How high the wall is drawn where no ceiling ends it: 8 m, or over the very tallest case. */
export const wallHeight = (crownTop: number): number => Math.max(8, crownTop + 1.5)

// ---------------------------------------------------------------------------
// The fireplace, let into the computer's wall

/** Sizes in metres; `x` is its middle, from the case's side. The fire burns behind the wall's front, in a hole in the wall. */
export const WALL_FIRE = { x: 0.27, w: 0.34, h: 0.5, face: 0.02, openW: 0.2, openH: 0.22, deep: 0.14, mantel: { w: 0.364, h: 0.03, out: 0.16 }, hearth: { w: 0.36, out: 0.08 } } as const
/** the mantel's top */
export const MANTEL_TOP = WALL_FIRE.h + WALL_FIRE.mantel.h

/** The hole in the wall for the fire. */
export interface WallHole {
  x0: number
  x1: number
  top: number
}
export function fireHole(caseWidth: number): WallHole {
  const x = caseWidth / 2 + WALL_FIRE.x
  return { x0: x - WALL_FIRE.openW / 2, x1: x + WALL_FIRE.openW / 2, top: WALL_FIRE.openH }
}

// ---------------------------------------------------------------------------
// Where her mug stands when the shelves are full, and the little ledge

/**
 * Nothing stands on the computer's crown (D-0166): it reaches the ceiling. What stood there and has no
 * room on the mantel or the darts cabinet stands on a small board on the free wall between the album
 * shelf and the lamp; a second board only when the first is full. No board on a day without anything for it.
 */
export const LEDGE = {
  /** its middle, left of the case's side */
  x: 0.5,
  w: 0.34,
  d: 0.12,
  board: 0.018,
  /** the boards' tops: the upper one first, close together like one little rack */
  tops: [0.82, 0.61],
  /** the lower board's top when a celebration piece stands on it: her birthday balloons are 23 cm high */
  lowTop: 0.55,
} as const

export type Spot = [number, number, number]

/**
 * Where the mug stands that found no room on a computer's shelves: the middle of the mantel, or of the
 * darts cabinet without a fireplace. The Advent wreath lies there in its weeks, and on the mantel the
 * peeking Piet needs the room beside the plant: then the ledge. Null: it has its place on a shelf.
 */
export function mugPlace(o: { onTop: boolean; wreath: boolean; fireplace: boolean; cabinet: boolean; peekingPiet: boolean }): 'mantel' | 'cabinet' | 'ledge' | null {
  if (!o.onTop) return null
  if (o.wreath) return 'ledge'
  if (o.fireplace) return o.peekingPiet ? 'ledge' : 'mantel'
  return o.cabinet ? 'cabinet' : 'ledge'
}

export interface LedgePlan {
  /** the boards in use */
  boards: Array<0 | 1>
  /** the boards' tops today */
  tops: readonly [number, number]
  /** for the celebration days' pieces, each about 15 cm wide */
  big: Spot[]
  /** for December's little standing decorations */
  small: Spot[]
  /** the sitting Piet: on the upper board's edge, at its right end */
  piet: Spot | null
  /** the peeking Piet without a chimney to peek from: the upper board's left end */
  peek: Spot | null
  wreath: Spot | null
  mug: Spot | null
  vase: Spot | null
}

/**
 * Who stands where today: always the first free place, the upper board first. `big`: how many pieces the
 * celebrations have; `small`: how many standing decorations (the ones that don't fit lie under the tree).
 */
export function ledgePlan(caseWidth: number, o: { big: number; small: number; piet: boolean; peek: boolean; wreath: boolean; mug: boolean; vase: boolean }): LedgePlan {
  // eight places of a quarter board: [board, across from -1 (its left end) to 1]
  let free: Array<[0 | 1, number]> = ([0, 1] as const).flatMap((b) => [-0.75, -0.25, 0.25, 0.75].map((u): [0 | 1, number] => [b, u]))
  const used = new Set<0 | 1>()
  const take = (b: 0 | 1, from: number, to: number) => {
    used.add(b)
    free = free.filter(([fb, u]) => fb !== b || u < from || u > to)
  }
  if (o.piet) take(0, 0.5, 1)
  if (o.peek) take(0, -1, -0.5)
  // the wreath is two places wide: the lower board's left half
  if (o.wreath) take(1, -1, 0)
  // the mug and the vase always keep a place
  const kept = (o.mug ? 1 : 0) + (o.vase ? 1 : 0)
  const big: Array<[0 | 1, number]> = []
  for (const [b, u] of [[0, -0.5], [0, 0.5], [1, -0.5], [1, 0.5]] as const) {
    const both = free.filter(([fb, fu]) => fb === b && Math.abs(fu - u) < 0.3).length === 2
    if (!both || big.length >= o.big || free.length - 2 < kept) continue
    take(b, u - 0.5, u + 0.5)
    big.push([b, u])
  }
  const next = (): [0 | 1, number] => {
    const [b, u] = free.shift()!
    used.add(b)
    return [b, u]
  }
  const mug = o.mug ? next() : null
  const vase = o.vase ? next() : null
  const small = Array.from({ length: Math.min(o.small, free.length) }, next)

  const tops = [LEDGE.tops[0], big.some(([b]) => b === 1) ? LEDGE.lowTop : LEDGE.tops[1]] as const
  const at = ([b, u]: [0 | 1, number], out: number = LEDGE.d / 2): Spot => [-caseWidth / 2 - LEDGE.x + (u * LEDGE.w) / 2, tops[b], wallFront(true) + out]
  return {
    boards: ([0, 1] as const).filter((b) => used.has(b)),
    tops,
    big: big.map((p) => at(p)),
    small: small.map((p) => at(p)),
    piet: o.piet ? at([0, 0.72], LEDGE.d - 0.045) : null,
    peek: o.peek ? at([0, -0.75]) : null,
    // rounder than the board is deep: its back clear of the wall
    wreath: o.wreath ? at([1, -0.5], 0.085) : null,
    mug: mug && at(mug),
    vase: vase && at(vase),
  }
}

/** What floats in the air on a celebration day (hearts, a ghost, fireworks): before the wall over the pictures, under the ceiling. */
export const wallSky = (caseWidth: number): Spot => [caseWidth / 2 + 0.37, 1.7, wallFront(true) + 0.08]

/** The middle of the mantel's top: where the wreath lies, and what else stands on the mantel goes round it. */
export const mantelAt = (caseWidth: number, builtIn: boolean): Spot =>
  builtIn ? [caseWidth / 2 + WALL_FIRE.x, MANTEL_TOP, wallFront(true) + WALL_FIRE.mantel.out / 2] : [caseWidth / 2 + 0.34, MANTEL_TOP, CASE_BACK + 0.105]
