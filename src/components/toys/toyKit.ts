import * as T from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * What the toys of T-0277 are made of: soft balls, tubes and fins in the creatures' felt
 * (`creatures/felt.ts`). One model serves the pictures (`still`, as fine as can be) and the toys that
 * move (`high` on a computer, `low` on a phone), which `bakeToy.ts` then melts into a few pieces.
 */
export type Detail = 'still' | 'high' | 'low'
export type V3 = [number, number, number]
type Size = number | V3
export type Look = string | T.Material

export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export function G(p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: Size = 1): T.Group {
  const g = new T.Group()
  g.position.set(...p)
  g.rotation.set(...r)
  if (Array.isArray(s)) g.scale.set(...s)
  else g.scale.setScalar(s)
  return g
}
export const mix = (a: string, b: string, k: number) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString()

// ---- materials: one per colour; the renderer of the pictures gives the shiny ones a room to mirror
const memo = new Map<string, unknown>()
function keep<R>(key: string, make: () => R): R {
  if (!memo.has(key)) memo.set(key, make())
  return memo.get(key) as R
}
let room: T.Texture | null = null
export const mirrorRoom = (sky: T.Texture) => {
  room = sky
}
const mirrors = (envMapIntensity: number) => (room ? { envMap: room, envMapIntensity } : {})
/** How much of the pale sheen a colour shows: dark felt stays dark. */
export const sheenOf = (c: T.Color) => Math.max(0.1, Math.min(1, (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 - 0.012) / 0.033))
const PALE = '#fff0dc'
export const felt = (c: string) =>
  keep(`f${c}`, () => new T.MeshPhysicalMaterial({ color: c, roughness: 1, sheen: 1, sheenRoughness: 0.55, sheenColor: new T.Color(PALE).multiplyScalar(sheenOf(new T.Color(c)) * 0.6) }))
export const bead = (c = '#241d22') => keep(`b${c}`, () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, ...mirrors(0.7) }))
export const satin = (c: string) => keep(`s${c}`, () => new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, ...mirrors(0.35) }))
export const glow = (c: string, much = 1) => keep(`g${c}${much}`, () => new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: much, roughness: 0.6 }))
const looks = (c: Look) => (typeof c === 'string' ? felt(c) : c)

// ---- shapes
/** The kit at one level of detail. */
export function kit(detail: Detail) {
  const still = detail === 'still'
  const high = detail === 'high'
  const add = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, p: V3 = [0, 0, 0], s: Size = 1, r: V3 = [0, 0, 0]) => {
    const m = new T.Mesh(geo, mat)
    m.position.set(...p)
    m.rotation.set(...r)
    if (Array.isArray(s)) m.scale.set(...s)
    else m.scale.setScalar(s)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  /** a ball with corners enough for its size; `fine` where one ball shows through another and its edge is seen */
  const round = (size: number, fine: boolean): T.SphereGeometry => {
    const [w, h] = still ? [40, 28] : fine ? (high ? [32, 22] : [26, 18]) : size > 0.15 ? (high ? [20, 14] : [16, 10]) : size > 0.07 ? (high ? [12, 8] : [9, 6]) : size > 0.03 ? (high ? [9, 6] : [6, 5]) : high ? [6, 5] : [5, 4]
    return keep(`o${w},${h}`, () => new T.SphereGeometry(1, w, h))
  }
  const ball = (g: T.Object3D, c: Look, p: V3, s: Size, r?: V3, fine = false) => {
    const m = add(g, round(Array.isArray(s) ? Math.max(...s) : s, fine), looks(c), p, s, r)
    m.userData.ball = true
    return m
  }
  const caps = (g: T.Object3D, c: Look, p: V3, rad: number, len: number, r?: V3) => {
    const [a, b] = still ? [10, 24] : high ? [3, 9] : [2, 7]
    return add(g, keep(`c${rad},${len},${a}`, () => new T.CapsuleGeometry(rad, len, a, b)), looks(c), p, 1, r)
  }
  /** a tube through points; `r` a number or a function of 0..1 */
  const tube = (g: T.Object3D, c: Look, pts: V3[], r: number | ((t: number) => number), { seg = 40, sides = 14, ends = true, fine = false } = {}) => {
    const f = typeof r === 'function' ? r : () => r
    const thin = f(0.5) < 0.022
    if (!still) {
      seg = Math.min(seg, thin ? (high ? 9 : 6) : (high ? 14 : 9) * (fine ? 2 : 1))
      sides = Math.min(sides, thin ? (high ? 5 : 3) : high ? 9 : 6)
      if (thin && f(0) < 0.01) ends = false
    }
    const curve = new T.CatmullRomCurve3(pts.map((p) => V(...p)))
    const geo = new T.TubeGeometry(curve, seg, 1, sides, false)
    const pos = geo.attributes.position
    const at = V(0, 0, 0)
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, at)
      const k = f(i / seg)
      for (let j = 0; j <= sides; j++) {
        const n = i * (sides + 1) + j
        pos.setXYZ(n, at.x + (pos.getX(n) - at.x) * k, at.y + (pos.getY(n) - at.y) * k, at.z + (pos.getZ(n) - at.z) * k)
      }
    }
    geo.computeVertexNormals()
    add(g, geo, looks(c))
    if (ends) {
      ball(g, c, pts[0], f(0))
      ball(g, c, pts[pts.length - 1], f(1))
    }
  }
  /** a ball pushed into shape: `f` gives where each point goes */
  const shape = (f: (v: T.Vector3) => V3, fine = 16) => {
    let g: T.BufferGeometry = new T.IcosahedronGeometry(1, still ? fine : high ? 4 : 2)
    g.deleteAttribute('uv')
    g.deleteAttribute('normal')
    g = mergeVertices(g, 1e-4)
    const p = g.attributes.position
    const v = V(0, 0, 0)
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(v.fromBufferAttribute(p, i)))
    g.computeVertexNormals()
    return g
  }
  const pw = (n: number, e: number) => Math.sign(n) * Math.abs(n) ** e
  /** a cushion with rounded edges; a lower `sq` is boxier */
  const block = (sq = 0.45) => keep(`k${sq}${detail}`, () => shape((v) => [pw(v.x, sq), pw(v.y, sq), pw(v.z, sq)], 24))
  /** a turned shape: a rounded cone, a beak, a tuft */
  const turned = (pts: [number, number][], fine: number) => {
    const n = still ? fine : high ? 9 : 6
    return keep(`t${pts.join()}${n}`, () => new T.LatheGeometry(new T.SplineCurve(pts.map((q) => new T.Vector2(...q))).getPoints(n).reverse(), n))
  }
  /** eyes like the creatures': a black bead and its highlight */
  const eyes = (g: T.Object3D, x: number, y: number, z: number, r: number, closed = false) => {
    for (const s of [-1, 1]) {
      if (closed) {
        tube(g, '#3a2e2a', [[s * x - r, y, z + r * 0.3], [s * x, y - r * 0.55, z + r * 0.55], [s * x + r, y, z + r * 0.3]], r * 0.17, { seg: 12, sides: 6 })
        continue
      }
      ball(g, bead(), [s * x, y, z], [r, r * 1.05, r * 0.72], [0, s * 0.35, 0])
      ball(g, glow('#ffffff', 0.7), [s * x - r * 0.28, y + r * 0.38, z + r * 0.62], r * 0.27)
    }
  }
  const smile = (g: T.Object3D, y: number, z: number, w: number, c = '#5a4038') => {
    for (const s of [-1, 1]) tube(g, c, [[0, y, z], [s * w * 0.25, y - w * 0.22, z + 0.002], [s * w * 0.5, y - w * 0.1, z - 0.004]], w * 0.055, { seg: 10, sides: 6 })
  }
  /** a group that can move by itself, turning round `pivot`; what goes into it keeps the places it had without */
  const part = (parent: T.Object3D, name: string, pivot: V3 = [0, 0, 0]) => {
    const outer = G(pivot)
    outer.name = `part:${name}`
    const inner = G([-pivot[0], -pivot[1], -pivot[2]])
    outer.add(inner)
    parent.add(outer)
    return inner
  }
  return { detail, still, high, add, ball, caps, tube, shape, block, turned, eyes, smile, part }
}
export type Kit = ReturnType<typeof kit>
