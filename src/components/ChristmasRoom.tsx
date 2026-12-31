import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CASE } from '#/lib/bookcase'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { WALL_FIRE, mantelAt, wallFront } from '#/lib/roomWall'
import type { LedgePlan } from '#/lib/roomWall'
import type { ChristmasDecoration, DecorShape } from '#/lib/christmasBatches'
import { DOORS } from '#/lib/christmas'
import { WINDOW, weatherWindowSpot } from './CosyExtras'
import { LEMON_TOP_ROOM, needlePieces } from './RoomExtras'
import { mergePainted, softBox, star as starShape, turned } from './soft'
import type { Piece, V3 } from './soft'
import { TAP_SECONDS, flareAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

export type { Piece, V3 }

/**
 * The Christmas room (D-0113 §3–5, T-0146 Design): a fir with one pastel bulb per open door and
 * a gold star once door 24 is open, the door decorations on the tree and on top of the case,
 * stockings, a garland along the crown, candles on the window sill and the Advent wreath.
 *
 * Everything is **two geometries painted with vertex colours**: one lit by the room, one that
 * glows by its colour alone (bulbs, star, flames). So the whole room is 2 draw calls however many
 * doors are open, nothing adds a light, nothing is a picture and nothing moves.
 */

/** The pieces as one painted geometry, or nothing. */
export const paint = (pieces: Piece[]): THREE.BufferGeometry | null => (pieces.length ? mergePainted(pieces) : null)

// round to the light in as few triangles as it takes: the phone's budget is +0.4 MB of geometry
const gem = (r: number) => new THREE.IcosahedronGeometry(r, 1)
/** a bulb or bauble of a centimetre: round enough at its size, there are some fifty of them */
const bead = (r: number) => new THREE.SphereGeometry(r, 6, 4)
const box = (w: number, h: number, d: number) => softBox(w, h, d, Math.min(w, h, d) * 0.22)
const cyl = (r: number, h: number, seg = 12) => new THREE.CylinderGeometry(r, r, h, Math.max(8, seg))
const cone = (r: number, h: number, seg = 12) => new THREE.ConeGeometry(r, h, seg <= 4 ? seg : 12)
/** a candle's flame: round below, to a point above */
const flame = (r: number, h: number) =>
  new THREE.LatheGeometry([[0, -0.5], [0.8, -0.3], [1, -0.1], [0.55, 0.2], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 6)

const add = (out: Piece[], at: V3, list: Piece[], k = 1) => {
  for (const p of list) {
    const pos = p.position ?? [0, 0, 0]
    out.push({ ...p, position: [at[0] + pos[0] * k, at[1] + pos[1] * k, at[2] + pos[2] * k], scale: (p.scale ?? [1, 1, 1]).map((s) => s * k) as V3 })
  }
}

const DARK_GREEN = '#3f6b46'
const WHITE = '#ffffff'
const GOLD = '#d9b45a'
const BUTTER_FLAME = '#ffe08a'
const BULB_COLOURS = ['#c9b1ea', '#f6c1d1', '#bfe8d4', '#bcd9f2', '#ffe9a8']
/** a bulb before its door opens: a soft pastel bauble, not lit and never grey (Hanna, 29 November) */
export const UNLIT_BAUBLES = ['#d7c4f2', '#f7cbd9', '#c9ecd9', '#c8dff5', '#f8e7b0']

/** A decoration about 1 unit tall, standing on y = 0 (hanging ones hang from y = 1). */
function decorationPieces(shape: DecorShape, c: string): Piece[] {
  switch (shape) {
    case 'bauble':
      return [
        { geometry: gem(0.4), color: c, position: [0, 0.45, 0] },
        { geometry: cyl(0.1, 0.12, 5), color: GOLD, position: [0, 0.9, 0] },
      ]
    case 'star':
      return [{ geometry: starShape(0.5, 0.14), color: c, position: [0, 0.5, 0] }]
    case 'cane':
      return [
        { geometry: cyl(0.08, 0.8, 5), color: c, position: [0, 0.4, 0] },
        { geometry: new THREE.TorusGeometry(0.16, 0.08, 7, 10, Math.PI), color: c, position: [0.16, 0.8, 0] },
      ]
    case 'bell':
      return [
        { geometry: cone(0.38, 0.75), color: c, position: [0, 0.45, 0] },
        { geometry: gem(0.1), color: GOLD, position: [0, 0.06, 0] },
      ]
    case 'snowflake':
      return [0, 1, 2].map((i) => ({ geometry: box(0.9, 0.08, 0.05), color: c, position: [0, 0.5, 0] as V3, rotation: [0, 0, (i * Math.PI) / 3] as V3 }))
    case 'gingerman':
      return [
        { geometry: gem(0.18), color: c, position: [0, 0.78, 0] },
        { geometry: box(0.36, 0.42, 0.12), color: c, position: [0, 0.42, 0] },
        { geometry: box(0.7, 0.12, 0.1), color: c, position: [0, 0.5, 0] },
        { geometry: box(0.12, 0.3, 0.1), color: c, position: [-0.12, 0.12, 0] },
        { geometry: box(0.12, 0.3, 0.1), color: c, position: [0.12, 0.12, 0] },
      ]
    case 'stocking':
      return [
        // a knitted leg over a round heel, and a toe
        { geometry: cyl(0.14, 0.66), color: c, position: [0, 0.5, 0], scale: [1, 1, 0.5] },
        { geometry: gem(0.15), color: c, position: [0.01, 0.17, 0], scale: [1, 1, 0.5] },
        { geometry: gem(0.13), color: c, position: [0.14, 0.13, 0], scale: [1.35, 0.9, 0.55] },
        { geometry: gem(0.1), color: WHITE, position: [0.26, 0.125, 0], scale: [0.85, 1, 0.62] },
        { geometry: box(0.36, 0.16, 0.12), color: WHITE, position: [0, 0.86, 0] },
      ]
    case 'pinecone':
      return [{ geometry: cone(0.3, 0.8, 6), color: c, position: [0, 0.4, 0], rotation: [Math.PI, 0, 0] }]
    case 'bow':
      return [
        { geometry: cone(0.25, 0.4, 4), color: c, position: [-0.2, 0.6, 0], rotation: [0, 0, Math.PI / 2] },
        { geometry: cone(0.25, 0.4, 4), color: c, position: [0.2, 0.6, 0], rotation: [0, 0, -Math.PI / 2] },
        { geometry: gem(0.1), color: c, position: [0, 0.6, 0] },
      ]
    case 'angel':
      return [
        { geometry: cone(0.3, 0.65), color: c, position: [0, 0.33, 0] },
        { geometry: gem(0.15), color: '#f3dcc8', position: [0, 0.78, 0] },
        { geometry: box(0.7, 0.3, 0.04), color: WHITE, position: [0, 0.5, -0.12] },
      ]
    case 'house':
      return [
        { geometry: box(0.8, 0.55, 0.6), color: c, position: [0, 0.28, 0] },
        { geometry: new THREE.CylinderGeometry(0.45, 0.45, 0.66, 3), color: WHITE, position: [0, 0.68, 0], rotation: [Math.PI / 2, 0, 0], scale: [1, 1, 0.55] },
        { geometry: box(0.18, 0.28, 0.02), color: '#f6c1d1', position: [0, 0.14, 0.31] },
      ]
    case 'candle':
      return [
        { geometry: cyl(0.18, 0.75), color: c, position: [0, 0.38, 0] },
        { geometry: flame(0.08, 0.2), color: BUTTER_FLAME, position: [0, 0.88, 0] },
      ]
    case 'snowman':
      return [
        { geometry: gem(0.32), color: c, position: [0, 0.3, 0] },
        { geometry: gem(0.22), color: c, position: [0, 0.78, 0] },
        { geometry: cone(0.04, 0.16, 4), color: '#f2a65a', position: [0, 0.8, 0.22], rotation: [Math.PI / 2, 0, 0] },
      ]
    case 'present':
      return [
        { geometry: box(0.7, 0.6, 0.7), color: c, position: [0, 0.3, 0] },
        { geometry: box(0.72, 0.62, 0.12), color: '#c9b1ea', position: [0, 0.3, 0] },
        { geometry: box(0.12, 0.62, 0.72), color: '#c9b1ea', position: [0, 0.3, 0] },
      ]
    case 'nutcracker':
      return [
        { geometry: cyl(0.2, 0.55), color: c, position: [0, 0.3, 0] },
        { geometry: gem(0.17), color: '#f3dcc8', position: [0, 0.7, 0] },
        { geometry: cyl(0.16, 0.24), color: '#3a2e4f', position: [0, 0.9, 0] },
      ]
    case 'globe':
      return [
        { geometry: cyl(0.3, 0.2), color: '#c98a5a', position: [0, 0.1, 0] },
        { geometry: gem(0.36), color: c, position: [0, 0.52, 0] },
      ]
    case 'reindeer':
      return [
        { geometry: box(0.6, 0.28, 0.25), color: c, position: [0, 0.5, 0] },
        ...[-0.22, 0.22].flatMap((x) => [-0.08, 0.08].map((z) => ({ geometry: box(0.07, 0.36, 0.07), color: c, position: [x, 0.18, z] as V3 }))),
        { geometry: gem(0.15), color: c, position: [0.32, 0.75, 0] },
        { geometry: box(0.04, 0.22, 0.25), color: '#7a5a42', position: [0.3, 0.95, 0] },
      ]
    case 'lantern':
      return [
        { geometry: box(0.45, 0.6, 0.45), color: c, position: [0, 0.3, 0] },
        { geometry: cone(0.32, 0.22, 4), color: '#3a2e4f', position: [0, 0.71, 0], rotation: [0, Math.PI / 4, 0] },
      ]
    case 'teddy':
      return [
        { geometry: gem(0.3), color: c, position: [0, 0.3, 0] },
        { geometry: gem(0.22), color: c, position: [0, 0.72, 0] },
        { geometry: gem(0.08), color: c, position: [-0.16, 0.9, 0] },
        { geometry: gem(0.08), color: c, position: [0.16, 0.9, 0] },
      ]
    case 'sleigh':
      return [
        { geometry: box(0.8, 0.3, 0.45), color: c, position: [0, 0.3, 0] },
        { geometry: box(0.25, 0.3, 0.45), color: c, position: [-0.28, 0.55, 0] },
        { geometry: box(0.95, 0.05, 0.05), color: GOLD, position: [0, 0.05, 0.18] },
        { geometry: box(0.95, 0.05, 0.05), color: GOLD, position: [0, 0.05, -0.18] },
      ]
    case 'book':
      return [
        { geometry: box(0.75, 0.16, 0.55), color: c, position: [0, 0.08, 0] },
        { geometry: box(0.7, 0.12, 0.5), color: '#fbf6ec', position: [0.03, 0.08, 0] },
        { geometry: box(0.5, 0.12, 0.4), color: GOLD, position: [0, 0.2, 0], rotation: [0, 0.3, 0] },
      ]
  }
}

export interface ChristmasRoomProps {
  caseWidth: number
  caseHeight: number
  /** the Christmas room itself (December): tree, decorations, stockings, garland, candles */
  christmas: boolean
  /** Advent doors open this year: one bulb each, the star at 24 */
  doorsOpen: number
  decorations: readonly ChristmasDecoration[]
  /** the wreath's lit candles, or null when it isn't shown */
  candles: number | null
  fireplace: boolean
  weatherWindow: boolean
  portrait: boolean
  /** the computer's built-in case, with its higher crown (D-0161) */
  builtIn?: boolean
  /** on a computer: who stands where on the little ledge, since nothing stands on its crown (D-0166) */
  ledge?: LedgePlan | null
  /** the reading corner is in view (a computer with Reading corner on): the window hangs above it, left of the case */
  corner?: boolean
  /** a darts day from 14:00 (Hanna, 29 November): no fireplace, the stockings put away */
  dartsDay?: boolean
  /** the top of the trophy cabinet in the fireplace's place: the wreath stands there on a darts day */
  cabinetTop?: [number, number, number] | null
  /** on an upright phone: a free spot on a shelf for the Advent wreath (wreathShelfSpot), or none */
  wreathShelf?: { x: number; y: number; z: number } | null
  /** the Now-reading stack's edges on the crown when it shows (T-0138): nothing stands in it (T-0153) */
  stack?: { left: number; right: number } | null
  /** on an upright phone in December: where the small lemon tree stands on top of the case (D-0131), kept free */
  lemonTop?: number | null
}

/** Where the fireplace stands (CosyExtras): its centre's x from the case's side, and its mantel. */
const FIRE_X = 0.1 + 0.24
const MANTEL_Y = 0.5
/** The fireplace's depth from the wall (CosyExtras' FIRE.d); the mantel reaches a little further. */
const FIRE_DEPTH = 0.16

/** Where the wreath's candles stand across its ring, as a share of its radius: all on the front arc. */
export const WREATH_ACROSS = [-0.8, -0.27, 0.27, 0.8]

/** The fireplace's opening (CosyExtras' FIRE.openW), half its width. */
const FIRE_OPEN_HALF = 0.12
/** The tree's widest reach from its middle at scale 1: its lowest tier. */
export const TREE_REACH = 0.11
/** About how far the camera stands from the case on a computer (FOV 35°, the case framed by its height). */
const TREE_CAMERA = 3.5

/**
 * Where the tree stands and how big. On a computer on the floor by the case's right front
 * corner, where the growing plant stood (it steps aside in December, Hanna 29 November), a
 * little smaller and further back than before so it stays clear of the fireplace's opening even
 * seen from the front (on a computer before the wall beside the case, D-0166); on an upright phone a small tabletop tree on top of the case at the right.
 */
export function treeSpot(caseWidth: number, caseHeight: number, portrait: boolean, builtIn = false): { k: number; x: number; y: number; z: number } {
  const side = caseWidth / 2
  if (portrait) return { k: 0.28, x: side - 0.05, y: caseHeight + crownHeight(false), z: 0.08 }
  const k = 0.85
  // its branches just before the case's column and plinth (D-0161), never in them
  const z = (builtIn ? wallFront(true) : SHELF.depth / 2 + CASE.plinth.out) + TREE_REACH * k + 0.005
  // seen from the camera (about 3.5 m off), what stands nearer looks further out: keep the tree's
  // right edge, as seen, left of the opening; on a very wide case it stands before the column
  const seenClear = (fireOpeningLeft(caseWidth, builtIn) * (TREE_CAMERA - z)) / (TREE_CAMERA + 0.01) - TREE_REACH * k - 0.01
  return { k, x: Math.max(side - (builtIn ? 0.05 : 0), Math.min(side + 0.02, seenClear)), y: 0, z }
}

/** The fireplace opening's left edge, from the case's middle (for the tree's test). */
export const fireOpeningLeft = (caseWidth: number, builtIn = false) => caseWidth / 2 + (builtIn ? WALL_FIRE.x - WALL_FIRE.openW / 2 : FIRE_X - FIRE_OPEN_HALF)

/** The Advent wreath's own room on top of the case: its ring and a little air. */
export const WREATH_ROOM = 0.09

/**
 * Where the wreath would stand on top of the case: with the reading stack there (left of the
 * middle too), just right of it, inside the window's edge; else just left of it; never on the
 * stack (T-0153). Shared with the celebration pieces, which keep clear of it.
 */
export function wreathTopX(p: Pick<ChristmasRoomProps, 'caseWidth' | 'stack'>): number {
  const side = p.caseWidth / 2
  const aboveX = Math.min(side * 0.5, side - WINDOW.w / 2 - 0.05)
  const plainWreathX = -Math.min(side * 0.38, aboveX - WINDOW.w / 2 - 0.07)
  const stack = p.stack ?? null
  if (!stack || !(plainWreathX + WREATH_ROOM > stack.left && plainWreathX - WREATH_ROOM < stack.right)) return plainWreathX
  const right = stack.right + WREATH_ROOM
  // …and left of the middle, where a mug on the case top stands (T-0144)
  if (right <= Math.min(aboveX - WINDOW.w / 2 - 0.07, -0.13)) return right
  const left = stack.left - WREATH_ROOM
  return left >= -side + 0.07 ? left : right
}

/**
 * Where the Advent wreath stands (29 November to 31 December): on a computer on the fireplace's
 * mantel, over the stockings and clear of the tree (Hanna, 29 November); on an upright phone, where
 * the fireplace is out of view, in a free spot on a shelf; else on top of the case.
 */
/**
 * Whether the trophy cabinet stands in the fireplace's place (DartsRoom): the darts corner is in
 * the room (not on an upright phone) and no fireplace is drawn, on a darts day (the fireplace steps
 * aside, in December from 14:00) or because her fireplace is off. Then the Advent wreath stands on
 * the cabinet and the stockings are put away, whether or not today is a darts day (Hanna, 30 Nov:
 * on a darts night the wreath stood on top of the case and the stockings hung over the cabinet).
 */
export function cabinetInFireplaceSpot(p: { dartsCorner: boolean; portrait: boolean; fireplace: boolean }): boolean {
  return p.dartsCorner && !p.portrait && !p.fireplace
}

export function wreathPlaceOf(p: Pick<ChristmasRoomProps, 'portrait' | 'fireplace' | 'cabinetTop' | 'wreathShelf'>): 'mantel' | 'cabinet' | 'shelf' | 'top' {
  return !p.portrait && p.fireplace ? 'mantel' : !p.portrait && p.cabinetTop ? 'cabinet' : p.portrait && p.wreathShelf ? 'shelf' : 'top'
}

export function christmasPieces(p: ChristmasRoomProps): { solid: Piece[]; glow: Piece[] } {
  const solid: Piece[] = []
  const glow: Piece[] = []
  const side = p.caseWidth / 2
  const front = SHELF.depth / 2
  const crown = crownHeight(!!p.builtIn)
  const top = p.caseHeight + crown
  // the window above the case right of the middle, and on an upright phone its twin the frame on the left
  const aboveX = Math.min(side * 0.5, side - WINDOW.w / 2 - 0.05)
  // where the window hangs: above the reading corner when it is in view, else above the case (Hanna, 29 November)
  const win = weatherWindowSpot(p.caseWidth, p.caseHeight, !p.portrait && !!p.corner, p.builtIn)
  const stack = p.stack ?? null
  const inStack = (x: number, room: number) => !!stack && x + room > stack.left && x - room < stack.right
  const wreathX = wreathTopX(p)
  const wreathPlace = wreathPlaceOf(p)
  const WALL_Z = wallFront(!!p.builtIn)
  const wreathAt: V3 =
    wreathPlace === 'mantel'
      ? mantelAt(p.caseWidth, !!p.builtIn)
      : wreathPlace === 'cabinet'
        ? [p.cabinetTop![0], p.cabinetTop![1], p.cabinetTop![2]]
        : wreathPlace === 'shelf'
        ? [p.wreathShelf!.x, p.wreathShelf!.y, p.wreathShelf!.z]
        : (p.ledge?.wreath ?? [wreathX, top, 0.01])
  if (p.candles !== null) {
    const at: V3 = wreathAt
    const R = 0.062
    solid.push({ geometry: new THREE.TorusGeometry(R, 0.018, 7, 24), color: DARK_GREEN, position: [at[0], at[1] + 0.02, at[2]], rotation: [Math.PI / 2, 0, 0] })
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.3
      solid.push({ geometry: bead(0.009), color: BULB_COLOURS[i % 2 ? 1 : 0], position: [at[0] + Math.cos(a) * R, at[1] + 0.035, at[2] + Math.sin(a) * R] })
    }
    // the four candles stand along the ring's front arc, evenly across, so from the room's camera
    // (on the mantel seen from the left, on a phone shelf from either side) each one and its flame
    // stands apart; none behind another (T-0146 review; Hanna's local test, 29 November). Lit left
    // to right; lilac, lilac, pink, lilac, in colours strong enough to tell apart in warm light
    const across = WREATH_ACROSS
    const colours = ['#b592e6', '#b592e6', '#f293b5', '#b592e6']
    across.forEach((c, i) => {
      const x = at[0] + c * R
      const z = at[2] + Math.sqrt(1 - c * c) * R
      solid.push({ geometry: cyl(0.011, 0.06, 7), color: colours[i], position: [x, at[1] + 0.06, z] })
      if (i < p.candles!) glow.push({ geometry: flame(0.009, 0.03), color: BUTTER_FLAME, position: [x, at[1] + 0.105, z] })
      else solid.push({ geometry: box(0.003, 0.01, 0.003), color: '#2b2433', position: [x, at[1] + 0.095, z] })
    })
  }
  if (!p.christmas) return { solid, glow }

  // ---- the tree: on the floor at the case's right front corner, slim enough to stand in the gap
  // between the case and the fireplace; on an upright phone, where the floor is out of view, a
  // small tabletop tree on top of the case at the right, clear of the window (T-0146 review)
  // (at the very right end and towards the front, so it stands beside the window, not in front of it)
  const { k, x: tx, y: ty, z: tz } = treeSpot(p.caseWidth, p.caseHeight, p.portrait, p.builtIn)
  add(solid, [tx, ty, tz], [
    { geometry: turned([[0.052, 0], [0.056, 0.004], [0.072, 0.088], [0.077, 0.092], [0.077, 0.1], [0.07, 0.101], [0.001, 0.094]], 18), color: '#f5ecd9', shade: (_c, _x, y) => 0.9 + y },
    { geometry: cyl(0.017, 0.1, 8), color: '#6b4630', position: [0, 0.13, 0] },
    // on a phone the little tree is far off: fewer, bigger tufts
    ...needlePieces(p.portrait ? { tufts: 170, foot: 0.165, tall: 0.665, reach: TREE_REACH, size: 2.3 } : { tufts: 520, foot: 0.165, tall: 0.665, reach: TREE_REACH, size: 1.9 }),
  ], k)
  const lights = Math.max(0, Math.min(DOORS, p.doorsOpen))
  // 24 bulbs wound round the tree, bottom to top; one lit per open door (bigger on the little tree, to be seen)
  const bulb = p.portrait ? 0.02 : 0.011
  for (let i = 0; i < DOORS; i++) {
    const u = i / DOORS
    const a = i * 2.2
    const r = 0.105 - 0.075 * u
    const pos: V3 = [tx + Math.cos(a) * r * k, ty + (0.2 + u * 0.6) * k, tz + Math.sin(a) * r * k]
    if (i < lights) glow.push({ geometry: bead(bulb * k), color: BULB_COLOURS[i % BULB_COLOURS.length], position: pos })
    else solid.push({ geometry: bead(bulb * 0.9 * k), color: UNLIT_BAUBLES[i % UNLIT_BAUBLES.length], position: pos })
  }
  const star: Piece = { geometry: starShape((p.portrait ? 0.05 : 0.032) * k), color: lights >= DOORS ? '#ffe28a' : GOLD, position: [tx, ty + 0.86 * k, tz] }
  ;(lights >= DOORS ? glow : solid).push(star)

  // ---- the decorations: hanging ones on the tree, standing ones on top of the case
  const hanging = p.decorations.filter((d) => d.kind === 'hang')
  const standing = p.decorations.filter((d) => d.kind === 'stand')
  hanging.forEach((d, i) => {
    const u = (i + 0.5) / Math.max(hanging.length, 8)
    const a = i * 2.6 + 1.1
    const r = 0.108 - 0.075 * Math.min(u, 0.9)
    add(solid, [tx + Math.cos(a) * r * k, ty + (0.17 + Math.min(u, 0.9) * 0.55) * k, tz + Math.sin(a) * r * k], decorationPieces(d.shape, d.colour), (p.portrait ? 0.06 : 0.04) * k)
  })
  // spots along the top of the case, clear of the wreath, the window, the frame on a phone, the
  // middle (where T-0138's reading stack stands) and the little tree; at the front half
  const clearOf = (x: number) =>
    (wreathPlace !== 'top' || Math.abs(x - wreathX) > 0.12) &&
    Math.abs(x) > 0.15 &&
    !inStack(x, 0.05) &&
    (!p.weatherWindow || !win.aboveCase || Math.abs(x - win.x) > WINDOW.w / 2 + 0.04) &&
    (p.lemonTop == null || Math.abs(x - p.lemonTop) > LEMON_TOP_ROOM + 0.03) &&
    (!p.portrait || (Math.abs(x + aboveX) > WINDOW.w / 2 + 0.04 && Math.abs(x - tx) > 0.08))
  const slots: number[] = []
  for (let x = -side + 0.07; x <= side - 0.07; x += 0.085) if (clearOf(x)) slots.push(x)
  // on a computer fill from both ends inwards, so the first few frame the case; on a phone from
  // the little tree outwards, so the newest stand in view beside it
  const order = p.portrait
    ? [...slots].sort((a, b) => Math.abs(a - tx) - Math.abs(b - tx)).map((x) => ({ x }))
    : slots.map((x, i) => ({ x, i })).sort((a, b) => Math.min(a.i, slots.length - 1 - a.i) - Math.min(b.i, slots.length - 1 - b.i))
  // on a computer nothing stands on the crown: on the little ledge, a touch bigger so near her (D-0166)
  const places: V3[] = p.ledge ? p.ledge.small : order.map((s) => [s.x, top, 0.06])
  standing.forEach((d, i) => {
    const s = places[i]
    if (s) add(solid, s, decorationPieces(d.shape, d.colour), p.ledge ? 0.065 : 0.05)
    // more than that holds: under the tree, like presents
    else {
      const a = (i - places.length) * 1.3 + 0.6
      add(solid, [tx + Math.cos(a) * 0.13 * k, ty, tz + Math.abs(Math.sin(a)) * 0.08 * k], decorationPieces(d.shape, d.colour), 0.06 * k)
    }
  })

  // ---- the garland, along the front of the crown only, in three gentle swags; over the middle of the
  // computer's carved frieze, and just before the wood (D-0161)
  const swags = 3
  const pts: THREE.Vector3[] = []
  const gy = p.caseHeight + (p.builtIn ? 0.09 : crown * 0.75)
  const gz = front + 0.03
  for (let i = 0; i <= 36; i++) {
    const u = i / 36
    const x = -side + u * p.caseWidth
    const dip = Math.sin(u * swags * Math.PI) ** 2 * 0.035
    pts.push(new THREE.Vector3(x, gy - dip, gz))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  // green twigs wound round a string: darker in its hollows
  solid.push({ geometry: new THREE.TubeGeometry(curve, p.portrait ? 56 : 90, 0.015, p.portrait ? 6 : 7, false), color: '#5e8f5f', shade: (_c, x, y, z) => 0.86 + 0.22 * Math.sin(x * 190 + Math.atan2(z - gz, y - gy) * 2) })
  for (let i = 1; i < swags * 2; i++) {
    const pnt = curve.getPoint(i / (swags * 2))
    solid.push({ geometry: bead(0.011), color: BULB_COLOURS[i % BULB_COLOURS.length], position: [pnt.x, pnt.y - 0.014, pnt.z + 0.006] })
  }

  // ---- stockings: from the mantel, or from two pegs on the wall right of the case; none upright
  // on a darts day the stockings are put away: the darts corner has the fireplace's place
  if (!p.portrait && !p.dartsDay) {
    const stockingAt = p.fireplace
      ? // both right of the tree, so neither hides behind it (T-0146 review)
        p.builtIn
        ? [-0.062, 0.024].map((dx): V3 => [side + WALL_FIRE.x + dx, MANTEL_Y - 0.17, WALL_Z + WALL_FIRE.mantel.out - 0.012])
        : [0.06, 0.19].map((dx): V3 => [side + FIRE_X + dx, MANTEL_Y - 0.17, WALL_Z + FIRE_DEPTH])
      : [0.14, 0.26].map((dx): V3 => [side + dx, 0.62, WALL_Z + 0.03])
    stockingAt.forEach((at, i) => {
      add(solid, at, decorationPieces('stocking', i === 0 ? '#c9b1ea' : '#bfe8d4'), 0.16)
      if (!p.fireplace) solid.push({ geometry: cyl(0.006, 0.03, 5), color: '#6b4630', position: [at[0], at[1] + 0.165, at[2] - 0.005], rotation: [Math.PI / 2, 0, 0] })
    })
  }

  // ---- two short cream candles on the window's inner sill, their flames glowing by colour
  if (p.weatherWindow) {
    const wx = win.x
    const sillY = win.sill
    for (const dx of [-0.06, 0.06]) {
      solid.push({ geometry: cyl(0.008, 0.03, 6), color: '#f5ecd9', position: [wx + dx, sillY + 0.015, WALL_Z + 0.04] })
      glow.push({ geometry: flame(0.005, 0.014), color: BUTTER_FLAME, position: [wx + dx, sillY + 0.038, WALL_Z + 0.04] })
    }
  }
  return { solid, glow }
}

export function ChristmasRoom(props: ChristmasRoomProps) {
  const key = `${props.caseWidth}|${props.caseHeight}|${props.christmas}|${props.doorsOpen}|${props.decorations.map((d) => d.id).join(',')}|${props.candles}|${props.fireplace}|${props.weatherWindow}|${props.portrait}|${props.builtIn}|${props.corner}|${props.dartsDay}|${props.cabinetTop?.join(',')}|${props.wreathShelf?.x}|${props.wreathShelf?.y}|${props.stack?.left}|${props.stack?.right}|${props.lemonTop}|${JSON.stringify(props.ledge ?? null)}`
  const g = useMemo(() => {
    const { solid, glow } = christmasPieces(props)
    return { solid: paint(solid), glow: paint(glow) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      g.solid?.dispose()
      g.glow?.dispose()
    },
    [g],
  )
  const m = useMemo(
    () => ({
      solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      // bulbs, the star and flames glow by themselves: no light (D-0113 §5)
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  // a tap: the lights and the baubles glint (T-0287)
  const all = useRef<THREE.Group>(null)
  useRoomTap('christmas', {
    object: all,
    seconds: TAP_SECONDS.sway,
    move: (k) => {
      m.glow.color.setScalar(1 + 0.7 * flareAt(k))
      m.solid.color.setScalar(1 + 0.25 * flareAt(k))
    },
  })
  return (
    <group ref={all}>
      {g.solid && <mesh geometry={g.solid} material={m.solid} castShadow receiveShadow />}
      {g.glow && <mesh geometry={g.glow} material={m.glow} />}
    </group>
  )
}
