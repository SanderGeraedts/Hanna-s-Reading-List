// The violin with its bow, the cello and the double bass (T-0282, D-0171). They are drawn in a violin's cm, the body
// from y = 0 to 35.6 and the belly to the front (+z); `SPEC` says what differs, and how much larger the real one is.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, V, along, ball, brass, ebony as black, lacquered, put, rod, std, sweep, turned } from './kit.js'

const curve = (pts, n) => new T.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal').getPoints(n)
// the right half of the outline, bottom to top: lower bout, corner, waist, corner, upper bout
const LOWER = curve([[0, 0], [3, 0.12], [6.4, 1.1], [9.2, 3.9], [10.35, 7.8], [9.9, 11.2], [8.95, 13.1], [9.35, 14.5]], 60)
const WAIST = curve([[9.35, 14.5], [7.4, 14.75], [6.1, 16.3], [5.5, 18.8], [5.65, 21], [6.4, 22.7], [7.85, 23.5]], 44)
const ROUND = curve([[7.85, 23.5], [7.55, 24.9], [8.1, 27], [8.35, 29], [7.7, 31.8], [5.4, 34.3], [2.4, 35.4], [0, 35.6]], 56)
// a double bass has shoulders that slope to the neck
const SLOPING = curve([[7.85, 23.5], [7.5, 24.6], [7.7, 26.2], [7.45, 28.2], [6.2, 30.6], [4.3, 32.9], [2.7, 34.6], [1.7, 35.5], [0, 35.6]], 56)
const MID = 18.2

const SPEC = {
  violin: { scale: 1, top: ROUND, ribs: 3.35, neck: 1, chin: true, tuners: 1, peg: 1 },
  cello: { scale: 2.12, top: ROUND, ribs: 5.6, neck: 0.7, tuners: 4, peg: 0.82, pin: 6.2 },
  doubleBass: { scale: 3.146, top: SLOPING, ribs: 6.2, neck: 0.62, tuners: 0, machines: true, pin: 3.6 },
}

/** How wide the arching is at height y: smooth, whatever the corners do. */
const WIDE = (y) => {
  const b = (c, w) => Math.exp(-(((y - c) / w) ** 2))
  return 5.2 + 4.9 * b(7.6, 5.6) + 2.9 * b(28.6, 5)
}
/** One arched plate, row by row from the bottom to the top; it rises away from its own edge. */
function plate(half, outline, rise, dir) {
  const M = 96
  const pos = []
  const uv = []
  const idx = []
  half.forEach((p, i) => {
    for (let j = 0; j <= M; j++) {
      const [x, y] = [p.x * ((j / M) * 2 - 1), p.y]
      let near = 99
      for (const o of outline) near = Math.min(near, Math.hypot(o.x - x, o.y - y))
      const u = Math.min(1, Math.abs(x) / WIDE(y))
      const v = Math.min(1, Math.abs(y - 17.4) / 17.9)
      const h = rise * Math.cos((Math.PI / 2) * u) ** 1.5 * (1 - v ** 2.6) * T.MathUtils.smoothstep(near, 0.1, 1.6) - 0.1 * Math.sin(Math.PI * Math.min(1, near / 0.9))
      pos.push(x, y, dir * h)
      uv.push((x + 11) / 22, y / 36)
      if (i < half.length - 1 && j < M) {
        const [a, b, c, d] = [i * (M + 1) + j, i * (M + 1) + j + 1, (i + 1) * (M + 1) + j, (i + 1) * (M + 1) + j + 1]
        dir > 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** Hanna, 31 December 2026: a darker brown than the first one. */
const VARNISH = ['#7d4420', '#5e2c12', '#341507']
function varnish(outline, front) {
  const S = 64
  const c = document.createElement('canvas')
  c.width = 22 * S
  c.height = 36 * S
  const g = c.getContext('2d')
  const X = (x) => (x + 11) * S
  const Y = (y) => (36 - y) * S
  const r = g.createRadialGradient(X(0), Y(17), 2 * S, X(0), Y(17), 19 * S)
  r.addColorStop(0, VARNISH[0]); r.addColorStop(0.55, VARNISH[1]); r.addColorStop(1, VARNISH[2])
  g.fillStyle = r
  g.fillRect(0, 0, c.width, c.height)
  let s = 11
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  if (front) {
    // straight fine grain of spruce, closest in the middle
    for (let x = -11; x < 11; x += 0.07 + Math.abs(x) * 0.012) {
      g.strokeStyle = `rgba(45,14,2,${0.08 + rnd() * 0.17})`
      g.lineWidth = 1 + rnd() * 2
      g.beginPath(); g.moveTo(X(x), 0); g.bezierCurveTo(X(x + 0.05), c.height * 0.3, X(x - 0.05), c.height * 0.6, X(x + (rnd() - 0.5) * 0.1), c.height); g.stroke()
    }
  } else {
    // flamed maple across the back
    for (let y = -8; y < 44; y += 0.55 + rnd() * 0.4) {
      g.strokeStyle = `rgba(190,112,52,${0.06 + rnd() * 0.14})`
      g.lineWidth = 9 + rnd() * 12
      for (const e of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(y)); g.quadraticCurveTo(X(e * 5), Y(y + 1.4 + rnd()), X(e * 11), Y(y + 2.4)); g.stroke() }
    }
  }
  // the double black line along the edge
  for (const [d, w, col] of [[0.42, 9, '#1c0b04'], [0.42, 3, '#b98a52']]) {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]
      const o = outline[(i + outline.length - 1) % outline.length]
      const n = V(o.y - q.y, q.x - o.x).normalize()
      const [x, y] = [p.x + n.x * d, p.y + n.y * d]
      i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))
    })
    g.closePath(); g.stroke()
  }
  if (front) for (const e of [-1, 1]) {
    // the f-hole: two round eyes, a long s that is widest in the middle, two notches where the bridge stands
    g.fillStyle = '#070302'
    const P = (x, y) => [X(e * x), Y(y)]
    g.beginPath(); g.arc(...P(2.35, 21.75), 0.34 * S, 0, 7); g.fill()
    g.beginPath(); g.arc(...P(5.0, 15.0), 0.43 * S, 0, 7); g.fill()
    const path = curve([[2.15, 22.05], [2.75, 22.65], [3.35, 22.1], [3.5, 20.8], [3.72, 18.6], [3.98, 16.4], [4.15, 15.0], [4.7, 14.25], [5.35, 14.75]], 160)
    path.forEach((p, i) => {
      const t = i / 160
      g.beginPath(); g.arc(...P(p.x, p.y), (0.07 + 0.19 * Math.sin(Math.PI * t) ** 1.4) * S, 0, 7); g.fill()
    })
    g.fillRect(X(e * 3.75) - 0.42 * S, Y(18.6) - 4, 0.84 * S, 8)
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 16
  return t
}

export function fiddle(name) {
  const { scale, top, ribs, neck: nw, chin, tuners, peg, machines, pin } = SPEC[name]
  const half = [...LOWER, ...WAIST, ...top]
  const outline = [...half, ...half.slice(1, -1).reverse().map((p) => V(-p.x, p.y))]
  const g = new T.Group()
  const shine = { roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.38, side: T.DoubleSide }
  const maple = lacquered('#59290f')
  const ebony = black()
  const F = 1.75
  const B = F - ribs
  const X = V(1, 0, 0)
  put(g, plate(half, outline, 1.5, 1), std('#fff', { map: varnish(outline, true), ...shine }), [0, 0, F])
  put(g, plate(half, outline, 1.4, -1), std('#fff', { map: varnish(outline, false), ...shine }), [0, 0, B - 0.15])
  const loop = new T.CatmullRomCurve3(outline.map((p) => p.clone()), true, 'centripetal')
  const edge = new T.TubeGeometry(loop, 700, 0.2, 14, true)
  put(g, edge, maple, [0, 0, F - 0.14])
  put(g, edge, maple, [0, 0, B])
  // the ribs, set back a little under the edges
  const wall = new T.Shape(outline.map((p) => new T.Vector2(p.x * 0.968, MID + (p.y - MID) * 0.982)))
  put(g, new T.ExtrudeGeometry(wall, { depth: ribs - 0.15, bevelEnabled: false }), lacquered('#4c220d'), [0, 0, B])
  // neck, its foot on the body, the open peg box and the scroll
  const k = 0.35 + 0.65 * nw
  sweep(g, [[0, 34.9, -0.2, 1.5 * k, 1.5], [0, 36.6, 0.2, 1.42 * k, 1.25], [0, 39, 1.0, 1.3 * nw, 0.85], [0, 44, 1.45, 1.18 * nw, 0.78], [0, 48.6, 1.7, 1.12 * nw, 0.75], [0, 50, 1.3, 1.12 * nw, 0.9]], maple, { n: 60, sq: 0.95 })
  sweep(g, [[0, 48.9, 0.95, 1.12 * k, 0.7], [0, 51, 0.5, 1.06 * k, 0.75], [0, 53.5, -0.1, 0.94 * k, 0.65], [0, 55.2, -0.4, 0.78 * k, 0.5], [0, 56, -0.6, 0.62 * k, 0.4]], maple, { n: 40, sq: 0.45 })
  for (const e of [-1, 1])
    sweep(g, [[e * 0.95 * k, 48.9, 1.5, 0.19 * k, 0.95], [e * 0.9 * k, 51, 1.12, 0.18 * k, 1.05], [e * 0.77 * k, 53.5, 0.5, 0.17 * k, 0.95], [e * 0.6 * k, 55.2, 0.1, 0.16 * k, 0.7], [e * 0.5 * k, 56, -0.1, 0.14 * k, 0.5]], maple, { n: 40, sq: 0.45 })
  put(g, new RoundedBoxGeometry(1.5 * k, 6, 0.2, 4, 0.08), std('#160905', { roughness: 0.9 }), [0, 52.2, 0.98], { r: [-0.25, 0, 0] })
  // the volute: a band that winds two and a half times inwards, every turn standing out further to the sides
  const spiral = []
  const N = 90
  for (let i = 0; i <= N; i++) {
    const a = -0.85 + (i / N) * Math.PI * 5
    const r = 1.86 * Math.exp(-0.132 * (a + 0.85)) - 0.02
    const w = 0.6 + 1.25 * T.MathUtils.smoothstep(i / N, 0.12, 0.98)
    spiral.push([0, 57.05 + Math.sin(a) * r, 0.75 - Math.cos(a) * r, w * k, 0.36 * (1 - 0.6 * (i / N))])
  }
  sweep(g, spiral, maple, { n: 360, sq: 0.42 })
  for (const e of [-1, 1]) turned(along(g, [e * 1.78 * k, 57.05, 0.75], [e, 0, 0]), maple, [[0.42, -0.6], [0.42, 0.1, 0.08], [0.3, 0.24, 0.1], [0.01, 0.26]])
  // four pegs: the two lowest strings on our left, the others on our right
  const keyed = machines ? brass() : ebony
  for (const [y, e] of [[50.2, -1], [51.3, 1], [52.9, -1], [53.9, 1]]) {
    const z = 0.95 - (y - 50) * 0.17
    if (machines) {
      // a double bass has brass machines: a plate, a worm wheel and a flat key on a long shaft
      put(g, new RoundedBoxGeometry(0.1, 1.5, 1.2, 3, 0.04), keyed, [e * 0.98 * k * 1.12, y, z])
      turned(along(g, [e * 1.02 * k * 1.12, y, z], [e, 0, 0]), keyed, [[0.01, 0], [0.55, 0, 0.03], [0.55, 0.14, 0.03], [0.2, 0.16], [0.01, 0.18]])
      rod(g, [e * 0.9, y - 0.35, z + 0.42], [e * 2.3, y - 0.35, z + 0.42], 0.09, keyed)
      put(g, new T.SphereGeometry(1, 28, 20), keyed, [e * 2.75, y - 0.35, z + 0.42], { s: [0.62, 0.52, 0.09], r: [0.3, 0, 0] })
      continue
    }
    put(g, new T.CylinderGeometry(0.3 * peg, 0.36 * peg, 2.6, 24), ebony, [e * 1.5 * k, y, z], { r: [0, 0, (e * Math.PI) / 2] })
    put(g, new T.SphereGeometry(1, 28, 20), ebony, [e * (2.55 * k + 0.95 * peg), y, z], { s: [0.95 * peg, 0.42 * peg, 1.02 * peg], r: [0.5, 0, 0] })
    put(g, new T.CylinderGeometry(0.44 * peg, 0.4 * peg, 0.22, 24), ebony, [e * (2.55 * k + 0.1), y, z], { r: [0, 0, Math.PI / 2] })
  }
  // fingerboard: round on top, wider towards the bridge
  const zAt = (y) => 3.1 + ((48.6 - y) / 27) * 2.25
  const fb = []
  const fi = []
  const Q = 56
  for (const [i, y] of [21.6, 48.6].entries()) {
    const w = i ? 1.2 * nw : 2.12 * (0.2 + 0.8 * nw)
    for (let j = 0; j <= Q; j++) { const x = (j / Q) * 2 - 1; fb.push(x * w, y, zAt(y) - x * x * (0.18 + w * 0.13)) }
    fb.push(w, y, zAt(y) - 1.0 + 0.1 * i, -w, y, zAt(y) - 1.0 + 0.1 * i)
  }
  for (let j = 0; j < Q + 3; j++) { const n = (j + 1) % (Q + 3); fi.push(j, n, j + Q + 3, n, n + Q + 3, j + Q + 3) }
  for (let j = 1; j < Q + 2; j++) fi.push(0, j + 1, j, Q + 3, Q + 3 + j, Q + 4 + j)
  const fg = new T.BufferGeometry()
  fg.setAttribute('position', new T.Float32BufferAttribute(fb, 3))
  fg.setIndex(fi)
  const flat = fg.toNonIndexed()
  flat.computeVertexNormals()
  put(g, flat, ebony)
  put(g, new RoundedBoxGeometry(2.4 * nw, 0.5, 0.75, 4, 0.12), ebony, [0, 48.8, 2.95])
  // the bridge: two feet, a waist and a round top
  const b = new T.Shape()
  b.moveTo(-2.05, 0); b.lineTo(-1.1, 0); b.quadraticCurveTo(-0.9, 0.55, -0.35, 0.5); b.lineTo(0.35, 0.5); b.quadraticCurveTo(0.9, 0.55, 1.1, 0); b.lineTo(2.05, 0)
  b.quadraticCurveTo(2.05, 0.55, 1.45, 0.75); b.quadraticCurveTo(1.35, 1.3, 1.85, 1.6); b.quadraticCurveTo(2.0, 2.2, 1.75, 2.45); b.quadraticCurveTo(0, 3.35, -1.75, 2.75); b.quadraticCurveTo(-2.0, 2.2, -1.85, 1.6); b.quadraticCurveTo(-1.35, 1.3, -1.45, 0.75); b.quadraticCurveTo(-2.05, 0.55, -2.05, 0)
  for (const e of [-1, 1]) { const o = new T.Path(); o.absellipse(e * 0.92, 1.45, 0.3, 0.36, 0, 7); b.holes.push(o) }
  put(g, new T.ExtrudeGeometry(b, { depth: 0.28, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 20 }), std('#dcb27c', { roughness: 0.6 }), [0, 18.4, F + 1.42], { r: [Math.PI / 2, 0, 0] })
  // tailpiece with its fine tuners, tail gut and button
  sweep(g, [[0, 13.6, 4.75, 2.0, 0.2], [0, 13.2, 4.8, 2.1, 0.3], [0, 9, 4.35, 1.6, 0.38], [0, 4, 3.75, 1.15, 0.33], [0, 2.4, 3.5, 1.0, 0.22]].map(([x, y, z, w, d]) => [x, y, z, w * (0.4 + 0.6 * nw), d]), ebony, { side: X, n: 50, sq: 0.9 })
  put(g, new T.CylinderGeometry(0.09, 0.09, 2.7, 10), ebony, [-0.35, 1.2, 3], { r: [0.45, 0, 0] })
  put(g, new T.CylinderGeometry(0.09, 0.09, 2.7, 10), ebony, [0.35, 1.2, 3], { r: [0.45, 0, 0] })
  put(g, new RoundedBoxGeometry(3.4, 0.7, 0.5, 4, 0.15), ebony, [0, 0.2, 2.0])
  put(g, new T.SphereGeometry(0.55, 24, 16), ebony, [0, -0.35, F - ribs / 2])
  const steel = std('#e4e4e8', { metalness: 1, roughness: 0.25 })
  for (let i = 0; i < 4; i++) {
    if (i < 4 - tuners) continue
    const [x, y, r] = [(i - 1.5) * 0.85 * (0.4 + 0.6 * nw), 12.4, tuners > 1 ? 0.7 : 1]
    put(g, new T.CylinderGeometry(0.2 * r, 0.2 * r, 0.9, 20), steel, [x, y, 5.35], { r: [Math.PI / 2, 0, 0] })
    put(g, new T.CylinderGeometry(0.33 * r, 0.33 * r, 0.2, 24), steel, [x, y, 5.8], { r: [Math.PI / 2, 0, 0] })
  }
  if (chin) {
    // the chin rest on our left, on its two screws
    const rest = new T.Group()
    turned(rest, ebony, [[0.01, 0.25], [2, 0.42], [2.95, 0.95], [3.2, 0.9, 0.12], [3.15, 0.3, 0.3], [2, -0.1], [0.01, -0.2]])
    rest.rotation.set(Math.PI / 2 - 0.05, 0, 0)
    rest.scale.set(1.05, 1, 0.82)
    rest.position.set(-5.3, 3.3, F + 1.35)
    g.add(rest)
    for (const x of [-4.6, -6.2]) put(g, new T.CylinderGeometry(0.13, 0.13, 3.6, 14), steel, [x, 1.4 + (x < -5 ? 0.75 : 0), 0.1], { r: [Math.PI / 2, 0, 0] })
  }
  if (pin) {
    // the end pin it stands on, from its wooden plug
    const z = F - ribs / 2
    turned(along(g, [0, 0, z], [0, -1, 0]), ebony, [[0.75, -0.3], [0.7, 0.35, 0.1], [0.42, 0.8, 0.1], [0.01, 0.85]])
    rod(g, [0, -0.5, z], [0, -pin + 0.5, z], 0.13, steel)
    rod(g, [0, -pin + 0.55, z], [0, -pin, z], 0.03, steel, 0.13)
    ball(g, [0, -pin + 0.35, z], 0.24, std('#1d1b20', { roughness: 0.8 }))
  }
  // four strings: peg box, nut, over the bridge, tailpiece
  for (let i = 0; i < 4; i++) {
    const n = (i - 1.5) * 0.55 * nw
    const w = (i - 1.5) * 1.12 * (0.3 + 0.7 * nw)
    const high = F + 1.42 + 3.02 - Math.abs(i - 1.5) ** 2 * 0.17 + (i === 0 ? 0.12 : 0)
    const r = [0.055, 0.048, 0.042, 0.03][i]
    const m = std(i < 3 || scale > 1 ? '#cfcfd6' : '#e8d9a8', { metalness: 1, roughness: 0.3 })
    const path = [[n * 0.8, 50.8 + i * 0.6, 1.3], [n, 48.85, 3.35], [w, 18.25, high], [(i - 1.5) * 0.95 * (0.4 + 0.6 * nw), 13.2, 5.1]]
    for (let q = 0; q < 3; q++) rod(g, path[q], path[q + 1], r, m)
  }
  const all = new T.Group()
  g.scale.setScalar(scale)
  g.position.y = (pin ?? 0) * scale
  all.add(g)
  return all
}

/** The bow, frog down; 74 cm, its stick bending towards the hair. */
export function bow() {
  const g = new T.Group()
  const stick = std('#6e2c14', { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15 })
  const c = new T.CatmullRomCurve3([[0, 0], [-0.1, 10], [-0.75, 36], [-0.35, 60], [0.1, 71], [0.35, 73]].map((p) => V(...p)))
  put(g, new T.TubeGeometry(c, 90, 0.36, 14), stick)
  // the head: it comes down to the hair and ends in a small beak
  const h = new T.Shape()
  h.moveTo(-0.2, 70.4); h.quadraticCurveTo(0.7, 70.9, 1.35, 71.9); h.lineTo(2.0, 72.2); h.lineTo(2.15, 74.3); h.quadraticCurveTo(1.3, 73.4, 0.5, 73.3); h.quadraticCurveTo(-0.1, 73, -0.35, 71.6)
  put(g, new T.ExtrudeGeometry(h, { depth: 0.5, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 20 }), stick, [0, 0, -0.25])
  put(g, new RoundedBoxGeometry(2.0, 4.6, 1.2, 5, 0.25), std('#17120f', { roughness: 0.3, clearcoat: 0.4 }), [1.1, 4.4, 0])
  put(g, new T.CylinderGeometry(0.42, 0.42, 0.1, 28), std('#e9e2f2', { roughness: 0.2, clearcoat: 1 }), [1.15, 4.4, 0.6], { r: [Math.PI / 2, 0, 0] })
  const steel = std('#e4e4e8', { metalness: 1, roughness: 0.22 })
  put(g, new T.CylinderGeometry(0.4, 0.4, 1.4, 24), steel, [0, -0.6, 0])
  put(g, new RoundedBoxGeometry(0.75, 1, 1.24, 4, 0.12), steel, [1.8, 6.9, 0])
  put(g, new T.CylinderGeometry(0.42, 0.42, 5, 24), std('#d5d7de', { metalness: 1, roughness: 0.4 }), [-0.05, 10, 0])
  put(g, new T.BoxGeometry(0.24, 65.6, 0.9), std('#e2d3ae', { roughness: 0.7 }), [1.8, 39.7, 0], { r: [0, 0, 0.005] })
  return g
}
