// The materials and shapes of the Reading nook's room (T-0278, D-0162), from the pictures Hanna approved:
// oak, woven cloth, papered walls, brass, books and plants, and the soft shapes her pieces are made of.
// Everything random comes from `rnd`, which starts again at `reseed`, so a second render gives the same files.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }

let seed = 7
export const reseed = (s) => {
  seed = 7
  for (const c of String(s)) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647 || 7
}
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const V = (a) => (a.isVector3 ? a : new T.Vector3(...a))
export const TAU = Math.PI * 2

// ---- where a new part goes ----------------------------------------------------------------------
let parent = null
/** Everything made inside `make` becomes a part of `group`. */
export function into(group, make) {
  const was = parent
  parent = group
  make(group)
  parent = was
  return group
}
/** A group at x, y, z; `r` turns it, `s` is its size. */
export function part(x, y, z, make, { r = [0, 0, 0], s = 1 } = {}) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.set(...r)
  g.scale.setScalar(s)
  parent?.add(g)
  return into(g, make)
}
export function put(geo, mat, x = 0, y = 0, z = 0, { r, s, cast = true } = {}) {
  const o = new T.Mesh(geo, mat)
  o.position.set(x, y, z)
  if (r) o.rotation.set(...r)
  if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s)
  o.castShadow = cast
  o.receiveShadow = true
  parent.add(o)
  return o
}

// ---- materials ----------------------------------------------------------------------------------
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  return c
}
export function texture(w, h, draw, colour = true) {
  const t = new T.CanvasTexture(canvas(w, h, draw))
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 16
  if (colour) t.colorSpace = T.SRGBColorSpace
  return t
}
export const shade = (c, l) => '#' + new T.Color(c).offsetHSL(0, 0, l).getHexString()
export const std = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.6, ...o })
export const brass = () => std('#c9974a', { metalness: 0.85, roughness: 0.32 })
export const china = (c) => std(c, { roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25 })
/** It gives light by itself, in the evening. */
export const glowing = (c, glow, much, o = {}) => std(c, { roughness: 0.6, emissive: glow, emissiveIntensity: much, ...o })

/** Oak and darker woods; `planks` for a floor. `along` turns the grain. */
export function wood(c, { along = false, planks = 0, bump = 0.6 } = {}) {
  const from = seed
  const draw = (b) => (g, w, h) => {
    seed = from
    g.fillStyle = b ? '#999' : c
    g.fillRect(0, 0, w, h)
    const n = planks || 1
    const pw = w / n
    for (let k = 0; k < n; k++) {
      g.save()
      g.beginPath()
      g.rect(k * pw, 0, pw, h)
      g.clip()
      const tone = (rnd() - 0.5) * 0.09
      if (planks && !b) {
        g.fillStyle = shade(c, tone)
        g.fillRect(k * pw, 0, pw, h)
      }
      const ph = rnd() * 9
      for (let i = 0; i < (planks ? 26 : 120); i++) {
        const x = k * pw + rnd() * pw
        const a = 0.05 + rnd() * 0.13
        const dark = rnd() < 0.6
        g.strokeStyle = b ? `rgba(40,40,40,${a * 2})` : dark ? `rgba(50,22,8,${a})` : `rgba(255,220,170,${a * 0.7})`
        g.lineWidth = 0.6 + rnd() * 3.2
        g.beginPath()
        for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin((y / h) * 6.283 + ph) * 3 + Math.sin((y / h) * 12.566 + i * 0.05) * 1.2, y)
        g.stroke()
      }
      const y = rnd() * h
      if (planks) {
        g.fillStyle = b ? '#000' : 'rgba(30,14,6,.75)'
        g.fillRect(k * pw, 0, 3, h)
        g.fillRect(k * pw, y, pw, 3)
      }
      g.restore()
    }
  }
  const map = texture(1024, 1024, draw(false))
  const bumpMap = texture(1024, 1024, draw(true), false)
  if (along) for (const t of [map, bumpMap]) t.rotation = Math.PI / 2
  return new T.MeshPhysicalMaterial({ map, bumpMap, bumpScale: bump, roughness: 0.52, clearcoat: 0.18, clearcoatRoughness: 0.5 })
}
const OAK = '#b98050'
const DARK = '#8a5836'
const once = {}
const keep = (k, make) => (once[k] ??= make())
export const oak = () => keep('oak', () => (reseed('oak'), wood(OAK)))
export const oakAlong = () => keep('oakAlong', () => (reseed('oak'), wood(OAK, { along: true })))
export const darkOak = () => keep('dark', () => (reseed('dark'), wood(DARK)))
export const darkAlong = () => keep('darkAlong', () => (reseed('dark'), wood(DARK, { along: true })))

let weave
/** Woven cloth. `draw` paints a pattern on it (512 x 512, over the whole surface); `rep` is how fine it is woven. */
export function cloth(c, rep = 6, { k = 1, draw, sheen = 0.42, size = 512 } = {}) {
  weave ??= canvas(256, 256, (g, w) => {
    g.fillStyle = '#777'
    g.fillRect(0, 0, w, w)
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const u = (x + y) % 2
        g.fillStyle = u ? '#bbb' : '#555'
        g.fillRect(x * 8 + 1, y * 8 + 1, 6, 6)
        g.fillStyle = u ? '#ddd' : '#888'
        g.fillRect(x * 8 + (u ? 1 : 3), y * 8 + (u ? 3 : 1), u ? 6 : 2, u ? 2 : 6)
      }
  })
  const bumpMap = new T.CanvasTexture(weave)
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping
  bumpMap.anisotropy = 16
  bumpMap.repeat.set(rep, rep)
  const map = draw && texture(size, size, draw)
  return new T.MeshPhysicalMaterial({ color: draw ? '#fff' : c, map: map ?? null, roughness: 0.95, bumpMap, bumpScale: 1.25 * k, sheen, sheenRoughness: 0.6, sheenColor: new T.Color(c).lerp(new T.Color('#fff'), 0.5) })
}
/** Wool: matt with a soft pale edge. */
export const wool = (c) => std(c, { roughness: 1, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new T.Color(c).lerp(new T.Color('#fff'), 0.45) })
export const ink = (c) => std(c, { roughness: 0.9 })

// ---- shapes -------------------------------------------------------------------------------------
export const box = (w, h, d, mat, x, y, z, r = 0.02, o) => put(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), mat, x, y, z, o)
export const ball = (r, mat, x, y, z, o) => put(new T.SphereGeometry(r, 40, 28), mat, x, y, z, o)
/** Turned on a lathe: [radius, height] points, smoothed (`sharp` keeps the corners). */
export function lathe(pts, mat, x = 0, y = 0, z = 0, { sharp = false, seg = 56, ...o } = {}) {
  const p = pts.map((a) => new T.Vector2(...a))
  return put(new T.LatheGeometry(sharp ? p : new T.SplineCurve(p).getPoints(50), seg), mat, x, y, z, o)
}
export function tube(pts, r, mat, { closed = false, seg = 48, rad = 10, end, ...o } = {}) {
  const c = new T.CatmullRomCurve3(pts.map(V), closed)
  const g = new T.TubeGeometry(c, seg, r, rad, closed)
  if (end !== undefined) {
    // thinner (or thicker) towards its end
    const a = g.attributes.position
    const q = new T.Vector3()
    const v = new T.Vector3()
    for (let i = 0; i <= seg; i++) {
      c.getPointAt(i / seg, q)
      const k = 1 + (end / r - 1) * (i / seg)
      for (let j = 0; j <= rad; j++) {
        v.fromBufferAttribute(a, i * (rad + 1) + j).sub(q).multiplyScalar(k).add(q)
        a.setXYZ(i * (rad + 1) + j, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
  }
  return put(g, mat, 0, 0, 0, o)
}
/** A tube with round ends. */
export function cord(pts, r, mat, o = {}) {
  tube(pts, r, mat, o)
  put(new T.SphereGeometry(r, 14, 10), mat, ...pts[0])
  put(new T.SphereGeometry(o.end ?? r, 14, 10), mat, ...pts.at(-1))
}
export const rod = (a, b, r, mat, r2 = r) => {
  const [p, q] = [V(a), V(b)]
  const o = put(new T.CylinderGeometry(r2, r, p.distanceTo(q), 20), mat)
  o.position.copy(p).lerp(q, 0.5)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
  return o
}
/** A puffy cushion: a rounded block, thinner towards its seams. */
export function pillowShape(w, h, d, { e = 0.42, pinch = 0.35, seg = 64 } = {}) {
  const g = new T.SphereGeometry(1, seg, Math.round(seg * 0.75))
  const a = g.attributes.position
  const uv = g.attributes.uv
  const s = (v) => Math.sign(v) * Math.pow(Math.abs(v), e)
  for (let i = 0; i < a.count; i++) {
    const px = s(a.getX(i))
    const py = s(a.getY(i))
    const q = Math.max(Math.abs(px), Math.abs(py))
    uv.setXY(i, px / 2 + 0.5, py / 2 + 0.5)
    a.setXYZ(i, ((px * w) / 2) * (1 - 0.06 * (1 - Math.abs(py))), ((py * h) / 2) * (1 - 0.06 * (1 - Math.abs(px))), ((a.getZ(i) * d) / 2) * (1 - pinch * Math.pow(q, 6)))
  }
  g.computeVertexNormals()
  return g
}
export const pillow = (w, h, d, mat, x, y, z, { r, s, ...o } = {}) => put(pillowShape(w, h, d, o), mat, x, y, z, { r, s })

/** A pillow in any outline: `out(angle)` is how far its edge is. Flat on x, y; front and back round. */
export function inflated(out, depth, { n = 120, m = 18, back = 1, round = 0.5 } = {}) {
  const pos = []
  const uv = []
  const idx = []
  let most = 0
  for (let i = 0; i < n; i++) most = Math.max(most, out((i / n) * TAU))
  for (const side of [1, -1]) {
    const from = pos.length / 3
    for (let j = 0; j <= m; j++) {
      // closer together towards the edge, where it is round
      const t = Math.sin(((j / m) * Math.PI) / 2)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU
        const r = out(a) * t
        const x = Math.cos(a) * r
        const y = Math.sin(a) * r
        pos.push(x, y, (side * depth * (side < 0 ? back : 1) * Math.pow(Math.max(0, 1 - t * t), round)) / 2)
        uv.push(x / most / 2 + 0.5, y / most / 2 + 0.5)
      }
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const p = from + j * (n + 1) + i
        const q = p + n + 1
        side > 0 ? idx.push(p, q, p + 1, p + 1, q, q + 1) : idx.push(p, p + 1, q, p + 1, q + 1, q)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // front and back share their edge: its normals point outwards
  const N = g.attributes.normal
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU
    for (const f of [0, (m + 1) * (n + 1)]) N.setXYZ(f + m * (n + 1) + i, Math.cos(a), Math.sin(a), 0)
  }
  return g
}
/** A round seam along such an outline. */
export const piping = (out, r, mat, x, y, z, o = {}) =>
  part(x, y, z, () => tube(Array.from({ length: 90 }, (_, i) => [Math.cos((i / 90) * TAU) * out((i / 90) * TAU), Math.sin((i / 90) * TAU) * out((i / 90) * TAU), 0]), r, mat, { closed: true, seg: 220, rad: 8 }), o)

/**
 * A thick soft strip along a path in y and z, `w` wide in x: a hanging blanket, a strap, a seat. Its pattern
 * runs from side to side (u) and along the path (v).
 */
export function strip(path, w, thick, mat, { x = 0, wave = 0, seg = 90, e = 0.3, o } = {}) {
  const c = new T.CatmullRomCurve3(path.map(([y, z]) => new T.Vector3(0, y, z)))
  const ring = 40
  const pos = []
  const uv = []
  const idx = []
  const long = c.getLength()
  const p = new T.Vector3()
  const t = new T.Vector3()
  const s = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k)
  for (let i = 0; i <= seg; i++) {
    const v = i / seg
    c.getPointAt(v, p)
    c.getTangentAt(v, t)
    const [ny, nz] = [t.z, -t.y]
    // rounded off at both ends
    const near = Math.min(v, 1 - v) * long
    const end = near < thick / 2 ? Math.sqrt(Math.max(0.0004, 1 - (1 - near / (thick / 2)) ** 2)) : 1
    for (let j = 0; j <= ring; j++) {
      const a = (j / ring) * TAU
      const u = s(Math.cos(a), 0.12)
      const up = s(Math.sin(a), e) * (thick / 2) * end * Math.pow(Math.max(0, 1 - Math.abs(u) ** 12), 0.4)
      const X = u * (w / 2 - (1 - end) * thick * 0.4)
      const push = up + wave * Math.sin(u * 7 + v * 2) * v
      pos.push(x + X, p.y + ny * push, p.z + nz * push)
      uv.push(u / 2 + 0.5, 1 - v)
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < ring; j++) {
      const a = i * (ring + 1) + j
      const b = a + ring + 1
      // outside out: `mat` is shared, so it can't be made to show both sides here
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return put(g, mat, 0, 0, 0, o)
}

/** Many of one shape: `each(i, o)` sets the place of an Object3D and may give a colour. */
export function many(geo, mat, n, each, { cast = true } = {}) {
  const m = new T.InstancedMesh(geo, mat, n)
  const o = new T.Object3D()
  const c = new T.Color()
  let coloured = false
  for (let i = 0; i < n; i++) {
    o.position.set(0, 0, 0)
    o.rotation.set(0, 0, 0)
    o.scale.set(1, 1, 1)
    const colour = each(i, o)
    if (colour) {
      m.setColorAt(i, c.set(colour))
      coloured = true
    }
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
  }
  if (coloured) m.instanceColor.needsUpdate = true
  m.castShadow = cast
  m.receiveShadow = true
  m.frustumCulled = false
  parent.add(m)
  return m
}
const UP = new T.Vector3(0, 1, 0)
/** Lays an object with its length (y) along `dir` and its flat side (z) towards `out`. */
export function lay(o, dir, out) {
  const y = V(dir).clone().normalize()
  const x = y.clone().cross(V(out)).normalize()
  const z = x.clone().cross(y)
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
}
/** Thick knitting over a surface: `at(u, v)` gives a point. Two slanted stitches make one V. */
export function knit(at, cols, rows, mat, { fat = 0.5, colour, cable } = {}) {
  const E = 1e-3
  const P = (u, v) => V(at(u, v))
  const geo = new T.CapsuleGeometry(1, 1.5, 6, 12)
  geo.scale(1, 1 / 1.75, 1)
  many(geo, mat, cols * rows * 2, (i, o) => {
    const side = i % 2 ? 1 : -1
    const k = i >> 1
    const c = k % cols
    const r = Math.floor(k / cols)
    const [u, v] = [(c + 0.5 + side * 0.23) / cols, (r + 0.5) / rows]
    const p = P(u, v)
    const du = P(u + E, v).sub(P(u - E, v)).multiplyScalar(0.5 / E / cols)
    const dv = P(u, v + E).sub(P(u, v - E)).multiplyScalar(0.5 / E / rows)
    const n = du.clone().cross(dv).normalize()
    const w = du.length()
    const lift = cable ? cable(u, v) * w : 0
    o.position.copy(p).addScaledVector(n, w * 0.08 + lift)
    lay(o, dv.clone().addScaledVector(du, side * 0.42), n)
    o.scale.set(w * fat * 0.52, dv.length() * 0.78, w * fat * 0.5)
    return colour?.(u, v, r, c)
  })
}
/** Soft long hair or fluff on a surface: `at()` gives [point, direction] for each tuft. */
export function fluff(n, at, len, r, mat, colours, curl = 0.35) {
  const g = new T.CapsuleGeometry(1, 2, 3, 6)
  g.scale(1, 0.5, 1)
  many(g, mat, n, (i, o) => {
    const [p, d] = at(i)
    const dir = V(d).clone().normalize().add(new T.Vector3((rnd() - 0.5) * curl * 2, (rnd() - 0.5) * curl, (rnd() - 0.5) * curl * 2)).normalize()
    const l = len * (0.7 + rnd() * 0.6)
    o.position.copy(V(p)).addScaledVector(dir, l * 0.3)
    o.quaternion.setFromUnitVectors(UP, dir)
    o.scale.set(r, l / 2, r)
    return colours[Math.floor(rnd() * colours.length)]
  })
}
/** Threads hanging in a row from a to b. */
export function fringe(a, b, n, len, mat, { r = 0.004, sway = 0.12, out = [0, 0, 0] } = {}) {
  const [p, q] = [V(a), V(b)]
  const g = new T.CapsuleGeometry(1, 2, 4, 8)
  g.scale(1, 0.5, 1)
  many(g, mat, n, (i, o) => {
    o.position.copy(p).lerp(q, n > 1 ? i / (n - 1) : 0.5)
    const l = len * (0.9 + rnd() * 0.2)
    const d = new T.Vector3((rnd() - 0.5) * sway + out[0], -1, (rnd() - 0.5) * sway + out[2]).normalize()
    o.position.addScaledVector(d, l / 2)
    o.quaternion.setFromUnitVectors(UP, d)
    o.scale.set(r, l / 2, r)
  })
}
/** A braid of three strands along a line, as fat slanted stitches lying on the floor. */
export function braid(curve, n, wide, mat, colour, high = 0.55) {
  const geo = new T.CapsuleGeometry(1, 1.3, 6, 12)
  geo.scale(1, 1 / 1.65, 1)
  const p = new T.Vector3()
  const t = new T.Vector3()
  const long = curve.getLength() / n
  many(geo, mat, n * 2, (i, o) => {
    const side = i % 2 ? 1 : -1
    curve.getPointAt((((i >> 1) + (side > 0 ? 0.5 : 0)) / n) % 1, p)
    curve.getTangentAt((((i >> 1) + (side > 0 ? 0.5 : 0)) / n) % 1, t)
    const across = new T.Vector3(t.z, 0, -t.x)
    o.position.copy(p).addScaledVector(across, side * wide * 0.23)
    lay(o, t.clone().addScaledVector(across, side * -0.55), [0, 1, 0])
    o.scale.set(wide * 0.27, long * 0.92, wide * 0.27 * high * 2)
    return colour(i >> 1, side)
  })
}

// ---- things that come back ----------------------------------------------------------------------
export const COVERS = ['#8c2f39', '#2f5d50', '#d9a441', '#3f5f8f', '#c96f4a', '#6d4a7c', '#e2d3b0', '#446b3c', '#b85c7a', '#284b63', '#efe3c8', '#a63d2f', '#5b8a8a', '#d98c8c', '#33415c', '#7f5539']
const PAGES = '#fbf4e4'
/** A standing book with its spine to her: bands and a label. */
export function book(w, h, d, c, x, y, z, turn = 0) {
  const gold = rnd() < 0.5
  const label = rnd() < 0.6
  part(x, y, z, () => {
    box(w, h, d, std(c, { roughness: 0.62, clearcoat: 0.12 }), 0, 0, 0, 0.007)
    if (w <= 0.022) return
    const band = std(gold ? '#e9c77b' : shade(c, 0.22), { roughness: 0.45, metalness: 0.3 })
    for (const q of [0.34, -0.36]) box(w * 1.005, 0.006, 0.012, band, 0, h * q, d / 2 - 0.004, 0.002)
    if (label) box(w * 0.55, h * 0.3, 0.004, std('#f3e8cf'), 0, h * 0.03, d / 2 + 0.001, 0.002)
  }, { r: [0, 0, turn] })
}
export function books(x0, x1, y, z, most, d = 0.17) {
  let x = x0
  while (x < x1 - 0.03) {
    const w = 0.026 + rnd() * 0.034
    const h = most * (0.7 + rnd() * 0.28)
    book(w - 0.0015, h, d * (0.86 + rnd() * 0.14), COVERS[Math.floor(rnd() * COVERS.length)], x + w / 2, y + h / 2, z)
    x += w
  }
}
/** A book lying down: two boards, a round back and its pages. */
export function lying(w, h, d, c, x, y, z, turn) {
  const m = std(c, { roughness: 0.62, clearcoat: 0.12 })
  part(x, y, z, () => {
    for (const s of [-1, 1]) box(w, h * 0.17, d, m, 0, s * h * 0.415, 0, h * 0.08)
    box(h * 0.3, h, d, m, -w / 2 + h * 0.13, 0, 0, h * 0.14)
    box(w * 0.95, h * 0.72, d * 0.93, std(PAGES, { roughness: 0.95 }), 0, 0, 0, 0.004)
  }, { r: [0, turn, 0] })
}
export function leafShape(len, w, { bend = 0.4, fold = 0.35, seg = 20 } = {}) {
  const s = new T.Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(w, len * 0.25, w * 0.9, len * 0.75, 0, len)
  s.bezierCurveTo(-w * 0.9, len * 0.75, -w, len * 0.25, 0, 0)
  const g = new T.ShapeGeometry(s, seg)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) a.setZ(i, -Math.pow(a.getY(i) / len, 2) * len * bend + Math.abs(a.getX(i)) * fold)
  g.computeVertexNormals()
  return g
}
export const GREENS = ['#4f8a4c', '#6aa35a', '#3d7448', '#82b56b']
export const green = (c) => std(c, { side: T.DoubleSide, roughness: 0.5, clearcoat: 0.25 })
export function pot(c, o) {
  lathe([[0.001, 0], [0.12, 0], [0.15, 0.05], [0.18, 0.2], [0.195, 0.26], [0.18, 0.27], [0.165, 0.24]], std(c, { roughness: 0.75 }), 0, 0, 0, o)
  put(new T.CylinderGeometry(0.165, 0.16, 0.02, 40), std('#4a3021', { roughness: 1 }), 0, 0.235, 0)
}
/** The room's leafy plant. */
export const plant = (x, y, z, s, c = '#d98f6c', n = 17) =>
  part(x, y, z, () => {
    pot(c)
    for (let i = 0; i < n; i++) {
      const len = 0.3 + rnd() * 0.24
      const o = put(leafShape(len, 0.075 + rnd() * 0.03), green(GREENS[i % 4]), 0, 0.24, 0)
      o.rotation.order = 'YXZ'
      o.rotation.y = i * 2.4
      o.rotation.x = 0.18 + (i / n) * 0.95
    }
  }, { s })
/** Hanging strands with small leaves, from the rim of a pot at `y`. */
export function trailing(n, y, r, long, { leaf = 0.07, spread = [0, TAU], out = 0.12 } = {}) {
  const shapes = [leafShape(leaf, leaf * 0.42)]
  const mats = [green('#6aa35a'), green('#4f8a4c')]
  for (let i = 0; i < n; i++) {
    const an = spread[0] + ((i * 0.618034) % 1) * (spread[1] - spread[0])
    const l = long * (0.45 + rnd() * 0.55)
    const P = []
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      const q = r + out * Math.sin(t * 2)
      P.push([Math.cos(an) * q, y - t * t * l, Math.sin(an) * q])
    }
    tube(P, 0.004, std('#5d8f52'), { seg: 24, rad: 6 })
    for (let k = 1; k <= 8; k++) {
      const o = put(shapes[0], mats[k % 2], ...P[k])
      o.rotation.set(2.4 + rnd() * 0.8, Math.PI / 2 - an + (k % 2 ? 0.9 : -0.9), rnd() * 0.6)
    }
  }
}
/** A round soft glow in the air, in the evening. Seen only; it lights nothing. */
let halo
export function glow(x, y, z, size, much = 0.5, c = '#ffbf6b') {
  halo ??= texture(128, 128, (g) => {
    const q = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    q.addColorStop(0, 'rgba(255,255,255,1)')
    q.addColorStop(0.35, 'rgba(255,255,255,.32)')
    q.addColorStop(0.7, 'rgba(255,255,255,.06)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(0, 0, 128, 128)
  })
  const o = new T.Sprite(new T.SpriteMaterial({ map: halo, color: c, opacity: much, transparent: true, depthWrite: false }))
  o.position.set(x, y, z)
  o.scale.setScalar(size)
  parent.add(o)
}
/** A flame: warm, or it looks green against the pink wall. */
export const FLAME = new T.Color('#ff7a18').multiplyScalar(3)
export function candle(x, y, z, s, lit, c = '#fff3dc', high = 0.09) {
  const m = glowing(c, '#ffb765', lit ? 0.5 : 0.03, { roughness: 0.3 })
  const h = high / 0.09
  part(x, y, z, () => {
    lathe([[0.001, 0], [0.042, 0], [0.048, 0.01], [0.046, 0.09 * h - 0.004], [0.04, 0.09 * h + 0.004], [0.028, 0.09 * h - 0.004], [0.001, 0.09 * h - 0.006]], m)
    rod([0, 0.08 * h, 0], [0.002, 0.09 * h + 0.018, 0], 0.0022, ink('#4a3a30'))
    if (!lit) return
    put(new T.SphereGeometry(0.0145, 18, 14), new T.MeshBasicMaterial({ color: FLAME }), 0, 0.09 * h + 0.033, 0, { s: [1, 2, 1], cast: false })
    glow(0, 0.09 * h + 0.03, 0.03, 0.26, 0.5)
  }, { s })
}

// ---- outlines for `inflated`: how far the edge is at an angle ------------------------------------
/** From points round the middle, in order. */
export function outline(pts, soft = 0) {
  const n = 360
  const r = new Float32Array(n)
  const at = pts.map(([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)])
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const d = [Math.cos(a), Math.sin(a)]
    for (let k = 0; k < pts.length; k++) {
      const [p, q] = [pts[k], pts[(k + 1) % pts.length]]
      const e = [q[0] - p[0], q[1] - p[1]]
      const det = d[0] * -e[1] + d[1] * e[0]
      if (Math.abs(det) < 1e-12) continue
      const t = (p[0] * -e[1] + p[1] * e[0]) / det
      const s = (d[0] * p[1] - d[1] * p[0]) / det
      if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) r[i] = Math.max(r[i], t)
    }
    if (!r[i]) r[i] = at[0][1]
  }
  let out = r
  if (soft) out = r.map((_, i) => { let s = 0; for (let k = -soft; k <= soft; k++) s += r[(i + k + n) % n]; return s / (2 * soft + 1) })
  return (a) => {
    const x = (((a / TAU) % 1) + 1) % 1 * n
    const i = Math.floor(x)
    return out[i % n] + (out[(i + 1) % n] - out[i % n]) * (x - i)
  }
}
/** A polygon with round corners; the first corner points up. */
export const polygon = (n, r, sharp = 8) => (a) => {
  let s = 0
  for (let k = 0; k < n; k++) s += Math.max(0, Math.cos(a - Math.PI / 2 - ((k + 0.5) / n) * TAU)) ** sharp
  return (r * Math.cos(Math.PI / n)) / s ** (1 / sharp)
}
export const star = (r, inner = 0.6, n = 5, soft = 9) => outline(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i / n / 2) * TAU; const q = r * (i % 2 ? inner : 1.12); return [Math.cos(a) * q, Math.sin(a) * q] }), soft)
export const heart = (r) => outline(Array.from({ length: 120 }, (_, i) => { const t = (i / 120) * TAU; const k = r / 17; return [16 * Math.sin(t) ** 3 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) * k] }), 3)
export const flower = (r, n = 5, deep = 0.22) => (a) => r * (1 - deep + deep * Math.abs(Math.cos(((a - Math.PI / 2) * n) / 2)) ** 0.7)
/** The seam round a pillow of `pillowShape`. */
export const seam = (w, h, e = 0.42) => outline(Array.from({ length: 160 }, (_, i) => {
  const t = (i / 160) * TAU
  const s = (v) => Math.sign(v) * Math.abs(v) ** e
  const [x, y] = [s(Math.cos(t)), s(Math.sin(t))]
  return [((x * w) / 2) * (1 - 0.06 * (1 - Math.abs(y))), ((y * h) / 2) * (1 - 0.06 * (1 - Math.abs(x)))]
}))
/** A flat thick shape with a round edge, facing her: low relief. */
export function relief(points, thick, mat, x = 0, y = 0, z = 0, o = {}) {
  const s = new T.Shape(points.map((p) => new T.Vector2(...p)))
  const b = Math.min(thick * 0.45, 0.006)
  const g = new T.ExtrudeGeometry(s, { depth: thick - b, bevelEnabled: true, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelThickness: b, bevelSegments: 4, curveSegments: 24 })
  return put(g, mat, x, y, z, o)
}
/** See-through glass: what is behind it stays visible in the cut-out piece too. */
export const glass = (c = '#dcecef', o = 0.26) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: o, depthWrite: false })
export const felt = (c) => wool(c)
