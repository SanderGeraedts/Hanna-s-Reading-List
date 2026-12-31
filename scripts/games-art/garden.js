// The walled garden's things as round toys (T-0280), as in the approved pictures of 31 December 2026. Feet at y = 0.
import { softShadow, G, T, V, add, ball, bead, block, caps, eyes, felt, glow, lumpy, mix, paint, rng, satin, shape, tube, water } from './kit.js'
const STEM = '#7fa06f', LEAF = '#94b682', PINK = '#eba6ad', LILAC = '#bfa6dc', BUTTER = '#f0c66c', CREAM = '#fbf0dc', STONE = '#d3ccc2', STONE_D = '#b5ada3', TRUNK = '#a87c5c', CROWN = '#93bb84', APPLE = '#d9666a', WOOD = '#d0a57c', WOOD_D = '#ab8059', ROOF = '#cf8478', STRAW = '#e6be73'
const cyl = (g, c, p, r1, r2, h, r) => add(g, new T.CylinderGeometry(r1, r2, h, 40), typeof c === 'string' ? felt(c) : c, p, 1, r)
const ring = (g, c, p, r, t, rot = [Math.PI / 2, 0, 0], s = 1) => add(g, new T.TorusGeometry(r, t, 14, 48), typeof c === 'string' ? felt(c) : c, p, s, rot)
const box = (g, c, p, s, r, sq = 0.22) => add(g, block(sq), typeof c === 'string' ? felt(c) : c, p, s, r)
export function bloom(g, p, s, c, r = [0, 0, 0]) {
  const f = G(p, r, s); g.add(f)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; ball(f, c, [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [0.42, 0.34, 0.17], [0, 0, a]) }
  ball(f, '#f3cd72', [0, 0, 0.1], [0.34, 0.34, 0.2])
}
const leaf = (g, p, s, r, c = LEAF) => ball(g, c, p, [s, s * 0.45, s * 0.18], r)
function crown(g, p, s, seed, c = CROWN, apples = 0, blossom) {
  const k = G(p, [0, 0, 0], s), r = rng('c' + seed); g.add(k)
  const parts = [[0, 0.1, 0, 0.62], [-0.44, -0.1, 0.1, 0.42], [0.44, -0.08, 0.12, 0.44], [0.02, -0.14, 0.42, 0.42], [-0.24, 0.4, 0.05, 0.4], [0.27, 0.38, 0, 0.4], [0, -0.05, -0.4, 0.45]]
  parts.forEach(([x, y, z, q], i) => add(k, lumpy(seed + i, 0.09, 6), felt(mix(c, i % 2 ? '#ffffff' : '#7a9a5c', 0.1)), [x, y, z], q))
  const spots = [[-0.5, 0.05, 0.48], [-0.12, 0.2, 0.62], [0.36, 0.05, 0.55], [0.05, -0.22, 0.82], [0.62, 0.22, 0.36], [-0.32, 0.58, 0.38], [0.26, 0.55, 0.4], [-0.7, 0.05, 0.32]]
  for (let i = 0; i < apples; i++) { const [x, y, z] = spots[i]; ball(k, satin(APPLE), [x, y, z], 0.115); leaf(k, [x + 0.05, y + 0.12, z], 0.06, [0, 0, 0.5]) }
  if (blossom) for (let i = 0; i < 26; i++) { const a = i * 2.4, y = r() * 1.1 - 0.2, q = 0.72 - Math.abs(y - 0.15) * 0.35; bloom(k, [Math.cos(a) * q, y, Math.abs(Math.sin(a)) * q + 0.08], 0.075, blossom, [0, Math.cos(a), 0]) }
}
const trunk = (g, h, r, x = 0, z = 0) => tube(g, TRUNK, [[x, 0, z], [x + 0.02, h * 0.5, z], [x, h, z]], (t) => r * (1.35 - 0.6 * Math.min(1, t * 2.2)))
export function hen(g, p = [0, 0, 0], turn = 0.5, c = CREAM, s = 1) {
  const h = G(p, [0, turn, 0], s); g.add(h)
  for (const k of [-1, 1]) { tube(h, '#e3a05c', [[0, 0.03, k * 0.09], [0, 0.16, k * 0.09]], 0.022); ball(h, '#e3a05c', [0.03, 0.02, k * 0.09], [0.07, 0.02, 0.045]) }
  ball(h, c, [0, 0.33, 0], [0.31, 0.25, 0.235]); ball(h, c, [0.2, 0.53, 0], [0.165, 0.2, 0.16])
  for (const [y, a] of [[0.5, 0.75], [0.46, 0.45], [0.4, 0.15]]) ball(h, mix(c, '#c9a77c', 0.22), [-0.32, y, 0], [0.15, 0.055, 0.075], [0, 0, -a])
  for (const k of [-1, 1]) { ball(h, mix(c, '#c9a77c', 0.25), [-0.02, 0.35, k * 0.21], [0.18, 0.125, 0.05], [0, 0, 0.2]); ball(h, bead(), [0.28, 0.58, k * 0.115], 0.03); ball(h, glow('#ffffff', 0.7), [0.295, 0.595, k * 0.135], 0.009); ball(h, '#f0a59c', [0.3, 0.52, k * 0.095], [0.03, 0.022, 0.015]) }
  for (const [x, y, q] of [[0.13, 0.735, 0.05], [0.2, 0.76, 0.058], [0.27, 0.73, 0.048]]) ball(h, '#d9696a', [x, y, 0], [q, q * 1.15, 0.03])
  ball(h, satin('#eda656'), [0.375, 0.545, 0], [0.07, 0.035, 0.04]); ball(h, '#d9696a', [0.345, 0.475, 0], [0.026, 0.045, 0.024])
}
export function chick(g, p, turn = 0.5, s = 1) { const h = G(p, [0, turn, 0], s); g.add(h); ball(h, '#f5d271', [0, 0.17, 0], [0.18, 0.16, 0.16]); ball(h, '#f5d271', [0.06, 0.37, 0], 0.135); ball(h, satin('#eda656'), [0.2, 0.36, 0], [0.05, 0.028, 0.032]); for (const k of [-1, 1]) { ball(h, bead(), [0.145, 0.4, k * 0.075], 0.025); ball(h, '#ecbf56', [-0.02, 0.18, k * 0.145], [0.1, 0.07, 0.03], [0, 0, 0.3]); ball(h, '#e3a05c', [0.05, 0.015, k * 0.07], [0.055, 0.018, 0.035]) } }
export function duck(g, p, turn = 0.5, s = 1, c = '#fbf4e4', low = false) { const h = G(p, [0, turn, 0], s); g.add(h); const y = low ? -0.1 : 0; ball(h, c, [0, 0.16 + y, 0], [0.27, 0.16, 0.18]); ball(h, c, [-0.25, 0.24 + y, 0], [0.1, 0.05, 0.07], [0, 0, -0.6]); ball(h, c, [0.17, 0.4 + y, 0], 0.13); ball(h, c, [0.15, 0.28 + y, 0], [0.1, 0.12, 0.1]); ball(h, satin('#eda24c'), [0.31, 0.38 + y, 0], [0.085, 0.028, 0.055]); for (const k of [-1, 1]) { ball(h, bead(), [0.24, 0.43 + y, k * 0.08], 0.023); ball(h, mix(c, '#c9b08c', 0.25), [-0.03, 0.2 + y, k * 0.15], [0.15, 0.085, 0.04]) } }
export function bee(g, p, turn = 0.4, s = 1) {
  const h = G(p, [0, turn, 0.1], s); g.add(h)
  ball(h, '#f1c55f', [0, 0, 0], [0.2, 0.155, 0.155]); for (const x of [-0.11, 0.0]) ring(h, '#5d4a42', [x, 0, 0], x ? 0.128 : 0.153, 0.024, [0, Math.PI / 2, 0])
  ball(h, '#5d4a42', [0.16, 0.02, 0], [0.105, 0.11, 0.115]); for (const k of [-1, 1]) { ball(h, bead(), [0.225, 0.04, k * 0.055], 0.026); ball(h, glow('#ffffff', 0.8), [0.245, 0.052, k * 0.06], 0.008); ball(h, '#e8f1f6', [-0.03, 0.19, k * 0.09], [0.1, 0.14, 0.025], [k * 0.5, 0, 0.35]); tube(h, '#5d4a42', [[0.19, 0.11, k * 0.03], [0.25, 0.19, k * 0.05]], 0.009, { seg: 6, sides: 6 }) }
}
export function hive(g, p = [0, 0, 0], s = 1, c = STRAW) {
  const h = G(p, [0, 0, 0], s); g.add(h)
  const R = [0.42, 0.45, 0.455, 0.44, 0.4, 0.33, 0.23, 0.11]
  cyl(h, WOOD_D, [0, 0.05, 0], 0.52, 0.52, 0.07); R.forEach((r, i) => ring(h, i % 2 ? c : mix(c, '#c08f42', 0.2), [0, 0.14 + i * 0.098, 0], r - 0.03, 0.062)); R.slice(0, 7).forEach((r, i) => cyl(h, c, [0, 0.14 + i * 0.098, 0], r - 0.05, r - 0.02, 0.1)); ball(h, c, [0, 0.87, 0], [0.1, 0.055, 0.1])
  ball(h, '#6d4c33', [0, 0.18, 0.44], [0.1, 0.105, 0.045])
}
const still = (c) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.25 })
const water2 = '#7fb9c6'
const fountainOf = (g) => { const s = paint(STONE), basin = (y, r, h) => { add(g, new T.LatheGeometry(new T.SplineCurve([[0.02, y], [r * 0.62, y], [r * 0.95, y + h * 0.55], [r * 1.02, y + h], [r * 0.9, y + h * 0.98], [r * 0.86, y + h * 0.7]].map((q) => new T.Vector2(...q))).getPoints(40), 56), new T.MeshPhysicalMaterial({ color: STONE, roughness: 0.8, side: T.DoubleSide })); add(g, new T.CircleGeometry(r * 0.88, 48), still(water2), [0, y + h * 0.78, 0], 1, [-Math.PI / 2, 0, 0]) }
  basin(0, 0.72, 0.34); cyl(g, s, [0, 0.55, 0], 0.09, 0.14, 0.7); basin(0.82, 0.4, 0.2); cyl(g, s, [0, 1.08, 0], 0.05, 0.06, 0.25); ball(g, s, [0, 1.22, 0], 0.075)
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.2, c = Math.cos(a), z = Math.sin(a); tube(g, new T.MeshPhysicalMaterial({ color: '#d8f0f6', roughness: 0.1, transparent: true, opacity: 0.8 }), [[c * 0.04, 1.26, z * 0.04], [c * 0.2, 1.42, z * 0.2], [c * 0.33, 1.2, z * 0.33], [c * 0.35, 1.02, z * 0.35]], (t) => 0.026 - 0.008 * t); tube(g, new T.MeshPhysicalMaterial({ color: '#d8f0f6', roughness: 0.1, transparent: true, opacity: 0.7 }), [[c * 0.4, 1.0, z * 0.4], [c * 0.5, 0.75, z * 0.5], [c * 0.52, 0.32, z * 0.52]], 0.022) } }
function roses(g, pts, n, seed, cs = [PINK, '#f3c4c4', LILAC], s = 0.1) { const c = new T.CatmullRomCurve3(pts.map((p) => V(...p))), r = rng(seed); tube(g, STEM, pts, 0.035, { seg: 60 }); for (let i = 0; i < n; i++) { const p = c.getPointAt((i + 0.5) / n), a = i * 2.1; leaf(g, [p.x + Math.cos(a) * 0.09, p.y + Math.sin(a) * 0.07, p.z + 0.05], 0.1, [0.3, 0.4, a]); if (i % 2 === 0) bloom(g, [p.x + (r() - 0.5) * 0.08, p.y + (r() - 0.5) * 0.08, p.z + 0.1], s * (0.85 + r() * 0.35), cs[(i / 2) % cs.length], [-0.35, (r() - 0.5) * 0.8, 0]) } }
/** [builder, width, height, how high the middle of the picture is] */
export const THINGS = {
  f0: [(g) => { ball(g, '#b18a68', [0, 0.22, 0], [0.2, 0.27, 0.15], [0, 0, -0.5]); ball(g, mix('#b18a68', '#ffffff', 0.45), [0.07, 0.33, 0.12], [0.03, 0.09, 0.02], [0, 0, -0.5]) }],
  f1: [(g) => { tube(g, STEM, [[0, 0, 0], [0.01, 0.3, 0]], 0.045); leaf(g, [-0.2, 0.4, 0], 0.24, [0.3, 0, -0.45]); leaf(g, [0.2, 0.43, 0], 0.24, [0.3, 0, 0.45]); ball(g, '#a07a5a', [0, 0.02, 0], [0.3, 0.07, 0.22]) }],
  f2: [(g) => { tube(g, STEM, [[0, 0, 0], [0.02, 0.45, 0]], 0.04); leaf(g, [-0.18, 0.2, 0.03], 0.2, [0.3, 0, -0.5]); leaf(g, [0.18, 0.28, 0.03], 0.18, [0.3, 0, 0.5]); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; ball(g, i % 2 ? PINK : mix(PINK, '#ffffff', 0.25), [Math.cos(a) * 0.07, 0.62, Math.sin(a) * 0.07], [0.12, 0.2, 0.1], [0, -a, 0]) } for (const k of [-1, 0, 1]) ball(g, STEM, [k * 0.09, 0.48, 0.09], [0.05, 0.1, 0.04], [0, 0, k * 0.5]) }],
  f3: [(g) => { tube(g, STEM, [[0, 0, 0], [0.02, 0.55, 0]], 0.042); leaf(g, [-0.2, 0.22, 0.03], 0.22, [0.3, 0, -0.5]); leaf(g, [0.2, 0.3, 0.03], 0.2, [0.3, 0, 0.5]); bloom(g, [0.02, 0.75, 0.05], 0.3, PINK, [-0.3, 0, 0]) }, 1.15, 1.35, 0.46],
  f4: [(g) => { add(g, new T.ConeGeometry(0.33, 0.62, 40, 1, true), new T.MeshPhysicalMaterial({ color: '#f4e4c6', roughness: 0.8, side: T.DoubleSide }), [0, 0.31, 0], 1, [Math.PI, 0, 0]); ring(g, LILAC, [0, 0.22, 0], 0.13, 0.04); for (const k of [-1, 1]) ball(g, LILAC, [k * 0.12, 0.22, 0.13], [0.11, 0.06, 0.04], [0, 0, k * 0.5]); for (const [x, y, z, c] of [[-0.25, 0.7, 0, PINK], [0.25, 0.7, 0, LILAC], [0, 0.86, -0.05, BUTTER], [-0.02, 0.66, 0.2, '#f6d9d4']]) bloom(g, [x, y, z], 0.17, c, [-0.4, x, 0]); for (const x of [-0.38, 0.38, 0.13, -0.14]) leaf(g, [x, 0.6 + (Math.abs(x) < 0.2 ? 0.34 : 0), -0.05], 0.14, [0, 0, x * 2]) }, 1.15, 1.4, 0.48],
  f5: [(g) => { for (const z of [-0.16, 0.16]) tube(g, WOOD, [[-0.62, 0, z], [-0.62, 0.75, z], [-0.4, 1.28, z], [0, 1.47, z], [0.4, 1.28, z], [0.62, 0.75, z], [0.62, 0, z]], 0.04, { seg: 70 }); for (const [x, y] of [[-0.62, 0.35], [-0.62, 0.7], [0.62, 0.35], [0.62, 0.7], [-0.4, 1.28], [0.4, 1.28], [0, 1.47]]) tube(g, WOOD, [[x, y, -0.16], [x, y, 0.16]], 0.03); roses(g, [[-0.66, 0, 0.18], [-0.64, 0.75, 0.2], [-0.41, 1.32, 0.2], [0, 1.52, 0.2], [0.41, 1.32, 0.2], [0.64, 0.75, 0.2], [0.66, 0, 0.18]], 34, 'arch', undefined, 0.115); for (const x of [-0.65, 0.65]) softShadow(g, 0.6, 0.75, 0.4, [x, 0.003, 0.08]) }, 1.9, 2.2, 0.75],
  s0: [(g) => { add(g, lumpy('p0', 0.06, 2), paint(STONE), [0, 0.15, 0], [0.27, 0.17, 0.2]) }],
  s1: [(g) => { add(g, block(0.6), paint(STONE), [0, 0.09, 0], [0.42, 0.1, 0.34]); add(g, block(0.6), paint(mix(STONE, '#ffffff', 0.35)), [-0.02, 0.17, 0], [0.33, 0.035, 0.25]) }],
  s2: [(g) => { for (const [x, z, s] of [[-0.24, 0.3, 1], [0.12, 0.02, 0.92], [-0.1, -0.3, 0.8]]) { add(g, block(0.65), paint(STONE), [x, 0.07, z], [0.27 * s, 0.075, 0.19 * s]); } for (const [x, z] of [[0.3, 0.32], [-0.42, 0], [0.34, -0.25]]) { for (const k of [-1, 0, 1]) ball(g, LEAF, [x + k * 0.05, 0.1, z], [0.025, 0.1, 0.025], [0, 0, -k * 0.4]) } }],
  s3: [(g) => { const s = paint(STONE); cyl(g, s, [0, 0.04, 0], 0.26, 0.3, 0.08); cyl(g, s, [0, 0.3, 0], 0.075, 0.12, 0.5); add(g, new T.LatheGeometry(new T.SplineCurve([[0.02, 0.52], [0.2, 0.54], [0.4, 0.68], [0.42, 0.72], [0.35, 0.7], [0.3, 0.64]].map((q) => new T.Vector2(...q))).getPoints(40), 50), new T.MeshPhysicalMaterial({ color: STONE, roughness: 0.8, side: T.DoubleSide })); add(g, new T.CircleGeometry(0.35, 40), still(water2), [0, 0.68, 0], 1, [-Math.PI / 2, 0, 0]); const b = G([0.3, 0.75, 0.08], [0, 2.7, 0], 0.55); g.add(b); ball(b, '#8fb3d6', [0, 0.12, 0], [0.19, 0.14, 0.14]); ball(b, '#8fb3d6', [0.14, 0.25, 0], 0.1); ball(b, '#eda656', [0.25, 0.25, 0], [0.05, 0.025, 0.025]); ball(b, '#f6e0cd', [0.08, 0.09, 0], [0.13, 0.1, 0.12]); for (const k of [-1, 1]) ball(b, bead(), [0.2, 0.28, k * 0.06], 0.02) }],
  s4: [fountainOf, 1.9, 2.1, 0.68],
  t0: [(g) => { ball(g, '#cfa074', [0, 0.23, 0], [0.19, 0.24, 0.19]); add(g, new T.SphereGeometry(1, 40, 20, 0, 7, 0, 1.6), felt('#94704f'), [0, 0.32, 0], [0.24, 0.19, 0.24]); tube(g, '#94704f', [[0, 0.48, 0], [0.03, 0.6, 0]], 0.035) }],
  t1: [(g) => { tube(g, TRUNK, [[0, 0, 0], [0, 0.5, 0]], 0.04); leaf(g, [-0.2, 0.42, 0], 0.2, [0.3, 0, -0.5], CROWN); leaf(g, [0.2, 0.5, 0], 0.2, [0.3, 0, 0.5], CROWN); ball(g, CROWN, [0, 0.7, 0], [0.1, 0.2, 0.06]); ball(g, '#a07a5a', [0, 0.02, 0], [0.3, 0.07, 0.22]) }],
  t2: [(g) => { trunk(g, 0.45, 0.065); crown(g, [0, 0.72, 0], 0.4, 't2') }, 1.2, 1.35, 0.5],
  t3: [(g) => { trunk(g, 0.45, 0.07); crown(g, [0, 0.74, 0], 0.46, 't3', CROWN, 8) }, 1.3, 1.45, 0.52],
  t4: [(g) => { trunk(g, 0.55, 0.075, -0.42, -0.1); crown(g, [-0.42, 0.92, -0.1], 0.5, 't4', CROWN, 8); trunk(g, 0.45, 0.07, 0.45, 0.05); crown(g, [0.45, 0.76, 0.05], 0.44, 't5', mix(CROWN, '#c6d98f', 0.35), 7); for (const x of [-0.85, -0.43, 0, 0.43, 0.85]) box(g, WOOD, [x, 0.17, 0.42], [0.045, 0.19, 0.035]); for (const y of [0.13, 0.26]) box(g, WOOD, [0, y, 0.45], [0.92, 0.032, 0.025]); basket(g, [0.05, 0, 0.72], 0.7) }, 2.3, 2.3, 0.62],
  e0: [(g) => { ball(g, satin('#fbf0de'), [0, 0.28, 0], [0.21, 0.28, 0.21]); for (const [x, y] of [[-0.08, 0.35], [0.09, 0.22], [0.05, 0.42], [-0.07, 0.14]]) ball(g, '#e6cfa8', [x, y, 0.17], [0.028, 0.028, 0.03]) }],
  e1: [(g) => chick(g, [0, 0, 0], -0.6, 1.45)],
  e2: [(g) => hen(g, [0, 0, 0], -0.55, CREAM, 1.05), 1.2, 1.3, 0.38],
  b0: [(g) => bee(g, [0, 0.35, 0], -0.6, 1.55)],
  b1: [(g) => { hive(g); bee(g, [0.42, 0.72, 0.35], -0.5, 0.5); bee(g, [-0.5, 0.45, 0.3], -2.4, 0.45) }, 1.4, 1.5, 0.45],
}
export function basket(g, p, s = 1, apples = true) { const b = G(p, [0, 0, 0], s); g.add(b); for (let i = 0; i < 4; i++) ring(b, i % 2 ? WOOD : '#c2935f', [0, 0.05 + i * 0.075, 0], 0.2 + i * 0.018, 0.045); tube(b, WOOD, [[-0.25, 0.28, 0], [-0.18, 0.52, 0], [0, 0.6, 0], [0.18, 0.52, 0], [0.25, 0.28, 0]], 0.026); if (apples) for (let i = 0; i < 6; i++) ball(b, satin(i % 3 ? APPLE : '#e5b85c'), [Math.cos(i * 1.05) * (i ? 0.12 : 0), 0.33, Math.sin(i * 1.05) * (i ? 0.12 : 0)], 0.09) }
export function thing(code) { const g = G(); THINGS[code][0](g); return g }

const noise = (x, z) => Math.sin(x * 1.3 + Math.sin(z * 1.1) * 1.4) * 0.5 + Math.sin(z * 2.1 + x * 0.6) * 0.3 + Math.sin(x * 3.7 + z * 2.9) * 0.2
function lawn(g, w, d, colour, high = () => 0) {
  const geo = new T.PlaneGeometry(w + 4, d + 3, 460, 330); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 0.9); const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color()
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, high(x, z)); k.set(colour(x, z)); c.set([k.r, k.g, k.b], i * 3) }
  geo.setAttribute('color', new T.BufferAttribute(c, 3)); geo.computeVertexNormals()
  add(g, geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 0.4, sheenColor: new T.Color('#fff4d8') }))
}
const tuft = (g, x, z, s, c, y = 0) => { for (const k of [-1, 0, 1]) ball(g, c, [x + k * s * 0.35, y + s * 0.5, z], [s * 0.16, s * (k ? 0.5 : 0.68), s * 0.14], [0, 0, -k * 0.4]) }
function scatter(g, w, d, n, seed, make, where = () => true) { const r = rng(seed); for (let i = 0, t = 0; i < n && t < n * 20; t++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * d; if (!where(x, z)) continue; make(x, z, r); i++ } }
const GREEN = '#b5d29b', GREEN2 = '#a5c88d'
/** the garden itself, w units wide and d deep, the back at z = -d/2: the wall, the green door, two paths */
export function ground(w, d) {
  const g = G(), B = -d / 2
  const grass = (x, z) => mix(GREEN, GREEN2, 0.5 + noise(x, z) * 0.5)
  const half = w / 2 - 0.42
  const path = (x, z) => Math.abs(x) < 0.52 || Math.abs(z - 0.55) < 0.5
  lawn(g, w, d, (x, z) => { const e = Math.min(Math.abs(Math.abs(x) - 0.52), Math.abs(Math.abs(z - 0.55) - 0.5)); return path(x, z) ? mix('#ecdcc0', '#e2cda9', 0.5 + noise(x * 3, z * 3) * 0.5) : e < 0.05 ? '#93b57c' : grass(x, z) })
  ball(g, paint('#e6d8c0'), [0, 0, 0.55], [1.0, 0.03, 0.95]); ring(g, paint(STONE), [0, 0.03, 0.55], 1.0, 0.055, [Math.PI / 2, 0, 0])
  const brick = ['#d99a87', '#cf8c7a', '#e0a896', '#d59280'], r = rng('brick')
  const wall = (x0, z0, len, turn, hole, dark = true) => { const q = G([x0, 0, z0], [0, turn, 0]); g.add(q); add(q, new T.BoxGeometry(len, 1.5, 0.2), paint('#ead6c4'), [0, 0.75, 0]); for (let y = 0; y < 8; y++) for (let x = -len / 2 + (y % 2 ? 0.19 : 0); x < len / 2; x += 0.38) { const cx = x + 0.17; if (hole && Math.abs(cx) < 0.62 && y < 8) continue; box(q, paint(brick[Math.floor(r() * 4)]), [cx, 0.1 + y * 0.185, 0.06], [0.175, 0.08, 0.09], undefined, 0.25) } for (let x = -len / 2; x < len / 2; x += 0.62) box(q, paint('#e9dccb'), [x + 0.31, 1.56, 0], [0.32, 0.075, 0.19], undefined, 0.3); if (!dark) q.traverse((o) => (o.castShadow = false)) }
  wall(0, B, w + 0.6, 0, true); for (const s of [-1, 1]) wall(s * (half + 0.35), 1.5, d + 4, -s * Math.PI / 2, false, false)
  add(g, new T.BoxGeometry(1.3, 1.5, 0.05), paint('#ead6c4'), [0, 0.75, B + 0.08]); box(g, '#8fb0a2', [0, 0.62, B + 0.15], [0.44, 0.62, 0.06]); ball(g, '#8fb0a2', [0, 1.2, B + 0.15], [0.44, 0.36, 0.065]); for (const x of [-0.22, 0, 0.22]) tube(g, '#7a9b8d', [[x, 0.06, B + 0.215], [x, 1.35, B + 0.215]], 0.012); ball(g, satin('#e8c274'), [0.3, 0.62, B + 0.24], 0.045); tube(g, paint('#efe2d2'), [[-0.55, 0, B + 0.14], [-0.55, 1.15, B + 0.14], [-0.32, 1.56, B + 0.14], [0, 1.68, B + 0.14], [0.32, 1.56, B + 0.14], [0.55, 1.15, B + 0.14], [0.55, 0, B + 0.14]], 0.09, { seg: 60 })
  for (const s of [-1, 1]) { roses(g, [[s * 1.5, 0, B + 0.2], [s * 1.7, 0.8, B + 0.22], [s * 2.3, 1.3, B + 0.22], [s * 3.1, 1.45, B + 0.22]], 26, 'wall' + s, [PINK, '#f8dcd2'], 0.1); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); leaf(g, [s * (half - 0.6) + Math.cos(a) * q * 0.75, 0.95 + Math.sin(a) * q * 0.65, B + 0.2], 0.13, [0, 0.3, a], i % 3 ? '#8fb27c' : '#a4c48f') } }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (1.1 + i * ((half - 1.1) / 9)); ball(g, i % 2 ? '#8fb27c' : '#9abc86', [x + s * 0.15, 0.13, B + 0.42], [0.24, 0.2, 0.18]); if (i % 2) bloom(g, [x, 0.3, B + 0.55], 0.085, [BUTTER, LILAC, PINK][i % 3], [-0.4, 0, 0]) }
  scatter(g, w - 1.6, d - 1.4, 26, 'wt', (x, z, r) => tuft(g, x, z, 0.12 + r() * 0.05, '#8fb679'), (x, z) => !path(x, z) && Math.hypot(x, z - 0.55) > 1.1)
  return g
}
