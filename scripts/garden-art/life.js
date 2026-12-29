// The small things of the jobs, who drops by, and her dog (T-0289 Design §2 and §5).
// Drawn larger than they stand in the garden, so they stay sharp on a phone.
import { buildDog } from '../../src/components/dog/dogModel.ts'
import { THREE, V, Plant, leaf, lump, spread, jit, rng } from './kit.js'
import { bar, slab, wood } from './items.js'
import { snowOn } from './plants.js'

const grains = (P, r, n, a, b, y) => { for (let i = 0; i < n; i++) { const t = r() * 6.283, q = Math.sqrt(r()); P.ball(V(Math.cos(t) * q * a, y + r() * 0.015, Math.sin(t) * q * b), 0.02, ['#e9c46a', '#c98f4a', '#f1dfa8', '#8a6547'][i % 4], [1.4, 0.8, 1]) } }

/** a round little robin with its feet on p, looking to the left and a little at her */
function robin(P, p) {
  const at = (x, y, z) => p.clone().add(V(x, y, z)), back = '#a98463'
  for (const x of [-0.05, 0.05]) bar(P, at(x, 0, 0.02), at(x, 0.12, 0), 0.012, '#8a5f3c')
  P.ball(at(0, 0.27, 0), 0.19, back, [1.08, 1, 1])
  P.ball(at(-0.05, 0.25, 0.06), 0.165, '#fbf0e0', [1, 0.95, 1])
  P.ball(at(-0.07, 0.31, 0.055), 0.165, '#ea6a3c')
  P.ball(at(-0.06, 0.5, 0.02), 0.138, back)
  P.ball(at(-0.095, 0.465, 0.065), 0.105, '#ea6a3c')
  P.leafAt(leaf('lance', 0.7, { thick: 0.2 }), at(-0.17, 0.48, 0.1), V(-1, -0.05, 0.6), 0.09, '#5e4a3c')
  for (const [x, z] of [[-0.145, 0.1], [-0.02, 0.145]]) { P.ball(at(x, 0.53, z), 0.021, '#241d22'); P.ball(at(x - 0.004, 0.538, z + 0.014), 0.007, '#ffffff') }
  P.leafAt(leaf('oval', 0.52, { thick: 0.16 }), at(0.02, 0.36, 0.13), V(1, -0.55, 0.12), 0.3, '#8f6d50', 0, V(0, 0.4, 1))
  P.leafAt(leaf('oval', 0.34, { thick: 0.14 }), at(0.13, 0.27, -0.02), V(1, 0.35, 0), 0.26, '#8f6d50')
}

const feeder = (full) => (s) => {
  const P = new Plant(), r = rng('feeder'), w = s === 'winter'
  bar(P, V(0, 0, 0), V(0, 0.5, 0), 0.04, wood)
  P.ball(V(0, 0.02, 0), 0.1, '#cfc4b4', [1, 0.5, 1])
  slab(P, 0.56, 0.04, 0.4, V(0, 0.52, 0), '#cda072')
  for (const e of [-1, 1]) { slab(P, 0.56, 0.08, 0.035, V(0, 0.56, e * 0.2), '#dbb48a'); slab(P, 0.035, 0.08, 0.4, V(e * 0.28, 0.56, 0), '#dbb48a') }
  if (full) { P.ball(V(0, 0.54, 0), 0.2, '#d9b062', [1.15, 0.2, 0.8]); grains(P, r, 60, 0.22, 0.15, 0.575) }
  if (w) { snowOn(P, V(0, 0, 0.02), 0.17, [1.2, 0.35, 1]); if (!full) snowOn(P, V(0.12, 0.57, -0.06), 0.09, [1.4, 0.4, 0.9]) }
  return P.build()
}

/** what lies on the last seven days' stones, with the broom beside it */
function sweepings(s) {
  const P = new Plant(), r = rng('sweep' + s), a = 0.52, b = 0.5
  const spot = (q = 1) => { const t = r() * 6.283, k = Math.sqrt(r()) * q; return V(Math.cos(t) * k * a, 0.015, Math.sin(t) * k * b) }
  if (s === 'winter') { for (const [x, z, q] of [[-0.22, -0.16, 0.3], [0.16, -0.12, 0.33], [-0.08, 0.16, 0.34], [0.3, 0.18, 0.24], [-0.36, 0.1, 0.2]]) snowOn(P, V(x, 0, z), q, [1.15, 0.32, 0.95]) }
  else {
    const kind = { spring: ['petal', 0.75, ['#f9c6d6', '#fde6ec', '#f5aac4', '#ffffff'], 66, 0.12], summer: ['blade', 0.14, ['#9ac653', '#7fb03f', '#b5d873', '#d9d98a'], 105, 0.2], autumn: ['lobe', 0.7, ['#e2793a', '#d9563c', '#f0c24f', '#c9713a'], 58, 0.17] }[s]
    const [shape, w, cs, n, size] = kind
    for (let i = 0; i < n; i++) { const p = spot(); p.y += r() * 0.05; P.leafAt(leaf(shape, w, { droop: 0.3 }), p, V(r() - 0.5, r() * 0.25, r() - 0.5), size * (0.8 + r() * 0.4), jit(cs[i % cs.length], r)) }
  }
  // the broom leans over it
  bar(P, V(0.62, 0.9, -0.2), V(0.3, 0.2, 0.14), 0.026, wood)
  P.ball(V(0.3, 0.2, 0.14), 0.055, '#d9485a', [1.2, 0.8, 1.2])
  for (let i = 0; i < 26; i++) { const t = i * 2.4; P.leafAt(leaf('blade', 0.16), V(0.3 + Math.cos(t) * 0.03, 0.2, 0.14 + Math.sin(t) * 0.03), V(-0.35 + Math.cos(t) * 0.45, -1, 0.35 + Math.sin(t) * 0.45), 0.25, jit('#e3b661', r)) }
  return P.build()
}

/** her dog, white where the page gives her the coat she chose: see `flat` in render.js */
export const DOGS = {
  'dog-sit': { pose: 'sit', turn: -0.7 },
  'dog-lie': { pose: 'lie', turn: -0.85 },
  'dog-nap': { pose: 'sleep', turn: -1.0 },
  'dog-roll': { pose: 'belly', turn: -0.9 },
}
export function dog({ pose, turn }, colours) {
  const rig = buildDog('high', colours && { colours })
  rig.apply({ pose, t: 0, mouth: 'closed' })
  const g = new THREE.Group()
  g.scale.setScalar(1.7)
  // the camera looks down 40 degrees: she leans back a little, so her face is seen as in the room
  g.rotation.set(-0.32, turn, 0, 'XYZ')
  g.add(rig.root)
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  return g
}

export const LIFE = {
  robin() { const P = new Plant(); robin(P, V(0, 0, 0)); return P.build() },
  butterfly(s) {
    if (s === 'winter') return null
    const P = new Plant(), up = V(0, 0.55, 1)
    for (const e of [-1, 1]) {
      P.leafAt(leaf('petal', 0.95, { thick: 0.08, droop: 0.1, cup: 0.05 }), V(e * 0.02, 0.22, 0), V(e, 0.75, 0), 0.36, '#f59ac0', 0, up)
      P.leafAt(leaf('petal', 0.9, { thick: 0.08, droop: 0.1, cup: 0.05 }), V(e * 0.02, 0.2, 0), V(e, -0.55, 0.05), 0.26, '#cdb0f2', 0, up)
      P.ball(V(e * 0.22, 0.38, 0.06), 0.045, '#fff1c4', [1, 1, 0.5])
      P.ball(V(e * 0.15, 0.11, 0.06), 0.03, '#fff1c4', [1, 1, 0.5])
      bar(P, V(e * 0.01, 0.36, 0.05), V(e * 0.06, 0.47, 0.07), 0.008, '#5b4436')
      P.ball(V(e * 0.06, 0.47, 0.07), 0.014, '#5b4436')
    }
    P.ball(V(0, 0.22, 0.04), 0.04, '#6b5040', [0.8, 2.9, 0.9])
    P.ball(V(0, 0.35, 0.05), 0.042, '#6b5040')
    return P.build()
  },
  bee(s) {
    if (s !== 'summer') return null
    const P = new Plant()
    P.ball(V(0, 0.2, 0), 0.15, '#f7c83e', [1.25, 1, 1])
    for (const x of [-0.02, 0.09]) P.ball(V(x, 0.2, 0), 0.153, '#4a3528', [0.26, 0.99, 0.99])
    P.ball(V(-0.17, 0.215, 0.02), 0.085, '#5b4334')
    for (const z of [0.09, -0.02]) P.ball(V(-0.21, 0.235, z), 0.018, '#ffffff')
    for (const e of [-1, 1]) P.leafAt(leaf('round', 0.62, { droop: 0.1 }), V(0.02, 0.32, e * 0.05), V(0.45, 1, e * 0.5), 0.24, '#ffffff', 0, V(0, 0.3, 1))
    return P.build()
  },
  /** at the edge of the lawn: a small round deer with spots */
  deer(s) {
    const P = new Plant(), c = s === 'winter' ? '#b08d6c' : '#c98f58', pale = '#fbeedb', dark = '#8a6446', r = rng('deer')
    for (const [x, z] of [[-0.2, 0.09], [-0.16, -0.09], [0.24, 0.09], [0.28, -0.09]]) { bar(P, V(x, 0.05, z), V(x * 0.95, 0.44, z), 0.046, c); P.ball(V(x, 0.03, z), 0.055, dark, [1, 0.7, 1.1]) }
    P.ball(V(0.03, 0.55, 0), 0.24, c, [1.42, 0.98, 0.95])
    P.ball(V(0.02, 0.46, 0.04), 0.2, pale, [1.4, 0.75, 0.9])
    bar(P, V(-0.24, 0.62, 0), V(-0.36, 0.92, 0.04), 0.105, c)
    P.ball(V(-0.28, 0.64, 0.07), 0.1, pale, [0.8, 1.3, 0.6])
    P.ball(V(-0.4, 1.02, 0.06), 0.185, c, [1.05, 1, 1])
    P.ball(V(-0.5, 0.96, 0.17), 0.1, pale, [1.05, 0.82, 1])
    P.ball(V(-0.55, 0.985, 0.25), 0.034, '#3a2b2b', [1.2, 0.85, 1])
    for (const [x, z] of [[-0.555, 0.13], [-0.35, 0.235]]) { P.ball(V(x, 1.06, z), 0.036, '#241d22'); P.ball(V(x - 0.006, 1.076, z + 0.026), 0.012, '#ffffff') }
    for (const e of [-1, 1]) { P.leafAt(leaf('oval', 0.55, { thick: 0.16 }), V(-0.4 + e * 0.12, 1.14, 0.02), V(e, 0.55, 0.05), 0.25, c, 0, V(0, 0, 1)); P.leafAt(leaf('oval', 0.45, { thick: 0.1 }), V(-0.4 + e * 0.15, 1.155, 0.045), V(e, 0.55, 0.05), 0.16, '#f6cdbb', 0, V(0, 0, 1)); bar(P, V(-0.4 + e * 0.055, 1.18, 0.04), V(-0.4 + e * 0.085, 1.29, 0.04), 0.026, dark); P.ball(V(-0.4 + e * 0.085, 1.29, 0.04), 0.032, dark) }
    for (let i = 0; i < 11; i++) { const x = -0.18 + (i % 6) * 0.095, y = 0.66 + (i > 5 ? -0.09 : 0) + r() * 0.03; P.ball(V(x + (i > 5 ? 0.05 : 0), y, 0.2 - (y - 0.55) * 0.28), 0.021, pale, [1, 1, 0.6]) }
    P.ball(V(0.38, 0.62, 0), 0.07, pale, [1, 1.1, 1])
    return P.build()
  },
  // ---- today's surprises
  puddle(s) {
    if (s === 'winter') return null
    const P = new Plant(), g = new THREE.CircleGeometry(0.5, 48).rotateX(-Math.PI / 2).scale(1.15, 1, 0.8).translate(0, 0.012, 0)
    P.solid(g, '#a9d6e8')
    const h = new THREE.CircleGeometry(0.2, 32).rotateX(-Math.PI / 2).scale(1.6, 1, 0.5).translate(-0.12, 0.016, -0.12)
    P.solid(h, '#d8f0f8')
    robin(P, V(-0.24, 0.0, 0.02))
    const Q = new Plant()
    robin(Q, V(0, 0, 0))
    Q.build(); Q.scale.set(-0.86, 0.86, 0.86); Q.position.set(0.3, 0, -0.08)
    for (let i = 0; i < 9; i++) P.ball(V(-0.05 + Math.cos(i * 2.4) * (0.1 + i * 0.016), 0.06 + (i % 3) * 0.07, 0.12 + Math.sin(i * 2.4) * 0.12), 0.018, '#e4f5fb')
    P.build(); P.add(Q)
    return P
  },
  /** a patch of white stars on the grass */
  frost(s) {
    const P = new Plant(), r = rng('frost')
    for (let i = 0; i < 9; i++) {
      const x = Math.cos(i * 2.4) * Math.sqrt((i + 0.4) / 9) * 0.95, z = Math.sin(i * 2.4) * Math.sqrt((i + 0.4) / 9) * 0.6, q = 0.13 + r() * 0.07
      for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; P.leafAt(leaf('lance', 0.3, { droop: 0.05, thick: 0.12 }), V(x, 0.03, z), V(Math.cos(a), 0.12, Math.sin(a)), q, s === 'winter' ? '#d3e6f8' : '#f4fbff'); P.ball(V(x + Math.cos(a) * q * 0.95, 0.045, z + Math.sin(a) * q * 0.95), 0.016, '#ffffff') }
    }
    return P.build()
  },
  // what her dog digs up, on its heap of earth
  ...Object.fromEntries(['bone', 'ball', 'key'].map((what) => [`dug-${what}`, () => {
    const P = new Plant()
    P.ball(V(0, 0, 0), 0.3, '#8a6547', [1.15, 0.36, 0.85], lump('soil', 7, 0.1))
    for (const d of spread(12, 0.2)) P.ball(V(d.x * 0.26, 0.07, d.z * 0.19), 0.035, '#a57d5a')
    if (what === 'ball') { P.ball(V(0, 0.2, 0.04), 0.14, '#ee6f6f'); P.solid(new THREE.TorusGeometry(0.14, 0.014, 8, 40).rotateX(1.1).translate(0, 0.2, 0.04), '#fff3e2') }
    if (what === 'bone') { bar(P, V(-0.15, 0.17, 0.05), V(0.15, 0.21, 0.05), 0.04, '#fbf4e6'); for (const e of [-1, 1]) for (const y of [-0.045, 0.045]) P.ball(V(e * 0.17, 0.19 + e * 0.02 + y, 0.05), 0.055, '#fbf4e6') }
    if (what === 'key') { bar(P, V(-0.03, 0.18, 0.06), V(0.2, 0.22, 0.06), 0.022, '#e8bb45'); P.solid(new THREE.TorusGeometry(0.075, 0.022, 10, 28).translate(-0.1, 0.17, 0.06), '#e8bb45'); for (const x of [0.14, 0.19]) bar(P, V(x, 0.21, 0.06), V(x + 0.01, 0.14, 0.06), 0.018, '#e8bb45') }
    return P.build()
  }])),
  /** her own book, open on the reading bench; white, so the painter gives its cover the book's colour */
  openbook() {
    const P = new Plant()
    for (const e of [-1, 1]) {
      P.solid(new THREE.BoxGeometry(0.3, 0.03, 0.4).rotateZ(e * 0.14).translate(e * 0.15, 0.03, 0), '#ffffff')
      P.solid(new THREE.BoxGeometry(0.26, 0.05, 0.36).rotateZ(e * 0.14).translate(e * 0.14, 0.066, 0), '#f3dfb4')
      for (let i = 0; i < 4; i++) P.solid(new THREE.BoxGeometry(0.18, 0.006, 0.02).rotateZ(e * 0.14).translate(e * 0.14, 0.094, -0.11 + i * 0.07), '#c9ab7c')
    }
    return P.build()
  },

  // ---- the jobs
  feeder: feeder(false),
  feederfull: feeder(true),
  sweepings,
  drop() {
    const P = new Plant()
    P.solid(new THREE.LatheGeometry([[0, 0.02], [0.1, 0.04], [0.165, 0.12], [0.175, 0.2], [0.14, 0.3], [0.08, 0.4], [0.035, 0.49], [0, 0.56]].map((p) => new THREE.Vector2(...p)), 32), '#62b9ea')
    P.ball(V(-0.06, 0.2, 0.135), 0.045, '#e8f7ff', [0.8, 1.3, 0.5])
    return P.build()
  },
  can(s) {
    if (s === 'winter') return null
    const P = new Plant(), c = '#a99be0'
    P.solid(new THREE.CylinderGeometry(0.2, 0.23, 0.36, 28).translate(0, 0.2, 0).toNonIndexed(), c)
    P.solid(new THREE.TorusGeometry(0.2, 0.022, 8, 32).rotateX(1.5708).translate(0, 0.38, 0), '#cfc5f2')
    P.ball(V(0, 0.375, 0), 0.18, '#6cc0e4', [1, 0.1, 1])
    P.tube([V(-0.18, 0.14, 0.05), V(-0.34, 0.24, 0.1), V(-0.47, 0.46, 0.13)], 0.05, 0.036, c, 12, 10)
    P.solid(new THREE.CylinderGeometry(0.09, 0.045, 0.07, 20).rotateZ(0.7).translate(-0.49, 0.49, 0.135).toNonIndexed(), '#cfc5f2')
    P.tube([V(0.16, 0.36, 0), V(0.34, 0.46, 0), V(0.38, 0.26, 0), V(0.2, 0.12, 0)], 0.026, 0.026, '#cfc5f2', 18, 8)
    P.tube([V(-0.12, 0.38, 0), V(0, 0.58, 0), V(0.12, 0.38, 0)], 0.022, 0.022, '#cfc5f2', 14, 8)
    return P.build()
  },
  crust(s) {
    if (s === 'winter') return null
    const P = new Plant(), r = rng('crust')
    P.ball(V(0, 0.1, 0), 0.24, '#c98544', [1.15, 0.62, 0.8], lump('crust', 6, 0.08))
    P.ball(V(0.03, 0.14, 0.05), 0.2, '#f6dfb0', [1.05, 0.6, 0.78], lump('crumb', 9, 0.1))
    for (let i = 0; i < 9; i++) { const a = i * 2.4; P.ball(V(Math.cos(a) * (0.32 + r() * 0.12), 0.02, Math.sin(a) * (0.24 + r() * 0.08)), 0.03 + r() * 0.015, i % 2 ? '#e8c587' : '#f6dfb0', [1.2, 0.7, 1]) }
    return P.build()
  },
  /** a flower to pick; in winter a sprig of holly */
  posy(s) {
    const P = new Plant()
    if (s === 'winter') {
      const g = leaf('spiny', 0.62, { thick: 0.12 })
      for (const [x, y, d] of [[0, 0.02, [-1, 0.5, 0.2]], [0.02, 0.02, [1, 0.5, 0.2]], [0, 0.08, [-0.5, 1, 0.1]], [0.02, 0.08, [0.55, 1, 0.1]], [0, 0.03, [0, 0.45, 1]]]) P.leafAt(g, V(x, y, 0), V(...d), 0.36, '#4f9a62', 0, V(0, 0.5, 1))
      for (const [x, y] of [[-0.06, 0.15], [0.07, 0.16], [0, 0.23]]) P.ball(V(x, y, 0.13), 0.062, '#de3338')
      return P.build()
    }
    const c = { spring: ['#f7b6cf', '#fbd9e6'], summer: ['#ffd24a', '#ffe28a'], autumn: ['#e98a4a', '#f3b27a'] }[s]
    for (const e of [-1, 1]) P.leafAt(leaf('oval', 0.45), V(0, 0.05, 0), V(e, 0.7, 0.2), 0.26, '#7fb457')
    bar(P, V(0, 0, 0), V(0.02, 0.4, 0), 0.022, '#7fa35c')
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i * 0.698 + k * 0.35, q = 1 - k * 0.3; P.leafAt(leaf('petal', 0.72, { thick: 0.12, droop: 0.2 }), V(0.02, 0.46, 0.02 + k * 0.03), V(Math.cos(a) * q, Math.sin(a) * q * 0.9, 0.35 + k * 0.3), 0.23 * q, c[k], 0, V(0, 0.4, 1)) }
    P.ball(V(0.02, 0.47, 0.08), 0.07, '#f0b63c', [1, 1, 0.7])
    return P.build()
  },
  litter(s) {
    if (s !== 'autumn') return null
    const P = new Plant(), r = rng('litter'), cs = ['#e2793a', '#d9563c', '#f0c24f', '#e6a03c', '#c9713a', '#f2d06a']
    P.ball(V(0, 0, 0), 0.24, '#c9803f', [1.3, 0.5, 1], lump('heap', 7, 0.12))
    for (let i = 0; i < 92; i++) { const a = r() * 6.283, q = Math.sqrt(r()); P.leafAt(r() < 0.4 ? leaf('lobe', 0.7) : leaf('oval', 0.6), V(Math.cos(a) * q * 0.62, 0.02 + (1 - q) * 0.17, Math.sin(a) * q * 0.46), V(r() - 0.5, r() * 0.45, r() - 0.5), 0.16, jit(cs[i % 6], r)) }
    return P.build()
  },
  drift(s) {
    if (s !== 'winter') return null
    const P = new Plant()
    for (const [x, z, q] of [[-0.3, 0, 0.32], [0.06, -0.06, 0.42], [0.4, 0.03, 0.3], [0.04, 0.16, 0.3]]) snowOn(P, V(x, 0, z), q, [1.1, 0.56, 0.9])
    // the shovel stands in it
    bar(P, V(0.3, 0.2, 0.12), V(0.46, 0.92, -0.02), 0.026, wood)
    bar(P, V(0.38, 0.94, -0.02), V(0.55, 0.9, -0.02), 0.026, '#d9485a')
    P.solid(new THREE.BoxGeometry(0.26, 0.24, 0.035).rotateZ(-0.2).translate(0.27, 0.16, 0.17), '#d9485a')
    return P.build()
  },
  /** what today's find hides behind */
  tussock(s) {
    const P = new Plant(), r = rng('tussock')
    if (s === 'winter') { for (const [x, q] of [[-0.2, 0.19], [0.06, 0.23], [0.27, 0.15]]) snowOn(P, V(x, 0, 0.05), q, [1.15, 0.75, 0.9]) }
    for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 0.6; P.leafAt(leaf('blade', 0.24, { droop: 0.25, thick: 0.12, a: 0.92, b: 1.15 }), V(x, 0, (r() - 0.5) * 0.18), V(x * 1.2 + (r() - 0.5) * 0.4, 1, 0.05 + r() * 0.3), 0.3 + r() * 0.16, jit(s === 'autumn' ? '#d3c765' : s === 'winter' ? '#c3dca6' : '#a3d765', r), 0, V(0, 0.2, 1)) }
    return P.build()
  },
}
