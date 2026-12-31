import type { Wood } from './room'
import { woodShift } from './shelfLayout'

/**
 * The bookcase's sums (D-0161, T-0285), without three.js: how its two halves lie beside the middle
 * post, its woods, its carving's places, and the warm shelf light that is painted on it (a number per
 * corner, never a light source). bookcaseGeometry builds the case with them.
 */

/** Sizes in metres; "out" is in front of the boards' front edge, "side" outside the shelf's inner width. */
export const CASE = {
  /** the flat wood in front of a side panel, and of the post */
  pilaster: { side: 0.065, out: 0.008 },
  /** the half-round on a column and on the post */
  round: { column: 0.03, post: 0.028, out: 0.02 },
  /** a column's middle, outside the inner width */
  columnAt: 0.0325,
  /** the blocks at the top and foot of the columns and the post */
  block: { size: 0.05, out: 0.026, r: 0.008 },
  plinth: { out: 0.03, side: 0.075, r: 0.012 },
  /** the shelves' front edge */
  edge: 0.01,
} as const

/** The case's halves as [left, right] from its middle; one, when it has no post. */
export function halves(innerWidth: number, post = 0): Array<[number, number]> {
  const half = innerWidth / 2
  return post ? [[-half, -post / 2], [post / 2, half]] : [[-half, half]]
}

// ---------------------------------------------------------------------------
// The painted shelf light

const between = (lo: number, hi: number, t: number) => lo + (hi - lo) * Math.min(1, Math.max(0, t))

/** The glow's colour, and how strong it is by day and in the evening (times the wood's own strength). */
export const GLOW = { colour: '#ffe0b8', day: 0.55, night: 0.7 } as const
export const glowLevel = (lamps: number) => GLOW.day + (GLOW.night - GLOW.day) * lamps

/**
 * Along a half, `u` from 0 to 1: the strip runs from side to side, so its light is as strong everywhere
 * and only a little softer at the very ends (Hanna, 30 December 2026: "the lighting is only in the middle").
 */
export const alongGlow = (u: number) => between(0.8, 1, Math.min(u, 1 - u) / GLOW_END)
/** the share of a half, at either end, where the light softens */
export const GLOW_END = 0.08

/** On a shelf's front edge (and the cornice's lower moulding). */
export const edgeGlow = (u: number) => alongGlow(u)
/** On a shelf's top. */
export const topGlow = (u: number) => 0.6 * alongGlow(u)
/** Down an opening `open` metres high, `down` metres below the strip: softer towards the shelf below. */
const downGlow = (down: number, open: number) => between(1, 0.25, (down - GLOW_PEAK) / (open - GLOW_PEAK))
/** where the light on the back is strongest, in metres below the strip */
export const GLOW_PEAK = 0.06
/** On the back. */
export const backGlow = (u: number, down: number, open: number) => alongGlow(u) * downGlow(down, open)
/** On the inner sides and the post's sides, right beside the strip's ends. */
export const sideGlow = (down: number, open: number) => 0.8 * downGlow(down, open)
/** On a board's underside, where the strip hangs. */
export const UNDER_GLOW = 0.6

/** The shelf light every book gets, wherever it stands: a quarter more than `level` (shelfLightLevel). A share of its own colours, so no spine changes colour. */
export const bookShelfLight = (level: number): number => level * 1.25

// ---------------------------------------------------------------------------
// The woods

/** A wood's shades (times its picture) and how strongly it takes the glow. */
export interface CaseWood {
  back: number
  /** the carving and the shelves' front edges */
  trim: number
  /** between the leaves on the frieze: darker where the carving would not show */
  groove: number
  glow: number
  glowColour: string
}
export const CASE_WOODS: Record<Wood, CaseWood> = {
  walnut: { back: 0.92, trim: 1.06, groove: 1, glow: 1, glowColour: GLOW.colour },
  honey: { back: 0.92, trim: 1.05, groove: 1, glow: 0.8, glowColour: GLOW.colour },
  whitewash: { back: 0.94, trim: 1, groove: 0.75, glow: 0.4, glowColour: '#ffd9a8' },
  ebony: { back: 1.7, trim: 1.35, groove: 1, glow: 1.05, glowColour: GLOW.colour },
  cherry: { back: 0.9, trim: 1.06, groove: 1, glow: 0.95, glowColour: GLOW.colour },
}

/** A plank of the back is up to 4 % lighter or darker than the next, the same every time. */
export const plankShade = (i: number) => 1 + 0.04 * Math.sin(i * 2.4 + 0.8)

// ---------------------------------------------------------------------------
// The carving on the frieze

/** The middles of the leaf motifs along the frieze, which reaches `half` either side of the middle. */
export function leafSpots(half: number, builtIn: boolean): number[] {
  // a phone: one row, evenly over the whole width
  if (!builtIn) {
    const n = Math.max(3, Math.floor((half * 2 - 0.04) / 0.06))
    return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 0.06)
  }
  const from = 0.12
  const n = Math.max(1, Math.floor((half - 0.04 - from) / 0.075 + 1e-9))
  const every = (half - 0.04 - from) / n
  const right = Array.from({ length: n }, (_, i) => from + (i + 0.5) * every)
  return [...right.map((x) => -x).reverse(), ...right]
}

// ---------------------------------------------------------------------------
// The clouds over Someday

/** The middle of a small cloud on the plank over Someday: a little to the side of the post when it would hang before it (D-0161). */
export function cloudSpot(share: number, puffs: Array<[number, number, number]>, W: number, post = 0): number {
  const half = Math.max(...puffs.map(([radius, dx]) => Math.abs(dx) * 0.5 + radius * 0.45))
  return post ? share * W + woodShift(share * W, half + 0.01, W, post) : share * W
}

/** each cloud: its x as a share of the width, and its puffs as [radius, dx, dy] */
export const CLOUD_PUFFS: Array<[number, Array<[number, number, number]>]> = [
  [-0.34, [[0.045, -0.05, 0], [0.06, 0, 0.012], [0.042, 0.052, 0]]],
  [0.04, [[0.038, -0.045, 0], [0.052, 0, 0.01], [0.04, 0.046, 0]]],
  [0.36, [[0.05, -0.055, 0], [0.065, 0.005, 0.014], [0.046, 0.062, 0]]],
]
