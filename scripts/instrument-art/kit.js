// What the instruments are built from (T-0282, D-0171): tubes, bars, rods, turned parts, brass and stands. Units are cm.
import { T, put, std } from '../sweets-art/stage.js'
export { T, put, std }

export const V = (x, y, z = 0) => new T.Vector3(x, y, z)
export const brass = ({ color = '#f3c56c', ...o } = {}) => std(color, { metalness: 1, roughness: 0.22, envMapIntensity: 1.45, clearcoat: 0.4, clearcoatRoughness: 0.08, side: T.DoubleSide, ...o })
export const nickel = () => std('#dedcd6', { metalness: 1, roughness: 0.27, side: T.DoubleSide })
export const lacquered = (c, o) => std(c, { roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.38, side: T.DoubleSide, ...o })
export const ebony = () => std('#17120f', { roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.8, side: T.DoubleSide })
export const line = (pts) => new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2] ?? 0)), false, 'centripetal')
/** Points on part of a circle, in degrees, sliding from depth `z` to `z2`. */
export const arc = (cx, cy, R, from, to, z = 0, n = 14, z2 = z, R2 = R) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    const r = R + ((R2 - R) * i) / n
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z + ((z2 - z) * i) / n]
  })

function skin(rows, M, ends = false) {
  const pos = rows.flat()
  const idx = []
  const N = rows.length - 1
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const [q, v] = [i * M + j, i * M + ((j + 1) % M)]
      idx.push(q, v, q + M, v, v + M, q + M)
    }
  if (ends)
    for (const at of [0, N]) {
      const m = pos.length / 3
      const mid = [0, 1, 2].map((k) => { let s = 0; for (let j = 0; j < M; j++) s += pos[(at * M + j) * 3 + k]; return s / M })
      pos.push(...mid)
      for (let j = 0; j < M; j++) idx.push(m, at * M + j, at * M + ((j + 1) % M))
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const both = (mat) => { if (mat.side === T.DoubleSide) return mat; const m = mat.clone(); m.side = T.DoubleSide; return m }

/** A round tube along a line; `rad` is a number, or its radius at `u` (0 to 1 along it). */
export function tube(parent, c, rad, mat, { n = 160, M = 40, ends = false } = {}) {
  const f = c.computeFrenetFrames(n, false)
  const r = typeof rad === 'function' ? rad : () => rad
  const rows = []
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n)
    const row = []
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2
      row.push(...p.clone().addScaledVector(f.normals[i], Math.cos(a) * r(i / n)).addScaledVector(f.binormals[i], Math.sin(a) * r(i / n)).toArray())
    }
    rows.push(row)
  }
  return put(parent, skin(rows, M, ends), both(mat))
}
/** A tube through points [x, y, z, radius]; answers its line and its radius along it. */
export function horned(parent, pts, mat, o = {}) {
  const c = line(pts)
  const L = c.getLengths(400)
  const radii = new T.CatmullRomCurve3(pts.map((p) => V(p[3], 0, 0)), false, 'catmullrom', 0.5)
  // from a part of the length back to the line's own measure
  const own = (u) => { const w = u * L[400]; let i = 1; while (i < 400 && L[i] < w) i++; return (i - 1 + (w - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1])) / 400 }
  const rad = (u) => radii.getPoint(Math.min(1, own(u))).x
  tube(parent, c, rad, mat, { n: 320, M: 72, ...o })
  return { c, rad }
}
/**
 * A bar swept along points [x, y, z, half width, half thickness]. Its width lies along `side`; `sq` makes it
 * round (1) to square (near 0).
 */
export function sweep(parent, pts, mat, { side = V(1, 0, 0), n = 80, sq = 0.8, M = 28, soft = false } = {}) {
  const c = line(pts)
  // `soft`: its width changes in a smooth line, not from point to point
  const wide = soft && new T.CatmullRomCurve3(pts.map((p) => V(p[3], p[4])), false, 'catmullrom', 0.5)
  const rows = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const p = c.getPoint(u)
    const f = u * (pts.length - 1)
    const k = Math.min(pts.length - 2, Math.floor(f))
    const [w, d] = wide ? wide.getPoint(u).toArray() : [3, 4].map((q) => pts[k][q] * (1 - f + k) + pts[k + 1][q] * (f - k))
    const no = side.clone().cross(c.getTangent(u)).normalize()
    const row = []
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2
      const [x, z] = [Math.cos(a), Math.sin(a)].map((v) => Math.sign(v) * Math.abs(v) ** sq)
      row.push(...p.clone().addScaledVector(side, x * w).addScaledVector(no, z * d).toArray())
    }
    rows.push(row)
  }
  return put(parent, skin(rows, M, true), both(mat))
}
/** A straight round rod between two points. */
export function rod(parent, p, q, r, mat, r2 = r) {
  const [a, b] = [V(...p), V(...q)]
  const o = put(parent, new T.CylinderGeometry(r2, r, a.distanceTo(b), 20), mat, a.clone().add(b).multiplyScalar(0.5).toArray())
  o.quaternion.setFromUnitVectors(V(0, 1), b.sub(a).normalize())
  return o
}
export const ball = (parent, p, r, mat, s = 1) => put(parent, new T.SphereGeometry(r, 28, 20), mat, p, { s })

/** A turned part from [radius, y] points; a third number rounds that corner. */
export function turned(parent, mat, pts, o) {
  const out = []
  for (let i = 0; i < pts.length; i++) {
    const [x, y, r] = pts[i]
    if (!r) { out.push(new T.Vector2(x, y)); continue }
    const P = new T.Vector2(x, y)
    const a = new T.Vector2(pts[i - 1][0], pts[i - 1][1]).sub(P)
    const b = new T.Vector2(pts[i + 1][0], pts[i + 1][1]).sub(P)
    a.setLength(Math.min(r, a.length() * 0.5)).add(P)
    b.setLength(Math.min(r, b.length() * 0.5)).add(P)
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      out.push(new T.Vector2((1 - t) ** 2 * a.x + 2 * t * (1 - t) * P.x + t * t * b.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * P.y + t * t * b.y))
    }
  }
  return put(parent, new T.LatheGeometry(out, 96), mat, [0, 0, 0], o)
}
/** Points on a smooth line through [r, y] points, for a bell. */
export const smooth = (pts, n = 60) => line(pts).getPoints(n).map((p) => [Math.max(0.001, p.x), p.y])
/** A group whose own y axis looks along `dir`, standing at `at`. */
export function along(parent, at, dir) {
  const o = new T.Group()
  o.position.set(...at)
  o.quaternion.setFromUnitVectors(V(0, 1), V(...dir).normalize())
  parent.add(o)
  return o
}
/** The band where two tubes meet. */
export function ferrule(parent, c, u, r, mat, len = 1.3) {
  const o = along(parent, c.getPointAt(u).toArray(), c.getTangentAt(u).toArray())
  turned(o, mat, [[r - 0.1, -len / 2], [r + 0.13, -len / 2, 0.08], [r + 0.07, -len / 4], [r + 0.07, len / 4], [r + 0.13, len / 2, 0.08], [r - 0.1, len / 2]])
}
/** A slide: a hairpin of tube with nickel legs, `len` long, lying in x and y and pointing down before it is turned. */
export function slide(parent, { at, w, len, r = 0.6, turn = 0, tip = 0, knob = true }, mat, legs) {
  const o = new T.Group()
  const c = line([[-w, 0], [-w, -len * 0.5], [-w, -(len - w)], [-w * 0.7, -(len - w * 0.29)], [0, -len], [w * 0.7, -(len - w * 0.29)], [w, -(len - w)], [w, -len * 0.5], [w, 0]])
  tube(o, c, r, mat, { n: 120 })
  for (const e of [-1, 1]) {
    const leg = line([[e * w, -len * 0.3], [e * w, -len * 0.62]])
    tube(o, leg, r + 0.06, legs, { n: 6 })
    ferrule(o, leg, 0, r + 0.08, legs, 0.8)
  }
  if (knob) ball(o, [0, -len - r * 1.2, 0], r * 0.56, legs)
  o.position.set(...at)
  o.rotation.set(tip, 0, turn, 'ZXY')
  parent.add(o)
  return o
}
/** A mouthpiece: its shank at 0, the rim at `len`. */
export function mouthpiece(parent, at, dir, len, rim, mat) {
  const o = along(parent, at, dir)
  const [k, w] = [len / 6.3, rim]
  turned(o, mat, [[0.26 * w, 0], [0.34 * w, 0.1], [0.38 * w, 3 * k], [0.51 * w, 4 * k], [0.8 * w, 5.4 * k], [w, 6 * k, 0.14], [0.98 * w, 6.3 * k, 0.14], [0.74 * w, 6.32 * k], [0.45 * w, 5.4 * k], [0.16 * w, 4.4 * k]])
}
/** A black instrument stand: a post up to `top` on three low legs. */
export function stand(parent, top, reach = 14, { r = 0.55, x = 0, z = 0 } = {}) {
  const black = std('#4a4750', { metalness: 0.6, roughness: 0.42 })
  const rubber = std('#1d1b20', { roughness: 0.8 })
  const o = new T.Group()
  o.position.set(x, 0, z)
  parent.add(o)
  const hub = Math.min(top * 0.62, reach * 0.62)
  rod(o, [0, hub * 0.55, 0], [0, top, 0], r, black)
  turned(o, black, [[0.01, hub * 0.5], [r * 1.9, hub * 0.52, 0.1], [r * 1.9, hub * 1.1, 0.1], [0.01, hub * 1.14]])
  for (const a of [0.42, Math.PI - 0.42, -Math.PI / 2]) {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const foot = [c * reach, r, s * reach * 0.8]
    tube(o, line([[c * r, hub, s * r], [c * reach * 0.5, hub * 0.62, s * reach * 0.4], foot]), r * 0.85, black, { n: 24, M: 16 })
    ball(o, foot, r * 1.35, rubber, [1.2, 0.8, 1.2])
  }
  return o
}
