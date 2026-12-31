import * as THREE from 'three'
import type { Wallpaper } from '#/lib/room'
import { CASE_BACK, CASE_FRONT, NICHE, ceilingAt, openingHalf, wallFront, wallHeight } from '#/lib/roomWall'
import type { WallHole } from '#/lib/roomWall'
import { wallColourAt } from './textures'

/** the wall and the floor reach this far to each side */
export const WALL_WIDE = 15
/** the pattern's own height: must match WALL_HEIGHT_M in textures.ts so the gradient stops land at real heights */
export const WALL_PATTERN_H = 8
/** a row of corners every 10 cm, so the gradient's stops (0.9, 2 and 3.2 m) land on a row */
const ROW = 0.1

/** A warm glow painted into the wall's own colours: round the lamp, the fire, the fairy lights (D-0168). */
export interface WallGlow {
  x: number
  y: number
  /** how far it reaches */
  w: number
  h: number
  strength: number
}
/** the glow's columns of corners stand this far apart */
const GLOW_COLUMN = 0.19

interface Corner {
  p: [number, number, number]
  n: [number, number, number]
  shade: number
  /** plain plaster: the pattern stops at the alcove's corner, so no motif is stretched */
  plain?: boolean
  colour?: THREE.Color
}

/** The heights of the rows from `y0` to `y1`, with `also` among them, so neighbouring parts share their corners. */
function rowsOf(y0: number, y1: number, also: number[] = []): number[] {
  const n = Math.round((y1 - y0) / ROW)
  const all = [y0, y1, ...also, ...Array.from({ length: n }, (_, i) => y0 + i * ROW)].filter((y) => y >= y0 && y <= y1)
  return all.sort((a, b) => a - b).filter((y, i, l) => i === 0 || y - l[i - 1] > 1e-3 || y === y1)
}

/**
 * The room's wall (T-0239 Design §1): its colour by height as vertex colours, with the pattern tile
 * repeating over it. For a computer (`innerWidth`: the case's) with the bookcase's alcove in it, its
 * slanting plaster sides and the ceiling (D-0166). All of it is ONE geometry on the wall's own
 * material: one draw, no shadow of its own, no light. The soft shade in the corners is painted, and
 * so is the glow round the evening's lights: see-through patches that wide made a frame slower.
 */
export function roomWallGeometry(o: { wallpaper: Wallpaper; crownTop: number; innerWidth?: number | null; hole?: WallHole | null; glow?: readonly WallGlow[] }): THREE.BufferGeometry {
  const { wallpaper, crownTop, innerWidth = null, hole = null, glow = [] } = o
  // on midnight blue a share of almost nothing is nothing: there the glow is added
  const lift = wallpaper === 'midnight' ? 0.03 : 0
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const col: number[] = []
  const index: number[] = []
  const [a, b, c, e] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]

  const grid = (rows: Corner[][], skip?: (row: number, column: number) => boolean) => {
    const at = rows.map((r) =>
      r.map((k) => {
        const [x, y, z] = k.p
        pos.push(x, y, z)
        nor.push(...k.n)
        uv.push(k.plain ? 0 : (x + WALL_WIDE) / (2 * WALL_WIDE), k.plain ? 0 : y / WALL_PATTERN_H)
        const own = k.colour ?? wallColourAt(wallpaper, y)
        let warm = 0
        for (const s of glow) if (k.n[2] > 0.9) warm += s.strength * Math.exp(-(((x - s.x) / s.w) ** 2) - ((y - s.y) / s.h) ** 2)
        col.push((own.r + lift * warm) * k.shade * (1 + 0.62 * warm), (own.g + lift * 0.55 * warm) * k.shade * (1 + 0.4 * warm), (own.b + lift * 0.25 * warm) * k.shade * (1 + 0.1 * warm))
        return pos.length / 3 - 1
      }),
    )
    // each triangle faces the way its corners do
    const tri = (i: number, j: number, k: number) => {
      a.fromArray(pos, i * 3)
      b.fromArray(pos, j * 3).sub(a)
      c.fromArray(pos, k * 3).sub(a)
      const way = b.cross(c)
      if (way.lengthSq() < 1e-14) return
      if (way.dot(e.fromArray(nor, i * 3)) >= 0) index.push(i, j, k)
      else index.push(i, k, j)
    }
    for (let i = 0; i + 1 < at.length; i++)
      for (let j = 0; j + 1 < at[i].length; j++) {
        if (skip?.(i, j)) continue
        tri(at[i][j], at[i][j + 1], at[i + 1][j + 1])
        tri(at[i][j], at[i + 1][j + 1], at[i + 1][j])
      }
  }
  /** a flat stretch of wall at `z`, without what `gap` covers */
  const flat = (xs: number[], ys: number[], z: number, shade: (x: number) => number, gap: WallHole | null = null) =>
    grid(
      ys.map((y) => xs.map((x): Corner => ({ p: [x, y, z], n: [0, 0, 1], shade: shade(x) }))),
      gap ? (i, j) => xs[j] >= gap.x0 - 1e-6 && xs[j + 1] <= gap.x1 + 1e-6 && ys[i + 1] <= gap.top + 1e-6 : undefined,
    )

  /** more columns where a glow lies, so it is round */
  const finer = (xs: number[]) => {
    if (!glow.length) return xs
    const [from, to] = [Math.min(...glow.map((s) => s.x - s.w * 1.7)), Math.max(...glow.map((s) => s.x + s.w * 1.7))]
    const extra: number[] = []
    for (let x = from; x <= to; x += GLOW_COLUMN) if (x > xs[0] && x < xs[xs.length - 1] && xs.every((v) => Math.abs(v - x) > 0.02)) extra.push(x)
    return [...xs, ...extra].sort((p, q) => p - q)
  }

  if (innerWidth === null) {
    // with a glow's columns every row counts: away from the glow only every third, and the gradient's stops
    const near = (y: number) => glow.some((s) => Math.abs(y - s.y) < s.h * 1.7)
    const ys = rowsOf(0, wallHeight(crownTop)).filter((y, i, l) => !glow.length || near(y) || i === l.length - 1 || Math.round(y / ROW) % 3 === 0 || Math.abs(y - 2) < 1e-6 || Math.abs(y - 3.2) < 1e-6)
    flat(finer([-WALL_WIDE, WALL_WIDE]), ys, CASE_BACK, () => 1)
  }
  if (innerWidth !== null) {
    const front = wallFront(true)
    const { deep, splay, corner } = NICHE
    const wood = openingHalf(innerWidth)
    const mouth = openingHalf(innerWidth, deep)
    const from = mouth + corner
    const ceiling = ceilingAt(crownTop, true)
    // over a low case the sides end at a slanting lintel
    const sideTop = ceiling ?? crownTop + splay
    const top = ceiling ?? wallHeight(crownTop)
    /** a touch lighter towards the alcove's corner, as light catches an edge */
    const shade = (x: number) => 1 + 0.04 * Math.max(0, 1 - (Math.abs(x) - from) / 0.288)
    const [nx, nz] = [-deep, splay].map((v) => v / Math.hypot(deep, splay))
    // from the flat wall round the corner to the wood: out from the middle, forward, its facing, its shade
    // midnight blue is almost black: there the plaster is lighter than the wall, or the alcove would be gone
    const [k0, k1, k2, k3, k4, k5] = wallpaper === 'midnight' ? [1.04, 5, 5.5, 5.2, 4.8, 4] : [1.04, 1.22, 0.92, 0.76, 0.56, 0.5]
    const reveal: Array<[number, number, number, number, number]> = [
      [from, front, 0, 1, k0],
      [mouth + corner * 0.35, front - corner * 0.2, -0.38, 0.92, k1],
      [mouth - 0.001, front - corner, nx, nz, k2],
      [wood + splay * 0.4, front - deep * 0.6, nx, nz, k3],
      [wood, CASE_FRONT, nx, nz, k4],
      [wood, CASE_BACK, nx, nz, k5],
    ]
    const right = [from, from + 0.288, WALL_WIDE]
    const holed = hole ? [...right, hole.x0, hole.x1].sort((p, q) => p - q) : right
    const ys = rowsOf(0, sideTop, hole ? [hole.top] : [])
    flat(finer(right.map((x) => -x).reverse()), ys, front, shade)
    flat(finer(holed), ys, front, shade, hole)
    for (const s of [-1, 1])
      grid(
        ys.map((y) =>
          reveal.map(([x, z, ox, oz, k]): Corner => ({ p: [s * x, ceiling !== null || x > mouth ? y : Math.min(y, crownTop + Math.max(0, x - wood)), z], n: [s * ox, 0, oz], shade: k, plain: true })),
        ),
      )
    if (ceiling !== null) {
      // the wall's palest colour, darker along the wall and over the case, where it meets them
      const pale = wallpaper === 'midnight' ? new THREE.Color('#39457f') : new THREE.Color(1.05, 1.35, 2.3)
      const xs = [-WALL_WIDE, -mouth, -wood, 0, wood, mouth, WALL_WIDE]
      const zs: Array<[number, number]> = [[CASE_BACK, 0.7], [front, 1], [front + 0.1, 1.3], [front + 0.6, 1.45], [8, 1.45]]
      grid(zs.map(([z, k]) => xs.map((x): Corner => ({ p: [x, ceiling, z], n: [0, -1, 0], shade: k, plain: true, colour: pale }))))
    } else {
      const xs = [...right.map((x) => -x).reverse(), ...right]
      flat(xs, rowsOf(sideTop, top), front, (x) => (Math.abs(x) < from + 1e-6 ? 1.02 : shade(x)))
      // the lintel, from the wall back to the cornice
      const lintel: Array<[number, number, number, number]> = 
        wallpaper === 'midnight'
          ? [[sideTop, front, k2, mouth], [crownTop, CASE_FRONT, k4, wood], [crownTop, CASE_BACK, k5, wood]]
          : [[sideTop, front, 1.02, mouth], [crownTop, CASE_FRONT, 0.6, wood], [crownTop, CASE_BACK, 0.55, wood]]
      grid(lintel.map(([y, z, k, half]) => [-half, half].map((x): Corner => ({ p: [x, y, z], n: [0, nx, nz], shade: k, plain: true }))))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(index)
  return g
}
