// Chairs, lamps, what stands on the side table and on the floor by the chair.
import { COVERS, FLAME, T, TAU, ball, box, brass, candle, canvas, china, cloth, cord, darkOak, fluff, fringe, glass, glow, glowing, inflated, ink, lathe, leafShape, lying, many, oak, oakAlong, part, pillow, pillowShape, piping, put, rnd, rod, std, strip, texture, tube, wool } from './kit.js'
import { shade, sideTable, trunk } from './own.js'

// ---- the chair ----------------------------------------------------------------------------------
const seat = (L, make) => part(L.chair[0], 0, L.chair[2], make, { r: [0, L.chair[3], 0], s: L.chair[4] })
const leg = (m, x, z, h = 0.24) => lathe([[0.001, 0], [0.019, 0], [0.026, h * 0.35], [0.034, h * 0.8], [0.036, h]], m, x, 0, z)

const rocking = (L) =>
  seat(L, () => {
    const m = darkOak()
    const blush = cloth('#cf8389', 3.4)
    for (const s of [-1, 1]) {
      const x = s * 0.27
      // the runner, the front post up to the arm, the back post
      cord([[x, 0.1, -0.44], [x, 0.045, -0.27], [x, 0.022, 0], [x, 0.045, 0.25], [x, 0.11, 0.41]], 0.024, m)
      cord([[x, 0.045, 0.2], [x, 0.3, 0.215], [x, 0.555, 0.2]], 0.021, m)
      cord([[x, 0.045, -0.17], [x, 0.36, -0.2], [x * 0.98, 0.66, -0.27], [x * 0.96, 0.92, -0.35]], 0.023, m)
      strip([[0.555, -0.25], [0.575, -0.1], [0.58, 0.08], [0.57, 0.24], [0.545, 0.29]], 0.075, 0.036, m, { x: x * 1.02 })
    }
    for (const z of [0.2, -0.17]) rod([-0.27, 0.16, z], [0.27, 0.16, z], 0.015, m)
    box(0.56, 0.045, 0.5, oakLikeDark(), 0, 0.33, 0.01, 0.02)
    // spindles, and a curved top rail
    for (let i = 0; i < 5; i++) rod([(i - 2) * 0.1, 0.35, -0.21], [(i - 2) * 0.095, 0.86, -0.325], 0.012, m)
    part(0, 0.885, -0.34, () => put(inflated((a) => 0.29 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a) * 3.6) ** 4) ** 0.25, 0.062), m), { r: [-0.22, 0, 0] })
    // the puffy seat and back, tied to the spindles
    pillow(0.54, 0.5, 0.15, blush, 0, 0.415, 0.02, { r: [-Math.PI / 2, 0, 0], e: 0.36 })
    part(0, 0.635, -0.205, () => {
      pillow(0.47, 0.4, 0.15, blush, 0, 0, 0, { e: 0.4 })
      const btn = cloth('#b96a74', 3)
      for (const [x, y] of [[-0.1, 0.07], [0.1, 0.07], [0, -0.05]]) ball(0.016, btn, x, y, 0.073, { s: [1, 1, 0.5] })
    }, { r: [-0.2, 0, 0] })
  })
const oakLikeDark = () => darkOak()

const wingback = (L) =>
  seat(L, () => {
    const m = cloth('#4f8285', 4.2)
    const trim = cloth('#3f6d70', 6)
    const wood = darkOak()
    for (const a of [-1, 1]) for (const b of [-1, 1]) leg(wood, a * 0.27, b * 0.2 + 0.03)
    box(0.68, 0.13, 0.58, m, 0, 0.275, 0.02, 0.06)
    // the back: a puffed board with buttons, leaning a little
    part(0, 0.62, -0.235, () => {
      pillow(0.66, 0.72, 0.2, m, 0, 0, 0, { e: 0.36, pinch: 0.5 })
      const btn = cloth('#335c60', 4)
      for (const [x, y] of [[-0.12, 0.13], [0.12, 0.13], [0, 0.0]]) ball(0.017, btn, x, y, 0.096, { s: [1, 1, 0.5] })
    }, { r: [-0.13, 0, 0] })
    for (const s of [-1, 1]) {
      pillow(0.3, 0.4, 0.13, m, s * 0.315, 0.71, -0.125, { r: [0.1, s * -1.32, 0], e: 0.5, pinch: 0.3 })
      box(0.13, 0.26, 0.54, m, s * 0.33, 0.4, 0.05, 0.06)
      const roll = put(new T.CapsuleGeometry(0.083, 0.4, 12, 28), m, s * 0.342, 0.52, 0.06)
      roll.rotation.x = Math.PI / 2
      put(new T.TorusGeometry(0.05, 0.007, 10, 30), trim, s * 0.342, 0.52, 0.337)
      ball(0.014, trim, s * 0.342, 0.52, 0.341, { s: [1, 1, 0.5] })
    }
    put(pillowShape(0.53, 0.54, 0.17, { e: 0.34, pinch: 0.25 }), cloth('#598c8e', 3.6), 0, 0.395, 0.065, { r: [-Math.PI / 2, 0, 0] })
  })

const beanbag = (L) =>
  seat(L, () => {
    const m = cloth('#c98524', 5)
    const seamCloth = cloth('#a06a18', 8)
    // a sagging drop, pressed in where one sits
    const shape = (a, v) => {
      const y = 0.72 * (1 - Math.cos(v * Math.PI)) * 0.5
      let r = 0.415 * Math.sin(v * Math.PI) ** 0.62 * (1 - 0.42 * v ** 1.6) * (1 + 0.035 * Math.cos(a * 6))
      const front = Math.max(0, Math.cos(a))
      let [Y, back] = [y, 0]
      const dent = Math.exp(-(((v - 0.66) / 0.2) ** 2)) * front ** 1.3
      Y -= dent * 0.2
      back = -Math.max(0, v - 0.35) * 0.2
      r *= 1 - dent * 0.3
      return [Math.sin(a) * r, Y + 0.004, Math.cos(a) * r + back + 0.02]
    }
    const [n, k] = [96, 60]
    const g = new T.PlaneGeometry(1, 1, n, k)
    const P = g.attributes.position
    for (let i = 0; i < P.count; i++) P.setXYZ(i, ...shape(g.attributes.uv.getX(i) * TAU, g.attributes.uv.getY(i)))
    g.computeVertexNormals()
    m.side = T.DoubleSide
    put(g, m)
    for (let i = 0; i < 6; i++) tube(Array.from({ length: 22 }, (_, q) => shape((i + 0.5) * (TAU / 6), 0.05 + (q / 21) * 0.93)), 0.0065, seamCloth, { rad: 8 })
    const top = shape(0, 0.995)
    ball(0.045, seamCloth, top[0], top[1] + 0.0, top[2], { s: [1, 0.45, 1] })
    tube(Array.from({ length: 9 }, (_, i) => [top[0] + Math.cos((i / 8) * Math.PI) * 0.04, top[1] + 0.01 + Math.sin((i / 8) * Math.PI) * 0.075, top[2]]), 0.012, seamCloth)
  })

const sofa = (L) =>
  seat(L, () => {
    const m = cloth('#714469', 4.4)
    const soft = cloth('#a987b8', 3)
    const wood = darkOak()
    for (const a of [-1, 1]) for (const b of [-1, 1]) leg(wood, a * 0.33, b * 0.19 + 0.02, 0.14)
    box(0.8, 0.16, 0.54, m, 0, 0.2, 0.01, 0.06)
    pillow(0.8, 0.56, 0.2, m, 0, 0.53, -0.2, { r: [-0.1, 0, 0], e: 0.3, pinch: 0.4 })
    for (const s of [-1, 1]) {
      box(0.12, 0.3, 0.5, m, s * 0.365, 0.32, 0.03, 0.055)
      const roll = put(new T.CapsuleGeometry(0.078, 0.36, 12, 28), m, s * 0.365, 0.46, 0.04)
      roll.rotation.x = Math.PI / 2
      put(new T.TorusGeometry(0.046, 0.0065, 10, 30), cloth('#63405f', 6), s * 0.365, 0.46, 0.293)
      pillow(0.32, 0.46, 0.13, soft, s * 0.158, 0.335, 0.055, { r: [-Math.PI / 2, 0, 0], e: 0.34, pinch: 0.25 })
      pillow(0.32, 0.31, 0.13, soft, s * 0.158, 0.53, -0.115, { r: [-0.16, 0, 0], e: 0.4, pinch: 0.35 })
    }
  })

const egg = (L) =>
  seat(L, () => {
    const cane = std('#c99a5c', { roughness: 0.7 })
    const dark = std('#a87a42', { roughness: 0.7 })
    const [W, H, D, cy] = [0.4, 0.415, 0.36, 0.535]
    // the opening in front, a little higher than its middle
    const open = (x, y) => (x / 0.31) ** 2 + ((y - 0.02) / 0.315) ** 2 < 1
    const at = (a, y, out = 0) => {
      const r = Math.sqrt(Math.max(0, 1 - (y / H) ** 2)) * (1 - 0.09 * (y / H))
      return [Math.sin(a) * (r * W + out), cy + y, Math.cos(a) * (r * D + out)]
    }
    const row = (y, i) => {
      let run = []
      const N = 132
      const flush = () => {
        if (run.length > 3) tube(run, 0.0095, i % 5 === 2 ? dark : cane, { seg: run.length * 2, rad: 7 })
        run = []
      }
      for (let k = 0; k <= N; k++) {
        const a = Math.PI * 0 + (k / N) * TAU
        const p = at(a, y, 0.007 * Math.cos((k / N) * 22 * Math.PI + i * Math.PI))
        if (Math.cos(a) > 0 && open(p[0], y)) flush()
        else run.push(p)
      }
      flush()
    }
    const n = 31
    for (let i = 0; i < n; i++) row(-H * 0.97 + (i / (n - 1)) * H * 1.94, i)
    for (let i = 0; i < 22; i++) {
      const a = ((i + 0.5) / 22) * TAU
      let run = []
      for (let k = 0; k <= 40; k++) {
        const y = -H * 0.985 + (k / 40) * H * 1.97
        const p = at(a, y)
        if (Math.cos(a) > 0 && open(p[0], y)) {
          if (run.length > 2) tube(run, 0.008, dark, { rad: 7 })
          run = []
        } else run.push(p)
      }
      if (run.length > 2) tube(run, 0.008, dark, { rad: 7 })
    }
    // the thick rim, on the egg's own round front
    const rim = Array.from({ length: 60 }, (_, i) => {
      const t = (i / 60) * TAU
      const [x, y] = [Math.cos(t) * 0.313, 0.02 + Math.sin(t) * 0.318]
      const r = Math.sqrt(Math.max(0, 1 - (y / H) ** 2)) * (1 - 0.09 * (y / H))
      return [x, cy + y, D * r * Math.sqrt(Math.max(0, 1 - (x / (W * r)) ** 2))]
    })
    tube(rim, 0.02, cane, { closed: true, seg: 160, rad: 12 })
    // cream cushions inside
    const m = cloth('#ecdfc8', 3)
    pillow(0.56, 0.42, 0.2, m, 0, 0.285, 0.02, { r: [-Math.PI / 2 + 0.05, 0, 0], e: 0.6 })
    pillow(0.52, 0.48, 0.18, m, 0, 0.52, -0.16, { r: [-0.2, 0, 0], e: 0.55 })
    // the rope to the ceiling, longer where the chair is drawn smaller
    const turns = L.alone ? 9 : Math.round(150 / L.chair[4])
    const rope = wool('#d9c19a')
    put(new T.TorusGeometry(0.036, 0.011, 12, 28), brass(), 0, cy + H + 0.03, 0)
    for (const s of [0, Math.PI]) tube(Array.from({ length: turns }, (_, i) => [Math.cos(i * 0.75 + s) * 0.0085, cy + H + 0.06 + i * 0.021, Math.sin(i * 0.75 + s) * 0.0085]), 0.0105, rope, { seg: L.alone ? 600 : turns * 4, rad: 7 })
  })

// ---- lamps, round the light at 1.5 high ----------------------------------------------------------
const stand = (L, make) => part(...L.lamp, make)

const floorLamp = (L, lit) =>
  stand(L, () => {
    const m = oak()
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.35
      cord([[Math.sin(a) * 0.25, 0.012, Math.cos(a) * 0.2], [Math.sin(a) * 0.03, 1.27, Math.cos(a) * 0.03]], 0.0165, m, { seg: 4, end: 0.014 })
    }
    lathe([[0.001, 0], [0.045, 0.004], [0.048, 0.03], [0.03, 0.055], [0.012, 0.07], [0.012, 0.16]], brass(), 0, 1.24, 0)
    // a pleated drum of rose linen
    const cloths = shade(lit, '#d98d92')
    cloths.emissive.set(lit ? '#ff8f6a' : '#000')
    cloths.emissiveIntensity = lit ? 0.8 : 0
    const g = new T.CylinderGeometry(1, 1, 0.33, 240, 8, true)
    const P = g.attributes.position
    for (let i = 0; i < P.count; i++) {
      const a = Math.atan2(P.getZ(i), P.getX(i))
      const v = 0.5 - P.getY(i) / 0.33
      const r = (0.165 + 0.085 * v) * (1 + 0.026 * Math.sin(a * 40))
      P.setXYZ(i, Math.cos(a) * r, P.getY(i), Math.sin(a) * r)
    }
    g.computeVertexNormals()
    put(g, cloths, 0, 1.52, 0, { cast: false })
    const band = cloth('#b9666f', 6)
    if (lit) { band.emissive = new T.Color('#ff8f6a'); band.emissiveIntensity = 0.25 }
    for (const [y, r] of [[1.36, 0.251], [1.68, 0.168]]) put(new T.TorusGeometry(r, 0.009, 10, 80), band, 0, y, 0, { r: [Math.PI / 2, 0, 0], cast: false })
  })

const mushroom = (L, lit) =>
  stand(L, () => {
    const m = oak()
    lathe([[0.001, 0], [0.165, 0], [0.18, 0.015], [0.18, 0.035], [0.165, 0.05], [0.001, 0.05]], m, 0, 0.47, 0)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5
      cord([[Math.sin(a) * 0.165, 0.014, Math.cos(a) * 0.165], [Math.sin(a) * 0.11, 0.48, Math.cos(a) * 0.11]], 0.018, m, { seg: 4 })
    }
    const stem = glowing('#f2e6d2', '#ffb45e', lit ? 0.35 : 0.02, { roughness: 0.7 })
    lathe([[0.001, 0], [0.09, 0], [0.12, 0.05], [0.115, 0.12], [0.075, 0.28], [0.062, 0.5], [0.065, 0.86]], stem, 0, 0.52, 0)
    // a skirt under the cap, its gills, and the cap itself
    lathe([[0.066, 0.05], [0.09, 0.02], [0.1, -0.02], [0.092, -0.025], [0.066, 0.02]], stem, 0, 1.12, 0)
    const cap = glowing('#bd3532', '#ff5a30', lit ? 0.55 : 0.02, { roughness: 0.35, clearcoat: 0.5, side: T.DoubleSide })
    const P = [[0.262, 0], [0.272, 0.028], [0.258, 0.09], [0.215, 0.17], [0.145, 0.235], [0.07, 0.268], [0.001, 0.276]]
    lathe(P, cap, 0, 1.4, 0, { cast: false })
    const g = new T.RingGeometry(0.06, 0.262, 90, 1)
    put(g, glowing('#f0dfc4', '#ffc070', lit ? 0.9 : 0.02, { side: T.DoubleSide }), 0, 1.402, 0, { r: [-Math.PI / 2, 0, 0], cast: false })
    const dot = glowing('#fbf0dc', '#ffcf90', lit ? 0.6 : 0.02, { roughness: 0.6 })
    const curve = new T.SplineCurve(P.map((a) => new T.Vector2(...a)))
    for (const [v, n, r, off] of [[0.17, 9, 0.028, 0.1], [0.42, 7, 0.036, 0.45], [0.69, 5, 0.031, 0.1], [0.97, 1, 0.034, 0]])
      for (let i = 0; i < n; i++) {
        const [p, t] = [curve.getPointAt(v), curve.getTangentAt(v)]
        const a = ((i + off) / n) * TAU
        const o = put(new T.SphereGeometry(r * (0.85 + rnd() * 0.3), 24, 16), dot, Math.sin(a) * p.x, 1.4 + p.y, Math.cos(a) * p.x, { s: [1, 1, 0.3], cast: false })
        const normal = new T.Vector3(Math.sin(a) * t.y, -t.x, Math.cos(a) * t.y)
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal.normalize())
      }
  })

const brassLamp = (L, lit) =>
  stand(L, () => {
    const m = brass()
    part(0.17, 0, -0.03, () => trunk())
    cord([[0.17, 0.05, -0.03], [0.172, 0.7, -0.03], [0.17, 1.3, -0.03], [0.15, 1.58, -0.03], [0.09, 1.72, -0.02], [0.01, 1.74, 0], [0, 1.67, 0]], 0.0125, m, { seg: 90 })
    // the dome, open below, white inside
    const P = [[0.03, 0.2], [0.05, 0.195], [0.13, 0.15], [0.18, 0.07], [0.195, 0]]
    lathe(P, std('#cc9c50', { side: T.DoubleSide, metalness: 0.75, roughness: 0.3, emissive: '#ff9a3c', emissiveIntensity: lit ? 0.18 : 0 }), 0, 1.46, 0, { cast: false })
    lathe(P.map(([r, y]) => [Math.max(0.001, r - 0.012), y - 0.008]), glowing('#fff2d8', '#ffc06a', lit ? 1.4 : 0.05, { side: T.DoubleSide }), 0, 1.46, 0, { cast: false })
    put(new T.TorusGeometry(0.195, 0.006, 10, 80), m, 0, 1.46, 0, { r: [Math.PI / 2, 0, 0], cast: false })
    ball(0.045, glowing('#fff4dc', '#ffd58a', lit ? 2.4 : 0.1), 0, 1.475, 0, { cast: false })
    ball(0.02, m, 0, 1.665, 0, { cast: false })
  })

const lantern = (L, lit) =>
  stand(L, () => {
    const dark = std('#3b2f2c', { roughness: 0.5 })
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5
      cord([[0, 0.16, 0], [Math.sin(a) * 0.09, 0.07, Math.cos(a) * 0.09], [Math.sin(a) * 0.19, 0.012, Math.cos(a) * 0.19]], 0.0115, dark)
    }
    rod([0, 0.12, 0], [0, 1.32, 0], 0.0115, dark)
    const paper = glowing('#f6e8cc', '#ffbd6e', lit ? 0.85 : 0.04, { roughness: 0.95, side: T.DoubleSide })
    const [R, ribs] = [0.215, 13]
    const pts = []
    for (let i = 0; i <= 200; i++) {
      const v = 0.07 + (i / 200) * 0.86
      const pinch = Math.abs(Math.sin(v * ribs * Math.PI))
      pts.push([R * Math.sin(v * Math.PI) * (0.955 + 0.045 * pinch), -R * 0.95 * Math.cos(v * Math.PI)])
    }
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 80)
    put(g, paper, 0, 1.5, 0, { cast: false })
    for (let i = 1; i < ribs; i++) {
      const v = i / ribs
      if (v < 0.07 || v > 0.93) continue
      put(new T.TorusGeometry(R * Math.sin(v * Math.PI) * 0.958, 0.0024, 6, 80), std('#b98f5a', { emissive: '#a05a20', emissiveIntensity: lit ? 0.5 : 0 }), 0, 1.5 - R * 0.95 * Math.cos(v * Math.PI), 0, { r: [Math.PI / 2, 0, 0], cast: false })
    }
    for (const s of [-1, 1]) lathe([[0.001, -0.007], [0.052, -0.007], [0.054, 0], [0.052, 0.007], [0.001, 0.007]], dark, 0, 1.5 + s * R * 0.925, 0, { cast: false })
  })

const tiffany = (L, lit) =>
  stand(L, () => {
    const foot = std('#33594b', { roughness: 0.35, clearcoat: 0.5, metalness: 0.2 })
    lathe([[0.001, 0], [0.17, 0], [0.172, 0.018], [0.12, 0.04], [0.05, 0.075], [0.03, 0.14], [0.02, 0.3]], foot)
    lathe([[0.02, 0.28], [0.017, 0.5], [0.032, 0.62], [0.017, 0.74], [0.016, 1.3], [0.05, 1.36]], foot)
    const P = [[0.262, 0], [0.258, 0.03], [0.235, 0.1], [0.185, 0.175], [0.11, 0.235], [0.035, 0.262]]
    const map = texture(1024, 512, (g, w, h) => {
      const rows = [[0, 0.2, ['#b2475a', '#d27d86']], [0.2, 0.48, ['#2f7d7e', '#62a9a2', '#3f928c']], [0.48, 0.74, ['#d08f22', '#e8b24a']], [0.74, 1, ['#3f928c', '#b2475a']]]
      const n = 12
      g.fillStyle = '#241f22'
      g.fillRect(0, 0, w, h)
      for (const [r, [a, b, cs]] of rows.entries())
        for (let i = 0; i < n; i++) {
          const x = ((i + (r % 2) * 0.5) / n) * w
          for (const q of [x, x - w]) {
            const [y0, y1] = [h * (1 - b), h * (1 - a)]
            const c = new T.Color(cs[i % cs.length])
            const f = g.createRadialGradient(q + w / n / 2, (y0 + y1) / 2, 4, q + w / n / 2, (y0 + y1) / 2, w / n / 1.3)
            f.addColorStop(0, '#' + c.clone().lerp(new T.Color('#fff'), 0.3).getHexString())
            f.addColorStop(1, '#' + c.getHexString())
            g.fillStyle = f
            g.beginPath()
            g.roundRect(q + 4, y0 + 4, w / n - 8, y1 - y0 - 8, 18)
            g.fill()
          }
        }
    })
    const panes = new T.MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, side: T.DoubleSide, emissive: lit ? '#ffd9a0' : '#ffffff', emissiveMap: map, emissiveIntensity: lit ? 0.95 : 0.05 })
    put(new T.LatheGeometry(new T.SplineCurve(P.map((a) => new T.Vector2(...a))).getPoints(40), 72), panes, 0, 1.38, 0, { cast: false })
    lathe([[0.001, 0.03], [0.02, 0.028], [0.04, 0], [0.036, -0.006]], foot, 0, 1.645, 0, { cast: false })
    for (const [i, c] of ['#c9606c', '#3f928c', '#dba032'].entries())
      many(new T.SphereGeometry(0.0145, 16, 12), std(c, { roughness: 0.15, clearcoat: 1, emissive: c, emissiveIntensity: lit ? 0.35 : 0 }), 9, (k, o) => {
        const a = ((k * 3 + i) / 27) * TAU
        o.position.set(Math.cos(a) * 0.262, 1.372, Math.sin(a) * 0.262)
        o.scale.y = 1.35
      }, { cast: false })
  })

// ---- the side table: in front of the books, at the left ------------------------------------------
const cupShape = [[0.001, 0.004], [0.04, 0.004], [0.043, 0.0], [0.046, 0.008], [0.076, 0.05], [0.083, 0.1], [0.08, 0.104], [0.077, 0.1], [0.07, 0.055], [0.04, 0.018], [0.001, 0.016]]
export function cup(c, { x = 0, z = 0, s = 1, turn = 0, drink = '#9a5425', dots } = {}) {
  part(x, 0, z, () => {
    const m = china(c)
    lathe([[0.001, 0], [0.05, 0], [0.06, 0.006], [0.115, 0.02], [0.118, 0.025], [0.11, 0.025], [0.055, 0.013], [0.001, 0.012]], m)
    part(0, 0.013, 0, () => {
      lathe(cupShape, m)
      tube(Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.45; return [-0.07 - Math.cos(a) * 0.043, 0.058 + Math.sin(a) * 0.034, 0] }), 0.0085, m, { rad: 12 })
      put(new T.CircleGeometry(0.076, 40), std(drink, { roughness: 0.12, clearcoat: 1 }), 0, 0.087, 0, { r: [-Math.PI / 2, 0, 0] })
      put(new T.TorusGeometry(0.0815, 0.0028, 8, 60), std('#f4e3b8', { metalness: 0.3, roughness: 0.4 }), 0, 0.1015, 0, { r: [Math.PI / 2, 0, 0] })
      if (dots) many(new T.SphereGeometry(0.0085, 14, 10), china('#fbf3e4'), 9, (i, o) => {
        const a = (i / 9) * TAU
        o.position.set(Math.sin(a) * 0.0745, 0.056, Math.cos(a) * 0.0745)
        o.lookAt(0, 0.075, 0)
        o.scale.z = 0.35
      })
    })
  }, { s, r: [0, turn, 0] })
}
const biscuit = (r, x, y, z, turn) =>
  part(x, y, z, () => {
    const m = std('#d9a35e', { roughness: 0.95 })
    lathe([[0.001, 0], [r * 0.95, 0], [r, r * 0.1], [r * 0.94, r * 0.24], [0.001, r * 0.3]], m)
    many(new T.SphereGeometry(r * 0.16, 12, 8), std('#5b3320', { roughness: 0.6 }), 7, (i, o) => {
      const a = i * 2.4
      o.position.set(Math.cos(a) * r * 0.22 * Math.sqrt(i + 0.4), r * 0.29, Math.sin(a) * r * 0.22 * Math.sqrt(i + 0.4))
      o.scale.y = 0.6
    })
  }, { r: turn })

const tea = (L) =>
  sideTable(L, () => {
    cup('#7fb1d3', { x: -0.075, z: 0.125, s: 1.05, turn: 0.35, dots: true })
    const m = std('#d9d4cc', { metalness: 0.8, roughness: 0.25 })
    part(0.022, 0.028, 0.17, () => {
      cord([[-0.055, 0, 0.03], [0, 0.004, 0], [0.05, 0.007, -0.028]], 0.0035, m, { seg: 12 })
      ball(0.017, m, -0.063, 0.001, 0.034, { s: [1.3, 0.35, 0.9] })
    })
    biscuit(0.032, 0.012, 0.032, 0.095, [0.35, 0, -0.5])
  })

const cocoa = (L) =>
  sideTable(L, () => {
    part(-0.08, 0, 0.125, () => {
      const m = china('#c96f80')
      lathe([[0.001, 0], [0.058, 0], [0.069, 0.015], [0.073, 0.125], [0.068, 0.131], [0.063, 0.12]], m)
      put(new T.TorusGeometry(0.038, 0.0105, 14, 36), m, -0.077, 0.066, 0, { s: [0.95, 1.1, 1] })
      put(new T.TorusGeometry(0.0725, 0.004, 8, 60), china('#f5e6d4'), 0, 0.03, 0, { r: [Math.PI / 2, 0, 0] })
      // whipped cream in a swirl
      const cream = std('#fff6e6', { roughness: 0.65, sheen: 0.4 })
      tube(Array.from({ length: 70 }, (_, i) => { const t = i / 69; const a = t * TAU * 3.1; const r = 0.05 * (1 - t) ** 0.8; return [Math.cos(a) * r, 0.125 + t * 0.066, Math.sin(a) * r] }), 0.024, cream, { seg: 220, end: 0.007, rad: 14 })
      ball(0.055, cream, 0, 0.122, 0, { s: [1, 0.45, 1] })
      for (const [i, [a, r, y, c]] of [[0.5, 0.045, 0.158, '#f3b9c4'], [2.0, 0.047, 0.152, '#fffaf0'], [3.4, 0.046, 0.158, '#f3b9c4'], [4.9, 0.044, 0.156, '#fffaf0'], [1.3, 0.021, 0.186, '#fffaf0']].entries())
        put(new T.CapsuleGeometry(0.0115, 0.012, 8, 18), std(c, { roughness: 0.8, sheen: 0.4 }), Math.cos(a) * r, y, Math.sin(a) * r, { r: [i * 0.9, i, 0.6 + i] })
    }, { r: [0, 0.35, 0] })
  })

const teapot = (L) =>
  sideTable(L, () => {
    part(-0.055, 0, 0.12, () => {
      const m = china('#7f9f84')
      const pale = china('#e9efdf')
      lathe([[0.001, 0], [0.05, 0], [0.055, 0.008], [0.09, 0.04], [0.103, 0.08], [0.09, 0.125], [0.052, 0.15], [0.05, 0.156]], m)
      lathe([[0.054, 0], [0.056, 0.006], [0.045, 0.02], [0.02, 0.031], [0.001, 0.033]], m, 0, 0.153, 0)
      ball(0.0165, pale, 0, 0.2, 0)
      put(new T.TorusGeometry(0.053, 0.0045, 8, 50), pale, 0, 0.156, 0, { r: [Math.PI / 2, 0, 0] })
      tube([[0.075, 0.055, 0], [0.118, 0.07, 0], [0.135, 0.11, 0], [0.16, 0.142, 0]], 0.021, m, { end: 0.0125, rad: 16 })
      put(new T.TorusGeometry(0.0115, 0.0045, 8, 20), m, 0.161, 0.1435, 0, { r: [Math.PI / 2, 0.7, 0] })
      tube([[-0.082, 0.123, 0], [-0.13, 0.14, 0], [-0.155, 0.1, 0], [-0.135, 0.055, 0], [-0.092, 0.05, 0]], 0.0115, m, { rad: 12 })
      // a flower painted on its belly
      for (const [a, y] of [[-0.05, 0.08]])
        part(Math.sin(a) * 0.1, y, Math.cos(a) * 0.1, () => {
          for (let i = 0; i < 6; i++) ball(0.0135, pale, Math.cos((i / 6) * TAU) * 0.021, Math.sin((i / 6) * TAU) * 0.021, 0, { s: [1, 1, 0.3] })
          ball(0.0105, china('#dfae4c'), 0, 0, 0.003, { s: [1, 1, 0.4] })
        })
    }, { r: [0, 0.3, 0] })
  })

const tin = (L) =>
  sideTable(L, () => {
    part(-0.07, 0, 0.12, () => {
      const navy = std('#2f4470', { roughness: 0.35, clearcoat: 0.6, metalness: 0.25 })
      const gold = std('#d9ad58', { roughness: 0.3, metalness: 0.75 })
      lathe([[0.001, 0], [0.09, 0], [0.095, 0.004], [0.095, 0.086], [0.09, 0.09], [0.087, 0.086], [0.087, 0.02], [0.001, 0.018]], navy, 0, 0, 0, { sharp: true })
      for (const y of [0.009, 0.08]) put(new T.TorusGeometry(0.095, 0.004, 10, 70), gold, 0, y, 0, { r: [Math.PI / 2, 0, 0] })
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU
        ball(0.01, gold, Math.sin(a) * 0.095, 0.045, Math.cos(a) * 0.095, { s: [1, 1.4, 0.3], r: [0, a, 0] })
      }
      biscuit(0.036, -0.036, 0.078, 0.028, [0.35, 0, 0.2])
      biscuit(0.036, 0.034, 0.079, 0.036, [0.45, 1, -0.2])
      biscuit(0.035, 0.0, 0.082, -0.02, [0.2, 2, 0.1])
      // the lid leans on the back of its edge
      part(0.012, 0.13, -0.05, () => {
        lathe([[0.001, 0.03], [0.02, 0.03], [0.085, 0.026], [0.099, 0.018], [0.1, 0], [0.096, 0], [0.094, 0.014], [0.001, 0.02]], navy)
        put(new T.TorusGeometry(0.1, 0.0036, 10, 70), gold, 0, 0.002, 0, { r: [Math.PI / 2, 0, 0] })
        put(new T.TorusGeometry(0.058, 0.0032, 10, 60), gold, 0, 0.029, 0, { r: [Math.PI / 2, 0, 0] })
        ball(0.012, gold, 0, 0.036, 0)
      }, { r: [0.95, 0, 0.05] })
    })
  })

const candleJar = (L, lit) =>
  sideTable(L, () => {
    part(-0.07, 0, 0.125, () => {
      const wax = glowing('#f6e6c8', '#ffb765', lit ? 0.75 : 0.03, { roughness: 0.5 })
      // filled nearly to the brim, so that the flame stands above it
      lathe([[0.001, 0], [0.066, 0], [0.069, 0.006], [0.069, 0.104], [0.06, 0.107], [0.02, 0.103], [0.001, 0.103]], wax, 0, 0.012, 0)
      rod([0, 0.11, 0], [0.003, 0.142, 0], 0.003, ink('#4a3a30'))
      if (lit) {
        put(new T.SphereGeometry(0.0165, 18, 14), new T.MeshBasicMaterial({ color: FLAME }), 0.003, 0.17, 0, { s: [1, 1.9, 1], cast: false })
        glow(0, 0.17, 0.05, 0.42, 0.6)
      }
      lathe([[0.001, 0], [0.073, 0], [0.081, 0.01], [0.081, 0.142], [0.079, 0.15], [0.075, 0.142], [0.074, 0.014], [0.001, 0.01]], glass('#eaf3ee', 0.22), 0, 0, 0, { cast: false })
      put(new T.TorusGeometry(0.078, 0.0038, 10, 60), glass('#ffffff', 0.6), 0, 0.147, 0, { r: [Math.PI / 2, 0, 0], cast: false })
      // its label, and a ribbon with a bow
      const label = new T.CylinderGeometry(0.0822, 0.0822, 0.044, 30, 1, true, -0.5, 1.0)
      put(label, glowing('#f7ead2', '#ffcf90', lit ? 0.3 : 0, { side: T.DoubleSide, roughness: 0.9 }), 0, 0.045, 0)
      ball(0.0105, std('#b85c6a'), 0, 0.045, 0.083, { s: [1, 1, 0.25] })
      const band = std('#b85c6a', { roughness: 0.6, sheen: 0.5 })
      put(new T.TorusGeometry(0.0815, 0.0052, 10, 60), band, 0, 0.098, 0, { r: [Math.PI / 2, 0, 0] })
      for (const s of [-1, 1]) {
        ball(0.017, band, s * 0.02, 0.099, 0.086, { s: [1.15, 0.75, 0.4], r: [0, 0, s * 0.4] })
        cord([[0, 0.097, 0.088], [s * 0.012, 0.081, 0.091], [s * 0.017, 0.065, 0.089]], 0.0042, band, { seg: 10 })
      }
      ball(0.0075, band, 0, 0.099, 0.09)
    }, { r: [0, 0.2, 0] })
  })

// ---- on the floor by the chair -------------------------------------------------------------------
const floor = (L, make, turn = 0) => part(...L.floor, make, { r: [0, turn, 0] })

const stack = (L) =>
  floor(L, () => {
    const C = [3, 8, 2, 7, 10, 5, 4, 12]
    let y = 0
    let top = 0
    for (const [i, c] of C.entries()) {
      const h = [0.05, 0.044, 0.05, 0.038, 0.046, 0.042, 0.05, 0.036][i]
      top = 0.35 - i * 0.21 + (i % 3) * 0.17
      lying(0.285 - i * 0.008, h, 0.2 - i * 0.003, COVERS[c], ((i * 7) % 3 - 1) * 0.008, y + h / 2 + 0.002, 0, top)
      y += h + 0.001
      if (i === 5) part(0, y - 0.005, 0, () => strip([[0, 0.04], [0.0, 0.1], [-0.03, 0.115], [-0.075, 0.112]], 0.016, 0.003, std('#c0394b', { roughness: 0.5 }), { x: 0.05 }), { r: [0, top, 0] })
    }
    // her glasses
    part(0, y + 0.012, 0.0, () => {
      const m = std('#5a3d2b', { roughness: 0.35, clearcoat: 0.6 })
      for (const s of [-1, 1]) {
        put(new T.TorusGeometry(0.03, 0.0045, 10, 36), m, s * 0.038, 0.012, 0.05, { r: [-0.6, 0, 0] })
        put(new T.CircleGeometry(0.029, 30), glass('#dfeaf0', 0.3), s * 0.038, 0.012, 0.05, { r: [-0.6, 0, 0], cast: false })
        cord([[s * 0.068, 0.02, 0.045], [s * 0.066, 0.01, -0.02], [s * 0.05, -0.004, -0.075]], 0.0035, m, { seg: 12 })
      }
      cord([[-0.01, 0.02, 0.045], [0, 0.024, 0.043], [0.01, 0.02, 0.045]], 0.0035, m, { seg: 8 })
    }, { r: [0, top + 0.15, 0] })
  })

const slippers = (L) =>
  floor(L, () => {
    const m = cloth('#d98f98', 2.4)
    const white = wool('#fff7ec')
    for (const s of [-1, 1])
      part(s * 0.098, 0, s * 0.018, () => {
        const sole = (a) => 0.142 / (Math.abs(Math.sin(a)) ** 2.6 + Math.abs(Math.cos(a) * 1.82) ** 2.6) ** (1 / 2.6)
        put(inflated(sole, 0.055, { round: 0.3 }), std('#b97c74', { roughness: 0.9 }), 0, 0.026, 0, { r: [-Math.PI / 2, 0, 0] })
        put(inflated((a) => sole(a) * 0.86, 0.05, { round: 0.4 }), white, 0, 0.044, 0, { r: [-Math.PI / 2, 0, 0] })
        // the round toe
        ball(0.0855, m, 0, 0.047, 0.057, { s: [0.94, 0.8, 1.12] })
        // fluff round the opening
        fluff(420, (i) => {
          const a = (i / 420) * TAU * 6
          const [x, z] = [Math.cos(a) * 0.066, -0.052 + Math.sin(a) * 0.066]
          const y = 0.064 + 0.045 * Math.max(0, (z + 0.035) / 0.055)
          return [[x, y, z], [Math.cos(a) * 1.0, 1.0, Math.sin(a) * 0.8]]
        }, 0.034, 0.0058, white, ['#ffffff', '#fff6ea', '#f6eadb'], 0.6)
        ball(0.024, white, 0, 0.116, 0.085)
        fluff(150, (i) => { const [y, a] = [1 - ((i + 0.5) / 150) * 1.4, i * 2.4]; const r = Math.sqrt(Math.max(0, 1 - y * y)); const d = [Math.cos(a) * r, y, Math.sin(a) * r]; return [[d[0] * 0.02, 0.116 + d[1] * 0.02, 0.085 + d[2] * 0.02], d] }, 0.016, 0.0045, white, ['#ffffff', '#fff3e4'], 0.4)
      }, { r: [0, s * 0.14, 0] })
  }, L.tall ? 0.75 : -0.75)

/** The sewing box: a round wicker box with a padded lid, a pincushion and a ribbon. */
const sewing = (L) =>
  floor(L, () => {
    const [cane, dark] = [std('#b5823f', { roughness: 0.75 }), std('#8f6230', { roughness: 0.75 })]
    const rows = 9
    const R = (v) => 0.178 + 0.02 * Math.sin(v * Math.PI)
    lathe([[0.001, 0.004], [0.165, 0.004], [0.185, 0.1], [0.17, 0.2]], std('#8f6a3a', { roughness: 1 }))
    for (let i = 0; i < rows; i++) {
      const y = 0.014 + (i / (rows - 1)) * 0.18
      const n = 24
      tube(Array.from({ length: 144 }, (_, k) => { const a = (k / 144) * TAU; const r = R(i / (rows - 1)) + 0.0075 * Math.cos((a * n) / 2 + i * Math.PI); return [Math.sin(a) * r, y, Math.cos(a) * r] }), 0.0118, i === 4 ? dark : cane, { closed: true, seg: 288, rad: 8 })
    }
    many(new T.CapsuleGeometry(0.0085, 0.18, 4, 8), dark, 24, (i, o) => { const a = ((i + 0.5) / 24) * TAU * 1; o.position.set(Math.sin(a) * 0.187, 0.1, Math.cos(a) * 0.187) })
    // the lid
    const linen = cloth('#ead9c0', 3, { draw: (g, w) => {
      g.fillStyle = '#efe6d2'
      g.fillRect(0, 0, w, w)
      g.fillStyle = 'rgba(74,116,92,.5)'
      for (let k = 0; k < 13; k++) { g.fillRect((k / 13) * w, 0, w / 26, w); g.fillRect(0, (k / 13) * w, w, w / 26) }
          } })
    put(inflated(() => 0.19, 0.1, { round: 0.4, back: 0.15 }), linen, 0, 0.215, 0, { r: [-Math.PI / 2, 0, 0] })
    for (const [y, r] of [[0.205, 0.2], [0.222, 0.199]]) tube(Array.from({ length: 120 }, (_, k) => { const a = (k / 120) * TAU; const q = r + 0.004 * Math.cos(a * 30 + y * 900); return [Math.sin(a) * q, y, Math.cos(a) * q] }), 0.0115, cane, { closed: true, seg: 300, rad: 8 })
    // the pincushion with its pins
    part(-0.045, 0.262, 0.025, () => {
      const red = cloth('#b8434e', 2)
      const g = new T.SphereGeometry(0.062, 48, 30)
      const P = g.attributes.position
      for (let i = 0; i < P.count; i++) {
        const a = Math.atan2(P.getZ(i), P.getX(i))
        const k = 1 - 0.09 * Math.abs(Math.sin(a * 3)) ** 0.5 * (1 - Math.abs(P.getY(i) / 0.062) ** 3) ** 0 - 0.09
        P.setXYZ(i, P.getX(i) * (k + 0.12), P.getY(i) * 0.68, P.getZ(i) * (k + 0.12))
      }
      g.computeVertexNormals()
      put(g, red, 0, 0.03, 0)
      ball(0.017, cloth('#5f8a5c', 1), 0, 0.071, 0, { s: [1.2, 0.5, 1.2] })
      for (const [i, [a, t, c]] of [[0.4, 0.6, '#f3d25e'], [1.5, 0.75, '#ffffff'], [2.7, 0.55, '#7fb1d3'], [4.0, 0.7, '#f3d25e'], [5.2, 0.6, '#ffffff']].entries()) {
        const d = [Math.cos(a) * t, 0.8, Math.sin(a) * t]
        rod([d[0] * 0.05, 0.05, d[2] * 0.05], [d[0] * 0.088, 0.1 + i * 0.002, d[2] * 0.088], 0.0016, std('#c9ccd0', { metalness: 0.9, roughness: 0.3 }))
        ball(0.0078, std(c, { roughness: 0.25, clearcoat: 1 }), d[0] * 0.09, 0.103 + i * 0.002, d[2] * 0.09)
      }
    })
    // a reel of thread beside it
    part(0.075, 0.262, 0.03, () => {
      for (const y of [0, 0.058]) lathe([[0.001, 0], [0.026, 0], [0.028, 0.004], [0.026, 0.009], [0.001, 0.009]], oak(), 0, y, 0)
      lathe([[0.018, 0.007], [0.0235, 0.02], [0.0235, 0.046], [0.018, 0.06]], std('#3f6f9f', { roughness: 0.7 }))
    }, { r: [0.1, 0, -0.1] })
    // the ribbon that closes it
    const band = std('#c0727c', { roughness: 0.45, sheen: 0.8, sheenColor: new T.Color('#ffe0e0') })
    part(0, 0.17, 0.2, () => {
      for (const s of [-1, 1]) {
        put(new T.TorusGeometry(0.03, 0.01, 12, 30), band, s * 0.036, 0.005, 0.006, { s: [1.15, 0.72, 0.9], r: [0, s * 0.35, s * 0.3] })
        strip([[0, 0.012], [-0.035, 0.02], [-0.085, 0.014], [-0.12, 0.018]], 0.02, 0.005, band, { x: 0 }).rotation.z = s * 0.28
      }
      ball(0.0155, band, 0, 0.002, 0.014)
    })
    ball(0.012, brass(), 0, 0.21, 0.205)
  }, 0.12)

const pouf = (L) =>
  floor(L, () => {
    const m = cloth('#3f7f80', 4)
    const n = 12
    const g = new T.SphereGeometry(1, 144, 60)
    const P = g.attributes.position
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)]
      const a = Math.atan2(z, x)
      const h = Math.hypot(x, z)
      const seamed = 1 - 0.055 * (1 - Math.abs(Math.sin((a * n) / 2)) ** 0.45) * h
      const r = 0.215 * h ** 0.62 * seamed
      const top = Math.sign(y) * Math.abs(y) ** 0.8 * 0.15 * (1 - 0.2 * Math.max(0, 1 - h * 3.4) * (y > 0 ? 1 : 0))
      P.setXYZ(i, Math.cos(a) * r, 0.146 + top, Math.sin(a) * r)
    }
    g.computeVertexNormals()
    put(g, m)
    const thread = cloth('#5f9d9c', 2)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      tube(Array.from({ length: 16 }, (_, k) => { const y = -0.8 + (k / 15) * 1.77; const h = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(y)) ** 2)); const r = 0.215 * h ** 0.62 * (1 - 0.055 * h); return [Math.cos(a) * r, 0.146 + Math.sign(y) * Math.abs(y) ** 0.8 * 0.15 * (1 - 0.2 * Math.max(0, 1 - h * 3.4) * (y > 0 ? 1 : 0)) + 0.001, Math.sin(a) * r] }), 0.0042, thread, { rad: 7 })
    }
    ball(0.03, thread, 0, 0.272, 0, { s: [1, 0.4, 1] })
  })

export const STANDING = {
  'rocking-chair': rocking, 'wingback-chair': wingback, beanbag, 'little-sofa': sofa, 'hanging-egg-chair': egg,
  'floor-lamp': floorLamp, 'mushroom-lamp': mushroom, 'brass-lamp': brassLamp, 'paper-lantern': lantern, 'tiffany-lamp': tiffany,
  'cup-of-tea': tea, 'hot-cocoa': cocoa, teapot, 'biscuit-tin': tin, 'candle-jar': candleJar,
  'book-stack': stack, 'fluffy-slippers': slippers, 'sewing-box': sewing, 'floor-cushion': pouf,
}
