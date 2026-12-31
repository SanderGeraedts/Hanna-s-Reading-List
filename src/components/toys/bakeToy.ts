import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TOY_LIGHT } from './toyTile'
import { V } from './toyKit'
import type { V3 } from './toyKit'
import { soft } from './fishToy'
import type { Skin } from './fishToy'

/**
 * Melts a toy of many small meshes into one mesh per moving piece (`part:…`), so a phone can draw five
 * of them (T-0277, D-0170). Colours go into the points, the marks of a fish into a small painted skin,
 * and the soft shade between head and body, which the pictures get from many lamps, is worked out once
 * per point. Everything wears one of two materials: felt, and the shine of an eye.
 */
export interface Toy {
  root: T.Group
  parts: Record<string, T.Object3D>
  dispose: () => void
}

/** The skin: this wide round the body, this tall from nose to tail, with a white strip for all that has no marks. */
const SKIN = { w: 128, h: 256, strip: 8 }
const BODY = 1 - SKIN.strip / SKIN.h

function paintSkin({ form, paint }: Skin): T.CanvasTexture {
  const { w, h, strip } = SKIN
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, w, h)
  const spots = new ImageData(w, h - strip)
  const colour = new T.Color()
  const v = V(0, 0, 0)
  for (let y = 0; y < h - strip; y++) {
    // the ball's own points: its pole at the nose (see `body` in fishToy.ts)
    const theta = ((y + 0.5) / (h - strip)) * Math.PI
    for (let x = 0; x < w; x++) {
      const phi = ((x + 0.5) / w) * Math.PI * 2
      const r = Math.sin(theta)
      // SphereGeometry's point (-cos phi r, cos theta, sin phi r), turned a quarter round z
      v.set(-Math.cos(theta), -Math.cos(phi) * r, Math.sin(phi) * r)
      soft(paint, form(v), colour, 4, 1.6)
      const [cr, cg, cb] = colour.convertLinearToSRGB().toArray()
      spots.data.set([cr * 255, cg * 255, cb * 255, 255], (y * w + x) * 4)
    }
  }
  g.putImageData(spots, 0, strip)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  t.anisotropy = 4
  return t
}

/** Where the pictures' soft light comes from, in a handful of beams. */
const beams = (n: number, make: (a: number, b: number) => V3) => Array.from({ length: n }, (_, i) => V(...make((i + 0.5) / n, (i * 0.618) % 1)).normalize())
const DOME = beams(12, (a, b) => {
  const r = Math.sqrt(a) * 0.97
  const phi = b * Math.PI * 2
  return [Math.cos(phi) * r, Math.sqrt(1 - r * r) * 0.75 + 0.15, Math.abs(Math.sin(phi) * r) * 0.9 + 0.25]
})
const [kx, ky, kz] = TOY_LIGHT.key.from
const KEY = beams(6, (a, b) => [kx + (a - 0.5) * 0.5, ky + (b - 0.5) * 0.5, kz])

/** How much of its light each point keeps, with the toy's own round pieces in the way. */
function shadeOf(pos: T.BufferAttribute, nor: T.BufferAttribute, balls: T.Matrix4[], turn: T.Matrix4) {
  const out = new Float32Array(pos.count)
  const inside = balls.map((m) => ({ inv: m.clone().invert(), at: V(0, 0, 0).setFromMatrixPosition(m), far: m.getMaxScaleOnAxis() }))
  const p = V(0, 0, 0)
  const n = V(0, 0, 0)
  const o = V(0, 0, 0)
  const d = V(0, 0, 0)
  const back = turn.clone().invert()
  const lamps = [...DOME.map((b) => ({ b, much: TOY_LIGHT.dome.much / DOME.length })), ...KEY.map((b) => ({ b, much: TOY_LIGHT.key.much / KEY.length }))].map(({ b, much }) => ({ d: b.clone().transformDirection(back), much }))
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i)
    n.fromBufferAttribute(nor, i)
    const near = inside.filter(({ at, far }) => p.distanceTo(at) < far + 0.7)
    // what the air gives on all sides stays
    let all: number = TOY_LIGHT.fill
    let got = all
    for (const l of lamps) {
      const fall = n.dot(l.d) * l.much
      if (fall <= 0) continue
      all += fall
      let free = true
      for (const { inv } of near) {
        o.copy(p).addScaledVector(n, 0.012).applyMatrix4(inv)
        if (o.lengthSq() < 1) continue
        const e = inv.elements
        d.set(e[0] * l.d.x + e[4] * l.d.y + e[8] * l.d.z, e[1] * l.d.x + e[5] * l.d.y + e[9] * l.d.z, e[2] * l.d.x + e[6] * l.d.y + e[10] * l.d.z)
        const b = o.dot(d)
        if (b < 0 && b * b - d.lengthSq() * (o.lengthSq() - 1) > 0) {
          free = false
          break
        }
      }
      if (free) got += fall
    }
    out[i] = got / all
  }
  return out
}

const DOWN = V(0, 0, 0)
const PALE = new T.Color('#fff0dc')
/** One toy of a few pieces. `turn` is how it will stand to the light. */
export function bake(root: T.Group, turn = 0): Toy {
  root.updateMatrixWorld(true)
  const partOf = (o: T.Object3D): T.Object3D => (o === root || o.name.startsWith('part:') ? o : partOf(o.parent!))
  const balls: T.Matrix4[] = []
  const sorted = new Map<T.Object3D, { felt: T.BufferGeometry[]; shine: T.BufferGeometry[] }>()
  let skin: Skin | null = null
  const colour = new T.Color()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material as T.MeshPhysicalMaterial
    if (o.userData.ball && o.getWorldScale(DOWN).length() > 0.09) balls.push(o.matrixWorld.clone())
    const geo = (o.geometry as T.BufferGeometry).clone()
    if (o.userData.skin) {
      skin = o.userData.skin as Skin
      geo.computeBoundingBox()
      const box = geo.boundingBox!
      balls.push(o.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(box.getCenter(V(0, 0, 0)))).multiply(new T.Matrix4().makeScale(...(box.getSize(V(0, 0, 0)).multiplyScalar(0.48).toArray() as V3))))
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * BODY)
      colour.set('#fff')
    } else {
      const n = geo.attributes.position.count
      geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2).fill(1 - SKIN.strip / SKIN.h / 2), 2))
      colour.copy(m.color)
      // a fin is thin: in the pictures more of the pale sheen shows on it
      if (m.roughness === 0.7) colour.lerp(PALE, 0.09)
      // and what is smooth shines a little there
      if (m.roughness === 0.42) colour.multiplyScalar(1.4)
      if (m.emissiveIntensity && m.emissive.getHex()) colour.multiplyScalar(1 + m.emissiveIntensity)
    }
    const n = geo.attributes.position.count
    const paint = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) paint.set([colour.r, colour.g, colour.b], i * 3)
    geo.setAttribute('color', new T.BufferAttribute(paint, 3))
    if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i))
    geo.applyMatrix4(o.matrixWorld)
    const at = partOf(o)
    if (!sorted.has(at)) sorted.set(at, { felt: [], shine: [] })
    sorted.get(at)![m.roughness < 0.2 || at.name === 'part:eyes' ? 'shine' : 'felt'].push(geo)
  })
  const map = skin ? paintSkin(skin) : null
  const feltLook = feltFor(map)
  const shineLook = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 })
  const turned = new T.Matrix4().makeRotationY(turn)
  const toy = new T.Group()
  const parts: Record<string, T.Object3D> = {}
  const made = new Map<T.Object3D, T.Object3D>([[root, toy]])
  // the pieces that move keep their own middle, the same as in the model
  root.traverse((o) => {
    if (!o.name.startsWith('part:')) return
    const g = new T.Group()
    g.name = o.name
    o.getWorldPosition(g.position)
    o.getWorldQuaternion(g.quaternion)
    const up = made.get(partOf(o.parent!))!
    up.updateMatrixWorld(true)
    g.applyMatrix4(up.matrixWorld.clone().invert())
    up.add(g)
    made.set(o, g)
    parts[o.name.slice(5)] = g
  })
  toy.updateMatrixWorld(true)
  for (const [from, { felt, shine }] of sorted) {
    const to = made.get(from)!
    for (const [list, look] of [[felt, feltLook], [shine, shineLook]] as const) {
      if (!list.length) continue
      const geo = mergeGeometries(list)!
      const pos = geo.attributes.position as T.BufferAttribute
      const much = shadeOf(pos, geo.attributes.normal as T.BufferAttribute, balls, turned)
      const c = geo.attributes.color as T.BufferAttribute
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * much[i], c.getY(i) * much[i], c.getZ(i) * much[i])
      geo.applyMatrix4(to.matrixWorld.clone().invert())
      to.add(new T.Mesh(geo, look))
      for (const g of list) g.dispose()
    }
  }
  return {
    root: toy,
    parts,
    dispose() {
      toy.traverse((o) => o instanceof T.Mesh && o.geometry.dispose())
      feltLook.dispose()
      shineLook.dispose()
      map?.dispose()
    },
  }
}

/** The creatures' felt for a melted toy: the pale sheen fades out on dark colours, spot by spot. */
function feltFor(map: T.Texture | null) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, map, roughness: 1, sheen: 1, sheenRoughness: 0.55, sheenColor: new T.Color('#fff0dc').multiplyScalar(0.6), side: map ? T.DoubleSide : T.FrontSide })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor *= clamp((dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) - 0.012) / 0.033, 0.1, 1.0);')
  }
  m.customProgramCacheKey = () => 'toy-felt'
  return m
}
