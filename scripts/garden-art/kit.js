// The kit: seeded numbers, soft leaves, blobs, branches, and the averaging renderer.
import * as THREE from 'three'
export { THREE }
export const EL = (40 * Math.PI) / 180 // camera: 40 degrees above the ground, orthographic
export const SIN = Math.sin(EL), COS = Math.cos(EL)
export const rng = (seed) => { let a = 0; for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const V = (x, y, z) => new THREE.Vector3(x, y, z)
const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff2dc'), side: THREE.DoubleSide })
export const glassMat = new THREE.MeshStandardMaterial({ color: '#bfe8e4', roughness: 0.15, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
const UP = V(0, 1, 0)
const tint = (g, f) => { const n = g.attributes.position.count, c = new Float32Array(n * 3), p = V(), col = new THREE.Color(); for (let i = 0; i < n; i++) { p.fromBufferAttribute(g.attributes.position, i); f(p, col); c.set([col.r, col.g, col.b], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g }
const WIDTH = {
  oval: (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.75, round: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  lance: (t) => Math.sin(Math.PI * Math.pow(t, 0.6)) ** 1.1, blade: (t) => Math.min(1, t * 8 + 0.45) * (1 - t ** 2.4), heart: (t) => Math.sin(Math.PI * Math.pow(t, 0.5)) ** 0.7,
  petal: (t) => (0.25 + 0.75 * Math.sin((Math.PI / 2) * Math.min(1, t * 1.25))) * Math.sqrt(Math.max(0, 1 - t ** 6)), tooth: (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.75 * (0.82 + 0.18 * Math.abs(Math.sin(t * 15))),
  spiny: (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.7 * (0.42 + 0.58 * Math.abs(Math.sin(t * 13))),
  lobe: (t) => Math.sin(Math.PI * Math.pow(t, 0.85)) ** 0.6 * (0.66 + 0.34 * Math.abs(Math.sin(t * 9.4 + 0.3))),
}
const cache = new Map()
/** a chunky leaf or petal: length 1 along +z from the origin, a pillow with a vein, `droop` bends it down, `cup` lifts its edges */
export function leaf(shape, w = 0.5, { thick = 0.09, droop = 0.5, cup = 0.15, vein = 0.12, a = 0.72, b = 1.08 } = {}) {
  const key = [shape, w, thick, droop, cup, vein, a, b].join(); if (cache.has(key)) return cache.get(key)
  const N = shape === 'spiny' ? 20 : 10, M = 6, pos = [], idx = [], col = []
  for (const side of [1, -1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const t = i / N, s = (j / M) * 2 - 1, wd = WIDTH[shape](Math.min(0.995, Math.max(0.005, t))) * w * 0.5
    const ang = droop * t, r = droop ? 1 / droop : 1e6
    let z = droop ? Math.sin(ang) * r : t, y = droop ? (Math.cos(ang) - 1) * r : 0
    y += side * thick * (1 - s * s) * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) * 0.6 + cup * s * s * wd * 2 - (side > 0 ? vein * Math.exp(-s * s * 40) * 0.25 * w : 0)
    pos.push(s * wd, y, z); const k = (a + (b - a) * t) * (side > 0 ? 1 - 0.13 * Math.exp(-s * s * 30) : 0.86); col.push(k, k, k * 0.98)
  }
  const K = (N + 1) * (M + 1)
  for (let sd = 0; sd < 2; sd++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = sd * K + i * (M + 1) + j, q = p + M + 1; sd ? idx.push(p, p + 1, q, q, p + 1, q + 1) : idx.push(p, q, p + 1, q, q + 1, p + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); cache.set(key, g); return g
}
export const maple = () => { const k = 'maple'; if (cache.has(k)) return cache.get(k); const s = new THREE.Shape(), P = []; const tips = [[0, 1], [0.52, 0.72], [0.62, 0.22]]; const pts = [[0, 0], [0.18, 0.12], [0.6, 0.16], [0.44, 0.36], [0.66, 0.66], [0.36, 0.6], [0.24, 0.72], [0, 1.05]]; for (const p of pts) P.push(p); for (const p of pts.slice(1, -1).reverse()) P.push([-p[0], p[1]]); s.moveTo(...P[0]); for (const p of P.slice(1)) s.lineTo(...p); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 }); g.rotateX(Math.PI / 2); tint(g, (p, c) => c.setScalar(0.78 + 0.3 * p.z)); cache.set(k, g); return g }
/** a group that gathers many instances of one shape */
export class Plant extends THREE.Group {
  constructor() { super(); this.lists = new Map() }
  put(g, m4, color) { if (!this.lists.has(g)) this.lists.set(g, []); this.lists.get(g).push([m4, new THREE.Color(color)]) }
  /** at p, pointing to dir (the leaf's length), rolled so its top looks to `up` */
  leafAt(g, p, dir, size, color, roll = 0, up = UP) {
    const z = dir.clone().normalize(); let x = up.clone().cross(z); if (x.lengthSq() < 1e-4) x = V(1, 0, 0); x.normalize(); const y = z.clone().cross(x)
    const m = new THREE.Matrix4().makeBasis(x, y, z); if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll)); m.scale(Array.isArray(size) ? V(...size) : V(size, size, size)); m.setPosition(p); this.put(g, m, color)
  }
  ball(p, r, color, sq = [1, 1, 1], g = BALL) { this.put(g, new THREE.Matrix4().makeScale(r * sq[0], r * sq[1], r * sq[2]).setPosition(p), color) }
  tube(pts, r0, r1, color, seg = 10, rad = 8) {
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, rad, false), P = g.attributes.position, v = V(), q = V()
    for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const r = r0 + (r1 - r0) * (i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(P, k).sub(q).multiplyScalar(r).add(q); P.setXYZ(k, v.x, v.y, v.z) } }
    g.computeVertexNormals(); const base = new THREE.Color(color); tint(g, (p, o) => o.copy(base)); this.solid(g); this.ball(pts.at(-1), r1, color); return c
  }
  solid(g, color) { if (color) { const b = new THREE.Color(color); tint(g, (p, o) => o.copy(b)) } const m = new THREE.Mesh(g, mat); this.add(m); return m }
  build() { for (const [g, l] of this.lists) { const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, c], i) => { m.setMatrixAt(i, x); m.setColorAt(i, c) }); m.frustumCulled = false; this.add(m) } this.lists.clear(); this.traverse((o) => { if (o.isMesh) { o.castShadow = o.material !== glassMat; o.receiveShadow = true } }); return this }
}
export const BALL = tint(new THREE.SphereGeometry(1, 18, 14), (p, c) => c.setScalar(0.9 + 0.12 * p.y))
export const lump = (seed, n = 5, amp = 0.18, det = 24) => { const k = `lump${seed}${n}${amp}${det}`; if (cache.has(k)) return cache.get(k); const g = new THREE.SphereGeometry(1, det, Math.round(det * 0.7)), P = g.attributes.position, r = rng(seed), ds = [...Array(n * 4)].map(() => V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize()), v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); let k = 0; for (const d of ds) k = Math.max(k, Math.max(0, 1 - v.distanceTo(d) / 0.8)); v.multiplyScalar(1 - amp + 2 * amp * k ** 0.6); P.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals(); tint(g, (p, c) => c.setScalar(0.85 + 0.16 * p.y)); cache.set(k, g); return g }
/** evenly spread directions (golden angle) */
export const spread = (n, from = -1, to = 1) => [...Array(n)].map((_, i) => { const y = to - ((i + 0.5) / n) * (to - from), a = i * 2.39996, r = Math.sqrt(1 - y * y); return V(Math.cos(a) * r, y, Math.sin(a) * r) })
export const jit = (hex, r, h = 0.02, l = 0.07, s = 0.08) => { const c = new THREE.Color(hex), o = {}; c.getHSL(o); return c.setHSL((o.h + (r() - 0.5) * 2 * h + 1) % 1, Math.max(0, Math.min(1, o.s + (r() - 0.5) * 2 * s)), Math.max(0, Math.min(1, o.l + (r() - 0.5) * 2 * l))) }
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t)

// ---- the renderer: many soft suns averaged, so the shadows are as soft as in a photo ----------------
let R, acc, one, quad, qs, qc
export function stage() {
  R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.setClearColor(0, 0); return R
}
/** `view`: { w, h, u } px and units per px; `at`: the world point in the middle of the picture (on y 0) */
export function shoot(obj, { w, h, upx, cx = 0, cy = 0, samples = 40, reach = 3, sky = 0.95, sun = 2.5, smap = 1024, warm = '#fff0d8', sky1 = '#eef0ff', bounce = '#b9a98f' }) {
  const o = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  R.setSize(w, h, false); acc?.dispose(); one?.dispose(); acc = new THREE.WebGLRenderTarget(w, h, o); one = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4, type: THREE.HalfFloatType })
  const sc = new THREE.Scene(); sc.add(obj); const L = new THREE.DirectionalLight('#fff', 1); L.castShadow = true; L.shadow.mapSize.set(smap, smap); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.012; L.shadow.radius = 2
  Object.assign(L.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 6 }); sc.add(L, L.target)
  const hemi = new THREE.HemisphereLight(sky1, bounce, 0.55); sc.add(hemi)
  const cam = new THREE.OrthographicCamera((-w / 2) * upx, (w / 2) * upx, (h / 2) * upx, (-h / 2) * upx, 0.1, 200)
  // the middle of the picture looks at world (cx, 0, z) where z * SIN = cy
  const tgt = V(cx, 0, cy / SIN); cam.position.copy(tgt).add(V(0, SIN * 60, COS * 60)); cam.lookAt(tgt)
  L.target.position.copy(tgt)
  quad ??= new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); qs ??= new THREE.Scene().add(quad); qc ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 / samples } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*k;}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true })
  R.autoClear = false; R.setRenderTarget(acc); R.clear(); R.toneMapping = THREE.NoToneMapping
  const dirs = spread(samples, 0.12, 0.99), r = rng('sun'); let ws = 0
  for (let i = 0; i < samples; i++) {
    const isSun = i % 2 === 0
    if (isSun) { L.position.set(-0.62 + (r() - 0.5) * 0.3, 1.0 + (r() - 0.5) * 0.2, 0.42 + (r() - 0.5) * 0.3); L.color.set(warm); L.intensity = sun * 2 } else { L.position.copy(dirs[i]); L.color.set(sky1); L.intensity = sky * 2 * 1.5 }
    L.position.normalize().multiplyScalar(reach * 3).add(tgt)
    cam.setViewOffset(w, h, r() - 0.5, r() - 0.5, w, h)
    R.setRenderTarget(one); R.clear(); R.render(sc, cam)
    quad.material = add; R.setRenderTarget(acc); R.render(qs, qc)
  }
  const fin = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: add.vertexShader, fragmentShader: `uniform sampler2D t;varying vec2 u;
    vec3 tone(vec3 x){ x*=1.02; return clamp((x*(2.2*x+.20))/(x*(2.05*x+.62)+.16),0.,1.); }
    void main(){vec4 c=texture2D(t,u); vec3 q=c.a>0.?c.rgb/c.a:vec3(0.); q=tone(q); q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,1.2); q=pow(clamp(q,0.,1.),vec3(1./2.2)); gl_FragColor=vec4(q*c.a,c.a);}`, transparent: true, blending: THREE.NoBlending, depthTest: false })
  quad.material = fin; R.setRenderTarget(null); R.clear(); R.render(qs, qc); sc.remove(obj); L.dispose()
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0); return c
}

/** the same picture without any light: only the colours of the parts (her dog's coat, feathering and nose) */
export function flat(obj, { w, h, upx, cx = 0, cy = 0 }) {
  const cam = new THREE.OrthographicCamera((-w / 2) * upx, (w / 2) * upx, (h / 2) * upx, (-h / 2) * upx, 0.1, 200), tgt = V(cx, 0, cy / SIN), plain = new THREE.MeshBasicMaterial({ vertexColors: true })
  cam.position.copy(tgt).add(V(0, SIN * 60, COS * 60)); cam.lookAt(tgt)
  obj.traverse((o) => { if (o.isSkinnedMesh) o.material = plain; else if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#000' }) })
  const sc = new THREE.Scene(); sc.add(obj); R.setSize(w, h, false); R.setRenderTarget(null); R.clear(); R.render(sc, cam); sc.remove(obj)
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0); return c
}
