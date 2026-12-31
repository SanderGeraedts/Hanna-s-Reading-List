// The Sweet shop's jars and sweets as round toys (T-0279), and the pieces of the shop round them.
// A jar is measured in units (an XL is 76 high), the shop's pieces in px of a wide screen, 2 to a unit.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { SLEEP_FILLS, seedOf, seeded, shade } from './small.js'
import { T, put, shoot, sky, std, studio } from './stage.js'

const SAMPLES = Number(new URLSearchParams(location.search).get('samples') ?? 96)

// ---- sweets, each about 1 in radius ---------------------------------------------------------------
/** A ball, pushed into shape: `f` answers where each point of the ball goes. */
function ball(f, detail = 14) {
  let g = new T.IcosahedronGeometry(1, detail)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-4)
  const p = g.attributes.position
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(v.fromBufferAttribute(p, i)))
  g.computeVertexNormals()
  return g
}
/** A shape of flat sides with soft edges: `p` higher is sharper. */
const cut = (sides, p) => (v) => {
  let k = 0
  for (const [x, y, z, h] of sides) k += Math.max(0, (v.x * x + v.y * y + v.z * z) / h) ** p
  const r = k ** (-1 / p)
  return [v.x * r, v.y * r, v.z * r]
}
const gemSides = [[0, 1, 0, 0.55]]
for (let i = 0; i < 6; i++) {
  const [c, s] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)]
  gemSides.push([c * 0.75, 0.66, s * 0.75, 0.74], [c * 0.72, -0.69, s * 0.72, 0.66])
}
/** A tube that gets thin at its ends, along half a circle and a bit. */
function crescent() {
  const pos = []
  const idx = []
  const [N, M] = [48, 20]
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const a = (0.24 + t * 1.52) * Math.PI
    const thick = 0.4 * Math.sin(Math.PI * (0.02 + t * 0.96)) ** 0.75
    for (let j = 0; j < M; j++) {
      const b = (j / M) * Math.PI * 2
      const r = 0.6 + Math.cos(b) * thick
      pos.push(Math.cos(a) * r + 0.14, Math.sin(a) * r, Math.sin(b) * thick * 0.85)
      if (i < N) {
        const [p, q] = [i * M + j, i * M + ((j + 1) % M)]
        idx.push(p, q, p + M, q, q + M, p + M)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** The twisted paper at one end of a wrapped sweet. */
function fan() {
  const pos = []
  const idx = []
  const [N, M] = [10, 72]
  for (let i = 0; i <= N; i++)
    for (let j = 0; j < M; j++) {
      const t = i / N
      const b = (j / M) * Math.PI * 2
      const r = (0.13 + t ** 0.8 * 0.5) * (1 + 0.2 * t * Math.cos(b * 9))
      pos.push(0.55 + t * 0.52 + 0.05 * t * Math.sin(b * 9), Math.cos(b) * r, Math.sin(b) * r * 0.75)
      if (i < N) {
        const [p, q] = [i * M + j, i * M + ((j + 1) % M)]
        idx.push(p, q, p + M, q, q + M, p + M)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const starAt = (v) => {
  const a = Math.atan2(v.y, v.x)
  const k = Math.abs((((a / Math.PI) * 5 - 2.5) % 2 + 2) % 2 - 1) // 1 at a point, 0 between two
  const soft = 0.62 + 0.42 * Math.min(1, Math.sqrt(k * k + 0.02)) ** 1.25
  return [v.x * soft, v.y * soft, v.z * 0.52]
}
const sq = (n, e) => Math.sign(n) * Math.abs(n) ** e
const SHAPES = {
  drop: ball((v) => [v.x * 0.94, (v.y < -0.35 ? -0.35 + (v.y + 0.35) * 0.35 : v.y * 1.05) + -0.15, v.z * 0.94]),
  humbug: ball((v) => [sq(v.x, 0.72) * 0.98, sq(v.y, 0.8) * 0.66, sq(v.z, 0.72) * 0.78], 22),
  heart: ball((v) => [v.x * 0.96, v.y * 0.86 + 0.6 * Math.sqrt(Math.sqrt(v.x * v.x + 0.004)) - 0.36, v.z * 0.58], 22),
  gem: ball(cut(gemSides, 26), 26),
  twist: ball((v) => [v.x * 0.66, v.y * 0.6, v.z * 0.6]),
  star: ball(starAt, 24),
  moon: crescent(),
}
const FAN = fan()
/** How a thing feels: `soft` is a satin toy (the lids), `shiny` a boiled sweet (what is in the jars). */
const FEEL = {
  soft: { roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.3, sheenRoughness: 0.5, envMapIntensity: 0.6 },
  shiny: { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 },
}
function sweet(kind, colour) {
  const g = new T.Group()
  const mat = std(colour, { ...FEEL.shiny, emissive: colour, emissiveIntensity: 0.1 })
  if (kind === 'humbug') {
    const light = new T.Color(shade(colour, 0.72))
    mat.onBeforeCompile = (s) => {
      s.uniforms.pale = { value: light }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 pale;varying vec3 vP;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,pale,smoothstep(-.06,.06,sin(vP.x*7.5+vP.y*2.2)));')
    }
  }
  put(g, SHAPES[kind], mat)
  if (kind === 'twist') {
    const paper = std(shade(colour, 0.45), { ...FEEL.shiny, side: T.DoubleSide })
    put(g, FAN, paper)
    put(g, FAN, paper, [0, 0, 0], { r: [0, Math.PI, 0] })
  }
  return g
}

// ---- the glass: almost nothing in the middle, more at its rims, and whatever shines on it ----------
let window_
function glassOf(tint, side) {
  window_ ??= studio('#000', '#000', '#000')
  const m = new T.MeshPhysicalMaterial({ color: '#000', roughness: 0.04, transparent: true, depthWrite: false, side, envMap: window_, envMapIntensity: side === T.FrontSide ? 1.6 : 0.5 })
  m.onBeforeCompile = (s) => {
    s.uniforms.tint = { value: new T.Color(tint) }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint;').replace(
      '#include <opaque_fragment>',
      `float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
       float a0 = ${side === T.FrontSide ? '.05 + .5 * rim' : '.05 + .22 * rim'};
       vec3 sp = reflectedLight.indirectSpecular; float l = max(sp.r, max(sp.g, sp.b));
       float a = clamp(a0 + l, 0., 1.);
       gl_FragColor = vec4((tint * a0 * (1. - .45 * rim) + sp) / max(a, 1e-3), a);`,
    )
  }
  return m
}
const round = (pts, n = 6) => {
  // a soft corner at every point of a profile that has a radius
  const out = []
  for (let i = 0; i < pts.length; i++) {
    const [x, y, r] = pts[i]
    if (!r) { out.push(new T.Vector2(x, y)); continue }
    const P = new T.Vector2(x, y)
    const a = new T.Vector2(...pts[i - 1]).sub(P).normalize().multiplyScalar(r).add(P)
    const b = new T.Vector2(...pts[i + 1]).sub(P).normalize().multiplyScalar(r).add(P)
    for (let k = 0; k <= n; k++) {
      const t = k / n
      out.push(new T.Vector2((1 - t) ** 2 * a.x + 2 * t * (1 - t) * P.x + t * t * b.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * P.y + t * t * b.y))
    }
  }
  return out
}

const JAR = { S: [32, 44], M: [36, 54], L: [40, 64], XL: [44, 76] }
const R_SWEET = 5.3

/** Balls dropped in a jar: where they end up lying. */
function pile(n, R, floor, rand) {
  const b = Array.from({ length: n }, (_, i) => ({ x: (rand() - 0.5) * R, y: floor + 6 + i * 2.4, z: (rand() - 0.5) * R, r: R_SWEET * (0.92 + rand() * 0.14) }))
  for (let it = 0; it < 900; it++) {
    for (const p of b) p.y -= 0.35 * (1 - it / 1100)
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const [p, q] = [b[i], b[j]]
          const [dx, dy, dz] = [q.x - p.x, q.y - p.y, q.z - p.z]
          const need = (p.r + q.r) * 0.93
          const d = Math.hypot(dx, dy, dz) || 0.01
          if (d >= need) continue
          const m = ((need - d) / d) * 0.5
          p.x -= dx * m; p.y -= dy * m; p.z -= dz * m
          q.x += dx * m; q.y += dy * m; q.z += dz * m
        }
      for (const p of b) {
        const d = Math.hypot(p.x, p.z)
        const most = R - p.r * 0.95
        if (d > most) { p.x *= most / d; p.z *= most / d }
        p.y = Math.max(floor + p.r * 0.85, p.y)
      }
    }
  }
  return b
}

/** One jar, standing at y = 0. `lies` is told where its sweets lie. */
function jar(j, lies = []) {
  const g = new T.Group()
  const [w, hAll] = JAR[j.size]
  const rand = seeded(seedOf(j.id))
  const R = w / 2
  const h = hAll * 0.86
  const lidR = R * 0.8
  const neckY = h - 3
  const prof = [[0.01, 0], [R, 0, R * 0.34], [R, neckY - 1, R * 0.5], [R * 0.7, neckY, 2.2], [R * 0.7, h + 1]]
  const body = new T.LatheGeometry(round(prof, 12), 72)
  const base = std('#dfeef0', { roughness: 0.2, transparent: true, opacity: 0.42, depthWrite: false })
  put(g, new T.LatheGeometry(round([[0.01, 0.9], [R * 0.88, 0.9, R * 0.1], [R * 0.9, 2.3, 0.5], [0.01, 2.3]], 8), 60), base, [0, 0, 0], { cast: false }).renderOrder = 1
  put(g, body, glassOf('#e6f3f5', T.BackSide), [0, 0, 0], { cast: false, receive: false }).renderOrder = 2
  put(g, body, glassOf('#f3fbfc', T.FrontSide), [0, 0, 0], { cast: false, receive: false }).renderOrder = 5
  // the sweets
  const inner = R - 2
  const fill = (0.74 + rand() * 0.12) * neckY - 3
  const n = Math.round((Math.PI * inner * inner * fill * 0.62) / ((4 / 3) * Math.PI * R_SWEET ** 3))
  const kinds = j.sleep ? ['star', 'moon'] : ['drop', 'humbug', 'heart', 'gem', 'twist']
  const colour = j.colour
  const turn = new T.Euler()
  for (const [i, p] of pile(n, inner, 2.6, rand).entries()) {
    const kind = kinds[(i + Math.floor(rand() * 2)) % kinds.length]
    const c = j.sleep ? SLEEP_FILLS[Math.floor(rand() * 2)] : shade(colour, (rand() - 0.42) * 0.42)
    const o = sweet(kind, c)
    o.position.set(p.x, p.y, p.z)
    // mostly turned to us, so a heart is a heart
    turn.set((rand() - 0.5) * 1, (rand() - 0.5) * 1.1, (rand() - 0.5) * (kind === 'drop' || kind === 'gem' ? 1.1 : 2.4))
    o.setRotationFromEuler(turn)
    o.scale.setScalar(p.r * (kind === 'twist' ? 0.9 : kind === 'moon' || kind === 'star' ? 1.05 : 1))
    g.add(o)
    lies.push({ kind, x: p.x, y: p.y, z: p.z })
  }
  // the lid: a soft cushion in the cover's colour
  const lid = std(j.lid, { ...FEEL.soft, roughness: 0.6, clearcoat: 0.12, sheenColor: new T.Color(shade(j.lid, 0.5)), sheen: 0.5 })
  const top = hAll - h
  const y = h - 2.2
  put(g, new T.LatheGeometry(round([[0.01, 0], [lidR, 0, 1.4], [lidR, top * 0.72, 2.6], [0.01, top * 0.9]], 10), 72), lid, [0, y, 0])
  put(g, new T.TorusGeometry(lidR * 0.99, 0.95, 14, 72), lid, [0, y + 1.1, 0], { r: [Math.PI / 2, 0, 0] })
  if (j.sleep) {
    const m = std('#f7e3a0', { ...FEEL.soft, emissive: '#f7e3a0', emissiveIntensity: 0.22 })
    put(g, SHAPES.moon, m, [0, y + top * 0.85 + 4.4, 0], { s: 5.6, r: [0, -0.15, -0.35] })
  } else put(g, new T.SphereGeometry(1, 32, 24), lid, [0, y + top * 0.9 + 1.5, 0], { s: [2.9, 2.5, 2.9] })
  // twine round the neck, with a bow
  const twine = std('#c49a6c', { roughness: 0.9 })
  const ny = neckY + 0.2
  for (const d of [0, 1]) put(g, new T.TorusGeometry(R * 0.72, 0.62, 10, 64), twine, [0, ny - 0.2 + d * 1.05, 0], { r: [Math.PI / 2, 0, 0] })
  const [bx, bz] = [R * 0.16, R * 0.72 + 1.3]
  for (const e of [-1, 1]) {
    put(g, new T.TorusGeometry(1.75, 0.5, 10, 28), twine, [bx + e * 2, ny + 0.5, bz], { r: [0.1, e * 0.25, e * 0.35], s: [1.3, 0.8, 1] })
    const tail = new T.CatmullRomCurve3([[0, 0, 0], [e * 1.3, -1.8, R * 0.22], [e * 1.9, -5, R * 0.34]].map((a) => new T.Vector3(...a)))
    put(g, new T.TubeGeometry(tail, 14, 0.48, 8), twine, [bx, ny, bz])
  }
  put(g, new T.SphereGeometry(0.95, 16, 12), twine, [bx, ny + 0.3, bz + 0.3])
  return g
}

// ---- pictures ---------------------------------------------------------------------------------------
/** From a little above, without perspective: a jar looks the same in every place on every shelf. */
const TILT = 0.15
const [ct, st] = [Math.cos(TILT), Math.sin(TILT)]
/** The height at which something at depth `z` is seen `y` above the middle. */
const up = (y, z) => (y + z * st) / ct
const LIGHT = { key: [-0.42, 0.62, 0.8], soft: 0.14, keyMuch: 2.0, domeMuch: 1.7, samples: SAMPLES }

function sceneOf(...things) {
  const scene = new T.Scene()
  scene.environment = sky
  scene.environmentIntensity = 0.42
  scene.add(...things)
  return scene
}
/** What stands between `l` and `r`, `b` and `t`, at `px` dots a unit. `size`: how far shadows are looked for. */
function photo(scene, [l, r, b, t], px, size, raw = 0) {
  const cam = new T.OrthographicCamera(l, r, t, b, 1, 5000)
  cam.position.set(0, 2000 * st, 2000 * ct)
  cam.lookAt(0, 0, 0)
  const at = [(l + r) / 2, (t + b) / 2, 0]
  return shoot(scene, cam, Math.round((r - l) * px), Math.round((t - b) * px), { ...LIGHT, size, at, map: 2048, raw })
}
/** The same thing, itself unseen: only its shadow is left. */
function ghost(o) {
  const g = o.clone()
  g.traverse((m) => {
    if (!m.isMesh) return
    m.material = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    m.receiveShadow = false
  })
  return g
}
const group = (...things) => {
  const g = new T.Group()
  for (const t of things) g.add(t)
  return g
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
/** Only the shadow of `thing` on `ground`: black, more or less see-through. It fades out over `fade` units towards the picture's edges (left, right, bottom, top). */
function shadowOf(thing, ground, frame, px, size, fade) {
  const [w, wo] = [group(ground.clone(), ghost(thing)), ground.clone()].map((g) => photo(sceneOf(g), frame, px, size))
  const { width, height } = w
  const g = w.getContext('2d')
  const a = g.getImageData(0, 0, width, height)
  const b = wo.getContext('2d').getImageData(0, 0, width, height).data
  const ease = (d, over) => (over ? Math.min(1, Math.max(0, d / (over * px))) : 1)
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 4) {
      const k = (a.data[i] + a.data[i + 1] + a.data[i + 2]) / Math.max(1, b[i] + b[i + 1] + b[i + 2])
      const f = ease(x, fade[0]) * ease(width - x, fade[1]) * ease(height - y, fade[2]) * ease(y, fade[3])
      a.data[i] = a.data[i + 1] = a.data[i + 2] = 0
      a.data[i + 3] = Math.round(Math.max(0, 1 - k) * f * 255)
    }
  g.putImageData(a, 0, 0)
  return w
}
function over(...layers) {
  const c = canvas(layers[0].width, layers[0].height)
  for (const l of layers) c.getContext('2d').drawImage(l, 0, 0)
  return c
}
const webp = (c, q = 0.86) => ({ url: c.toDataURL('image/webp', q), w: c.width, h: c.height })

/** How far a jar stands before the wall, in its own units. */
const BACK = 26
/** What a jar's picture shows, in units from the middle of its foot: with the knob or the moon on it. */
function frameOf(size, sleep) {
  const [w, h] = JAR[size]
  return [-w / 2 - 2, w / 2 + 2, -4, h + (sleep ? 8 : 2)]
}
function jarIn(j, px, raw = 0) {
  const lies = []
  const frame = frameOf(j.size, j.sleep)
  return { c: photo(sceneOf(jar(j, lies)), frame, px, 90, raw), lies, frame }
}
const grey = (v) => '#' + v.toString(16).padStart(2, '0').repeat(3)
/**
 * A jar without its cover's colour: the same jar for a dark grey cover and for a white one, one under
 * the other, as plain light (`raw`: divided by this much). How much red light a spot gives grows evenly
 * with how red the cover is, and so for green and blue, so the page works out every cover from these two,
 * and then makes the photo of it (src/lib/sweets/paintJar.ts).
 */
function dayJar(size, heap, levels, px, raw) {
  const shots = levels.map((v) => jarIn({ size, id: heap, colour: grey(v), lid: grey(v) }, px, raw).c)
  const c = canvas(shots[0].width, shots[0].height * levels.length)
  shots.forEach((s, i) => c.getContext('2d').drawImage(s, 0, i * s.height))
  return webp(c, 0.88)
}
/** A sleep read's jar, in its own colours, with the places of a few stars to twinkle, as parts of the picture. */
function sleepJar(size, heap, lid, px) {
  const { c, lies, frame } = jarIn({ size, id: heap, sleep: true, lid }, px)
  const [l, r, b, t] = frame
  const seen = lies.filter((s) => s.kind === 'star').sort((p, q) => q.z - p.z).map((s) => [(s.x - l) / (r - l), 1 - (s.y * ct - s.z * st - b) / (t - b)])
  const twinkles = []
  for (const [x, y] of seen) if (twinkles.length < 4 && twinkles.every((o) => Math.hypot((o[0] - x) * (r - l), (o[1] - y) * (t - b)) > 11)) twinkles.push([+x.toFixed(3), +y.toFixed(3)])
  return { ...webp(c, 0.9), twinkles }
}
/** One jar as the studio sees it: what a painted one is compared with. */
const trueJar = (size, heap, colour, px, raw) => jarIn({ size, id: heap, colour, lid: colour }, px, raw).c.toDataURL()

/** The shadow a jar throws on the plank and on the wall behind it, in units round the jar's own width and height; `under` is where the plank's front begins. */
const SHADOW = { left: 14, right: 38, under: 3.6, over: 8 }
function jarShadow(size) {
  const [w, h] = JAR[size]
  const ground = group()
  const mat = std('#f5e4dc', { roughness: 0.75 })
  put(ground, new T.PlaneGeometry(400, 400), mat, [0, 200, -BACK], { cast: false })
  put(ground, new T.PlaneGeometry(400, 80 + BACK), mat, [0, 0, (80 - BACK) / 2], { cast: false, r: [-Math.PI / 2, 0, 0] })
  const { left, right, under, over: above } = SHADOW
  return webp(shadowOf(jar({ size, id: 'a', colour: '#888888', lid: '#888888' }), ground, [-w / 2 - left, w / 2 + right, -under, h + above], 1.5, 90, [8, 14, 0.8, 6]), 0.8)
}

// ---- the shop's own pieces, in px of a wide screen ---------------------------------------------------
function woodOf(c, seed = 5) {
  const rand = seeded(seed)
  const cv = canvas(1024, 128)
  const g = cv.getContext('2d')
  g.fillStyle = c
  g.fillRect(0, 0, 1024, 128)
  for (let i = 0; i < 90; i++) {
    const y = rand() * 128
    g.strokeStyle = rand() < 0.6 ? `rgba(90,45,15,${0.04 + rand() * 0.1})` : `rgba(255,230,190,${0.05 + rand() * 0.1})`
    g.lineWidth = 0.6 + rand() * 2.4
    g.beginPath()
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin((x / 1024) * 6.283 * 2 + i) * 2.4)
    g.stroke()
  }
  const t = new T.CanvasTexture(cv)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 16
  return t
}
const [WALL, BOARD, DEPTH, THICK, PERIOD] = ['#f5e4dc', 77, 100, 13, 420]
const wallAt = () => {
  const g = group()
  put(g, new T.PlaneGeometry(3000, 3000), std(WALL, { roughness: 0.75 }), [0, 0, 0], { cast: false })
  return g
}
/** One upright board of the wall, to lay side by side: it is the same all the way down. */
function wall(px) {
  const g = group()
  for (let i = -3; i <= 3; i++) put(g, new RoundedBoxGeometry(BOARD - 0.4, 900, 8, 5, 2.6), std(WALL, { roughness: 0.75 }), [i * BOARD, 0, -4], { cast: false })
  put(g, new T.PlaneGeometry(2000, 2000), std('#e8cfc4'), [0, 0, -1.6], { cast: false })
  return webp(photo(sceneOf(g), [0, BOARD, -8, 8], px, 300), 0.92)
}
/** A plank `long` px, its front's top edge at height 0. */
function board(long) {
  const map = woodOf('#c79b76')
  map.repeat.set(long / PERIOD, 0.5)
  map.offset.set(0.37, 0.21)
  const g = group()
  put(g, new RoundedBoxGeometry(long, THICK, DEPTH, 5, 4), std('#fff', { map, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }), [0, up(0, DEPTH) - THICK / 2, DEPTH / 2])
  return g
}
/** A shelf with its shadow on the wall: `middle` is a stretch of wood that can go on and on, `ends` its left and its right end side by side, with `out` px of the shadow beside them. */
const PLANK = { end: 60, out: 24, top: 18, under: 84, middle: PERIOD }
function plank(part, px) {
  const [end, wide] = [(PLANK.end + PLANK.out) * px, PERIOD + 2 * (PLANK.end + PLANK.out)]
  const b = board(PERIOD + 2 * PLANK.end)
  const frame = [-wide / 2, wide / 2, -PLANK.under, PLANK.top]
  const whole = over(shadowOf(b, wallAt(), frame, px, 460, [0, 0, 34, 0]), photo(sceneOf(b), frame, px, 460))
  const c = canvas(part === 'ends' ? end * 2 : PERIOD * px, whole.height)
  c.getContext('2d').drawImage(whole, part === 'ends' ? 0 : -end, 0)
  if (part === 'ends') {
    c.getContext('2d').clearRect(end, 0, end, whole.height)
    c.getContext('2d').drawImage(whole, end + PERIOD * px, 0, end, whole.height, end, 0, end, whole.height)
  }
  return webp(c)
}
/** What the shelf rests on, in the shelf's shade; it hangs under the plank's front. */
const BRACKET = { w: 14, h: 26 }
function bracket(px) {
  const c = new T.Shape()
  const b = DEPTH * 0.62
  c.moveTo(0, 0); c.lineTo(b, 0); c.quadraticCurveTo(b * 0.95, -5, b * 0.6, -8); c.quadraticCurveTo(b * 0.2, -11, b * 0.16, -b * 0.55); c.lineTo(0, -b * 0.55)
  const g = group()
  put(g, new T.ExtrudeGeometry(c, { depth: 5, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 4 }), std('#fff', { map: woodOf('#bb8a61', 9), roughness: 0.6 }), [2.5, up(0, DEPTH) - THICK, 1], { r: [0, -Math.PI / 2, 0] })
  const { w, h } = BRACKET
  return webp(photo(sceneOf(g, ghost(board(600))), [-w / 2, w / 2, -h - THICK, -THICK], px, 320))
}
/** Two flaps of the awning, a pink and a cream one, with their shadow on the wall. */
const AWNING = { stripe: 44, h: 86 }
function awning(px) {
  const g = group()
  const { stripe, h } = AWNING
  for (let i = -8; i < 8; i++) {
    const f = new T.Shape()
    const [a, L] = [stripe / 2 - 0.8, 64]
    f.moveTo(-a, 0); f.lineTo(-a, -L + a * 0.7); f.bezierCurveTo(-a, -L - a * 0.25, a, -L - a * 0.25, a, -L + a * 0.7); f.lineTo(a, 0)
    put(g, new T.ExtrudeGeometry(f, { depth: 1.5, bevelSize: 1, bevelThickness: 2.2, bevelSegments: 5, curveSegments: 20 }), std(i % 2 ? '#fff6ee' : '#f0aebf', { roughness: 0.85, sheen: 0.5, sheenColor: new T.Color('#fff') }), [stripe * (i + 0.5), up(30, 40), 38], { r: [-0.42, 0, 0] })
  }
  const frame = [0, stripe * 2, -h, 0]
  return webp(over(shadowOf(g, wallAt(), frame, px, 420, [0, 0, 30, 0]), photo(sceneOf(g), frame, px, 420)))
}
/** The board behind the shop's name: its edges keep their size, its middle is drawn out. */
function sign(px) {
  const [w, h] = [160, 40]
  const g = group()
  put(g, new RoundedBoxGeometry(w, h, 8, 6, 4), std('#fff', { map: woodOf('#c79b76'), roughness: 0.6 }))
  put(g, new RoundedBoxGeometry(w - 9, h - 9, 8, 6, 3.6), std('#fff8ee', { roughness: 0.7 }), [0, up(0, 1.6), 1.6])
  return webp(photo(sceneOf(g), [-w / 2, w / 2, -h / 2, h / 2], px, 200), 0.9)
}
Object.assign(window, { sweets: { dayJar, sleepJar, trueJar, jarShadow, wall, plank, bracket, awning, sign }, sizes: { JAR, SHADOW, PLANK, BRACKET, AWNING, BOARD }, frameOf, sweetsReady: true })
