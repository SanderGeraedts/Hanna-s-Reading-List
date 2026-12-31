// What stands still among the toys (T-0277): the aquarium's plants, finds and sand, and the sleepers of the bookshop.
import * as T from 'three'
import { G, V, bead, felt, glow, kit, mix, satin } from '/src/components/toys/toyKit.ts'
import { buildDog } from '/src/components/dog/dogModel.ts'
const { add, ball, tube, shape, block, eyes, turned } = kit('still')
const PINK = '#f0afbf'
const EAR = turned([[0.001, 1], [0.13, 0.965], [0.27, 0.8], [0.46, 0.45], [0.58, 0.1], [0.5, -0.12], [0.001, -0.2]], 40)

// ---- the tank's things ----
const NIGHT = ['#9fe3d0', '#b8d9f5', '#d4c4f2', '#a8ecc4'], GREENS = ['#8cc79a', '#a6cf8a', '#7dbfae', '#98cdb0'], STARS = ['#f2a598', '#f3c27c', '#cfa9e6', '#9ccbe6'], SHELLS = ['#f4bdb8', '#f0d0b0', '#dcc4ea', '#f3d6a4']
export function plant(m, night = false) {
  const g = G(), c = (night ? NIGHT : GREENS)[m % 4], tall = 1.07, mat = night ? glow(c, 0.45) : c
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

// ---- the bookshop's sleepers ----
/** the shop's cat, asleep in a round */
export function napCat() {
  const g = G(), c = '#76604f'
  tube(g, c, [[0.3, 0.13, 0.05], [0.12, 0.17, -0.2], [-0.2, 0.17, -0.17], [-0.34, 0.14, 0.05], [-0.2, 0.12, 0.24]], (t) => 0.13 + 0.07 * Math.sin(Math.PI * t), { seg: 60, sides: 26 })
  ball(g, c, [-0.02, 0.15, 0.02], [0.27, 0.16, 0.2]); tube(g, c, [[-0.3, 0.07, 0.14], [-0.1, 0.05, 0.3], [0.14, 0.05, 0.3]], 0.05); ball(g, '#d8c3ac', [0.15, 0.05, 0.3], 0.052)
  const h = G([0.27, 0.2, 0.16], [0.1, 0.25, -0.25]); g.add(h); ball(h, c, [0, 0, 0], [0.2, 0.17, 0.165])
  for (const s of [-1, 1]) { add(h, EAR, felt(c), [s * 0.115, 0.11, 0], [0.12, 0.13, 0.06], [0, 0, -s * 0.3]); add(h, EAR, felt(PINK), [s * 0.115, 0.12, 0.022], [0.075, 0.085, 0.035], [0, 0, -s * 0.3]); ball(h, '#d8c3ac', [s * 0.036, -0.05, 0.135], [0.046, 0.036, 0.04]) }
  eyes(h, 0.082, 0.005, 0.138, 0.034, true); ball(h, satin('#e08aa2'), [0, -0.025, 0.178], [0.02, 0.014, 0.014])
  return g
}
/** her book lying open (T-0295), its cover's colour round the pages */
export function openBook(c) {
  const g = G()
  add(g, block(0.2), satin(c), [0, 0.02, 0], [0.4, 0.02, 0.27]).name = 'cover'
  for (const s of [-1, 1]) {
    const page = shape((v) => [v.x * 0.185, Math.max(-0.02, v.y * 0.045) + 0.05 * Math.cos((v.x * s + 1) * 0.9), Math.sign(v.z) * Math.abs(v.z) ** 0.3 * 0.24], 20)
    add(g, page, felt('#fbf3e2'), [s * 0.19, 0.045, 0])
    for (let i = 0; i < 5; i++) tube(g, '#c9b79c', [[s * 0.08, 0.142, -0.14 + i * 0.07], [s * 0.18, 0.13, -0.14 + i * 0.07], [s * 0.29, 0.105, -0.14 + i * 0.07]], 0.006, { seg: 8, sides: 5 })
  }
  tube(g, '#d96a75', [[0, 0.12, -0.2], [0.01, 0.13, 0.1], [0.03, 0.06, 0.32]], 0.013)
  return g
}
/** the shop's own dog, asleep in a round: the cat's shape with a longer nose and hanging ears */
export function napDog() {
  const g = G(), c = '#c08a52', d = '#8a5a32'
  tube(g, c, [[0.3, 0.13, 0.05], [0.12, 0.18, -0.2], [-0.2, 0.18, -0.17], [-0.34, 0.14, 0.05], [-0.2, 0.12, 0.24]], (t) => 0.14 + 0.07 * Math.sin(Math.PI * t), { seg: 60, sides: 26 })
  ball(g, c, [-0.02, 0.15, 0.02], [0.28, 0.17, 0.21]); tube(g, c, [[-0.3, 0.07, 0.14], [-0.12, 0.05, 0.3], [0.08, 0.05, 0.31]], 0.045)
  const h = G([0.27, 0.2, 0.16], [0.1, 0.25, -0.2]); g.add(h); ball(h, c, [0, 0, 0], [0.19, 0.165, 0.165])
  for (const s of [-1, 1]) ball(h, d, [s * 0.18, -0.02, 0.01], [0.055, 0.13, 0.085], [0, 0, s * 0.22])
  ball(h, '#ecd2ae', [0, -0.055, 0.14], [0.09, 0.066, 0.085])
  eyes(h, 0.082, 0.015, 0.132, 0.034, true); ball(h, satin('#4a3b42'), [0, -0.024, 0.218], [0.032, 0.022, 0.02])
  return g
}
/** her dog on a visit, lying by the door */
export function visitor() {
  const rig = buildDog('high', { scarf: '#a594dd' })
  rig.apply({ pose: 'lie', t: 0, mouth: 'closed' })
  const g = G([0, -0.05, 0], [0, 0, 0], 1.5)
  // her front paws down on the floor; the tag is too small to see at her size in the shop
  rig.root.rotation.x += 0.16
  g.add(rig.root)
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.metalness > 0.3) o.visible = false } })
  return g
}
