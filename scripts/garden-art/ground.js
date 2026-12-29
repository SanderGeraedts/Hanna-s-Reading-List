// The ground of the map and the things that stand in it. The map's shape is the app's own.
import { fromCorner, fromPath, hillAt, pathLine, wave } from '../../src/lib/garden/mapShape.ts'
import { THREE, V, Plant, leaf, lump, spread, jit, mix, rng, SIN, glassMat } from './kit.js'
import { bar, cream, slab, wood } from './items.js'
import { tree, dome, snowOn, head } from './plants.js'

// ---- colours ------------------------------------------------------------------------------------
const C = {
  spring: { lawn: ['#9ccb62', '#aed672', '#8abd55'], bed: ['#8a6a4c', '#7a5c42'], cover: ['#8fbf5c', '#a6cf6e', '#79ab50'], path: '#e3d0ab', edge: ['#cdbfa9', '#b9ad9b', '#ded2bf'] },
  summer: { lawn: ['#84ba50', '#96c75e', '#74aa47'], bed: ['#7f6146', '#70543c'], cover: ['#6fa64c', '#82b558', '#5f9443'], path: '#e6d3ac', edge: ['#cdbfa9', '#b9ad9b', '#ded2bf'] },
  autumn: { lawn: ['#a9b558', '#bcbf62', '#99a84f'], bed: ['#7c583e', '#6d4b35'], cover: ['#a39a4c', '#c08a45', '#8c9a4c', '#cf9d4d'], path: '#e0c79f', edge: ['#c7b7a0', '#b3a492', '#d8c9b4'] },
  winter: { lawn: ['#ffffff', '#ffffff', '#f2f6fd'], bed: ['#f3f7fd', '#e9f0fa'], cover: ['#86ab78', '#9cbd8c', '#b7cfae'], path: '#e2d6c4', edge: ['#cfcac6', '#bdb9b8', '#e3dfda'] },
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** the ground: lawn, four beds, the path's bed of sand, the sheep's hill and the hedge round it */
export function ground(L, season, one = (x, y) => season) {
  const P = new Plant(), r = rng('ground' + L.id), S = L.unit, toW = (x, y, h = 0) => V(x / S, h, y / (S * SIN))
  const bedAt = (x, y) => Math.min(...[0, 1, 2, 3].map((c) => fromCorner(L, c, x, y)))
  const M = 40, st = L.id === 'wide' ? 3 : 1.6, nx = Math.ceil((L.W + 2 * M) / st), ny = Math.ceil((L.H + 2 * M + 60) / st), pos = [], col = [], idx = [], c = new THREE.Color()
  const heightAt = (x, y) => { const w = season === 'winter', b = bedAt(x, y), o = Math.abs(fromPath(L, x, y)); let h = wave(x * 1.7, y * 1.7) * (w ? 0.05 : 0.018); h += (w ? 0.24 : 0.12) * smooth(4, -10, b); h -= 0.09 * smooth(L.band / 2 + 3, L.band / 2 - 2, o); h += L.hill.h * hillAt(L, x, y); return h }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = i * st - M, y = j * st - M, h = heightAt(x, y), p = toW(x, y, h), b = bedAt(x, y), o = Math.abs(fromPath(L, x, y)), k = C[one(x, y)], n = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) * Math.cos(y * 0.09)
      c.set(k.lawn[2]).lerp(new THREE.Color(k.lawn[0]), 0.4 + 0.5 * n); if (one(x, y) !== 'winter') c.lerp(new THREE.Color('#d6e58c'), 0.6 * hillAt(L, x, y)); else c.lerp(new THREE.Color('#cfdcf2'), 0.55 * smooth(0, 0.12, hillAt(L, x, y)) * (1 - smooth(0.12, 0.5, hillAt(L, x, y)))); c.lerp(mix(k.bed[0], k.bed[1], n), smooth(1.5, -2.5, b)); c.lerp(new THREE.Color(k.path).multiplyScalar(0.95 + 0.07 * n), smooth(L.band / 2 + 2.5, L.band / 2 - 1.5, o))
      pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b)
    }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); P.solid(g)
  // grass and ground cover
  const blade = leaf('blade', 0.34, { droop: 0.9, thick: 0.1, a: 0.8, b: 1.1 }), clover = leaf('round', 0.95, { droop: 0.4, thick: 0.14 }), area = ((L.W + 20) * (L.H + 20)) / (S * S * SIN)
  for (let i = 0; i < area * 230; i++) {
    const x = r() * (L.W + 20) - 10, y = r() * (L.H + 30) - 10, b = bedAt(x, y), o = Math.abs(fromPath(L, x, y)), se = one(x, y), k = C[se], w = se === 'winter', p = toW(x, y, heightAt(x, y) - 0.01)
    if (o < L.band / 2 + 1.5) continue
    if (b > 1.5) { if (w && r() > 0.035) continue; const a = r() * 6.28; P.leafAt(blade, p, V(Math.cos(a), 0.75, Math.sin(a) * 0.6 + 0.35), 0.075 + r() * 0.06, w ? jit('#a9c497', r) : jit(mix(k.lawn[2], k.lawn[0], 0.35 + 0.5 * r()), r, 0.006, 0.014)) }
    else if (r() < (w ? 0.05 : 0.62)) for (let q = 0; q < 3; q++) { const a = q * 2.09 + r(); P.leafAt(clover, p.clone().add(V(0, 0.02, 0)), V(Math.cos(a), 0.45, Math.sin(a)), 0.05 + r() * 0.035, jit(k.cover[Math.floor(r() * k.cover.length)], r, 0.008, 0.02)) }
  }
  // the season's carpet: drifts of tiny flowers in the beds, far smaller than any plant, so a young garden is never bare
  const CAR = { spring: [['#f6e27a', '#fff3b8'], ['#b79ae6', '#d7c6f5'], ['#ffffff', '#fbe3ec']], summer: [['#ffffff', '#fdf3d0'], ['#b9a2ea', '#cfc0f2'], ['#f6b3c6', '#fbd3dd']], autumn: [['#e58fb4', '#f3bcd2'], ['#e8a13e', '#f2c45c'], ['#b88ad0', '#d3b2e2']], winter: [['#dd8fb8', '#efb9d3'], ['#c9587f', '#e39ab5'], ['#d8413c', '#e86a5a']] }
  for (let q = 0; q < 4; q++) { const n = L.id === 'wide' ? 17 : 13; let made = 0, tries = 0; while (made < n && tries++ < 900) { const x = r() * L.W, y = r() * L.H; if (fromCorner(L, q, x, y) > -8) continue; const se = one(x, y), cs = CAR[se][made % 3]; made++; for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * (L.id === 'wide' ? 25 : 15), X = x + Math.cos(a) * d * 1.3, Y = y + Math.sin(a) * d * 0.7; if (fromCorner(L, q, X, Y) > -3) continue; const p = toW(X, Y, heightAt(X, Y)); for (let j = 0; j < 4; j++) { const an = j * 1.57 + r(); P.leafAt(blade, p, V(Math.cos(an), 1, Math.sin(an)), 0.12, jit(se === 'winter' ? '#5d946c' : C[se].cover[j % 3], r)) } for (let j = 0; j < 3; j++) P.ball(p.clone().add(V((r() - 0.5) * 0.1, 0.07 + r() * 0.07, (r() - 0.5) * 0.1)), 0.032, cs[j % 2], [1, 0.85, 1], lump('fl', 6, 0.16, 12)); if (se === 'winter' && i % 5 === 0) snowOn(P, p.clone().add(V(0, 0.05, 0)), 0.1, [1.4, 0.5, 1]) } } }
  // pebbles along the path, both sides
  const line = pathLine(L)
  for (let q = 0; q < 4; q++) for (let f = 0; f < 1; f += (L.id === 'wide' ? 9 : 6.2) / ((L.rx + L.ry) * 1.6)) for (const e of [-1, 1]) { const a = line(q, f + r() * 0.004), x = a.x + a.nx * e * (L.band / 2 + 1), y = a.y + a.ny * e * (L.band / 2 + 1); P.ball(toW(x, y, heightAt(x, y) + 0.015), (0.055 + r() * 0.035), jit(C[one(x, y)].edge[Math.floor(r() * 3)], r), [1.2, 0.75, 1], lump('peb', 3, 0.08, 12)); if (one(x, y) === 'winter' && r() < 0.35) snowOn(P, toW(x, y, heightAt(x, y) + 0.06), 0.06, [1.3, 0.45, 1.1]) }
  if (season === 'winter') for (let i = 0; i < 46; i++) { const x = r() * L.W, y = L.top * 0.5 + r() * (L.H - L.top * 0.5), o = Math.abs(fromPath(L, x, y)); if (o > L.band) snowOn(P, toW(x, y, heightAt(x, y) - 0.02), 0.18 + r() * 0.24, [1.5, 0.3, 1]) }
  // the hedge round the garden: soft clipped domes; the trees of each corner stand behind it at the top
  const hd = (x, y, rr, se) => { const o = dome({ id: 'hedge' + Math.round(x), size: [rr, rr * 0.82], col: [{ spring: ['#7db457', '#8fc165'], summer: ['#5f9a4c', '#70aa57'], autumn: ['#93994b', '#b5924a', '#7f9148'], winter: ['#4f8560', '#5d946c'] }[se]], leaf: { shape: 'oval', w: 0.62, size: 0.1, n: 260 }, ever: 1 }, se); o.position.copy(toW(x, y)); P.add(o) }
  const gx = L.id === 'wide' ? 27 : 15
  for (const x of [-2, L.W + 2]) for (let y = L.top * 0.75; y < L.H + 20; y += gx * 1.1) hd(x, y, 0.36 + r() * 0.05, one(x, y))
  for (let x = 8; x < L.W; x += gx * 1.35) if (Math.abs(x - L.cx) > (L.id === 'wide' ? 62 : 34)) hd(x, L.H + (L.id === 'wide' ? 8 : 4), 0.36 + r() * 0.05, one(x, L.H))
  for (let x = -6; x < L.W + 20; x += gx * 1.2) hd(x, L.id === 'wide' ? 20 : 12, 0.4, one(x, 5))
  return P.build()
}

// ---- things -------------------------------------------------------------------------------------
export const THINGS = {
  greenhouse(s) {
    const P = new Plant(), W = 0.95, D = 0.62, H = 0.8, T = 1.3, f = '#fdfaf2', roof = '#cdb6ee'
    slab(P, W * 2.06, 0.2, D * 2.06, V(0, 0.1, 0), '#c98f74')
    slab(P, W * 1.9, 0.02, D * 1.9, V(0, 0.21, 0), '#d9b894'); for (const x of [-W, W]) P.ball(V(x, T + 0.08, 0), 0.065, '#cdb6ee'); const post = [[-W, -D], [W, -D], [-W, D], [W, D]]; for (const [x, z] of post) bar(P, V(x, 0.2, z), V(x, H, z), 0.035, f)
    for (const z of [-D, D]) { bar(P, V(-W, H, z), V(W, H, z), 0.035, f); bar(P, V(-W, 0.22, z), V(W, 0.22, z), 0.035, f); for (const x of [-0.5, 0, 0.5]) { bar(P, V(x * W, 0.2, z), V(x * W, H, z), 0.022, f); bar(P, V(x * W, H, z), V(x * W, T, 0), 0.022, f) } }
    for (const x of [-W, W]) { bar(P, V(x, H, -D), V(x, T, 0), 0.035, f); bar(P, V(x, H, D), V(x, T, 0), 0.035, f); bar(P, V(x, H, -D), V(x, H, D), 0.03, f) } bar(P, V(-W, T, 0), V(W, T, 0), 0.055, roof); for (const z of [-D, D]) bar(P, V(-W, H, z), V(W, H, z), 0.05, roof); slab(P, 0.34, 0.58, 0.03, V(0, 0.49, D + 0.02), '#cdb6ee'); slab(P, 0.24, 0.34, 0.035, V(0, 0.57, D + 0.025), '#d8f0ec'); P.ball(V(0.11, 0.42, D + 0.05), 0.022, '#f0c04a')
    const pots = ['#e07f94', '#f8c23a', '#a88ade', '#ffffff', '#ea5a3f', '#8fb0ea']; for (let i = 0; i < 6; i++) { const x = -0.72 + i * 0.29, z = i % 2 ? 0.28 : -0.12; P.ball(V(x, 0.3, z), 0.1, '#cf7f5c', [1, 0.9, 1]); for (const d of spread(26, -0.2)) P.leafAt(leaf('oval', 0.6), V(x, 0.42, z).addScaledVector(d, 0.05), d, 0.17, i % 2 ? '#6da24a' : '#8fc05c'); for (const d of spread(7, 0.2)) P.ball(V(x, 0.47, z).addScaledVector(d, 0.15), 0.045, pots[i]) }
    P.build(); const pane = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); P.add(new THREE.Mesh(g, glassMat)) }
    pane([-W, 0.2, D], [W, 0.2, D], [W, H, D], [-W, H, D]); pane([-W, H, D], [W, H, D], [W, T, 0], [-W, T, 0]); pane([W, 0.2, D], [W, 0.2, -D], [W, H, -D], [W, H, D])
    if (s === 'winter') { const Q = new Plant(); for (let i = 0; i < 7; i++) snowOn(Q, V(-W + 0.12 + i * 0.29, T - 0.06, 0.1), 0.21, [1.1, 0.42, 1.2]); for (let i = 0; i < 5; i++) snowOn(Q, V(-W + i * 0.46, 0.02, D + 0.1), 0.24, [1.3, 0.4, 0.8]); P.add(Q.build()) }
    return P
  },
  lantern(s) { const P = new Plant(); bar(P, V(0, 0, 0), V(0, 0.86, 0), 0.034, '#5d5468'); P.ball(V(0, 0.02, 0), 0.09, '#5d5468', [1, 0.5, 1]); slab(P, 0.24, 0.035, 0.24, V(0, 0.88, 0), '#5d5468'); P.ball(V(0, 1.02, 0), 0.115, '#ffe9ae', [1, 1.15, 1]); for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) bar(P, V(x, 0.88, z), V(x, 1.16, z), 0.013, '#5d5468'); P.solid(new THREE.ConeGeometry(0.2, 0.15, 4).rotateY(0.785).translate(0, 1.23, 0).toNonIndexed(), '#5d5468'); P.ball(V(0, 1.33, 0), 0.03, '#5d5468'); if (s === 'winter') { snowOn(P, V(0, 1.27, 0), 0.13, [1, 0.5, 1]); snowOn(P, V(0, 0, 0), 0.2, [1, 0.3, 1]); for (const d of spread(16, -0.4, 0.5)) P.leafAt(leaf('lance', 0.4), V(0, 0.7, 0).addScaledVector(d, 0.04), d, 0.12, '#3f8c59'); P.ball(V(0.03, 0.7, 0.1), 0.035, '#dc2f34'); P.ball(V(-0.04, 0.68, 0.1), 0.03, '#dc2f34') } return P.build() },
  bench(s) { const P = new Plant(); for (const x of [-0.34, 0.34]) { bar(P, V(x, 0, 0.12), V(x, 0.28, 0.12), 0.03, wood); bar(P, V(x, 0, -0.12), V(x, 0.62, -0.16), 0.03, wood) } for (const z of [-0.08, 0.03, 0.14]) slab(P, 0.86, 0.045, 0.09, V(0, 0.3, z), '#cda072'); for (const y of [0.44, 0.57]) slab(P, 0.86, 0.09, 0.04, V(0, y, -0.15), '#cda072'); if (s === 'winter') { for (const x of [-0.26, 0, 0.26]) snowOn(P, V(x, 0.33, 0.02), 0.17, [1, 0.35, 0.9]); for (const x of [-0.26, 0, 0.26]) snowOn(P, V(x, 0.62, -0.15), 0.15, [1, 0.3, 0.4]) } return P.build() },
  /** the rose arch over the gate */
  arch(s) { const P = new Plant(), r = rng('gate'); for (const x of [-0.62, 0.62]) { bar(P, V(x, 0, 0), V(x, 1.05, 0), 0.055, cream); P.ball(V(x, 0.02, 0), 0.1, '#cfc4b4', [1, 0.6, 1]) } const c = P.tube([V(-0.62, 1.02, 0), V(-0.4, 1.42, 0), V(0, 1.58, 0), V(0.4, 1.42, 0), V(0.62, 1.02, 0)], 0.055, 0.055, cream, 20, 8); const cols = { spring: ['#f6c3d3', '#fdeaf0'], summer: ['#ee6d88', '#fac0cd'], autumn: ['#e2793a', '#d9563c', '#f0c24f'], winter: ['#dc2f34', '#dc2f34'] }[s]; for (let i = 0; i <= 70; i++) { const t = i / 70, p = i < 50 ? c.getPointAt(i / 49) : V(i % 2 ? 0.62 : -0.62, 0.15 + ((i - 50) / 20) * 0.9, 0); for (let k = 0; k < 6; k++) P.leafAt(leaf('oval', 0.55), p.clone().add(V((r() - 0.5) * 0.1, (r() - 0.5) * 0.1, (r() - 0.2) * 0.12)), V(r() - 0.5, r() - 0.4, r()), 0.13, jit(s === 'winter' ? '#3f7f56' : s === 'autumn' ? '#a39a4c' : '#6da24a', r)); if (i % 2 === 0) P.ball(p.clone().add(V((r() - 0.5) * 0.14, (r() - 0.5) * 0.14, 0.11)), s === 'winter' ? 0.035 : 0.055, cols[i % cols.length], [1, 1, 1], lump('fl', 6, 0.16, 12)); if (s === 'winter' && i < 50 && i % 4 === 0) snowOn(P, p.clone().add(V(0, 0.08, 0)), 0.1, [1.2, 0.55, 1]) } return P.build() },
  pond(s) { const P = new Plant(), r = rng('pond'), w = s === 'winter'; const g = new THREE.CircleGeometry(0.98, 48); g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0); const c = new Float32Array(g.attributes.position.count * 3), a = new THREE.Color(w ? '#d9ecf7' : '#4f9fc0'), b = new THREE.Color(w ? '#b4d6ec' : '#8fd0dc'); for (let i = 0; i < c.length / 3; i++) { const x = g.attributes.position.getX(i), z = g.attributes.position.getZ(i), k = a.clone().lerp(b, Math.hypot(x, z) ** 2); c.set([k.r, k.g, k.b], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1 })); P.add(m)
    for (let i = 0; i < 34; i++) { const t = (i / 34) * 6.283, q = 1 + r() * 0.05; P.ball(V(Math.cos(t) * q, 0.03, Math.sin(t) * q), 0.095 + r() * 0.05, jit(['#cfc6ba', '#b9b2ab', '#ded6ca'][i % 3], r), [1.15, 0.75, 1], lump('peb', 3, 0.08, 12)); if (w && r() < 0.7) snowOn(P, V(Math.cos(t) * q, 0.1, Math.sin(t) * q), 0.1, [1.25, 0.45, 1.1]) }
    if (!w) for (const [x, z, k] of [[-0.45, 0.2, 1], [0.3, 0.42, 0.8], [0.5, -0.2, 0.9], [-0.1, -0.45, 0.75]]) { P.solid(new THREE.CylinderGeometry(0.17 * k, 0.17 * k, 0.02, 20, 1, false, 0.4, 5.7).translate(x, 0.05, z).toNonIndexed(), s === 'autumn' ? '#a5a24c' : '#6fae5c'); if (s !== 'autumn') for (let i = 0; i < 12; i++) { const t = i * 0.52; P.leafAt(leaf('petal', 0.5), V(x, 0.08, z), V(Math.cos(t), 0.5 + (i % 2) * 0.6, Math.sin(t)), 0.11 * k, i % 2 ? '#fdeef4' : '#f5b9cf') } }
    for (const [x, z] of [[-0.95, -0.42], [0.98, 0.3], [0.86, -0.52]]) for (let i = 0; i < 9; i++) { const h = 0.42 + r() * 0.3, e = V(x + (r() - 0.5) * 0.3, h, z + (r() - 0.5) * 0.16); P.leafAt(leaf('blade', 0.12), V(x + (r() - 0.5) * 0.12, 0, z), V(e.x - x, h * 2.4, 0.1), h, w ? '#c9b98c' : s === 'autumn' ? '#c0a558' : '#7fb457'); if (i < 3) { bar(P, V(x, 0, z), e, 0.01, '#a9965e'); P.ball(e, 0.032, '#8a5c3c', [1, 2.6, 1]) } } return P.build() },
  /** the reading tree without its books: the painter hangs those in, one per book (`treebook`, TREE_BOOKS) */
  readingtree(s) {
    const o = tree({ id: 'year', trunk: 0.15, fork: 0.7, bark: '#8f6a4e', blobs: [[0, 1.95, 0, 0.5], [-0.55, 1.5, 0.08, 0.46], [0.56, 1.54, 0.04, 0.47], [0.05, 1.42, 0.5, 0.46], [-0.1, 1.5, -0.45, 0.42]], leaf: { shape: 'oval', w: 0.6, size: 0.17, n: 82 }, col: [['#fbd9e4', '#f9cbd9', '#f4b9cc'], ['#7fb356', '#92c266', '#6da24a'], ['#eeb648', '#f4c95c', '#e09c3c'], []], blossom: ['#fdeaf0', '#fbd5e0'], blossomN: 0.5, blossomR: 0.1 }, s)
    if (s !== 'winter') return o
    const P = new Plant()
    spread(30).forEach((d, k) => P.ball(V(d.x * 1.02, 1.6 + d.y * 0.72, 0.05 + d.z * 0.95), 0.034, ['#ffe08a', '#ffd9a0', '#ffc4cf'][k % 3]))
    o.add(P.build())
    return o
  },
  /** one tiny book for the reading tree; white, so the painter can give it its book's colour */
  treebook() { const P = new Plant(); slab(P, 0.12, 0.155, 0.04, V(0, 0.08, 0), '#ffffff', [-0.35, 0.25, 0]); slab(P, 0.012, 0.155, 0.046, V(-0.05, 0.08, 0.013), '#e4e0da', [-0.35, 0.25, 0]); return P.build() },
  fence(s) { const P = new Plant(); for (const x of [-0.6, -0.2, 0.2, 0.6]) { bar(P, V(x, 0, 0), V(x, 0.5, 0), 0.045, cream); if (s === 'winter') snowOn(P, V(x, 0.5, 0), 0.07, [1, 0.6, 1]) } for (const y of [0.2, 0.38]) slab(P, 1.4, 0.06, 0.035, V(0, y, 0.03), cream); return P.build() },
  snowman(s) { if (s !== 'winter') return null; const P = new Plant(); P.ball(V(0, 0.24, 0), 0.29, '#fbfdff', [1, 0.92, 1], lump('sm', 5, 0.03)); P.ball(V(0, 0.64, 0), 0.21, '#fbfdff'); P.ball(V(0, 0.94, 0.01), 0.165, '#fbfdff'); for (const x of [-0.055, 0.055]) P.ball(V(x, 0.99, 0.145), 0.024, '#2a2230'); P.leafAt(leaf('lance', 0.35), V(0, 0.95, 0.15), V(0.15, -0.1, 1), 0.19, '#ee8a35'); for (const y of [0.56, 0.7]) P.ball(V(0, y, 0.205), 0.026, '#5d4a7a'); P.solid(new THREE.TorusGeometry(0.15, 0.05, 10, 24).rotateX(1.57).translate(0, 0.8, 0), '#b99be8'); slab(P, 0.09, 0.26, 0.05, V(0.13, 0.68, 0.17), '#b99be8', [0.1, 0, 0.2]); P.ball(V(0, 1.06, 0), 0.155, '#b99be8', [1, 0.75, 1]); P.ball(V(0, 1.2, 0), 0.055, '#fff', [1, 1, 1], lump('pp', 12, 0.12)); for (const e of [-1, 1]) bar(P, V(e * 0.18, 0.68, 0), V(e * 0.44, 0.84, 0.05), 0.016, '#7d5a41'); return P.build() },
  seedflower(s) { const P = new Plant(); for (let i = 0; i < 6; i++) { const a = i * 1.05; P.leafAt(leaf('oval', 0.45), V(0, 0, 0), V(Math.cos(a), 0.5, Math.sin(a)), 0.2, '#7fb457') } bar(P, V(0, 0, 0), V(0, 0.34, 0), 0.02, '#7fa35c'); head(P, V(0, 0.36, 0), V(0, 0.8, 0.6), 0.2, { petals: 7, w: 0.8, colors: ['#ffffff'], eyeR: 0.3, open: 0.25 }); return P.build() },
  mound() { const P = new Plant(); P.ball(V(0, 0, 0), 0.26, '#8a6547', [1, 0.32, 0.85], lump('soil', 7, 0.1)); for (const d of spread(9, 0.3)) P.ball(V(d.x * 0.2, 0.07, d.z * 0.17), 0.03, '#a57d5a'); return P.build() },
  birdhouse(s) { const P = new Plant(); bar(P, V(0, 0, 0), V(0, 0.95, 0), 0.035, wood); slab(P, 0.3, 0.32, 0.26, V(0, 1.1, 0), '#f3b6c4'); slab(P, 0.28, 0.035, 0.36, V(-0.1, 1.33, 0), '#8f7bc0', [0, 0, 0.7]); slab(P, 0.28, 0.035, 0.36, V(0.1, 1.33, 0), '#8f7bc0', [0, 0, -0.7]); P.ball(V(0, 1.12, 0.13), 0.055, '#5a4038', [1, 1, 0.3]); if (s === 'winter') { snowOn(P, V(-0.09, 1.38, 0), 0.15, [1, 0.4, 1.2]); snowOn(P, V(0.09, 1.38, 0), 0.15, [1, 0.4, 1.2]) } return P.build() },
}
