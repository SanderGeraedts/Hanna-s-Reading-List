// The yarn of the Night page's sheep quilt (T-0302): a dense square, the twelve month pictures and the
// sheep, from the UX designer's trial (docs/task-notes/T-0302.md). Rendered as measured light by the
// blanket's own render.js, in the same units: a square with its cream edge is SIDE wide.
import * as T from 'three'
import { emptyArt, resample } from '../../src/lib/blanket/yarnArt.ts'
import { LARGE, ghost, light, measure, measureSquare, shape, sheet } from './render.js'
import { Geo, SIDE, V, chain, coil, joins, motif, reseed, ringEdge, rot, stitch, yarn } from './yarn.js'

const TURN = 6.2832

/** A ring of dense stitches, without the open clusters of the blanket. */
function solid(r) {
  const G = new Geo()
  const n = Math.max(3, Math.round((2 * ringEdge(r)) / 0.6))
  const [a, b] = [ringEdge(r - 1), ringEdge(r)]
  for (let q = 0; q < 4; q++)
    for (let i = 0; i < n; i++) {
      const f = ((i + 0.5) / n) * 2 - 1
      stitch(G, V(f * (a - 0.02), a - 0.12), V(f * (b - 0.1), b - 0.02), q, 0.125)
    }
  if (r === 5) for (let q = 0; q < 4; q++) chain(G, [rot(V(b, b), q), rot(V(-b, b), q)], 0.5, 0.13, 0.16)
  return [G.build()]
}

const geo = (draw) => {
  const G = new Geo()
  draw(G)
  return G.build()
}
/** A loop round (0, 0), `x` and `y` wide, with eight curls of wool. */
const curls = (x, y, z, curl) => Array.from({ length: 27 }, (_, i) => {
  const a = (i / 26) * TURN
  const w = 1 + curl * Math.cos(a * 8)
  return V(Math.cos(a) * x * w, Math.sin(a) * y * w, z)
})
const woolLoop = (G, k, R = 0.09) => {
  const s = 1 - k * 0.3
  yarn(G, curls(0.5 * s, 0.36 * s, 0.36 + k * 0.1, 0.09), R)
}
const body = () =>
  geo((G) => {
    for (const k of [0, 1, 2]) woolLoop(G, k)
    yarn(G, [V(-0.2, 0, 0.6), V(0, 0.03, 0.63), V(0.2, 0, 0.6)], 0.1)
  })
const face = () =>
  geo((G) => {
    yarn(G, [V(0.44, 0.17, 0.5), V(0.58, 0.08, 0.58), V(0.66, -0.08, 0.52)], 0.095)
    yarn(G, [V(0.5, 0.2, 0.5), V(0.38, 0.27, 0.5)], 0.05)
    for (const x of [-0.22, 0.2]) yarn(G, [V(x, -0.3, 0.4), V(x, -0.6, 0.4)], 0.06)
  })
/** All round a rare sheep, just outside its wool. */
const edge = () => geo((G) => yarn(G, curls(0.655, 0.515, 0.24, 0.07), 0.125))
/** Pyjamas: the outer and inner loop in one colour, the middle one in the other. */
const stripes = () => [
  geo((G) => {
    woolLoop(G, 0)
    woolLoop(G, 2)
  }),
  geo((G) => woolLoop(G, 1, 0.1)),
]
const points = (x, y, out, inn, z) => Array.from({ length: 11 }, (_, i) => {
  const a = (i / 10) * TURN + 1.5708
  const r = i % 2 ? inn : out
  return V(Math.cos(a) * r + x, Math.sin(a) * r + y, z)
})
const goldStar = () =>
  geo((G) => {
    yarn(G, points(-0.04, 0, 0.33, 0.14, 0.74), 0.075)
    coil(G, 0.1, 0.06, 0.76)
  })

/** Loops inside each other in the form of `f`, smaller towards (0, `cy`) and a little higher. */
function loops(G, f, sizes, R, cy = 0) {
  for (const s of sizes) yarn(G, Array.from({ length: 35 }, (_, i) => {
    const [x, y] = f((i / 34) * TURN)
    return V(x * s, (y - cy) * s + cy, 0.36 + (1 - s) * 0.25)
  }), R)
}
const FOUR = [1, 0.74, 0.48, 0.24]
const v = (list) => list.map(([x, y, z]) => V(x, y, z))

/** The pictures the blanket has no shape for, each in its colour parts. */
const PICTURES = {
  heart: () => [
    geo((G) => {
      const at = (t) => [1.05 * Math.sin(t) ** 3, 0.88 * Math.cos(t) - 0.36 * Math.cos(2 * t) - 0.14 * Math.cos(3 * t) - 0.05 * Math.cos(4 * t)]
      for (const s of [1, 0.76, 0.52, 0.28]) yarn(G, Array.from({ length: 31 }, (_, i) => {
        const [x, y] = at((i / 30) * TURN + 3.1416)
        return V(x * s, y * s, 0.36 + (1 - s) * 0.25)
      }), 0.12)
    }),
  ],
  tulip: () => [
    geo((G) => {
      for (const x of [-1, 1])
        for (const s of [1, 0.6, 0.25]) yarn(G, v([[x * 0.12, -0.1, 0.4], [x * 0.62 * s, 0.05, 0.42], [x * 0.74 * s, 0.55, 0.44], [x * 0.68 * s, 1.12 - 0.3 * (1 - s), 0.4], [x * 0.3 * s, 0.6, 0.5], [x * 0.1, 0.1, 0.46]]), 0.115)
      loops(G, (t) => [Math.sin(t) * 0.36, 0.5 + Math.cos(t) * 0.62], [1, 0.55, 0.2], 0.115, 0.45)
    }),
    geo((G) => {
      chain(G, [V(0, -1.25, 0.1), V(0, -0.15, 0.1)], 0.25, 0.1, 0.2)
      for (const s of [1, 0.45]) yarn(G, v([[0.05, -1.15, 0.34], [0.45, -0.95 - 0.1 * s, 0.4], [0.85, -0.35, 0.4], [0.45, -0.62 + 0.1 * s, 0.44], [0.05, -1.0, 0.36]]), 0.1)
    }),
  ],
  drop: () => [
    geo((G) => loops(G, (t) => {
      const y = Math.cos(t)
      return [Math.sin(t) * 0.88 * (y > 0 ? (1 - y * 0.98) ** 0.75 : 1), y > 0 ? y * 1.35 - 0.3 : y * 0.85 - 0.3]
    }, FOUR, 0.125, -0.35)),
    geo((G) => yarn(G, v([[-0.42, -0.1, 0.7], [-0.5, -0.42, 0.72], [-0.34, -0.72, 0.7]]), 0.095)),
  ],
  berry: () => [
    geo((G) => loops(G, (t) => [Math.sin(t) * (0.98 - 0.384 * Math.max(0, -Math.cos(t)) ** 1.2), Math.cos(t) * (Math.cos(t) > 0 ? 0.62 : 1.15) + 0.05], FOUR, 0.125, 0.1)),
    geo((G) => {
      for (let i = 0; i < 5; i++) {
        const a = 1.5708 + (i - 2) * 0.62
        for (const q of [-1, 1]) yarn(G, v([[0, 0.62, 0.6], [Math.cos(a + q * 0.18) * 0.42, 0.6 + Math.sin(a + q * 0.18) * 0.3, 0.66], [Math.cos(a) * 0.85, 0.34 + Math.sin(a) * 0.62, 0.56]]), 0.095)
      }
    }),
    geo((G) => {
      for (const [x, y] of [[-0.45, 0.2], [0.45, 0.2], [0, -0.02], [-0.3, -0.36], [0.3, -0.36], [0, -0.7]]) yarn(G, [V(x, y + 0.09, 0.72), V(x + 0.01, y - 0.09, 0.74)], 0.07)
    }),
  ],
  shell: () => [
    geo((G) => {
      for (let i = 0; i < 9; i++) {
        const a = 1.5708 + (i - 4) * 0.27
        const r = 1.75 - 0.07 * Math.abs(i - 4)
        const at = (k, z) => V(Math.cos(a) * r * k, -0.95 + Math.sin(a) * r * k, z)
        yarn(G, [V(0, -0.95, 0.4), at(0.5, 0.52), at(0.86, 0.5), at(1, 0.36)], 0.17)
      }
    }),
    geo((G) => {
      for (const q of [0.52, 0.86]) yarn(G, Array.from({ length: 17 }, (_, i) => {
        const a = 1.5708 + (i / 16 - 0.5) * 2.2
        return V(Math.cos(a) * 1.7 * q, -0.95 + Math.sin(a) * 1.7 * q, 0.66)
      }), 0.06)
      yarn(G, v([[-0.36, -0.98, 0.44], [0, -1.06, 0.5], [0.36, -0.98, 0.44]]), 0.13)
    }),
  ],
  apple: () => [
    geo((G) => loops(G, (t) => {
      const [x, y] = [Math.sin(t), Math.cos(t)]
      const dip = (1 - Math.abs(x)) ** 2
      return [x * (1.02 - 0.12 * Math.max(0, -y)), y * 0.9 - 0.22 - 0.26 * Math.max(0, y) * dip + (y < 0 ? 0.12 * dip : 0)]
    }, FOUR, 0.125, -0.25)),
    geo((G) => {
      yarn(G, v([[0, 0.38, 0.55], [0.04, 0.75, 0.5], [0.1, 1.0, 0.45]]), 0.085)
      for (const s of [1, 0.4]) yarn(G, v([[0.1, 0.72, 0.5], [0.4, 1.0 + 0.06 * s, 0.52], [0.92, 1.04, 0.45], [0.55, 0.72 + 0.1 * (1 - s), 0.52], [0.12, 0.7, 0.48]]), 0.095)
    }),
  ],
  pumpkin: () => [
    geo((G) => {
      for (const x of [-1, 1, -0.62, 0.62, -0.24, 0.24]) yarn(G, Array.from({ length: 11 }, (_, i) => {
        const t = (i / 10) * 2 - 1
        return V(x * Math.sqrt(Math.max(0.05, 1 - t * t * 0.85)), t * 0.78 - 0.12, 0.36 + (1 - Math.abs(x)) * 0.3 + 0.1 * (1 - t * t))
      }), 0.19)
    }),
    geo((G) => yarn(G, v([[0, 0.55, 0.6], [0.02, 0.85, 0.62], [0.16, 1.08, 0.5]]), 0.13)),
  ],
  fir: () => [
    geo((G) => {
      for (const [y, w, h] of [[-1.0, 1.05, 0.8], [-0.35, 0.8, 0.7], [0.25, 0.55, 0.68]])
        for (let i = 0; i < 4; i++) {
          const f = i / 4
          const ww = w * (1 - f * 0.8)
          yarn(G, v([[-ww, y + f * h - 0.06, 0.46 + y * 0.05], [0, y + f * h + 0.05, 0.6 + y * 0.05], [ww, y + f * h - 0.06, 0.46 + y * 0.05]]), 0.115)
        }
    }),
    geo((G) => yarn(G, points(0, 1.08, 0.36, 0.15, 0.66), 0.09)),
    geo((G) => yarn(G, [V(0, -1.05, 0.3), V(0, -1.42, 0.3)], 0.17)),
  ],
}

/** The sheep's three tilts. */
const TILTS = [-5, 0, 5]
const SHEEP = 1.06
const PICTURE_BOX = 0.36
const SHEEP_BOX = 0.24

/**
 * Every piece the painter lays on a square, in up to two yarns each. `under` lies on it and gives it its
 * shadow; `shade` = all that throws a shadow on what is below, for the first piece of a figure.
 */
function pieces() {
  reseed(7)
  const out = {}
  const put = (name, geos, more) => (out[name] = { geos, at: V(0, 0, 0), scale: 1, turn: 0, ...more })
  const picture = (name, geos, scale) => put(name, geos, { scale, shade: geos, box: PICTURE_BOX })
  for (const k of ['winter', 'spring', 'summer', 'autumn']) picture(k, motif(k), 0.88)
  const made = Object.fromEntries(Object.entries(PICTURES).map(([k, make]) => [k, make()]))
  for (const [k, scale] of [['heart', 1.2], ['tulip', 1.1], ['drop', 1.1], ['shell', 1.1], ['apple', 1.1], ['pumpkin', 1.2]]) picture(k, made[k], scale)
  // three yarns: the third one is a piece of its own, the seeds on the strawberry and the trunk under the tree
  const [red, leaves, seeds] = made.berry
  const [needles, star, trunk] = made.fir
  put('berry', [red, leaves], { scale: 1.1, box: PICTURE_BOX, under: [seeds], shade: [red, leaves] })
  put('seeds', [seeds], { scale: 1.1, box: PICTURE_BOX })
  put('trunk', [trunk], { scale: 1.1, box: PICTURE_BOX, under: [needles], shade: made.fir })
  put('fir', [needles, star], { scale: 1.1, box: PICTURE_BOX })

  const [wool, head, round, gold] = [body(), face(), edge(), goldStar()]
  const striped = stripes()
  const sheep = { scale: SHEEP, box: SHEEP_BOX }
  TILTS.forEach((tilt, i) => put(`sheep${i}`, [wool, head], { ...sheep, turn: (tilt * Math.PI) / 180, shade: [wool, head] }))
  put('edge', [round], { ...sheep, under: [wool, head], shade: [round, wool, head] })
  put('stripes', striped, { ...sheep, under: [head] })
  put('head', [head], sheep)
  put('star', [gold], { ...sheep, shade: [gold], on: 0.6 })
  return out
}

/** How much darker it gets under a figure, on something flat at the height of the yarn: a smooth picture, a sixth of the size. */
function shadeOf(o, px, view) {
  const ground = (casts) => {
    const sc = new T.Scene()
    const flat = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#fff', roughness: 0.93 }))
    flat.position.z = o.on ?? 0.12
    flat.receiveShadow = true
    sc.add(flat)
    if (casts) for (const g of o.shade) sc.add(ghost(g, o))
    return light(sc, px, view)
  }
  const [under, plain] = [ground(true), ground(false)]
  const many = 6
  const q = px / many
  const out = emptyArt(q, q)
  out.cover.fill(255)
  for (let y = 0; y < q; y++)
    for (let x = 0; x < q; x++) {
      let [a, b] = [0, 0]
      for (let w = 0; w < many; w++)
        for (let u = 0; u < many; u++) {
          const i = ((y * many + w) * px + x * many + u) * 4
          a += under[i] + under[i + 1] + under[i + 2]
          b += plain[i] + plain[i + 1] + plain[i + 2]
        }
      out.light[y * q + x] = Math.round(255 * Math.min(1, a / b))
    }
  return out
}

/** Spots per square: a third of what is rendered. */
const SMALLER = 3
const RIM = 48
const PAD = 12

export async function nightArtwork(quality) {
  reseed(7)
  const set = { rings: [1, 2, 3, 4, 5].map(solid), joins: joins(), joinOdd: false }
  const all = measureSquare(set, RIM, PAD)
  for (const [name, a] of Object.entries(all)) all[name] = await resample(a, { x: 0, y: 0, w: a.w, h: a.h }, a.w / SMALLER, a.h / SMALLER)
  for (const [name, o] of Object.entries(pieces())) {
    const px = Math.round((LARGE * o.box) / 12) * 12
    const view = (SIDE * px) / LARGE
    const art = measure(light(shape('light', o), px, view), light(shape('gloss', o), px, view), light(shape('where', o), px, view), px)
    for (let i = 0; i < px; i++) if (art.cover[i] || art.cover[(px - 1) * px + i] || art.cover[i * px] || art.cover[i * px + px - 1]) throw new Error(`${name} does not fit in its picture`)
    all[name] = await resample(art, { x: 0, y: 0, w: px, h: px }, px / SMALLER, px / SMALLER)
    if (o.shade) all[`${name}-shade`] = shadeOf(o, px, view)
  }
  const made = sheet(all, quality)
  return {
    files: { 'night-light': made.light, 'night-where': made.where },
    sheet: { side: LARGE / SMALLER, rim: RIM / SMALLER, pad: PAD / SMALLER, at: made.at },
    sample: await sampleOf(all),
  }
}

/** The square and the sheep at the album's largest size, as plain numbers for the tests: they can't open a WebP. */
const SAMPLE = 160
async function sampleOf(all) {
  const side = LARGE / SMALLER
  const pad = PAD / SMALLER
  const at = {}
  let bytes = ''
  for (const [name, a] of Object.entries(all)) {
    if (!/^(square|sheep.*|edge|edge-shade|stripes|head|star|star-shade)$/.test(name)) continue
    const from = name === 'square' ? { x: pad, y: pad, w: side, h: side } : { x: 0, y: 0, w: a.w, h: a.h }
    const w = name.endsWith('-shade') ? a.w : Math.round((from.w * SAMPLE) / side / 2) * 2
    const b = await resample(a, from, w, w)
    at[name] = [w, bytes.length]
    for (const k of ['light', 'odd', 'cover']) for (const v of b[k]) bytes += String.fromCharCode(v)
  }
  return { side: SAMPLE, at, bytes: btoa(bytes) }
}
