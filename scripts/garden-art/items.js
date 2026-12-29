// What she earns, and what comes by itself (T-0289 Design §4), beside the things of ground.js.
// A model gets the season and answers with its shape, or null when it isn't there in that season.
import { BROOK, BROOK_SCALE, brookAt, fromPath } from '../../src/lib/garden/mapShape.ts'
import { THREE, V, Plant, leaf, lump, spread, jit, rng, SIN } from './kit.js'
import { snowOn } from './plants.js'

export const wood = '#b98a5e', cream = '#fbf4e6'
export const bar = (P, a, b, r, c) => P.tube([a, a.clone().lerp(b, 0.5), b], r, r, c, 3, 8)
export const slab = (P, w, h, d, p, c, rot = [0, 0, 0]) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(p.x, p.y, p.z); return P.solid(g.toNonIndexed(), c) }
const metal = '#5d5468', stone = '#d9d2c8', gold = '#f0c04a'
const cyl = (P, r0, r1, h, y, c, n = 32) => P.solid(new THREE.CylinderGeometry(r0, r1, h, n).translate(0, y, 0).toNonIndexed(), c)
const turned = (P, pts, c) => P.solid(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 32), c)
const fl = () => lump('fl', 6, 0.16, 12)

/** a small dove, looking left (-1) or right (1) */
function dove(P, p, e, c = '#ffffff', wing = '#eef0f6') {
  const at = (x, y, z) => p.clone().add(V(x, y, z))
  P.ball(p, 0.085, c, [1.3, 0.95, 0.9])
  P.ball(at(e * 0.09, 0.09, 0.01), 0.052, c)
  P.leafAt(leaf('petal', 0.6), at(-e * 0.07, 0, 0), V(-e, 0.25, 0), 0.14, c)
  P.leafAt(leaf('oval', 0.6, { thick: 0.16 }), at(e * 0.05, 0.03, 0.07), V(-e, 0.1, 0.1), 0.14, wing, 0, V(0, 0.4, 1))
  P.leafAt(leaf('lance', 0.7), at(e * 0.135, 0.085, 0.01), V(e, -0.1, 0), 0.045, '#f0a24a')
  P.ball(at(e * 0.105, 0.1, 0.048), 0.011, '#3a2f3a')
}
function robin(P, p) {
  const at = (x, y, z) => p.clone().add(V(x, y, z))
  P.ball(p, 0.082, '#b08a66', [1.1, 1, 1])
  P.ball(at(-0.03, 0, 0.03), 0.072, '#e8663c')
  P.ball(at(-0.03, 0.09, 0.01), 0.056, '#b08a66')
  P.ball(at(-0.048, 0.078, 0.032), 0.036, '#e8663c')
  P.leafAt(leaf('lance', 0.6), at(-0.08, 0.085, 0.03), V(-1, 0, 0.3), 0.04, '#7a5a3a')
  P.ball(at(-0.05, 0.11, 0.052), 0.01, '#2f2630')
  P.leafAt(leaf('oval', 0.4), at(0.05, 0.01, 0), V(1, 0.35, 0), 0.12, '#97734f')
}

export const ITEMS = {
  // ---- the gate: posts from the start; the arch, the wings and what hangs there stand on the same foot
  posts(s) {
    const P = new Plant()
    for (const x of [-0.62, 0.62]) {
      bar(P, V(x, 0, 0), V(x, 1.05, 0), 0.055, cream)
      P.ball(V(x, 1.1, 0), 0.085, '#cdb6ee')
      P.ball(V(x, 0.02, 0), 0.1, '#cfc4b4', [1, 0.6, 1])
      if (s === 'winter') { snowOn(P, V(x, 1.17, 0), 0.075, [1, 0.6, 1]); snowOn(P, V(x, 0, 0.02), 0.16, [1.2, 0.35, 1]) }
    }
    return P.build()
  },
  gate(s) {
    const P = new Plant()
    for (const e of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = e * (0.55 - i * 0.112), z = 0.03 + i * 0.03, h = 0.52 + i * 0.045
        slab(P, 0.075, h, 0.035, V(x, 0.08 + h / 2, z), cream)
        P.ball(V(x, 0.09 + h, z), 0.04, cream)
        if (s === 'winter') snowOn(P, V(x, 0.12 + h, z), 0.05, [1, 0.6, 1])
      }
      for (const y of [0.22, 0.46]) bar(P, V(e * 0.6, y, 0.01), V(e * 0.09, y, 0.14), 0.024, '#e9dcc6')
    }
    P.ball(V(0.06, 0.42, 0.19), 0.035, gold)
    return P.build()
  },
  gatelanterns(s) {
    const P = new Plant()
    for (const e of [-1, 1]) {
      bar(P, V(e * 0.62, 0.98, 0), V(e * 0.86, 0.98, 0.04), 0.017, metal)
      bar(P, V(e * 0.86, 0.98, 0.04), V(e * 0.86, 0.88, 0.04), 0.009, metal)
      P.ball(V(e * 0.86, 0.74, 0.04), 0.105, '#ffe9ae', [1, 1.15, 1])
      P.ball(V(e * 0.86, 0.86, 0.04), 0.07, metal, [1, 0.45, 1])
      P.ball(V(e * 0.86, 0.62, 0.04), 0.055, metal, [1, 0.4, 1])
      if (s === 'winter') snowOn(P, V(e * 0.86, 0.89, 0.04), 0.07, [1, 0.5, 1])
    }
    return P.build()
  },
  chime(s) {
    if (s !== 'spring') return null
    const P = new Plant()
    bar(P, V(0.62, 0.92, 0.03), V(0.36, 0.92, 0.07), 0.015, wood)
    P.ball(V(0.36, 0.82, 0.07), 0.085, '#e6c69c', [1, 0.35, 1])
    ;[-0.06, -0.02, 0.025, 0.065].forEach((x, i) => bar(P, V(0.36 + x, 0.82, 0.08 + (i % 2) * 0.04), V(0.36 + x, 0.52 - (i % 2) * 0.07, 0.08 + (i % 2) * 0.04), 0.017, ['#a9d8d0', '#f5b9cf', '#cdb6ee', '#f6dc8c'][i]))
    P.ball(V(0.36, 0.44, 0.09), 0.035, '#f08aa8')
    return P.build()
  },
  garland(s) {
    if (s !== 'summer') return null
    const P = new Plant(), cols = ['#fdf3e4', '#f7bfae', '#f6d79a', '#bfe0dc', '#f3c3d6']
    const c = P.tube([V(-0.62, 0.98, 0.06), V(-0.3, 0.76, 0.09), V(0, 0.69, 0.1), V(0.3, 0.76, 0.09), V(0.62, 0.98, 0.06)], 0.011, 0.011, '#c9b38c', 20, 6)
    for (let i = 0; i < 9; i++) {
      const p = c.getPointAt(0.06 + i * 0.11)
      for (let k = -2; k <= 2; k++) P.leafAt(leaf('petal', 0.62, { thick: 0.16, droop: 0.1 }), p.clone().add(V(0, 0.01, 0.01)), V(k * 0.34, -1, 0.12), 0.125, cols[i % 5])
      P.ball(p, 0.022, cols[i % 5])
    }
    return P.build()
  },
  acornlantern(s) {
    if (s !== 'autumn') return null
    const P = new Plant(), x = 0.36, z = 0.07
    bar(P, V(0.62, 0.92, 0.03), V(x, 0.92, z), 0.015, wood)
    bar(P, V(x, 0.92, z), V(x, 0.8, z), 0.008, wood)
    P.ball(V(x, 0.62, z), 0.115, '#ffcf7a', [1, 1.15, 1])
    P.ball(V(x, 0.5, z), 0.03, '#e0963c', [1, 1.4, 1])
    P.ball(V(x, 0.72, z), 0.13, '#a9713f', [1, 0.55, 1], lump('acorn', 16, 0.1, 30))
    P.ball(V(x, 0.81, z), 0.025, '#80543a', [1, 1.4, 1])
    for (const e of [-1, 1]) P.leafAt(leaf('lobe', 0.7), V(x, 0.8, z + 0.02), V(e, -0.1, 0.4), 0.17, e > 0 ? '#e2793a' : '#d9a23c')
    return P.build()
  },
  wreath(s) {
    if (s !== 'winter') return null
    const P = new Plant(), r = rng('wreath'), x0 = 0.62, y0 = 0.66
    for (let i = 0; i < 84; i++) {
      const a = i * 0.0748
      P.leafAt(leaf('lance', 0.45), V(x0 + Math.cos(a) * 0.15, y0 + Math.sin(a) * 0.15, 0.09 + r() * 0.03), V(Math.cos(a + 1.2) + r() - 0.5, Math.sin(a + 1.2) + r() - 0.5, 0.5), 0.105, jit(['#3f8c59', '#5aa06c'][i % 2], r))
    }
    for (let i = 0; i < 14; i++) { const a = (i >> 1) * 0.9 + 0.3; P.ball(V(x0 + Math.cos(a) * 0.16 + (r() - 0.5) * 0.05, y0 + Math.sin(a) * 0.16 + (r() - 0.5) * 0.04, 0.16), 0.026, '#dc2f34') }
    for (const e of [-1, 1]) {
      P.leafAt(leaf('heart', 0.8, { thick: 0.18 }), V(x0, 0.5, 0.17), V(e, 0.15, 0.2), 0.13, '#d9485a')
      P.leafAt(leaf('blade', 0.36), V(x0, 0.5, 0.17), V(e * 0.4, -1, 0.1), 0.17, '#d9485a')
    }
    P.ball(V(x0, 0.5, 0.19), 0.03, '#e8687a')
    snowOn(P, V(x0, 0.83, 0.1), 0.1, [1.3, 0.4, 0.8])
    return P.build()
  },

  // ---- by the hill and the greenhouse
  dovecote(s) {
    const P = new Plant()
    bar(P, V(0, 0, 0), V(0, 1.05, 0), 0.055, cream)
    P.ball(V(0, 0.02, 0), 0.12, '#cfc4b4', [1, 0.5, 1])
    cyl(P, 0.3, 0.3, 0.5, 1.3, cream, 8)
    cyl(P, 0.35, 0.35, 0.045, 1.05, '#cdb6ee')
    P.solid(new THREE.ConeGeometry(0.43, 0.36, 24).translate(0, 1.72, 0).toNonIndexed(), '#8f7bc0')
    P.ball(V(0, 1.93, 0), 0.045, gold)
    for (const a of [-0.8, 0, 0.8]) for (const y of [1.2, 1.42]) {
      const d = V(Math.sin(a), 0, Math.cos(a))
      P.ball(d.clone().multiplyScalar(0.285).add(V(0, y, 0)), 0.06, '#5a4038', [1, 1.1, 0.5])
      slab(P, 0.13, 0.02, 0.07, d.clone().multiplyScalar(0.32).add(V(0, y - 0.075, 0)), '#cdb6ee')
    }
    dove(P, V(0.2, 1.13, 0.34), 1)
    dove(P, V(-0.28, 1.86, 0.08), -1)
    if (s === 'winter') { for (const d of spread(9, 0.2, 0.9)) snowOn(P, V(d.x * 0.33, 1.6 + d.y * 0.28, d.z * 0.33), 0.13, [1.2, 0.5, 1.2]); snowOn(P, V(0, 0, 0.02), 0.26, [1, 0.25, 1]) }
    return P.build()
  },
  beehive(s) {
    const P = new Plant()
    for (const x of [-0.2, 0.2]) for (const z of [-0.12, 0.14]) bar(P, V(x, 0, z), V(x * 0.9, 0.2, z), 0.028, wood)
    slab(P, 0.62, 0.05, 0.5, V(0, 0.22, 0), '#cda072')
    ;[[0.27, 0.3], [0.285, 0.39], [0.275, 0.48], [0.245, 0.57], [0.19, 0.655], [0.11, 0.72]].forEach(([q, y], i) => P.solid(new THREE.TorusGeometry(q * 0.8, 0.062, 12, 32).rotateX(1.5708).translate(0, y, 0), i % 2 ? '#efc566' : '#e6b550'))
    P.ball(V(0, 0.48, 0), 0.23, '#e0ad48', [1, 1.05, 1])
    P.ball(V(0, 0.36, 0.26), 0.062, '#5a3a24', [1, 0.9, 0.5])
    if (s === 'winter') { snowOn(P, V(0, 0.77, 0), 0.17, [1.1, 0.5, 1.1]); snowOn(P, V(0.05, 0.25, 0.2), 0.12, [1.6, 0.3, 0.6]) }
    else
      for (const [x, y, z] of [[0.3, 0.62, 0.2], [-0.32, 0.5, 0.18], [0.12, 0.42, 0.36]]) {
        P.ball(V(x, y, z), 0.036, '#f3c23c', [1.3, 1, 1])
        P.ball(V(x + 0.012, y, z), 0.037, '#4a3528', [0.35, 1.02, 1.02])
        for (const e of [-1, 1]) P.leafAt(leaf('round', 0.6), V(x, y + 0.03, z), V(e * 0.5, 0.8, 0.1), 0.06, '#ffffff')
      }
    return P.build()
  },
  shed(s) {
    const P = new Plant(), W = 0.5, w = s === 'winter', r = rng('shed')
    slab(P, W * 2, 0.82, 0.62, V(0, 0.41, 0.03), '#a9c8b4')
    for (let i = 0; i < 7; i++) slab(P, 0.138, 0.82, 0.05, V(-W + 0.07 + i * 0.143, 0.41, 0.36), i % 2 ? '#c4dccb' : '#b5d2bf')
    const gable = new THREE.BufferGeometry()
    gable.setAttribute('position', new THREE.Float32BufferAttribute([-W, 0.82, 0.38, W, 0.82, 0.38, 0, 1.18, 0.38], 3))
    gable.computeVertexNormals()
    P.solid(gable, '#bcd8c6')
    for (const e of [-1, 1]) slab(P, 0.68, 0.055, 0.86, V(e * 0.29, 1.0, 0.03), '#b98a6b', [0, 0, -e * 0.62])
    slab(P, 0.3, 0.6, 0.04, V(-0.18, 0.32, 0.4), '#8f6f56')
    P.ball(V(-0.07, 0.33, 0.43), 0.022, gold)
    slab(P, 0.28, 0.26, 0.03, V(0.24, 0.52, 0.4), cream)
    slab(P, 0.22, 0.2, 0.035, V(0.24, 0.52, 0.405), '#ffe9b8')
    slab(P, 0.02, 0.2, 0.04, V(0.24, 0.52, 0.41), cream)
    slab(P, 0.32, 0.07, 0.09, V(0.24, 0.36, 0.44), '#cf7f5c')
    for (let i = 0; i < 9; i++) P.ball(V(0.11 + i * 0.033, 0.42 + (i % 2) * 0.03, 0.46), 0.034, w ? ['#3f8c59', '#dc2f34'][i % 2] : ['#f08aa8', '#ffffff', '#6da24a'][i % 3], [1, 1, 1], fl())
    P.ball(V(0.42, 0.09, 0.5), 0.09, '#cf7f5c')
    P.ball(V(0.42, 0.18, 0.5), 0.085, '#6da24a', [1, 0.8, 1], lump('pot', 6, 0.12))
    if (w) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) snowOn(P, V(e * (0.12 + (i % 2) * 0.28), 1.17 - (i % 2) * 0.2, -0.22 + Math.floor(i / 2) * 0.26 + r() * 0.03), 0.19, [1.1, 0.4, 1])
    return P.build()
  },
  /** a golden hen on the greenhouse's ridge; stands on the greenhouse's own foot */
  vane(s) {
    const P = new Plant(), m = '#6a5f78', front = V(0, 0, 1)
    bar(P, V(0, 1.32, 0), V(0, 1.78, 0), 0.018, m)
    bar(P, V(-0.14, 1.5, 0), V(0.14, 1.5, 0), 0.011, m)
    bar(P, V(0, 1.5, -0.14), V(0, 1.5, 0.14), 0.011, m)
    bar(P, V(-0.2, 1.72, 0), V(0.22, 1.72, 0), 0.013, m)
    P.leafAt(leaf('heart', 0.9), V(0.2, 1.72, 0), V(1, 0, 0), 0.12, gold, 0, front)
    P.ball(V(-0.02, 1.86, 0), 0.085, gold, [1.25, 0.95, 0.55])
    P.ball(V(0.09, 1.96, 0), 0.05, gold, [1, 1, 0.7])
    P.leafAt(leaf('petal', 0.6), V(-0.09, 1.88, 0), V(-1, 0.9, 0), 0.15, '#e6ae34', 0, front)
    P.ball(V(0.09, 2.015, 0), 0.022, '#dc4a3c', [1.3, 1, 0.7])
    P.leafAt(leaf('lance', 0.6), V(0.13, 1.96, 0), V(1, -0.1, 0), 0.05, '#ee8a35')
    if (s === 'winter') snowOn(P, V(-0.02, 1.94, 0), 0.05, [1.3, 0.5, 0.8])
    return P.build()
  },
  seedtray(s) {
    if (s !== 'spring') return null
    const P = new Plant(), g = leaf('oval', 0.6, { droop: 0.6 })
    slab(P, 0.62, 0.11, 0.34, V(0, 0.06, 0), '#c99a6b')
    slab(P, 0.55, 0.03, 0.27, V(0, 0.115, 0), '#7a5a42')
    for (let i = 0; i < 12; i++) {
      const x = -0.22 + (i % 4) * 0.147, z = -0.09 + Math.floor(i / 4) * 0.09, h = 0.08 + (i % 3) * 0.02
      bar(P, V(x, 0.12, z), V(x, 0.12 + h, z), 0.009, '#93bd5c')
      for (const e of [-1, 1]) P.leafAt(g, V(x, 0.12 + h, z), V(e, 0.6, 0.25), 0.085, i % 2 ? '#a4cf62' : '#8fc255')
    }
    return P.build()
  },

  // ---- in the middle
  birdbath(s) {
    const P = new Plant(), w = s === 'winter'
    P.ball(V(0, 0.03, 0), 0.19, stone, [1, 0.35, 1])
    bar(P, V(0, 0, 0), V(0, 0.5, 0), 0.065, stone)
    P.ball(V(0, 0.26, 0), 0.085, stone, [1, 0.5, 1])
    turned(P, [[0.02, 0.44], [0.16, 0.47], [0.31, 0.57], [0.34, 0.61], [0.3, 0.61], [0.2, 0.55], [0.02, 0.53]], stone)
    cyl(P, 0.285, 0.285, 0.012, 0.595, w ? '#dcecf6' : '#7cc3d4')
    if (w) { robin(P, V(0.2, 0.68, 0.06)); snowOn(P, V(-0.24, 0.62, 0.06), 0.12, [1.1, 0.45, 1]); snowOn(P, V(0, 0, 0.02), 0.27, [1, 0.25, 1]) }
    else dove(P, V(-0.2, 0.68, 0.05), 1, '#8fb0ea', '#b9cdf3')
    return P.build()
  },
  /** in the middle of the pond, on the pond's own foot; in winter with icicles */
  fountain(s) {
    const P = new Plant(), w = s === 'winter', st = '#e0d8cc', c = w ? '#eef6fc' : '#c9ebf5'
    P.ball(V(0, 0.06, 0), 0.2, st, [1, 0.5, 1])
    bar(P, V(0, 0, 0), V(0, 0.62, 0), 0.06, st)
    for (const [y, q] of [[0.34, 0.3], [0.6, 0.17]]) {
      turned(P, [[0.02, y - 0.1], [q * 0.6, y - 0.06], [q, y], [q * 0.93, y + 0.02], [0.02, y - 0.02]], st)
      cyl(P, q * 0.9, q * 0.9, 0.012, y + 0.005, w ? '#e3f0f8' : '#a9dcea')
    }
    P.ball(V(0, 0.7, 0), 0.055, st)
    for (const [y, q, n, d] of [[0.35, 0.29, 14, 0.29], [0.61, 0.165, 10, 0.24]])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283
        if (w) P.leafAt(leaf('lance', 0.24, { droop: 0.02, thick: 0.2 }), V(Math.cos(a) * q, y, Math.sin(a) * q), V(0, -1, 0.02), d * (0.5 + 0.08 * ((i * 7) % 5)), c)
        else for (let k = 0; k < 6; k++) { const t = k / 5; P.ball(V(Math.cos(a) * (q + t * 0.09), y + 0.03 - t * t * d, Math.sin(a) * (q + t * 0.09)), 0.021 - t * 0.004, c, [1, 1.5, 1]) }
      }
    if (w) snowOn(P, V(0, 0.75, 0), 0.075, [1, 0.6, 1])
    else for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) { const a = i * 0.785, t = k / 4; P.ball(V(Math.cos(a) * t * 0.13, 0.76 + 0.14 * Math.sin(t * 2.6), Math.sin(a) * t * 0.13), 0.018, '#e6f7fc') }
    return P.build()
  },
  /** hangs from the reading tree's right side, on the tree's own foot */
  swing(s) {
    const P = new Plant()
    for (const x of [0.5, 0.82]) { bar(P, V(x, 1.22, 0.42), V(x, 0.36, 0.5), 0.012, '#d9c39c'); P.ball(V(x, 0.33, 0.5), 0.022, '#c9ac7c') }
    slab(P, 0.42, 0.04, 0.17, V(0.66, 0.34, 0.5), '#cda072')
    if (s === 'winter') snowOn(P, V(0.66, 0.37, 0.5), 0.14, [1.35, 0.3, 0.6])
    else P.ball(V(0.6, 0.39, 0.5), 0.05, '#f5b9cf', [1.5, 0.7, 1.1])
    return P.build()
  },
  parasol(s) {
    if (s !== 'summer') return null
    const P = new Plant(), a = new THREE.Color('#f5b9cf'), b = new THREE.Color('#fff6ec')
    bar(P, V(0, 0, 0), V(0, 1.5, 0), 0.03, cream)
    P.ball(V(0, 0.03, 0), 0.13, '#cfc4b4', [1, 0.4, 1])
    const g = new THREE.SphereGeometry(0.66, 48, 10, 0, 6.2832, 0, 1.1).toNonIndexed(), n = g.attributes.position.count, c = new Float32Array(n * 3), uv = g.attributes.uv
    // twelve clean stripes: every triangle takes the colour of its middle
    for (let i = 0; i < n; i += 3) { const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, k = Math.floor(u * 12) % 2 ? a : b; for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    g.scale(1, 0.72, 1)
    g.translate(0, 1.08, 0)
    P.solid(g)
    for (let i = 0; i < 24; i++) { const t = (i / 24) * 6.283; P.ball(V(Math.cos(t) * 0.588, 1.29, Math.sin(t) * 0.588), 0.045, i % 4 < 2 ? '#fff6ec' : '#f5b9cf', [1, 0.8, 1]) }
    P.ball(V(0, 1.58, 0), 0.045, gold)
    return P.build()
  },
  leafheap(s) {
    if (s !== 'autumn') return null
    const P = new Plant(), r = rng('heap'), cs = ['#e2793a', '#d9563c', '#f0c24f', '#e6a03c', '#c9713a', '#f2d06a']
    P.ball(V(0, 0, 0), 0.34, '#c9803f', [1.15, 0.72, 1], lump('heap', 7, 0.12))
    for (const d of spread(120, -0.05, 1)) P.leafAt(r() < 0.4 ? leaf('lobe', 0.7) : leaf('oval', 0.6), V(d.x * 0.39, d.y * 0.25, d.z * 0.34), V(d.x + (r() - 0.5) * 1.6, 0.35 + r() * 0.3, d.z + (r() - 0.3) * 1.6), 0.15, jit(cs[Math.floor(r() * 6)], r))
    for (let i = 0; i < 14; i++) { const a = r() * 6.28; P.leafAt(leaf('oval', 0.6), V(Math.cos(a) * 0.55, 0.012, Math.sin(a) * 0.46), V(r() - 0.5, 0, r() - 0.5), 0.12, jit(cs[i % 6], r)) }
    // the rake leans on it
    bar(P, V(0.5, 0, 0.1), V(0.34, 0.95, -0.08), 0.02, wood)
    bar(P, V(0.38, 0.03, 0.2), V(0.66, 0.03, 0.12), 0.016, wood)
    for (let i = 0; i < 6; i++) bar(P, V(0.39 + i * 0.05, 0.03, 0.2 - i * 0.014), V(0.41 + i * 0.05, -0.03, 0.27 - i * 0.014), 0.01, wood)
    return P.build()
  },
  /** round flat stones in the grass beside the pond */
  stones(s) {
    const P = new Plant(), r = rng('stones')
    for (const [x, z, q] of [[-0.6, -0.12, 0.17], [-0.3, 0.02, 0.19], [0.02, -0.04, 0.18], [0.33, 0.08, 0.2], [0.63, 0, 0.17]]) {
      P.ball(V(x, 0.01, z), q, jit(['#d3cbc0', '#c3bcb4', '#ddd5c8'][Math.floor(r() * 3)], r), [1, 0.28, 0.92], lump('flat' + x, 3, 0.04, 28))
      if (s === 'winter') snowOn(P, V(x - 0.02, 0.05, z - 0.02), q * 0.8, [1, 0.26, 0.9])
    }
    return P.build()
  },

  // ---- on the path and in the meadow
  /** by the stone of a day she finished a series; lit in the evening */
  paperlantern(s) {
    const P = new Plant()
    bar(P, V(0, 0, 0), V(0.01, 0.62, 0), 0.02, wood)
    bar(P, V(0.01, 0.62, 0), V(0.17, 0.66, 0.02), 0.015, wood)
    P.ball(V(0.18, 0.47, 0.03), 0.15, '#ffd9a6')
    for (const y of [-0.085, -0.03, 0.03, 0.085]) P.solid(new THREE.TorusGeometry(Math.sqrt(0.0225 - y * y) + 0.002, 0.006, 6, 32).rotateX(1.5708).translate(0.18, 0.47 + y, 0.03), '#f0a27a')
    for (const y of [0.62, 0.32]) P.ball(V(0.18, y, 0.03), 0.045, '#d9694f', [1, 0.5, 1])
    if (s === 'winter') snowOn(P, V(0.18, 0.64, 0.03), 0.07, [1.1, 0.5, 1])
    return P.build()
  },
  /** a seed she planted, the day before it opens; white, so the painter can give it its book's colour */
  seedbud() {
    const P = new Plant()
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; P.leafAt(leaf('oval', 0.45), V(0, 0, 0), V(Math.cos(a), 0.7, Math.sin(a)), 0.17, '#7fb457') }
    bar(P, V(0, 0, 0), V(0.01, 0.24, 0), 0.018, '#7fa35c')
    P.ball(V(0.01, 0.3, 0), 0.065, '#ffffff', [1, 1.35, 1])
    for (const a of [0, 2.1, 4.2]) P.leafAt(leaf('oval', 0.6), V(0.01, 0.24, 0), V(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35), 0.11, '#8fbf5c')
    return P.build()
  },
}

/** the brook: a rill with pebbles, open where the path runs over it. Built small: see BROOK_SCALE. */
export function brook(L, season) {
  const P = new Plant(), r = rng('brook'), w = season === 'winter', o = brookAt(L), k = 1 / (L.unit * BROOK_SCALE)
  const W = (x, y, h = 0) => V((x - o.x) * k, h, ((y - o.y) * k) / SIN)
  const c = new THREE.CatmullRomCurve3(BROOK[L.id].map(([x, y]) => V(x, y, 0))), N = 150, half = L.id === 'wide' ? 8.5 : 5
  const water = [new THREE.Color(w ? '#cfe6f4' : '#5fb0cc'), new THREE.Color(w ? '#e6f2fa' : '#9ddbe6')]
  const free = (p) => Math.abs(fromPath(L, p.x, p.y)) > L.band / 2 + 2
  const banks = (p, t) => {
    const g = c.getTangentAt(t), h = half * (0.55 + 0.45 * Math.min(1, t * 5)) * (1 + 0.16 * Math.sin(t * 40))
    return [1, -1].map((e) => W(p.x - e * g.y * h, p.y + e * g.x * h, 0.008))
  }
  for (let i = 0; i < N; i++) {
    const a = c.getPointAt(i / N), b = c.getPointAt((i + 1) / N)
    if (!free(a) || !free(b)) continue
    const [a1, a2] = banks(a, i / N), [b1, b2] = banks(b, (i + 1) / N), am = W(a.x, a.y, 0.004), bm = W(b.x, b.y, 0.004)
    const T = [[a1, 1], [b1, 1], [am, 0], [am, 0], [b1, 1], [bm, 0], [am, 0], [bm, 0], [a2, 1], [a2, 1], [bm, 0], [b2, 1]]
    const g = new THREE.BufferGeometry(), set = (n, v) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, 3))
    set('position', T.flatMap(([v]) => v.toArray()))
    set('color', T.flatMap(([, q]) => water[q].toArray()))
    set('normal', T.flatMap(() => [0, 1, 0]))
    P.solid(g)
    for (const p of [a1, a2]) {
      if (r() < 0.36) {
        P.ball(p.clone().add(V((r() - 0.5) * 0.015, 0.006, 0)), 0.02 + r() * 0.016, jit(['#cfc6ba', '#b9b2ab', '#ded6ca'][i % 3], r), [1.2, 0.75, 1], lump('peb', 3, 0.08, 12))
        if (w && r() < 0.6) snowOn(P, p.clone().add(V(0, 0.03, 0)), 0.03, [1.4, 0.5, 1.2])
      } else if (!w && r() < 0.3) for (let j = 0; j < 4; j++) P.leafAt(leaf('blade', 0.2), p, V(r() - 0.5, 1.2, r() - 0.5), 0.08, '#7fb457')
    }
    if (!w && r() < 0.3) P.ball(W(a.x + (r() - 0.5) * half, a.y, 0.01), 0.012, '#e9f8fc', [2.2, 0.3, 0.8])
  }
  return P.build()
}
