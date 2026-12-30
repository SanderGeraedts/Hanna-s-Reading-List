// The crocheted yarn of the blanket (T-0293): the model behind the pictures Hanna approved on
// 29 December 2026, as geometry only. Units: a square with its cream edge is SIDE wide.
import * as T from 'three'

export const V = (x, y, z = 0) => new T.Vector3(x, y, z)
let seed = 7
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
export const reseed = (s) => void (seed = s)
const j = (a) => (rnd() - 0.5) * 2 * a

/** The outer side of ring r; ring 5 is the cream one. */
export const ringEdge = (r) => (r ? 0.3 + r : 0.3)
export const SIDE = ringEdge(5) * 2 + 0.42
// the small unevenness of hand work; in whole waves per square, so squares side by side fit
const W = (2 * Math.PI) / SIDE

export class Geo {
  constructor() {
    this.p = []
    this.n = []
    this.u = []
    this.i = []
    this.h = []
  }
  /** The yarn and its loose hairs. */
  build(uneven = true) {
    if (uneven)
      for (const q of [this.p, this.h])
        for (let i = 0; i < q.length; i += 3) {
          const x = q[i]
          const y = q[i + 1]
          q[i] += 0.045 * Math.sin(y * 4 * W + 0.6) + 0.022 * Math.sin(x * 6 * W + y * 9 * W)
          q[i + 1] += 0.045 * Math.sin(x * 4 * W + 1.1) + 0.022 * Math.sin(x * 9 * W - y * 7 * W)
          q[i + 2] += 0.05 * Math.sin(x * 3 * W + y * 2 * W)
        }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2))
    g.setIndex(this.i)
    const f = new T.BufferGeometry()
    f.setAttribute('position', new T.Float32BufferAttribute(this.h, 3))
    return { g, f }
  }
}

function frames(pts) {
  const t = pts.map((_, i) => pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize())
  let n = Math.abs(t[0].z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0)
  return t.map((tt) => {
    n = n.clone().addScaledVector(tt, -n.dot(tt)).normalize()
    return [n, tt.clone().cross(n)]
  })
}

function tube(G, pts, rad, rs = 8, u0 = 0) {
  const F = frames(pts)
  const b = G.p.length / 3
  let len = u0
  pts.forEach((p, i) => {
    if (i) len += p.distanceTo(pts[i - 1])
    const r = rad * Math.min(1, Math.min(i, pts.length - 1 - i) / 2 + 0.35)
    const [n, m] = F[i]
    for (let k = 0; k <= rs; k++) {
      const a = (k / rs) * 6.2832
      const c = Math.cos(a)
      const s = Math.sin(a)
      const [x, y, z] = [n.x * c + m.x * s, n.y * c + m.y * s, n.z * c + m.z * s]
      G.p.push(p.x + x * r, p.y + y * r, p.z + z * r)
      G.n.push(x, y, z)
      G.u.push(len * 1.6, k / rs)
      if (k < rs && rnd() < 0.011 && z > -0.3) {
        const L = 0.05 + rnd() * 0.12
        const q = V(p.x + x * r, p.y + y * r, p.z + z * r)
        const d = V(x + j(0.9), y + j(0.9), z * 0.6 + j(0.5)).normalize()
        for (let h = 0; h < 3; h++) {
          const w = q.clone().addScaledVector(d, L / 3)
          G.h.push(q.x, q.y, q.z, w.x, w.y, w.z)
          q.copy(w)
          d.add(V(j(0.7), j(0.7), j(0.5))).normalize()
        }
      }
    }
  })
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < rs; k++) {
      const a = b + i * (rs + 1) + k
      const c = a + rs + 1
      G.i.push(a, a + 1, c, c, a + 1, c + 1)
    }
}

/** A yarn: plies twisted round each other along a smooth curve. */
export function yarn(G, ctrl, R, { plies = 4, tw = 2.3 } = {}) {
  const c = new T.CatmullRomCurve3(ctrl, false, 'centripetal')
  const L = c.getLength()
  const n = Math.max(8, Math.ceil(L / 0.035))
  const P = c.getSpacedPoints(n)
  const F = frames(P)
  const ph = rnd() * 6.28
  for (let q = 0; q < plies; q++)
    tube(
      G,
      P.map((p, i) => {
        const a = ph + (q / plies) * 6.2832 + ((i / n) * L * tw * 6.2832) / 2.3
        const [u, v] = F[i]
        const o = R * 0.52
        return p.clone().addScaledVector(u, Math.cos(a) * o).addScaledVector(v, Math.sin(a) * o)
      }),
      R * 0.56,
      7,
      rnd() * 9,
    )
}

/** A chain of V loops along a path, like the top of a crocheted row. */
export function chain(G, path, w, R, z) {
  const c = path.length > 2 ? new T.CatmullRomCurve3(path, false, 'centripetal') : new T.LineCurve3(path[0], path[1])
  const L = c.getLength()
  const n = Math.max(1, Math.round(L / w))
  for (let i = 0; i < n; i++) {
    const a = c.getPointAt(i / n)
    const d = c.getPointAt((i + 1) / n).clone().sub(a)
    const s = V(-d.y, d.x).normalize()
    const X = R * 1.02
    for (const k of [-1, 1]) {
      const at = (t, o, h) => a.clone().addScaledVector(d, t).addScaledVector(s, k * o).add(V(j(0.01), j(0.01), z + h))
      yarn(G, [at(-0.2, X * 0.05, -0.1), at(0.1, X * 0.55, 0.05), at(0.5, X * 1.12, 0.1), at(0.88, X * 0.95, 0.06), at(1.14, X * 0.3, -0.05)], R)
    }
  }
}

export const rot = (p, q) => {
  for (let i = 0; i < q; i++) p = V(-p.y, p.x, p.z)
  return p
}

/** One stitch of a cluster, from b up to t, on side q. */
export function stitch(G, b, t, q, R) {
  const dir = t.clone().sub(b)
  const s = V(dir.y, -dir.x).normalize()
  const at = (u, o, z) => rot(b.clone().addScaledVector(dir, u).addScaledVector(s, o).add(V(j(0.018), j(0.018), z)), q)
  const o = R * 0.82
  yarn(G, [at(-0.1, -o * 0.3, -0.12), at(0.2, -o, 0.1), at(0.5, -o * 0.9, 0.2), at(0.8, -o * 0.75, 0.2), at(1.02, -o * 0.5, 0.06)], R)
  yarn(G, [at(-0.1, o * 0.3, -0.12), at(0.2, o, 0.1), at(0.5, o * 0.9, 0.2), at(0.8, o * 0.75, 0.2), at(1.02, o * 0.5, 0.06)], R)
  yarn(G, [at(0.36, -o * 1.9, 0.02), at(0.45, -o * 0.9, 0.31), at(0.58, o * 0.8, 0.33), at(0.68, o * 1.9, 0.04)], R * 0.92)
}

/** Ring r (1 to 5) as its four sides: top, left, bottom, right, each with the corner it ends in. */
export function ring(r) {
  const R = 0.142
  const d = ringEdge
  const sides = []
  for (let q = 0; q < 4; q++) {
    const G = new Geo()
    for (let k = 0; k < r; k++) {
      const f = r > 1 ? (k / (r - 1)) * 2 - 1 : 0
      const w = r > 1 ? ((2 * d(r)) / r) * 0.93 : 2.1
      const bx = f * d(r - 1)
      const cx = f * (d(r) - 0.02 - w / 2)
      const by = d(r - 1) - 0.14
      const ty = d(r) - 0.1
      for (let m = -1; m <= 1; m++) stitch(G, V(bx + m * (r > 1 ? 0.27 : 0.24), by), V(cx + (m * w) / 3, ty - Math.abs(m) * 0.03), q, R)
      chain(G, [rot(V(cx + w / 2, ty + 0.05), q), rot(V(cx - w / 2, ty + 0.05), q)], w / 3, R * 0.95, 0.2)
    }
    const c = d(r) - 0.05
    chain(G, [rot(V(c - 0.02, c - 0.28), q), rot(V(c - 0.06, c - 0.06), q), rot(V(c - 0.28, c - 0.02), q)], 0.3, R * 0.85, 0.14)
    sides.push(G.build())
  }
  return sides
}

/** The cream joins round one square. Two squares share one: both draw the same, so they fit. */
export function joins() {
  const H = SIDE / 2
  const G = new Geo()
  for (const s of [-1, 1]) {
    reseed(5)
    chain(G, [V(-H, s * H), V(H, s * H)], 0.44, 0.13, 0.2)
    reseed(9)
    chain(G, [V(s * H, -H), V(s * H, H)], 0.44, 0.13, 0.2)
  }
  return G.build()
}

export function coil(G, r, R, z) {
  const p = []
  const turns = Math.max(1, r / (R * 1.75))
  for (let i = 0; i <= turns * 18; i++) {
    const a = (i / 18) * 6.2832
    const q = r * (i / (turns * 18))
    p.push(V(Math.cos(a) * q, Math.sin(a) * q, z + 0.12 * (1 - q / r)))
  }
  yarn(G, p, R)
}

/** A season's shape in its two colour parts. */
export function motif(kind) {
  const G = new Geo()
  const H = new Geo()
  const R = 0.105
  const Z = 0.38
  const P = (a, r, z = Z) => V(Math.cos(a) * r, Math.sin(a) * r, z)
  if (kind === 'spring') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.2832 + Math.PI / 2
      for (const [s, z] of [[1, 0], [0.68, 0.08], [0.36, 0.14]]) {
        const pt = []
        for (let k = 0; k <= 14; k++) {
          const t = (k / 14) * 6.2832 + Math.PI
          const x = 0.98 + Math.cos(t) * 0.58 * s
          const y = Math.sin(t) * 0.52 * s
          pt.push(V(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), Z + z))
        }
        yarn(G, pt, R * 1.25)
      }
    }
    coil(H, 0.36, R * 1.05, Z + 0.2)
  }
  if (kind === 'summer') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832
      const l = i % 2 ? 1.35 : 1.62
      for (const k of [-1, 1]) yarn(H, [P(a + k * 0.2, 0.72, Z - 0.05), P(a + k * 0.13, 1.0, Z + 0.12), P(a, l, Z + 0.05), P(a - k * 0.03, l - 0.16, Z - 0.1)], R * 1.15)
    }
    coil(G, 0.86, R * 1.25, Z + 0.1)
  }
  if (kind === 'winter') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832 + Math.PI / 6
      chain(G, [P(a, 0.12, 0), P(a, 1.68, 0)], 0.27, R * 0.92, Z + 0.05)
      for (const [r, l] of [[0.72, 0.42], [1.12, 0.42]])
        for (const k of [-1, 1]) {
          const b = P(a, r, 0)
          chain(G, [b, b.clone().add(V(Math.cos(a + k * 0.95) * l, Math.sin(a + k * 0.95) * l))], 0.24, R * 0.8, Z)
        }
    }
    coil(H, 0.2, R, Z + 0.2)
  }
  if (kind === 'autumn') {
    const tip = 1.62
    const wid = (y) => 0.98 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (y + 1.15) / (tip + 1.15)))), 0.8) * (1 - 0.22 * (y / tip))
    const a = -0.55
    const w = (x, y, z = 0) => V(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), Z + z)
    for (let y = -1.0; y < 1.15; y += 0.215)
      for (const k of [-1, 1]) {
        const x = wid(y + 0.18)
        yarn(G, [w(0, y, 0.02), w(k * x * 0.5, y + 0.2, 0.13), w(k * x * 0.97, y + 0.36, 0.02)], R * 1.12)
      }
    for (const k of [-1, 1]) {
      const p = []
      for (let i = 0; i <= 16; i++) {
        const y = -1.1 + (i / 16) * (tip + 1.1)
        p.push(w(k * wid(y), y + (i / 16) * 0.12, -Z))
      }
      chain(G, p, 0.25, R * 0.8, Z + 0.03)
    }
    chain(H, [w(0, -1.62, -Z), w(0, -0.6, -Z), w(0, 1.35, -Z)], 0.25, R * 0.8, Z + 0.17)
  }
  return [G.build(), H.build()]
}

/** The moon of a sleep read. */
export function moon() {
  const G = new Geo()
  for (let q = 0; q < 5; q++) {
    const p = []
    const f = q / 4
    for (let i = 0; i <= 22; i++) {
      const a = 0.85 + (i / 22) * (6.2832 - 1.7)
      const k = (i / 22) * 2 - 1
      const ox = Math.cos(a) * 0.66
      const oy = Math.sin(a) * 0.66
      const ix = 0.43 - 0.55 * (1 - k * k)
      p.push(V(ox + (ix - ox) * f, oy + (oy * 0.96 - oy) * f, 0.5 + 0.16 * Math.sin(f * 3.14)))
    }
    yarn(G, p, 0.085)
  }
  return [G.build()]
}

/** A ball of wool: thick windings on a round core, as in the approved basket. */
export function ball(seed) {
  reseed(seed)
  // its windings reach to 1.065 of this; the picture shows 2.45 to each side (`box` in render.js)
  const B = 2.28
  const parts = [new T.SphereGeometry(B, 64, 48)]
  for (let i = 0; i < 40; i++) parts.push(new T.TorusGeometry(B * (0.99 - 0.12 * rnd()), B * 0.075, 12, 120).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rnd() * 3.2, rnd() * 3.2, rnd() * 3.2))))
  return parts.map((g) => ({ g, f: new T.BufferGeometry() }))
}

/** Fibre streaks, for the bumps in the yarn. */
export function fibre() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  x.fillStyle = '#808080'
  x.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    const v = (rnd() * 255) | 0
    x.strokeStyle = `rgba(${v},${v},${v},.35)`
    x.lineWidth = 0.6 + rnd() * 1.6
    const X = rnd() * 256
    const Y = rnd() * 256
    const L = 60 + rnd() * 120
    for (const o of [-256, 0, 256])
      for (const oy of [-256, 0, 256]) {
        x.beginPath()
        x.moveTo(X + o, Y + oy)
        x.lineTo(X + L + o, Y + L * 0.45 + oy)
        x.stroke()
      }
  }
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
