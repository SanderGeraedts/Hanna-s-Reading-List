// What stands in the window, hangs on the walls and from the ceiling.
import { GREENS, T, TAU, ball, books, box, brass, candle, china, cloth, cord, darkOak, flower, fluff, fringe, glass, glow, glowing, green, inflated, ink, knit, lathe, leafShape, many, oak, oakAlong, outline, part, pillow, piping, plant, pot, put, relief, rnd, rod, star, std, strip, texture, trailing, tube, wool } from './kit.js'
import { catFace } from './soft.js'
import { cup } from './standing.js'
import { sillTop } from './room.js'

// ---- the window sill ----------------------------------------------------------------------------
const onSill = (L, make, o) => part(L.sill, sillTop(L), -1.045, make, o)

const cactus = (L) =>
  onSill(L, () => {
    part(0, 0, 0, () => pot('#d3735c'), { s: 0.42 })
    const m = std('#4f8a5c', { roughness: 0.75, sheen: 0.3 })
    // a ribbed, round-ended trunk
    const trunk = (r, h, x, y, z, tilt = 0) =>
      part(x, y, z, () => {
        const g = new T.CapsuleGeometry(r, h, 14, 60, 10)
        const P = g.attributes.position
        for (let i = 0; i < P.count; i++) {
          const a = Math.atan2(P.getZ(i), P.getX(i))
          const k = 1 - 0.11 * (1 - Math.abs(Math.cos(a * 4.5)) ** 0.6)
          P.setXYZ(i, P.getX(i) * k, P.getY(i), P.getZ(i) * k)
        }
        g.computeVertexNormals()
        put(g, m)
        many(new T.SphereGeometry(0.0034, 8, 6), std('#fbf3dc'), 9 * 5, (i, o) => {
          const a = ((i % 9) / 9) * TAU + 0.35
          o.position.set(Math.cos(a) * r * 0.93, (Math.floor(i / 9) / 4 - 0.5) * (h + r * 0.7), Math.sin(a) * r * 0.93)
        })
      }, { r: [0, 0, tilt] })
    trunk(0.052, 0.1, 0, 0.185, 0)
    cord([[-0.04, 0.165, 0.005], [-0.082, 0.17, 0.008], [-0.092, 0.2, 0.008]], 0.0235, m)
    trunk(0.025, 0.035, -0.093, 0.222, 0.008)
    cord([[0.04, 0.145, 0.005], [0.08, 0.148, 0.008], [0.09, 0.17, 0.008]], 0.0225, m)
    trunk(0.024, 0.022, 0.091, 0.187, 0.008)
    part(0.004, 0.288, 0.004, () => {
      const pink = std('#dd6f90', { roughness: 0.6, sheen: 0.4 })
      for (let i = 0; i < 9; i++) ball(0.0165, pink, Math.cos((i / 9) * TAU) * 0.017, 0.002 + (i % 2) * 0.006, Math.sin((i / 9) * TAU) * 0.017, { s: [1, 0.75, 1] })
      ball(0.0105, std('#f3cf5a'), 0, 0.0155, 0)
    })
  })

const ivy = (L) =>
  onSill(L, () => {
    part(0, 0, 0, () => pot('#efe3cc'), { s: 0.44 })
    const shapes = leafShape(0.052, 0.027)
    const mats = GREENS.map(green)
    // a round head of leaves
    for (let i = 0; i < 46; i++) {
      const [y, a] = [1 - ((i + 0.5) / 46) * 1.15, i * 2.4]
      const r = Math.sqrt(Math.max(0, 1 - y * y))
      const o = put(shapes, mats[i % 4], Math.cos(a) * r * 0.062, 0.135 + y * 0.055, Math.sin(a) * r * 0.062)
      o.lookAt(o.getWorldPosition(new T.Vector3()).add(new T.Vector3(Math.cos(a) * r, y + 0.3, Math.sin(a) * r)))
      o.rotateZ(rnd() * 6)
    }
    // the strands fall over the edge of the sill
    for (const [x, l, q] of [[-0.12, 0.3, 0], [0.02, 0.38, 1], [0.13, 0.25, 2], [-0.045, 0.17, 3]]) {
      const P = [[x * 0.3, 0.13, 0.04], [x * 0.6, 0.15, 0.09], [x * 0.85, 0.09, 0.135], [x, 0.0, 0.155], [x * 1.03, -l * 0.5, 0.155], [x * 0.98 + 0.012, -l, 0.16]]
      tube(P, 0.0032, std('#5d8f52'), { seg: 40, rad: 6 })
      const c = new T.CatmullRomCurve3(P.map((p) => new T.Vector3(...p)))
      const n = Math.round(l * 42) + 5
      for (let i = 0; i < n; i++) {
        const p = c.getPointAt(0.12 + (i / (n - 1)) * 0.88)
        const o = put(shapes, mats[(i + q) % 4], p.x, p.y, p.z + 0.004)
        o.rotation.set(-0.45, (i % 2 ? 1 : -1) * 0.35, Math.PI + (i % 2 ? 1 : -1) * (0.75 + rnd() * 0.4))
      }
    }
  })

/** A cat curled up asleep: a round back, its head on its paws, its tail round it. */
const sleepyCat = (L) =>
  onSill(L, () => {
    const coat = cloth('#d5843f', 3)
    const [cream, dark] = [cloth('#f4e2c4', 3), cloth('#a9582a', 3)]
    const [sx, sy, sz] = [0.158, 0.088, 0.086]
    const y = 0.078
    ball(1, coat, 0.02, y, -0.008, { s: [sx, sy, sz] })
    // its haunch, and the paws under its chin
    ball(0.062, coat, 0.108, 0.058, 0.034, { s: [1.05, 0.92, 0.75] })
    ball(0.027, cream, 0.062, 0.022, 0.088, { s: [1.5, 0.8, 0.9] })
    for (const x of [-0.055, -0.13]) ball(0.026, cream, x, 0.021, 0.098, { s: [1.1, 0.8, 1.25] })
    // stripes over its back, lying on the curve
    for (const x of [-0.02, 0.035, 0.09]) {
      const P = []
      for (let i = 0; i <= 16; i++) {
        const t = -0.35 + (i / 16) * 1.35
        const k = Math.sqrt(1 - ((x - 0.02) / sx) ** 2)
        P.push([x + 0.004 * Math.sin(i), y + Math.cos(t) * sy * k * 1.0, -0.008 + Math.sin(t) * sz * k * 1.0])
      }
      tube(P, 0.0068, dark, { seg: 40 })
      for (const e of [P[0], P.at(-1)]) ball(0.0068, dark, ...e)
    }
    // the tail comes round to its nose
    const tail = [[0.165, 0.05, -0.01], [0.182, 0.032, 0.04], [0.14, 0.026, 0.092], [0.07, 0.027, 0.118], [0.0, 0.027, 0.13]]
    cord(tail, 0.0235, coat, { seg: 60 })
    ball(0.0242, cream, -0.006, 0.027, 0.131, { s: [1.3, 1, 1] })
    part(-0.092, 0.098, 0.062, () => catFace(coat, { deep: 0.2 }), { s: 0.43, r: [-0.12, 0.05, 0.13] })
  }, { r: [0, 0.05, 0] })

const globe = (L) =>
  onSill(L, () => {
    const wood = darkOak()
    lathe([[0.001, 0], [0.098, 0], [0.105, 0.012], [0.094, 0.034], [0.084, 0.05], [0.001, 0.052]], wood)
    put(new T.TorusGeometry(0.086, 0.0055, 10, 60), brass(), 0, 0.05, 0, { r: [Math.PI / 2, 0, 0] })
    const [R, y] = [0.112, 0.15]
    const snow = std('#f6f8fb', { roughness: 0.9, sheen: 0.4 })
    // a pale winter sky inside, so the glass is never empty
    ball(R * 0.955, new T.MeshBasicMaterial({ color: '#a9c6dc', side: T.BackSide }), 0, y, 0, { cast: false })
    lathe([[0.001, 0.036], [0.05, 0.028], [0.088, 0.006], [0.082, -0.02], [0.06, -0.05], [0.001, -0.07]], snow, 0, y - 0.052, 0)
    part(-0.012, y - 0.028, 0.01, () => {
      put(new T.CylinderGeometry(0.0075, 0.009, 0.03, 12), wood, 0, 0, 0)
      for (const [i, [r, h]] of [[0.05, 0.055], [0.041, 0.05], [0.03, 0.045]].entries()) {
        lathe([[r, 0], [r * 0.96, 0.006], [r * 0.5, h * 0.55], [0.002, h]], std('#3f7a55', { roughness: 0.8 }), 0, 0.012 + i * 0.03, 0)
        lathe([[r * 0.72, h * 0.32], [r * 0.52, h * 0.58], [0.002, h * 1.04]], snow, 0, 0.0125 + i * 0.03, 0)
      }
      ball(0.0075, std('#e9b83e', { emissive: '#e9b83e', emissiveIntensity: 0.4 }), 0, 0.122, 0)
    })
    // a tiny red house in the snow
    part(0.048, y - 0.022, 0.024, () => {
      box(0.034, 0.03, 0.03, std('#b8434e'), 0, 0, 0, 0.004)
      for (const s of [-1, 1]) box(0.028, 0.007, 0.038, snow, s * 0.0105, 0.021, 0, 0.003, { r: [0, 0, -s * 0.7] })
      box(0.009, 0.014, 0.004, std('#f7d98a', { emissive: '#f7d98a', emissiveIntensity: 0.5 }), 0, -0.006, 0.0155, 0.002)
    }, { r: [0, -0.3, 0] })
    many(new T.SphereGeometry(0.0034, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff' }), 46, (i, o) => {
      const [q, a] = [rnd() * 0.85, rnd() * TAU]
      o.position.set(Math.cos(a) * q * R * 0.8, y - 0.01 + (rnd() - 0.25) * R * 1.0, Math.sin(a) * q * R * 0.7)
    }, { cast: false })
    ball(R, glass('#e6f2f8', 0.14), 0, y, 0, { cast: true })
    ball(0.02, glass('#ffffff', 0.75), -0.052, y + 0.056, 0.082, { s: [1.1, 0.6, 0.35], r: [-0.5, -0.5, 0.6], cast: false })
  })

const pebbles = (L) =>
  onSill(L, () => {
    const C = ['#5f8ca3', '#c97a5e', '#dcbc82', '#56805f', '#a03f4c']
    const R = 0.082
    for (const c of C)
      many(new T.SphereGeometry(1, 24, 18), std(c, { roughness: 0.35, clearcoat: 0.4 }), 14, (i, o) => {
        const k = C.indexOf(c) + i * 5
        const layer = Math.floor(k / 14)
        const a = k * 2.39996
        const q = 0.026 + 0.034 * ((k % 14) / 14) ** 0.5
        o.position.set(Math.cos(a) * q, 0.022 + layer * 0.029 + rnd() * 0.006, Math.sin(a) * q)
        const s = 0.0195 + rnd() * 0.006
        o.scale.set(s * 1.15, s * 0.82, s)
        o.rotation.set(rnd() * 0.6, rnd() * 3, rnd() * 0.6)
      })
    lathe([[0.001, 0], [R - 0.01, 0], [R, 0.012], [R, 0.15], [R - 0.012, 0.18], [R - 0.022, 0.19], [R - 0.022, 0.205], [R - 0.016, 0.21]], glass('#e2f0ec', 0.2), 0, 0, 0, { cast: true })
    for (const s of [-1, 1]) box(0.008, 0.11, 0.004, glass('#ffffff', 0.55), s * 0.045, 0.1, 0.068, 0.002, { r: [0, s * 0.6, 0], cast: false })
    lathe([[0.001, 0], [0.056, 0], [0.066, 0.05], [0.06, 0.056], [0.001, 0.057]], std('#c79a62', { roughness: 0.95 }), 0, 0.186, 0)
    many(new T.SphereGeometry(0.0035, 6, 5), std('#8f6536', { roughness: 1 }), 26, (i, o) => { const a = i * 2.4; o.position.set(Math.sin(a) * 0.0625, 0.2 + ((i * 7) % 13) * 0.0026, Math.cos(a) * 0.0625); o.scale.z = 0.4 })
    const string = wool('#e9dcc0')
    put(new T.TorusGeometry(0.0665, 0.0042, 8, 50), string, 0, 0.182, 0, { r: [Math.PI / 2, 0, 0] })
    for (const s of [-1, 1]) put(new T.TorusGeometry(0.014, 0.0034, 8, 24), string, s * 0.017, 0.181, 0.07, { s: [1.2, 0.8, 1], r: [0, 0, s * 0.4] })
  })

// ---- the wall picture: a frame with low relief ----------------------------------------------------
const frame = (L, mat, ground, make, [w, h] = [0.42, 0.5]) =>
  part(L.picture[0], L.picture[1], L.picture[2] + 0.004, () => {
    const t = 0.044
    for (const s of [-1, 1]) {
      box(t, h, 0.04, mat, s * (w / 2 - t / 2), 0, 0.02, 0.014)
      box(w, t, 0.04, mat, 0, s * (h / 2 - t / 2), 0.02, 0.014)
    }
    box(w - t, h - t, 0.012, std(ground, { roughness: 0.95 }), 0, 0, 0.008, 0.002)
    part(0, 0, 0.014, () => make((w - t * 2) / 2, (h - t * 2) / 2))
  })
/** A strip of land or water from side to side, its top a wave. */
const hills = (w, h, top, c, thick, z) => {
  const P = [[w, -h], [-w, -h]]
  const back = []
  for (let i = 0; i <= 40; i++) { const x = -w + (i / 40) * 2 * w; back.push([x, top(x / w)]) }
  P.splice(0, 2, [-w, -h], ...back, [w, -h])
  relief(P, thick, std(c, { roughness: 0.85, sheen: 0.2 }), 0, 0, z)
}
const sea = (L) =>
  frame(L, oak(), '#bcd8e4', (w, h) => {
    ball(0.058, std('#ecb93f', { roughness: 0.8 }), 0.055, 0.085, 0, { s: [1, 1, 0.22] })
    for (const [x, y, s] of [[-0.085, 0.13, 1], [0.1, 0.16, 0.7]]) for (const [a, r] of [[-0.03, 0.017], [0, 0.025], [0.03, 0.018]]) ball(r * s, std('#fffaf0', { roughness: 0.9 }), x + a * s, y, 0.004, { s: [1.2, 0.8, 0.3] })
    for (const [i, c] of ['#7fb0c9', '#4f8fb3', '#3b739b', '#2c5a82'].entries()) {
      const y = 0.012 - i * 0.052
      hills(w, h, (x) => y + 0.0125 * Math.abs(Math.sin(x * 5.2 + i * 1.3)) ** 0.8, c, 0.008, 0.001 + i * 0.0055)
    }
    // a small boat on the second wave
    part(-0.065, 0.0, 0.0135, () => {
      relief([[-0.034, 0.012], [0.034, 0.012], [0.022, -0.01], [-0.022, -0.01]], 0.009, std('#b8434e'), 0, 0, 0)
      relief([[0.002, 0.018], [0.002, 0.078], [0.032, 0.02]], 0.007, std('#fffaf0'), 0, 0, 0)
      relief([[-0.004, 0.018], [-0.004, 0.064], [-0.024, 0.02]], 0.007, std('#f3e3c4'), 0, 0, 0)
    })
  })

const mapPrint = (L) =>
  frame(L, brass(), '#d8c39a', (w, h) => {
    const land = texture(512, 640, (g, W, H) => {
      g.fillStyle = '#f2e3c0'
      g.fillRect(0, 0, W, H)
      const blob = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => { const n = pts[(i + 1) % pts.length]; const m = [(x + n[0]) / 2, (y + n[1]) / 2]; i ? g.quadraticCurveTo(x, y, ...m) : g.moveTo(...m) }); const [x, y] = pts[0]; const n = pts[1]; g.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2); g.fill() }
      blob('#9cc3c9', [[0, 0], [230, 0], [250, 90], [150, 190], [90, 260], [0, 280]])
      blob('#a9c08a', [[250, 120], [430, 60], [500, 180], [430, 330], [300, 350], [210, 260]])
      blob('#a9c08a', [[40, 380], [170, 340], [250, 440], [200, 580], [70, 600], [10, 500]])
      blob('#9cc3c9', [[330, 430], [500, 400], [512, 640], [360, 620], [280, 540]])
    })
    const m = std('#fff', { map: land, roughness: 0.9, side: T.DoubleSide })
    // three folds
    const g = new T.PlaneGeometry(w * 1.8, h * 1.8, 60, 60)
    const P = g.attributes.position
    for (let i = 0; i < P.count; i++) {
      const u = g.attributes.uv.getX(i) * 4
      const v = g.attributes.uv.getY(i) * 2
      const tri = (q) => Math.abs(((q + 1) % 2) - 1)
      P.setZ(i, 0.006 + tri(u) * 0.017 + tri(v) * 0.005)
    }
    g.computeVertexNormals()
    put(g, m)
    const dot = std('#8a4b22')
    many(new T.SphereGeometry(0.0052, 12, 8), dot, 11, (i, o) => {
      const t = i / 10
      o.position.set(-0.085 + t * 0.15, -0.12 + t * 0.19 + 0.03 * Math.sin(t * 6), 0.026)
      o.scale.set(1.5, 1, 0.5)
      o.rotation.z = 0.9 + Math.cos(t * 6) * 0.5
    })
    for (const s of [-1, 1]) box(0.052, 0.0125, 0.007, std('#c0302f', { roughness: 0.5 }), 0.082, 0.1, 0.027, 0.004, { r: [0, 0, s * 0.785] })
    part(-0.092, 0.145, 0.024, () => { for (let i = 0; i < 4; i++) relief([[0, 0.034], [0.008, 0.007], [-0.008, 0.007]], 0.005, std(i ? '#5b4a3a' : '#c0302f'), 0, 0, 0, { r: [0, 0, (i * Math.PI) / 2] }) })
  })

const catPortrait = (L) =>
  frame(L, std('#f1e6d0', { roughness: 0.55 }), '#ead3ae', () => {
    part(0, -0.028, 0.012, () => catFace(cloth('#838c9b', 3), { deep: 0.07 }), { s: 0.74 })
    // a bow tie
    const m = cloth('#b8434e', 2)
    for (const s of [-1, 1]) put(inflated(polygonBow, 0.04, { n: 60, m: 8 }), m, s * 0.036, -0.17, 0.03, { r: [0, 0, s * -Math.PI / 2] })
    ball(0.016, m, 0, -0.17, 0.042, { s: [1, 1, 0.7] })
  })
const polygonBow = (a) => 0.036 * (0.72 + 0.28 * Math.abs(Math.sin(a)) + 0.25 * Math.max(0, Math.sin(a)))

const mountain = (L) =>
  frame(L, darkOak(), '#f0d3b4', (w, h) => {
    ball(0.034, std('#f7efe0', { roughness: 0.8 }), -0.085, 0.13, 0, { s: [1, 1, 0.2] })
    const peak = (x, y, wide, c, z) => {
      relief([[x - wide, -h + 0.004], [x, y], [x + wide, -h + 0.004]].map(([a, b]) => [Math.max(-w, Math.min(w, a)), b]), 0.012, std(c, { roughness: 0.85 }), 0, 0, z)
      const k = 0.3
      const [l, r, b] = [x - wide * k, x + wide * k, y - (y + h) * k]
      relief([[x, y + 0.002], [r, b], [x + wide * k * 0.45, b + 0.017], [x + wide * 0.03, b - 0.008], [x - wide * k * 0.45, b + 0.015], [l, b]], 0.0125, std('#fdfaf4', { roughness: 0.9 }), 0, 0, z + 0.002)
    }
    peak(0.075, 0.075, 0.24, '#8fa9c4', 0)
    peak(-0.055, 0.12, 0.23, '#5f83ab', 0.009)
    hills(w, h, (x) => -0.115 + 0.018 * Math.sin(x * 3 + 1), '#41618a', 0.011, 0.02)
    hills(w, h, (x) => -0.155 + 0.012 * Math.sin(x * 4), '#2f4a6b', 0.01, 0.028)
    for (const [x, y, s] of [[-0.11, -0.115, 1], [-0.075, -0.125, 0.75], [0.1, -0.12, 1.05]]) for (let i = 0; i < 3; i++) relief([[-0.017 * s * (1 - i * 0.22), 0], [0.017 * s * (1 - i * 0.22), 0], [0, 0.026 * s]], 0.009, std('#2f5d50'), x, y + i * 0.0155 * s, 0.033)
  })

const flowerSketch = (L) =>
  frame(L, std('#7f9c86', { roughness: 0.55 }), '#f7eeda', () => {
    const stem = green('#5f8f5a')
    cord([[0.006, -0.17, 0.01], [-0.006, -0.08, 0.013], [0.0, 0.02, 0.012]], 0.0062, stem, { seg: 30 })
    for (const [y, s, r] of [[-0.11, 1, -0.9], [-0.07, -1, 0.95], [-0.02, 1, -0.7]]) put(inflated((a) => 0.034 * (1 + 0.6 * Math.cos(2 * a)) * 0.75, 0.018), stem, s * 0.042, y, 0.012, { r: [0, 0, s * 0.55] })
    part(0, 0.068, 0.012, () => {
      const petal = inflated((a) => 0.037 * (1 + 0.2 * Math.cos(a)), 0.028, { n: 50, m: 8 })
      const [m, n] = [cloth('#c65f74', 1.5), cloth('#d98390', 1.5)]
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put(petal, m, Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0.004, { r: [0, 0, a] }) }
      for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; put(petal, n, Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0.014, { r: [0, 0, a], s: 0.78 }) }
      ball(0.0215, cloth('#dda436', 1), 0, 0, 0.024, { s: [1, 1, 0.6] })
    })
  })

// ---- the wall hanging ----------------------------------------------------------------------------
const hang = (L, make) => part(L.hanging[0], L.hanging[1], L.hanging[2], make)

const cuckoo = (L) =>
  hang(L, () => {
    const [m, d] = [oak(), darkOak()]
    relief([[-0.135, -0.12], [0.135, -0.12], [0.135, 0.145], [0, 0.262], [-0.135, 0.145]], 0.112, m, 0, 0, 0.004)
    for (const s of [-1, 1]) {
      box(0.245, 0.03, 0.165, d, s * 0.093, 0.205, 0.08, 0.012, { r: [0, 0, -s * 0.72] })
      ball(0.015, d, s * 0.182, 0.122, 0.155)
    }
    box(0.31, 0.024, 0.14, d, 0, -0.118, 0.066, 0.011)
    // the cuckoo's door, open, and the bird
    lathe([[0.001, 0], [0.032, 0], [0.034, 0.004], [0.001, 0.006]], ink('#3a231a'), 0, 0.152, 0.115, { r: [Math.PI / 2, 0, 0] })
    ball(0.021, std('#5d8bb3', { roughness: 0.8 }), 0, 0.147, 0.137)
    put(new T.ConeGeometry(0.0065, 0.018, 14), std('#e0a030'), 0, 0.145, 0.163, { r: [Math.PI / 2, 0, 0] })
    for (const s of [-1, 1]) ball(0.0036, ink('#1c1618'), s * 0.01, 0.153, 0.154)
    // the face
    lathe([[0.001, 0], [0.094, 0], [0.092, 0.004], [0.082, 0.008], [0.001, 0.008]], std('#fbf1da', { roughness: 0.5 }), 0, 0.012, 0.117, { r: [Math.PI / 2, 0, 0] })
    put(new T.TorusGeometry(0.092, 0.008, 12, 60), brass(), 0, 0.012, 0.119)
    const dark = ink('#4a2c1c')
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; box(0.006, i % 3 ? 0.011 : 0.02, 0.004, dark, Math.sin(a) * 0.07, 0.012 + Math.cos(a) * 0.07, 0.127, 0.002, { r: [0, 0, -a] }) }
    for (const [a, l, t] of [[0.95, 0.04, 0.0095], [-0.7, 0.058, 0.007]]) box(t, l, 0.004, dark, (Math.sin(a) * l) / 2, 0.012 + (Math.cos(a) * l) / 2, 0.131, 0.003, { r: [0, 0, -a] })
    ball(0.009, brass(), 0, 0.012, 0.132)
    // leaves carved at its foot, and two gold cones on chains
    for (const s of [-1, 1]) {
      put(inflated((a) => 0.03 * (1 + 0.5 * Math.cos(2 * a)), 0.018), green('#5f8f5a'), s * 0.045, -0.095, 0.13, { r: [0, 0, s * -0.35] })
      const y = s < 0 ? -0.255 : -0.215
      many(new T.TorusGeometry(0.005, 0.0018, 6, 12), brass(), s < 0 ? 14 : 10, (i, o) => { o.position.set(s * 0.06, -0.135 - i * 0.0078, 0.075); o.rotation.y = i % 2 ? 0 : Math.PI / 2 })
      lathe([[0.001, -0.036], [0.012, -0.03], [0.0195, -0.012], [0.019, 0.01], [0.012, 0.024], [0.001, 0.028]], brass(), s * 0.06, y, 0.075)
      many(new T.SphereGeometry(0.0062, 8, 6), brass(), 24, (i, o) => { const [v, a] = [Math.floor(i / 8), ((i % 8) + (Math.floor(i / 8) % 2) * 0.5) / 8 * TAU]; o.position.set(s * 0.06 + Math.cos(a) * 0.0185, y - 0.014 + v * 0.013, 0.075 + Math.sin(a) * 0.0185) })
    }
    ball(0.0125, std('#b8434e'), 0, -0.098, 0.14)
  })

const bunting = (L) =>
  hang(L, () => {
    const cordY = (x) => 0.1 - 0.1 * (1 - (x / 0.225) ** 2)
    tube(Array.from({ length: 21 }, (_, i) => { const x = -0.225 + (i / 20) * 0.45; return [x, cordY(x) + 0.03, 0.022] }), 0.0062, wool('#f0e4cc'), { seg: 80 })
    for (const s of [-1, 1]) {
      ball(0.0135, brass(), s * 0.225, 0.132, 0.022)
      put(new T.TorusGeometry(0.021, 0.0052, 8, 24), wool('#f0e4cc'), s * 0.225, 0.108, 0.028, { s: [0.7, 1.1, 1] })
    }
    const dots = (c, p) => ({ draw: (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = p; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.beginPath(); g.arc(((x + (y % 2) * 0.5) / 9) * w, (y / 9) * h, 13, 0, 7); g.fill() } } })
    const lines = (c, p) => ({ draw: (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = p; for (let x = 0; x < 9; x++) g.fillRect((x / 9) * w, 0, w / 22, h) } })
    const M = [cloth('#c25a6c', 2, dots('#c25a6c', '#f7e9d3')), cloth('#d9a441', 2), cloth('#5f8f8f', 2, lines('#5f8f8f', '#e6eee4')), cloth('#efe0c4', 2, dots('#efe0c4', '#b8434e')), cloth('#7c9a7b', 2)]
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.087
      const slope = (x / 0.225) * 0.42
      part(x, cordY(x) + 0.026, 0.026, () => {
        put(inflated(outline([[-0.041, 0.004], [-0.02, -0.075], [0, -0.152], [0.02, -0.075], [0.041, 0.004], [0, 0.012]].map(([a, b]) => [a, b + 0.055]), 7), 0.036, { round: 0.45 }), M[i], 0, -0.056, 0)
      }, { r: [0, 0, slope] })
    }
  })

const woven = (L) =>
  hang(L, () => {
    const m = darkOak()
    rod([-0.215, 0.175, 0.03], [0.215, 0.178, 0.03], 0.0115, m)
    for (const s of [-1, 1]) ball(0.017, m, s * 0.218, 0.176, 0.03)
    const yarn = wool('#ecdfc4')
    for (const s of [-1, 1]) tube([[s * 0.17, 0.18, 0.03], [s * 0.08, 0.225, 0.022], [0, 0.247, 0.016]], 0.004, yarn)
    ball(0.0095, brass(), 0, 0.246, 0.02)
    // rows of fat weaving
    const rows = [['#ecdfc4', 4], ['#cf6f58', 2], ['#ecdfc4', 2], ['#e2a68f', 1], ['#cf6f58', 1], ['#ecdfc4', 3], ['#c99a55', 1], ['#ecdfc4', 1]]
    let y = 0.158
    const n = 21
    for (const [c, k] of rows)
      for (let q = 0; q < k; q++) {
        const yy = y
        many(new T.CapsuleGeometry(0.0082, 0.0085, 6, 10), wool(c), n, (i, o) => {
          o.position.set((i / (n - 1) - 0.5) * 0.335, yy, 0.03 + ((i + q) % 2) * 0.0062)
          o.rotation.z = Math.PI / 2 + (q % 2 ? 0.22 : -0.22)
        })
        y -= 0.0138
      }
    // bobbles, then the long fringe, longest in the middle
    for (let i = 0; i < 7; i++) fluffBall((i - 3) * 0.047, -0.004, 0.046, 0.0135, '#c65f56')
    const g = new T.CapsuleGeometry(1, 2, 4, 8)
    g.scale(1, 0.5, 1)
    many(g, yarn, 58, (i, o) => {
      const x = (i / 57 - 0.5) * 0.335
      const l = 0.1 + 0.115 * (1 - Math.abs(x) / 0.17) + rnd() * 0.012
      o.position.set(x, y - l / 2 + 0.012, 0.028 + (i % 3) * 0.004)
      o.rotation.z = (rnd() - 0.5) * 0.05
      o.scale.set(0.0045, l / 2, 0.0045)
    })
  })
function fluffBall(x, y, z, r, c) {
  const m = wool(c)
  ball(r * 0.8, m, x, y, z)
  fluff(70, (i) => { const [q, a] = [1 - ((i + 0.5) / 70) * 2, i * 2.4]; const k = Math.sqrt(1 - q * q); const d = [Math.cos(a) * k, q, Math.sin(a) * k]; return [[x + d[0] * r * 0.7, y + d[1] * r * 0.7, z + d[2] * r * 0.7], d] }, r * 0.6, r * 0.2, m, [c], 0.3)
}

const mirror = (L) =>
  hang(L, () => {
    const gold = std('#cf9c48', { metalness: 0.8, roughness: 0.34 })
    put(new T.TorusGeometry(0.182, 0.0275, 22, 90), gold, 0, 0, 0.03)
    many(new T.SphereGeometry(0.0118, 16, 12), gold, 30, (i, o) => { const a = (i / 30) * TAU; o.position.set(Math.cos(a) * 0.212, Math.sin(a) * 0.212, 0.026) })
    const sheen = texture(256, 256, (g, w) => {
      const q = g.createLinearGradient(0, 0, w, w)
      for (const [t, c] of [[0, '#eef3f2'], [0.32, '#dbe5e6'], [0.36, '#f8fbfa'], [0.47, '#f8fbfa'], [0.5, '#d5e0e2'], [0.62, '#e9f0ef'], [0.66, '#d3dee1'], [1, '#c3d1d6']]) q.addColorStop(t, c)
      g.fillStyle = q
      g.fillRect(0, 0, w, w)
    })
    put(new T.CircleGeometry(0.176, 80), std('#ffffff', { map: sheen, roughness: 0.4 }), 0, 0, 0.022)
  })

const dried = (L) =>
  hang(L, () => {
    ball(0.0095, brass(), 0, 0.236, 0.02)
    tube([[0, 0.236, 0.022], [0.0, 0.2, 0.03], [0, 0.16, 0.034]], 0.0036, wool('#d9a0a4'))
    const [stem, leafM] = [std('#8f9a63', { roughness: 0.9 }), green('#8ea078')]
    const n = 21
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1) - 0.5) * 2
      const l = 0.2 + 0.09 * (1 - Math.abs(t)) + ((i * 7) % 5) * 0.017
      const [x, z] = [t * 0.155, 0.045 + ((i * 5) % 7) * 0.007]
      const end = [x, 0.115 - l, z]
      tube([[-t * 0.02, 0.2, 0.034], [0, 0.125, 0.036], [x * 0.55, 0.0, (z + 0.036) / 2], end], 0.0029, stem, { seg: 24, rad: 6 })
      const k = i % 4
      if (k === 0) for (let q = 0; q < 17; q++) { const a = q * 2.4; ball(0.0092, wool(q % 2 ? '#8a6fb0' : '#a58cc4'), end[0] + Math.cos(a) * 0.0095, end[1] + 0.055 - q * 0.0052, end[2] + Math.sin(a) * 0.0095, { s: [0.8, 1.15, 0.8] }) }
      else if (k === 1) fluffBall(end[0], end[1] + 0.004, end[2] + 0.008, 0.026, '#c65f74')
      else if (k === 2) for (let q = 0; q < 13; q++) ball(0.0088, std('#dcb45e', { roughness: 0.8 }), end[0] + (q % 2 ? 1 : -1) * 0.0085, end[1] + 0.05 - q * 0.0056, end[2] + 0.004, { s: [0.75, 1.4, 0.75], r: [0, 0, (q % 2 ? 1 : -1) * 0.5] })
      else part(end[0], end[1], end[2] + 0.01, () => { for (let q = 0; q < 7; q++) ball(0.013, std('#f3dcc4', { roughness: 0.9 }), Math.cos((q / 7) * TAU) * 0.0175, Math.sin((q / 7) * TAU) * 0.0175, 0, { s: [1, 1, 0.5] }); ball(0.0115, std('#c98a3a'), 0, 0, 0.004, { s: [1, 1, 0.6] }) })
      if (i % 2) put(leafShape(0.06, 0.018), leafM, x * 0.5, 0.01 - (i % 3) * 0.02, 0.06, { r: [0.1, 0, Math.PI + t * 0.9] })
    }
    // the blush ribbon
    const band = std('#d98f98', { roughness: 0.45, sheen: 0.8, sheenColor: new T.Color('#ffe6e6') })
    for (const y of [0.118, 0.129, 0.14]) put(new T.TorusGeometry(0.0195, 0.0072, 10, 30), band, 0, y, 0.037, { r: [Math.PI / 2, 0, 0] })
    for (const s of [-1, 1]) {
      put(new T.TorusGeometry(0.027, 0.0092, 12, 30), band, s * 0.035, 0.134, 0.062, { s: [1.2, 0.7, 0.8], r: [0, s * 0.3, s * 0.35] })
      part(0, 0.13, 0.062, () => strip([[0, 0], [-0.045, 0.012], [-0.1, 0.008], [-0.135, 0.016]], 0.019, 0.004, band), { r: [0, 0, s * 0.33] })
    }
    ball(0.0145, band, 0, 0.131, 0.068)
  })

// ---- the oak board on its brass brackets ----------------------------------------------------------
const board = (L, make) =>
  part(...L.shelf, () => {
    const w = L.board
    box(w, 0.05, 0.24, oakAlong(), 0, 0, 0.14, 0.02)
    for (const s of [-1, 1]) tube([[s * w * 0.37, -0.02, 0.2], [s * w * 0.37, -0.12, 0.14], [s * w * 0.37, -0.18, 0.03]], 0.014, brass())
    part(0, 0.025, 0.14, () => make(w))
  })

const rowOfBooks = (L, lit) =>
  board(L, (w) => {
    books(-w * 0.45, w * 0.1, 0, -0.01, 0.25, 0.16)
    plant(w * 0.24, 0, 0, 0.42, '#f0e4cf', 13)
    candle(w * 0.4, 0, 0.02, 0.8, lit)
  })

const plantShelf = (L) =>
  board(L, (w) => {
    plant(-w * 0.33, 0, 0, 0.44, '#c9785a', 14)
    // a round one with small leaves
    part(-w * 0.0, 0, 0.0, () => {
      part(0, 0, 0, () => pot('#7f9c86'), { s: 0.4 })
      const shape = inflated((a) => 0.021 * (1 + 0.2 * Math.cos(a)), 0.012, { n: 24, m: 5 })
      const mats = ['#6f9f6a', '#5c8c5c', '#86b27a'].map((c) => std(c, { roughness: 0.6, clearcoat: 0.2 }))
      for (let i = 0; i < 90; i++) {
        const [y, a] = [1 - ((i + 0.5) / 90) * 1.35, i * 2.4]
        const r = Math.sqrt(Math.max(0, 1 - y * y))
        const o = put(shape, mats[i % 3], Math.cos(a) * r * 0.074, 0.155 + y * 0.064, Math.sin(a) * r * 0.074)
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(Math.cos(a) * r, y + 0.35, Math.sin(a) * r).normalize())
      }
    })
    // and one that trails over the edge
    part(w * 0.33, 0, 0.02, () => {
      part(0, 0, 0, () => pot('#efe3cc'), { s: 0.36 })
      part(0, 0, 0, () => trailing(10, 0.12, 0.045, 0.23, { leaf: 0.045, spread: [0.05, Math.PI - 0.05], out: 0.075 }))
      for (let i = 0; i < 16; i++) { const a = i * 2.4; const o = put(leafShape(0.06, 0.024), green(GREENS[i % 4]), 0, 0.09, 0); o.rotation.order = 'YXZ'; o.rotation.y = a; o.rotation.x = 0.3 + (i / 16) * 1.0 }
    })
  })

const teacups = (L) =>
  board(L, (w) => {
    for (const [i, c] of ['#c9707f', '#7fb1d3', '#d9a441'].entries()) cup(c, { x: (i - 1) * w * 0.31 + 0.008, z: 0.02, s: w > 1 ? 1.24 : 0.92, turn: 0.3, dots: true })
  })

const candles = (L, lit) =>
  board(L, (w) => {
    for (const [x, h, s, z] of [[-0.38, 0.15, 0.95, 0], [-0.19, 0.075, 1.1, 0.03], [0.0, 0.2, 0.9, -0.01], [0.2, 0.11, 1.0, 0.02], [0.385, 0.165, 0.85, 0]]) {
      candle(x * w, 0.006, z, s, lit, '#fff1d6', h)
      lathe([[0.001, 0], [0.062, 0], [0.066, 0.008], [0.058, 0.006], [0.001, 0.005]], brass(), x * w, 0.001, z, { s })
    }
  })

const photos = (L) =>
  board(L, (w) => {
    const photo = (x, pw, ph, mat, sky, land, turn) =>
      part(x, ph / 2 + 0.002, -0.01, () => {
        const t = 0.022
        for (const s of [-1, 1]) {
          box(t, ph, 0.024, mat, s * (pw / 2 - t / 2), 0, 0, 0.008)
          box(pw, t, 0.024, mat, 0, s * (ph / 2 - t / 2), 0, 0.008)
        }
        box(pw - t, ph - t, 0.008, std(sky, { roughness: 0.8 }), 0, 0, -0.004, 0.001)
        const [a, b] = [pw / 2 - t, ph / 2 - t]
        ball(0.0165, std('#f5cf6a', { roughness: 0.8 }), a * 0.4, b * 0.45, 0.001, { s: [1, 1, 0.2] })
        for (const [i, c] of land.entries()) hills(a, b, (q) => -b * (0.1 + i * 0.38) + 0.014 * Math.sin(q * 3 + i * 2), c, 0.005, 0.001 + i * 0.0035)
      }, { r: [-0.13, turn, 0] })
    photo(-w * 0.28, 0.21, 0.25, brass(), '#bcd8e6', ['#8fb08a', '#5f8a63'], 0.12)
    photo(w * 0.05, 0.225, 0.185, oak(), '#f0c39c', ['#a5718c', '#6b4d78'], -0.08)
    // the little vase
    part(w * 0.345, 0, 0.02, () => {
      lathe([[0.001, 0], [0.03, 0], [0.047, 0.03], [0.044, 0.065], [0.02, 0.095], [0.024, 0.112], [0.018, 0.108]], china('#8fb4cf'))
      const stem = green('#5f8f5a')
      for (const [i, [x, h, c]] of [[-0.05, 0.215, '#dd8a94'], [0.008, 0.245, '#f3e4c6'], [0.052, 0.2, '#e0a83c']].entries()) {
        cord([[0, 0.09, 0], [x * 0.4, 0.15, 0.004], [x, h, 0.008]], 0.003, stem, { seg: 16 })
        part(x, h, 0.012, () => {
          put(inflated(flower(0.031, 6, 0.3), 0.018, { n: 90, m: 8 }), cloth(c, 1), 0, 0, 0)
          ball(0.0098, std(i === 2 ? '#8a4b22' : '#d99a2f'), 0, 0, 0.009, { s: [1, 1, 0.6] })
        }, { r: [-0.35, x * 5, 0] })
      }
    })
  })

// ---- from the ceiling -----------------------------------------------------------------------------
const above = (L, make) => part(L.ceiling[0], 0, L.ceiling[2], make)
/** Up to the ceiling; by itself a piece hangs from a short end. */
const top = (L, y) => (L.alone ? y + 0.07 : 3.7)

const fairy = (L, lit) =>
  part(0, 0, 0, () => {
    if (L.alone) return bulbs(-0.42, 0.42, 6, 2, 2.6, L, lit)
    const [x0, x1, n, sag] = L.tall ? [-1.95, 1.75, 30, 4] : [-2.05, 3.1, 44, 5]
    bulbs(x0, x1, n, sag, 1, L, lit)
  })
/** A string of `n` + 1 bulbs, each `k` times as large as on the wall. */
function bulbs(x0, x1, n, sag, k, L, lit) {
  const P = []
  for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4); P.push([x0 + (x1 - x0) * t, L.string - 0.12 * Math.abs(Math.sin(t * Math.PI * sag)), -1.13]) }
  tube(P, 0.0052 * k, std('#6b5a48'), { seg: 300 }).castShadow = !lit
  const C = ['#f7c5c9', '#fbe6b0', '#c9e0cf', '#c5d9ec', '#f9d7b8']
  for (let i = 0; i <= n; i++) {
    const p = P[i * 4]
    const m = lit ? new T.MeshBasicMaterial({ color: '#ffdf9e' }) : std(C[i % 5], { roughness: 0.25, clearcoat: 0.8 })
    ball(0.0215 * k, m, p[0], p[1] - 0.036 * k, p[2] + 0.006, { s: [1, 1.35, 1], cast: !lit })
    lathe([[0.001, 0], [0.0105, 0], [0.0105, 0.017], [0.001, 0.019]].map(([a, b]) => [a * k, b * k]), brass(), p[0], p[1] - 0.012 * k, p[2] + 0.006, { seg: 16 })
    if (lit) glow(p[0], p[1] - 0.036, p[2] + 0.03, 0.145, 0.6, '#ffc873')
  }
}

const paperStar = (L, lit) =>
  above(L, () => {
    const paper = glowing('#f7ead0', '#ffbd6e', lit ? 0.62 : 0.03, { roughness: 0.95, flatShading: true, side: T.DoubleSide })
    part(0, 2.43, 0, () => {
      const [R, r, d, n] = [0.265, 0.118, 0.085, 7]
      const pos = []
      const at = (k) => { const a = Math.PI / 2 + (k / (n * 2)) * TAU; const q = k % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q, 0] }
      for (let k = 0; k < n * 2; k++) for (const s of [1, -1]) { const t = [[0, 0, s * d], at(k), at(k + 1)]; if (s < 0) t.reverse(); pos.push(...t.flat()) }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.computeVertexNormals()
      put(g, paper)
      // soft seams along its folds
      const fold = std('#e3cda2', { roughness: 0.9, emissive: '#c9803a', emissiveIntensity: lit ? 0.5 : 0 })
      for (let k = 0; k < n * 2; k++) rod([0, 0, d], at(k), 0.0026, fold)
      ball(0.0125, brass(), 0, R + 0.006, 0)
      if (lit) glow(0, 0, 0.1, 0.95, 0.42)
    }, { r: [0, 0.32, 0] })
    rod([0, 2.7, 0], [0, top(L, 2.7), 0], 0.0038, std('#d9c4a0'))
  })

const hangingPlant = (L) =>
  above(L, () => {
    const string = std('#d9c4a0', { roughness: 0.9 })
    rod([0, 2.62, 0], [0, top(L, 2.62), 0], 0.0055, string)
    ball(0.012, string, 0, 2.62, 0)
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; tube([[0, 2.62, 0], [Math.cos(a) * 0.1, 2.46, Math.sin(a) * 0.1], [Math.cos(a) * 0.128, 2.34, Math.sin(a) * 0.128]], 0.0042, string) }
    lathe([[0.001, 0], [0.08, 0.008], [0.127, 0.07], [0.138, 0.155], [0.128, 0.162], [0.122, 0.15]], std('#efe3cc', { roughness: 0.7 }), 0, 2.2, 0)
    put(new T.CylinderGeometry(0.124, 0.12, 0.015, 40), std('#4a3021', { roughness: 1 }), 0, 2.335, 0)
    trailing(15, 2.38, 0.085, 0.42)
    for (let i = 0; i < 26; i++) { const o = put(leafShape(0.11, 0.036), green(GREENS[i % 4]), 0, 2.34, 0); o.rotation.order = 'YXZ'; o.rotation.y = i * 2.4; o.rotation.x = 0.25 + (i / 26) * 1.15 }
  })

const cranes = (L) =>
  above(L, () => {
    const string = std('#d9c4a0')
    rod([0, 2.18, 0], [0, top(L, 2.74), 0], 0.0034, string)
    const crane = (y, c, turn, s) =>
      part(0, y, 0, () => {
        const m = std(c, { roughness: 0.9, flatShading: true, side: T.DoubleSide })
        const dark = std(new T.Color(c).multiplyScalar(0.82), { roughness: 0.9, flatShading: true, side: T.DoubleSide })
        const tris = (mat, ...list) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(2), 3)); g.computeVertexNormals(); put(g, mat) }
        const [B, F, U, D, L1, R1] = [[-0.055, 0, 0], [0.055, 0, 0], [0, 0.045, 0], [0, -0.042, 0], [0, -0.002, 0.032], [0, -0.002, -0.032]]
        tris(m, [B, D, L1], [F, L1, D], [B, R1, D], [F, D, R1], [B, L1, U], [F, U, L1], [B, U, R1], [F, R1, U])
        for (const [z, body] of [[1, L1], [-1, R1]]) {
          const tip = [-0.03, 0.085, z * 0.19]
          tris(m, [[-0.05, 0.008, z * 0.012], tip, [0.004, 0.022, z * 0.022]])
          tris(dark, [[0.004, 0.022, z * 0.022], tip, [0.052, 0.008, z * 0.012]], [body, [0.052, 0.008, z * 0.012], [-0.05, 0.008, z * 0.012]])
        }
        // neck and head, tail
        tris(m, [[0.035, -0.006, 0.013], [0.13, 0.1, 0], [0.058, 0.02, 0]], [[0.035, -0.006, -0.013], [0.058, 0.02, 0], [0.13, 0.1, 0]])
        tris(dark, [[0.116, 0.086, 0.006], [0.172, 0.066, 0], [0.132, 0.103, 0]], [[0.116, 0.086, -0.006], [0.132, 0.103, 0], [0.172, 0.066, 0]])
        tris(m, [[-0.035, -0.006, 0.013], [-0.058, 0.02, 0], [-0.155, 0.112, 0]], [[-0.035, -0.006, -0.013], [-0.155, 0.112, 0], [-0.058, 0.02, 0]])
      }, { r: [0, turn, 0], s })
    crane(2.66, '#bd5468', -0.55, 1.12)
    crane(2.43, '#4a8bb5', 2.5, 1.02)
    crane(2.2, '#c98f22', -0.2, 1.02)
    ball(0.0085, brass(), 0, 2.15, 0)
  })

const mobile = (L, lit) =>
  above(L, () => {
    const string = std('#e2d2b0')
    rod([0, 2.72, 0], [0, top(L, 2.72), 0], 0.0042, string)
    cord([[-0.215, 2.71, 0], [0, 2.725, 0], [0.215, 2.71, 0]], 0.0135, oakAlong())
    for (const s of [-1, 1]) ball(0.019, oak(), s * 0.22, 2.709, 0)
    ball(0.016, brass(), 0, 2.745, 0)
    const gold = glowing('#dda036', '#ffb548', lit ? 0.7 : 0.03, { roughness: 0.75, sheen: 0.4 })
    // a puffy crescent: a tube along its arc, thick in the middle, round at its tips
    const [R, a0, n, m] = [0.092, 0.72, 90, 26]
    const [pos, index] = [[], []]
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const a = a0 + t * (TAU - 2 * a0)
      const r = 0.006 + 0.044 * Math.sin(Math.PI * t) ** 0.85
      for (let j = 0; j < m; j++) {
        const q = (j / m) * TAU
        // the outer rim stays a circle: the arc moves in as the tube grows
        const k = R + 0.044 - r + Math.cos(q) * r
        pos.push(Math.cos(a) * k, Math.sin(a) * k, Math.sin(q) * r * 0.75)
        if (i < n) { const [c, d] = [i * m + j, i * m + ((j + 1) % m)]; index.push(c, c + m, d, d, c + m, d + m) }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    part(-0.005, 2.42, 0, () => {
      put(g, Object.assign(gold, { side: T.DoubleSide }))
      for (const s of [-1, 1]) ball(0.0062, gold, Math.cos(a0) * (R + 0.038), s * Math.sin(a0) * (R + 0.038), 0)
    }, { r: [0, 0.15, 0.25] })
    rod([-0.045, 2.54, 0.005], [-0.045, 2.72, 0], 0.0032, string)
    const starShape = inflated(star(0.062, 0.56, 5, 13), 0.052, { n: 90, m: 12 })
    const pale = glowing('#f3dfae', '#ffd08a', lit ? 0.7 : 0.03, { roughness: 0.75, sheen: 0.4 })
    for (const [x, y] of [[-0.195, 2.5], [0.19, 2.44]]) {
      put(starShape, pale, x, y, 0, { r: [0, 0.2, 0.1] })
      rod([x, y + 0.055, 0], [x, 2.71, 0], 0.0032, string)
    }
    ball(0.0125, std('#c25a6c'), 0.19, 2.6, 0)
    ball(0.0125, std('#7fb1d3'), -0.195, 2.62, 0)
    if (lit) glow(-0.01, 2.42, 0.08, 0.72, 0.38)
  })

export const WALLS = {
  'potted-cactus': cactus, 'trailing-ivy': ivy, 'sleepy-cat': sleepyCat, 'snow-globe': globe, 'jar-of-pebbles': pebbles,
  'sea-painting': sea, 'map-print': mapPrint, 'cat-portrait': catPortrait, 'mountain-print': mountain, 'flower-sketch': flowerSketch,
  'cuckoo-clock': cuckoo, 'bunting-garland': bunting, 'woven-hanging': woven, 'round-mirror': mirror, 'dried-flowers': dried,
  'row-of-books': rowOfBooks, 'plant-shelf': plantShelf, 'teacup-shelf': teacups, 'candle-shelf': candles, 'photo-frames': photos,
  'fairy-lights': fairy, 'paper-star': paperStar, 'hanging-plant': hangingPlant, 'paper-cranes': cranes, 'moon-mobile': mobile,
}
