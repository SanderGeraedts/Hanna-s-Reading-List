// Cushions, the blankets in their crate, and the rugs.
import { T, TAU, ball, box, braid, brass, cloth, cord, darkAlong, flower, fluff, fringe, heart, inflated, ink, knit, many, part, pillow, pillowShape, piping, polygon, put, rnd, seam, star, std, strip, texture, tube, wool } from './kit.js'
import { onRug } from './own.js'

// ---- on the bed, right of the sage pillow, leaning against the back -------------------------------
const onBed = (make) => part(-0.6, 0.735, -0.735, make, { r: [-0.3, 0.05, 0.08] })

const heartCushion = () =>
  onBed(() => {
    const out = heart(0.21)
    put(inflated(out, 0.2, { round: 0.55 }), cloth('#c25a6c', 3), 0, -0.01, 0)
    piping(out, 0.0085, cloth('#9c3f52', 8), 0, -0.01, 0)
  })

const striped = () =>
  onBed(() => {
    const m = cloth('#cfd6c0', 3, { draw: (g, w, h) => {
      g.fillStyle = '#eee3cd'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#72917a'
      for (let i = 0; i < 6; i++) g.fillRect(((i + 0.25) / 6) * w, 0, w / 12, h)
      g.fillStyle = '#b8c7ae'
      for (let i = 0; i < 6; i++) for (const q of [0.14, 0.84]) g.fillRect(((i + q) / 6) * w, 0, w / 90, h)
    } })
    pillow(0.4, 0.38, 0.19, m, 0, 0, 0)
    piping(seam(0.395, 0.375), 0.0075, cloth('#5f7d68', 8), 0, 0, 0)
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fringe([x * 0.183, y * 0.172, 0], [x * 0.192, y * 0.172, 0], 9, 0.045, wool('#5f7d68'), { r: 0.0035, out: [x * 1.1, 0, 0], sway: 0.6 })
  })

/** A sleeping cat's face, 0.2 to each side; also on the wall (`walls.js`). */
export function catFace(coat, { deep = 0.2, y = 0 } = {}) {
  const grey = coat ?? cloth('#838c9b', 3)
  const r = (a) => 0.19 * (1 + 0.03 * Math.cos(2 * a))
  const pink = cloth('#dd949a', 2)
  part(0, y, 0, () => {
    for (const s of [-1, 1])
      part(s * 0.118, 0.142, -0.005, () => {
        const ear = polygon(3, 0.108, 5)
        put(inflated(ear, 0.075, { round: 0.45 }), grey)
        put(inflated((a) => ear(a) * 0.56, 0.03, { round: 0.45 }), pink, 0, -0.004, 0.028)
      }, { r: [0, 0, -s * 0.36] })
    put(inflated(r, deep, { round: 0.42 }), grey, 0, -0.01, 0)
    const z = (x, q) => (deep / 2) * Math.pow(Math.max(0, 1 - ((x / 0.196) ** 2 + (q / 0.185) ** 2)), 0.42) + 0.0015
    const thread = ink('#35303a')
    const line = (pts, t = 0.0062) => {
      const P = pts.map(([x, q]) => [x, q - 0.01, z(x, q)])
      tube(P, t, thread, { seg: 24, rad: 8 })
      for (const e of [P[0], P.at(-1)]) ball(t, thread, ...e)
    }
    for (const s of [-1, 1]) {
      line([[s * 0.047, 0.026], [s * 0.062, 0.006], [s * 0.088, 0.004], [s * 0.106, 0.022]])
      for (const q of [0, 1]) line([[s * 0.108, -0.038 - q * 0.026], [s * 0.135, -0.036 - q * 0.031], [s * 0.16, -0.032 - q * 0.036]], 0.0036)
      line([[0, -0.05], [s * 0.012, -0.071], [s * 0.032, -0.071], [s * 0.044, -0.054]], 0.0052)
      const cheek = put(inflated(() => 0.021, 0.008), pink, s * 0.108, -0.02, z(0.108, -0.01) - 0.001)
      cheek.rotation.y = s * 0.75
    }
    ball(0.0185, std('#d2707c', { roughness: 0.6 }), 0, -0.045, z(0, -0.035) + 0.002, { s: [1.25, 0.82, 0.6] })
    for (const x of [-0.036, 0, 0.036]) line([[x, 0.163], [x * 0.92, 0.112]], 0.0075)
  })
}
const catCushion = () => onBed(() => catFace(undefined, { y: -0.02 }))

/** Where a pillow's front is, at `u`, `v` from 0 to 1. */
const front = (w, h, d, e = 0.42, pinch = 0.35) => (u, v) => {
  const [px, py] = [u * 2 - 1, v * 2 - 1]
  const s = (x) => Math.abs(x) ** (1 / e)
  const Z = Math.sqrt(Math.max(0, 1 - s(px) ** 2 - s(py) ** 2))
  const q = Math.max(Math.abs(px), Math.abs(py))
  return [((px * w) / 2) * (1 - 0.06 * (1 - Math.abs(py))), ((py * h) / 2) * (1 - 0.06 * (1 - Math.abs(px))), ((Z * d) / 2) * (1 - pinch * q ** 6)]
}
const knitted = () =>
  onBed(() => {
    const m = wool('#cf6f58')
    const [w, h, d] = [0.39, 0.375, 0.2]
    put(pillowShape(w * 0.99, h * 0.99, d * 0.97), m)
    const f = front(w, h, d)
    const at = (u, v) => f(0.055 + u * 0.89, 0.055 + v * 0.89)
    knit(at, 21, 26, m, { fat: 0.62 })
    // thick cables: two strands that turn round each other
    for (const c of [0.22, 0.5, 0.78])
      for (const s of [0, Math.PI]) {
        const pts = Array.from({ length: 80 }, (_, i) => {
          const v = 0.03 + (i / 79) * 0.94
          const [x, y, z] = at(c + Math.sin(v * 17 + s) * 0.052, v)
          return [x, y, z + 0.0125 + 0.0075 * Math.cos(v * 17 + s)]
        })
        tube(pts, 0.0132, m, { seg: 200, rad: 12 })
      }
  })

const starCushion = () =>
  onBed(() => {
    const out = star(0.222, 0.56, 5, 13)
    put(inflated(out, 0.21, { round: 0.6 }), cloth('#c8902c', 3), 0, -0.012, 0)
    piping(out, 0.008, cloth('#a3701a', 8), 0, -0.012, 0)
  })

// ---- a folded blanket in a low oak crate, one end over its front ----------------------------------
function crate(L, make) {
  const [x, y, z, turn] = L.blanket
  part(x, y, z, () => {
    const m = darkAlong()
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(0.5, 0.074, 0.02, m, 0, 0.05 + i * 0.088, s * 0.15, 0.008)
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(0.02, 0.074, 0.28, m, s * 0.24, 0.05 + i * 0.088, 0, 0.008)
    for (const s of [-1, 1]) for (const q of [-1, 1]) box(0.03, 0.26, 0.03, m, s * 0.222, 0.138, q * 0.126, 0.008)
    make()
  }, { r: [0, turn, 0] })
}
const PILE = 0.265
const OVER = [[PILE + 0.015, -0.1], [PILE + 0.05, 0.0], [PILE + 0.045, 0.1], [PILE + 0.015, 0.158], [PILE - 0.045, 0.182], [PILE - 0.12, 0.18], [PILE - 0.19, 0.184]]
const HEAP = [[0.17, -0.128], [PILE + 0.015, -0.118], [PILE + 0.04, -0.06], [PILE + 0.045, 0.02], [PILE + 0.035, 0.09], [PILE + 0.005, 0.125], [0.19, 0.128]]
/** Points on such a path, `w` wide, from its end (v 0) up to the back. */
const upon = (path, w, off = 0) => {
  const c = new T.CatmullRomCurve3(path.map(([y, z]) => new T.Vector3(0, y, z)))
  return (u, v) => {
    const k = Math.min(1, Math.max(0, 1 - v))
    const [p, t] = [c.getPointAt(k), c.getTangentAt(k)]
    return [(u - 0.5) * w, p.y + t.z * off, p.z - t.y * off]
  }
}
/** The folds of the pile, seen at its ends. */
const pile = (m) => {
  for (const [i, y] of [0.185, 0.23, 0.272].entries()) box(0.442 + (i % 2) * 0.006, 0.049, 0.252, m, 0, y, 0, 0.0235)
}

const patchwork = (L) =>
  crate(L, () => {
    const C = ['#a94f5f', '#6f9070', '#cf9630', '#5d8bb3']
    const draw = (cols, rows, off) => (g, w, h) => {
      const [a, b] = [w / cols, h / rows]
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          g.fillStyle = C[(x + y * 3 + off) % 4]
          g.fillRect(x * a, y * b, a, b)
          const q = g.createRadialGradient((x + 0.5) * a, (y + 0.5) * b, 0, (x + 0.5) * a, (y + 0.5) * b, a * 0.72)
          q.addColorStop(0, 'rgba(255,255,255,.14)')
          q.addColorStop(0.6, 'rgba(255,255,255,0)')
          q.addColorStop(1, 'rgba(60,25,30,.42)')
          g.fillStyle = q
          g.fillRect(x * a, y * b, a, b)
          g.setLineDash([9, 7])
          g.strokeStyle = 'rgba(255,248,235,.9)'
          g.lineWidth = 3
          g.strokeRect(x * a + 9, y * b + 9, a - 18, b - 18)
        }
    }
    const puffed = (cols, rows, off) => {
      const m = cloth('#d9b8a0', 1, { draw: draw(cols, rows, off) })
      m.bumpMap = texture(512, 512, (g, w, h) => {
        const [a, b] = [w / cols, h / rows]
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            const q = g.createRadialGradient((x + 0.5) * a, (y + 0.5) * b, 0, (x + 0.5) * a, (y + 0.5) * b, a * 0.7)
            q.addColorStop(0, '#fff')
            q.addColorStop(1, '#000')
            g.fillStyle = q
            g.fillRect(x * a, y * b, a, b)
          }
      }, false)
      m.bumpScale = 9
      return m
    }
    pile(puffed(5, 1, 1))
    strip(HEAP, 0.445, 0.03, puffed(5, 4, 2))
    strip(OVER, 0.36, 0.036, puffed(4, 4, 0), { wave: 0.006 })
  })

const chunky = (L) =>
  crate(L, () => {
    const m = wool('#efe2c8')
    pile(m)
    strip(HEAP, 0.43, 0.02, m)
    knit(upon(HEAP, 0.44, 0.012), 8, 8, m, { fat: 0.86 })
    strip(OVER.map(([y, z]) => [y + 0.014, z + 0.012]), 0.325, 0.02, m)
    knit(upon(OVER.map(([y, z]) => [y + 0.014, z + 0.012]), 0.345, 0.012), 6, 9, m, { fat: 0.88 })
    fringe([-0.16, 0.092, 0.204], [0.16, 0.092, 0.204], 15, 0.062, m, { r: 0.0068 })
  })

const tartan = (L) =>
  crate(L, () => {
    const plaid = (nx, ny) => cloth('#a8343a', 2.4, { draw: (g, w, h) => {
      g.fillStyle = '#a82f36'
      g.fillRect(0, 0, w, h)
      const [a, b] = [w / nx, h / ny]
      const both = (c, at, wide) => {
        g.fillStyle = c
        for (let i = 0; i < nx; i++) g.fillRect((i + at) * a, 0, wide * a, h)
        for (let i = 0; i < ny; i++) g.fillRect(0, (i + at) * b, w, wide * b)
      }
      both('rgba(28,74,52,.62)', 0.08, 0.36)
      both('rgba(120,20,26,.4)', 0.62, 0.2)
      both('rgba(250,238,210,.92)', 0.24, 0.045)
      both('rgba(232,190,90,.75)', 0.7, 0.035)
    } })
    pile(plaid(5, 0.5))
    strip(HEAP, 0.445, 0.028, plaid(4, 3.4))
    strip(OVER, 0.355, 0.034, plaid(3, 3.4), { wave: 0.006 })
    fringe([-0.168, 0.078, 0.188], [0.168, 0.078, 0.188], 34, 0.045, wool('#8f2a31'), { r: 0.0036 })
  })

const fleece = (L) =>
  crate(L, () => {
    const m = wool('#a58cc4')
    const C = ['#ab93c9', '#9c82bd', '#b7a2d2']
    pile(m)
    strip(HEAP, 0.43, 0.03, m)
    const satin = std('#c3a9dc', { roughness: 0.28, sheen: 0.6, clearcoat: 0.35 })
    const tuft = (path, w, n, from, to = 1) => {
      const at = upon(path, w, 0.012)
      fluff(n, () => {
        const [u, v] = [0.02 + rnd() * 0.96, from + rnd() * (to - from)]
        const [p, q, s] = [at(u, v), at(u + 0.01, v), at(u, Math.min(1, v + 0.01))].map((a) => new T.Vector3(...a))
        return [p, q.sub(p).cross(s.sub(p)).normalize()]
      }, 0.03, 0.0066, m, C, 0.55)
    }
    tuft(HEAP, 0.43, 2300, 0.2, 0.85)
    strip(OVER, 0.35, 0.032, m, { wave: 0.004 })
    tuft(OVER.map(([y, z]) => [y + 0.008, z + 0.006]), 0.35, 2600, 0.14)
    strip([[0.13, 0.192], [0.1, 0.194], [0.072, 0.193]], 0.362, 0.036, satin, { e: 0.6 })
  })

const starry = (L) =>
  crate(L, () => {
    const m = cloth('#2f3f74', 2.6)
    pile(m)
    strip(HEAP, 0.445, 0.03, m)
    strip(OVER, 0.36, 0.036, m, { wave: 0.004 })
    strip([[0.092, 0.187], [0.075, 0.188]], 0.366, 0.042, cloth('#d9a93f', 3), { e: 0.6 })
    const gold = std('#e6b23c', { roughness: 0.75, sheen: 0.4 })
    const shape = inflated(star(0.03, 0.56, 5, 12), 0.022, { n: 60, m: 8 })
    const small = inflated(star(0.018, 0.56, 5, 12), 0.016, { n: 50, m: 6 })
    const stick = (path, w, off, list) => {
      const at = upon(path, w, off)
      for (const [u, v, big, r] of list) {
        const [p, q, s] = [at(u, v), at(u + 0.01, v), at(u, v + 0.01)].map((a) => new T.Vector3(...a))
        const o = put(big ? shape : small, gold, ...p.toArray())
        const [x, y] = [q.sub(p).normalize(), s.sub(p).normalize()]
        o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
        o.rotateZ(r)
      }
    }
    stick(OVER, 0.36, 0.019, [[0.2, 0.18, 1, 0.2], [0.52, 0.31, 1, -0.2], [0.82, 0.17, 1, 0.1], [0.36, 0.47, 0, 0.4], [0.17, 0.42, 0, 0], [0.83, 0.42, 0, 0.3], [0.66, 0.1, 0, 0], [0.4, 0.12, 0, 0.5], [0.66, 0.55, 1, 0.3], [0.25, 0.66, 1, 0.1], [0.8, 0.74, 0, 0]])
    stick(HEAP, 0.44, 0.016, [[0.05, 0.4, 0, 0.2], [0.95, 0.36, 0, 0], [0.95, 0.6, 0, 0.4], [0.05, 0.62, 0, 0]])
  })

// ---- rugs ---------------------------------------------------------------------------------------
/** A round or oval ring to plait along, lying on the floor. */
const ring = (a, b, y) => {
  const c = new T.EllipseCurve(0, 0, a, b)
  return { getPointAt: (t, p) => { const q = c.getPointAt(t); return p.set(q.x, y, q.y) }, getTangentAt: (t, p) => { const q = c.getTangentAt(t); return p.set(q.x, 0, q.y) }, getLength: () => c.getLength() }
}

const ragRug = (L) =>
  onRug(L, () => {
    const m = wool('#ffffff')
    const C = { deep: ['#8f2f45', '#a03a50', '#7f283d'], blush: ['#cf8088', '#c4707a', '#d9959a'], sage: ['#6d8a6c', '#5f7d62', '#7f9a7a'], cream: ['#e6d3b0', '#dcc69e', '#ecdcbc'] }
    const wide = 0.079
    for (const [i, k] of ['deep', 'blush', 'deep', 'sage', 'blush', 'cream', 'deep', 'blush', 'sage', 'deep'].entries()) {
      const r = 0.785 - i * wide
      if (r < 0.03) break
      braid(ring(r, r, 0.022), Math.max(6, Math.round((r * TAU) / 0.08)), wide * 1.08, m, () => C[k][Math.floor(rnd() * 3)])
    }
    const n = 46
    many(new T.TorusGeometry(0.034, 0.0125, 8, 18), m, n, (i, o) => {
      const a = (i / n) * TAU
      o.position.set(Math.cos(a) * 0.832, 0.014, Math.sin(a) * 0.832)
      o.rotation.x = -Math.PI / 2
      return C.blush[i % 3]
    })
    put(new T.CylinderGeometry(0.78, 0.78, 0.012, 80), wool('#b56a72'), 0, 0.007, 0)
  })

const sheepskin = (L) =>
  onRug(L, () => {
    // a soft hide: long body, four legs, a neck
    const out = (a) => 0.84 * (0.7 + 0.055 * Math.cos(2 * a) + 0.17 * Math.max(0, Math.cos(4 * (a - 0.62))) ** 1.5 * Number(Math.abs(Math.sin(a)) > 0.2) + 0.2 * Math.max(0, Math.cos(a)) ** 7 + 0.07 * Math.max(0, -Math.cos(a)) ** 14)
    const flat = 0.72
    const m = wool('#efe4cf')
    put(inflated(out, 0.05), m, 0, 0.012, 0, { r: [-Math.PI / 2, 0, 0], s: [1, flat, 1] })
    const n = 5200
    fluff(n, (i) => {
      const a = i * 2.39996
      const t = Math.sqrt((i + 0.5) / n)
      const r = out(a) * t * 0.99
      return [[Math.cos(a) * r, 0.012 + 0.024 * Math.sqrt(Math.max(0, 1 - t * t)), -Math.sin(a) * r * flat], [Math.cos(a) * (0.35 + t * 1.3), 1 - t * 0.55, -Math.sin(a) * (0.35 + t * 1.3)]]
    }, 0.072, 0.0145, m, ['#f6eddb', '#efe3cc', '#fbf5e8', '#e9dabf'], 0.5)
  })

const runner = (L) =>
  onRug(L, () => {
    const [w, d] = [1.52, 0.84]
    const m = cloth('#cfd8cf', 7, { draw: (g, W, H) => {
      const plan = [[0, '#2f6f73', 3], [3, '#ecdfc6', 1], [4, '#2f6f73', 1], [5, '#ecdfc6', 3], [8, '#6fa3a0', 2], [10, '#ecdfc6', 1], [11, '#2f6f73', 3], [14, '#ecdfc6', 1], [15, '#6fa3a0', 2], [17, '#ecdfc6', 3], [20, '#2f6f73', 1], [21, '#ecdfc6', 1], [22, '#2f6f73', 3]]
      for (const [a, c, n] of plan) { g.fillStyle = c; g.fillRect((a / 25) * W, 0, (n / 25) * W + 1, H) }
      g.fillStyle = 'rgba(30,40,40,.16)'
      for (let i = 0; i < 100; i++) g.fillRect((i / 100) * W, 0, 1.6, H)
      // little diamonds along the broad cream bands
      g.fillStyle = '#c96f4a'
      for (const c of [6.5, 18.5]) for (let i = 0; i < 9; i++) { const [x, y] = [(c / 25) * W, ((i + 0.5) / 9) * H]; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 15, y); g.lineTo(x, y + 17); g.lineTo(x - 15, y); g.fill() }
    } })
    m.bumpScale = 2.4
    const g = pillowShape(w, d, 0.05, { e: 0.14, pinch: 0.1, seg: 120 })
    put(g, m, 0, 0.018, 0, { r: [-Math.PI / 2, 0, 0] })
    const yarn = wool('#ecdfc6')
    const teal = wool('#2f6f73')
    for (const s of [-1, 1])
      for (let i = 0; i < 13; i++) {
        const z = (i / 12 - 0.5) * (d - 0.07)
        const y = i % 2 ? yarn : teal
        ball(0.0135, y, s * (w / 2 + 0.008), 0.018, z)
        many(new T.CapsuleGeometry(0.0045, 0.062, 4, 8), y, 11, (k, o) => {
          const a = (k / 10 - 0.5) * 0.62
          o.position.set(s * (w / 2 + 0.044 * Math.cos(a) + 0.008), 0.012 + (k % 2) * 0.006, z + Math.sin(a) * 0.044)
          o.rotation.set(0, -s * a, Math.PI / 2)
          o.rotation.order = 'YXZ'
        })
      }
  })

const flowerRug = (L) =>
  onRug(L, () => {
    const out = (a) => 0.79 + 0.055 * Math.abs(Math.cos(a * 8)) ** 0.75
    const sage = cloth('#7c9a7b', 14)
    put(inflated(out, 0.06, { n: 320, round: 0.18, back: 0.3 }), sage, 0, 0.004, 0, { r: [-Math.PI / 2, 0, 0] })
    piping((a) => out(a) * 0.945, 0.0075, cloth('#e9dfc6', 9), 0, 0.027, 0, { r: [-Math.PI / 2, 0, 0] })
    const bloom = (x, z, r, c, mid, turn) =>
      part(x, 0.03, z, () => {
        const petal = inflated((a) => 0.5 * (1 + 0.12 * Math.cos(a)), 0.34, { n: 40, m: 8 })
        const m = cloth(c, 1.4)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU
          put(petal, m, Math.cos(a) * r * 0.56, 0, Math.sin(a) * r * 0.56, { r: [-Math.PI / 2, 0, -a], s: [r * 0.86, r * 0.72, r * 0.4] })
        }
        ball(r * 0.27, cloth(mid, 1), 0, r * 0.05, 0, { s: [1, 0.55, 1] })
      }, { r: [0, turn, 0] })
    const leafy = (x, z, turn) => put(inflated((a) => 0.062 * (1 + 0.55 * Math.cos(2 * a)), 0.018), cloth('#4f7354', 1), x, 0.033, z, { r: [-Math.PI / 2, 0, turn] })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3
      bloom(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.165, ['#cc7f8a', '#f0e4cc', '#c65f56'][i % 3], ['#e0a83c', '#cf8f2a', '#f0d9a0'][i % 3], i)
      leafy(Math.cos(a + 0.52) * 0.53, Math.sin(a + 0.52) * 0.53, -a - 0.52)
      leafy(Math.cos(a + 0.52) * 0.33, Math.sin(a + 0.52) * 0.33, -a - 0.52)
    }
    bloom(0, 0, 0.215, '#b04c62', '#e6b04a', 0.2)
  })

const braided = (L) =>
  onRug(L, () => {
    const m = wool('#ffffff')
    const C = { honey: ['#c98a3a', '#d69a4a', '#bb7c2e'], brown: ['#6f4526', '#7d5130', '#623b1f'], sand: ['#dcc094', '#d3b482', '#e6cda6'] }
    const wide = 0.077
    for (const [i, k] of ['brown', 'honey', 'honey', 'sand', 'brown', 'honey', 'sand', 'brown'].entries()) {
      const [a, b] = [0.81 - i * wide, 0.58 - i * wide * 0.96]
      if (b < 0.02) break
      const r = ring(a, Math.max(0.03, b), 0.022)
      braid(r, Math.max(8, Math.round(r.getLength() / 0.08)), wide * 1.08, m, (_, s) => C[k][s > 0 ? 0 : 1 + Math.floor(rnd() * 2)])
    }
    put(inflated((a) => 1 / Math.hypot(Math.cos(a) / 0.8, Math.sin(a) / 0.57), 0.016), wool('#8a5a30'), 0, 0.006, 0, { r: [-Math.PI / 2, 0, 0] })
  })

export const SOFT = {
  'heart-cushion': heartCushion, 'striped-cushion': striped, 'cat-cushion': catCushion, 'knitted-cushion': knitted, 'star-cushion': starCushion,
  'patchwork-quilt': patchwork, 'chunky-knit-throw': chunky, 'tartan-blanket': tartan, 'fleece-blanket': fleece, 'starry-blanket': starry,
  'round-rag-rug': ragRug, 'sheepskin-rug': sheepskin, 'striped-runner': runner, 'flower-rug': flowerRug, 'braided-rug': braided,
}
export { brass, cord, flower }
