/**
 * How a toy stands in its picture (T-0277, D-0170): the same tile for the pictures
 * (`scripts/toys-art/`) and for the toys that move (`toyStage.ts`), so the one can take the other's
 * place unseen. Free of three.js: the pages use it too. After a change: `pnpm run render:toys`.
 */
export interface Tile {
  /** what the camera sees, in the toy's own units */
  w: number
  h: number
  /** degrees the camera looks down, and the point it looks at */
  up: number
  at: readonly [x: number, y: number, z: number]
  /** how the toy is turned, in radians */
  turn: number
}

/** A villager or a customer: about 1 high, on its feet. */
export const VILLAGER_TILE: Tile = { w: 1.3, h: 1.4, up: 12, at: [0, 0.58, 0], turn: 0.3 }
/** How far down the tile its feet stand, in parts of the tile's height. */
export const FEET = 0.905
/** A fish, its nose to the right. */
export const FISH_TILE: Tile = { w: 2, h: 2, up: 4, at: [-0.14, 0, 0], turn: -0.35 }

/** The light of the pictures: what the moving toys stand in as well. */
export const TOY_LIGHT = {
  sky: '#fffaf2',
  ground: '#e6d3c4',
  fill: 1.15,
  key: { colour: '#fff0dc', much: 2.3, from: [-0.5, 0.75, 0.75] },
  dome: { colour: '#eef0ff', much: 1.55 },
} as const
/** The soft round spot under someone's feet: its size in the toy's units, and how dark. */
export const TOY_SHADOW = { w: 1.15, d: 0.75, much: 0.42 } as const

/** How strong the light round a night creature is; `.aq-halo` in styles.css is the same. */
export const HALO = { day: 0.35, evening: 0.8 } as const

/** The waving toy's canvas is this much wider than its picture, so a paw never meets the edge. */
export const WAVE_ROOM = 1.2
