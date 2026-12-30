import * as THREE from 'three'
import type { BookShape, WearTier } from '#/lib/bookLooks'
import type { BookDims } from '#/lib/shelfLayout'
import { BODY_WEAR, PANEL_PROUD, PAPER_U, bodySizes } from '#/lib/bookBuild'
import type { BodySizes } from '#/lib/bookBuild'
import { CLOTH_REPEAT } from './textures'

/**
 * The bodies of the paper books (D-0158), built point by point: a soft book in a card cover, or a
 * stiff one with boards, grooves and a raised spine panel, with rough or worn pages, a head band and
 * a ribbon. Local frame: front cover +z, spine −x, fore-edge +x, top +y.
 *
 * Every corner's texture coordinates are worked out from where that corner ends up (`u` from z, `v`
 * from y on the spine), never set beforehand: moving corners without their coordinates once smeared
 * every title (21 December 2026, #381).
 */

/** Everything besides its size that gives a book its body. */
export interface BodyLook {
  shape: BookShape
  tier: WearTier
  /** rough-cut pages */
  rough: boolean
  /** the colour of its head band and ribbon (RIBBONS); none for a soft book */
  colour?: 0 | 1 | 2
  /** the ribbon's tail hangs out */
  tail: boolean
}
export const plainLook = (shape: BookShape = 'hardcover', tier: WearTier = 'new'): BodyLook => ({ shape, tier, rough: false, tail: false })

type P3 = [number, number, number]
type P2 = [number, number]

/** Collects corners and triangles in numbered groups; corners shared within a grid are shaded smoothly. */
class Pieces {
  private pos: number[] = []
  private uv: number[] = []
  private index = new Map<number, number[]>()
  point(p: P3, t: P2) {
    this.pos.push(...p)
    this.uv.push(...t)
    return this.pos.length / 3 - 1
  }
  tri(group: number, a: number, b: number, c: number) {
    const list = this.index.get(group) ?? []
    list.push(a, b, c)
    this.index.set(group, list)
  }
  /** A grid of corners; `flip` turns it over. Cells without a size are left out. */
  grid(group: number, rows: P3[][], uv: (p: P3, i: number, j: number) => P2, flip = false) {
    const at = rows.map((row, i) => row.map((p, j) => this.point(p, uv(p, i, j))))
    const same = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-9
    for (let i = 0; i + 1 < rows.length; i++)
      for (let j = 0; j + 1 < rows[i].length; j++) {
        const [a, b, c, d] = [at[i][j], at[i][j + 1], at[i + 1][j + 1], at[i + 1][j]]
        const [pa, pb, pc, pd] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
        if (!same(pa, pb) && !same(pb, pc) && !same(pa, pc)) flip ? this.tri(group, a, c, b) : this.tri(group, a, b, c)
        if (!same(pa, pc) && !same(pc, pd) && !same(pa, pd)) flip ? this.tri(group, a, d, c) : this.tri(group, a, c, d)
      }
  }
  /** One flat side: four corners counter-clockwise as seen from outside. */
  quad(group: number, a: P3, b: P3, c: P3, d: P3, uv: (p: P3) => P2) {
    this.grid(group, [[a, b], [d, c]], uv)
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const all: number[] = []
    for (const [group, list] of [...this.index].sort((a, b) => a[0] - b[0])) {
      g.addGroup(all.length, list.length, group)
      all.push(...list)
    }
    g.setIndex(all)
    g.computeVertexNormals()
    return g
  }
}

/** A small seeded row of numbers from 0 to 1, so the same book is uneven in the same way every time. */
function row(seed: number) {
  let s = (Math.imul(Math.round(seed), 2654435761) ^ 0x9e3779b9) >>> 0
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296
  }
}

const sorted = (list: number[]) => [...list].sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1] > 1e-7)
/** (Array.toReversed is too new for some phones.) */
const backwards = <T,>(list: readonly T[]) => [...list].reverse()
const spread = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

/**
 * Where on the spine picture the boards take their colour on the shelf: the plain cloth in the
 * middle of the spine, between the language tag and the first label (7.5 % from the top).
 */
export const CLOTH: P2 = [0.5, 0.925]
const cloth = (): P2 => CLOTH
/** The cloth tile at world scale, on the side the piece shows, so it is one size everywhere (T-0227). */
const tile = (axis: 'x' | 'y' | 'z') => ([x, y, z]: P3): P2 => (axis === 'x' ? [z * CLOTH_REPEAT, y * CLOTH_REPEAT] : axis === 'y' ? [x * CLOTH_REPEAT, z * CLOTH_REPEAT] : [x * CLOTH_REPEAT, y * CLOTH_REPEAT])

/** How detailed a piece is: a phone's shelf, a computer's shelf, or the book in her hand. */
export type Detail = 'phone' | 'computer' | 'hand'

/** How much lower the spine's end lies at `z`: its outer corners round off with wear. */
function cornerDrop(z: number, s: BodySizes) {
  const over = Math.abs(z) - (s.spineT / 2 - s.corner)
  return over <= 0 || s.corner <= 0 ? 0 : s.corner - Math.sqrt(Math.max(0, s.corner ** 2 - over ** 2))
}

/**
 * From three reads the rounding shows, and the covers and pages behind the spine come down with it:
 * all of it where they meet the spine, easing out over this much of the cover. Otherwise their square
 * corner, in the same colour, would fill the spine's round one again.
 */
export const isWorn = (s: BodySizes) => s.corner > 0.002
const easeOut = (dims: BookDims) => Math.min(0.06, dims.w * 0.35)

/** How far the spine's front lies outside (+) or inside (−) the book's own size at `z`. */
function spineRelief(z: number, s: BodySizes) {
  if (!s.boards) return s.bow * (1 - ((2 * z) / s.spineT) ** 2)
  const a = Math.abs(z)
  const outer = s.spineT / 2 - s.edge
  const inner = outer - s.groove
  const slope = Math.min(0.0006, s.groove * 0.25)
  if (a >= outer) return 0
  if (a > outer - slope) return (-s.grooveDepth * (outer - a)) / slope
  if (a >= inner + slope) return -s.grooveDepth
  if (a > inner) return -s.grooveDepth + ((s.grooveDepth + PANEL_PROUD) * (inner + slope - a)) / slope
  return PANEL_PROUD
}

/** The spine: group `face` its painted front, group `rest` its ends and sides. */
function addSpine(m: Pieces, dims: BookDims, s: BodySizes, detail: Detail, face: number, rest: number, restUv: (axis: 'x' | 'y' | 'z') => (p: P3) => P2) {
  const half = s.spineT / 2
  const x0 = -dims.w / 2
  const top = dims.h / 2
  const zs = [...spread(-half, half, s.boards ? 1 : detail === 'phone' ? 4 : 10)]
  const mirror = (z: number) => zs.push(z, -z)
  if (s.boards) {
    const outer = half - s.edge
    const inner = outer - s.groove
    const slope = Math.min(0.0006, s.groove * 0.25)
    for (const z of [outer, outer - slope, inner + slope, inner]) mirror(z)
  }
  if (s.corner > 0) for (const k of detail === 'phone' ? [1, 0.35] : [1, 0.6, 0.3, 0.1]) mirror(half - s.corner * k)
  const cols = sorted(zs)
  // a softly rounded end: the last hair of the spine turns in (not worth its triangles on a phone)
  const bevel = detail === 'phone' ? 0 : Math.min(0.0012, dims.h * 0.004)
  const line = (end: number, down: number, inwards: number): P3[] => cols.map((z) => [x0 - spineRelief(z, s) + inwards, end * (top - cornerDrop(z, s) - down), z])
  const ends = bevel ? [[0, bevel * 0.6], [bevel, 0]] : [[0, 0]]
  const rows = [...ends.map(([d, i]) => line(1, d, i)), ...backwards(ends).map(([d, i]) => line(-1, d, i))]
  m.grid(face, rows, ([, y, z]) => [(z + half) / s.spineT, (y + top) / dims.h], true)
  // its ends, back to the inside of the cover: a worn corner stays round, a barely rounded one is level with the cover again
  const back = x0 + s.board
  const worn = isWorn(s)
  const behind = (end: number): P3[] => cols.map((z) => [back, end * (top - (worn ? cornerDrop(z, s) : 0)), z])
  for (const end of [1, -1]) m.grid(rest, [line(end, 0, bevel * 0.6), behind(end)], restUv('y'), end < 0)
  // its two sides, and its inside, which shows above the sunken pages
  const low = top - cornerDrop(half, s)
  const lowBack = worn ? low : top
  for (const k of [1, -1]) m.grid(rest, [[[x0, low, k * half], [back, lowBack, k * half]], [[x0, -low, k * half], [back, -lowBack, k * half]]], restUv('z'), k > 0)
  m.grid(rest, worn ? [behind(1), behind(-1)] : [[[back, top, -half], [back, top, half]], [[back, -top, -half], [back, -top, half]]], restUv('x'))
}

/** The free front corner (bottom, fore-edge) of a soft cover curls out a little, in the hand only. */
export const CURL = { front: 0.006, back: 0.003 }
function curl(x: number, y: number, dims: BookDims, by: number) {
  if (!by) return 0
  const reach = dims.w * 0.45
  const k = Math.max(0, 1 - Math.hypot(dims.w / 2 - x, y + dims.h / 2) / reach)
  return by * k * k
}

/** The hinge down a stiff cover's front, from the spine: where it starts and how wide it is. */
export const HINGE = { from: 0.01, w: 0.006, depth: 0.0012 }

interface BoardAt {
  /** +1 the front cover, −1 the back */
  side: 1 | -1
  /** where it starts: behind the spine, or at the book's own edge (a sheet over the whole cover) */
  x0: number
  curlBy: number
}

/** The grid of a cover's outside: its lines along and up, with extra ones where it bends. */
function coverLines(dims: BookDims, s: BodySizes, detail: Detail, x0: number) {
  const x1 = dims.w / 2
  const y1 = dims.h / 2
  const c = s.corner
  const round = c > 0 ? (detail === 'phone' ? [1, 0] : [1, 0.4, 0]) : [0]
  // a sheet over the whole front, spine and all, follows the spine's rounded end
  const lowered = c > 0 && x0 < -dims.w / 2 + 1e-9 ? [x0 + s.board] : []
  // and a worn cover comes down to it
  if (isWorn(s)) lowered.push(-dims.w / 2 + s.board + easeOut(dims))
  const hand = detail === 'hand'
  const hinge = hand && s.boards ? [0, 0.3, 0.7, 1].map((k) => -dims.w / 2 + HINGE.from + HINGE.w * k) : []
  const xs = sorted([x0, ...lowered, ...hinge, ...(hand ? spread(x0 + 0.03, x1 - c, 7) : []), ...round.map((k) => x1 - c * k)])
  const up = round.map((k) => y1 - c * k)
  const ys = sorted([...up, ...up.map((y) => -y), ...(hand ? spread(-y1 + c, y1 - c, 9) : [])])
  return { xs, ys }
}

/** A corner of a cover's outline at grid line (x, y), drawn in by `inset`: rounded at the fore-edge, and at the spine's end for a worn cover (at its thickness `z`) or a sheet over the whole front. */
function coverPoint(x: number, y: number, dims: BookDims, s: BodySizes, x0: number, inset: number, z: number): P2 {
  const x1 = dims.w / 2
  const y1 = dims.h / 2
  const c = s.corner
  const up = Math.sign(y) || 1
  let ay = Math.abs(y)
  const dx = x - (x1 - c)
  const dy = ay - (y1 - c)
  if (c > 0 && dx > 0 && dy > 0) {
    // the square corner of the grid, pressed onto a quarter circle
    const k = (Math.max(dx, dy) / Math.hypot(dx, dy)) * ((c - inset) / c)
    return [x1 - c + dx * k, up * (y1 - c + dy * k)]
  }
  if (isWorn(s)) ay = Math.min(ay, y1 - cornerDrop(z, s) * THREE.MathUtils.clamp(1 - (x + x1 - s.board) / easeOut(dims), 0, 1))
  else if (ay > y1 - 1e-9 && c > 0 && x0 < -x1 + 1e-9 && x < x0 + s.board) ay -= c * (1 - (x - x0) / s.board)
  return [Math.min(x, x1 - inset), up * Math.min(ay, y1 - inset)]
}

/** A cover: group `face` its outside, group `rest` its edge and its inside. */
function addBoard(m: Pieces, dims: BookDims, s: BodySizes, detail: Detail, at: BoardAt, face: number, rest: number, faceUv: (p: P3) => P2, restUv: (axis: 'x' | 'y' | 'z') => (p: P3) => P2) {
  const { side, x0, curlBy } = at
  const { xs, ys } = coverLines(dims, s, detail, x0)
  const out = s.spineT / 2
  const bevel = detail === 'phone' || !s.boards ? 0 : Math.min(s.board * 0.3, s.corner * 0.9)
  const hinge = (x: number) => {
    if (detail !== 'hand' || !s.boards || side < 0) return 0
    const k = (x + dims.w / 2 - HINGE.from) / HINGE.w
    return k <= 0 || k >= 1 ? 0 : HINGE.depth * Math.min(1, k / 0.3, (1 - k) / 0.3)
  }
  const place = (x: number, y: number, inset: number, z: number): P3 => {
    const [px, py] = coverPoint(x, y, dims, s, x0, inset, z)
    return [px, py, side * (z + curl(px, py, dims, curlBy))]
  }
  const grid = (z: number, dip: boolean) => ys.map((y) => xs.map((x) => place(x, y, bevel, z - (dip ? hinge(x) : 0))))
  m.grid(face, grid(out, true), faceUv, side < 0)
  // the inside, which shows past the pages: a soft cover's too, where they are cut or worn short
  m.grid(rest, grid(out - s.board, false), restUv('z'), side > 0)
  // round the edge: along the top, down the fore-edge, back along the bottom
  const [nx, ny] = [xs.length - 1, ys.length - 1]
  const rim: P2[] = [...xs.map((x): P2 => [x, ys[ny]]), ...backwards(ys.slice(0, ny)).map((y): P2 => [xs[nx], y]), ...backwards(xs.slice(0, nx)).map((x): P2 => [x, ys[0]])]
  const rings: P2[] = bevel ? [[bevel, out], [0, out - bevel], [0, out - s.board + bevel], [bevel, out - s.board]] : [[0, out], [0, out - s.board]]
  m.grid(rest, rings.map(([inset, z]) => rim.map(([x, y]) => place(x, y, inset, z))), restUv('y'), side < 0)
}

/** The pages: their fore-edge, top and bottom, in groups of pages cut a little unevenly. */
function addPages(m: Pieces, dims: BookDims, s: BodySizes, detail: Detail, look: BodyLook, fore: number, ends: number, foreUv: (u: number, v: number) => P2) {
  const lift = BODY_WEAR[look.tier].lift
  const zp = s.spineT / 2 - s.board
  const x0 = -dims.w / 2 + s.board
  const x1 = dims.w / 2 - s.over
  const y1 = dims.h / 2 - s.over
  const n = look.rough ? (detail === 'phone' ? 8 : 24) : lift ? (detail === 'phone' ? 5 : 12) : 1
  const rnd = row(dims.t * 1e6 + dims.h * 1e5)
  // uneven groups of pages, each cut (or worn) a hair shorter than the longest
  const share = Array.from({ length: n }, () => 0.5 + rnd())
  const total = share.reduce((a, b) => a + b, 0)
  let z = -zp
  const groups = share.map((w) => {
    const from = z
    z += (w / total) * 2 * zp
    return { from, to: z, short: look.rough ? rnd() * 0.0025 : 0, low: (look.rough ? rnd() * 0.0015 : 0) + (lift ? rnd() * lift : 0) }
  })
  groups[n - 1].to = zp
  const across = (v: number) => (v + zp) / (2 * zp)
  const topUv = ([x, , pz]: P3): P2 => [((x - x0) / (x1 - x0)) * PAPER_U, across(pz)]
  const sideUv = ([, y, pz]: P3): P2 => foreUv(across(pz), (y + y1) / (2 * y1))
  // at a worn spine the outermost pages come down with its rounded corner
  const down = (pz: number) => (isWorn(s) ? cornerDrop(pz, s) : 0)
  groups.forEach((g, i) => {
    const gx = x1 - g.short
    const gy = y1 - g.low
    m.quad(ends, [x0, gy - down(g.to), g.to], [gx, gy, g.to], [gx, gy, g.from], [x0, gy - down(g.from), g.from], topUv)
    m.quad(ends, [x0, down(g.from) - y1, g.from], [gx, -y1, g.from], [gx, -y1, g.to], [x0, down(g.to) - y1, g.to], topUv)
    m.quad(fore, [gx, -y1, g.to], [gx, -y1, g.from], [gx, gy, g.from], [gx, gy, g.to], sideUv)
    const next = groups[i + 1]
    if (!next) return
    // the step to the next group: a sliver of its side along the top and down the fore-edge
    const nx = x1 - next.short
    const nyy = y1 - next.low
    const [lo, hi] = [Math.min(gy, nyy), Math.max(gy, nyy)]
    if (hi - lo > 1e-6) {
      const a: P3[] = [[x0, lo - down(g.to), g.to], [Math.min(gx, nx), lo, g.to], [Math.min(gx, nx), hi, g.to], [x0, hi - down(g.to), g.to]]
      gy > nyy ? m.quad(ends, a[0], a[1], a[2], a[3], topUv) : m.quad(ends, a[1], a[0], a[3], a[2], topUv)
    }
    const [near, far] = [Math.min(gx, nx), Math.max(gx, nx)]
    if (far - near > 1e-6) {
      // as high as the group that sticks out, or the corner between the two steps stays open
      const up = gx > nx ? gy : nyy
      const b: P3[] = [[near, -y1, g.to], [far, -y1, g.to], [far, up, g.to], [near, up, g.to]]
      gx > nx ? m.quad(fore, b[0], b[1], b[2], b[3], sideUv) : m.quad(fore, b[1], b[0], b[3], b[2], sideUv)
    }
  })
  // in the hand a soft cover's corner curls away from the pages: their first and last leaf show there
  if (detail === 'hand' && !s.boards)
    for (const k of [1, -1]) {
      const { short, low } = groups[k > 0 ? n - 1 : 0]
      const d = down(zp)
      m.grid(ends, [[[x0, d - y1, k * zp], [x1 - short, -y1, k * zp]], [[x0, y1 - low - d, k * zp], [x1 - short, y1 - low, k * zp]]], topUv, k < 0)
    }
  // the head band: a thin bar in the ribbon's colours where the pages meet the spine
  if (look.colour !== undefined) {
    const band = ribbonUv(look.colour)
    const [bx, by] = [x0 + 0.003, y1 + 0.0012]
    m.quad(ends, [x0, by, zp], [bx, by, zp], [bx, by, -zp], [x0, by, -zp], () => band(0.25))
    m.quad(ends, [bx, y1 - 0.002, zp], [bx, y1 - 0.002, -zp], [bx, by, -zp], [bx, by, zp], () => band(0.1))
  }
}

/** A ribbon's place in the paper picture's strip, `across` 0 to 1 from one woven edge to the other. */
const ribbonUv = (colour: 0 | 1 | 2) => (across: number): P2 => [PAPER_U + (1 - PAPER_U) * (0.08 + 0.84 * across), 1 - (colour + 0.5) / 3]

/**
 * The ribbon marker, thin and soft: on the shelf it slips out from under the foot of the spine, bends
 * over the edge of the board and hangs in front of it; in the hand it hangs from the foot of the
 * pages. It swings a little to one side and ends in a small fork.
 */
export const RIBBON = { w: 0.005, hang: 0.025, out: 0.036, beside: 0.22 }
function addRibbon(m: Pieces, dims: BookDims, s: BodySizes, detail: Detail, colour: 0 | 1 | 2, group: number) {
  const hand = detail === 'hand'
  const foot = -dims.h / 2
  const uv = ribbonUv(colour)
  // its middle line: how far out of the spine (shelf) or along the cover (hand), and how high
  const path = new THREE.CatmullRomCurve3(
    hand
      ? [new THREE.Vector3(0, 0.012, 0), new THREE.Vector3(0.0004, 0, 0.0006), new THREE.Vector3(0.0022, -0.014, 0.0016), new THREE.Vector3(0.0012, -0.028, 0.0004), new THREE.Vector3(0.003, -0.04, -0.001)]
      : [new THREE.Vector3(-0.004, 0.0007, 0), new THREE.Vector3(0.014, 0.0014, 0.0002), new THREE.Vector3(0.0275, 0.0008, 0.0006), new THREE.Vector3(RIBBON.out - 0.0004, -0.0055, 0.0012), new THREE.Vector3(RIBBON.out, -0.014, 0.0004), new THREE.Vector3(RIBBON.out - 0.0012, -RIBBON.hang, -0.001)],
    false,
    'centripetal',
  )
  const n = detail === 'phone' ? 5 : 10
  const side = Math.min(RIBBON.beside * s.spineT, s.spineT / 2 - RIBBON.w)
  const half = RIBBON.w / 2
  const at = (p: THREE.Vector3, across: number): P3 =>
    hand ? [-dims.w / 2 + 0.024 + p.x + across * half, foot + p.y, p.z] : [-dims.w / 2 - p.x, foot + p.y, side + p.z + across * half]
  const line = path.getPoints(n).map((p, i): [P3, P3, P3] => {
    // the last bit is cut in a fork: its middle stays higher
    const notch = i === n ? half * 1.3 : 0
    const mid = at(p, 0)
    return [at(p, -1), [mid[0], mid[1] + notch, mid[2]], at(p, 1)]
  })
  const strip = (flip: boolean) => m.grid(group, line, (_, __, j) => uv(j / 2), flip)
  strip(!hand)
  // in the hand it is seen from both sides
  if (hand) strip(true)
}

/** At five reads the covers open a little towards the fore-edge, and the pages fan with them. */
function fanOut(g: THREE.BufferGeometry, dims: BookDims, s: BodySizes) {
  if (!s.fan) return g
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const share = THREE.MathUtils.clamp(pos.getX(i) / dims.w + 0.5, 0, 1)
    pos.setZ(i, pos.getZ(i) * (1 + (2 * s.fan * share * share) / s.spineT))
  }
  return g
}

/**
 * A paper book on the shelf as ONE geometry with two groups (D-0158 §4): first everything of paper
 * (the pages, the head band and the ribbon, whose colours lie in a strip of the paper's picture),
 * then the cover (the spine with its picture and the two covers in its plain cloth).
 */
export function shelfPiece(dims: BookDims, look: BodyLook, lite = false): THREE.BufferGeometry {
  const s = bodySizes(dims, look.shape, look.tier)
  const detail: Detail = lite ? 'phone' : 'computer'
  const m = new Pieces()
  // on the shelf every paper side shares the top's picture, whose lines run across its v: standing upright on the fore-edge too
  addPages(m, dims, s, detail, look, 0, 0, (across, up) => [up * PAPER_U, across])
  if (look.tail && look.colour !== undefined) addRibbon(m, dims, s, detail, look.colour, 0)
  addSpine(m, dims, s, detail, 1, 1, () => cloth)
  for (const side of [1, -1] as const) addBoard(m, dims, s, detail, { side, x0: -dims.w / 2 + s.board, curlBy: 0 }, 1, 1, cloth, () => cloth)
  return fanOut(m.build(), dims, s)
}

/**
 * The separate parts of a book in her hand, with everything the computer's shelf piece has and a
 * little more: the hinge down a stiff cover, a soft cover's curled corner, and the ribbon hanging
 * under it. Groups: pages 0 the fore-edge, 1 the ends and the ribbon; the others 0 the cloth, 1 the
 * painted side. `sheet` lies over the whole front, following its bends (wear, shade).
 */
export function handParts(dims: BookDims, look: BodyLook) {
  const s = bodySizes(dims, look.shape, look.tier)
  const x0 = -dims.w / 2 + s.board
  const pages = new Pieces()
  addPages(pages, dims, s, 'hand', look, 0, 1, (across, up) => [across, up])
  if (look.tail && look.colour !== undefined) addRibbon(pages, dims, s, 'hand', look.colour, 1)
  const cover = (side: 1 | -1) => {
    const m = new Pieces()
    const u = (x: number) => (x - x0) / (dims.w / 2 - x0)
    addBoard(m, dims, s, 'hand', { side, x0, curlBy: s.boards ? 0 : side > 0 ? CURL.front : CURL.back }, 1, 0, ([x, y]) => [side > 0 ? u(x) : 1 - u(x), y / dims.h + 0.5], tile)
    return fanOut(m.build(), dims, s)
  }
  const spine = new Pieces()
  addSpine(spine, dims, s, 'hand', 1, 0, tile)
  return { pages: fanOut(pages.build(), dims, s), front: cover(1), back: cover(-1), spine: fanOut(spine.build(), dims, s) }
}

/**
 * The front cover as one thin sheet with the book's own rounded corners: the picture of a face-out
 * book on the shelf, and in the hand (`hand`) what lies over the cover, bending with it.
 */
export function coverSheet(dims: BookDims, look: BodyLook, hand = false): THREE.BufferGeometry {
  const s = bodySizes(dims, look.shape, look.tier)
  const x0 = -dims.w / 2
  const { xs, ys } = coverLines(dims, s, hand ? 'hand' : 'computer', x0)
  const m = new Pieces()
  const curlBy = hand && !s.boards ? CURL.front : 0
  const rows = ys.map((y) => xs.map((x): P3 => {
    const [px, py] = coverPoint(x, y, dims, s, x0, 0, s.spineT / 2)
    return [px, py, s.spineT / 2 + curl(px, py, dims, curlBy)]
  }))
  m.grid(0, rows, ([x, y]) => [x / dims.w + 0.5, y / dims.h + 0.5])
  const g = fanOut(m.build(), dims, s)
  g.clearGroups()
  return g
}

/** Books of the same body share one shelf piece; it is freed when the last of them lets go of it. */
const pieces = new Map<string, { geometry: THREE.BufferGeometry; users: number }>()
export function takeShelfPiece(dims: BookDims, look: BodyLook, lite = false) {
  const key = [...[dims.w, dims.h, dims.t].map((v) => Math.round(v * 1e4)), look.shape, look.tier, look.rough ? 'rough' : '', look.colour ?? '', look.tail ? 'tail' : '', lite ? 'lite' : ''].join(':')
  let entry = pieces.get(key)
  if (!entry) {
    entry = { geometry: shelfPiece(dims, look, lite), users: 0 }
    pieces.set(key, entry)
  }
  entry.users++
  const e = entry
  let released = false
  return {
    geometry: e.geometry,
    release: () => {
      if (released) return
      released = true
      if (--e.users > 0) return
      e.geometry.dispose()
      pieces.delete(key)
    },
  }
}
