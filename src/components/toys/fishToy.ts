import * as T from 'three'
import type { FishColours, FishKind } from '#/lib/fishKinds'
import { G, V, bead, felt, glow, kit, mix } from './toyKit'
import type { Detail, Kit, V3 } from './toyKit'

/**
 * The aquarium's fish as round toys (T-0277, approved by Hanna on 31 December 2026): the twelve kinds
 * of `FISH_PALETTES`, the nose to +x, a body about 1 long. The marks lie in the body's own colour:
 * fine points of colour for the pictures, a small painted skin for the ones that move.
 * After a change: `pnpm run render:toys`.
 */
type P2 = [number, number]
type Paint = (x: number, y: number, z: number) => string
type Form = (v: T.Vector3) => V3

const painted = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new T.Color('#fff0dc'), clearcoat: 0.12, clearcoatRoughness: 0.5 })
const finLooks = new Map<string, T.Material>()
const finFelt = (c: string) => {
  if (!finLooks.has(c)) finLooks.set(c, new T.MeshPhysicalMaterial({ color: c, roughness: 0.7, sheen: 0.6, sheenColor: new T.Color('#fff0dc'), side: T.DoubleSide }))
  return finLooks.get(c)!
}
/** What the skin of a moving fish is painted from: the form's place and colour for a point of the unit ball. */
export interface Skin {
  form: Form
  paint: Paint
}

/** a body with its marks in it: `form` shapes a unit ball (x to the nose), `paint` answers the colour of a point of it */
function body(k: Kit, g: T.Object3D, form: Form, paint: Paint) {
  const geo = new T.SphereGeometry(1, ...(k.still ? ([260, 190] as const) : k.high ? ([24, 22] as const) : ([16, 16] as const)))
  geo.rotateZ(Math.PI / 2)
  const p = geo.attributes.position
  const v = V(0, 0, 0)
  const colour = new T.Color()
  const out = k.still ? new Float32Array(p.count * 3) : null
  for (let i = 0; i < p.count; i++) {
    const q = form(v.fromBufferAttribute(p, i))
    if (out) {
      soft(paint, q, colour)
      out.set([colour.r, colour.g, colour.b], i * 3)
    }
    p.setXYZ(i, ...q)
  }
  if (out) geo.setAttribute('color', new T.BufferAttribute(out, 3))
  geo.computeVertexNormals()
  const m = k.add(g, geo, painted)
  m.userData.skin = { form, paint } satisfies Skin
  return m
}
// a mark's edge is soft: the colours round a point, mixed (each colour's name is read only once: a skin asks 120,000 times)
const inks = new Map<string, T.Color>()
const ink = (c: string) => {
  let k = inks.get(c)
  if (!k) inks.set(c, (k = new T.Color(c)))
  return k
}
export function soft(paint: Paint, q: V3, into: T.Color, taps = 9, wide = 1) {
  into.setRGB(0, 0, 0)
  for (let i = 0; i < taps; i++) {
    const a = i * 2.4
    const r = i ? (0.004 + 0.0009 * i) * wide : 0
    into.add(ink(paint(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, q[2])))
  }
  into.multiplyScalar(1 / taps)
}

export function fish(kind: FishKind, { body: B, fin: F, accent: A }: FishColours, detail: Detail = 'still', { closed = false } = {}): T.Group {
  const k = kit(detail)
  const { add, ball, tube, part } = k
  const g = G()
  const tail = part(g, 'tail', [-0.42, 0, 0])
  const fins = part(g, 'fins')
  const TAIL: V3 = [-0.42, 0, 0]

  /** a soft fin from an outline (x, y), with pressed rays from `from` */
  const fin = (into: T.Object3D, c: string, pts: P2[], { thick = 0.035, from, rays = 6, at = [0, 0, 0] }: { thick?: number; from?: P2; rays?: number; at?: V3 } = {}) => {
    const s = new T.Shape(new T.SplineCurve([...pts, pts[0]].map((q) => new T.Vector2(...q))).getPoints(k.still ? 70 : pts.length * (k.high ? 5 : 3)))
    const geo = new T.ExtrudeGeometry(s, { depth: thick * 0.5, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: 0.018, bevelSegments: k.still ? 4 : 1, curveSegments: 40 })
    const h = G([at[0], at[1], at[2] - thick * 0.25])
    into.add(h)
    add(h, geo, finFelt(c))
    if (from)
      for (let i = 0; i < rays; i++) {
        const t = pts[Math.round(((i + 0.8) / (rays + 0.6)) * (pts.length - 1))]
        const e: P2 = [from[0] + (t[0] - from[0]) * 0.86, from[1] + (t[1] - from[1]) * 0.86]
        const a: P2 = [from[0] + (e[0] - from[0]) * 0.25, from[1] + (e[1] - from[1]) * 0.25]
        if (k.still) tube(h, mix(c, '#4a3050', 0.22), [[...a, thick * 1.02], [...e, thick * 1.0]], 0.006, { seg: 6, sides: 5 })
        else add(h, ray(a, e, thick * 1.12), felt(mix(c, '#4a3050', 0.16)))
      }
    return h
  }
  const eye = (x: number, y: number, z: number, r: number) => {
    const eyes = part(g, 'eyes', [0, y, 0])
    for (const s of [1, -1]) {
      if (closed) {
        tube(g, '#3a2e3a', [[x - r, y, s * z], [x, y - r * 0.6, s * (z + 0.012)], [x + r, y, s * z]], r * 0.18, { seg: 10, sides: 6 })
        continue
      }
      ball(g, '#fbf5ea', [x, y, s * (z - 0.012)], [r * 1.35, r * 1.35, r * 0.75])
      ball(eyes, bead(), [x + r * 0.08, y, s * z], [r, r, r * 0.78])
      ball(eyes, glow('#ffffff', 0.7), [x + r * 0.36, y + r * 0.4, s * (z + r * 0.62)], r * 0.29)
    }
  }
  const grin = (x: number, y: number, z: number, w = 0.05) => tube(g, '#6a4250', [[x + w * 0.9, y + w * 0.2, z * 0.35], [x + w * 0.35, y - w * 0.35, z * 0.8], [x - w * 0.6, y - w * 0.05, z]], 0.008, { seg: 10, sides: 6 })
  const side = (y = -0.08, x = 0.03, z = 0.2, c = F) => {
    const p = fin(fins, c, [[0, 0], [-0.1, 0.05], [-0.22, -0.02], [-0.2, -0.13], [-0.08, -0.12]], { thick: 0.03, from: [0, -0.02], rays: 3, at: [x, y, z] })
    p.rotation.set(0.35, 0.45, 0)
  }
  const fan = (w = 0.3, h = 0.24) => fin(tail, F, [[0.06, 0.03], [-w * 0.4, h * 0.8], [-w, h], [-w * 1.02, h * 0.45], [-w * 0.8, 0], [-w * 1.02, -h * 0.45], [-w, -h], [-w * 0.4, -h * 0.8], [0.06, -0.03]], { from: [0.05, 0], rays: 6, at: TAIL })
  const near = (x: number, a: number, w: number) => Math.abs(x - a) < w

  switch (kind) {
    case 'clownfish':
      fan(0.26, 0.2)
      fin(g, F, [[-0.27, 0.18], [-0.2, 0.36], [-0.02, 0.34], [0.05, 0.4], [0.2, 0.33], [0.24, 0.2]], { from: [0, 0.1], rays: 5 })
      fin(g, F, [[-0.26, -0.18], [-0.2, -0.34], [-0.04, -0.31], [0.02, -0.2]], { from: [-0.1, -0.1], rays: 3 })
      body(
        k,
        g,
        (v) => [v.x * 0.47, v.y * 0.285 * (1 - 0.18 * Math.max(0, -v.x)), v.z * 0.215],
        (x, y) => {
          for (const [a, w] of [[-0.29, 0.045], [-0.01, 0.062], [0.235, 0.05]]) {
            const d = Math.abs(x - a + y * y * 0.6 - (a > -0.1 && a < 0.1 ? 0.05 * Math.exp(-y * y * 60) : 0))
            if (d < w) return A
            if (d < w + 0.014) return '#4d3a45'
          }
          return B
        },
      )
      side()
      eye(0.33, 0.055, 0.14, 0.05)
      grin(0.43, -0.05, 0.07)
      break
    case 'angelfish':
      fan(0.24, 0.17)
      fin(g, F, [[0.16, 0.24], [-0.02, 0.5], [-0.28, 0.74], [-0.2, 0.44], [-0.3, 0.16]], { from: [0.04, 0.2], rays: 5 })
      fin(g, F, [[0.16, -0.24], [-0.02, -0.5], [-0.28, -0.74], [-0.2, -0.44], [-0.3, -0.16]], { from: [0.04, -0.2], rays: 5 })
      body(k, g, (v) => [v.x * 0.45, v.y * 0.37 * (1 - 0.35 * Math.max(0, v.x) ** 2), v.z * 0.155], (x, y) => ([-0.24, -0.02, 0.2].some((a) => near(x + y * y * 0.35, a, 0.032)) ? A : B))
      tube(g, F, [[0.1, -0.3, 0.05], [0.06, -0.52, 0.06], [-0.04, -0.7, 0.05]], 0.014)
      side(-0.06, 0.02, 0.14)
      eye(0.29, 0.05, 0.095, 0.046)
      grin(0.4, -0.03, 0.05, 0.04)
      break
    case 'pufferfish': {
      fan(0.2, 0.15)
      fin(g, F, [[-0.18, 0.32], [-0.18, 0.5], [0.0, 0.48], [0.04, 0.36]], { from: [-0.06, 0.3], rays: 3 })
      const spots = [[-0.18, 0.2], [0, 0.29], [-0.24, 0.02], [-0.05, 0.12], [0.13, 0.17], [-0.13, -0.08], [-0.32, 0.12], [0.06, 0]]
      body(k, g, (v) => [v.x * 0.43, v.y * 0.4, v.z * 0.36], (x, y, z) => (spots.some(([a, b]) => Math.hypot(x - a, y - b) < 0.036 && Math.abs(z) > 0.05) ? A : y < -0.13 + x * x * 0.4 ? '#fbf4e6' : B))
      const thorn = new T.ConeGeometry(0.02, 0.085, k.still ? 10 : k.high ? 5 : 3, 1, !k.still)
      for (let i = 0; i < 46; i++) {
        const y = 1 - ((i + 0.5) / 46) * 2
        const a = i * 2.39996
        const q = Math.sqrt(1 - y * y)
        const d = V(Math.cos(a) * q, y, Math.sin(a) * q)
        if (d.x > 0.62) continue
        add(g, thorn, felt(mix(B, '#8a6a4a', 0.25)), [d.x * 0.44, d.y * 0.41, d.z * 0.37]).quaternion.setFromUnitVectors(V(0, 1, 0), d)
      }
      side(-0.03, 0.08, 0.33)
      eye(0.24, 0.12, 0.25, 0.066)
      ball(g, mix(B, '#7a4a55', 0.4), [0.42, -0.02, 0], [0.03, 0.036, 0.055])
      break
    }
    case 'betta': {
      const flow: P2[] = [[0.1, 0.05], [-0.12, 0.3], [-0.42, 0.42], [-0.62, 0.36], [-0.52, 0.2], [-0.66, 0.08], [-0.56, -0.06], [-0.66, -0.2], [-0.54, -0.3], [-0.6, -0.46], [-0.38, -0.42], [-0.1, -0.28], [0.1, -0.05]]
      fin(tail, F, flow, { from: [0.08, 0], rays: 9, at: TAIL })
      fin(tail, A, flow.map(([x, y]): P2 => [x * 0.55, y * 0.52]), { thick: 0.05, at: TAIL })
      fin(g, F, [[0.16, 0.14], [0.02, 0.36], [-0.22, 0.52], [-0.4, 0.5], [-0.3, 0.32], [-0.26, 0.12]], { from: [0.06, 0.1], rays: 5 })
      fin(g, F, [[0.16, -0.12], [0.02, -0.32], [-0.24, -0.54], [-0.42, -0.52], [-0.34, -0.32], [-0.32, -0.1]], { from: [0.04, -0.08], rays: 5 })
      body(k, g, (v) => [v.x * 0.42, v.y * 0.195 * (1 - 0.2 * Math.max(0, -v.x)), v.z * 0.165], () => B)
      side(-0.05, 0.1, 0.15, A)
      eye(0.28, 0.035, 0.115, 0.043)
      grin(0.38, -0.035, 0.055, 0.04)
      break
    }
    case 'goldfish': {
      const lobe: P2[] = [[0.1, 0.02], [-0.04, 0.24], [-0.3, 0.38], [-0.48, 0.3], [-0.36, 0.14], [-0.18, 0.0]]
      for (const z of [0.05, -0.05]) for (const s of [1, -1]) fin(tail, F, lobe.map(([x, y]): P2 => [x, y * s]), { from: [0.06, 0], rays: 4, at: TAIL }).rotation.y = z * 3
      fin(g, F, [[-0.24, 0.26], [-0.2, 0.47], [0.02, 0.48], [0.17, 0.3]], { from: [-0.02, 0.2], rays: 5 })
      fin(g, F, [[-0.2, -0.24], [-0.28, -0.42], [-0.12, -0.42], [-0.02, -0.28]], { from: [-0.1, -0.2], rays: 3 })
      body(k, g, (v) => [v.x * 0.43, v.y * 0.335, v.z * 0.28], (x, y) => (Math.hypot((x + 0.08) / 0.2, (y - 0.2) / 0.11) < 1 || Math.hypot((x - 0.06) / 0.13, (y + 0.24) / 0.08) < 1 ? A : B))
      side(-0.09, 0.05, 0.25)
      eye(0.27, 0.07, 0.19, 0.058)
      grin(0.4, -0.055, 0.1)
      break
    }
    case 'tang': {
      fin(tail, A, [[0.06, 0.03], [-0.12, 0.13], [-0.3, 0.26], [-0.2, 0], [-0.3, -0.26], [-0.12, -0.13], [0.06, -0.03]], { from: [0.04, 0], rays: 5, at: TAIL })
      fin(g, F, [[0.26, 0.18], [0.1, 0.38], [-0.15, 0.38], [-0.35, 0.2], [-0.3, 0.08]], { from: [0, 0.1], rays: 7 })
      fin(g, F, [[0.18, -0.2], [0.02, -0.36], [-0.2, -0.34], [-0.36, -0.14]], { from: [0, -0.1], rays: 5 })
      const back = mix(B, '#2a2c4c', 0.62)
      body(
        k,
        g,
        (v) => [v.x * 0.47, v.y * 0.3 * (1 - 0.2 * Math.max(0, -v.x)), v.z * 0.165],
        (x, y) => {
          if (x < -0.36) return A
          return Math.hypot(x / 0.29, (y - 0.09) / 0.15) < 1 && Math.hypot((x + 0.02) / 0.17, (y + 0.005) / 0.075) > 1 ? back : B
        },
      )
      side(-0.09, 0.07, 0.15, A)
      eye(0.31, 0.055, 0.1, 0.047)
      grin(0.42, -0.04, 0.05, 0.04)
      break
    }
    case 'lionfish':
      fan(0.24, 0.17)
      for (let i = 0; i < 8; i++) {
        const x = 0.19 - i * 0.062
        const l = 0.27 + 0.14 * Math.sin((i / 7) * Math.PI)
        tube(g, i % 2 ? A : F, [[x, 0.17, 0], [x - 0.04, 0.17 + l * 0.6, 0], [x - 0.1, 0.17 + l, 0]], (t) => 0.02 - t * 0.008)
        ball(g, A, [x - 0.1, 0.17 + l, 0], 0.017)
      }
      fin(g, F, [[0.2, 0.14], [0.05, 0.28], [-0.2, 0.27], [-0.32, 0.12]], { from: [0, 0.1], rays: 5 })
      body(k, g, (v) => [v.x * 0.45, v.y * 0.24 * (1 - 0.18 * Math.max(0, -v.x)), v.z * 0.19], (x, y) => (Math.sin(x * 38 + y * y * 14) > 0.35 ? A : B))
      for (const s of [1, -1])
        for (let i = 0; i < 6; i++) {
          const a = -0.5 - i * 0.24
          const l = 0.42 - Math.abs(i - 2.5) * 0.025
          const e: V3 = [0.06 + Math.cos(a - 1.1) * l * 0.95, -0.05 + Math.sin(a - 0.5) * l * 0.62, s * (0.2 + i * 0.022)]
          tube(fins, i % 2 ? A : F, [[0.08, -0.05, s * 0.165], [(0.08 + e[0]) / 2, (e[1] - 0.05) / 2, s * 0.24], e], (t) => 0.026 - t * 0.012)
        }
      eye(0.31, 0.055, 0.125, 0.047)
      grin(0.42, -0.035, 0.06, 0.04)
      break
    case 'butterflyfish': {
      fan(0.2, 0.14)
      fin(g, F, [[0.18, 0.25], [0.02, 0.45], [-0.24, 0.42], [-0.36, 0.18], [-0.3, 0.05]], { from: [-0.05, 0.1], rays: 6 })
      fin(g, F, [[0.12, -0.26], [-0.04, -0.43], [-0.26, -0.38], [-0.36, -0.14]], { from: [-0.05, -0.1], rays: 5 })
      const line = mix(B, F, 0.75)
      body(
        k,
        g,
        (v) => {
          const n = Math.max(0, v.x - 0.55) / 0.45
          return [v.x * 0.42 + n * 0.13, v.y * 0.34 * (1 - 0.35 * n) - n * 0.01, v.z * 0.16]
        },
        (x, y) => (near(x - 0.235 + y * y * 0.5, 0, 0.052) ? A : Math.hypot(x + 0.26, y + 0.1) < 0.052 ? A : Math.sin((x + y) * 42) > 0.72 && x < 0.13 ? line : B),
      )
      side(-0.09, 0.04, 0.14)
      eye(0.265, 0.045, 0.125, 0.044)
      break
    }
    case 'jellyfish':
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283
        tube(part(g, i % 2 ? 'arms2' : 'arms1', [0, 0.05, 0]), i % 2 ? F : A, Array.from({ length: 6 }, (_, n): V3 => [Math.cos(a) * 0.23 + Math.sin(n * 1.25 + i) * 0.045, 0.02 - n * (0.095 + (i % 3) * 0.012), Math.sin(a) * 0.2]), (t) => 0.036 - t * 0.02)
      }
      body(k, g, (v) => [v.y * 0.4, v.x > 0 ? v.x * 0.36 : v.x * 0.1 - 0.02 * Math.cos(Math.atan2(v.z, v.y) * 9), -v.z * 0.36], (_, y) => (y > 0.18 && y < 0.225 ? A : B))
      if (!closed) {
        const eyes = part(g, 'eyes', [0, 0.1, 0])
        for (const s of [-1, 1]) {
          ball(eyes, bead(), [s * 0.11, 0.1, 0.325], [0.042, 0.044, 0.03])
          ball(eyes, glow('#ffffff', 0.7), [s * 0.11 + 0.014, 0.117, 0.35], 0.012)
        }
      }
      tube(g, '#8a5a7a', [[-0.03, 0.055, 0.348], [0, 0.04, 0.352], [0.03, 0.055, 0.348]], 0.008, { seg: 8, sides: 6 })
      for (const s of [-1, 1]) ball(g, mix(B, '#f08aa8', 0.5), [s * 0.19, 0.045, 0.302], [0.036, 0.022, 0.014], [0, s * 0.5, 0])
      break
    case 'seahorse':
      fin(fins, F, [[-0.1, 0.1], [-0.28, 0.12], [-0.33, -0.02], [-0.26, -0.16], [-0.1, -0.14]], { from: [-0.08, 0], rays: 4 })
      tube(g, B, [[0.06, 0.36, 0], [-0.02, 0.24, 0], [-0.05, 0.1, 0], [0.0, -0.06, 0], [0.02, -0.2, 0], [-0.04, -0.34, 0], [-0.0, -0.46, 0], [0.1, -0.46, 0], [0.12, -0.38, 0], [0.06, -0.355, 0]], (t) => (t < 0.45 ? 0.11 + 0.06 * Math.sin((t / 0.45) * Math.PI) : 0.11 * (1 - ((t - 0.45) / 0.55) * 0.66)), { seg: 80, sides: 24, fine: true })
      ball(g, A, [0.065, 0.07, 0], [0.09, 0.17, 0.11], [0, 0, 0.1])
      for (let i = 0; i < 7; i++) add(g, new T.TorusGeometry(0.135 - Math.abs(i - 2) * 0.012, 0.012, k.still ? 8 : 4, k.still ? 36 : k.high ? 14 : 10), felt(mix(B, F, 0.9)), [-0.028 + i * 0.008, 0.19 - i * 0.062, 0], 1, [Math.PI / 2, 0, 0])
      ball(g, B, [0.09, 0.41, 0], [0.165, 0.14, 0.135])
      tube(g, B, [[0.17, 0.39, 0], [0.33, 0.365, 0]], (t) => 0.056 - t * 0.012)
      ball(g, B, [0.34, 0.364, 0], [0.032, 0.056, 0.056])
      for (const [x, y] of [[-0.03, 0.55], [0.06, 0.59], [0.15, 0.57]]) tube(g, F, [[x * 0.6 + 0.04, 0.5, 0], [x, y, 0]], (t) => 0.034 - t * 0.012)
      eye(0.13, 0.43, 0.115, 0.044)
      ball(g, mix(B, '#f08aa8', 0.5), [0.11, 0.36, 0.125], [0.03, 0.02, 0.012])
      break
    case 'lanternfish':
      fan(0.26, 0.2)
      fin(g, F, [[-0.12, 0.22], [-0.08, 0.38], [0.08, 0.37], [0.14, 0.23]], { from: [0, 0.15], rays: 3 })
      body(k, g, (v) => [v.x * 0.45, v.y * 0.255 * (1 - 0.25 * Math.max(0, -v.x)), v.z * 0.215], (_, y) => (y < -0.12 ? mix(B, A, 0.18) : B))
      for (let i = 0; i < 6; i++) for (const s of [1, -1]) ball(g, glow(A, 1.1), [-0.25 + i * 0.1, -0.085, s * (0.2 * Math.sqrt(1 - ((-0.25 + i * 0.1) / 0.46) ** 2) * 0.94)], 0.021)
      tube(g, F, [[0.25, 0.18, 0], [0.33, 0.4, 0], [0.5, 0.46, 0], [0.57, 0.38, 0]], (t) => 0.02 - t * 0.008)
      ball(g, glow(A, 1.5), [0.575, 0.345, 0], 0.056)
      side(-0.03, 0.02, 0.19)
      eye(0.285, 0.065, 0.155, 0.06)
      grin(0.42, -0.05, 0.07)
      break
    case 'ray': {
      // seen a little from above: a kite with soft wings
      const r = G([0, 0, 0], [0.72, 0, 0])
      part(g, 'glide').add(r)
      tube(r, F, [[-0.32, 0.02, 0], [-0.52, 0.05, 0.02], [-0.78, 0.0, 0.08]], (t) => 0.034 - t * 0.022)
      body(
        k,
        r,
        (v) => {
          const l = Math.abs(v.z)
          return [v.x * 0.4 * (1 - 0.62 * l ** 1.4) + 0.02 - l * 0.05, v.y * 0.115 * (1 - 0.72 * l) + Math.sin(l * 2.2) * 0.05 * l, v.z * 0.56]
        },
        (x, y, z) => (y < -0.01 ? A : [[-0.05, 0.15], [-0.05, -0.15], [-0.14, 0], [0.06, 0.25], [0.06, -0.25]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.028) ? A : Math.abs(z) > 0.43 ? F : B),
      ).name = 'wings'
      for (const s of [1, -1]) {
        ball(r, B, [0.25, 0.075, s * 0.1], 0.05)
        ball(r, bead(), [0.27, 0.098, s * 0.105], 0.036)
        ball(r, glow('#ffffff', 0.7), [0.285, 0.128, s * 0.105 + 0.008], 0.011)
      }
      tube(r, '#6a5a80', [[0.36, 0.028, 0.035], [0.385, 0.02, 0], [0.36, 0.028, -0.035]], 0.008, { seg: 8, sides: 6 })
      break
    }
  }
  return g
}

/** a pressed ray of a moving fin: two triangles are enough at its size */
function ray([x1, y1]: P2, [x2, y2]: P2, z: number) {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1
  const [nx, ny] = [(-(y2 - y1) / l) * 0.007, ((x2 - x1) / l) * 0.007]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([x1 + nx, y1 + ny, z, x1 - nx, y1 - ny, z, x2 + nx, y2 + ny, z, x2 - nx, y2 - ny, z], 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.computeVertexNormals()
  return g
}
