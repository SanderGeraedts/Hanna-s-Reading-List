// The crocheted macaron with its faces (T-0303, D-0164), as measured light without a colour, like the
// blanket. Two models of the same toy: `card` for the label, as Hanna approved it, and `stand` for the
// cake stand, where a macaron is 28 to 48 px wide: thicker stitches, a higher middle, a larger face.
// `node scripts/render-blanket.mjs macaron` renders it; src/lib/macaron/paintMacaron.ts colours it.
import * as T from 'three'
import { emptyArt, resample } from '../../src/lib/blanket/yarnArt.ts'
import { light, measure, sheet } from './render.js'
import { Geo, V, fibre, reseed, yarn } from './yarn.js'

const PI = Math.PI
const TURN = 6.2832

/**
 * `gap` half the height of the middle, `dome` the height of a half; `rows` rounds of stitches per half,
 * each `wide` and of yarn `R` thick; `braid` the edge, `fill` the middle with its `lines`. `tilt` = from how
 * far above it is seen (rad), `view` = units across the picture of `px` spots. The face: `at` = how far up
 * the half it sits (0 the edge, 1 the top), `apart` between nose and eye, `thread` of the curved eyes.
 */
const MODELS = {
  card: {
    gap: 1.12, dome: 2.85, rows: 6, wide: 1.02, R: 0.225,
    braid: { wide: 0.92, R: 0.235, up: 0.18 },
    fill: { wide: 0.98, R: 0.235, lines: [-0.5, 0.5], high: 0.5 },
    tilt: 0.42, view: 11.6, px: 448,
    lift: 0.46, at: 0.3, apart: 1.5, eye: 0.34, eyeR: 0.11, thread: 0.115, lashes: true,
    smile: { wide: 0.42, R: 0.1, y: -0.42, deep: 0.62 },
    cheek: { x: 2.55, y: -0.75, r: 0.4, R: 0.1 },
    moon: { at: 0.74, turn: 0.75, size: 0.72, R: 0.135 },
    glasses: { rx: 0.88, ry: 0.84, R: 0.105 },
    behind: { y: -0.22, wide: 0.52, high: 0.5, R: 0.115 },
    closed: { wide: 0.72, high: 1 },
  },
  stand: {
    gap: 1.42, dome: 2.45, rows: 4, wide: 1.62, R: 0.36,
    braid: { wide: 1.45, R: 0.36, up: 0.42 },
    fill: { wide: 1.6, R: 0.36, lines: [-0.55, 0.55], high: 0.62 },
    tilt: 0.28, view: 11.4, px: 216,
    lift: 0.78, at: 0.38, apart: 1.62, eye: 0.6, eyeR: 0.22, thread: 0.27, lashes: false,
    smile: { wide: 0.6, R: 0.22, y: -0.45, deep: 1.15 },
    cheek: { x: 2.95, y: -0.95, r: 0.55, R: 0.2 },
    moon: { at: 0.66, turn: 0.95, size: 1.1, R: 0.26 },
    glasses: { rx: 1.3, ry: 1.2, R: 0.15 },
    behind: { y: -0.26, wide: 0.6, high: 0.62, R: 0.17 },
    closed: { wide: 0.72 * 1.35 * 0.8, high: 1.75 },
  },
}

let seed = 5
const j = (a) => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return (seed / 4294967296 - 0.5) * 2 * a
}

function build(M) {
  seed = 5
  /** Radius and height of a half, from its edge (0) to its top (1). */
  const dome = (s) => {
    const t = Math.max(0, Math.min(1, s)) * (PI / 2)
    return [4.85 * Math.pow(Math.cos(t), 0.72) + 0.001, M.gap + M.dome * Math.pow(Math.sin(t), 1.05)]
  }
  const under = (s) => {
    const [r, y] = dome(s)
    return [r, -y]
  }

  /** Rounds of V stitches with a loop over each round. */
  const half = (profile) => {
    const side = profile(1)[1] > 0 ? 1 : -1
    const { rows, R, wide } = M
    const G = new Geo()
    const at = (s, a, h) => {
      const [r, y] = profile(s)
      const [r2, y2] = profile(Math.min(1, s + 0.02))
      const [r1, y1] = profile(Math.max(0, s - 0.02))
      const l = (Math.hypot(y2 - y1, r2 - r1) || 1) * side
      const q = Math.max(0, r + ((y2 - y1) / l) * h)
      return V(Math.sin(a) * q, y - ((r2 - r1) / l) * h, Math.cos(a) * q)
    }
    const H = R / 0.225
    const e = 1 / rows
    for (let i = 0; i < rows; i++) {
      const s = (i + 0.55) / rows
      const n = Math.max(6, Math.round((TURN * profile(s)[0]) / wide))
      const da = TURN / n
      for (let k = 0; k < n; k++) {
        const a = (k + i * 0.63) * da + j(0.02)
        for (const m of [-1, 1])
          yarn(G, [at(s - e * 0.6, a + m * da * 0.04, -0.12 * H), at(s - e * 0.3 + j(0.02), a + m * da * 0.17, 0.16 * H), at(s + e * 0.12 + j(0.02), a + m * da * 0.33, 0.24 * H), at(s + e * 0.42, a + m * da * 0.4, 0.06 * H)], R)
        yarn(G, [at(s + e * 0.36, a - da * 0.62, -0.02), at(s + e * 0.42, a - da * 0.25, 0.2 * H), at(s + e * 0.42, a + da * 0.25, 0.2 * H), at(s + e * 0.36, a + da * 0.62, -0.02)], R * 0.88)
      }
    }
    return G.build()
  }

  const middle = () => {
    const G = new Geo()
    const { wide, R, lines, high } = M.fill
    const n = Math.round((TURN * 4.72) / wide)
    const da = TURN / n
    for (const y of lines)
      for (let k = 0; k < n; k++) {
        const a = k * da + y
        const at = (u, v, h) => V(Math.sin(a + u * da) * (4.72 + h), y + v, Math.cos(a + u * da) * (4.72 + h))
        for (const m of [-1, 1]) yarn(G, [at(m * 0.04, -high, -0.12), at(m * 0.18, -high * 0.45, 0.14), at(m * 0.34, high * 0.3, 0.2), at(m * 0.42, high * 0.85, 0.02)], R)
        yarn(G, [at(-0.6, high * 0.8, -0.04), at(-0.22, high * 0.9, 0.16), at(0.22, high * 0.9, 0.16), at(0.6, high * 0.8, -0.04)], R * 0.85)
      }
    return G.build()
  }

  const edge = (side) => {
    const G = new Geo()
    const { wide, R, up } = M.braid
    const r = 4.98
    const n = Math.round((TURN * r) / wide)
    const da = TURN / n
    const q = R / 0.235
    for (let k = 0; k < n; k++) {
      const at = (u, v, h) => V(Math.sin((k + u) * da) * (r + h), side * (M.gap + up + v), Math.cos((k + u) * da) * (r + h))
      for (const m of [-1, 1]) yarn(G, [at(-0.25, m * 0.02, -0.12), at(0.12, m * 0.17 * q + j(0.02), 0.12), at(0.55, m * 0.3 * q + j(0.02), 0.2), at(0.95, m * 0.25 * q, 0.1), at(1.25, m * 0.04, -0.1)], R)
    }
    return G.build()
  }

  // what is behind the stitches, so that no light shines through
  const core = (profile) => ({
    g: new T.LatheGeometry(
      Array.from({ length: 30 }, (_, i) => {
        const [r, y] = profile(i / 29)
        return new T.Vector2(Math.max(0, r * 0.97 - 0.08), y * 0.97)
      }),
      60,
    ),
  })
  const toy = {
    halves: [half(dome), half(under), edge(1), edge(-1)],
    middle: middle(),
    cores: [core(dome), core(under)],
    inside: { g: new T.CylinderGeometry(4.6, 4.6, M.gap * 2, 60) },
  }

  /** A place on the upper half: `u` to the right and `v` up from the middle of the face, `h` above the stitches. */
  const on = (u, v, h = M.lift, at = M.at, turn = 0) => {
    const s = Math.max(0, Math.min(0.97, at + v / 6))
    const [r, y] = dome(s)
    const [r2, y2] = dome(s + 0.02)
    const [r1, y1] = dome(Math.max(0, s - 0.02))
    const l = Math.hypot(y2 - y1, r1 - r2) || 1
    const q = r + ((y2 - y1) / l) * h
    const a = turn + u / Math.max(1.2, r)
    return V(Math.sin(a) * q, y + ((r1 - r2) / l) * h, Math.cos(a) * q)
  }
  const line = (G, p, R, h) => yarn(G, p.map(([u, v]) => on(u, v, h)), R, { plies: 3 })
  const arc = (cx, cy, rx, ry, from, to, n = 14) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
    })
  const disc = (G, cx, cy, r, R, tall = 1) => {
    const n = r > R ? 44 : 20
    const p = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / 16) * TURN
      const q = Math.max(0.02, ((r - R * 0.6) * i) / n)
      return [cx + Math.cos(a) * q, cy + Math.sin(a) * q * tall]
    })
    line(G, p, R)
  }
  const both = (draw) => [-1, 1].forEach((m) => draw(m, m * M.apart))
  const k = M.eye / 0.34
  const face = (draw) => {
    const G = new Geo()
    draw(G)
    return G
  }
  const smile = (G) => line(G, arc(0, M.smile.y, M.smile.wide, M.smile.wide * M.smile.deep, PI * 1.08, PI * 1.92), M.smile.R)

  const open = face((G) => {
    both((_, x) => disc(G, x, 0.02, M.eye, M.eyeR, 1.12))
    smile(G)
  })
  const shine = face((G) => both((_, x) => line(G, [[x + 0.04, 0.22 * k], [x + 0.09 * k, 0.18 * k], [x + 0.18 * k, 0.1 * k]], M.eyeR * 0.72, M.lift + M.eyeR * 1.9)))
  const happy = face((G) => {
    both((_, x) => line(G, arc(x, -0.22 * k, 0.52 * Math.min(k, 1.5), 0.5 * Math.min(k, 1.6), PI * 0.98, PI * 0.02), M.thread))
    smile(G)
  })
  const behind = face((G) => {
    both((_, x) => line(G, arc(x, M.behind.y, M.behind.wide, M.behind.high, PI * 0.98, PI * 0.02), M.behind.R))
    smile(G)
  })
  const closed = face((G) => {
    both((m, x) => {
      const low = (t) => 0.12 + 0.42 * t * t - 0.3
      line(G, Array.from({ length: 13 }, (_, i) => i / 6 - 1).map((t) => [x + t * M.closed.wide, low(t) * M.closed.high]), M.thread)
      if (M.lashes) for (const t of [-0.75, 0, 0.75]) yarn(G, [on(x + t * 0.72, low(t), M.lift - 0.04), on(x + t * 0.98, low(t) - 0.36, M.lift - 0.06)], 0.075, { plies: 3 })
    })
    smile(G)
  })
  const moon = face((G) => {
    const { at, turn, size, R } = M.moon
    const [c, s] = [Math.cos(0.45), Math.sin(0.45)]
    for (let q = 0; q < 5; q++) {
      const f = q / 4
      const p = []
      for (let i = 0; i <= 26; i++) {
        const a = 0.8 + (i / 26) * (TURN - 1.6)
        const t = (i / 26) * 2 - 1
        const [ox, oy] = [Math.cos(a), Math.sin(a)]
        const x = (ox + (0.62 - 0.95 * (1 - t * t) - ox) * f) * size
        const y = (oy + (oy * 0.96 - oy) * f) * size
        p.push(on(x * c - y * s, x * s + y * c, M.lift + 0.12 * Math.sin(f * 3.14), at, turn))
      }
      yarn(G, p, R, { plies: 3 })
    }
  })
  const cheeks = face((G) => both((m) => disc(G, m * M.cheek.x, M.cheek.y, M.cheek.r, M.cheek.R)))
  const glasses = face((G) => {
    const { rx, ry, R } = M.glasses
    both((_, x) => line(G, arc(x, 0.03, rx, ry, 0.2, TURN + 0.2, 30), R, M.lift + 0.14))
    line(G, arc(0, 0.02, M.apart - rx + 0.05, 0.3, PI * 0.95, PI * 0.05, 8), R * 0.95, M.lift + 0.16)
  })
  const pieces = { open: [open, shine], happy: [happy], behind: [behind], closed: [closed, moon], cheeks: [cheeks], glasses: [glasses] }
  return { toy, pieces: Object.fromEntries(Object.entries(pieces).map(([n, gs]) => [n, gs.map((G) => G.build())])) }
}

const [ODD, EVEN] = [[1, 0, 0], [0, 1, 0]]
const UNSEEN = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })
let bumps
const paints = new Map()
/** As in render.js, but seen from both sides: the ends of a face's yarn show their insides. */
function paint(pass, rgb) {
  const key = pass + rgb
  if (!paints.has(key)) {
    const color = new T.Color().setRGB(...rgb)
    const side = T.DoubleSide
    paints.set(key, [
      pass === 'where' ? new T.MeshBasicMaterial({ color, side }) : new T.MeshStandardMaterial({ color: pass === 'gloss' ? '#000' : color, roughness: 0.93, bumpMap: bumps, bumpScale: 4, side }),
      new T.LineBasicMaterial({ color, transparent: true, opacity: pass === 'gloss' ? 0 : 0.2 }),
    ])
  }
  return paints.get(key)
}

/** The macaron (`what` = 'macaron') or one of its pieces; `over` = a piece on it that only throws its shadow. */
function scene(pass, M, { toy, pieces }, what, over) {
  const sc = new T.Scene()
  const g = new T.Group()
  g.rotation.x = M.tilt
  sc.add(g)
  const add = (geo, rgb, dim = 1) => {
    const [solid, hairs] = paint(pass, pass === 'where' ? [1, 1, 1] : rgb.map((v) => v * dim))
    const m = new T.Mesh(geo.g, solid)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    if (hairs.opacity && geo.f) g.add(new T.LineSegments(geo.f, hairs))
  }
  const unseen = (geometry) => {
    const m = new T.Mesh(geometry, UNSEEN)
    m.castShadow = true
    g.add(m)
    return m
  }
  if (what === 'macaron') {
    for (const s of toy.halves) add(s, ODD)
    add(toy.middle, EVEN)
    for (const c of toy.cores) add(c, ODD, 0.62)
    add(toy.inside, EVEN, 0.72)
  } else pieces[what].forEach((q, i) => add(q, i ? EVEN : ODD))
  if (over) for (const q of pieces[over]) unseen(q.g)
  // it stands on something: no light from below
  const floor = unseen(new T.CircleGeometry(30, 40))
  floor.rotation.x = -PI / 2
  floor.position.y = -(M.gap + M.dome + 0.25)
  return sc
}

/** Only the part with something in it, and where it was. */
function cut(a, shows) {
  let [x0, y0, x1, y1] = [a.w, a.h, 0, 0]
  for (let y = 0, p = 0; y < a.h; y++)
    for (let x = 0; x < a.w; x++, p++)
      if (shows(p)) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x + 1)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y + 1)
      }
  const out = emptyArt(x1 - x0, y1 - y0)
  for (let y = 0; y < out.h; y++) for (const k of ['light', 'odd', 'cover']) out[k].set(a[k].subarray((y0 + y) * a.w + x0, (y0 + y) * a.w + x1), y * out.w)
  return { art: out, at: [x0, y0] }
}

/** The light goes on a little beside the yarn: the picture's compression would otherwise mix its edge with black. */
function spread(a) {
  const { w, h, light: l } = a
  const has = Uint8Array.from(a.cover, (c) => (c ? 1 : 0))
  let [sum, n] = [0, 0]
  for (let p = 0; p < l.length; p++) if (has[p]) [sum, n] = [sum + l[p], n + 1]
  for (let step = 0; step < 6; step++) {
    const now = []
    for (let y = 0, p = 0; y < h; y++)
      for (let x = 0; x < w; x++, p++) {
        if (has[p]) continue
        let [s, m] = [0, 0]
        for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) if (has[v * w + u]) [s, m] = [s + l[v * w + u], m + 1]
        if (m) now.push([p, s / m])
      }
    for (const [p, v] of now) [l[p], has[p]] = [Math.round(v), 1]
  }
  for (let p = 0; p < l.length; p++) if (!has[p]) l[p] = sum / n
}

function artwork(name, quality) {
  const M = MODELS[name]
  const { px, view } = M
  reseed(7)
  bumps ??= fibre()
  reseed(7)
  const model = build(M)
  const seen = (pass, what, over) => light(scene(pass, M, model, what, over), px, view)
  const plain = seen('light', 'macaron')
  const all = {}
  const off = {}
  for (const what of ['macaron', ...Object.keys(model.pieces)]) {
    const whole = measure(what === 'macaron' ? plain : seen('light', what), seen('gloss', what), seen('where', what), px)
    for (let i = 0; i < px; i++) if (whole.cover[i] || whole.cover[(px - 1) * px + i] || whole.cover[i * px] || whole.cover[i * px + px - 1]) throw new Error(`${name} ${what} does not fit in its picture`)
    const { art, at } = cut(whole, (p) => whole.cover[p])
    spread(art)
    all[what] = art
    off[what] = at
    if (what === 'macaron') continue
    // the shade it throws on the macaron
    const under = seen('light', 'macaron', what)
    const shade = emptyArt(px, px)
    shade.cover.fill(255)
    shade.odd.fill(255)
    for (let p = 0, i = 0; p < px * px; p++, i += 4) {
      const lit = plain[i] + plain[i + 1]
      shade.light[p] = lit > 0.002 ? Math.round(255 * Math.min(1, (under[i] + under[i + 1]) / lit)) : 255
    }
    const s = cut(shade, (p) => shade.light[p] < 246)
    all[`${what}-shade`] = s.art
    off[`${what}-shade`] = s.at
  }
  const { at, light: lit, where } = sheet(all, quality)
  return { files: { [`macaron-${name}-light`]: lit, [`macaron-${name}-where`]: where }, table: { side: px, at, off }, bare: all.macaron }
}

/** The bare macaron small, as plain numbers for the test that the plain one is as light: it can't open a WebP. */
async function sampleOf(art, [x, y], side, px) {
  const step = side / px
  const whole = emptyArt(side, side)
  for (let r = 0; r < art.h; r++) for (const k of ['light', 'odd', 'cover']) whole[k].set(art[k].subarray(r * art.w, (r + 1) * art.w), (y + r) * side + x)
  const a = await resample(whole, { x: 0, y: 0, w: step * px, h: step * px }, px, px)
  let bytes = ''
  for (const k of ['light', 'odd', 'cover']) for (const v of a[k]) bytes += String.fromCharCode(v)
  return btoa(bytes)
}

/** Two pairs of pictures, and where each piece lies in them and on the macaron. */
export async function macaronArtwork(quality) {
  const [stand, card] = [artwork('stand', quality.stand), artwork('card', quality.card)]
  const sample = { px: 72, stand: await sampleOf(stand.bare, stand.table.off.macaron, stand.table.side, 72), card: await sampleOf(card.bare, card.table.off.macaron, card.table.side, 72) }
  return { sample, files: { ...stand.files, ...card.files }, table: { stand: stand.table, card: card.table } }
}
