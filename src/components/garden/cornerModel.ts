import * as THREE from 'three'
import type { YearCorner, ReadingTree, SeriesPond, BenchThings } from '#/lib/garden/corner'
import type { CornerPlaces } from '#/lib/garden/cornerView'
import type { GardenDay, Treasure, Visitor } from '#/lib/garden/gardenDay'
import type { DayPlaces } from '#/lib/garden/dayView'
import { gardenMaterial, mergeParts } from './plantModel'

/**
 * The reading corner in the 3D garden (Garden part 1): the year's reading tree, the series pond
 * and the reading bench with her things, all merged into ONE mesh (one draw call), the Christmas
 * lights as one small set of points, and her dog lying by the bench as one more small mesh — so
 * the corner costs at most three draw calls and well under a thousand triangles, inside D-0051's
 * budget next to a full year of stones and a full orchestra.
 *
 * Low-poly on purpose: flat-shaded icosahedra for the canopy, a single triangle per book-leaf,
 * boxes without the faces the camera never sees.
 */

interface Part {
  geometry: THREE.BufferGeometry
  colour: string
  matrix: THREE.Matrix4
}

const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))

const flat = <G extends THREE.BufferGeometry>(g: G): THREE.BufferGeometry => {
  const out = g.index ? g.toNonIndexed() : g
  if (out.attributes.uv) out.deleteAttribute('uv')
  return out
}

/** The faces of a unit box: +x, -x, top, bottom, front (+z), back (-z). */
export type BoxFace = 'px' | 'nx' | 'top' | 'bottom' | 'front' | 'back'
const FACE_ORDER: BoxFace[] = ['px', 'nx', 'top', 'bottom', 'front', 'back']
const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()

/**
 * A unit box without the faces the garden's camera never sees (a seat's underside, a leg's ends):
 * two triangles saved per face left out.
 */
export function openBox(skip: readonly BoxFace[]): THREE.BufferGeometry {
  const keep = FACE_ORDER.map((f, i) => (skip.includes(f) ? -1 : i)).filter((i) => i >= 0)
  const pos = BOX.attributes.position as THREE.BufferAttribute
  const nor = BOX.attributes.normal as THREE.BufferAttribute
  const p: number[] = []
  const n: number[] = []
  for (const face of keep)
    for (let v = face * 6; v < face * 6 + 6; v++) {
      p.push(pos.getX(v), pos.getY(v), pos.getZ(v))
      n.push(nor.getX(v), nor.getY(v), nor.getZ(v))
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  return g
}

const SEAT = openBox(['bottom'])
const LEG = openBox(['top', 'bottom'])
const BLOB = flat(new THREE.IcosahedronGeometry(1, 0))
const TRUNK = flat(new THREE.CylinderGeometry(0.6, 1, 1, 5, 1, true))
const TWIG = flat(new THREE.CylinderGeometry(0.6, 1, 1, 4, 1, true))
const BIT = flat(new THREE.OctahedronGeometry(1, 0))
const CAP = flat(new THREE.CylinderGeometry(1, 0.92, 1, 6, 1, false))
/** One triangle, facing +z, about a unit across: a book-leaf. */
const LEAF = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.35, 0, 0.5, -0.35, 0, 0, 0.6, 0], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  return g
})()
const disc = (r: number, segments: number) => flat(new THREE.CircleGeometry(r, segments).rotateX(-Math.PI / 2))
const ring = (r0: number, r1: number, segments: number) => flat(new THREE.RingGeometry(r0, r1, segments, 1).rotateX(-Math.PI / 2))

const CANOPY: Record<ReadingTree['look'], [string, string]> = {
  blossom: ['#f6c6d8', '#fbe6ee'],
  green: ['#7fb069', '#98c47e'],
  golden: ['#e2b04a', '#d98f3a'],
  bare: ['#8a6a4e', '#8a6a4e'],
}
const BARK = '#7a5a40'
const SNOW = '#f3f6fb'

/** How the tree is built: shared by the leaves and the lights so they sit on it. */
function treeShape(tree: ReadingTree) {
  const g = tree.growth
  const r = 0.17 + 0.4 * g
  const trunk = Math.max(0.16, tree.height - r * 1.35)
  // more of the canopy with every few books, up to five clouds
  const blobs = 1 + Math.min(4, Math.floor(g * 5))
  const centres: Array<{ x: number; y: number; z: number; r: number }> = [{ x: 0, y: trunk + r * 0.55, z: 0, r }]
  const around = [
    [-0.75, -0.15, 0.1],
    [0.75, -0.1, 0.05],
    [0, 0.45, -0.1],
    [0, -0.05, 0.55],
  ]
  for (let i = 0; i < blobs - 1; i++) {
    const [dx, dy, dz] = around[i]
    centres.push({ x: dx * r, y: trunk + r * 0.55 + dy * r, z: dz * r, r: r * 0.72 })
  }
  return { r, trunk, centres }
}

/** Points on the front of the canopy (or round the bare branches), spread evenly by the golden angle. */
function frontPoints(tree: ReadingTree, n: number, lift = 1): THREE.Vector3[] {
  const { r, trunk, centres } = treeShape(tree)
  const bare = tree.look === 'bare'
  const out: THREE.Vector3[] = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const c = bare ? { x: 0, y: trunk * 0.95, z: 0, r: r * 0.8 } : centres[i % centres.length]
    const t = (i + 0.5) / n
    const y = 1 - t * 1.6
    const ring_ = Math.sqrt(Math.max(0, 1 - y * y))
    const a = i * golden
    // only the half facing the camera (+z), so every leaf is seen
    const x = Math.cos(a) * ring_
    const z = Math.abs(Math.sin(a)) * ring_ + 0.15
    out.push(new THREE.Vector3(c.x + x * c.r * lift, c.y + y * c.r * 0.85 * lift, c.z + z * c.r * lift))
  }
  return out
}

/** The tree's parts: trunk, branches, canopy (or bare twigs and snow), one triangle per book. */
function treeParts(tree: ReadingTree, x: number, z: number): Part[] {
  const parts: Part[] = []
  const { r, trunk, centres } = treeShape(tree)
  const w = 0.045 + 0.06 * tree.growth
  parts.push({ geometry: TRUNK, colour: BARK, matrix: at(x, trunk / 2, z, w, trunk, w) })
  // two branches from the top of the trunk
  for (const side of [-1, 1]) {
    const len = r * 0.9
    parts.push({ geometry: TWIG, colour: BARK, matrix: at(x + side * len * 0.35, trunk + len * 0.3, z, w * 0.45, len, w * 0.45, 0, 0, -side * 0.75) })
  }
  const bare = tree.look === 'bare'
  if (bare) {
    // three more thin twigs up from the top, with snow on the forks
    for (const [dx, tilt] of [[-0.3, 0.35], [0.05, -0.1], [0.3, -0.45]] as const) {
      const len = r * 0.75
      parts.push({ geometry: TWIG, colour: BARK, matrix: at(x + dx * r, trunk + len * 0.45, z, w * 0.3, len, w * 0.3, 0, 0, tilt) })
    }
    if (tree.snow) {
      for (const side of [-1, 1]) parts.push({ geometry: BLOB, colour: SNOW, matrix: at(x + side * r * 0.62, trunk + r * 0.62, z, r * 0.2, r * 0.07, r * 0.14) })
      parts.push({ geometry: disc(0.34 + r * 0.5, 7), colour: SNOW, matrix: at(x, 0.008, z) })
    }
  } else {
    const [a, b] = CANOPY[tree.look]
    centres.forEach((c, i) => parts.push({ geometry: BLOB, colour: i % 2 ? b : a, matrix: at(x + c.x, c.y, z + c.z, c.r, c.r * 0.85, c.r) }))
  }
  // one tiny book-leaf per book, in the book's colour, on the front of the canopy
  const size = 0.06 + 0.02 * tree.growth
  frontPoints(tree, tree.leaves.length, 1.02).forEach((p, i) => {
    parts.push({ geometry: LEAF, colour: tree.leaves[i], matrix: at(x + p.x, p.y, z + p.z, size, size, size, -0.35, 0, (i * 2.4) % 1.2 - 0.6) })
  })
  return parts
}

/** The pond: a stone rim, the water (or ice), water lilies, frogs and ducks. */
function pondParts(pond: SeriesPond, x: number, z: number, night: boolean): Part[] {
  const parts: Part[] = []
  const r = pond.radius
  parts.push({ geometry: ring(r, r * 1.14, 12), colour: pond.frozen ? '#e4e8ef' : '#b9b2a6', matrix: at(x, 0.014, z) })
  parts.push({ geometry: disc(r, 12), colour: pond.frozen ? '#d9ebf5' : night ? '#4f7aa0' : '#7fb7d6', matrix: at(x, 0.012, z) })
  if (pond.frozen) {
    // a drift of snow on the ice
    parts.push({ geometry: disc(r * 0.35, 6), colour: SNOW, matrix: at(x - r * 0.3, 0.016, z - r * 0.25) })
    return parts
  }
  const { lilies, frogs, ducks } = pond.guests
  const golden = Math.PI * (3 - Math.sqrt(5))
  const lily = (i: number) => ({ x: x + Math.cos(i * golden + 0.6) * r * 0.58, z: z + Math.sin(i * golden + 0.6) * r * 0.5 })
  for (let i = 0; i < lilies; i++) {
    const p = lily(i)
    parts.push({ geometry: disc(0.085, 6), colour: '#6fa35a', matrix: at(p.x, 0.02, p.z) })
    parts.push({ geometry: BIT, colour: '#f7c3d6', matrix: at(p.x + 0.02, 0.04, p.z, 0.026) })
  }
  // a frog sits on a lily pad (or the rim), eyes up
  for (let i = 0; i < frogs; i++) {
    const p = i < lilies ? lily(i) : { x: x - r, z }
    parts.push({ geometry: BLOB, colour: '#7cae4f', matrix: at(p.x, 0.055, p.z, 0.065, 0.045, 0.06) })
    for (const side of [-1, 1]) parts.push({ geometry: BIT, colour: '#3e5a2a', matrix: at(p.x + side * 0.03, 0.1, p.z + 0.035, 0.018) })
  }
  // ducks paddle across the open water
  for (let i = 0; i < ducks; i++) {
    const px = x + (i - (ducks - 1) / 2) * r * 0.55
    const pz = z + r * 0.15 * (i % 2 ? -1 : 1)
    const face = i % 2 ? 0.5 : -0.5
    parts.push({ geometry: BLOB, colour: '#f4efe6', matrix: at(px, 0.06, pz, 0.08, 0.055, 0.11, 0, face) })
    const hx = px + Math.sin(face) * 0.09
    const hz = pz + Math.cos(face) * 0.09
    parts.push({ geometry: BIT, colour: '#4f8a5b', matrix: at(hx, 0.13, hz, 0.045) })
    parts.push({ geometry: BIT, colour: '#e8a33c', matrix: at(hx + Math.sin(face) * 0.045, 0.125, hz + Math.cos(face) * 0.045, 0.025, 0.012, 0.025) })
  }
  return parts
}

/** The bench under the tree, and on a reading day her open book, her lilac mug and a blanket. */
function benchParts(things: BenchThings | null, x: number, z: number, season: string): Part[] {
  const parts: Part[] = []
  const wood = '#9a7250'
  parts.push({ geometry: SEAT, colour: wood, matrix: at(x, 0.15, z, 0.52, 0.035, 0.17) })
  parts.push({ geometry: SEAT, colour: '#8a6444', matrix: at(x, 0.27, z - 0.075, 0.52, 0.17, 0.03) })
  for (const side of [-1, 1]) parts.push({ geometry: LEG, colour: '#7a5638', matrix: at(x + side * 0.22, 0.066, z, 0.035, 0.132, 0.14) })
  if (season === 'winter' && !things) parts.push({ geometry: SEAT, colour: SNOW, matrix: at(x, 0.172, z, 0.48, 0.012, 0.15) })
  if (!things) return parts
  // the blanket, folded on the left end and hanging over the front
  parts.push({ geometry: SEAT, colour: '#f4b6cf', matrix: at(x - 0.15, 0.178, z, 0.17, 0.022, 0.16) })
  parts.push({ geometry: openBox(['bottom', 'top', 'back']), colour: '#eaa2c0', matrix: at(x - 0.15, 0.12, z + 0.085, 0.17, 0.1, 0.012) })
  // the open book: its cover and the two halves of pages lifted in a soft V
  if (things.book) {
    const bx = x + 0.04
    parts.push({ geometry: SEAT, colour: things.book.color, matrix: at(bx, 0.172, z + 0.01, 0.15, 0.008, 0.1) })
    for (const side of [-1, 1])
      parts.push({ geometry: SEAT, colour: '#fbf6ea', matrix: at(bx + side * 0.034, 0.182, z + 0.01, 0.066, 0.01, 0.088, 0, 0, side * 0.14) })
  }
  // her lilac mug on the right end
  parts.push({ geometry: CAP, colour: '#c8b1ee', matrix: at(x + 0.19, 0.198, z + 0.02, 0.028, 0.06, 0.028) })
  return parts
}

/** The reading corner as one merged geometry; the tree's lights apart, as points. */
export function cornerGeometry(corner: YearCorner, places: CornerPlaces, season: string, night = false, today: Today | null = null): THREE.BufferGeometry {
  const parts = [
    ...treeParts(corner.tree, places.tree.x, places.tree.z),
    ...benchParts(corner.bench, places.bench.x, places.bench.z, season),
    ...(corner.pond ? pondParts(corner.pond, places.pond.x, places.pond.z, night) : []),
    ...(today ? dayParts(today.day, today.at) : []),
  ]
  return mergeParts(parts)
}

/** Today's garden (Garden part 2): what happens and where. */
export interface Today {
  day: GardenDay
  at: DayPlaces
}

const RAINBOW = ['#f4a3a8', '#f7d58b', '#a9d8a0', '#9fc3ec']
/** A rainbow band: a half ring standing upright, facing the camera (+z). */
const BANDS = RAINBOW.map((_, i) => flat(new THREE.RingGeometry(1 - (i + 1) * 0.07, 1 - i * 0.07, 9, 1, 0, Math.PI)))
const CONE = flat(new THREE.ConeGeometry(1, 1, 5, 1, true))

/**
 * Today's surprise, visitor and treasure, merged into the corner's one mesh (no draw call of their
 * own), each a handful of low-poly shapes: at most one surprise and one visitor a day, so together
 * well under 250 triangles. Things that come and go replace each other; nothing piles up.
 */
export function dayParts(day: GardenDay, where: DayPlaces): Part[] {
  const parts: Part[] = []
  const s = where.surprise
  if (day.surprise === 'rainbow' && s) {
    // a soft four-band arc rising behind the pond
    BANDS.forEach((g, i) => parts.push({ geometry: g, colour: RAINBOW[i], matrix: at(s.x, 0.02, s.z, s.r, s.r * 0.8, 1) }))
  } else if (day.surprise === 'puddle' && s) {
    parts.push({ geometry: DISC8, colour: '#a9c6d8', matrix: at(s.x, 0.011, s.z, s.r, 1, s.r * 0.7) })
    // two little birds at its edge, one dipping in
    for (const [dx, dip] of [
      [-0.6, 0],
      [0.55, 1],
    ] as const) {
      const bx = s.x + dx * s.r
      parts.push({ geometry: BIT, colour: '#9c8aa8', matrix: at(bx, 0.045 - dip * 0.012, s.z, 0.04, 0.03, 0.05) })
      parts.push({ geometry: BIT, colour: '#8d7f9c', matrix: at(bx + (dx < 0 ? 0.035 : -0.035), 0.075 - dip * 0.03, s.z + 0.02, 0.022) })
    }
  } else if (day.surprise === 'mushrooms' && s) {
    for (const [dx, dz, k] of [
      [0, 0, 1],
      [0.13, 0.07, 0.75],
      [-0.1, 0.1, 0.6],
    ] as const) {
      parts.push({ geometry: TWIG, colour: '#f3ead8', matrix: at(s.x + dx, 0.03 * k, s.z + dz, 0.018 * k, 0.06 * k, 0.018 * k) })
      parts.push({ geometry: CONE, colour: k === 1 ? '#d4574a' : '#c89a6a', matrix: at(s.x + dx, 0.075 * k, s.z + dz, 0.055 * k, 0.04 * k, 0.055 * k) })
    }
  } else if (day.surprise === 'frost' && s) {
    // white ice-stars over the lawn
    for (let i = 0; i < 6; i++) {
      const fx = s.x + Math.cos(i * 2.4) * s.r * (0.3 + (i % 3) * 0.2)
      const fz = s.z + Math.sin(i * 2.4) * 0.6
      parts.push({ geometry: DISC6, colour: '#f4f8fc', matrix: at(fx, 0.012, fz, 0.09, 1, 0.09, 0, i) })
    }
  }
  if (day.visitor && where.visitor) parts.push(...visitorParts(day.visitor, where.visitor.x, where.visitor.z, where.visitor.turn))
  if (day.treasure && where.treasure) parts.push(...treasureParts(day.treasure, where.treasure.x, where.treasure.z))
  return parts
}

const DISC6 = disc(1, 6)
const DISC8 = disc(1, 8)

/** Parts placed in an animal's own frame (+z is its front), turned and moved to its spot. */
function local(x: number, z: number, turn: number) {
  const c = Math.cos(turn)
  const sn = Math.sin(turn)
  return (dx: number, y: number, dz: number, sx: number, sy = sx, sz = sx, rx = 0, rz = 0) =>
    at(x + dx * c + dz * sn, y, z - dx * sn + dz * c, sx, sy, sz, rx, turn, rz)
}

function visitorParts(v: Visitor, x: number, z: number, turn: number): Part[] {
  const p = local(x, z, turn)
  if (v === 'hedgehog')
    return [
      { geometry: BLOB, colour: '#7a5c44', matrix: p(0, 0.06, 0, 0.1, 0.07, 0.12) },
      { geometry: BIT, colour: '#d9b892', matrix: p(0, 0.05, 0.12, 0.04, 0.035, 0.05) },
      { geometry: BIT, colour: '#2e2420', matrix: p(0, 0.05, 0.17, 0.014) },
    ]
  if (v === 'fox')
    return [
      { geometry: BLOB, colour: '#e08a4a', matrix: p(0, 0.08, 0, 0.08, 0.07, 0.12) },
      { geometry: BIT, colour: '#e89a5a', matrix: p(0, 0.15, 0.1, 0.065, 0.06, 0.07) },
      { geometry: BIT, colour: '#fbf2e6', matrix: p(0, 0.13, 0.16, 0.03, 0.025, 0.035) },
      { geometry: CONE, colour: '#c9733a', matrix: p(-0.035, 0.22, 0.1, 0.022, 0.05, 0.015) },
      { geometry: CONE, colour: '#c9733a', matrix: p(0.035, 0.22, 0.1, 0.022, 0.05, 0.015) },
      { geometry: BIT, colour: '#e08a4a', matrix: p(0.02, 0.06, -0.16, 0.035, 0.035, 0.1, 0.4) },
      { geometry: BIT, colour: '#fbf2e6', matrix: p(0.025, 0.05, -0.25, 0.02) },
    ]
  // the deer: tall legs, a slender neck, ears up, a white tail
  const parts: Part[] = [
    { geometry: BLOB, colour: '#b98a5e', matrix: p(0, 0.3, 0, 0.09, 0.09, 0.18) },
    { geometry: TWIG, colour: '#b98a5e', matrix: p(0, 0.42, 0.13, 0.035, 0.18, 0.035, 0.45) },
    { geometry: BIT, colour: '#c49468', matrix: p(0, 0.52, 0.19, 0.05, 0.045, 0.075) },
    { geometry: BIT, colour: '#3a2a20', matrix: p(0, 0.51, 0.26, 0.012) },
    { geometry: CONE, colour: '#a87c52', matrix: p(-0.04, 0.58, 0.17, 0.02, 0.05, 0.012, 0, 0.5) },
    { geometry: CONE, colour: '#a87c52', matrix: p(0.04, 0.58, 0.17, 0.02, 0.05, 0.012, 0, -0.5) },
    { geometry: BIT, colour: '#fbf6ea', matrix: p(0, 0.33, -0.18, 0.025) },
  ]
  for (const [dx, dz] of [
    [-0.05, 0.11],
    [0.05, 0.11],
    [-0.05, -0.11],
    [0.05, -0.11],
  ] as const)
    parts.push({ geometry: TWIG, colour: '#9a7048', matrix: p(dx, 0.11, dz, 0.016, 0.22, 0.016) })
  return parts
}

function treasureParts(t: Treasure, x: number, z: number): Part[] {
  // a little mound of dug-up earth, and the find on top of it
  const parts: Part[] = [{ geometry: DISC6, colour: '#8a6a4e', matrix: at(x, 0.013, z, 0.13, 1, 0.09) }]
  if (t === 'ball') parts.push({ geometry: BLOB, colour: '#e86f6f', matrix: at(x, 0.045, z, 0.04) })
  else if (t === 'bone') {
    parts.push({ geometry: LEG, colour: '#f6efe2', matrix: at(x, 0.03, z, 0.12, 0.02, 0.025, 0, 0.4) })
    for (const side of [-1, 1]) parts.push({ geometry: BIT, colour: '#f6efe2', matrix: at(x + side * 0.055, 0.03, z - side * 0.023, 0.025) })
  } else {
    parts.push({ geometry: LEG, colour: '#c9a64a', matrix: at(x + 0.02, 0.025, z, 0.1, 0.014, 0.018, 0, -0.3) })
    parts.push({ geometry: DISC6, colour: '#c9a64a', matrix: at(x - 0.04, 0.03, z - 0.012, 0.03, 1, 0.03) })
  }
  return parts
}

const LIGHT_COLOURS = ['#ffd978', '#ffb3c8', '#bfe3ff', '#fff1b8']

/** The tree's Christmas lights: a handful of warm points on its branches (one draw call, no triangles). */
export function treeLights(tree: ReadingTree, x: number, z: number): THREE.Points | null {
  if (!tree.lights) return null
  const n = 8 + Math.round(tree.growth * 10)
  const pts = frontPoints(tree, n, 1.08)
  const pos = new Float32Array(n * 3)
  const col = new Float32Array(n * 3)
  const c = new THREE.Color()
  pts.forEach((p, i) => {
    pos.set([x + p.x, p.y, z + p.z], i * 3)
    c.set(LIGHT_COLOURS[i % LIGHT_COLOURS.length])
    col.set([c.r, c.g, c.b], i * 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const points = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }))
  points.name = 'tree-lights'
  return points
}

const BODY = flat(new THREE.SphereGeometry(0.5, 7, 5))
const HEAD = flat(new THREE.SphereGeometry(0.5, 6, 4))
const EAR = flat(new THREE.ConeGeometry(0.5, 1, 4, 1, true))
const TAIL = flat(new THREE.ConeGeometry(0.5, 1, 5, 1, true))
const COLLAR = flat(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true))
// closed underneath: when she rolls on her back her paw pads show (Hanna, 9 December 2026)
const PAW = openBox(['back'])

/**
 * Her dog lying in the grass by the bench, in her own colours: a small low-poly stand-in for the
 * room's detailed dog, which the garden's budget can't hold (about 200 triangles, one draw call).
 * The room keeps her detailed model in the basket; the garden page covers the room, so she is
 * only ever seen in one place. Facing +z, feet on y = 0.
 */
export function gardenDogGeometry(colours: readonly string[]): THREE.BufferGeometry {
  const [coat, feather, nose] = [colours[0] ?? '#f6eee2', colours[1] ?? '#fbf7f0', colours[2] ?? '#8a5a4e']
  const ear = new THREE.Color(coat).multiplyScalar(0.88).getStyle()
  const parts: Part[] = [
    { geometry: BODY, colour: coat, matrix: at(0, 0.1, -0.05, 0.22, 0.17, 0.4) },
    { geometry: HEAD, colour: coat, matrix: at(0, 0.21, 0.19, 0.16, 0.15, 0.16) },
    { geometry: HEAD, colour: feather, matrix: at(0, 0.18, 0.28, 0.085, 0.07, 0.1) },
    { geometry: BIT, colour: nose, matrix: at(0, 0.195, 0.33, 0.018) },
    { geometry: COLLAR, colour: '#c8b1ee', matrix: at(0, 0.17, 0.12, 0.07, 0.03, 0.07, 0.5) },
    { geometry: TAIL, colour: feather, matrix: at(0.06, 0.04, -0.3, 0.035, 0.2, 0.035, -1.35, 0, -0.5) },
  ]
  for (const side of [-1, 1]) {
    parts.push({ geometry: EAR, colour: ear, matrix: at(side * 0.07, 0.2, 0.17, 0.045, 0.11, 0.03, 0, 0, side * 2.8) })
    parts.push({ geometry: BIT, colour: nose, matrix: at(side * 0.035, 0.235, 0.26, 0.014) })
    // her front legs run from under her chest, so they never float loose in front of her (Hanna,
    // 9 December 2026); their open back end is hidden inside her body
    parts.push({ geometry: PAW, colour: feather, matrix: at(side * 0.07, 0.03, 0.13, 0.055, 0.055, 0.22) })
    // a tucked hind paw at each side of her back end
    parts.push({ geometry: PAW, colour: feather, matrix: at(side * 0.085, 0.03, -0.17, 0.06, 0.055, 0.13) })
  }
  return mergeParts(parts)
}

/** The whole reading corner for the 3D garden, or null when the year has none. */
export function buildCorner(
  corner: YearCorner | null | undefined,
  places: CornerPlaces,
  season: string,
  night = false,
  dog: readonly string[] | null = null,
  today: Today | null = null,
): THREE.Group | null {
  if (!corner) return null
  const group = new THREE.Group()
  group.name = 'reading-corner'
  const mesh = new THREE.Mesh(cornerGeometry(corner, places, season, night, today), gardenMaterial)
  mesh.name = 'corner'
  group.add(mesh)
  const lights = treeLights(corner.tree, places.tree.x, places.tree.z)
  if (lights) group.add(lights)
  if (dog) {
    const d = new THREE.Mesh(gardenDogGeometry(dog), gardenMaterial)
    d.name = 'garden-dog'
    const spot = today?.at.dog ?? places.dog
    poseDog(d, spot, today)
    group.add(d)
    // chasing butterflies: one small butterfly of two triangles, fluttering ahead of her
    if (today?.day.dog === 'butterflies') {
      const b = new THREE.Mesh(BUTTERFLY, butterflyMaterial)
      b.name = 'garden-butterfly'
      b.position.set(spot.x + 0.25, 0.35, spot.z + 0.15)
      group.add(b)
    }
  }
  return group
}

/** Two pink wings, one triangle each, seen from the front. */
const BUTTERFLY = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.06, 0.05, 0, -0.05, -0.04, 0, 0, 0, 0, 0.05, -0.04, 0, 0.06, 0.05, 0], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  return g
})()
const butterflyMaterial = new THREE.MeshBasicMaterial({ color: '#f2a7cc', side: THREE.DoubleSide })

/**
 * Her dog's pose for today, from the one lying model: sitting up (tilted back on her haunches),
 * lying, on her back rolling, or curled on the bench. The garden's frame loop reads
 * `userData.doing` and `userData.walk` to move her; with less motion she simply stays in this pose.
 */
export function poseDog(d: THREE.Object3D, spot: { x: number; z: number; turn: number }, today: Today | null) {
  const at = today?.at
  const doing = today?.day.dog ?? 'rest'
  d.position.set(spot.x, at?.onBench ? 0.17 : 0, spot.z)
  d.rotation.set(0, spot.turn, 0)
  if (at?.sitting) {
    // sitting up: her front lifted, her back end on the grass
    d.rotation.x = -0.45
    d.position.y += 0.06
  }
  if (doing === 'roll') {
    d.rotation.z = 2.6
    d.position.y += 0.2
  }
  if (doing === 'dig') d.rotation.x = 0.25
  d.userData = { doing, walk: at?.walk ?? [], home: { x: d.position.x, y: d.position.y, z: d.position.z }, turn: spot.turn }
}
