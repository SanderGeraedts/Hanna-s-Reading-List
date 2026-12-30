// The wool basket of D-0159 and its crochet hook, as Hanna approved them on 29 December 2026. Its shape
// and the camera come from src/lib/blanket/basketFold.ts, where the squares fold over its edge.
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { BASKET_HIGH as H, CAMERA, PICTURE, basketRadius as R } from '../../src/lib/blanket/basketFold.ts'

const std = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 1, ...o })
const V = (x, y, z) => new T.Vector3(x, y, z)
const put = (o, g, m, x = 0, y = 0, z = 0) => {
  const a = new T.Mesh(g, m)
  a.position.set(x, y, z)
  a.castShadow = a.receiveShadow = true
  o.add(a)
  return a
}

function basket() {
  const G = new T.Group()
  const cream = std('#e6cfa6')
  const pink = std('#c8848c')
  const rows = 8
  const rh = H / rows
  const inside = [[0.001, 0.004], [0.24, 0.004], [R(0.05) - 0.018, 0.05], [R(0.12) - 0.018, 0.12], [R(H) - 0.018, H], [R(H) - 0.035, H], [0.22, 0.03]]
  put(G, new T.LatheGeometry(inside.map((a) => new T.Vector2(...a)), 90), std('#b89c70', { side: 2 }))
  for (let i = 0; i < rows; i++) {
    const y = (i + 0.5) * rh
    const n = 44
    const w = (6.2832 * R(y)) / n
    for (const q of [-1, 1]) {
      const c = new T.CatmullRomCurve3([V(q * w * 0.02, -rh * 0.75, -0.004), V(q * w * 0.2, -rh * 0.2, 0.011), V(q * w * 0.36, rh * 0.3, 0.012), V(q * w * 0.42, rh * 0.7, 0)])
      const I = new T.InstancedMesh(new T.TubeGeometry(c, 16, 0.0088, 12), i === 5 || i === 2 ? pink : cream, n)
      const o = new T.Object3D()
      for (let k = 0; k < n; k++) {
        const a = ((k + (i % 2) * 0.5) / n) * 6.2832
        o.position.set(Math.sin(a) * R(y), y, Math.cos(a) * R(y))
        o.rotation.set(0, a, 0)
        o.updateMatrix()
        I.setMatrixAt(k, o.matrix)
      }
      I.castShadow = I.receiveShadow = true
      G.add(I)
    }
  }
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * 6.2832
    put(G, new T.TorusGeometry(0.03, 0.009, 12, 28, Math.PI), pink, Math.sin(a) * R(H), H + 0.004, Math.cos(a) * R(H)).rotation.y = a
  }
  for (const q of [-1, 1]) {
    const P = Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * Math.PI
      return V(q * (R(H) + 0.012 + Math.sin(t) * 0.075), H - 0.05 + Math.sin(t) * 0.06, Math.cos(t) * 0.075)
    })
    put(G, new T.TubeGeometry(new T.CatmullRomCurve3(P), 60, 0.014, 14), pink)
  }
  return G
}

function hook() {
  const G = new T.Group()
  put(G, new T.CapsuleGeometry(0.009, 0.27, 12, 24), std('#c08a52', { roughness: 0.6 }))
  put(G, new T.CapsuleGeometry(0.0145, 0.075, 12, 24), std('#e8a0b0', { roughness: 0.6 }), 0, 0.02, 0)
  G.position.set(-0.03, 0.4, 0.04)
  G.rotation.set(-0.1, 0, -0.35)
  return G
}

/** One of them by itself, see-through round it, as a WebP. */
export function basketPicture(what, quality) {
  const ren = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  const S = 3
  ren.setSize(PICTURE.w * S, PICTURE.h * S)
  ren.shadowMap.enabled = true
  ren.shadowMap.type = T.PCFShadowMap
  ren.toneMapping = T.ACESFilmicToneMapping
  const sc = new T.Scene()
  sc.environment = new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture
  sc.environmentIntensity = 0.5
  const sun = new T.DirectionalLight('#ffe2b8', 2.5)
  sun.position.set(-2.6, 3.8, 2.9)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.1, far: 14 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.004
  sun.shadow.radius = 5
  sc.add(sun, new T.HemisphereLight('#fff3e2', '#8a5a48', 0.75), what === 'hook' ? hook() : basket())
  const cam = new T.PerspectiveCamera((2 * Math.atan(PICTURE.h / 2 / CAMERA.zoom) * 180) / Math.PI, PICTURE.w / PICTURE.h, 0.1, 40)
  cam.position.set(0, CAMERA.y, CAMERA.z)
  cam.lookAt(0, CAMERA.at, 0)
  ren.render(sc, cam)
  let from = ren.domElement
  const c = document.createElement('canvas')
  c.width = PICTURE.w
  c.height = PICTURE.h
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(from, 0, 0, c.width, c.height)
  // only what is drawn: the hook is a small thing in a large picture
  const d = g.getImageData(0, 0, c.width, c.height).data
  let [x0, y0, x1, y1] = [c.width, c.height, 0, 0]
  for (let y = 0, p = 3; y < c.height; y++)
    for (let x = 0; x < c.width; x++, p += 4)
      if (d[p]) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)]
  const cut = document.createElement('canvas')
  cut.width = x1 - x0
  cut.height = y1 - y0
  cut.getContext('2d').drawImage(c, -x0, -y0)
  ren.dispose()
  ren.forceContextLoss()
  return { url: cut.toDataURL('image/webp', quality), box: [x0, y0, x1 - x0, y1 - y0] }
}
