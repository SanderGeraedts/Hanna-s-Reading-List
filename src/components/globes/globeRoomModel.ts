import * as THREE from 'three'
import type { Globe, GlobeYear } from '#/lib/snowGlobes'
import { hash01 } from '#/lib/globeArt'
import { paint } from '../ChristmasRoom'
import type { Piece, V3 } from '../ChristmasRoom'
import { BALL_Y, globeParts, trianglesOf } from './globeModel'
import type { Detail } from './globeModel'

/**
 * The globe room's light-wood wall display shelf (T-0222 Design, the reference photo): an open box
 * frame with a pale back panel and long narrow shelves, one per globe year (first year on top,
 * always at least 3), four globes on each with cosy things between them. Everything that rests is
 * merged into three geometries (lit, glass, glow), so the room's draw calls stay the same however
 * many years stand there; the triangles stay within 20,000 by drawing older shelves simpler.
 */

export const CASE_W = 2.0
export const SHELF_H = 0.42
export const BOARD = 0.025
export const DEPTH = 0.16
/** The globes' ball radius on the shelves. */
export const ROOM_K = 0.07
export const GLOBE_XS = [-0.72, -0.24, 0.24, 0.72] as const
const COSY_XS = [-0.48, 0, 0.48] as const
export const TRIANGLE_BUDGET = 20_000

const WOOD = '#e2c49a'
const WOOD_EDGE = '#d4b083'
const PANEL = '#ecd6b2'

/** How many shelves stand: one per year, one more for the next year, never fewer than 3. */
export const shelfCount = (years: number) => Math.max(3, years + 1)

/** The top of shelf `i`'s board (0 is the top shelf). */
export const shelfTop = (i: number, n: number) => (n - 1 - i) * SHELF_H + BOARD

/** Where a globe stands: the base's bottom middle. */
export const globeAt = (shelf: number, slot: number, n: number): V3 => [GLOBE_XS[slot], shelfTop(shelf, n), 0.0]

/** The ball's middle of a globe on the shelf. */
export const ballAt = (shelf: number, slot: number, n: number): V3 => {
  const a = globeAt(shelf, slot, n)
  return [a[0], a[1] + BALL_Y * ROOM_K, a[2]]
}

type Add = (list: Piece[], g: THREE.BufferGeometry, c: string, p: V3, r?: V3) => void
const add: Add = (list, geometry, color, position, rotation) => list.push({ geometry, color, position, rotation })

function frame(solid: Piece[], n: number) {
  const h = n * SHELF_H + BOARD
  add(solid, new THREE.BoxGeometry(CASE_W + 0.06, h, 0.015), PANEL, [0, h / 2, -DEPTH / 2])
  for (const s of [-1, 1]) add(solid, new THREE.BoxGeometry(0.03, h + 0.03, DEPTH), WOOD_EDGE, [s * (CASE_W / 2 + 0.015), h / 2, 0])
  add(solid, new THREE.BoxGeometry(CASE_W + 0.06, 0.03, DEPTH), WOOD_EDGE, [0, h + 0.015, 0])
  for (let i = 0; i <= n; i++) {
    const y = i === n ? BOARD / 2 : shelfTop(i, n) - BOARD / 2
    add(solid, new THREE.BoxGeometry(CASE_W, BOARD, DEPTH), WOOD, [0, y, 0])
  }
}

function cosy(solid: Piece[], glow: Piece[], shelf: number, n: number, glowing: boolean) {
  const y = shelfTop(shelf, n)
  COSY_XS.forEach((x, i) => {
    const kind = Math.floor(hash01(shelf, i) * 3)
    const dx = (hash01(shelf, i, 5) - 0.5) * 0.06
    if (kind === 0) {
      // a candle: wax and a flame that glows by its colour
      add(solid, new THREE.CylinderGeometry(0.018, 0.018, 0.07, 6), '#f5ecd9', [x + dx, y + 0.035, 0.01])
      add(glow, new THREE.ConeGeometry(0.009, 0.025, 4), '#ffd27a', [x + dx, y + 0.085, 0.01])
    } else if (kind === 1) {
      // a little book stack
      const cols = ['#c0392b', '#6fa8dc', '#7cc47f', '#c9b1ea']
      for (let b = 0; b < 3; b++) add(solid, new THREE.BoxGeometry(0.09 - b * 0.012, 0.016, 0.06), cols[(shelf + b) % cols.length], [x + dx, y + 0.008 + b * 0.016, 0], [0, (hash01(shelf, b) - 0.5) * 0.5, 0])
    } else {
      // a mug
      add(solid, new THREE.CylinderGeometry(0.022, 0.02, 0.05, 7), ['#f6c1d1', '#bfe8d4', '#bcd9f2'][shelf % 3], [x + dx, y + 0.025, 0])
      add(solid, new THREE.TorusGeometry(0.013, 0.004, 3, 6), '#f5ecd9', [x + dx + 0.026, y + 0.026, 0])
    }
  })
  // fairy lights draped along the shelf's front edge
  if (!glowing) return
  const beads = 14
  for (let b = 0; b < beads; b++) {
    const u = b / (beads - 1)
    const x = -CASE_W / 2 + 0.06 + u * (CASE_W - 0.12)
    const sag = Math.sin(u * Math.PI * 3) ** 2 * 0.025
    add(glow, new THREE.OctahedronGeometry(0.008, 0), ['#ffe08a', '#ffd0a0', '#fff2c4'][b % 3], [x, y - BOARD - 0.004 - sag, DEPTH / 2 + 0.006])
  }
}

export interface RoomGeometry {
  solid: THREE.BufferGeometry | null
  glass: THREE.BufferGeometry | null
  glow: THREE.BufferGeometry | null
  triangles: number
  shelves: number
}

type DetailOf = (shelf: number) => Detail

function build(years: readonly GlobeYear[], n: number, detailOf: DetailOf, skip: Globe | null): { solid: Piece[]; glass: Piece[]; glow: Piece[] } {
  const solid: Piece[] = []
  const glass: Piece[] = []
  const glow: Piece[] = []
  frame(solid, n)
  for (let i = 0; i < n; i++) cosy(solid, glow, i, n, i >= years.length || detailOf(i) !== 'stub')
  years.forEach((y, i) =>
    y.globes.forEach((g, slot) => {
      const at = globeAt(i, slot, n)
      if (!g) {
        // a season not reached yet: a bare wooden stand
        add(solid, new THREE.CylinderGeometry(ROOM_K * 0.95, ROOM_K * 1.05, ROOM_K * 0.4, 8), WOOD_EDGE, [at[0], at[1] + ROOM_K * 0.2, at[2]])
        return
      }
      // the globe she zoomed in on is drawn on its own, in more detail, with its fill live
      if (g === skip) return
      const p = globeParts(g, at, ROOM_K, detailOf(i))
      solid.push(...p.solid)
      glass.push(...p.glass)
      glow.push(...p.glow)
    }),
  )
  return { solid, glass, glow }
}

/**
 * The whole room's resting geometry. `zoomed`: the globe she zoomed in on, whose fill is drawn
 * live instead; `focus`: the shelf the camera looks at. Picks the most detailed plan that stays
 * within the triangle budget: everything detailed; the shelves near the camera detailed and the
 * rest simpler; everything simpler; far shelves as plain globes (only a room of many years).
 */
export function roomGeometry(years: readonly GlobeYear[], zoomed: Globe | null = null, focus = 0): RoomGeometry {
  const n = shelfCount(years.length)
  const near = (i: number, k: number) => Math.abs(i - focus) <= k
  const plans: DetailOf[] = [
    () => 'room',
    (i) => (near(i, 1) ? 'room' : 'tiny'),
    () => 'tiny',
    (i) => (near(i, 2) ? 'tiny' : 'stub'),
    () => 'stub',
  ]
  for (const [k, plan] of plans.entries()) {
    const parts = build(years, n, plan, zoomed)
    const g = { solid: paint(parts.solid), glass: paint(parts.glass), glow: paint(parts.glow) }
    const triangles = trianglesOf(g.solid) + trianglesOf(g.glass) + trianglesOf(g.glow)
    // room for the zoomed globe's live fill
    if (triangles <= TRIANGLE_BUDGET - 500 || k === plans.length - 1) return { ...g, triangles, shelves: n }
    g.solid?.dispose()
    g.glass?.dispose()
    g.glow?.dispose()
  }
  throw new Error('unreachable')
}
