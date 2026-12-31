// Oboe and clarinet, part by part (T-0282). Units are cm; y runs from the bell up, the front with the keys is +z, and
// the player's right hand is on our left. `a` is the turn round the tube: 0 in front, + to our right.
import { T, put, smooth, std, turned } from './kit.js'

export const silver = () => std('#eceef2', { metalness: 1, roughness: 0.18, envMapIntensity: 1.15 })
/** Fine lines in dark wood: its ground, then the dark and the light lines as r,g,b. */
export const grain = (ground = '#1b1615', dark = '8,5,5', light = '78,56,48') => {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = ground
  g.fillRect(0, 0, 512, 512)
  let s = 5
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = rnd() < 0.5 ? `rgba(${dark},${0.1 + rnd() * 0.3})` : `rgba(${light},${0.05 + rnd() * 0.14})`
    g.lineWidth = 0.5 + rnd() * 1.6
    const x = rnd() * 512
    const y = rnd() * 512
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rnd() - 0.5) * 5, y + 60 + rnd() * 240)
    g.stroke()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(2, 1)
  t.anisotropy = 16
  return t
}
export const blackwood = () => std('#ffffff', { map: grain(), roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.75 })

/** What sits on a tube whose radius at height y is `rad(y)`. */
export function keywork(g, rad, metal, seat = std('#1c1614', { roughness: 0.4 })) {
  const at = (y, a, h = 0) => new T.Vector3(Math.sin(a) * (rad(y) + h), y, Math.cos(a) * (rad(y) + h))
  const out = (a) => new T.Vector3(Math.sin(a), 0, Math.cos(a))
  const facing = (o, y, a, h) => {
    o.position.copy(at(y, a, h))
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), out(a))
    g.add(o)
    return o
  }
  /** a flat, rounded bar over points [y, a, height, half width]; `t`: half its thickness */
  const bar = (pts, t = 0.07) => {
    const curve = new T.CatmullRomCurve3(pts.map(([y, a, h]) => at(y, a, h)), false, 'centripetal')
    const N = Math.max(40, pts.length * 18)
    const M = 14
    const pos = []
    const idx = []
    for (let i = 0; i <= N; i++) {
      const u = (1 - Math.cos((Math.PI * i) / N)) / 2
      const p = curve.getPoint(u)
      const tan = curve.getTangent(u)
      const f = u * (pts.length - 1)
      const k = Math.min(pts.length - 2, Math.floor(f))
      const s = f - k
      const e = s * s * (3 - 2 * s)
      let w = pts[k][3] * (1 - e) + pts[k + 1][3] * e
      const len = curve.getLength()
      const end = Math.min(u, 1 - u) * len
      const r = end < w ? Math.sqrt(Math.max(0, 1 - (1 - end / w) ** 2)) : 1
      w *= Math.max(0.12, r)
      const n = new T.Vector3(p.x, 0, p.z).normalize()
      n.addScaledVector(tan, -n.dot(tan)).normalize()
      const b = new T.Vector3().crossVectors(tan, n)
      for (let j = 0; j < M; j++) {
        const c = Math.cos((j / M) * Math.PI * 2)
        const d = Math.sin((j / M) * Math.PI * 2)
        const x = Math.sign(c) * Math.abs(c) ** 0.7 * w
        const z = Math.sign(d) * Math.abs(d) ** 0.7 * t * Math.max(0.15, r)
        pos.push(p.x + b.x * x + n.x * z, p.y + b.y * x + n.y * z, p.z + b.z * x + n.z * z)
        if (i < N) {
          const q = i * M + j
          const v = i * M + ((j + 1) % M)
          idx.push(q, v, q + M, v, v + M, q + M)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const m = metal.clone()
    m.side = T.DoubleSide
    return put(g, geo, m)
  }
  const post = (y, a, h) => {
    const o = new T.Group()
    turned(o, metal, [[0.001, -0.06], [0.2, -0.06], [0.2, 0.03, 0.05], [0.09, 0.07, 0.03], [0.085, h - 0.1], [0.001, h - 0.1]])
    put(o, new T.SphereGeometry(0.155, 20, 16), metal, [0, h, 0])
    facing(o, y, a, 0)
  }
  /** a hinge rod along the tube between its two posts, with the joins of the sleeves on it */
  const rod = (y0, y1, a, { h = 0.42, posts = [], r = 0.115 } = {}) => {
    const [p, q] = [at(y0, a, 0).setY(y0), at(y1, a, 0).setY(y1)]
    const R = Math.max(rad(y0), rad(y1)) + h
    p.copy(out(a)).multiplyScalar(R).setY(y0)
    q.copy(out(a)).multiplyScalar(R).setY(y1)
    const mid = p.clone().add(q).multiplyScalar(0.5)
    put(g, new T.CylinderGeometry(r, r, Math.abs(y1 - y0), 20), metal, mid.toArray())
    for (const y of [y0, ...posts, y1]) post(y, a, R - rad(y))
    for (let y = Math.min(y0, y1) + 1.1; y < Math.max(y0, y1) - 0.6; y += 1.9) put(g, new T.CylinderGeometry(r * 1.28, r * 1.28, 0.1, 20), metal, [mid.x, y, mid.z])
  }
  const chimney = (y, a, R) => {
    const o = new T.Group()
    turned(o, seat, [[R * 0.98, -0.5], [R * 0.9, 0.1, 0.04], [R * 0.6, 0.12], [R * 0.58, -0.4]])
    facing(o, y, a, 0)
  }
  /** a padded cup; `to`: the [y, a, h] on a rod its arm goes to; `hole`: a finger plate with its little vent */
  const cup = (y, a, R, to, { h = 0.3, hole = false } = {}) => {
    chimney(y, a, R * 0.92)
    const o = new T.Group()
    put(o, new T.CylinderGeometry(R * 0.93, R * 0.93, 0.12, 40), std('#efe3d0', { roughness: 0.8 }), [0, -0.1, 0])
    turned(o, metal, hole
      ? [[R, -0.08], [R, 0.14, 0.07], [R * 0.8, 0.17, 0.05], [R * 0.6, 0.1], [0.13, 0.08, 0.02], [0.1, 0], [0.001, 0]]
      : [[R, -0.08], [R, 0.1, 0.08], [R * 0.62, 0.2, 0.2], [0.001, 0.23]])
    if (hole) put(o, new T.CylinderGeometry(0.1, 0.1, 0.02, 20), std('#0c0a0a', { roughness: 0.9 }), [0, 0.085, 0])
    facing(o, y, a, h)
    if (to) {
      const [ty, ta, th = 0.42] = to
      const side = Math.sign(ta - a)
      const rim = Math.atan(R / (rad(y) + h))
      const over = Math.hypot(rad(y) + h + 0.12, R) - rad(y) + 0.06
      if (rim > Math.abs(ta - a) - 0.12) bar([[y, a + side * rim * 0.55, h + 0.27, 0.13], [ty, ta, th + 0.08, 0.17]], 0.07)
      else bar([hole ? [y, a + side * rim * 0.86, over - 0.06, 0.14] : [y, a, h + 0.27, 0.13], ...(hole ? [] : [[y * 0.8 + ty * 0.2, a + side * rim * 0.62, (h + 0.27 + over) / 2, 0.13]]), [y * 0.5 + ty * 0.5, a + side * rim * 1.05, over, 0.13], [ty, ta, th, 0.17]], 0.07)
    }
  }
  /** an open hole with a ring round it that the finger presses down too */
  const ring = (y, a, R, to, { bare = false } = {}) => {
    const o = new T.Group()
    turned(o, seat, [[R * 1.0, -0.5], [R * 0.86, 0.12, 0.05], [R * 0.68, 0.14, 0.04], [R * 0.58, 0.02], [R * 0.56, -0.5]])
    put(o, new T.CylinderGeometry(R * 0.6, R * 0.6, 0.02, 32), std('#050404', { roughness: 1 }), [0, -0.22, 0])
    if (!bare) put(o, new T.TorusGeometry(R, 0.085, 14, 56), metal, [0, 0.13, 0], { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.8] })
    facing(o, y, a, 0)
    if (to && !bare) bar([[y, a + Math.sign(to[1] - a) * (R / rad(y)) * 0.96, 0.14, 0.12], [(y + to[0]) / 2, (a + to[1]) / 2 + (to[1] - a) * 0.2, 0.34, 0.11], [to[0], to[1], 0.42, 0.17]], 0.06)
  }
  /** a polished band round the tube */
  const band = (y, h, r) => turned(g, metal, [[r - 0.12, y], [r, y, 0.05], [r, y + h, 0.05], [r - 0.12, y + h]])
  return { bar, rod, cup, ring, band, post, at, facing }
}

/** The little hook at the back that the right thumb carries the instrument on. */
function thumbRest(k, y) {
  k.bar([[y + 1.5, Math.PI, 0.06, 0.55], [y, Math.PI, 0.08, 0.55], [y - 1.6, Math.PI, 0.06, 0.5]], 0.09)
  k.bar([[y, Math.PI - 0.1, 0.1, 0.5], [y - 0.1, Math.PI - 0.12, 0.8, 0.5], [y + 0.15, Math.PI - 0.12, 1.35, 0.45]], 0.12)
}

// ---- the oboe -------------------------------------------------------------------------------------
export function oboe() {
  const g = new T.Group()
  const wood = blackwood()
  const metal = silver()
  // bell: slim, a belly just above its rounded rim, no metal at the rim
  turned(g, wood, [[2.05, 0.7], [2.3, 0.05], [2.52, 0, 0.1], ...smooth([[2.66, 0.35], [2.7, 1.1], [2.45, 2.5], [1.98, 4.6], [1.62, 6.8], [1.46, 9], [1.5, 10.6]], 50), [1.72, 11, 0.12], [1.72, 12.55, 0.1], [1.3, 12.6]])
  turned(g, std('#0d0a0a', { roughness: 0.8, side: T.DoubleSide }), [[2.28, 0.06], [1.9, 1.4], [1.1, 7], [0.7, 12]], { cast: false })
  // lower joint with its socket, upper joint with the turned head
  turned(g, wood, [[1.2, 12.5], [1.34, 12.75, 0.05], [1.3, 20], [1.24, 33.6], [1.27, 34.2], [1.52, 34.7, 0.15], [1.52, 36.9, 0.1], [1.1, 36.95]])
  turned(g, wood, [[1, 36.8], [1.16, 37.1, 0.05], [1.1, 45], [0.98, 56.4], ...smooth([[0.96, 57.4], [1.0, 58.2], [1.22, 59.3], [1.34, 60.4], [1.24, 61.4]], 30), [1.12, 61.75, 0.15], [0.34, 61.8]])
  const lines = [[0, 2.6], [2.5, 2.45], [6.8, 1.62], [10.6, 1.5], [12.6, 1.34], [20, 1.3], [34, 1.24], [37, 1.16], [45, 1.1], [57, 0.97], [62, 1]]
  const rad = (y) => {
    const i = Math.max(1, lines.findIndex(([v]) => v >= y))
    const [[a, p], [b, q]] = [lines[i - 1], lines[i]]
    return p + ((q - p) * (y - a)) / (b - a)
  }
  const k = keywork(g, rad, metal)
  k.band(12.3, 0.34, 1.76)
  k.band(36.6, 0.34, 1.56)
  k.band(61.45, 0.32, 1.2)
  // the reed: cork, thread, and two blades of cane scraped thin at the tip
  turned(g, std('#caa06c', { roughness: 0.95 }), [[0.36, 61.7], [0.35, 62.5, 0.04], [0.2, 62.5]])
  put(g, new T.CylinderGeometry(0.235, 0.27, 0.5, 24), std('#d9b45c', { metalness: 1, roughness: 0.25 }), [0, 62.7, 0])
  const thread = std('#8e6bb8', { roughness: 0.75 })
  for (let i = 0; i < 26; i++) put(g, new T.TorusGeometry(0.285 + i * 0.0012, 0.048, 8, 30), thread, [0, 62.95 + i * 0.082, 0], { r: [Math.PI / 2, 0, 0] })
  g.add(blades())

  // rods: the long stacks right and left, over both joints
  const [R1, L1] = [0.92, -0.95]
  k.rod(38.2, 56.2, R1, { posts: [44.4, 50.6] })
  k.rod(38.4, 55.2, L1, { posts: [46.8] })
  k.rod(13.6, 33.4, R1, { posts: [20.4, 27] })
  k.rod(16.2, 33.2, L1, { posts: [24] })
  // upper joint: trill keys, half-hole plate, two finger plates and the pads between them
  k.cup(55.4, -0.35, 0.36, [54.5, L1])
  k.cup(53.95, 0.28, 0.33, [54.6, R1])
  k.cup(52.35, 0, 0.62, [52.5, R1], { hole: true })
  k.bar([[51.95, 0.05, 0.42, 0.34], [51.2, 0.05, 0.45, 0.42], [50.5, 0.05, 0.43, 0.32]], 0.075)
  k.cup(50.2, -0.42, 0.36, [50, L1])
  k.cup(48.75, 0, 0.74, [48.9, R1], { hole: true })
  k.cup(47.05, 0.35, 0.36, [47, R1])
  k.cup(46.85, -0.5, 0.36, [47.4, L1])
  k.cup(45.15, 0, 0.76, [45.3, R1], { hole: true })
  k.cup(43.45, -0.16, 0.6, [43.1, L1])
  k.cup(41.75, 0.16, 0.72, [41.9, R1])
  k.cup(39.8, -0.12, 0.78, [39.8, L1])
  // second octave key, for the side of the left first finger
  k.cup(57.0, 1.25, 0.3, null)
  k.bar([[57, 1.25, 0.5, 0.1], [55, 1.42, 0.55, 0.11], [52.4, 1.5, 0.55, 0.13], [51.2, 1.42, 0.5, 0.33], [50, 1.4, 0.46, 0.3]])
  // left little finger: B flat, B and E flat on the right, with G sharp above them
  k.bar([[43.6, 1.2, 0.62, 0.3], [42.6, 1.22, 0.62, 0.32], [41.7, 1.14, 0.5, 0.12], [41.2, R1, 0.42, 0.13]])
  k.bar([[41, 1.12, 0.64, 0.3], [39.9, 1.1, 0.64, 0.36], [38.9, 1.1, 0.55, 0.13], [38.3, 1.02, 0.45, 0.12]])
  k.bar([[40.9, 1.72, 0.66, 0.28], [39.8, 1.72, 0.66, 0.32], [38.4, 1.62, 0.6, 0.12], [36.4, 1.5, 0.85, 0.11], [33.4, 1.45, 0.45, 0.12]])
  k.bar([[38.35, 1.35, 0.6, 0.27], [37.6, 1.35, 0.72, 0.27], [36.2, 1.28, 0.85, 0.12], [33.6, 1.2, 0.45, 0.12]])
  k.rod(14, 33.6, 1.5, { posts: [23.6], h: 0.4 })
  // bridge between the joints
  k.bar([[38.6, -0.5, 0.36, 0.13], [36.8, -0.42, 0.62, 0.16], [34.2, -0.45, 0.62, 0.14], [33.4, -0.6, 0.4, 0.14]])
  // lower joint: three finger plates, vents, then the little finger's C, C sharp and E flat on the left
  k.cup(32.0, 0, 0.8, [32.1, R1], { hole: true })
  k.cup(30.05, -0.42, 0.4, [30.2, L1])
  k.cup(28.45, 0, 0.82, [28.6, R1], { hole: true })
  k.cup(26.55, 0.4, 0.42, [26.4, R1])
  k.cup(24.85, 0, 0.84, [25, R1], { hole: true })
  k.cup(22.7, 0.24, 0.74, [22.6, R1])
  k.bar([[23.4, -0.62, 0.56, 0.36], [22.6, -0.62, 0.58, 0.44], [21.9, -0.66, 0.54, 0.34], [21.4, L1, 0.42, 0.14]])
  k.bar([[21.55, -0.42, 0.56, 0.3], [20.8, -0.45, 0.58, 0.42], [20.1, -0.56, 0.52, 0.3], [19.6, L1, 0.42, 0.14]])
  k.bar([[22.9, -1.3, 0.6, 0.3], [21.7, -1.32, 0.62, 0.36], [20.6, -1.24, 0.54, 0.24], [20.2, L1, 0.42, 0.13]])
  k.cup(20.3, 0.36, 0.86, [20.2, R1])
  k.cup(17.95, -0.1, 0.95, [18.2, L1])
  k.cup(15.4, 0.14, 1.0, [15.7, R1])
  // the lowest note's pad sits on the bell
  k.bar([[14, 1.5, 0.4, 0.14], [12.3, 1.35, 0.72, 0.12], [10.4, 1.05, 0.5, 0.13], [8.7, 0.66, 0.66, 0.13], [8.2, 0.14, 0.62, 0.15]])
  k.cup(8.2, 0.12, 0.95, null)
  // the back: the thumb's octave key with its plate, and the rest for the right thumb
  k.cup(54.6, Math.PI, 0.34, null)
  k.bar([[54.6, Math.PI, 0.52, 0.11], [53.2, Math.PI, 0.5, 0.12], [52, Math.PI, 0.5, 0.36], [50.9, Math.PI, 0.44, 0.34]])
  k.post(53.2, Math.PI - 0.25, 0.4)
  k.post(53.2, Math.PI + 0.25, 0.4)
  thumbRest(k, 30.6)
  return g
}
export function blades() {
  const g = new T.Group()
  const cane = std('#ffffff', { vertexColors: true, roughness: 0.55, clearcoat: 0.15 })
  const pos = []
  const col = []
  const idx = []
  const [N, M] = [40, 48]
  const [bark, scraped, tip] = ['#d3ab66', '#e6d3a6', '#f3e8cf'].map((c) => new T.Color(c))
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const y = 65.05 + t * 2.65
    const w = 0.3 + 0.075 * t ** 0.8
    const d = 0.29 * (1 - t) ** 0.75 + 0.03
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2
      const e = 1 - 0.45 * t
      pos.push(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 1 * w, y, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * d)
      const c = t < 0.52 ? bark : t < 0.9 ? scraped : tip
      // the bark ends in a round line; a darker spine stays in the middle
      const u = t - 0.09 * Math.cos(a) ** 2
      const k = u < 0.5 ? bark.clone() : bark.clone().lerp(scraped, Math.min(1, (u - 0.5) * 14)).lerp(tip, T.MathUtils.smoothstep(t, 0.8, 0.95))
      col.push(k.r, k.g, k.b)
      if (i < N && j < M) {
        const q = i * (M + 1) + j
        idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  cane.side = T.DoubleSide
  put(g, geo, cane)
  return g
}

// ---- the clarinet (B flat, Boehm system: 17 keys, 6 rings) -------------------------------------------
export function clarinet() {
  const g = new T.Group()
  const wood = blackwood()
  const metal = silver()
  // the wide bell with a metal ring at its rim
  turned(g, wood, [[3.5, 0.1], [3.86, 0.05, 0.08], ...smooth([[3.9, 0.5], [3.5, 1.3], [2.86, 2.7], [2.32, 4.4], [1.96, 6.4], [1.8, 8.4]], 50), [1.84, 8.9], [1.98, 9.2, 0.1], [1.98, 10.5, 0.1], [1.4, 10.55]])
  turned(g, std('#0d0a0a', { roughness: 0.8, side: T.DoubleSide }), [[3.52, 0.08], [2.7, 1.9], [1.7, 5], [0.9, 10]], { cast: false })
  turned(g, wood, [[1.3, 10.4], [1.47, 10.7, 0.05], [1.42, 20], [1.38, 31.6], [1.42, 32], [1.66, 32.4, 0.12], [1.66, 34.1, 0.1], [1.2, 34.15]])
  turned(g, wood, [[1.2, 34], [1.4, 34.3, 0.05], [1.36, 44], [1.36, 53.95, 0.06], [1, 54]])
  // the barrel, a little rounder in the middle
  turned(g, wood, [[1.2, 54], ...smooth([[1.58, 54.05], [1.63, 55.4], [1.68, 57.2], [1.63, 59], [1.58, 60.35]], 30), [1, 60.4]])
  const lines = [[0, 3.9], [2.7, 2.9], [6.4, 1.96], [9, 1.84], [10.7, 1.47], [20, 1.42], [32, 1.38], [44, 1.37], [54, 1.36], [70, 1.36]]
  const rad = (y) => {
    const i = Math.max(1, lines.findIndex(([v]) => v >= y))
    const [[a, p], [b, q]] = [lines[i - 1], lines[i]]
    return p + ((q - p) * (y - a)) / (b - a)
  }
  const k = keywork(g, rad, metal)
  k.band(0.02, 0.42, 3.98)
  k.band(10.05, 0.5, 2.03)
  k.band(33.7, 0.5, 1.72)
  k.band(54, 0.5, 1.68)
  k.band(59.95, 0.5, 1.68)
  g.add(mouthpiece(metal))

  // upper joint. The A key and the G sharp key at the top, then two ringed holes and an open one
  k.cup(52.4, 0, 0.43, null)
  k.bar([[52.4, 0, 0.6, 0.14], [51.2, 0.03, 0.52, 0.12], [50, 0.05, 0.5, 0.14], [49.2, 0.02, 0.46, 0.3], [48.55, 0, 0.42, 0.26]])
  k.cup(51.3, 0.72, 0.43, null)
  k.bar([[51.3, 0.72, 0.6, 0.14], [50.2, 0.68, 0.5, 0.12], [49.3, 0.5, 0.48, 0.15], [48.6, 0.42, 0.44, 0.24]])
  for (const [y, a] of [[50.4, -0.2], [50.4, 0.28], [49.9, 0.92]]) k.post(y, a, 0.4)
  const [R1, L1] = [0.95, -1.02]
  k.rod(38.6, 47.9, R1, { posts: [43.2] })
  k.ring(47.0, 0, 0.6, [47.2, R1])
  k.cup(45.2, 0.42, 0.4, [45.1, R1])
  k.ring(43.6, 0, 0.58, [43.9, R1])
  k.cup(41.9, 0.42, 0.42, [41.8, R1])
  k.bar([[42.5, -0.56, 0.36, 0.12], [41.7, -0.44, 0.42, 0.21], [40.9, -0.5, 0.4, 0.14], [40.2, -0.72, 0.42, 0.13]])
  k.post(40.2, -0.8, 0.4)
  k.ring(39.9, 0, 0.58, null, { bare: true })
  k.cup(37.4, 0.12, 0.48, [37.5, 0.82, 0.42])
  k.rod(35.4, 38, 0.86)
  k.bar([[37, 0.9, 0.44, 0.13], [37.0, 1.1, 0.55, 0.26], [36.7, 1.26, 0.56, 0.34], [36.2, 1.4, 0.5, 0.24]])
  // four side keys for the right first finger: long levers up our left side to their pads
  const side = [[39.5, 36.5, -1.02, 51.9, -0.62], [39.5, 36.5, -1.42, 49.4, -0.72], [43.0, 40.0, -1.12, 47.0, -0.72], [43.0, 40.0, -1.52, 44.7, -0.78]]
  for (const [top, low, a, py, pa] of side) {
    k.bar([[low, a, 0.46, 0.2], [low + 1.2, a, 0.52, 0.25], [top - 0.4, a, 0.5, 0.17], [(top + py) / 2, a * 0.6 + pa * 0.4, 0.48, 0.12], [py - 0.5, pa * 0.98 + a * 0.02, 0.62, 0.13], [py + 0.02, pa, 0.6, 0.14]])
    k.cup(py, pa, 0.4, null)
  }
  for (const y of [48.2, 44, 40.6]) k.post(y, -1.3, 0.44)
  // the bridge over the join
  k.bar([[38.7, 0.8, 0.4, 0.13], [36.6, 0.5, 0.42, 0.13], [35.2, 0.42, 0.5, 0.17], [33.6, 0.42, 0.55, 0.17], [31.9, 0.55, 0.44, 0.14]])

  // lower joint: three ringed holes with their rod, the small pad above them
  k.rod(22.2, 31.6, R1, { posts: [27.4] })
  k.cup(31.35, -0.3, 0.52, [31.2, R1])
  k.ring(29.5, 0, 0.66, [29.6, R1])
  k.ring(26.2, 0, 0.68, [26.4, R1])
  k.cup(25.6, -0.78, 0.42, null)
  k.bar([[25.6, -0.78, 0.6, 0.13], [24.9, -0.6, 0.5, 0.15], [24.4, -0.46, 0.44, 0.23], [23.7, -0.5, 0.42, 0.15], [23, -0.72, 0.42, 0.13]])
  k.post(23, -0.8, 0.4)
  k.ring(22.95, 0, 0.7, [23.2, R1])
  // the little finger's four keys, two by two on our left
  k.rod(12.2, 21.9, -0.95, { posts: [17.4] })
  k.rod(12.2, 21.9, -1.35, { posts: [17.4] })
  for (const [y, a, w] of [[20.9, -0.5, 0.34], [20.9, -1.02, 0.34], [19.35, -0.5, 0.38], [19.35, -1.04, 0.38]]) k.bar([[y + 0.62, a, 0.6, w], [y, a, 0.62, w], [y - 0.55, a, 0.6, w]], 0.09)
  k.bar([[20.6, -0.55, 0.5, 0.13], [20.2, -0.95, 0.42, 0.14]])
  k.bar([[19.2, -0.55, 0.5, 0.13], [18.6, -0.95, 0.42, 0.14]])
  // three long levers for the left little finger, on our right
  for (const [y, a, to] of [[33.6, 0.98, 21.2], [35.4, 1.22, 17.4], [33.2, 1.5, 14]]) {
    k.bar([[y, a, 0.72, 0.26], [y - 0.9, a, 0.74, 0.3], [y - 2.2, a, 0.6, 0.12], [27, a * 0.97, 0.5, 0.11], [to + 1.4, a * 0.9, 0.5, 0.11], [to, a * 0.72, 0.44, 0.13]])
  }
  for (const y of [28.4, 24.6]) for (const a of [1.12, 1.42]) k.post(y, a, 0.4)
  k.cup(20.6, 0.62, 0.6, [20.8, R1])
  k.cup(18.2, 0.1, 0.72, [18.3, -0.95])
  k.cup(15.7, 0.34, 0.88, [15.5, -0.95])
  k.cup(12.9, -0.02, 0.94, [13, -0.95])
  k.rod(12, 21.4, 1.1, { posts: [16.6] })
  k.bar([[18, 0.6, 0.55, 0.12], [17.2, 1.1, 0.42, 0.14]])
  k.bar([[13, 0.62, 0.5, 0.13], [13.4, 1.1, 0.42, 0.14]])
  // the back: the register key over its long lever, the ringed thumb hole and the rest for the right thumb
  k.cup(52, Math.PI, 0.36, null)
  k.bar([[52, Math.PI, 0.55, 0.12], [50, Math.PI, 0.5, 0.12], [48.6, Math.PI + 0.1, 0.5, 0.3], [47.9, Math.PI + 0.12, 0.44, 0.26]])
  k.post(50, Math.PI - 0.22, 0.4)
  k.post(50, Math.PI + 0.22, 0.4)
  k.ring(46.2, Math.PI, 0.62, null)
  thumbRest(k, 28.6)
  return g
}
/** The black mouthpiece: round below, cut to a beak above; the cane reed lies on its back in a silver ligature. */
function mouthpiece(metal) {
  const g = new T.Group()
  const black = std('#121114', { roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.12 })
  const [y0, y1] = [60.4, 67.6]
  const pos = []
  const idx = []
  const [N, M] = [90, 64]
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const y = y0 + (y1 - y0) * t
    const up = T.MathUtils.smoothstep(t, 0, 0.05)
    const w = (1.12 + 0.12 * up) * (1 - 0.1 * t) - 0.4 * T.MathUtils.smoothstep(t, 0.35, 1)
    // the front runs down to the tip in the beak; the back is flat, where the reed lies
    const beak = T.MathUtils.clamp((t - 0.52) / 0.48, 0, 1)
    const zf = (1.24 - 0.1 * t) * (1 - beak) + -0.66 * beak
    const flat = T.MathUtils.smoothstep(t, 0.06, 0.12)
    const zb = -1.2 * (1 - flat) - 0.8 * flat
    const zm = Math.min(0, (zf + zb) / 2)
    const tip = t > 0.95 ? Math.sqrt(Math.max(0, 1 - ((t - 0.95) / 0.05) ** 2)) * 0.45 + 0.55 : 1
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2
      const c = Math.cos(a)
      const e = c > 0 ? 1 - 0.3 * beak : 1
      const x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * w * tip
      const z = c > 0 ? zm + (zf - zm) * c ** e : zm - (zm - zb) * Math.abs(c) ** (1 - 0.8 * flat)
      pos.push(x, y, z)
      if (i < N) {
        const q = i * M + j
        const v = i * M + ((j + 1) % M)
        idx.push(q, v, q + M, v, v + M, q + M)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  black.side = T.DoubleSide
  put(g, geo, black)
  // the reed on the flat back: bark below, scraped ever thinner above the ligature, its tip as round as the beak's
  const [n, m] = [60, 20]
  const [bark, cane, end] = ['#cfa45c', '#e6cb8f', '#f6ead0'].map((c) => new T.Color(c))
  const [rp, rc, ri] = [[], [], []]
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const w = (0.56 + 0.09 * t) * (t > 0.93 ? Math.sqrt(1 - ((t - 0.93) / 0.075) ** 2 * 0.75) : 1)
    const thick = t < 0.44 ? 0.3 : 0.3 - 0.27 * ((t - 0.44) / 0.56) ** 0.75
    for (let j = 0; j <= m; j++) {
      const x = (j / m) * 2 - 1
      rp.push(x * w, 60.7 + t * 6.85, -0.86 - thick * (1 - 0.55 * x * x) * (Math.abs(x) > 0.99 ? 0.2 : 1))
      const k = t < 0.49 - 0.1 * x * x ? bark : cane.clone().lerp(end, T.MathUtils.smoothstep(t, 0.6, 0.95))
      rc.push(k.r, k.g, k.b)
      if (i < n && j < m) { const q = i * (m + 1) + j; ri.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2) }
    }
  }
  const reed = new T.BufferGeometry()
  reed.setAttribute('position', new T.Float32BufferAttribute(rp, 3))
  reed.setAttribute('color', new T.Float32BufferAttribute(rc, 3))
  reed.setIndex(ri)
  reed.computeVertexNormals()
  put(g, reed, std('#ffffff', { vertexColors: true, roughness: 0.55, side: T.DoubleSide }))
  // the ligature: a band with two rounded edges, its two screws at the back by the reed
  turned(g, metal, [[1.2, 61.9], [1.27, 61.88, 0.03], [1.27, 62.2], [1.235, 62.3], [1.23, 63.7], [1.26, 63.8], [1.26, 64.1, 0.03], [1.18, 64.12]])
  for (const y of [62.35, 63.65]) {
    put(g, new T.CylinderGeometry(0.1, 0.1, 1.5, 16), metal, [0.45, y, -1.38], { r: [0, 0, Math.PI / 2] })
    put(g, new T.CylinderGeometry(0.27, 0.27, 0.14, 24), metal, [1.3, y, -1.38], { r: [0, 0, Math.PI / 2] })
  }
  return g
}
