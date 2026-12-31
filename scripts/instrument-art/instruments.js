// Every instrument's picture (T-0282, D-0171): which model, how it stands and from where it is seen.
import { shoot, studio } from '../sweets-art/stage.js'
import { T, line, put, rod, stand, std, tube } from './kit.js'
import { bow, fiddle } from './fiddles.js'
import { harp } from './harp.js'
import { horn } from './horn.js'
import { glockenspiel, timpani } from './percussion.js'
import { trumpet, tuba } from './brass.js'
import { bassoon, flute } from './winds.js'
import * as small from './small.js'
import { clarinet, oboe } from './woodwinds.js'

/** An instrument `lift` cm above the floor, on its stand: `top` is where the stand holds it. */
const on = (make, { lift = 0, turn = 0, lean = 0, tip = 0, x = 0, top, reach, r, z = 0, more }) => () => {
  const g = new T.Group()
  const i = new T.Group()
  const m = make()
  m.rotation.y = turn
  i.add(m)
  i.rotation.set(tip, 0, lean)
  i.position.set(x, lift, 0)
  g.add(i)
  if (top) stand(g, top, reach, { r, z })
  more?.(g)
  return g
}
/** The flute's rest: a bar on the post with two padded hooks. */
const hooks = (y) => (g) => {
  const black = std('#4a4750', { metalness: 0.6, roughness: 0.42 })
  rod(g, [-7, y - 1.6, -0.4], [7, y - 1.2, -0.4], 0.4, black)
  for (const e of [-1, 1]) tube(g, line([[e * 7, y - 1.4 + e * 0.2, -0.4], [e * 7, y - 1.2 + e * 0.2, 1], [e * 7, y - 0.4 + e * 0.3, 1.7], [e * 7, y + 0.5 + e * 0.3, 1.75]]), 0.38, black, { n: 20, M: 14 })
}
const lying = (make) => () => { const g = new T.Group(); const m = make(); m.rotation.y = 0.62; m.position.y = -34; const o = new T.Group(); o.add(m); o.rotation.z = Math.PI / 2; g.add(o); return g }

/**
 * `k`: units of the app's stage per cm (100 = a woodwind's height). Hanna, 31 December 2026: the oboe and the clarinet
 * stand a fifth larger than life. `up`: how far from above we look; `foot`: its lowest dot stands on the floor.
 */
export const SET = {
  oboe: { make: on(oboe, { lift: 8.2, turn: 0.1, top: 12, reach: 8.4, r: 0.42 }), k: 1.576 },
  clarinet: { make: on(clarinet, { lift: 8.2, turn: 0.1, top: 13, reach: 8.6, r: 0.42 }), k: 1.55 },
  violin: { make: on(() => fiddle('violin'), { lift: 6.6, turn: -0.3, top: 8, reach: 9.6, r: 0.5, z: -2 }), k: 1.46 },
  cello: { make: on(() => fiddle('cello'), { turn: -0.3 }), k: 0.8 },
  doubleBass: { make: on(() => fiddle('doubleBass'), { turn: -0.3 }), k: 0.63 },
  harp: { make: on(harp, { turn: -0.42 }), k: 0.6 },
  flute: { make: on(lying(flute), { lift: 20, turn: 0, lean: 0.04, top: 18.6, reach: 11, r: 0.45, more: hooks(20) }), k: 1.4 },
  bassoon: { make: on(bassoon, { lift: 7, turn: 0.12, top: 9, reach: 15, r: 0.8 }), k: 0.8 },
  trumpet: { make: on(trumpet, { lift: 29, turn: -0.4, lean: 0.05, top: 21.5, reach: 10, r: 0.45 }), k: 1.5 },
  frenchHorn: { make: on(horn, { lift: 25.5, turn: -0.4, top: 12, reach: 11, r: 0.5, z: -3 }), k: 1.46 },
  tuba: { make: on(tuba, { lift: 3.6, turn: -0.16, top: 4.4, reach: 17, r: 0.8, z: -1 }), k: 1.0, up: 0.13 },
  timpani: { make: on(timpani, { turn: -0.12 }), k: 0.98, up: 0.34, foot: true },
  glockenspiel: { make: on(glockenspiel, { turn: -0.1 }), k: 1.0, up: 0.6, foot: true },
}
/** The night stage's, about 26 units high. */
export const NIGHT = {
  harp: { make: SET.harp.make, k: 0.142 },
  glockenspiel: { make: SET.glockenspiel.make, k: 0.34, up: 0.6, foot: true },
  lyre: { make: small.lyre, k: 0.62 },
  celesta: { make: on(small.celesta, { turn: -0.3 }), k: 0.255, up: 0.22, foot: true },
  vibraphone: { make: on(small.vibraphone, { turn: -0.2 }), k: 0.22, up: 0.4, foot: true },
  'music-box': { make: on(small.musicBox, { turn: -0.35 }), k: 1.08, up: 0.4, foot: true },
  kalimba: { make: on(small.kalimba, { turn: -0.25 }), k: 1.25 },
  'wind-chimes': { make: small.windChimes, k: 0.52, up: 0.1, foot: true },
  'singing-bowl': { make: small.singingBowl, k: 1.02, up: 0.34, foot: true },
  'lullaby-flute': { make: on(small.lullabyFlute, { lean: -0.72, x: -8.6, lift: 1.4 }), k: 0.78, foot: true },
  ocarina: { make: on(small.ocarina, { turn: 0.1 }), k: 1.15, up: 0.12, foot: true },
  dulcimer: { make: on(small.dulcimer, { turn: -0.15 }), k: 0.235, up: 0.2, foot: true },
}

let env
function sceneFor() {
  const s = new T.Scene()
  env ??= studio('#6b5a4c', '#6d6a72')
  s.environment = env
  s.environmentIntensity = 1
  return s
}
const LIGHT = { key: [-0.55, 0.6, 0.9], keyMuch: 1.7, domeMuch: 1.1 }
const camera = (at, tall, up, ratio, dist = tall * 3.6) => {
  const cam = new T.PerspectiveCamera(T.MathUtils.radToDeg(2 * Math.atan(tall / 2 / (dist * Math.hypot(1, up)))), ratio, dist * 0.1, dist * 6)
  cam.position.set(at[0], at[1] + dist * up, dist)
  cam.lookAt(at[0], at[1], 0)
  cam.updateMatrixWorld()
  return cam
}

/**
 * One see-through picture, cut to what is on it, `px` dots per unit. Answers its place round the middle of its foot in the
 * app's units, its plain shape and its colour.
 */
export function picture(set, name, px, { samples = 96, quality = 0.9 } = {}) {
  const { make, k, up = 0.04, foot = false } = { orchestra: SET, night: NIGHT }[set][name]
  const s = sceneFor()
  const o = make()
  s.add(o)
  const b = new T.Box3().setFromObject(o)
  const size = b.getSize(new T.Vector3())
  const mid = (b.max.y + b.min.y) / 2
  const tall = (size.y + size.z * up * 1.3) * 1.16
  const wide = Math.max(Math.abs(b.min.x), Math.abs(b.max.x)) * 2.16
  const dots = px * k
  const [W, H] = [Math.ceil(wide * dots), Math.ceil(tall * dots)]
  const cam = camera([0, mid], tall, up, W / H)
  const shot = shoot(s, cam, W, H, { samples, at: [0, mid, 0], size: Math.max(tall, wide) * 0.75, ...LIGHT })
  const d = shot.getContext('2d').getImageData(0, 0, W, H).data
  let [x0, y0, x1, y1] = [W, H, 0, 0]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x0 <= 0 || y0 <= 0 || x1 >= W - 1 || y1 >= H - 1) console.error(`${set} ${name} is cut off`)
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d').drawImage(shot, -x0, -y0)
  const zero = new T.Vector3(0, 0, 0).project(cam)
  const floor = foot ? y1 - 1 : ((1 - zero.y) / 2) * H
  const to = (v) => Math.round(v * 100) / 100
  // how wide it stands: its lowest five units, for the shadow on the floor
  let [f0, f1] = [W, 0]
  for (let y = Math.max(0, Math.round(floor - 5 * px)); y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * W + x) * 4 + 3] > 90) { f0 = Math.min(f0, x); f1 = Math.max(f1, x) }
  return {
    url: c.toDataURL('image/webp', quality),
    box: [to((x0 - W / 2) / px), to((y0 - floor) / px), to(w / px), to(h / px)],
    foot: [to((f0 - W / 2) / px), to((f1 + 1 - W / 2) / px)],
    ...plain(d, W, H, (x, y) => [(x - W / 2) / px, (y - floor) / px], px, set === 'night' ? 0.35 : 0.8),
  }
}
/** The instrument as one shape in one colour, for as long as its picture isn't there: its outline followed dot by dot. */
function plain(d, W, H, at, px, fine) {
  const step = Math.max(1, Math.round(px * fine * 0.6))
  const [w, h] = [Math.ceil(W / step) + 2, Math.ceil(H / step) + 2]
  const on = new Uint8Array(w * h)
  const sum = [0, 0, 0, 0]
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    let [a, n] = [0, 0]
    for (let v = 0; v < step; v++) for (let u = 0; u < step; u++) {
      const [X, Y] = [(x - 1) * step + u, (y - 1) * step + v]
      if (X >= W || Y >= H) continue
      const i = (Y * W + X) * 4
      a += d[i + 3]; n++
      if (d[i + 3] > 200) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; sum[3]++ }
    }
    on[y * w + x] = a / Math.max(1, n) > 95 ? 1 : 0
  }
  // walk along the edges with the shape on our right, corner to corner
  const next = new Map()
  const key = (x, y) => y * (w + 1) + x
  const edge = (x0, y0, x1, y1) => { const k = key(x0, y0); next.has(k) ? next.get(k).push([x1, y1]) : next.set(k, [[x1, y1]]) }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) {
    if (!on[(y - 1) * w + x]) edge(x, y, x + 1, y)
    if (!on[y * w + x + 1]) edge(x + 1, y, x + 1, y + 1)
    if (!on[(y + 1) * w + x]) edge(x + 1, y + 1, x, y + 1)
    if (!on[y * w + x - 1]) edge(x, y + 1, x, y)
  }
  let path = ''
  for (const [k] of next) while (next.get(k)?.length) {
    const loop = []
    let p = [k % (w + 1), Math.floor(k / (w + 1))]
    for (;;) {
      const out = next.get(key(...p))
      if (!out?.length) break
      loop.push(p)
      p = out.pop()
    }
    let area = 0
    loop.forEach(([x, y], i) => { const q = loop[(i + 1) % loop.length]; area += x * q[1] - q[0] * y })
    if (Math.abs(area) / 2 < 26) continue
    const real = thin(loop.map(([x, y]) => at((x - 1) * step, (y - 1) * step)), fine)
    if (real.length > 2) path += `M${real.map((q) => q.map((v) => +v.toFixed(1)).join(' ')).join('L')}Z`
  }
  return { shape: path, colour: `#${sum.slice(0, 3).map((v) => Math.round(v / Math.max(1, sum[3])).toString(16).padStart(2, '0')).join('')}` }
}
/** Leaves out the points of a line that lie within `off` of it (Douglas-Peucker). */
function thin(pts, off) {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  let [far, at] = [0, 0]
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]
    const o = len < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len
    if (o > far) [far, at] = [o, i]
  }
  return far <= off ? [a, b] : [...thin(pts.slice(0, at + 1), off).slice(0, -1), ...thin(pts.slice(at), off)]
}

const LOOSE = { oboe, clarinet, bow, violin: () => fiddle('violin'), reedBack: clarinet, horn, flute, bassoon }
/** To look at: instruments before a plain wall. `list`: [name, x, y, turn, lean, scale]; a name of the set stands as in the app. */
export function pose({ list, W, H, at = [0, 34], tall = 74, up = 0.04, wall = '#e9dfd6', samples = 48 }) {
  const s = sceneFor()
  if (wall) put(s, new T.PlaneGeometry(9000, 9000), std(wall, { roughness: 0.95, envMapIntensity: 0.25 }), [0, 0, -tall * 0.35], { cast: false })
  for (const [name, x, y, turn = 0, lean = 0, scale = 1] of list) {
    const o = new T.Group()
    const [kind, id] = name.includes(':') ? name.split(':') : [null, name]
    const i = kind === 'night' ? NIGHT[id].make() : kind === 'set' ? SET[id].make() : LOOSE[id]()
    i.rotation.y += turn
    o.add(i)
    o.position.set(x, y, 0)
    o.rotation.z = lean
    o.scale.setScalar(scale)
    s.add(o)
  }
  const shot = shoot(s, camera(at, tall, up, W / H), W, H, { samples, at: [at[0], at[1], 0], size: Math.max(tall, (tall * W) / H) * 0.75, ...LIGHT })
  return shot.toDataURL('image/jpeg', 0.93)
}
Object.assign(window, { instruments: { picture, pose, SET: Object.keys(SET), NIGHT: Object.keys(NIGHT) }, instrumentsReady: true })
