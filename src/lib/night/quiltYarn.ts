import type { SheepKind } from '../garden/sheep'

/**
 * How the crocheted sheep quilt looks (T-0302, D-0163, docs/task-notes/T-0302.md): its colours, and where
 * everything stands on a square. The plain quilt (QuiltDrawing.tsx) and the painter (paintQuilt.ts) both
 * read it, the painter in its worker: import nothing here that brings her books along. What the quilt counts
 * is in quilt.ts.
 */

/** Squares side by side. */
export const QUILT_COLS = 4
export const quiltRows = (n: number) => Math.ceil(n / QUILT_COLS)

/** The yarn of the joins and the border, the same as the blanket's. */
export { CREAM } from '../blanket/yarnColours'

/** Each month's colour (no two neighbours alike in the four-wide layout), January first. */
export const PATCH = ['#9fb1c4', '#e8b4c4', '#a7bb9c', '#b9a6dc', '#e2d5bd', '#a8c3e0', '#e8b4c4', '#a7bb9c', '#e8b4c4', '#d8b96a', '#b9a6dc', '#9fb1c4'] as const

/** `pink` is no sheep of hers: it is there to try the rule below on the hardest squares. */
export type QuiltSheepKind = SheepKind | 'pink'
export interface SheepYarn {
  wool: string
  /** The middle loop of striped wool. */
  stripe?: string
  /** Crocheted all round light rare wool. */
  edge?: string
  star?: string
  face: string
}
/**
 * The rule for a rare sheep (D-0163): its edge, or its wool when that is dark, has at least 3 contrast with
 * every month's colour and with plain wool, and an edge has it with its own wool too. Tested in quiltYarn.test.ts.
 */
export const SHEEP_YARN: Record<QuiltSheepKind, SheepYarn> = {
  white: { wool: '#fbf4e4', face: '#4a3b38' },
  lilac: { wool: '#c9b3e6', edge: '#3f2768', face: '#4a3d55' },
  pyjamas: { wool: '#8dbbf2', stripe: '#fbf4e4', edge: '#2f4a86', face: '#3d3631' },
  starry: { wool: '#36407a', edge: '#f7d774', star: '#f7d774', face: '#20243f' },
  black: { wool: '#2c2a2b', face: '#151415' },
  pink: { wool: '#f3b9cb', edge: '#822a4f', face: '#5b4248' },
}

/** So much black lies over a square of the plain quilt: without it the quilt would go dark when its yarn comes. */
export const PLAIN_SHADE = 0.26
/** And over January's strip, whose yarn is lighter. */
export const STRIP_SHADE = 0.08

/** The middle of a month's picture, from the left and the top, as a share of the square's side. */
export const PICTURE_AT = 0.24
/** How wide a plain sheep and a rare one with its edge are, the same way. */
export const PLAIN_WIDE = 0.13
export const RARE_WIDE = 0.15

/**
 * Where the stitched sheep sit in a square: a 6 × 6 grid filled from the top, leaving out its four
 * top-left cells (2 × 2), where the month's sewn-on motif is (T-0229): 32 places, and a month has at
 * most 31 nights.
 */
export function stitchSpots(n: number, size: number): Array<{ x: number; y: number }> {
  const per = 6
  const pad = size * 0.1
  const step = (size - pad * 2) / per
  const cells: Array<[number, number]> = []
  for (let row = 0; row < per; row++) for (let col = 0; col < per; col++) if (row >= 2 || col >= 2) cells.push([col, row])
  return cells.slice(0, n).map(([col, row]) => ({ x: pad + step * (col + 0.5), y: pad + step * (row + 0.5) }))
}

/** The middles of the first `n` sheep, as shares of the square's side: the cells of `stitchSpots`, filling the square up to its cream edge. */
export const sheepSpots = (n: number) => stitchSpots(n, 1).map(({ x, y }) => ({ x: 0.133 + ((x - 0.1) / 0.8 - 1 / 12) * 6 * 0.145, y: 0.142 + ((y - 0.1) / 0.8 - 1 / 12) * 6 * 0.143 }))
