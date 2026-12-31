// The Sweet shop's studio (T-0279): many pictures averaged, each with the lights a little elsewhere.
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
export { T }

export const ren = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true })
ren.shadowMap.enabled = true
ren.shadowMap.type = T.PCFShadowMap
ren.toneMapping = T.NeutralToneMapping
ren.localClippingEnabled = true
const pm = new T.PMREMGenerator(ren)
export const sky = pm.fromScene(new RoomEnvironment(), 0.04).texture

/** A dark studio with long softboxes: what lacquer, silver and brass need to shine in. */
export function studio(ground = '#6b5a4c', wall = '#4b4350', roof = '#8d8794') {
  const s = new T.Scene()
  const box = new T.Mesh(new T.BoxGeometry(20, 20, 20), [wall, wall, roof, ground, wall, wall].map((c) => new T.MeshBasicMaterial({ color: c, side: T.BackSide })))
  s.add(box)
  const lamp = (x, y, z, w, h, much, c = '#fff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(much), side: T.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  lamp(-7, 3, 5, 3, 13, 9, '#fff6ea')
  lamp(8, 2, 3, 1.4, 12, 6, '#eaf1ff')
  lamp(0, 9, 2, 9, 4, 5)
  lamp(3, 1, 9, 1, 9, 1.6)
  return pm.fromScene(s, 0.012).texture
}

const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
const flat = new T.Scene().add(quad)
const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const vertexShader = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const addUp = new T.ShaderMaterial({
  uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader,
  fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=min(texture2D(t,u),vec4(6.))*k;}',
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, depthTest: false, depthWrite: false, transparent: true,
})
// what is see-through stays so: colour is worked out without its opacity, then given back
const seen = new T.ShaderMaterial({
  uniforms: { t: { value: null }, raw: { value: 0 } }, vertexShader,
  fragmentShader: 'uniform sampler2D t;uniform float raw;varying vec2 u;void main(){vec4 c=texture2D(t,u);float a=clamp(c.a,0.,1.);gl_FragColor=vec4(c.rgb/max(a,1e-4),1.);\nif(raw>0.)gl_FragColor.rgb/=raw;else{\n#include <tonemapping_fragment>\n}\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a);}',
  depthTest: false, blending: T.NoBlending,
})
const halton = (i, b) => {
  let [f, r] = [1, 0]
  for (let k = i + 1; k > 0; k = Math.floor(k / b)) r += (f /= b) * (k % b)
  return r
}
/**
 * A see-through canvas. `size`: how large the scene is. `key`: where the main light comes from, `soft`: how large it is.
 * `raw`: the light itself, divided by this much, not yet made into a photo (the tone mapping).
 * Half the light comes from a different place in the sky every time, so corners get dark by themselves.
 */
export function shoot(scene, cam, w, h, { samples = 64, at = [0, 0, 0], size = 100, key = [-0.5, 0.75, 0.75], soft = 0.16, keyMuch = 2.1, domeMuch = 1.7, keyColour = '#fff0dc', domeColour = '#eef0ff', map = 4096, raw = 0 } = {}) {
  const lights = [[keyColour, keyMuch], [domeColour, domeMuch]].map(([c, much]) => {
    const l = new T.DirectionalLight(c, much)
    l.castShadow = true
    l.shadow.mapSize.set(map, map)
    Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: size * 0.1, far: size * 6 })
    l.shadow.bias = -0.0004
    l.shadow.normalBias = (size / map) * 2.5
    l.target.position.set(...at)
    scene.add(l, l.target)
    return l
  })
  ren.setPixelRatio(1)
  ren.setSize(w, h, false)
  const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }
  const sum = new T.WebGLRenderTarget(w, h, { ...o, type: T.FloatType })
  const one = new T.WebGLRenderTarget(w, h, { ...o, type: T.HalfFloatType, samples: 4 })
  ren.setClearColor(0, 0)
  ren.setRenderTarget(sum)
  ren.clear()
  addUp.uniforms.k.value = 1 / samples
  const k = new T.Vector3(...key).normalize()
  for (let i = 0; i < samples; i++) {
    const [a, b, c, d] = [2, 3, 5, 7].map((p) => halton(i, p))
    lights[0].position.set(k.x + (a - 0.5) * 2 * soft, k.y + (b - 0.5) * 2 * soft, k.z).normalize().multiplyScalar(size * 3)
    const phi = c * Math.PI * 2
    const r = Math.sqrt(d) * 0.97
    // leaning to the front: the back is a wall
    lights[1].position.set(Math.cos(phi) * r, Math.sqrt(1 - r * r) * 0.75 + 0.15, Math.abs(Math.sin(phi) * r) * 0.9 + 0.25).normalize().multiplyScalar(size * 3)
    for (const l of lights) l.position.add(l.target.position)
    cam.setViewOffset(w, h, a - 0.5, b - 0.5, w, h)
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
  ren.setRenderTarget(null)
  ren.autoClear = true
  seen.uniforms.t.value = sum.texture
  seen.uniforms.raw.value = raw
  quad.material = seen
  ren.render(flat, flatCam)
  sum.dispose()
  one.dispose()
  for (const l of lights) scene.remove(l, l.target)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d', { willReadFrequently: true }).drawImage(ren.domElement, 0, 0)
  return c
}
export const std = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.5, ...o })
export function put(parent, geo, mat, p = [0, 0, 0], { r = [0, 0, 0], s = 1, cast = true, receive = true } = {}) {
  const m = new T.Mesh(geo, mat)
  m.position.set(...p)
  m.rotation.set(...r)
  Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s)
  m.castShadow = cast
  m.receiveShadow = receive
  parent.add(m)
  return m
}
