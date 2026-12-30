import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CASE, GLOW_END, GLOW_PEAK, UNDER_GLOW, backGlow, edgeGlow, halves, leafSpots, plankShade, sideGlow, topGlow } from '#/lib/bookcase'
import type { CaseWood } from '#/lib/bookcase'
import { CASE_BACK, CASE_FRONT, NICHE } from '#/lib/roomWall'
import { SHELF, caseHeightOf, rowFloorY, rowTopY } from '#/lib/shelfLayout'

/**
 * The whole bookcase as ONE geometry (D-0161 §4): sides, shelves, back, plinth and crown, and on a
 * computer the columns, the middle post and the carving. Shades are vertex colours, the warm shelf
 * light is `aGlow`, a number per corner. New detail on the case goes in here, never in a mesh of its own.
 */
export interface CaseShape {
  innerWidth: number
  rows: number
  /** the computer's middle post; none: the phone's narrow case (or a phone on its side) */
  post?: number
  wood: CaseWood
  /** the Someday bookcase's lilac wood and sky-blue back (T-0186) */
  dreamy: boolean
}

type P3 = [number, number, number]
type Grain = 'x' | 'y'
/** A corner: where, which way it faces, its shade and its glow. */
interface Corner {
  p: P3
  n: P3
  shade: number
  glow?: number
}

/** The wood's picture is 1.6 m along the grain and 0.4 m across. */
const GRAIN = { along: 1.6, across: 0.4 }
/** the carving, lighter than the wood's trim so it reads from her usual distance: in walnut 1.25 and 1.15 (T-0285 Review) */
const CARVED = { pages: 1.25 / 1.06, leaves: 1.15 / 1.06 }
/** the plane behind the case: the wood meets it directly (roomWall.ts) */
const WALL = CASE_BACK
const FRONT = CASE_FRONT
const BACK = -SHELF.depth / 2

class CaseBuilder {
  pos: number[] = []
  nor: number[] = []
  uv: number[] = []
  col: number[] = []
  glow: number[] = []
  index: number[] = []
  private tint = new THREE.Color()
  constructor(private front: THREE.Color, private back: THREE.Color) {}

  corner(c: Corner, grain: Grain, shift: number, back = false): number {
    const [x, y, z] = c.p
    // along the grain and across it, measured on the part itself so the picture is never stretched
    const sideways = Math.abs(c.n[0]) > 0.8
    const [along, across] = grain === 'y' ? [y, sideways ? z : x] : sideways ? [z, y] : [x, y - z]
    this.pos.push(x, y, z)
    this.nor.push(...c.n)
    this.uv.push(along / GRAIN.along + shift * 0.37, across / GRAIN.across + shift * 0.61)
    this.tint.copy(back ? this.back : this.front).multiplyScalar(c.shade)
    this.col.push(this.tint.r, this.tint.g, this.tint.b)
    this.glow.push(c.glow ?? 0)
    return this.pos.length / 3 - 1
  }

  /** A grid of corners; the triangles face the way the corners do. Cells without a size are left out. */
  grid(rows: Corner[][], grain: Grain, shift = 0, back = false) {
    const at = rows.map((r) => r.map((c) => this.corner(c, grain, shift, back)))
    for (let i = 0; i + 1 < at.length; i++)
      for (let j = 0; j + 1 < at[i].length; j++) {
        const quad = [at[i][j], at[i][j + 1], at[i + 1][j + 1], at[i + 1][j]]
        this.tri(quad[0], quad[1], quad[2])
        this.tri(quad[0], quad[2], quad[3])
      }
  }

  private v(i: number, out: THREE.Vector3) {
    return out.fromArray(this.pos, i * 3)
  }
  private a = new THREE.Vector3()
  private b = new THREE.Vector3()
  private c = new THREE.Vector3()
  private n = new THREE.Vector3()
  tri(i: number, j: number, k: number) {
    this.v(i, this.a)
    this.v(j, this.b).sub(this.a)
    this.v(k, this.c).sub(this.a)
    this.b.cross(this.c)
    if (this.b.lengthSq() < 1e-16) return
    for (const m of [i, j, k]) this.n.x += this.nor[m * 3], this.n.y += this.nor[m * 3 + 1], this.n.z += this.nor[m * 3 + 2]
    if (this.b.dot(this.n) >= 0) this.index.push(i, j, k)
    else this.index.push(i, k, j)
    this.n.set(0, 0, 0)
  }

  /** One flat face from its four corners in order. */
  face(ps: [P3, P3, P3, P3], n: P3, shade: number, grain: Grain, shift = 0, glow = 0) {
    const [a, b, c, d] = ps.map((p): Corner => ({ p, n, shade, glow }))
    this.grid([[a, b], [d, c]], grain, shift)
  }

  /** A ready geometry (a rounded block), in one shade. */
  add(g: THREE.BufferGeometry, shade: number, grain: Grain, shift = 0) {
    const { position, normal } = g.attributes
    const from = this.pos.length / 3
    for (let i = 0; i < position.count; i++)
      this.corner({ p: [position.getX(i), position.getY(i), position.getZ(i)], n: [normal.getX(i), normal.getY(i), normal.getZ(i)], shade }, grain, shift)
    for (let i = 0; i < (g.index?.count ?? position.count); i++) this.index.push(from + (g.index ? g.index.getX(i) : i))
    g.dispose()
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.glow, 1))
    g.setIndex(this.index)
    return g
  }
}

/** A point of a moulding's outline: how far out it is in front and at the sides, its height, and where it faces (out, up). */
interface Outline {
  out: number
  side: number
  y: number
  no: number
  nu: number
}

/** A moulding with rounded edges, from `y0` to `y1`; `top` / `foot` round (or square) each edge. */
function rounded(y0: number, y1: number, out: number, side: number, r: { top: number; foot: number }, steps: number): Outline[] {
  const list: Outline[] = []
  const arc = (cy: number, radius: number, from: number, to: number) => {
    for (let i = 0; i <= steps; i++) {
      const a = from + ((to - from) * i) / steps
      list.push({ out: out - radius + radius * Math.cos(a), side: side - radius + radius * Math.cos(a), y: cy + radius * Math.sin(a), no: Math.cos(a), nu: Math.sin(a) })
    }
  }
  if (r.foot) arc(y0 + r.foot, r.foot, -Math.PI / 2, 0)
  else list.push({ out, side, y: y0, no: 1, nu: 0 })
  if (r.top) arc(y1 - r.top, r.top, 0, Math.PI / 2)
  else list.push({ out, side, y: y1, no: 1, nu: 0 })
  return list
}

/** the places along a half where a corner carries the glow */
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

export function bookcaseGeometry(o: CaseShape): THREE.BufferGeometry {
  const { innerWidth: W, rows, post = 0, wood } = o
  const builtIn = post > 0
  const H = caseHeightOf(rows)
  const half = W / 2
  const b = new CaseBuilder(new THREE.Color(o.dreamy ? '#d9c8ff' : '#f3ece4'), new THREE.Color(o.dreamy ? '#b4d4f7' : '#f3ece4'))
  const parts = halves(W, post)
  const round = builtIn ? 3 : 1
  // the light is even along a half and softens at its ends: that needs few corners
  const cols = [0, GLOW_END, 0.5, 1 - GLOW_END, 1]

  /** a moulding's end: on a computer no further than the columns, so plinth and cornice run from side to side of the alcove (D-0166) */
  const endOf = (q: { side: number }) => half + (builtIn ? Math.min(q.side, NICHE.side) : q.side)
  /** a moulding round the front and both sides, up to the wall; `glow` 0–1 on its front */
  const moulding = (line: Outline[], shade: number, glow = 0, shift = 0) => {
    const at = glow ? parts.flatMap(([l, r]) => cols.map((u) => ({ x: l + (r - l) * u, g: edgeGlow(u) * glow }))) : []
    b.grid(
      line.map((q): Corner[] => {
        const n: P3 = [0, q.nu, q.no]
        const end = endOf(q)
        return [{ p: [-end, q.y, FRONT + q.out], n, shade, glow: 0 }, ...at.map((c): Corner => ({ p: [c.x, q.y, FRONT + q.out], n, shade, glow: c.g })), { p: [end, q.y, FRONT + q.out], n, shade, glow: 0 }]
      }),
      'x',
      shift,
    )
    for (const s of [-1, 1])
      b.grid(line.map((q): Corner[] => [FRONT + q.out, WALL].map((z) => ({ p: [s * endOf(q), q.y, z], n: [s * q.no, q.nu, 0], shade }))), 'x', shift)
  }
  /** a flat ledge at height `y`, up or down, from the case's front plane out to a moulding's edge */
  const ledge = (y: number, up: 1 | -1, to: { out: number; side: number }, from: { out: number; side: number }, shade: number) =>
    moulding([{ ...from, y, no: 0, nu: up }, { ...to, y, no: 0, nu: up }], shade)

  // ---- the plinth
  const p = CASE.plinth
  const foot = builtIn ? { out: p.out, side: p.side } : { out: p.out, side: SHELF.side + 0.01 }
  moulding(rounded(0, SHELF.base, foot.out, foot.side, { top: p.r, foot: 0 }, round), 1, 0.6, 1)
  ledge(SHELF.base, 1, { out: foot.out - p.r, side: foot.side - p.r }, { out: 0, side: 0 }, 1)

  // ---- the sides: the panels' inner and outer faces, and the front
  const outer = builtIn ? CASE.pilaster.side : SHELF.side
  const face = FRONT + (builtIn ? CASE.pilaster.out : 0)
  /** an upright inner side at `x`, facing `to`, with the shelf light of every opening on it */
  const lit = (x: number, to: number, shift: number) => {
    // from the plinth to the crown, past the lowest and the top board too: else the wall shows beside their ends
    const at: Array<[number, number]> = [[SHELF.base, 0]]
    for (let row = rows - 1; row >= 0; row--) {
      const [y0, y1] = [rowFloorY(row, rows), rowTopY(row, rows)]
      for (const y of [y0, y1 - GLOW_PEAK, y1]) at.push([y, sideGlow(y1 - y, y1 - y0)])
    }
    at.push([H, 0])
    b.grid(at.map(([y, glow]) => [[BACK, glow], [face, glow * 0.7]].map(([z, g]): Corner => ({ p: [x, y, z], n: [to, 0, 0], shade: 1, glow: g }))), 'y', shift)
  }
  for (const s of [-1, 1]) {
    const [i, e] = [s * half, s * (half + outer)]
    lit(i, -s, 2 + s)
    b.face([[e, 0, WALL], [e, 0, face], [e, H, face], [e, H, WALL]], [s, 0, 0], 1, 'y', 4 + s)
    b.face([[i, SHELF.base, face], [e, SHELF.base, face], [e, H, face], [i, H, face]], [0, 0, 1], 1, 'y', 6 + s)
  }

  // ---- the computer's columns and middle post, each with a half-round between two blocks
  if (builtIn) {
    const { block } = CASE
    for (const s of [-1, 1]) lit((s * post) / 2, s, 9 + s)
    b.face([[-post / 2, SHELF.base, face], [post / 2, SHELF.base, face], [post / 2, H, face], [-post / 2, H, face]], [0, 0, 1], 1, 'y', 11)
    const stands = [
      { x: -half - CASE.columnAt, w: CASE.round.column },
      { x: 0, w: CASE.round.post },
      { x: half + CASE.columnAt, w: CASE.round.column },
    ]
    stands.forEach(({ x, w }, k) => {
      const [a, d] = [w / 2, CASE.round.out - CASE.pilaster.out]
      const ring = steps(8).map((t) => {
        const f = Math.PI * (1 - t)
        const n = new THREE.Vector2(Math.cos(f) / a, Math.sin(f) / d).normalize()
        return { x: x + a * Math.cos(f), z: face + d * Math.sin(f), n: [n.x, 0, n.y] as P3 }
      })
      b.grid([SHELF.base + block.size - 0.004, H - block.size + 0.004].map((y) => ring.map((q): Corner => ({ p: [q.x, y, q.z], n: q.n, shade: 1 }))), 'y', 12 + k)
      for (const y of [SHELF.base + block.size / 2, H - block.size / 2]) {
        const deep = block.out + 0.012
        b.add(new RoundedBoxGeometry(block.size, block.size, deep, 1, block.r).translate(x, y, FRONT + block.out - deep / 2), 1, 'y', 15 + k)
      }
    })
  }

  // ---- the shelves, one board per half, their front edge rounded; board `rows` is the top one
  const r = CASE.edge
  for (let i = 0; i <= rows; i++) {
    const top = i < rows ? rowFloorY(rows - 1 - i, rows) : H
    const foot = top - SHELF.board
    const edge: Array<{ y: number; z: number; ny: number; nz: number }> = []
    for (const [cy, from, to] of [
      [top - r, Math.PI / 2, 0],
      [foot + r, 0, -Math.PI / 2],
    ])
      for (let k = 0; k <= round; k++) {
        const a = from + ((to - from) * k) / round
        edge.push({ y: cy + r * Math.sin(a), z: FRONT - r + r * Math.cos(a), ny: Math.sin(a), nz: Math.cos(a) })
      }
    parts.forEach(([l, e], h) => {
      const shift = i * 3 + h
      b.grid(
        edge.map((q, k) =>
          cols.map((u): Corner => ({
            p: [l + (e - l) * u, q.y, q.z],
            n: [0, q.ny, q.nz],
            shade: wood.trim,
            // full on the front, less towards the top and little underneath
            glow: k === 0 ? (edgeGlow(u) + topGlow(u)) / 2 : k === edge.length - 1 ? edgeGlow(u) * UNDER_GLOW : edgeGlow(u),
          })),
        ),
        'x',
        shift,
      )
      if (i < rows) b.grid([FRONT - r, BACK].map((z) => cols.map((u): Corner => ({ p: [l + (e - l) * u, top, z], n: [0, 1, 0], shade: 1, glow: topGlow(u) }))), 'x', shift)
      b.face([[l, foot, BACK], [e, foot, BACK], [e, foot, FRONT - r], [l, foot, FRONT - r]], [0, -1, 0], 1, 'x', shift, i > 0 ? UNDER_GLOW : 0)
    })
  }

  // over the top board's rounded edge, up to the crown: else a hairline of wall shows there from below
  b.face([[-half, H, FRONT - r], [half, H, FRONT - r], [half, H, FRONT], [-half, H, FRONT]], [0, -1, 0], 0.6, 'x')

  // ---- the back: upright planks with dark grooves between them, one piece per opening
  const planks = builtIn ? 4 : 3
  const z = BACK + 0.01
  parts.forEach(([l, e], h) => {
    const wide = (e - l) / planks
    for (let row = 0; row < rows; row++) {
      const [y0, y1] = [rowFloorY(row, rows), rowTopY(row, rows)]
      const heights = [y1, y1 - GLOW_PEAK, y0]
      const strip = (x0: number, x1: number, shade: number, lit: number, shift: number, between: number[]) =>
        b.grid(
          (lit ? heights : [y1, y0]).map((y) => between.map((t): Corner => {
            const x = x0 + (x1 - x0) * t
            return { p: [x, y, z], n: [0, 0, 1], shade, glow: lit * backGlow((x - l) / (e - l), y1 - y, y1 - y0) }
          })),
          'y',
          shift,
          true,
        )
      for (let k = 0; k < planks; k++) {
        const x0 = l + k * wide
        const groove = k > 0 ? 0.002 : 0
        if (groove) strip(x0 - 0.001, x0 + 0.001, wood.back * 0.45, 0, k, [0, 1])
        strip(x0 + groove / 2, x0 + wide - (k < planks - 1 ? 0.001 : 0), wood.back * plankShade(k + h * planks), 1, 20 + k * 5 + h * 23, [0, ...(k === 0 ? [GLOW_END * planks] : []), ...(k === planks - 1 ? [1 - GLOW_END * planks] : []), 1])
      }
    }
  })

  // ---- the crown
  if (builtIn) cornice(b, moulding, ledge, H, half, wood)
  else lowCrown(b, moulding, ledge, H, half, wood)
  return b.build()
}

type Moulding = (line: Outline[], shade: number, glow?: number, shift?: number) => void
type Ledge = (y: number, up: 1 | -1, to: { out: number; side: number }, from: { out: number; side: number }, shade: number) => void

/** the crown's flat top, on which things stand */
function lid(b: CaseBuilder, y: number, half: number, out: number, side: number) {
  const x = half + side
  b.face([[-x, y, WALL], [x, y, WALL], [x, y, FRONT + out], [-x, y, FRONT + out]], [0, 1, 0], 1, 'x', 30)
}

/** The computer's carved cornice, 0.17 high. */
function cornice(b: CaseBuilder, moulding: Moulding, ledge: Ledge, H: number, half: number, wood: CaseWood) {
  const frieze = { out: 0.012, side: 0.07 }
  const bead = 0.012
  ledge(H, -1, { out: 0.025 - bead, side: 0.085 - bead }, { out: 0, side: 0 }, 1)
  moulding(rounded(H, H + 0.03, 0.025, 0.085, { top: bead, foot: bead }, 3), 1, 1, 31)
  ledge(H + 0.03, 1, { out: 0.025 - bead, side: 0.085 - bead }, frieze, 1)
  moulding([{ ...frieze, y: H + 0.03, no: 1, nu: 0 }, { ...frieze, y: H + 0.115, no: 1, nu: 0 }], wood.groove, 0, 32)
  // a hollow, from the frieze out to the slab
  moulding(
    steps(4).map((t) => {
      const a = (t * Math.PI) / 2
      return { out: 0.012 + 0.023 * (1 - Math.cos(a)), side: 0.07 + 0.015 * (1 - Math.cos(a)), y: H + 0.115 + 0.02 * Math.sin(a), no: Math.cos(a), nu: -Math.sin(a) }
    }),
    1,
    0,
    33,
  )
  const slab = 0.014
  ledge(H + 0.135, -1, { out: 0.055 - slab, side: 0.1 - slab }, { out: 0.035, side: 0.085 }, 1)
  moulding(rounded(H + 0.135, H + 0.17, 0.055, 0.1, { top: slab, foot: slab }, 3), 1, 0, 34)
  lid(b, H + 0.17, half, 0.055 - slab, NICHE.side)

  const z = FRONT + frieze.out
  const y = H + 0.0725
  for (const x of leafSpots(half + frieze.side, true)) leaves(b, x, y - 0.004, z, 1, wood.trim * CARVED.leaves, true)
  openBook(b, y, z, wood.trim)
  for (const s of [-1, 1]) scroll(b, s, y, z, wood.trim)
}

/** The phone's crown: rounded mouldings and one row of small leaves in the same 0.08 as before. */
function lowCrown(b: CaseBuilder, moulding: Moulding, ledge: Ledge, H: number, half: number, wood: CaseWood) {
  const frieze = { out: 0.012, side: 0.05 }
  ledge(H, -1, { out: 0.02, side: 0.055 }, { out: 0, side: 0 }, 1)
  moulding(rounded(H, H + 0.012, 0.025, 0.06, { top: 0.005, foot: 0.005 }, 1), 1, 1, 31)
  ledge(H + 0.012, 1, { out: 0.02, side: 0.055 }, frieze, 1)
  moulding([{ ...frieze, y: H + 0.012, no: 1, nu: 0 }, { ...frieze, y: H + 0.056, no: 1, nu: 0 }], wood.groove, 0, 32)
  const slab = 0.01
  ledge(H + 0.056, -1, { out: 0.055 - slab, side: 0.09 - slab }, frieze, 1)
  moulding(rounded(H + 0.056, H + 0.08, 0.055, 0.09, { top: slab, foot: slab }, 2), 1, 0, 34)
  lid(b, H + 0.08, half, 0.055 - slab, 0.09 - slab)
  for (const x of leafSpots(half + frieze.side, false)) leaves(b, x, H + 0.031, FRONT + frieze.out, 0.8, wood.trim, false)
}

/** Two leaves and a berry in low relief: half shapes, without backs. */
function leaves(b: CaseBuilder, x: number, y: number, z: number, k: number, shade: number, berry: boolean) {
  const [length, wide, high] = [0.034 * k, 0.0078 * k, 0.0085 * k]
  for (const s of [-1, 1]) {
    const turn = 0.34
    const [dx, dy] = [s * Math.cos(turn), Math.sin(turn)]
    b.grid(
      steps(4).map((t) => {
        // full near its stem, pointed at its end
        const w = wide * Math.sin(Math.PI * t ** 0.8)
        const along = 0.003 * k + t * length
        return [-1, 0, 1].map((e): Corner => ({
          p: [x + dx * along - dy * e * w, y - 0.004 * k + dy * along + dx * e * w, e ? z : z + high * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))],
          n: new THREE.Vector3(-dy * e * 0.8, dx * e * 0.8, 0.6).normalize().toArray() as P3,
          shade,
        }))
      }),
      'x',
      40,
    )
  }
  if (!berry) return
  const R = 0.0062 * k
  b.grid(
    steps(2).map((t) => {
      const a = (t * Math.PI) / 2
      return steps(8).map((u): Corner => {
        const f = u * Math.PI * 2
        const n: P3 = [Math.sin(a) * Math.cos(f), Math.sin(a) * Math.sin(f), Math.cos(a)]
        return { p: [x + R * n[0], y + 0.0045 * k + R * n[1], z + R * 1.3 * n[2]], n, shade }
      })
    }),
    'x',
    41,
  )
}

/** The open book in the middle of the frieze. */
function openBook(b: CaseBuilder, y: number, z: number, shade: number) {
  const [w, h] = [0.027, 0.021]
  // its cover, a rim round the pages
  b.grid([-1, 1].map((v) => [-1, 1].map((u): Corner => ({ p: [u * (w + 0.003), y + v * (h + 0.003) - 0.001, z + 0.0025], n: [0, 0, 1], shade: shade * 0.8 }))), 'x', 42)
  const page = [
    [0, 0.0045],
    [0.2, 0.0095],
    [0.5, 0.0115],
    [1, 0.0075],
  ]
  for (const s of [-1, 1]) {
    const at = (v: number): Corner[] =>
      page.map(([t, up], i) => {
        const [a, c] = [page[Math.max(0, i - 1)], page[Math.min(page.length - 1, i + 1)]]
        const n = new THREE.Vector2(-(c[1] - a[1]), (c[0] - a[0]) * w).normalize()
        return { p: [s * t * w, y + v * h, z + up], n: [s * n.x, 0, n.y], shade: shade * CARVED.pages }
      })
    b.grid([at(1), at(-1)], 'y', 43)
    // the page block's edges
    for (const v of [-1, 1]) b.grid([z, null].map((flat) => at(v).map((c): Corner => ({ p: [c.p[0], c.p[1], flat ?? c.p[2]], n: [0, v, 0], shade: shade * 0.9 }))), 'x', 44)
    b.face([[s * w, y - h, z], [s * w, y - h, z + 0.0075], [s * w, y + h, z + 0.0075], [s * w, y + h, z]], [s, 0, 0], shade * 0.9, 'y', 45)
  }
}

/** A scroll beside the book: from under it outwards, and curling in on itself. */
function scroll(b: CaseBuilder, s: number, y: number, z: number, shade: number) {
  const centre = { x: 0.0565, y: 0.001 }
  const path: Array<[number, number, number]> = [[0.024, -0.0275, 0.0024], [0.04, -0.0265, 0.0034]]
  const turns = 1.65
  const n = 24
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = -Math.PI / 2 + t * turns * Math.PI * 2
    const R = 0.0235 * (1 - t) ** 0.8 + 0.0035
    path.push([centre.x + R * Math.cos(a), centre.y + R * Math.sin(a), 0.0038 - 0.0008 * t])
  }
  b.grid(
    path.map(([px, py, R], i) => {
      const [ax, ay] = path[Math.max(0, i - 1)]
      const [cx, cy] = path[Math.min(path.length - 1, i + 1)]
      const side = new THREE.Vector2(-(cy - ay), cx - ax).normalize()
      return steps(4).map((t): Corner => {
        const f = Math.PI * t
        const [c, up] = [Math.cos(f), Math.sin(f)]
        return { p: [s * (px + side.x * R * c), y + py + side.y * R * c, z + 0.0075 * up], n: [s * side.x * c, side.y * c, up], shade }
      })
    }),
    'x',
    46,
  )
}
