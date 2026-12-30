// The page scripts/render-nook.mjs opens. It renders the empty room, then the room with one piece in it, and
// cuts that piece out together with its shadow (T-0278 §2), so all pictures laid over each other are one room.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { COATED } from './dog.js'
import { PIECES } from './pieces.js'
import { T, into, reseed } from './kit.js'
import { ALONE, LAYOUTS, room } from './room.js'
import { SEASONS, VIEW, view } from './view.js'

const QUALITY = 0.82
const SAMPLES = 36
/** Shadow lighter than this is nothing, and costs only bytes. */
const FAINT = 0.022
/** Shadow comes in steps of 6 of 255: nobody sees them, and it is what weighs most in a file. A glow needs finer ones. */
const STEP = 6
const GLOW = 3

const ren = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true })
ren.shadowMap.enabled = true
ren.shadowMap.type = T.PCFShadowMap
ren.toneMapping = T.ACESFilmicToneMapping
ren.autoClear = true
const sky = new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture

// ---- one picture: many of them averaged, with the lights a little elsewhere each time ------------
const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
const flat = new T.Scene().add(quad)
const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const vertexShader = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const addUp = new T.ShaderMaterial({
  uniforms: { t: { value: null }, k: { value: 1 / SAMPLES } },
  vertexShader,
  fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*k;}',
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, depthTest: false, depthWrite: false, transparent: true,
})
const show = (end) => new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader, fragmentShader: `uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);${end}}`, depthTest: false, blending: T.NoBlending })
const asSeen = show('\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n')
const asIs = show('')
let sum, one
function targets(w, h) {
  if (sum?.width === w && sum.height === h) return
  sum?.dispose()
  one?.dispose()
  const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }
  sum = new T.WebGLRenderTarget(w, h, { ...o, type: T.FloatType })
  one = new T.WebGLRenderTarget(w, h, { ...o, type: T.HalfFloatType, samples: 4 })
}
/** Evenly spread numbers from 0 to 1. */
const halton = (i, b) => {
  let [f, r] = [1, 0]
  for (let k = i + 1; k > 0; k = Math.floor(k / b)) r += (f /= b) * (k % b)
  return r
}
export function shoot(scene, cam, w, h, { move, seen = true, samples = SAMPLES } = {}) {
  ren.setPixelRatio(1)
  ren.setSize(w, h, false)
  targets(w, h)
  ren.setRenderTarget(sum)
  ren.setClearColor(0, 0)
  ren.clear()
  addUp.uniforms.k.value = 1 / samples
  for (let i = 0; i < samples; i++) {
    move?.(i, samples)
    cam.setViewOffset(w, h, halton(i, 2) - 0.5, halton(i, 3) - 0.5, w, h)
    ren.autoClear = true
    ren.setRenderTarget(one)
    ren.render(scene, cam)
    addUp.uniforms.t.value = one.texture
    quad.material = addUp
    ren.autoClear = false
    ren.setRenderTarget(sum)
    ren.render(flat, flatCam)
  }
  cam.clearViewOffset()
  quad.material = seen ? asSeen : asIs
  quad.material.uniforms.t.value = sum.texture
  ren.setRenderTarget(null)
  ren.render(flat, flatCam)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(ren.domElement, 0, 0)
  return g.getImageData(0, 0, w, h)
}

// ---- the room with its light ---------------------------------------------------------------------
const stages = new Map()
function stage(lay, evening) {
  const key = lay + evening
  if (stages.has(key)) return stages.get(key)
  const L = { ...LAYOUTS[lay], tall: lay === 'tall' }
  const scene = new T.Scene()
  scene.background = new T.Color('#c7a0a6')
  scene.environment = sky
  scene.environmentIntensity = evening ? 0.13 : 0.5
  const glass = room(L, scene)
  const cam = new T.PerspectiveCamera(L.fov, L.w / L.h, 0.1, 40)
  cam.position.set(...L.cam)
  cam.lookAt(...L.at)

  const sun = new T.DirectionalLight(evening ? '#8f9be0' : '#ffe2b8', evening ? 0.35 : 2.5)
  const from = evening ? [-2, 4, 3] : [2.6, 3.6, 4]
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 0.1, far: 14 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.012
  const hemi = new T.HemisphereLight(evening ? '#ffcfa0' : '#fff3e2', '#8a5a48', (evening ? 0.32 : 0.75) * 0.6)
  // the rest of the light from above comes from all sides in turn: soft dark places under and behind things
  const above = new T.DirectionalLight(evening ? '#ffcfa0' : '#fff3e2', (evening ? 0.32 : 0.75) * 0.62)
  above.castShadow = true
  above.shadow.mapSize.set(2048, 2048)
  Object.assign(above.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 0.1, far: 16 })
  above.shadow.bias = -0.0006
  above.shadow.normalBias = 0.016
  scene.add(sun, hemi, above, above.target)
  // the lamp's light is always there in the evening and always the same, whichever lamp stands there
  const lamp = evening ? new T.PointLight('#ffb468', 5.2, 6, 1.7) : null
  if (lamp) {
    lamp.castShadow = true
    lamp.shadow.mapSize.set(1024, 1024)
    lamp.shadow.bias = -0.002
    lamp.shadow.normalBias = 0.01
    lamp.shadow.intensity = 0.35
    scene.add(lamp)
  }
  const move = (i, n) => {
    const [a, r] = [halton(i, 5) * Math.PI * 2, Math.sqrt((i + 0.5) / n)]
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
    sun.position.set(from[0] + x * 0.2, from[1] + y * 0.2, from[2] - x * 0.1)
    // over the open side of the room: walls keep nothing out
    const [turn, high] = [(halton(i, 7) - 0.5) * 2.6, 0.25 + 0.75 * halton(i, 2)]
    const flatly = Math.sqrt(1 - high * high)
    above.position.set(Math.sin(turn) * flatly * 7, high * 7, Math.cos(turn) * flatly * 7)
    lamp?.position.set(L.light[0] + x * 0.09, L.light[1] + y * 0.09, L.light[2] + (halton(i, 11) - 0.5) * 0.14)
  }
  const s = { L, scene, cam, glass, move, evening }
  stages.set(key, s)
  s.empty = shoot(scene, cam, L.w, L.h, { move })
  return s
}

const black = new T.MeshBasicMaterial({ color: '#000', side: T.DoubleSide })
const whites = new Map()
/** White, as see-through as it is: glass half, a glow a little. */
function white(m) {
  const key = `${m.transparent}${m.opacity}${m.map?.uuid}${m.isSpriteMaterial}`
  if (!m.transparent) return (whites.get('plain') ?? whites.set('plain', new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide })).get('plain'))
  if (!whites.has(key)) whites.set(key, m.isSpriteMaterial ? new T.SpriteMaterial({ color: '#fff', map: m.map, opacity: m.opacity, transparent: true, depthWrite: false }) : new T.MeshBasicMaterial({ color: '#fff', opacity: m.opacity, transparent: true, depthWrite: m.depthWrite, side: m.side }))
  return whites.get(key)
}
/** How much of each pixel is `what`, in black and white. */
function mask({ L, scene, cam, move }, what, samples = SAMPLES) {
  const was = new Map()
  const mine = new Set()
  what.traverse((o) => mine.add(o))
  scene.traverse((o) => {
    if (!o.material) return
    // the colours of many small parts would dim the white
    was.set(o, [o.material, o.instanceColor])
    if (o.isInstancedMesh) o.instanceColor = null
    o.material = mine.has(o) ? (Array.isArray(o.material) ? o.material.map(white) : white(o.material)) : black
  })
  const [bg, env] = [scene.background, scene.environment]
  scene.background = new T.Color('#000')
  scene.environment = null
  ren.shadowMap.enabled = false
  const m = shoot(scene, cam, L.w, L.h, { seen: false, move, samples })
  ren.shadowMap.enabled = true
  scene.background = bg
  scene.environment = env
  for (const [o, [mat, colours]] of was) {
    o.material = mat
    if (colours) o.instanceColor = colours
  }
  return m
}

/** The most a picture may weigh; a busy one (wicker) is packed a little tighter to stay under it. */
const MOST = 35000
/** The same for the room's own things and for the views, which are there from the first day. */
const OWN = 24500
const OUTSIDE = 14500
const file = (image, box = { x: 0, y: 0, w: image.width, h: image.height }, q = QUALITY, most = Infinity, least = 0.5) => {
  const c = document.createElement('canvas')
  c.width = box.w
  c.height = box.h
  c.getContext('2d').putImageData(image, -box.x, -box.y)
  for (;;) {
    const url = c.toDataURL('image/webp', q)
    if (url.length * 0.75 < most || q < least) return url
    q -= 0.04
  }
}

/** The empty room with a hole where the glass is, and where that hole is. */
window.room = (lay, light, q) => {
  const s = stage(lay, light === 'evening')
  const m = mask(s, s.glass).data
  const out = new ImageData(new Uint8ClampedArray(s.empty.data), s.L.w, s.L.h)
  const d = out.data
  const hole = edges(s.L.w, s.L.h, (p) => m[p * 4] > 8)
  for (let i = 0; i < d.length; i += 4) {
    const a = 1 - m[i] / 255
    for (let j = 0; j < 3; j++) d[i + j] = a > 0.02 ? d[i + j] / a : 0
    d[i + 3] = a * 255
  }
  return { url: file(out, undefined, q), w: s.L.w, h: s.L.h, hole: [hole.x, hole.y, hole.w, hole.h] }
}

function edges(w, h, is) {
  let [x0, y0, x1, y1] = [w, h, -1, -1]
  for (let y = 0, p = 0; y < h; y++)
    for (let x = 0; x < w; x++, p++)
      if (is(p)) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** The shadow without its grain (the wall's and floor's own pattern), but not over the edge of the piece. */
function soft(from, M, w, h, r = 2) {
  let a = from
  for (const [step, n, lines] of [[1, w, h], [w, h, w], [1, w, h], [w, h, w]]) {
    const b = new Float32Array(a.length)
    const next = step === 1 ? w : 1
    for (let l = 0; l < lines; l++)
      for (let i = 0; i < n; i++) {
        const p = l * next + i * step
        let [s, k] = [0, 0]
        for (let q = Math.max(0, i - r); q <= Math.min(n - 1, i + r); q++) {
          const o = l * next + q * step
          if (M[o * 4] > 1) continue
          s += a[o]
          k++
        }
        b[p] = k && M[p * 4] <= 1 ? s / k : a[p]
      }
    a = b
  }
  return a
}

export function cut(s, make, fine = true) {
  const { L, scene, cam, move, evening } = s
  const thing = new T.Group()
  into(thing, () => make(L, evening))
  scene.add(thing)
  const A = s.empty.data
  const full = shoot(scene, cam, L.w, L.h, { move })
  const B = full.data
  const M = mask(s, thing).data
  scene.remove(thing)
  thing.traverse((o) => {
    o.geometry?.dispose()
    o.isInstancedMesh && o.dispose()
  })
  const out = new ImageData(L.w, L.h)
  const d = out.data
  const shadow = soft(Float32Array.from({ length: L.w * L.h }, (_, p) => 1 - (B[p * 4] + B[p * 4 + 1] + B[p * 4 + 2] + 3) / (A[p * 4] + A[p * 4 + 1] + A[p * 4 + 2] + 3)), M, L.w, L.h)
  for (let i = 0; i < d.length; i += 4) {
    const m = M[i] / 255
    const dark = shadow[i / 4]
    const full = Math.max(m, dark > FAINT ? (dark - FAINT) / (1 - FAINT) : 0)
    const glows = m > 0.004 && fine
    const step = glows ? GLOW : m > 0.004 ? STEP * 2 : STEP
    const a = full > 0.97 ? full : ((glows ? Math.ceil : Math.round)((full * 255) / step) * step) / 255
    if (a < 0.004) continue
    if (m > 0.004) for (let j = 0; j < 3; j++) d[i + j] = (B[i + j] - (1 - a) * A[i + j]) / a
    d[i + 3] = a * 255
  }
  const all = edges(L.w, L.h, (p) => d[p * 4 + 3] > 0)
  const own = edges(L.w, L.h, (p) => M[p * 4] > 90)
  return { out, all, own, full }
}

/** Where her dog's coat (red), feathering (green) and nose (blue) are. */
function coat({ L, scene, cam, move }, id) {
  const thing = new T.Group()
  into(thing, () => PIECES[id](L, false, true))
  scene.add(thing)
  const parts = new T.MeshBasicMaterial({ vertexColors: true })
  const was = []
  scene.traverse((o) => {
    if (!o.material) return
    was.push([o, o.material])
    o.material = o.isSkinnedMesh ? parts : black
  })
  const { background, environment } = scene
  Object.assign(scene, { background: new T.Color('#000'), environment: null })
  ren.shadowMap.enabled = false
  const map = shoot(scene, cam, L.w, L.h, { seen: false, move, samples: 12 })
  ren.shadowMap.enabled = true
  Object.assign(scene, { background, environment })
  for (const [o, m] of was) o.material = m
  scene.remove(thing)
  return map
}
/** The picture and at its right the map of her colours. */
function beside(a, b, { x, y, w, h }) {
  const c = document.createElement('canvas')
  c.width = w * 2
  c.height = h
  const g = c.getContext('2d')
  g.putImageData(a, -x, -y, x, y, w, h)
  g.putImageData(b, w - x, -y, x, y, w, h)
  return g.getImageData(0, 0, w * 2, h)
}

const boxOf = (b) => [b.x, b.y, b.w, b.h]
window.piece = (lay, light, id, q) => {
  const s = stage(lay, light === 'evening')
  const { out, all, own } = cut(s, (L, lit) => {
    reseed(id)
    PIECES[id](L, lit)
    // its many small glows show no steps, and would weigh too much
  }, id !== 'fairy-lights')
  if (COATED.includes(id)) return { url: file(beside(out, coat(s, id), all), undefined, q, MOST), box: boxOf(all), own: boxOf(own), map: true }
  return { url: file(out, all, q, id.startsWith('own-') ? OWN : MOST), box: boxOf(all), own: boxOf(own) }
}
// ---- a piece by itself, for the pick window, the sheets and the Basket --------------------------
/** From how high it is seen: a rug from above, what hangs on a wall straight on. */
const VIEWED = [[/rug$|runner$/, 0.95], [/^(sea|map|cat-portrait|mountain|flower-sketch|cuckoo|bunting|woven|round-mirror|dried|fairy|paper-star|paper-cranes|moon)/, 0.06], [/shelf$|^row-of|^photo/, 0.16], [/cushion$/, 0.1], [/lamp$|lantern$/, 0.1]]
const SMALL = 3900
const FILLED = 0.94
let alone
function byItself() {
  if (alone) return alone
  const scene = new T.Scene()
  scene.background = new T.Color('#c9a5a5')
  scene.environment = sky
  scene.environmentIntensity = 0.62
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 40)
  const sun = new T.DirectionalLight('#ffe2b8', 2.4)
  const above = new T.DirectionalLight('#fff3e2', 0.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.1, far: 14 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.01
  scene.add(sun, sun.target, new T.HemisphereLight('#fff3e2', '#9a6a58', 0.7), above, above.target)
  return (alone = { L: ALONE, scene, cam, sun, above, evening: false })
}
window.small = (id, q) => {
  const s = byItself()
  const make = (L) => (reseed(id), PIECES[id](L, false))
  // where it is, to look right at its middle
  const thing = new T.Group()
  into(thing, () => make(ALONE))
  s.scene.add(thing)
  thing.updateWorldMatrix(true, true)
  const mid = new T.Box3().setFromObject(thing).getCenter(new T.Vector3())
  const high = VIEWED.find(([re]) => re.test(id))?.[1] ?? 0.3
  s.cam.position.copy(mid).add(new T.Vector3(0, Math.sin(high) * 8, Math.cos(high) * 8))
  s.cam.lookAt(mid)
  s.sun.target.position.copy(mid)
  s.above.target.position.copy(mid)
  s.above.position.copy(mid).add(new T.Vector3(-1.5, 5, 3))
  s.move = (i, n) => {
    const [a, r] = [halton(i, 5) * Math.PI * 2, Math.sqrt((i + 0.5) / n) * 0.35]
    s.sun.position.copy(mid).add(new T.Vector3(2.6 + Math.cos(a) * r, 3.6 + Math.sin(a) * r, 4))
  }
  const see = (x, y, half) => {
    Object.assign(s.cam, { left: x - half, right: x + half, top: y + half, bottom: y - half })
    s.cam.updateProjectionMatrix()
  }
  // seen small first, to know how large it is
  see(0, 0, 2)
  const all = mask(s, thing, 4).data
  s.scene.remove(thing)
  const b = edges(240, 240, (p) => all[p * 4] > 40)
  const unit = 4 / 240
  see((b.x + b.w / 2 - 120) * unit, (120 - b.y - b.h / 2) * unit, (Math.max(b.w, b.h) * unit) / 2 / FILLED)
  s.empty = shoot(s.scene, s.cam, 240, 240, { move: s.move })
  const { out, own } = cut(s, make)
  // its edge in eight steps: smooth enough at a third of its size, and an edge of wicker or leaves weighs the most
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = Math.round(Math.round(out.data[i] / 36.43) * 36.43)
  const picture = COATED.includes(id) ? beside(out, coat(s, id), { x: 0, y: 0, w: 240, h: 240 }) : out
  return { url: file(picture, undefined, q, SMALL, 0.36), own: boxOf(own) }
}
window.smalls = Object.keys(PIECES).filter((id) => !/^(own-|open-book|her-dog)/.test(id))

/** For looking at: the room with these pieces laid over each other as the page does it, or rendered as one. */
window.look = (lay, light, ids, { real = false, crop } = {}) => {
  const s = stage(lay, light === 'evening')
  const c = document.createElement('canvas')
  c.width = s.L.w
  c.height = s.L.h
  const g = c.getContext('2d')
  g.putImageData(s.empty, 0, 0)
  for (const id of ids) {
    const { out, full } = cut(s, (L, lit) => {
      reseed(id)
      PIECES[id](L, lit)
    })
    const t = document.createElement('canvas')
    t.width = c.width
    t.height = c.height
    t.getContext('2d').putImageData(real ? full : out, 0, 0)
    g.drawImage(t, 0, 0)
  }
  if (!crop) return c.toDataURL('image/jpeg', 0.92)
  const [x, y, w, h] = crop
  const t = document.createElement('canvas')
  t.width = w * c.width
  t.height = h * c.height
  t.getContext('2d').drawImage(c, -x * c.width, -y * c.height)
  return t.toDataURL('image/jpeg', 0.92)
}
/** The most any piece of `back` disappears behind one of `front`, as a share of itself: [share, which, behind which]. */
const shapes = new Map()
window.hidden = (lay, back, front) => {
  const s = stage(lay, false)
  const shape = (id) => {
    const key = lay + id
    if (!shapes.has(key)) {
      const thing = new T.Group()
      into(thing, () => (reseed(id), PIECES[id](s.L, false)))
      s.scene.add(thing)
      const m = mask(s, thing, 4).data
      s.scene.remove(thing)
      shapes.set(key, Uint8Array.from({ length: m.length / 4 }, (_, i) => Number(m[i * 4] > 90)))
    }
    return shapes.get(key)
  }
  let worst = [0, '', '']
  for (const b of back)
    for (const f of front) {
      const [B, F] = [shape(b), shape(f)]
      let [all, gone] = [0, 0]
      for (let i = 0; i < B.length; i++) if (B[i]) { all++; gone += F[i] }
      const share = Math.round((gone / all) * 100) / 100
      if (share > worst[0]) worst = [share, b, f]
    }
  return worst
}

/** What she sees outside, square: `spring-day` to `winter-evening`. */
window.view = (name) => {
  reseed('view')
  const { scene, cam, move } = view(...name.split('-'))
  scene.environment = sky
  return { url: file(shoot(scene, cam, VIEW, VIEW, { move }), undefined, 0.8, OUTSIDE) }
}
window.views = SEASONS.flatMap((s) => [`${s}-day`, `${s}-evening`])
window.ids = Object.keys(PIECES)
window.ready = true
