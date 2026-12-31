// The kit of the games' toys (T-0280): felt, satin and paint in the creatures' style, their shapes, and the camera.
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, shoot, sky } from '../sweets-art/stage.js'
export { T, shoot, sky }
export const V = (x, y, z) => new T.Vector3(x, y, z)
export const G = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const g = new T.Group(); g.position.set(...p); g.rotation.set(...r); g.scale.set(...(Array.isArray(s) ? s : [s, s, s])); return g }
export const rng = (seed) => { let a = 0; for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString()
const lum = (c) => { const k = new T.Color(c); return k.r * 0.2126 + k.g * 0.7152 + k.b * 0.0722 }
const memo = new Map()
const keep = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) }
/** the creatures' felt: rough, a pale sheen at its edges, dark felt stays dark */
export const felt = (c) => keep('f' + c, () => new T.MeshPhysicalMaterial({ color: c, roughness: 1, sheen: 1, sheenRoughness: 0.55, sheenColor: new T.Color('#fff0dc').multiplyScalar(Math.max(0.1, Math.min(1, (lum(c) - 0.012) / 0.033)) * 0.6) }))
export const bead = (c = '#241d22') => keep('b' + c, () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMap: sky, envMapIntensity: 0.7 }))
export const satin = (c) => keep('s' + c, () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, envMap: sky, envMapIntensity: 0.35 }))
export const paint = (c, o = {}) => keep('p' + c + JSON.stringify(o), () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.75, envMap: sky, envMapIntensity: 0.2, ...o }))
export const glow = (c, k = 1) => keep('g' + c + k, () => new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.6 }))
export const water = (c = '#8fc3cf') => keep('w' + c, () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMap: sky, envMapIntensity: 0.8 }))
export function add(parent, geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const m = new T.Mesh(geo, mat)
  m.position.set(...p); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export const BALL = new T.SphereGeometry(1, 40, 28)
export const ball = (g, c, p, s, r) => add(g, BALL, typeof c === 'string' ? felt(c) : c, p, s, r)
export const caps = (g, c, p, rad, len, r) => add(g, keep(`c${rad},${len}`, () => new T.CapsuleGeometry(rad, len, 10, 24)), typeof c === 'string' ? felt(c) : c, p, 1, r)
/** a tube through points; `r` a number or a function of 0..1 */
export function tube(g, c, pts, r, { seg = 40, sides = 14, caps: ends = true, closed = false } = {}) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => V(...p)), closed)
  const geo = new T.TubeGeometry(curve, seg, 1, sides, closed)
  const f = typeof r === 'function' ? r : () => r
  const pos = geo.attributes.position
  const at = V(0, 0, 0)
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, at); const k = f(i / seg); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; pos.setXYZ(n, at.x + (pos.getX(n) - at.x) * k, at.y + (pos.getY(n) - at.y) * k, at.z + (pos.getZ(n) - at.z) * k) } }
  geo.computeVertexNormals()
  const mat = typeof c === 'string' ? felt(c) : c
  add(g, geo, mat)
  if (ends && !closed) { add(g, BALL, mat, pts[0], f(0)); add(g, BALL, mat, pts.at(-1), f(1)) }
}
/** a ball pushed into shape: f gives where each point goes */
export function shape(f, detail = 16) {
  let g = new T.IcosahedronGeometry(1, detail)
  g.deleteAttribute('uv'); g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-4)
  const p = g.attributes.position, v = V(0, 0, 0)
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(v.fromBufferAttribute(p, i)))
  g.computeVertexNormals()
  return g
}
const pw = (n, e) => Math.sign(n) * Math.abs(n) ** e
/** a soft block: a cushion with rounded edges, square lower is boxier */
export const block = (sq = 0.45) => keep('k' + sq, () => shape((v) => [pw(v.x, sq), pw(v.y, sq), pw(v.z, sq)], 24))
export const lathe = (pts, n = 56) => new T.LatheGeometry(new T.SplineCurve(pts.map((p) => new T.Vector2(...p))).getPoints(70), n)
/** bumpy ball: a crown, a cloud, moss */
export const lumpy = (seed, k = 0.12, n = 3.2) => keep(`l${seed},${k},${n}`, () => {
  const r = rng('l' + seed), a = Array.from({ length: 14 }, () => V(r() - 0.5, r() - 0.5, r() - 0.5).normalize())
  return shape((v) => { let m = 0; for (const d of a) m = Math.max(m, Math.exp(-(1 - v.dot(d)) * n * 3)); const s = 1 - k + m * k * 1.6; return [v.x * s, v.y * s, v.z * s] }, 20)
})
/** eyes like feltEyes: a black bead and its highlight */
export function eyes(g, x, y, z, r, closed = false) {
  for (const s of [-1, 1]) {
    if (closed) { tube(g, '#3a2e2a', [[s * x - r, y, z + r * 0.3], [s * x, y - r * 0.55, z + r * 0.55], [s * x + r, y, z + r * 0.3]], r * 0.17, { seg: 12, sides: 6 }); continue }
    ball(g, bead(), [s * x, y, z], [r, r * 1.05, r * 0.72], [0, s * 0.35, 0])
    ball(g, glow('#ffffff', 0.7), [s * x - s * r * 0.28 * 0 - r * 0.28, y + r * 0.38, z + r * 0.62], r * 0.27)
  }
}
export const smile = (g, y, z, w, c = '#5a4038') => { for (const s of [-1, 1]) tube(g, c, [[0, y, z], [s * w * 0.25, y - w * 0.22, z + 0.002], [s * w * 0.5, y - w * 0.1, z - 0.004]], w * 0.055, { seg: 10, sides: 6 }) }
/** a camera without perspective, `up` degrees above the ground, `h` units high, looking at (x, y) */
export function cam(w, h, up, at = [0, 0, 0]) {
  const c = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 400), a = (up * Math.PI) / 180
  c.position.set(at[0], at[1] + Math.sin(a) * 100, at[2] + Math.cos(a) * 100)
  c.lookAt(...at)
  return c
}
/** what a toy stands on in a picture of its own: a soft round shadow, the same under one that moves */
let dim
export function softShadow(parent, w, d, much = 0.34, p = [0, 0.002, 0]) {
  if (!dim) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) k.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 1.6})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); dim = new T.CanvasTexture(c) }
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: '#3a2a22', alphaMap: null, map: dim, transparent: true, opacity: much, depthWrite: false }))
  m.rotation.x = -Math.PI / 2; m.position.set(...p); m.renderOrder = -1
  parent.add(m)
}
/** one toy as a see-through picture; answers a canvas */
export function picture(obj, { w, h, px, up = 14, at = [0, 0, 0], samples = 48, floor = [1.15, 0.75], much = 0.42, ...o }) {
  const s = new T.Scene()
  s.add(obj, new T.HemisphereLight('#fffaf2', '#e6d3c4', o.fill ?? 1.15))
  if (floor) softShadow(s, floor[0], floor[1], much, [0, 0.002, 0.04])
  return shoot(s, cam(w, h, up, at), Math.round(w * px), Math.round(h * px), { samples, size: Math.max(w, h), at: [0, h * 0.3, 0], map: 2048, keyMuch: 2.3, domeMuch: 1.55, soft: 0.3, ...o })
}
