// Renders the blanket's shared artwork (T-0293) as measured light, without any colour: how bright each
// spot is, which yarn it is, and where the holes are. src/lib/blanket/ gives it a book's colours.
import * as T from 'three'
import { shapeArt, squareArt } from '../../src/lib/blanket/paintSquare.ts'
import { byteOfLight, emptyArt, resample } from '../../src/lib/blanket/yarnArt.ts'
import { CORNERS, GRID, endBox, endName } from '../../src/lib/blanket/unfinished.ts'
import { basketPicture } from './basket.js'
import { SIDE, V, ball, fibre, joins, moon, motif, reseed, ring } from './yarn.js'

const LIGHTS = 72
reseed(7)
const FIBRE = fibre()
reseed(7)
const RINGS = [1, 2, 3, 4, 5].map(ring)
const JOINS = joins()
/** The blanket's square: its rings, each in one or more parts, and the cream join on the odd ring 5. The quilt has its own (night.js). */
const BLANKET = { rings: RINGS, joins: JOINS, joinOdd: true }

const ren = new T.WebGLRenderer({ antialias: false })
ren.shadowMap.enabled = true
ren.shadowMap.type = T.PCFShadowMap
ren.autoClear = false

// what a yarn is made of, per pass: its own light, its gloss, or only where it is
const paints = new Map()
function paint(pass, rgb) {
  const key = pass + rgb
  if (!paints.has(key)) {
    const color = new T.Color().setRGB(...rgb)
    const o = { color: pass === 'gloss' ? '#000' : color, roughness: 0.93, bumpMap: FIBRE, bumpScale: 4 }
    paints.set(key, [
      pass === 'where' ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial(o),
      new T.LineBasicMaterial({ color, transparent: true, opacity: pass === 'gloss' ? 0 : 0.2 }),
    ])
  }
  return paints.get(key)
}

function add(o, geo, mats) {
  const m = new T.Mesh(geo.g, mats[0])
  m.castShadow = m.receiveShadow = true
  o.add(m)
  if (mats[1].opacity) o.add(new T.LineSegments(geo.f, mats[1]))
  return m
}

/** The average of many lights, one after the other: a soft window at the top left plus the whole sky. */
export function light(sc, px, view, cx = 0, cy = 0, lights = LIGHTS) {
  ren.setSize(8, 8)
  const cam = new T.OrthographicCamera(-view / 2, view / 2, view / 2, -view / 2, 0.1, 200)
  cam.position.set(cx, cy, 50)
  cam.lookAt(cx, cy, 0)
  const L = new T.DirectionalLight('#fff', 1)
  L.castShadow = true
  L.shadow.mapSize.set(4096, 4096)
  const e = view * 0.75
  Object.assign(L.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 200 })
  L.shadow.bias = -0.0006
  L.shadow.normalBias = 0.02
  L.target.position.set(cx, cy, 0)
  sc.add(L, L.target)
  const a = new T.WebGLRenderTarget(px, px, { type: T.FloatType, samples: 4 })
  const sum = new T.WebGLRenderTarget(px, px, { type: T.FloatType })
  const qm = new T.ShaderMaterial({
    uniforms: { t: { value: a.texture }, k: { value: 1 / lights } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*k,1.);}',
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    depthTest: false,
  })
  const qs = new T.Scene()
  qs.add(new T.Mesh(new T.PlaneGeometry(2, 2), qm))
  const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  ren.setClearColor(0, 1)
  ren.setRenderTarget(sum)
  ren.clear()
  for (let i = 0; i < lights; i++) {
    const u = (i * 0.61803) % 1
    const v = (i + 0.5) / lights
    let p
    if (i % 2 === 0) {
      p = V(-0.75 + (u - 0.5) * 0.6, 0.85 + (v - 0.5) * 0.6, 0.95)
      L.intensity = 4.1
    } else {
      const z = 0.25 + 0.75 * v
      const r = Math.sqrt(1 - z * z)
      p = V(Math.cos(u * 6.2832) * r, Math.sin(u * 6.2832) * r, z)
      L.intensity = 2.5
    }
    L.position.copy(p.normalize().multiplyScalar(90)).add(V(cx, cy, 0))
    cam.setViewOffset(px, px, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, px, px)
    ren.setRenderTarget(a)
    ren.clear()
    ren.render(sc, cam)
    ren.setRenderTarget(sum)
    ren.render(qs, qc)
  }
  const out = new Float32Array(px * px * 4)
  ren.readRenderTargetPixels(sum, 0, 0, px, px, out)
  // top row first
  const row = new Float32Array(px * 4)
  for (let y = 0; y < px >> 1; y++) {
    const [p, q] = [y * px * 4, (px - 1 - y) * px * 4]
    row.set(out.subarray(p, p + px * 4))
    out.copyWithin(p, q, q + px * 4)
    out.set(row, q)
  }
  sc.remove(L, L.target)
  L.dispose()
  a.dispose()
  sum.dispose()
  return out
}

const [ODD, EVEN, HOLE] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]

/** Which neighbours a square has, by how far they reach across and down. */
const BESIDE = { all: [1, 1], none: [0, 0], row: [1, 0], column: [0, 1] }

/** The square, with the neighbours in `field`; `over` lies on it (a shape), only its shadow counts.
 * `part` = the ring that is being crocheted and which of its sides there are. */
function square(pass, field, over, part, set = BLANKET) {
  const sc = new T.Scene()
  const [across, down] = BESIDE[field]
  for (let x = -across; x <= across; x++)
    for (let y = -down; y <= down; y++) {
      const o = new T.Group()
      o.position.set(x * SIDE, y * SIDE, 0)
      set.rings.forEach((sides, i) =>
        sides.forEach((g, q) => (part ? i + 1 > part.ring || (i + 1 === part.ring && !part.sides.includes(q)) : false) || add(o, g, paint(pass, pass === 'where' ? [1, 1, 1] : i % 2 ? EVEN : ODD))),
      )
      if (!part) add(o, set.joins, paint(pass, pass === 'where' ? [1, 0, 0] : set.joinOdd ? ODD : EVEN))
      sc.add(o)
    }
  const back = new T.Mesh(new T.PlaneGeometry(400, 400), paint(pass, pass === 'where' ? [0, 0, 0] : HOLE)[0])
  back.position.z = -0.32
  back.receiveShadow = true
  sc.add(back)
  if (over) for (const g of over.geos) sc.add(ghost(g, over))
  return sc
}

function place(m, o) {
  m.position.copy(o.at)
  m.scale.set(o.mirror ? -o.scale : o.scale, o.scale, o.scale)
  m.rotation.z = o.turn
}
const UNSEEN = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
/** Throws its shadow without being seen itself. */
export function ghost(geo, o) {
  const m = new T.Mesh(geo.g, UNSEEN)
  m.castShadow = true
  place(m, o)
  return m
}

/** A shape by itself, in its one or two parts. `under`: what lies on it later, of which it only gets the shadow. */
export function shape(pass, o) {
  const sc = new T.Scene()
  const g = new T.Group()
  o.geos.forEach((geo, i) => add(g, geo, paint(pass, pass === 'where' ? [1, 1, 1] : i ? EVEN : ODD)))
  place(g, o)
  sc.add(g)
  for (const geo of o.under ?? []) sc.add(ghost(geo, o))
  return sc
}

const MOTIFS = Object.fromEntries(['winter', 'spring', 'summer', 'autumn'].map((k) => [k, motif(k)]))
export const SHAPES = {
  ...Object.fromEntries(
    // a turned one is a render of its own: the light still has to come from the top left
    [['winter', 0], ['winter', 30, 2], ['spring', 0], ['spring', 36, 3], ['summer', 0], ['summer', 15, 2], ['autumn', 0], ['autumn', 0, 2, true], ['autumn', 90, 3]].map(([k, turn, version, mirror]) => [
      version ? k + version : k,
      { geos: MOTIFS[k], at: V(0, 0, 0), scale: 1, turn: (turn * Math.PI) / 180, mirror, box: 0.36 },
    ]),
  ),
  ...Object.fromEntries([['ball', 21], ['ball2', 5], ['ball3', 64]].map(([k, seed]) => [k, { geos: ball(seed), at: V(0, 0, 0), scale: 1, turn: 0, box: 0.446 }])),
  moon: { geos: moon(), at: V(3, 3, 0.1), scale: 1.25, turn: 0.45, box: 0.24 },
}

/** Spots per square, and the strip outside it that holds the outer half of its join. */
export const LARGE = 1008
const SMALL = 288
const RIM = 49
// a few spots more of everything, so that the picture's compression doesn't touch the seams
const PAD = 14

// wool has a little shine: it is taken off here, because painting puts it back on
const bare = (lit, gloss) => Math.max(0, lit - gloss)

/** Light, share and cover of a render, as bytes. */
export function measure(lit, gloss, where, px) {
  const art = emptyArt(px, px)
  for (let p = 0, i = 0; p < px * px; p++, i += 4) {
    const g = gloss[i]
    const [a, b, hole] = [bare(lit[i], g), bare(lit[i + 1], g), bare(lit[i + 2], g)]
    let c = Math.min(1, where[i])
    // in the same small steps as the picture keeps it, so its light belongs to it
    c = Math.round(c * 15) / 15
    art.cover[p] = Math.round(c * 255)
    art.light[p] = byteOfLight(c ? (a + b) / c : hole)
    const o = a + b > 0 ? a / (a + b) : 1
    art.odd[p] = o > 0.985 ? 255 : o < 0.015 ? 0 : Math.round(o * 255)
  }
  return art
}

const viewOf = (rim) => ({ px: LARGE + 2 * rim, view: (SIDE * (LARGE + 2 * rim)) / LARGE })
const views = viewOf(RIM)

export function measureSquare(set = BLANKET, rim = RIM, pad = PAD) {
  const { px, view } = viewOf(rim)
  const [field, alone, inRow, inColumn] = ['all', 'none', 'row', 'column'].map((f) => measure(light(square('light', f, undefined, undefined, set), px, view), light(square('gloss', f, undefined, undefined, set), px, view), light(square('where', f, undefined, undefined, set), px, view), px))
  // the square as it lies among others, and round it the outer half of its join when nothing lies beside it
  const deep = rim + pad
  // along an edge the joins of the neighbours run on into it; only at the blanket's corners it stands alone
  const edge = (name, from, x, y, w, h, [ix, iy, iw, ih]) => {
    const out = cutOut(alone, px, x, y, w, h)
    const run = cutOut(from, px, ix, iy, iw, ih)
    for (let r = 0; r < ih; r++) for (const k of ['light', 'odd', 'cover']) out[k].set(run[k].subarray(r * iw, (r + 1) * iw), (iy - y + r) * w + ix - x)
    return [name, out]
  }
  return {
    square: cutOut(field, px, rim - pad, rim - pad, LARGE + 2 * pad, LARGE + 2 * pad),
    ...Object.fromEntries([
      edge('rim-top', inRow, 0, 0, px, deep, [rim, 0, LARGE, deep]),
      edge('rim-bottom', inRow, 0, px - deep, px, deep, [rim, px - deep, LARGE, deep]),
      edge('rim-left', inColumn, 0, 0, deep, px, [0, rim, deep, LARGE]),
      edge('rim-right', inColumn, px - deep, 0, deep, px, [px - deep, rim, deep, LARGE]),
    ]),
  }
}

function cutOut(from, wide, x, y, w, h) {
  const out = emptyArt(w, h)
  for (let r = 0; r < h; r++) for (const k of ['light', 'odd', 'cover']) out[k].set(from[k].subarray((y + r) * wide + x, (y + r) * wide + x + w), r * w)
  return out
}

/** A shape, and beside it the shade it throws on a square, in quarter size. */
function measureShape(o) {
  const px = Math.round((LARGE * o.box) / 4) * 4
  const view = (SIDE * px) / LARGE
  const [cx, cy] = [o.at.x, o.at.y]
  const art = measure(light(shape('light', o), px, view, cx, cy), light(shape('gloss', o), px, view, cx, cy), light(shape('where', o), px, view, cx, cy), px)
  const plain = light(square('light', 'none'), px, view, cx, cy)
  const under = light(square('light', 'none', o), px, view, cx, cy)
  const q = px / 4
  const shade = emptyArt(q, q)
  shade.cover.fill(255)
  for (let y = 0; y < q; y++)
    for (let x = 0; x < q; x++) {
      let [a, b] = [0, 0]
      for (let v = 0; v < 4; v++)
        for (let u = 0; u < 4; u++) {
          const i = ((y * 4 + v) * px + x * 4 + u) * 4
          for (let k = 0; k < 3; k++) {
            a += under[i + k]
            b += plain[i + k]
          }
        }
      shade.light[y * q + x] = Math.round(255 * Math.min(1, b ? a / b : 1))
    }
  return { art, shade }
}

/** The loose ends of a ring that isn't whole yet, one piece per corner. */
function measureEnds(ring) {
  const { px, view } = views
  const of = (sides) => {
    const [l, g, w] = ['light', 'gloss', 'where'].map((pass) => light(square(pass, 'none', undefined, { ring, sides }), px, view))
    return measure(l, g, w, px)
  }
  // only top and bottom there: three of the ends; only the left side: the fourth
  const [two, left] = [of([0, 2]), of([1])]
  return CORNERS.map((corner) => {
    const k = LARGE / GRID
    const box = endBox(ring, corner)
    const from = corner === 'bl' ? left : two
    const out = cutOut(from, px, RIM + box.x * k, RIM + box.y * k, box.size * k, box.size * k)
    return [endName(ring, corner), out]
  })
}

/** Puts the pieces beside each other, and gives the two pictures: light, and where which yarn is. */
export function sheet(pieces, quality) {
  const names = Object.keys(pieces).sort((a, b) => pieces[b].h - pieces[a].h)
  const width = Math.max(...names.map((n) => pieces[n].w)) * 1.4 + 8
  const at = {}
  let [x, y, row, W] = [0, 0, 0, 0]
  for (const n of names) {
    const { w, h } = pieces[n]
    if (x && x + w > width) [x, y, row] = [0, y + row + 8, 0]
    at[n] = [x, y, w, h]
    x += w + 8
    row = Math.max(row, h)
    W = Math.max(W, x - 8)
  }
  const H = y + row
  const make = (fill, q) => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const g = c.getContext('2d', { willReadFrequently: true })
    const im = g.createImageData(W, H)
    for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255
    for (const n of names) {
      const [x0, y0, w, h] = at[n]
      for (let v = 0, p = 0; v < h; v++) for (let u = 0; u < w; u++, p++) fill(im.data, ((y0 + v) * W + x0 + u) * 4, pieces[n], p)
    }
    g.putImageData(im, 0, 0)
    return c.toDataURL('image/webp', q)
  }
  // in small steps: it packs far better and nobody sees it
  const few = (v) => Math.round(Math.round((v / 255) * 15) * 17)
  return {
    at,
    light: make((d, i, a, p) => (d[i] = d[i + 1] = d[i + 2] = a.light[p]), quality),
    where: make((d, i, a, p) => {
      d[i] = a.cover[p] ? few(a.odd[p]) : 255
      d[i + 1] = few(a.cover[p])
      d[i + 2] = d[i + 1]
    }, 1),
  }
}

window.artwork = async () => {
  const large = measureSquare()
  for (const [name, o] of Object.entries(SHAPES)) {
    const { art, shade } = measureShape(o)
    large[name] = art
    // the ball lies on other things than a square: its shadow is drawn where it lies
    if (!name.startsWith('ball')) large[name + '-shade'] = shade
  }
  for (const ring of [1, 2, 3, 4]) for (const [name, art] of measureEnds(ring)) large[name] = art
  const small = {}
  for (const [name, a] of Object.entries(large)) {
    if (name.endsWith('-shade')) {
      small[name] = a
      continue
    }
    // the square, its strips and the loose ends come out in whole spots; a shape as near as it gets
    const k = name.startsWith('ball') ? 440 / LARGE : SMALL / LARGE
    const fit = (v) => (Number.isInteger(+(v * k).toFixed(6)) ? Math.round(v * k) : Math.round((v * k) / 2) * 2)
    small[name] = await resample(a, { x: 0, y: 0, w: a.w, h: a.h }, fit(a.w), fit(a.h))
  }
  // how light the yarn is in the smallest square of the opened blanket and in the largest: for the tests
  const counts = {}
  for (const n of [48, LARGE]) {
    const a = await squareArt(await resample(large.square, { x: PAD, y: PAD, w: LARGE, h: LARGE }, n, n), n)
    counts[n] = a.counts.map((c) => Array.from(c, Math.round))
  }
  // and the pale things: the petals, the snowflake and a ball
  counts.shapes = Object.fromEntries(['spring', 'winter', 'ball', 'ball2', 'ball3'].map((k) => [k, Array.from(shapeArt(large[k], large[k].cover).counts[0], Math.round)]))
  // nothing of a shape may reach the edge of its picture: it would be cut off straight
  for (const k of Object.keys(SHAPES)) {
    const { w, h, cover } = large[k]
    for (let i = 0; i < w; i++) if (cover[i] || cover[(h - 1) * w + i] || cover[i * w] || cover[i * w + w - 1]) throw new Error(`${k} does not fit in its picture`)
  }
  const [near, far] = [sheet(large, 0.75), sheet(small, 0.85)]
  const [basket, hook] = [basketPicture('basket', 0.86), basketPicture('hook', 0.86)]
  return {
    counts,
    files: {
      basket: basket.url,
      hook: hook.url,
      'small-light': far.light, 'small-where': far.where, 'large-light': near.light, 'large-where': near.where },
    table: {
      basket: { basket: basket.box, hook: hook.box },
      sheets: { small: { side: SMALL, rim: (SMALL * RIM) / LARGE, pad: (SMALL * PAD) / LARGE, at: far.at }, large: { side: LARGE, rim: RIM, pad: PAD, at: near.at } } },
  }
}

Promise.all([import('./night.js'), import('./macaron.js')]).then(([{ nightArtwork }, { macaronArtwork }]) => {
  window.nightArtwork = nightArtwork
  window.macaronArtwork = macaronArtwork
  window.ready = true
})
