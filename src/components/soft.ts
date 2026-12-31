import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Soft round shapes for the book room (T-0286, D-0168): every piece of furniture is a list of shapes
 * painted into ONE geometry, so it is one draw. Each shape keeps its own smooth normals and its index:
 * that is what makes a few triangles look round (computing normals over loose triangles makes every facet
 * flat), and it is lighter too. No pictures: grain, pleats and weave are colours per corner.
 */

export type V3 = [number, number, number]

export interface Piece {
  geometry: THREE.BufferGeometry
  color: string
  position?: V3
  rotation?: V3
  scale?: V3
  /** the colour at a corner of the shape itself (before it is placed); `ny`: how far it faces up */
  shade?: Shade
  /** falls down the glass (rain, snow) on a computer */
  fall?: boolean
}
/** a number brightens or darkens the piece's own colour; `c` may be changed and given back */
export type Shade = (c: THREE.Color, x: number, y: number, z: number, ny: number) => THREE.Color | number

const placeOf = ({ position, rotation, scale }: Pick<Piece, 'position' | 'rotation' | 'scale'>) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...(position ?? [0, 0, 0])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation ?? [0, 0, 0]))),
    new THREE.Vector3(...(scale ?? [1, 1, 1])),
  )

/** Many shapes as one painted geometry; `withFall` adds what the window's falling rain and leaves need. The shapes are used up. */
export function mergePainted(pieces: readonly Piece[], withFall = false): THREE.BufferGeometry {
  const c = new THREE.Color()
  const parts = pieces.map((p) => {
    const g = p.geometry.index ? p.geometry.clone() : mergeVertices(p.geometry.deleteAttribute('uv'), 1e-5)
    p.geometry.dispose()
    g.deleteAttribute('uv')
    g.clearGroups()
    const at = g.getAttribute('position')
    const n = at.count
    const up = g.getAttribute('normal')
    const colours = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      c.set(p.color)
      const s = p.shade?.(c, at.getX(i), at.getY(i), at.getZ(i), up.getY(i))
      if (typeof s === 'number') c.multiplyScalar(s)
      else if (s) c.copy(s)
      colours.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    g.applyMatrix4(placeOf(p))
    if (withFall) {
      // x: whether it falls; y: the height of its centre, so every corner of a drop wraps together
      g.computeBoundingBox()
      const middle = (g.boundingBox!.min.y + g.boundingBox!.max.y) / 2
      const drop = new Float32Array(n * 2)
      for (let i = 0; i < n; i++) drop.set([p.fall ? 1 : 0, middle], i * 2)
      g.setAttribute('drop', new THREE.BufferAttribute(drop, 2))
    }
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('soft: pieces that cannot be merged')
  return merged
}

/** Pieces moved together: turned `turn` about their middle and put at `at`, `k` times as big. */
export const placed = (pieces: readonly Piece[], at: V3, turn = 0, k = 1): Piece[] => {
  const m = placeOf({ position: at, rotation: [0, turn, 0], scale: [k, k, k] })
  return pieces.map((p) => {
    const { geometry, color, shade, fall } = p
    const here = m.clone().multiply(placeOf(p))
    const e = new THREE.Euler()
    const [t, q, s] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()]
    here.decompose(t, q, s)
    e.setFromQuaternion(q)
    return { geometry, color, shade, fall, position: t.toArray(), rotation: [e.x, e.y, e.z], scale: s.toArray() }
  })
}

export const trianglesOf = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

/** a grid of corners as a surface: `at(u, v)` for u and v from 0 to 1; facing where u crossed with v points */
export function sheet(nu: number, nv: number, at: (u: number, v: number) => V3): THREE.BufferGeometry {
  const pos: number[] = []
  const index: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...at(i / nu, j / nv))
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** A box with rounded edges in 44 triangles: the edges are one slanted strip, the light runs round them. */
export function softBox(w: number, h: number, d: number, r = 0.005): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2]
  const e = Math.min(r, ...half.map((v) => v * 0.98))
  const pos: number[] = []
  const nor: number[] = []
  const index: number[] = []
  const corner = (s: number[], axis: number) => {
    const k = ((s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0)) * 3 + axis
    return k
  }
  for (let k = 0; k < 8; k++) {
    const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]
    for (let axis = 0; axis < 3; axis++) {
      pos.push(...s.map((v, i) => v * (i === axis ? half[i] : half[i] - e)))
      nor.push(...s.map((v, i) => (i === axis ? v : 0)))
    }
  }
  const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const tri = (i: number, j: number, k: number) => {
    a.fromArray(pos, i * 3)
    b.fromArray(pos, j * 3).sub(a)
    c.fromArray(pos, k * 3).sub(a)
    n.set(0, 0, 0)
    for (const v of [i, j, k]) n.add(new THREE.Vector3().fromArray(nor, v * 3))
    if (b.cross(c).dot(n) >= 0) index.push(i, j, k)
    else index.push(i, k, j)
  }
  const quad = (p: number[]) => (tri(p[0], p[1], p[2]), tri(p[0], p[2], p[3]))
  const signs = [-1, 1]
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3]
    const at = (sa: number, su: number, sv: number) => {
      const s = [0, 0, 0]
      s[axis] = sa
      s[u] = su
      s[v] = sv
      return s
    }
    for (const sa of signs) quad([at(sa, -1, -1), at(sa, 1, -1), at(sa, 1, 1), at(sa, -1, 1)].map((s) => corner(s, axis)))
    // the four edges along this axis
    for (const su of signs)
      for (const sv of signs) quad([corner(at(-1, su, sv), u), corner(at(1, su, sv), u), corner(at(1, su, sv), v), corner(at(-1, su, sv), v)])
  }
  for (const x of signs) for (const y of signs) for (const z of signs) tri(corner([x, y, z], 0), corner([x, y, z], 1), corner([x, y, z], 2))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setIndex(index)
  return g
}

/** Something turned on a lathe, from [radius, height] points, from the foot up on the outside. */
export const turned = (points: ReadonlyArray<readonly [number, number]>, seg = 20) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  )

/** A round bar through points. */
export const tube = (points: readonly V3[], r: number, steps = 12, sides = 6, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed), steps, r, sides, closed)

export const ball = (r: number, seg = 10, rings = Math.max(4, Math.round(seg * 0.6))) => new THREE.SphereGeometry(r, seg, rings)
export const cyl = (top: number, bottom: number, h: number, seg = 14, open = false) => new THREE.CylinderGeometry(top, bottom, h, seg, 1, open)
export const disc = (r: number, seg = 14) => new THREE.CircleGeometry(r, seg)

/** A round-ended rod lying along x. */
export const rod = (r: number, len: number, seg = 10) => turned([[0.0001, -len / 2], [r * 0.7, -len / 2 + r * 0.2], [r, -len / 2 + r], [r, len / 2 - r], [r * 0.7, len / 2 - r * 0.2], [0.0001, len / 2]], seg).rotateZ(Math.PI / 2)

/**
 * A frame round a rectangle w × h: `profile` from its outer edge inwards as [in from the edge, forward];
 * the outer corners rounded by `r`.
 */
export function moulding(w: number, h: number, profile: ReadonlyArray<readonly [number, number]>, r = 0.004): THREE.BufferGeometry {
  const round: Array<[number, number, number]> = []
  // round the frame against the clock from the right top corner: [corner x, corner y, angle]
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (const t of [0, 0.5, 1]) round.push([sx, sy, ((from + t) * Math.PI) / 2])
  round.push(round[0])
  const g = sheet(round.length - 1, profile.length - 1, (u, v) => {
    const [sx, sy, a] = round[Math.round(u * (round.length - 1))]
    const [inset, z] = profile[Math.round(v * (profile.length - 1))]
    const k = Math.max(0, r - inset)
    const c = inset + k
    return [sx * (w / 2 - c) + k * Math.cos(a), sy * (h / 2 - c) + k * Math.sin(a), z]
  })
  // each side keeps the light of its own direction: from the profile, not over the corner
  const nor = g.getAttribute('normal')
  const nu = round.length
  for (let j = 0; j < profile.length; j++) {
    const [p, q] = [profile[Math.max(0, j - 1)], profile[Math.min(profile.length - 1, j + 1)]]
    const [di, dz] = [q[0] - p[0], q[1] - p[1]]
    const len = Math.hypot(di, dz) || 1
    for (let i = 0; i < nu; i++) {
      const a = round[i][2]
      const out = dz / len
      nor.setXYZ(j * nu + i, Math.cos(a) * out, Math.sin(a) * out, di / len)
    }
  }
  return g
}

/** A leaf along x from its stalk at 0: a folded, bent blade in four triangles a side, seen from both sides. */
export function leaf(len: number, w: number, bend = 0.2): THREE.BufferGeometry {
  const ribs: Array<[number, number]> = [[0, 0.12], [0.35, 1], [0.7, 0.75], [1, 0.04]]
  return sheet(2, 3, (u, v) => {
    const [t, k] = ribs[Math.round(v * 3)]
    const side = u * 2 - 1
    return [t * len, Math.abs(side) * k * w * 0.16 - t * t * len * bend, side * k * (w / 2)]
  })
}

/** A flat heart about `w` wide, its point down, curved round a cup of radius `round` (0: flat). */
export function heart(w: number, round = 0, seg = 20): THREE.BufferGeometry {
  const k = w / 32
  const s = new THREE.Shape()
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3 * k
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k
    if (i) s.lineTo(x, y)
    else s.moveTo(x, y)
  }
  const g = new THREE.ShapeGeometry(s)
  if (round) {
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sqrt(round * round - p.getX(i) ** 2))
    g.computeVertexNormals()
  }
  return g
}

/** A star with five points, a little thick, facing z; `r` to its points. */
export function star(r: number, d = r * 0.3, inner = 0.48): THREE.BufferGeometry {
  // a ring of points and hollows round a raised middle, front and back
  const g = sheet(10, 2, (u, v) => {
    const i = Math.round(u * 10)
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const k = v === 0.5 ? (i % 2 ? inner : 1) * r : 0
    return [Math.cos(a) * k, Math.sin(a) * k, (1 - v * 2) * -d]
  })
  return g
}

/** A soft cushion: a ball drawn out towards its four corners, w × h × d. */
export function cushion(w: number, h: number, d: number, seg = 24, rings = 10, square = 4): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, rings)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const r = Math.hypot(x, z)
    if (r < 1e-4) {
      p.setY(i, (y * h) / 2)
      continue
    }
    // how much further a rounded square reaches this way than a circle
    const q = (Math.abs(x / r) ** square + Math.abs(z / r) ** square) ** (-1 / square)
    p.setXYZ(i, (x * q * w) / 2, ((y * h) / 2) * (1 - 0.7 * (q - 1) * r), (z * q * d) / 2)
  }
  g.computeVertexNormals()
  return g
}

/** A plank along x with rounded edges and enough corners to carry a grain. */
export function plank(w: number, h: number, d: number, r = 0.005, steps = 8): THREE.BufferGeometry {
  // round the end: the front in four strips, the top in two; the back and the underside plain
  const [y, z] = [h / 2, d / 2]
  const round: Array<[number, number, number, number]> = [
    [-y, -z, -0.7, -0.7], [y, -z, 0.7, -0.7], [y, 0, 1, 0], [y, z - r, 1, 0], [y - r * 0.3, z - r * 0.3, 0.7, 0.7], [y - r, z, 0, 1],
    [(y - r) * 0.35, z, 0, 1], [-(y - r) * 0.35, z, 0, 1], [r - y, z, 0, 1], [r * 0.3 - y, z - r * 0.3, -0.7, 0.7], [-y, z - r, -1, 0], [-y, -z, -0.7, -0.7],
  ]
  const n = round.length - 1
  const g = sheet(steps, n, (u, v) => {
    const [ry, rz] = round[Math.round(v * n)]
    return [(0.5 - u) * w, ry, rz]
  })
  // smooth round the edges, flat on the faces; the ends are two flat lids
  const nor = g.getAttribute('normal')
  for (let j = 0; j <= n; j++) for (let i = 0; i <= steps; i++) nor.setXYZ(j * (steps + 1) + i, 0, round[j][2], round[j][3])
  const lid = (s: number) => {
    const shape = new THREE.Shape(round.slice(0, n).map(([ry, rz]) => new THREE.Vector2(-rz * s, ry)))
    return new THREE.ShapeGeometry(shape).deleteAttribute('uv').rotateY((s * Math.PI) / 2).translate((s * w) / 2, 0, 0)
  }
  const parts = [g, lid(1), lid(-1)]
  const out = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  if (!out) throw new Error('soft: a plank that cannot be merged')
  return out
}

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

export const BRASS = '#c79a52'
const BRASS_LIGHT = new THREE.Color('#f3d9a0')
const BRASS_DARK = new THREE.Color('#7d5526')
/** brass, lighter where it faces up */
export const brass: Shade = (c, _x, _y, _z, ny) => c.lerp(ny > 0 ? BRASS_LIGHT : BRASS_DARK, Math.abs(ny) * 0.45)
/** wood along x: streaks across its height and depth, wavering along its length */
export const grain: Shade = (_c, x, y, z) => 1 + 0.08 * Math.sin(y * 420 + z * 260 + Math.sin(x * 14) * 2) + 0.05 * Math.sin(y * 900 + z * 130 + Math.sin(x * 9) * 3)
/** a small fixed row of numbers from 0 to 1, the same every time */
export const dice = (seed: number) => {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
