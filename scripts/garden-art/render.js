// The page the render script opens: makes one picture at a time and hands it back as a data address.
import { BLOCK_VIEW, CORNERS, MAP, OWN_SEASONS } from '../../src/lib/garden/mapShape.ts'
import * as G from './ground.js'
import { ITEMS, brook } from './items.js'
import * as K from './kit.js'
import { DOGS, LIFE, dog } from './life.js'
import * as P from './plants.js'

const PPU = 112 // px per unit: PICTURE_UNIT in src/lib/garden/gardenPictures.ts
const QUALITY = 0.72
// a ground is one big soft picture: px per CSS px of its stage; the phone's a little lighter, for its 550 kB
const GROUND = { tall: 2, wide: 1.5, quality: { tall: 0.62, wide: 0.72 } }
const free = (o) => o.traverse((x) => { if (x.isMesh) { if (x.isInstancedMesh) x.dispose(); else x.geometry.dispose() } })
const cold = (season) => (season === 'winter' ? { bounce: '#dfe6f5', sky: 1.1 } : {})

const models = { ...P.KINDS, sprout: P.sprout, moonflower: P.moonflower, tuft: P.tuft, ...G.THINGS, ...ITEMS, ...LIFE, 'brook-tall': (s) => brook(MAP.tall, s), 'brook-wide': (s) => brook(MAP.wide, s) }
const grounds = { 'ground-tall': ['tall', false], 'ground-wide': ['wide', false], ...(OWN_SEASONS && { 'ground-own-tall': ['tall', true], 'ground-own-wide': ['wide', true] }) }

/** which season a point of the ground wears when every corner keeps its own */
const ownSeason = (m) => (x, y) => {
  const w = (Math.sin(y * 0.09) + Math.sin(x * 0.07)) * 6
  return y + w * 0.6 < m.cy ? (x + w < m.cx ? 'winter' : 'spring') : x + w < m.cx ? 'autumn' : 'summer'
}

function ground([id, own], season, samples) {
  const m = MAP[id], k = GROUND[id]
  const o = own ? G.ground(m, 'map', ownSeason(m)) : G.ground(m, season)
  const c = K.shoot(o, { w: m.W * k, h: m.H * k, upx: 1 / (m.unit * k), cx: m.W / 2 / m.unit, cy: m.H / 2 / m.unit, samples, ...cold(own ? 'map' : season), reach: (Math.max(m.W, m.H / K.SIN) / m.unit) * 0.56, smap: 4096 })
  free(o)
  return { url: c.toDataURL('image/webp', GROUND.quality[id]), w: c.width, h: c.height, ax: 0, ay: 0 }
}

/** the dashboard's small ground: a season's own corner, cut from the wide ground of that season */
function block(season, samples) {
  const m = MAP.wide, k = 1.5, v = BLOCK_VIEW[CORNERS.indexOf(season)]
  const o = G.ground(m, season)
  const c = K.shoot(o, { w: m.W * k, h: m.H * k, upx: 1 / (m.unit * k), cx: m.W / 2 / m.unit, cy: m.H / 2 / m.unit, samples, ...cold(season), reach: (Math.max(m.W, m.H / K.SIN) / m.unit) * 0.56, smap: 4096 })
  free(o)
  const t = document.createElement('canvas')
  t.width = 640; t.height = Math.round((640 * v.h) / v.w)
  const g = t.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(c, v.x * k, v.y * k, v.w * k, v.h * k, 0, 0, t.width, t.height)
  return { url: t.toDataURL('image/webp', 0.55), w: t.width, h: t.height, ax: 0, ay: 0 }
}

/**
 * Her dog in one pose, and beside it (in the right half) where her three colours are: red for the coat, green
 * for the feathering, blue for the nose. The page mixes in the ones she chose (`paintGarden.ts`).
 */
function pup(name, samples) {
  const N = Math.round(2 * PPU), o = { w: N, h: N, upx: 1 / PPU, cy: -0.4 }
  const seen = K.shoot(dog(DOGS[name]), { ...o, samples, reach: 1.6 })
  const parts = K.flat(dog(DOGS[name], { coat: '#ff0000', feather: '#00ff00', nose: '#0000ff' }), o)
  const { x0, y0, w, h } = edges(seen, name)
  const t = document.createElement('canvas')
  t.width = w * 2; t.height = h
  const g = t.getContext('2d')
  g.drawImage(seen, x0, y0, w, h, 0, 0, w, h)
  g.drawImage(parts, x0, y0, w, h, w, 0, w, h)
  return { url: t.toDataURL('image/webp', 0.8), w, h, ax: Math.round(N / 2 - x0), ay: Math.round(N / 2 + 0.4 * PPU - y0) }
}

/** the part of a picture that isn't empty, with a pixel of air round it */
function edges(c, name) {
  const N = c.width, d = c.getContext('2d').getImageData(0, 0, N, N).data
  let x0 = N, y0 = N, x1 = 0, y1 = 0
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (d[(y * N + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x0 === 0 || y0 === 0 || x1 === N - 1 || y1 === N - 1) throw new Error(`${name} doesn't fit its frame`)
  return { x0: x0 - 1, y0: y0 - 1, w: x1 - x0 + 3, h: y1 - y0 + 3 }
}

/** one picture, cut to its edges, with the point it stands on (`ax`, `ay`); null when it isn't there in that season */
window.picture = (name, season, samples = 40) => {
  if (name === 'ground-block') return block(season, samples)
  if (DOGS[name]) return pup(name, samples)
  if (grounds[name]) return ground(grounds[name], season, samples)
  const o = models[name](season)
  if (!o) return null
  // the brook is long: it needs a taller frame, seen from its middle
  const long = name.startsWith('brook'), N = Math.round((long ? 5.2 : 3.4) * PPU), cy = long ? 0 : -0.95
  const c = K.shoot(o, { w: N, h: N, upx: 1 / PPU, cy, ...cold(season), samples, reach: long ? 3.6 : 2.2 })
  free(o)
  const { x0, y0, w, h } = edges(c, `${name} in ${season}`), t = document.createElement('canvas')
  t.width = w; t.height = h
  t.getContext('2d').drawImage(c, -x0, -y0)
  return { url: t.toDataURL('image/webp', QUALITY), w, h, ax: Math.round(N / 2 - x0), ay: Math.round(N / 2 - cy * PPU - y0) }
}
window.names = [...Object.keys(models), ...Object.keys(DOGS), ...Object.keys(grounds), 'ground-block']
K.stage()
window.ready = true
