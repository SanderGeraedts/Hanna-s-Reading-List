// The Night scene round the sheep as 3D toys (T-0304, D-0167), from the example pictures Hanna approved: the hill
// with its far hills, trees, fence and orchestra shell in one picture per season and layout, and the moon, star,
// clouds, tufts, dog, sign and the knitted shelf by themselves. The page scripts/render-night.mjs opens.
// Units are the drawing's own (SVG) units, and every place on the hill comes from src/lib/night/flockSpots.ts.
import { PHONE_SCENE, SHARE_HILL, WIDE_SCENE } from '../../src/lib/night/sceneSizes.ts'
import { nightHill } from '../../src/lib/night/flockSpots.ts'
import { MAP, dog } from '../nook-art/dog.js'
import { T, TAU, ball, box, brass, cord, inflated, into, knit, leafShape, lathe, many, part, put, reseed, rnd, shade, star, std, tube, wood, wool } from '../nook-art/kit.js'
import { shoot } from '../nook-art/render.js'

const TILT = Math.PI / 6
/** The four drawings: the page's two and the share picture's two, and how many pixels wide each is made. */
const SCENES = { wide: { ...WIDE_SCENE, px: 1600 }, phone: { ...PHONE_SCENE, px: 1080 }, square: { ...SHARE_HILL.square, px: 1080 }, tall: { ...SHARE_HILL.tall, px: 1080 } }
const LOOK = {
  spring: { ground: '#5f8f55', tips: ['#7fb465', '#94c676', '#66a058'], far: '#474c66', leaf: ['#eba3ba', '#f3bccb', '#fbdde4'] },
  summer: { ground: '#42734a', tips: ['#5d9a57', '#74ad62', '#4a8450'], far: '#424862', leaf: ['#4f8f52', '#68a65c', '#83bb6c'] },
  autumn: { ground: '#96743f', tips: ['#b58c45', '#cf9c4c', '#a87236'], far: '#4d4760', leaf: ['#cf7433', '#e0963f', '#b9552d'] },
  winter: { ground: '#868da8', tips: ['#b9c7e6'], far: '#62657c', leaf: [] },
}
let level = () => 1 // flat where the shell stands
const depth = (x, s) => 1.732 * s + 52 * (1 - Math.exp(-Math.max(0, s) / 17)) + level(x, s) * (9 * Math.sin(x * 0.021 + s * 0.02 + 1) * Math.min(1, s / 30) + 7 * Math.sin(x * 0.043 - s * 0.045) * Math.min(1, s / 40))

function lights(scene, { moon = 2.6, fill = 1.25, extent = 500 }) {
  const key = new T.DirectionalLight('#cfd6ff', moon)
  key.castShadow = true
  key.shadow.mapSize.set(4096, 4096)
  Object.assign(key.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 4000 })
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.5
  const front = new T.DirectionalLight('#aab0f0', fill)
  front.position.set(-300, 400, 900)
  const hemi = new T.HemisphereLight('#9aa6ff', '#2b3560', 0.9)
  scene.add(key, key.target, front, hemi)
  return (i) => {
    const a = i * 2.399, r = Math.sqrt((i % 36) / 36)
    const c = key.target.position
    key.position.set(c.x + 620 + Math.cos(a) * r * 60, c.y + 900 + Math.sin(a) * r * 60, c.z + 640)
  }
}
const standing = (x, y, z, make, s = 1) => part(x, y, z, make, { r: [TILT, 0, 0], s })

function roundTree(season, h) {
  const bark = std('#7d5a41', { roughness: 0.95 })
  const snow = std('#eef2ff', { roughness: 1 })
  if (season === 'winter') {
    cord([[0, -2, 0], [h * 0.02, h * 0.3, 0], [0, h * 0.6, 0]], h * 0.062, bark, { end: h * 0.035 })
    for (const [a, l, b] of [[-0.85, 0.42, 0.34], [0.8, 0.42, 0.3], [-0.3, 0.46, 0.5], [0.35, 0.44, 0.52]]) {
      const e = [Math.sin(a) * l * h, b * h + Math.cos(a) * l * h, 0]
      cord([[0, b * h, 0], [e[0] * 0.5 - h * 0.02, (b * h + e[1]) / 2, h * 0.02], e], h * 0.032, bark, { end: h * 0.014 })
      for (const q of [-0.6, 0.5]) cord([[e[0] * 0.55, b * h + (e[1] - b * h) * 0.55, 0], [e[0] * 0.55 + Math.sin(a + q) * h * 0.17, b * h + (e[1] - b * h) * 0.55 + Math.cos(a + q) * h * 0.17, h * 0.03]], h * 0.015, bark)
      for (const t of [0.45, 0.72, 0.98]) ball(h * 0.042, snow, e[0] * t, b * h + (e[1] - b * h) * t + h * 0.022, h * 0.02, { s: [1.5, 0.75, 1.1] })
    }
    return
  }
  cord([[0, -2, 0], [h * 0.02, h * 0.25, 0], [0, h * 0.5, 0]], h * 0.06, bark)
  const L = LOOK[season].leaf
  for (const [i, [x, y, z, r]] of [[0, 0.68, 0, 0.27], [-0.2, 0.55, 0.05, 0.19], [0.21, 0.56, 0.04, 0.2], [-0.1, 0.84, 0, 0.17], [0.13, 0.82, 0.02, 0.17], [0.02, 0.5, 0.12, 0.17]].entries()) {
    ball(r * h, std(L[i % 3], { roughness: 1 }), x * h, y * h, z * h)
    many(new T.SphereGeometry(1, 12, 9), std('#fff', { roughness: 1 }), 60, (j, o) => {
      const q = 1 - ((j + 0.5) / 60) * 1.7, a = j * 2.4, e = Math.sqrt(Math.max(0, 1 - q * q))
      o.position.set((x + Math.cos(a) * e * r * 0.96) * h, (y + Math.sin(a) * e * r * 0.96) * h, (z + q * r * 0.96) * h)
      o.scale.setScalar(h * (0.034 + rnd() * 0.02))
      return L[(i + (j % 3)) % 3]
    })
  }
}
function pine(season, h) {
  cord([[0, -2, 0], [0, h * 0.2, 0]], h * 0.05, std('#6d4c38'))
  const g = std({ spring: '#3f7a5b', summer: '#35704f', autumn: '#3f6d52', winter: '#3d6a62' }[season], { roughness: 1 })
  for (const [y, r] of [[0.14, 0.27], [0.36, 0.215], [0.57, 0.155]]) {
    lathe([[0.001, 0], [r * 0.8, 0.0], [r, 0.035], [r * 0.86, 0.09], [r * 0.4, 0.24], [0.02, 0.36], [0.001, 0.365]].map(([a, b]) => [a * h, b * h]), g, 0, y * h, 0)
    if (season === 'winter') lathe([[r * 0.93, 0.085], [r * 0.8, 0.135], [r * 0.42, 0.265], [0.02, 0.385], [0.001, 0.39]].map(([a, b]) => [a * h, b * h]), std('#eef2ff', { roughness: 1 }), 0, y * h, 0)
  }
}
function fence(season) {
  const w = wood('#dba56c', { bump: 0.5 })
  const along = wood('#e8b67c', { bump: 0.5 })
  const bar = (len, r, m, x, y, z, turn, tilt = 0) => put(new T.CapsuleGeometry(r, len - 2 * r, 10, 22), m, x, y, z, { r: [0, 0, turn ? Math.PI / 2 + tilt : tilt] })
  for (const x of [-11.5, 11.5]) {
    bar(27, 2.1, w, x, 11.5, 0, false, x * 0.003)
    if (season === 'winter') ball(2.5, std('#f1f4ff', { roughness: 1 }), x, 25, 0, { s: [1.15, 0.62, 1.15] })
  }
  for (const [y, t] of [[18.6, 0.02], [9.6, -0.025]]) {
    bar(34, 1.65, along, 0, y, 2.3, true, t)
    if (season === 'winter') put(new T.CapsuleGeometry(1.25, 24, 8, 16), std('#f1f4ff', { roughness: 1 }), 0, y + 1.5, 2.3, { r: [0, 0, Math.PI / 2 + t], s: [0.8, 1, 1.15] })
    for (const x of [-11.5, 11.5]) ball(0.55, brass(), x, y, 4.1)
  }
}
function shell(season, w, phone) {
  // a scallop of wood, open to her: `n` flutes that meet low at the back
  const R = w / 2, H = w / 2.2 / Math.cos(TILT), D = phone ? 32 : 50, n = 9
  const at = (a, t, out = 0) => {
    const f = 1 + 0.035 * (1 - t) * (Math.abs(Math.sin((a * n))) - 0.5) + out
    const c = Math.cos((t * Math.PI) / 2)
    return new T.Vector3(Math.cos(a) * R * c * f, Math.sin(a) * H * (0.1 * t + c) * f, -D * Math.sin((t * Math.PI) / 2))
  }
  const sheet = (out, mat) => {
    const pos = [], idx = [], A = 220, B = 40
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const p = at((i / A) * Math.PI, j / B, out); pos.push(p.x, p.y, p.z) }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j; idx.push(p, p + 1, p + B + 1, p + 1, p + B + 2, p + B + 1) }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    put(g, mat)
  }
  const inner = std('#75639f', { roughness: 0.75, side: T.DoubleSide })
  sheet(0, inner)
  sheet(0.035, std('#d9c3a0', { roughness: 0.7, side: T.DoubleSide }))
  const gold = std('#d8ab62', { roughness: 0.42, metalness: 0.45 })
  for (let k = 1; k < n; k++) tube(Array.from({ length: 16 }, (_, i) => at((k / n) * Math.PI, (i / 15) * 0.95, -0.02)), w * 0.0042, gold, { seg: 50 })
  // the rim: thick, cream, scalloped, with little lamps
  const cream = std('#f0dfbd', { roughness: 0.5, clearcoat: 0.3 })
  tube(Array.from({ length: 130 }, (_, i) => at((i / 129) * Math.PI, 0, 0.02)), w * 0.021, cream, { seg: 320, rad: 16 })
  const bulb = std('#ffe9b8', { emissive: '#ffc665', emissiveIntensity: 2.2, roughness: 0.4 })
  for (let k = 0; k < n; k++) { const p = at(((k + 0.5) / n) * Math.PI, 0, 0.02); ball(w * 0.0125, bulb, p.x, p.y, p.z + w * 0.019, { cast: false }) }
  if (season === 'winter') tube(Array.from({ length: 60 }, (_, i) => { const p = at((0.24 + 0.52 * (i / 59)) * Math.PI, 0, 0.055); p.z -= 1; return p }), w * 0.021, std('#f1f4ff', { roughness: 1 }), { seg: 160, rad: 14 })
  // the stage: a round step of violet wood with a cream edge
  const rz = phone ? 17 : 21
  const step = (k, y, high, m) => {
    const sh = new T.Shape(Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * TAU, q = Math.sin(a); return new T.Vector2(Math.cos(a) * R * k, q * (q < 0 ? rz : D * 0.96) * k) }))
    put(new T.ExtrudeGeometry(sh, { depth: high - 1.6, bevelEnabled: true, bevelSize: 0.8, bevelOffset: -0.8, bevelThickness: 0.8, bevelSegments: 5 }), m, 0, y, 0, { r: [-Math.PI / 2, 0, 0] })
  }
  step(1.05, -5, 5, cream)
  step(1.0, -1.6, 3, std('#7a69b4', { roughness: 0.55 }))
}

function tuft(season, k = 1, n = 9) {
  const L = LOOK[season].tips
  if (season === 'winter') { ball(2.6 * k, std('#dfe6fb', { roughness: 1 }), 0, 0.4, 0, { s: [1.5, 0.6, 1] }); return }
  for (let i = 0; i < n; i++) {
    const a = (i / n - 0.5) * 1.7, h = (4.6 + rnd() * 2) * k * (1 - Math.abs(a) * 0.25)
    cord([[Math.sin(a) * 0.8, -0.6, (i % 3) - 1], [Math.sin(a) * h * 0.55, h * 0.6, (i % 3) - 1], [Math.sin(a) * h * 1.05, h, (i % 3) - 1]], 0.52 * k, std(L[i % L.length], { roughness: 0.9, emissive: L[i % L.length], emissiveIntensity: k > 1.2 && n === 7 ? 0.55 : 0.16 }), { end: 0.2 * k, seg: 12, rad: 7 })
  }
}

function build(season, size) {
  reseed('night' + season)
  const S = SCENES[size]
  const hill = nightHill({ ...S, squares: 11 })
  const { W, H, phone, ground, fence: F, stage: G } = hill
  const k = LOOK[season]
  level = (x, s) => { const d = Math.hypot((x - G.x) / (G.w * 0.8), (s - (G.y - ground(G.x))) / 40); return Math.min(1, Math.max(0, d - 0.6) * 1.6) }
  const y0 = hill.top - (phone ? 72 : 66)
  const scene = new T.Scene()
  scene.background = new T.Color('#33346f')
  const land = new T.Group()
  let built
  scene.add(land)
  const spot = (x, y) => [x, -y, depth(x, y - ground(x))]
  into(land, () => {
    // the hill
    const A = 400, B = 260, pos = [], idx = []
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const x = -20 + (i / A) * (W + 40), s = Math.pow(j / B, 1.6) * (H - hill.top + 60)
      pos.push(x, -(ground(x) + s), depth(x, s))
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j; idx.push(p, p + 1, p + B + 1, p + 1, p + B + 2, p + B + 1) }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    put(g, std(k.ground, { roughness: 1, side: T.DoubleSide }))
    // blue hills far behind it
    const ridge = (rise, z, c, f, ph) => {
      const sh = new T.Shape(); sh.moveTo(-30, -H)
      for (let i = 0; i <= 80; i++) { const x = -30 + (i / 80) * (W + 60); sh.lineTo(x, -(ground(x) - rise(x / W, f, ph))) }
      sh.lineTo(W + 30, -H)
      put(new T.ExtrudeGeometry(sh, { depth: 20, bevelEnabled: true, bevelSize: 5, bevelThickness: 16, bevelSegments: 8, bevelOffset: -5 }), std(c, { roughness: 1 }), 0, 0, z, { cast: false })
    }
    ridge((u) => 12 + 9 * Math.cos(u * 7 + 0.6) + 10 * Math.pow(Math.abs(u - 0.5) * 2, 2), -260, k.far, 1, 0)
    // grass, thick at the edge of the hill
    const blade = new T.CapsuleGeometry(1, 2, 3, 6); blade.scale(1, 0.5, 1)
    { const N = blade.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0.25) }
    const n = season === 'winter' ? 1 : Math.round((W * (H - hill.top)) / (phone ? 7 : 11))
    many(blade, std('#fff', { roughness: 0.95 }), n, (i, o) => {
      const x = rnd() * W, s = (i % 9 === 0 ? 6 : H - hill.top) * rnd()
      const [px, py, pz] = spot(x, ground(x) + s)
      const l = (2.6 + rnd() * 2.8) * (0.8 + s / H) * (season === 'winter' ? 1.3 : 1)
      o.rotation.set(TILT + (rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 1.1)
      o.position.set(px, py + l * 0.28, pz + l * 0.2)
      o.scale.set(0.62, l / 2, 0.62)
      return season === 'winter' ? '#8a86a8' : k.tips[Math.floor(rnd() * 3)]
    }, { cast: false })
    // clumps she can see from afar
    for (let i = 0; i < (season === 'winter' ? 0 : phone ? 26 : 44); i++) {
      const x = 8 + rnd() * (W - 16), y = ground(x) + 8 + rnd() * (H - ground(x) - 14)
      if (Math.abs(x - G.x) < G.w / 2 + 6 && y > G.y - 60 && y < G.y + 12) continue
      standing(...spot(x, y), () => tuft(season, 0.9 + rnd() * 0.4))
    }
    extras(season, hill, spot)
    // trees on the shoulders of the hill
    const trees = phone ? [[0.045, 46, 1], [0.135, 34, 0], [0.955, 42, 1], [0.86, 30, 0]] : [[0.035, 48, 1], [0.082, 34, 0], [0.13, 42, 1], [0.972, 40, 0]]
    for (const [u, h, round] of trees) standing(...spot(u * W, ground(u * W) + 5), () => (round ? roundTree(season, h) : pine(season, h)))
    const fenced = standing(...spot(F.x, F.y), () => fence(season), F.scale)
    const [sx, sy, sz] = spot(G.x, G.y + 2)
    const played = standing(sx, sy, sz + (phone ? 12 : 17), () => shell(season, G.w, phone))
    built = { fence: fenced, shell: played }
  })
  const cam = new T.OrthographicCamera(0, W, -y0, -H, 1, 6000)
  cam.position.z = 3000
  const wob = lights(scene, {})
  scene.traverse((o) => o.isDirectionalLight && o.target.position.set(W / 2, -H * 0.8, 200))
  const lamp = new T.PointLight('#ffb765', phone ? 42 : 62, phone ? 170 : 290, 1)
  const [gx, gy, gz] = spot(G.x, G.y)
  lamp.position.set(gx, gy + G.w * 0.2, gz + (phone ? 36 : 50))
  scene.add(lamp)
  return { scene, cam, wob, y0, S, W, H, hill, built }
}
function extras(season, hill, spot) {
  const { W, H, phone, ground, fence: F, stage: G } = hill
  const free = () => { for (;;) { const x = 6 + rnd() * (W - 12), y = ground(x) + 10 + rnd() * (H - ground(x) - 14); if (!(Math.abs(x - G.x) < G.w / 2 + 8 && y > G.y - 60 && y < G.y + 14)) return [x, y] } }
  const flower = (c, eye, s, n = 5) => {
    cord([[0, -1, 0], [0.4, 5, 0]], 0.38, std('#5f9a55'), { seg: 8, rad: 6 })
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ball(1.25, std(c, { roughness: 0.9, emissive: c, emissiveIntensity: 0.22 }), 0.4 + Math.cos(a) * 1.45, 6 + Math.sin(a) * 1.45, 0.6, { s: [1, 1, 0.55] }) }
    ball(0.95, std(eye), 0.4, 6, 1.2)
  }
  const m = phone ? 22 : 40
  if (season === 'spring') for (let i = 0; i < m; i++) { const [x, y] = free(); const c = ['#fff3f0', '#f6c3d2', '#f7e08a'][i % 3]; standing(...spot(x, y), () => flower(c, i % 3 === 2 ? '#e9a93f' : '#f4cf5c'), 0.8 + rnd() * 0.35) }
  if (season === 'summer') for (let i = 0; i < m; i++) {
    const [x, y] = free()
    standing(...spot(x, y), () => {
      if (i % 3) return flower(i % 3 === 1 ? '#fdf8ee' : '#e4705c', i % 3 === 1 ? '#f1bf45' : '#4b3340', 1, i % 3 === 1 ? 8 : 5)
      for (const a of [-0.35, 0, 0.35]) { cord([[0, -1, 0], [Math.sin(a) * 6, 6, 0]], 0.35, std('#6a9a63'), { seg: 6, rad: 6 }); for (let j = 0; j < 4; j++) ball(0.95 - j * 0.12, std('#a88be0', { roughness: 1 }), Math.sin(a) * (6 + j * 1.2), 6 + j * 1.35, 0) }
    }, 0.8 + rnd() * 0.35)
  }
  if (season === 'autumn') {
    const leaf = leafShape(5.4, 2.1, { bend: 0.15 })
    const L = LOOK.autumn.leaf
    for (let i = 0; i < m * 3; i++) {
      const near = i % 2, x = near ? W * (rnd() < 0.7 ? rnd() * 0.24 : 0.9 + rnd() * 0.1) : rnd() * W, y = ground(x) + 5 + rnd() * (near ? 40 : H - ground(x) - 8)
      const [px, py, pz] = spot(x, y)
      put(leaf, std(L[i % 3], { roughness: 0.85, side: T.DoubleSide }), px, py + 1, pz + 4, { r: [-0.5 + rnd() * 0.6, rnd() - 0.5, rnd() * 6] })
    }
    for (const [dx, dy, s] of [[-29, 4, 1], [-40, 8, 0.72]]) standing(...spot(F.x + dx, F.y + dy), () => {
      const o = std('#dd7f32', { roughness: 0.6, clearcoat: 0.2 })
      for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU; ball(4.4, o, Math.cos(a) * 3.6, 4.6, Math.sin(a) * 3.6, { s: [1, 1.15, 1] }) }
      cord([[0, 8.6, 0], [0.8, 11.6, 0.4]], 0.9, std('#6f8a4a'))
    }, s)
    for (let i = 0; i < 5; i++) { const [x, y] = free(); standing(...spot(x, y), () => { lathe([[0.001, 0], [1.5, 0], [1.1, 2], [1.1, 4.6]], std('#f3e6d0')); lathe([[4, 4], [3.8, 5.4], [2.2, 7.4], [0.001, 8]], std('#c24a3a', { roughness: 0.5 })); for (const [a, b] of [[-1.6, 6.4], [1.2, 6.9], [0.2, 5.6], [2.6, 5.5]]) ball(0.55, std('#fff4e2'), a, b, 2.7 - Math.abs(a) * 0.4) }, 0.85) }
  }
  if (season === 'winter') {
    // soft drifts of the same snow, and a glitter here and there
    const snow = std('#8e95b0', { roughness: 1 })
    for (let i = 0; i < m * 0.45; i++) { const [x, y] = free(); const [px, py, pz] = spot(x, y); const q = 7 + rnd() * 9; ball(q, snow, px, py - q * 0.5, pz - q * 0.6, { s: [2.4, 0.75, 1.2], r: [TILT, 0, 0], cast: false }) }
    many(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: '#eef3ff' }), m * 7, (i, o) => { const [x, y] = free(); const [px, py, pz] = spot(x, y); o.position.set(px, py, pz + 14); o.scale.setScalar(0.28 + rnd() ** 3 * 0.55) }, { cast: false })
  }
}

const white = new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide })
function cut(scene, cam, w, h, move, q = 0.82, samples = 36) {
  const pic = shoot(scene, cam, w, h, { move, samples })
  const was = new Map()
  scene.traverse((o) => { if (o.material) { was.set(o, [o.material, o.instanceColor]); if (o.isInstancedMesh) o.instanceColor = null; o.material = white } })
  const bg = scene.background, e = scene.environment
  scene.background = new T.Color('#000'); scene.environment = null
  const m = shoot(scene, cam, w, h, { seen: false, move, samples: 16 })
  for (const [o, [a, b]] of was) { o.material = a; if (b) o.instanceColor = b }
  scene.background = bg; scene.environment = e
  let [x0, y0, x1, y1] = [w, h, 0, 0]
  for (let p = 0; p < w * h; p++) { const a = m.data[p * 4]; pic.data[p * 4 + 3] = a; if (a > 6) { const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } }
  const c = document.createElement('canvas'); c.width = w; c.height = h
  c.getContext('2d').putImageData(pic, 0, 0)
  return { url: c.toDataURL('image/webp', q), w, h, own: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], canvas: c }
}
/** Where a part of it stands in the drawing: x, y, width, height. */
const placeOf = (o) => {
  o.updateWorldMatrix(true, true)
  const b = new T.Box3().setFromObject(o)
  return [b.min.x, -b.max.y, b.max.x - b.min.x, b.max.y - b.min.y].map((v) => Math.round(v * 10) / 10)
}
/** The colour in the middle of a piece of a picture, and its darkest and lightest tenth. */
function tones(c, x, y, w, h) {
  const d = c.getContext('2d').getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data
  const px = []
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) px.push([d[i], d[i + 1], d[i + 2]])
  px.sort((a, b) => 2 * a[0] + 5 * a[1] + a[2] - (2 * b[0] + 5 * b[1] + b[2]))
  const at = (from, to) => {
    const part = px.slice(Math.floor(px.length * from), Math.ceil(px.length * to))
    return '#' + [0, 1, 2].map((j) => Math.round(part.reduce((n, p) => n + p[j], 0) / part.length).toString(16).padStart(2, '0')).join('')
  }
  return [at(0.45, 0.55), at(0, 0.1), at(0.9, 1)]
}
window.hill = (season, size) => {
  const { scene, cam, wob, y0, S, W, H, hill, built } = build(season, size)
  const k = S.px / W
  const { canvas, ...pic } = cut(scene, cam, S.px, Math.round((H - y0) * k), wob, 0.8)
  const { fence: F, stage: G, top, ground } = hill
  const at = { size: [W, H], from: y0, top, edge: [0, W / 2, W].map(ground), fence: [F.x, F.y, F.scale], stage: [G.x, G.y, G.w], fenceBox: placeOf(built.fence), shellBox: placeOf(built.shell) }
  // where the flock stands
  return { ...pic, at, tones: tones(canvas, pic.w * 0.35, (H * 0.78 - y0) * k, pic.w * 0.4, H * 0.2 * k) }
}
/** A thing by itself, `span` units wide and high round (0, cy). */
function alone(make, span, px, { warm = false, cy = 0, moon = 2.6, fill = 0.9, tilt = true, bg = '#33346f', high = span, flat = false } = {}) {
  const scene = new T.Scene(); scene.background = new T.Color(bg)
  into(scene, () => (tilt ? standing(0, 0, 0, make) : part(0, 0, 0, make)))
  const cam = new T.OrthographicCamera(-span / 2, span / 2, cy + high / 2, cy - high / 2, 1, 4000)
  cam.position.z = 2000
  const wob = lights(scene, { moon, fill, extent: span })
  if (flat) {
    const [parts, black] = [new T.MeshBasicMaterial({ vertexColors: true }), new T.MeshBasicMaterial({ color: '#000' })]
    scene.traverse((o) => { if (o.material) o.material = o.isSkinnedMesh ? parts : black })
    return shoot(scene, cam, px, Math.round(px * high / span), { seen: false, move: wob, samples: 12 })
  }
  if (warm) scene.traverse((o) => o.isLight && o.color.set('#fff0d0'))
  return cut(scene, cam, px, Math.round(px * high / span), wob, 0.86)
}
window.cloud = (i) => { reseed('cloud' + i); return alone(() => {
  const m = std('#bdb8e2', { roughness: 1, sheen: 0.5 })
  const P = [[[-22, 0, 9], [-10, 5, 12], [5, 8, 14], [19, 3, 11], [30, -1, 7], [-2, -1, 11], [12, -2, 10]], [[-20, -1, 8], [-8, 4, 11], [7, 3, 12], [20, -1, 8], [0, -2, 9]], [[-26, -2, 7], [-14, 2, 10], [0, 7, 13], [14, 5, 12], [26, 0, 9], [5, -2, 10], [-8, -2, 9]]][i]
  for (const [x, y, r] of P) ball(r, m, x, y, (r - 10) * 0.8, { s: [1.12, 0.88, 0.8] })
}, 84, 252, { high: 46, tilt: false, moon: 1.7, fill: 0.6 }) }
window.star = () => alone(() => put(inflated(star(9, 0.62), 8), std('#ffd976', { emissive: '#ffbf45', emissiveIntensity: 0.75, roughness: 0.45, clearcoat: 0.4 }), 0, 0, 0), 24, 96, { tilt: false, bg: '#b98a3a', moon: 2, fill: 1.6 })
window.moon = (f) => {
  reseed('moon')
  const scene = new T.Scene(); scene.background = new T.Color('#1a2050')
  into(scene, () => {
    const g = new T.SphereGeometry(28, 200, 140), a = g.attributes.position, v = new T.Vector3()
    const C = [[-0.35, 0.35, 0.3], [0.3, 0.5, 0.17], [0.42, -0.1, 0.24], [-0.1, -0.3, 0.2], [-0.5, -0.25, 0.14], [0.15, -0.6, 0.18], [0.05, 0.12, 0.12], [-0.12, 0.7, 0.13], [0.62, 0.28, 0.11]].map(([x, y, r]) => [new T.Vector3(x, y, Math.sqrt(1 - x * x - y * y)), r])
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); let h = 0; for (const [c, r] of C) { const d = v.distanceTo(c) / r; if (d < 1.35) h += d < 1 ? -r * 4.2 * (1 - d * d) + 0 : 0; if (d > 0.75 && d < 1.35) h += r * 2.1 * Math.cos(((d - 1.05) / 0.3) * Math.PI / 2) } a.setXYZ(i, v.x * (28 + h), v.y * (28 + h), v.z * (28 + h)) }
    g.computeVertexNormals()
    put(g, std('#fff0c4', { roughness: 0.85 }), 0, 0, 0, { cast: false })
  })
  const an = f * TAU
  const sun = new T.DirectionalLight('#fff3d2', 3.4)
  scene.add(sun, new T.HemisphereLight('#7d86e8', '#4a4fa8', 0.55))
  const cam = new T.OrthographicCamera(-31, 31, 31, -31, 1, 400); cam.position.z = 200
  return cut(scene, cam, 192, 192, (i) => { const w = ((i % 12) / 12 - 0.5) * 0.35; sun.position.set(Math.sin(an + w) * 100, 14, -Math.cos(an + w) * 100) }, 0.86)
}
window.tuft = (season) => { reseed('tuft'); return alone(() => tuft(season, 1.3, 7), 16, 64, { cy: 3 }) }
/** Her dog as she lies in the nook, and at the right where her coat, feathering and nose are (`coated.ts`). */
window.dog = () => {
  const px = 360
  const make = (colours) => () => part(0, 0, 0, (g) => { const it = dog('lie', 60, colours); it.rotation.y = -0.4; g.add(it) })
  const { canvas } = alone(make(), 90, px, { cy: 14, moon: 1.8, fill: 1.5, warm: true })
  const map = alone(make(MAP), 90, px, { cy: 14, bg: '#000', flat: true })
  const c = document.createElement('canvas')
  c.width = px * 2
  c.height = px
  const g = c.getContext('2d')
  g.drawImage(canvas, 0, 0)
  g.putImageData(map, px, 0)
  return { url: c.toDataURL('image/webp', 0.86), w: px * 2, h: px }
}
window.sleepmoon = () => { reseed('sm'); return alone(() => {
  const s0 = std('#f6d98c', { roughness: 0.6, clearcoat: 0.25 })
  const n = 60, arc = (t) => { const a = 0.75 + t * (TAU - 1.5) + 0.25; return new T.Vector3(Math.cos(a) * 15, Math.sin(a) * 15, 0) }
  for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4); ball(0.7 + 6.6 * Math.sin(Math.PI * t) ** 0.85, i ? s0 : s0, ...arc(t).toArray(), { s: [1, 1, 0.85], cast: false }) }
  tube([[-17.4, 0.6, 5.9], [-15.3, -1.2, 6.5], [-13, 0, 6.3]], 0.55, std('#5b4330'), { seg: 16 })
  ball(1.7, std('#efa78f', { roughness: 1 }), -11.2, -4.8, 5.9, { s: [1.2, 0.8, 0.3] })
}, 50, 300, { tilt: false, moon: 2, fill: 1.5, warm: true, bg: '#8d7a63' }) }
window.blanket = (c) => { reseed('b'); const { canvas, ...pic } = alone(() => {
  const col = [shade(c, 0), shade(c, 0.03), shade(c, -0.02)]
  knit((u, v) => [(u - 0.5) * 60 , -18 + v * 28 + Math.sin(u * 7) * 0.6, 1 + 1.5 * Math.sin(u * 9 + 1) * (1 - v * 0.5)], 20, 11, wool('#fff'), { fat: 0.98, colour: (u, v, r, k) => col[(r * 3 + k) % 3] })
  put(new T.PlaneGeometry(59, 29), wool(shade(c, -0.12)), 0, -4, -2)
  knit((u, v) => { const a = v * Math.PI * 1.3 - 0.5; return [(u - 0.5) * 61, 10 + Math.sin(a) * 4.6 + Math.sin(u * 7) * 0.6, 3 + Math.cos(a) * 3.4] }, 20, 5, wool('#fff'), { fat: 0.98, colour: () => '#f4e8d0' })
}, 64, 224, { tilt: false, high: 44, moon: 1.8, fill: 1.5, warm: true, bg: '#6b5a66' })
  // under the month
  return { ...pic, tones: tones(canvas, pic.w * 0.2, pic.h * 0.5, pic.w * 0.6, pic.h * 0.28) }
}
window.plank = () => { reseed('plank'); return alone(() => { box(596, 14, 60, wood('#b98455', { along: true }), 0, 0, 0, 5) }, 600, 1200, { high: 24, moon: 1.8, fill: 1.6, bg: '#6b4f3a' }) }
/** The "+N" sign: a board with round corners on two straps; the number is the page's own text. */
window.sign = () => { reseed('sign'); return alone(() => {
  for (const x of [-8, 8]) cord([[x, 6, 1.5], [x, 12, 1]], 0.8, std('#4a3322', { roughness: 0.9 }))
  box(27, 14.5, 3.4, wood('#80573a', { along: true, bump: 0.5 }), 0, 0, 0, 1.6)
  for (const x of [-8, 8]) ball(0.9, brass(), x, 5.2, 1.9)
}, 30, 180, { tilt: false, cy: 2, high: 24, moon: 1.8, fill: 1.5, warm: true, bg: '#6b4f3a' }) }
window.nightReady = true
