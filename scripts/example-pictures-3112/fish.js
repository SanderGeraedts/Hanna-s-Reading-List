// The aquarium's fish as round toys (T-0277): the twelve kinds of FISH_PALETTES, facing right, a body about 1 long.
import { BALL, G, T, V, add, ball, bead, eyes, felt, glow, mix, shape, tube } from './kit.js'
const painted = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new T.Color('#fff0dc'), clearcoat: 0.12, clearcoatRoughness: 0.5 })
/** a body with its markings in it: `f` shapes a unit ball (x to the nose), `c` answers the colour of a point of it */
function body(g, f, c, seg = [260, 190]) {
  const geo = new T.SphereGeometry(1, ...seg)
  geo.rotateZ(Math.PI / 2)
  const p = geo.attributes.position, v = V(0, 0, 0), col = new T.Color(), out = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = f(v); soft(c, q, col); p.setXYZ(i, ...q); out.set([col.r, col.g, col.b], i * 3) }
  geo.setAttribute('color', new T.BufferAttribute(out, 3))
  geo.computeVertexNormals()
  return add(g, geo, painted)
}
// a marking's edge is soft: the colours round a point, mixed
const shade = new T.Color()
function soft(c, q, into) { into.setRGB(0, 0, 0); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.004 + 0.0009 * k : 0; shade.set(c(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, q[2])); into.add(shade) } into.multiplyScalar(1 / 9) }
/** a soft fin from an outline (x, y), its root anywhere, with pressed rays from `from` */
function fin(g, c, pts, { z = 0, thick = 0.035, from, rays = 6, r = [0, 0, 0], spread = 1 } = {}) {
  const s = new T.Shape(new T.SplineCurve([...pts, pts[0]].map((q) => new T.Vector2(...q))).getPoints(70))
  const geo = new T.ExtrudeGeometry(s, { depth: thick * 0.5, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: 0.018, bevelSegments: 4, curveSegments: 40 })
  const h = G([0, 0, z - thick * 0.25], r)
  g.add(h)
  add(h, geo, new T.MeshPhysicalMaterial({ color: c, roughness: 0.7, sheen: 0.6, sheenColor: new T.Color('#fff0dc'), side: T.DoubleSide }))
  if (from) for (let i = 0; i < rays; i++) {
    const t = pts[Math.round(((i + 0.8) / (rays + 0.6)) * (pts.length - 1))]
    const e = [from[0] + (t[0] - from[0]) * 0.86, from[1] + (t[1] - from[1]) * 0.86]
    tube(h, mix(c, '#4a3050', 0.22), [[from[0] + (e[0] - from[0]) * 0.25, from[1] + (e[1] - from[1]) * 0.25, thick * 1.02], [...e, thick * 1.0]], 0.006, { seg: 6, sides: 5 })
  }
  return h
}
const eye = (g, x, y, z, r, closed) => { for (const s of [1, -1]) { if (closed) { tube(g, '#3a2e3a', [[x - r, y, s * z], [x, y - r * 0.6, s * (z + 0.012)], [x + r, y, s * z]], r * 0.18, { seg: 10, sides: 6 }); continue } ball(g, '#fbf5ea', [x, y, s * (z - 0.012)], [r * 1.35, r * 1.35, r * 0.75]); ball(g, bead(), [x + r * 0.08, y, s * z], [r, r, r * 0.78]); ball(g, glow('#ffffff', 0.7), [x + r * 0.36, y + r * 0.4, s * (z + r * 0.62)], r * 0.29) } }
const grin = (g, x, y, z, w = 0.05) => tube(g, '#6a4250', [[x + w * 0.9, y + w * 0.2, z * 0.35], [x + w * 0.35, y - w * 0.35, z * 0.8], [x - w * 0.6, y - w * 0.05, z]], 0.008, { seg: 10, sides: 6 })
const near = (x, a, w) => Math.abs(x - a) < w
export function fish(kind, { body: B, fin: F, accent: A }, { closed = false, wag = 0 } = {}) {
  const g = G()
  const tail = G([-0.42, 0, 0], [0, wag, 0])
  g.add(tail)
  const side = (y = -0.08, x = 0.03, z = 0.2, c = F, s = 1) => { const p = fin(g, c, [[0, 0], [-0.1 * s, 0.05 * s], [-0.22 * s, -0.02 * s], [-0.2 * s, -0.13 * s], [-0.08 * s, -0.12 * s]], { thick: 0.03, from: [0, -0.02], rays: 3 }); p.position.set(x, y, z); p.rotation.set(0.35, 0.45, 0) }
  const fan = (w = 0.3, h = 0.24, c = F) => fin(tail, c, [[0.06, 0.03], [-w * 0.4, h * 0.8], [-w, h], [-w * 1.02, h * 0.45], [-w * 0.8, 0], [-w * 1.02, -h * 0.45], [-w, -h], [-w * 0.4, -h * 0.8], [0.06, -0.03]], { from: [0.05, 0], rays: 6 })
  if (kind === 'clownfish') {
    fan(0.26, 0.2)
    fin(g, F, [[-0.27, 0.18], [-0.2, 0.36], [-0.02, 0.34], [0.05, 0.4], [0.2, 0.33], [0.24, 0.2]], { from: [0, 0.1], rays: 5 }); fin(g, F, [[-0.26, -0.18], [-0.2, -0.34], [-0.04, -0.31], [0.02, -0.2]], { from: [-0.1, -0.1], rays: 3 })
    body(g, (v) => [v.x * 0.47, v.y * 0.285 * (1 - 0.18 * Math.max(0, -v.x)), v.z * 0.215], (x, y) => { for (const [a, w] of [[-0.29, 0.045], [-0.01, 0.062], [0.235, 0.05]]) { const d = Math.abs(x - a + y * y * 0.6 - (a > -0.1 && a < 0.1 ? 0.05 * Math.exp(-y * y * 60) : 0)); if (d < w) return A; if (d < w + 0.014) return '#4d3a45' } return B })
    side(); eye(g, 0.33, 0.055, 0.14, 0.05, closed); grin(g, 0.43, -0.05, 0.07)
  } else if (kind === 'angelfish') {
    fan(0.24, 0.17)
    fin(g, F, [[0.16, 0.24], [-0.02, 0.5], [-0.28, 0.74], [-0.2, 0.44], [-0.3, 0.16]], { from: [0.04, 0.2], rays: 5 }); fin(g, F, [[0.16, -0.24], [-0.02, -0.5], [-0.28, -0.74], [-0.2, -0.44], [-0.3, -0.16]], { from: [0.04, -0.2], rays: 5 })
    body(g, (v) => [v.x * 0.45, v.y * 0.37 * (1 - 0.35 * Math.max(0, v.x) ** 2), v.z * 0.155], (x, y) => ([-0.24, -0.02, 0.2].some((a) => near(x + y * y * 0.35, a, 0.032)) ? A : B))
    tube(g, F, [[0.1, -0.3, 0.05], [0.06, -0.52, 0.06], [-0.04, -0.7, 0.05]], 0.014); side(-0.06, 0.02, 0.14); eye(g, 0.29, 0.05, 0.095, 0.046, closed); grin(g, 0.4, -0.03, 0.05, 0.04)
  } else if (kind === 'pufferfish') {
    fan(0.2, 0.15)
    fin(g, F, [[-0.18, 0.32], [-0.18, 0.5], [0.0, 0.48], [0.04, 0.36]], { from: [-0.06, 0.3], rays: 3 })
    const spots = [[-0.18, 0.2], [0, 0.29], [-0.24, 0.02], [-0.05, 0.12], [0.13, 0.17], [-0.13, -0.08], [-0.32, 0.12], [0.06, 0]]
    body(g, (v) => [v.x * 0.43, v.y * 0.4, v.z * 0.36], (x, y, z) => (spots.some(([a, b]) => Math.hypot(x - a, y - b) < 0.036 && Math.abs(z) > 0.05) ? A : y < -0.13 + x * x * 0.4 ? '#fbf4e6' : B))
    for (let i = 0; i < 46; i++) { const y = 1 - ((i + 0.5) / 46) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y, Math.sin(a) * q); if (d.x > 0.62) continue; const m = add(g, new T.ConeGeometry(0.02, 0.085, 10), felt(mix(B, '#8a6a4a', 0.25)), [d.x * 0.44, d.y * 0.41, d.z * 0.37]); m.quaternion.setFromUnitVectors(V(0, 1, 0), d) }
    side(-0.03, 0.08, 0.33); eye(g, 0.24, 0.12, 0.25, 0.066, closed); ball(g, mix(B, '#7a4a55', 0.4), [0.42, -0.02, 0], [0.03, 0.036, 0.055])
  } else if (kind === 'betta') {
    const flow = [[0.1, 0.05], [-0.12, 0.3], [-0.42, 0.42], [-0.62, 0.36], [-0.52, 0.2], [-0.66, 0.08], [-0.56, -0.06], [-0.66, -0.2], [-0.54, -0.3], [-0.6, -0.46], [-0.38, -0.42], [-0.1, -0.28], [0.1, -0.05]]
    fin(tail, F, flow, { from: [0.08, 0], rays: 9 }); fin(tail, A, flow.map(([x, y]) => [x * 0.55, y * 0.52]), { thick: 0.05 })
    fin(g, F, [[0.16, 0.14], [0.02, 0.36], [-0.22, 0.52], [-0.4, 0.5], [-0.3, 0.32], [-0.26, 0.12]], { from: [0.06, 0.1], rays: 5 }); fin(g, F, [[0.16, -0.12], [0.02, -0.32], [-0.24, -0.54], [-0.42, -0.52], [-0.34, -0.32], [-0.32, -0.1]], { from: [0.04, -0.08], rays: 5 })
    body(g, (v) => [v.x * 0.42, v.y * 0.195 * (1 - 0.2 * Math.max(0, -v.x)), v.z * 0.165], () => B)
    side(-0.05, 0.1, 0.15, A); eye(g, 0.28, 0.035, 0.115, 0.043, closed); grin(g, 0.38, -0.035, 0.055, 0.04)
  } else if (kind === 'goldfish') {
    const lobe = [[0.1, 0.02], [-0.04, 0.24], [-0.3, 0.38], [-0.48, 0.3], [-0.36, 0.14], [-0.18, 0.0]]
    for (const z of [0.05, -0.05]) for (const s of [1, -1]) { const p = fin(tail, F, lobe.map(([x, y]) => [x, y * s]), { from: [0.06, 0], rays: 4 }); p.rotation.y = z * 3 }
    fin(g, F, [[-0.24, 0.26], [-0.2, 0.47], [0.02, 0.48], [0.17, 0.3]], { from: [-0.02, 0.2], rays: 5 }); fin(g, F, [[-0.2, -0.24], [-0.28, -0.42], [-0.12, -0.42], [-0.02, -0.28]], { from: [-0.1, -0.2], rays: 3 })
    body(g, (v) => [v.x * 0.43, v.y * 0.335, v.z * 0.28], (x, y, z) => (Math.hypot((x + 0.08) / 0.2, (y - 0.2) / 0.11) < 1 || Math.hypot((x - 0.06) / 0.13, (y + 0.24) / 0.08) < 1 ? A : B))
    side(-0.09, 0.05, 0.25); eye(g, 0.27, 0.07, 0.19, 0.058, closed); grin(g, 0.4, -0.055, 0.1)
  } else if (kind === 'tang') {
    fin(tail, A, [[0.06, 0.03], [-0.12, 0.13], [-0.3, 0.26], [-0.2, 0], [-0.3, -0.26], [-0.12, -0.13], [0.06, -0.03]], { from: [0.04, 0], rays: 5 })
    fin(g, F, [[0.26, 0.18], [0.1, 0.38], [-0.15, 0.38], [-0.35, 0.2], [-0.3, 0.08]], { from: [0, 0.1], rays: 7 }); fin(g, F, [[0.18, -0.2], [0.02, -0.36], [-0.2, -0.34], [-0.36, -0.14]], { from: [0, -0.1], rays: 5 })
    body(g, (v) => [v.x * 0.47, v.y * 0.3 * (1 - 0.2 * Math.max(0, -v.x)), v.z * 0.165], (x, y) => { if (x < -0.36) return A; const a = Math.hypot((x - 0.0) / 0.29, (y - 0.09) / 0.15), b = Math.hypot((x + 0.02) / 0.17, (y + 0.005) / 0.075); return a < 1 && b > 1 ? mix(B, '#2a2c4c', 0.62) : B })
    side(-0.09, 0.07, 0.15, A); eye(g, 0.31, 0.055, 0.1, 0.047, closed); grin(g, 0.42, -0.04, 0.05, 0.04)
  } else if (kind === 'lionfish') {
    fan(0.24, 0.17)
    for (let i = 0; i < 8; i++) { const x = 0.19 - i * 0.062, l = 0.27 + 0.14 * Math.sin((i / 7) * Math.PI); tube(g, i % 2 ? A : F, [[x, 0.17, 0], [x - 0.04, 0.17 + l * 0.6, 0], [x - 0.1, 0.17 + l, 0]], (t) => 0.02 - t * 0.008); ball(g, A, [x - 0.1, 0.17 + l, 0], 0.017) }
    fin(g, F, [[0.2, 0.14], [0.05, 0.28], [-0.2, 0.27], [-0.32, 0.12]], { from: [0, 0.1], rays: 5 })
    body(g, (v) => [v.x * 0.45, v.y * 0.24 * (1 - 0.18 * Math.max(0, -v.x)), v.z * 0.19], (x, y) => (Math.sin(x * 38 + y * y * 14) > 0.35 ? A : B))
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = -0.5 - i * 0.24, l = 0.42 - Math.abs(i - 2.5) * 0.025; const e = [0.06 + Math.cos(a - 1.1) * l * 0.95, -0.05 + Math.sin(a - 0.5) * l * 0.62, s * (0.2 + i * 0.022)]; tube(g, i % 2 ? A : F, [[0.08, -0.05, s * 0.165], [(0.08 + e[0]) / 2, (e[1] - 0.05) / 2, s * 0.24], e], (t) => 0.026 - t * 0.012) }
    eye(g, 0.31, 0.055, 0.125, 0.047, closed); grin(g, 0.42, -0.035, 0.06, 0.04)
  } else if (kind === 'butterflyfish') {
    fan(0.2, 0.14)
    fin(g, F, [[0.18, 0.25], [0.02, 0.45], [-0.24, 0.42], [-0.36, 0.18], [-0.3, 0.05]], { from: [-0.05, 0.1], rays: 6 }); fin(g, F, [[0.12, -0.26], [-0.04, -0.43], [-0.26, -0.38], [-0.36, -0.14]], { from: [-0.05, -0.1], rays: 5 })
    body(g, (v) => { const n = Math.max(0, v.x - 0.55) / 0.45; return [v.x * 0.42 + n * 0.13, v.y * 0.34 * (1 - 0.35 * n) - n * 0.01, v.z * 0.16] }, (x, y) => (near(x - 0.235 + y * y * 0.5, 0, 0.052) ? A : Math.hypot(x + 0.26, y + 0.1) < 0.052 ? A : Math.sin((x + y) * 42) > 0.72 && x < 0.13 ? mix(B, F, 0.75) : B))
    side(-0.09, 0.04, 0.14); eye(g, 0.265, 0.045, 0.125, 0.044, closed)
  } else if (kind === 'jellyfish') {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, x = Math.cos(a) * 0.23, z = Math.sin(a) * 0.2; tube(g, i % 2 ? F : A, Array.from({ length: 6 }, (_, k) => [x + Math.sin(k * 1.25 + i + wag * 4) * 0.045, 0.02 - k * (0.095 + (i % 3) * 0.012), z]), (t) => 0.036 - t * 0.02) }
    body(g, (v) => [v.y * 0.4, v.x > 0 ? v.x * 0.36 : v.x * 0.1 - 0.02 * Math.cos(Math.atan2(v.z, v.y) * 9), -v.z * 0.36], (x, y) => (y > 0.18 && y < 0.225 ? A : B))
    for (const s of [-1, 1]) { if (closed) continue; ball(g, bead(), [s * 0.11, 0.1, 0.325], [0.042, 0.044, 0.03]); ball(g, glow('#ffffff', 0.7), [s * 0.11 + 0.014, 0.117, 0.35], 0.012) }
    tube(g, '#8a5a7a', [[-0.03, 0.055, 0.348], [0, 0.04, 0.352], [0.03, 0.055, 0.348]], 0.008, { seg: 8, sides: 6 }); for (const s of [-1, 1]) ball(g, mix(B, '#f08aa8', 0.5), [s * 0.19, 0.045, 0.302], [0.036, 0.022, 0.014], [0, s * 0.5, 0])
  } else if (kind === 'seahorse') {
    fin(g, F, [[-0.1, 0.1], [-0.28, 0.12], [-0.33, -0.02], [-0.26, -0.16], [-0.1, -0.14]], { from: [-0.08, 0], rays: 4 })
    tube(g, B, [[0.06, 0.36, 0], [-0.02, 0.24, 0], [-0.05, 0.1, 0], [0.0, -0.06, 0], [0.02, -0.2, 0], [-0.04, -0.34, 0], [-0.0, -0.46, 0], [0.1, -0.46, 0], [0.12, -0.38, 0], [0.06, -0.355, 0]], (t) => (t < 0.45 ? 0.11 + 0.06 * Math.sin((t / 0.45) * Math.PI) : 0.11 * (1 - ((t - 0.45) / 0.55) * 0.66)), { seg: 80, sides: 24 })
    ball(g, A, [0.065, 0.07, 0], [0.09, 0.17, 0.11], [0, 0, 0.1])
    for (let i = 0; i < 7; i++) add(g, new T.TorusGeometry(0.135 - Math.abs(i - 2) * 0.012, 0.012, 8, 36), felt(mix(B, F, 0.9)), [-0.028 + i * 0.008, 0.19 - i * 0.062, 0], 1, [Math.PI / 2, 0, 0])
    ball(g, B, [0.09, 0.41, 0], [0.165, 0.14, 0.135]); tube(g, B, [[0.17, 0.39, 0], [0.33, 0.365, 0]], (t) => 0.056 - t * 0.012); ball(g, B, [0.34, 0.364, 0], [0.032, 0.056, 0.056])
    for (const [x, y] of [[-0.03, 0.55], [0.06, 0.59], [0.15, 0.57]]) tube(g, F, [[x * 0.6 + 0.04, 0.5, 0], [x, y, 0]], (t) => 0.034 - t * 0.012)
    eye(g, 0.13, 0.43, 0.115, 0.044, closed); ball(g, mix(B, '#f08aa8', 0.5), [0.11, 0.36, 0.125], [0.03, 0.02, 0.012])
  } else if (kind === 'lanternfish') {
    fan(0.26, 0.2)
    fin(g, F, [[-0.12, 0.22], [-0.08, 0.38], [0.08, 0.37], [0.14, 0.23]], { from: [0, 0.15], rays: 3 })
    body(g, (v) => [v.x * 0.45, v.y * 0.255 * (1 - 0.25 * Math.max(0, -v.x)), v.z * 0.215], (x, y) => (y < -0.12 ? mix(B, A, 0.18) : B))
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) ball(g, glow(A, 1.1), [-0.25 + i * 0.1, -0.085, s * (0.2 * Math.sqrt(1 - ((-0.25 + i * 0.1) / 0.46) ** 2) * 0.94)], 0.021)
    tube(g, F, [[0.25, 0.18, 0], [0.33, 0.4, 0], [0.5, 0.46, 0], [0.57, 0.38, 0]], (t) => 0.02 - t * 0.008); ball(g, glow(A, 1.5), [0.575, 0.345, 0], 0.056)
    side(-0.03, 0.02, 0.19); eye(g, 0.285, 0.065, 0.155, 0.06, closed); grin(g, 0.42, -0.05, 0.07)
  } else if (kind === 'ray') {
    // seen a little from above, as the drawing: a kite with soft wings
    const r = G([0, 0, 0], [0.72, 0, 0]); g.add(r)
    tube(r, F, [[-0.32, 0.02, 0], [-0.52, 0.05, 0.02], [-0.78, 0.0, 0.08]], (t) => 0.034 - t * 0.022)
    body(r, (v) => { const l = Math.abs(v.z), k = 1 - 0.62 * l ** 1.4; return [v.x * 0.4 * k + 0.02 - l * 0.05, v.y * 0.115 * (1 - 0.72 * l) + Math.sin(l * 2.2 + wag * 2) * 0.05 * l, v.z * 0.56] }, (x, y, z) => { if (y < -0.01) return A; if ([[-0.05, 0.15], [-0.05, -0.15], [-0.14, 0], [0.06, 0.25], [0.06, -0.25]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.028)) return A; return Math.abs(z) > 0.43 ? F : B })
    for (const s of [1, -1]) { ball(r, B, [0.25, 0.075, s * 0.1], 0.05); ball(r, bead(), [0.27, 0.098, s * 0.105], 0.036); ball(r, glow('#ffffff', 0.7), [0.285, 0.128, s * 0.105 + 0.008], 0.011) }
    tube(r, '#6a5a80', [[0.36, 0.028, 0.035], [0.385, 0.02, 0], [0.36, 0.028, -0.035]], 0.008, { seg: 8, sides: 6 })
  }
  return g
}

// ---- the tank's things ----
const NIGHT = ['#9fe3d0', '#b8d9f5', '#d4c4f2', '#a8ecc4'], GREENS = ['#8cc79a', '#a6cf8a', '#7dbfae', '#98cdb0'], STARS = ['#f2a598', '#f3c27c', '#cfa9e6', '#9ccbe6'], SHELLS = ['#f4bdb8', '#f0d0b0', '#dcc4ea', '#f3d6a4']
export function plant(m, night = false) {
  const g = G(), c = (night ? NIGHT : GREENS)[m % 4], tall = 0.85 + (m % 3) * 0.22, mat = night ? glow(c, 0.45) : c
  for (const [x, z, h, b, r] of [[0, 0, 1, 0.09, 0.075], [0.15, 0.05, 0.72, -0.08, 0.062], [-0.15, 0.04, 0.6, 0.07, 0.056]]) {
    const l = tall * h
    tube(g, mat, Array.from({ length: 7 }, (_, i) => [x + Math.sin(i * 1.15 + m) * b * (0.3 + i / 7), (l * i) / 6, z]), (t) => r * (night ? 0.75 : 1) * (1 - 0.45 * t), { sides: 18 })
    if (night) for (const k of [0.35, 0.62, 0.9]) ball(g, glow('#fffbe0', 0.9), [x + Math.sin(k * 6 * 1.15 + m) * b * (0.3 + k) + 0.055, l * k, z + 0.03], 0.034)
    else for (const k of [0.3, 0.5, 0.7]) ball(g, c, [x + Math.sin(k * 6 * 1.15 + m) * b * (0.3 + k * 0.85) + (k === 0.5 ? -1 : 1) * r * 1.25, l * k + 0.03, z], [r * 0.95, r * 0.42, r * 0.5], [0, 0, k === 0.5 ? -0.6 : 0.6])
  }
  return g
}
export function shell(n) { const g = G([0, 0.1, 0], [-0.5, 0, 0]), c = SHELLS[n % 4]; const a = 9; for (let i = 0; i < a; i++) { const t = (i / (a - 1) - 0.5) * 2.3; tube(g, i % 2 ? c : mix(c, '#ffffff', 0.35), [[Math.sin(t) * 0.05, -0.13, 0], [Math.sin(t) * 0.17, Math.cos(t) * 0.05, 0.07], [Math.sin(t) * 0.25, Math.cos(t) * 0.2 - 0.02, 0]], (k) => 0.016 + 0.034 * k) } ball(g, c, [0, -0.14, 0.01], [0.1, 0.04, 0.04]); return g }
export function star(n) { const g = G([0, 0.02, 0], [-0.9, 0, 0]), c = STARS[n % 4]; ball(g, c, [0, 0, 0], [0.13, 0.13, 0.085]); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 1.57; tube(g, c, [[0, 0, 0.01], [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.012], [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0]], (t) => 0.088 - t * 0.05); for (const k of [0.1, 0.17]) ball(g, mix(c, '#ffffff', 0.6), [Math.cos(a) * k, Math.sin(a) * k, 0.1 - k * 0.24], 0.014) } for (const s of [-1, 1]) ball(g, bead(), [s * 0.042, 0.03, 0.082], 0.02); return g }
export function chest() {
  const g = G(), W = '#c48a5c', M = '#8e5f3f', Y = '#f0c65a'
  const B = shape((v) => [Math.sign(v.x) * Math.abs(v.x) ** 0.25, Math.sign(v.y) * Math.abs(v.y) ** 0.25, Math.sign(v.z) * Math.abs(v.z) ** 0.25], 24)
  add(g, B, felt(W), [0, 0.24, 0], [0.5, 0.24, 0.32]); for (const x of [-0.36, 0.36]) add(g, B, felt(M), [x, 0.24, 0], [0.045, 0.25, 0.335]); add(g, B, felt(M), [0, 0.45, 0], [0.52, 0.045, 0.34])
  const lid = G([0, 0.5, -0.3], [-0.95, 0, 0]); g.add(lid)
  const L = shape((v) => [Math.sign(v.x) * Math.abs(v.x) ** 0.3 * 0.51, v.y > 0 ? v.y * 0.24 : v.y * 0.03, v.z * 0.34], 24); add(lid, L, felt(W), [0, 0.02, 0.33]); for (const x of [-0.36, 0.36]) add(lid, L, felt(M), [x, 0.02, 0.33], [0.09, 1.07, 1.04])
  const gold = new T.MeshPhysicalMaterial({ color: Y, roughness: 0.35, clearcoat: 0.6, emissive: Y, emissiveIntensity: 0.12 })
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.4; add(g, new T.CylinderGeometry(0.075, 0.075, 0.03, 24), gold, [Math.cos(a) * r, 0.48 + (0.4 - r) * 0.28 + (i % 3) * 0.012, Math.sin(a) * r * 0.62], 1, [Math.sin(i) * 0.6, 0, Math.cos(i * 1.7) * 0.6]) }
  for (const [x, c] of [[-0.2, '#e58aa0'], [0.16, '#8cc6dc']]) ball(g, new T.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1 }), [x, 0.6, 0.12], 0.065)
  add(g, B, gold, [0, 0.36, 0.335], [0.07, 0.085, 0.025]); ball(g, M, [0, 0.355, 0.36], [0.018, 0.026, 0.01])
  return g
}
export function castle() {
  const g = G(), A = '#c9bfe6', B = '#b5a8dc', D = '#8779bb', P = '#eea3b6'
  const tower = (x, z, r, h, c) => { add(g, new T.CylinderGeometry(r, r * 1.08, h, 40), felt(c), [x, h / 2, z]); add(g, new T.TorusGeometry(r * 1.02, 0.035, 12, 40), felt(mix(c, '#ffffff', 0.4)), [x, h, z], 1, [Math.PI / 2, 0, 0]); add(g, new T.LatheGeometry(new T.SplineCurve([[0.001, 1], [0.12, 0.8], [0.6, 0.18], [1.18, 0], [0.9, -0.05]].map((q) => new T.Vector2(...q))).getPoints(30).reverse(), 40), felt(P), [x, h + 0.02, z], [r, r * 2, r]); ball(g, '#f0c65a', [x, h + 0.02 + r * 2, z], 0.035); ball(g, D, [x, h * 0.7, z + r * 0.96], [0.05, 0.085, 0.03]) }
  tower(-0.34, 0, 0.17, 0.72, A); tower(0.34, 0, 0.17, 0.6, A); tower(0, -0.1, 0.23, 1.0, B)
  add(g, new T.CylinderGeometry(0.33, 0.35, 0.44, 48), felt(A), [0, 0.22, 0.03], [1.1, 1, 0.75]); for (let i = 0; i < 5; i++) ball(g, mix(A, '#ffffff', 0.35), [-0.26 + i * 0.13, 0.46, 0.22 - Math.abs(i - 2) * 0.03], 0.055)
  ball(g, D, [0, 0.12, 0.255], [0.105, 0.19, 0.05])
  return g
}
export function diver() {
  const g = G(), S = '#9fbdec', Y = '#f0cb80'
  tube(g, '#f0a0b4', [[-0.2, 0.25, -0.17], [-0.2, 0.6, -0.17]], 0.085); ball(g, S, [0, 0.36, 0], [0.22, 0.26, 0.19]); for (const s of [-1, 1]) { tube(g, S, [[s * 0.1, 0.2, 0], [s * 0.13, 0.04, 0.02]], 0.075); ball(g, '#8fcbbd', [s * 0.15, -0.01, 0.1], [0.085, 0.035, 0.15], [0, s * 0.2, 0]) }
  tube(g, S, [[0.17, 0.46, 0], [0.3, 0.52, 0.06], [0.36, 0.66, 0.08]], 0.06); ball(g, Y, [0.365, 0.7, 0.08], 0.06); tube(g, S, [[-0.17, 0.46, 0.02], [-0.27, 0.34, 0.08]], 0.06); ball(g, Y, [-0.285, 0.31, 0.09], 0.055)
  ball(g, Y, [0, 0.78, 0], 0.24); add(g, new T.TorusGeometry(0.155, 0.032, 14, 40), felt('#d8a54e'), [0, 0.78, 0.18]); ball(g, new T.MeshPhysicalMaterial({ color: '#f4d3b8', roughness: 0.15, clearcoat: 1 }), [0, 0.78, 0.14], [0.15, 0.15, 0.09])
  for (const s of [-1, 1]) ball(g, bead(), [s * 0.055, 0.79, 0.225], 0.023); tube(g, '#7a4a42', [[-0.025, 0.735, 0.222], [0, 0.725, 0.225], [0.025, 0.735, 0.222]], 0.007, { seg: 8, sides: 6 }); add(g, new T.TorusGeometry(0.17, 0.035, 12, 40), felt('#d8a54e'), [0, 0.56, 0], 1, [Math.PI / 2, 0, 0])
  return g
}
/** the tank's floor: soft sand with a few round stones, w wide */
export function sand(w) {
  const g = G(), r = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647) })()
  const geo = new T.PlaneGeometry(w, 2.2, 260, 40); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.09 * Math.sin(x * 0.75 + 1) + 0.05 * Math.sin(x * 1.9 + z * 2) + 0.012 * Math.sin(z * 26 + Math.sin(x * 1.3) * 3)) }
  geo.computeVertexNormals(); add(g, geo, felt('#f0d9ad'))
  for (let i = 0; i < w * 2.2; i++) { const x = (r() - 0.5) * w, z = 0.2 + r() * 0.8, s = 0.045 + r() * 0.09; ball(g, ['#cfc6d8', '#e3c9b4', '#b9cdd0', '#e9dcc6'][i % 4], [x, 0.07 + 0.09 * Math.sin(x * 0.75 + 1), z], [s * 1.35, s * 0.8, s]) }
  return g
}
