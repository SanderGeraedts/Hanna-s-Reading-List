import type { Mesh } from './warp'
import { emptyMesh } from './warp'

/**
 * The wool basket's shape as a few numbers, and how a square folds over its edge (T-0293, D-0159). The
 * same numbers make the basket's picture (scripts/blanket-art/basket.js), so the two always fit.
 */

/** Measures in the model's own units: the basket is about 0.6 across. */
export const BASKET_HIGH = 0.23
export const basketRadius = (y: number) => 0.255 + 0.05 * Math.sin(Math.min(1, y / BASKET_HIGH) * 1.7)

/** The basket's picture in px, and the camera it is seen with: straight from the front, from above. */
export const PICTURE = { w: 760, h: 640 }
export const CAMERA = { y: 1.03, z: 1.63, at: 0.18, zoom: 1665 }

export type Point3 = readonly [number, number, number]

/** Where a point of the model is in the picture, and how near it is. */
export function project([x, y, z]: Point3): { x: number; y: number; near: number } {
  const [dy, dz] = [CAMERA.at - CAMERA.y, -CAMERA.z]
  const l = Math.hypot(dy, dz)
  const [fy, fz] = [dy / l, dz / l]
  const [py, pz] = [y - CAMERA.y, z - CAMERA.z]
  const deep = py * fy + pz * fz
  const up = py * -fz + pz * fy
  return { x: PICTURE.w / 2 + (CAMERA.zoom * x) / deep, y: PICTURE.h / 2 - (CAMERA.zoom * up) / deep, near: -deep }
}

export interface Fold {
  /** Where on the edge: 0 is in front, in radians. */
  turn: number
  /** The square's side. */
  side: number
  /** The share of it that goes inwards. */
  inside: number
  /** How far it lies askew. */
  tilt: number
}

/** In front, left and right (§6 of the design); the one read last is in front. */
export const FOLDS: readonly Fold[] = [
  { turn: 0, side: 0.375, inside: 0.45, tilt: -0.05 },
  { turn: -0.9, side: 0.36, inside: 0.45, tilt: 0.09 },
  { turn: 0.9, side: 0.36, inside: 0.45, tilt: -0.08 },
]

/**
 * How a square with `parts` of its 16 sides lies over the edge. What there is of a square just begun is
 * around its middle, which lies on the bend itself: it is laid further out, so she sees it.
 */
export const foldOf = (place: number, parts: number): Fold => ({ ...FOLDS[place], ...(parts < 5 && { inside: [0.45, 0.24, 0.3, 0.36, 0.41][Math.max(1, parts)] }) })

/** The roundness of the fold, and the edge it lies on: just over the scallops. */
const BEND = 0.02
const RIM = BASKET_HIGH + 0.036

/** A point of the folded square; `u` from its middle, `v` from its inner edge, in model units. */
function over(f: Fold, u0: number, v0: number): Point3 {
  const u = u0 * Math.cos(f.tilt) + (v0 - f.side / 2) * Math.sin(f.tilt)
  const v = v0 - f.side * f.inside - u0 * Math.sin(f.tilt)
  const R = basketRadius(BASKET_HIGH)
  const arc = Math.PI * BEND
  let r: number
  let y: number
  if (v < 0) {
    const t = -v
    r = R - BEND - t * 0.62
    y = RIM - t * 0.7 + 0.02 * Math.sin(t * 14)
  } else if (v < arc) {
    r = R - Math.cos(v / BEND) * BEND
    y = RIM + Math.sin(v / BEND) * BEND
  } else {
    const t = v - arc
    y = RIM - t
    r = R + BEND + 0.012 - Math.max(0, R - basketRadius(Math.max(0, y))) * 0.75 + (Math.sin(u * 26 + f.turn * 2) * 0.007 * t) / 0.15 + (0.012 * t) / 0.15
  }
  const a = f.turn + (u / R) * (v < 0 ? Math.min(1.25, R / Math.max(0.2, r)) * 0.97 : 1)
  return [Math.sin(a) * r, y - 0.006 * ((u / f.side) * 2) ** 2, Math.cos(a) * r]
}

// the same light as on the yarn itself: from the top left, a little in front
const SUN: Point3 = [-0.48, 0.7, 0.53]

/** The folded square as a grid in the basket's picture. The rows up to `inner` lie inside, behind the wool. */
export function foldMesh(f: Fold, scale: number): Mesh & { inner: number } {
  const [cols, rows] = [33, 49]
  const m = emptyMesh(cols, rows)
  const e = 0.002
  for (let r = 0, p = 0; r < rows; r++)
    for (let c = 0; c < cols; c++, p++) {
      const u = (c / (cols - 1) - 0.5) * f.side
      const v = (r / (rows - 1)) * f.side
      const at = over(f, u, v)
      const [a, b, d, g] = [over(f, u + e, v), over(f, u - e, v), over(f, u, v + e), over(f, u, v - e)]
      const s = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
      const t = [d[0] - g[0], d[1] - g[1], d[2] - g[2]]
      const n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]
      const l = Math.hypot(n[0], n[1], n[2]) || 1
      const sun = (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l
      const place = project(at)
      m.x[p] = place.x * scale
      m.y[p] = place.y * scale
      m.z[p] = place.near
      // turned from the light it still gets the light of the room; deep in the basket less of that
      m.light[p] = (0.62 + 0.5 * Math.max(0, sun)) * (v < f.side * f.inside ? Math.max(0.45, 1 - (f.side * f.inside - v) * 5) : 1)
    }
  const top = f.side * f.inside + (Math.PI * BEND) / 2
  return Object.assign(m, { inner: Math.floor((top / f.side) * (rows - 1)) })
}

/**
 * A finished square lying in the basket at the back right, on the wool and below the rim, as a grid in the
 * basket's picture; `under` = how many lie on top of it. Each lower one sticks out a little on another side.
 */
export function layMesh(under: number, scale: number): Mesh {
  const n = 9
  const m = emptyMesh(n, n)
  const side = 0.225
  const turn = (8 - under * 9) * (Math.PI / 180)
  const [cx, cz] = [0.082 + [0, 0.012, -0.012, 0.006][under], -0.07 + [0, 0.012, 0.004, -0.01][under]]
  for (let r = 0, p = 0; r < n; r++)
    for (let c = 0; c < n; c++, p++) {
      const [u, v] = [(c / (n - 1) - 0.5) * side, (r / (n - 1) - 0.5) * side]
      // soft on the wool: its corners hang down
      const at = project([cx + u * Math.cos(turn) - v * Math.sin(turn), 0.247 - under * 0.011 - v * 0.22 - (u * u + v * v) * 1.3, cz + u * Math.sin(turn) + v * Math.cos(turn)])
      m.x[p] = at.x * scale
      m.y[p] = at.y * scale
      m.z[p] = at.near
      m.light[p] = 1.02 - under * 0.05
    }
  return m
}

/** Where the squares on the edge hang, in px of the picture: the part of them outside the basket. */
export function foldBoxes(): readonly { x: number; y: number; w: number; h: number }[] {
  // always the same, and the page asks at every change of the nook
  return (boxes ??= FOLDS.map((f) => {
    const m = foldMesh(f, 1)
    const from = m.inner * m.cols
    const [x, y] = [m.x.subarray(from), m.y.subarray(from)]
    const [x0, y0] = [Math.min(...x), Math.min(...y)]
    return { x: x0, y: y0, w: Math.max(...x) - x0, h: Math.max(...y) - y0 }
  }))
}
let boxes: { x: number; y: number; w: number; h: number }[] | undefined

/** The front half of the basket's inner edge, left to right: the wool inside stays behind it. */
export function innerEdge(scale: number): { x: number; y: number }[] {
  const r = basketRadius(BASKET_HIGH) - 0.03
  return Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40 - 0.5) * Math.PI
    const p = project([Math.sin(a) * r, BASKET_HIGH + 0.004, Math.cos(a) * r])
    return { x: p.x * scale, y: p.y * scale }
  })
}
