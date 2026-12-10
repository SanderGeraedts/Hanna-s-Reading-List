import * as THREE from 'three'
import type { GardenPath } from '#/lib/garden/path'
import { isGold, markOf } from '#/lib/garden/path'
import type { PathFit } from '#/lib/garden/pathView'
import { markAt, markScale, pathPoint, stoneSize } from '#/lib/garden/pathView'
import type { Season } from '#/lib/garden/seasons'
import { gardenMaterial, mergeParts } from './plantModel'
import { openBox } from './cornerModel'

/**
 * The stepping-stone path in the 3D garden (T-0135 Design §2): the same places as the flat
 * garden, stones as low flat discs a hair above the grass, gold ones with a soft metal shine,
 * lanterns and benches as small models. Everything is instanced — plain stones, gold stones,
 * lanterns, benches, golden notes (T-0156): at most six draw calls for a whole year (D-0051's budget).
 */

const DISC = new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2)
const plainMaterial = new THREE.MeshLambertMaterial({ color: '#ffffff' })
/**
 * A gold stone (T-0135 review, fix 3): a warm gold disc with a light rim, in one geometry with the
 * colours in its vertices, a soft warm glow of its own by day and a stronger one at night, and a
 * faint halo under it — so it never reads as the stone of a yellow book.
 */
// 8 sides, not 10 (Garden part 1): room in D-0051's budget for the reading corner; at a stone's size the difference doesn't show
const GOLD_DISC = mergeParts([
  { geometry: new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2).toNonIndexed(), colour: '#fff1b8', matrix: new THREE.Matrix4() },
  { geometry: new THREE.CircleGeometry(0.4, 8).rotateX(-Math.PI / 2).toNonIndexed(), colour: '#e2b53c', matrix: new THREE.Matrix4().makeTranslation(0, 0.004, 0) },
])
const goldDay = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.35, emissive: '#a8781c', emissiveIntensity: 0.35 })
const goldNight = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.4, emissive: '#b8862a', emissiveIntensity: 0.7 })
const HALO = new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2)
const haloMaterial = new THREE.MeshBasicMaterial({ color: '#ffd978', transparent: true, opacity: 0.32, depthWrite: false })

// boxes without the faces the garden's camera never sees: undersides and the ends hidden in another part (Garden part 1)
const under = openBox(['bottom'])
const post = openBox(['top', 'bottom'])
const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz))

/** A small lantern: a dark post with a warm glowing top. */
const lanternGeometry = mergeParts([
  { geometry: post, colour: '#5a4a3a', matrix: at(0, 0.16, 0, 0.04, 0.32, 0.04) },
  { geometry: under, colour: '#f3c76a', matrix: at(0, 0.36, 0, 0.11, 0.1, 0.11) },
])
const lanternMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a12', emissiveIntensity: 0.5 })

/** A small bench: a seat on two legs, along the path. */
const benchGeometry = mergeParts([
  { geometry: under, colour: '#8a6440', matrix: at(0, 0.09, 0, 0.36, 0.03, 0.12) },
  { geometry: post, colour: '#6f4f32', matrix: at(-0.15, 0.04, 0, 0.03, 0.08, 0.1) },
  { geometry: post, colour: '#6f4f32', matrix: at(0.15, 0.04, 0, 0.03, 0.08, 0.1) },
])

/**
 * A golden note (T-0156 Design A5): one triangle with a ♪ drawn in its middle, standing up on its
 * stone and leaning back towards the camera, so a whole year of notes is one draw call and one
 * triangle each (D-0051's budget, next to a full orchestra).
 */
const NOTE_TRIANGLE = (() => {
  const g = new THREE.BufferGeometry()
  // base 2, height 2: the square from (-0.5, 0) to (0.5, 1) is the picture (u = x + 0.5, v = y)
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 2, 0], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute([-0.5, 0, 1.5, 0, 0.5, 2], 2))
  return g
})()
let noteMaterialCache: THREE.Material | null = null
/** The ♪ as a small canvas picture; without a canvas (tests) a plain gold triangle. */
function noteMaterial(): THREE.Material {
  if (noteMaterialCache) return noteMaterialCache
  let map: THREE.Texture | null = null
  try {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      canvas.width = canvas.height = 64
      ctx.clearRect(0, 0, 64, 64)
      ctx.font = 'bold 56px serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 6
      ctx.strokeStyle = '#8a6414'
      ctx.strokeText('♪', 32, 34)
      ctx.fillStyle = '#f2c94c'
      ctx.fillText('♪', 32, 34)
      map = new THREE.CanvasTexture(canvas)
      map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
      map.colorSpace = THREE.SRGBColorSpace
    }
  } catch {
    map = null
  }
  noteMaterialCache = map
    ? new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshBasicMaterial({ color: '#f2c94c', side: THREE.DoubleSide })
  return noteMaterialCache
}

let shieldMaterialCache: THREE.Material | null = null
/** A repaired day's little shield (skip days) as a small canvas picture; without a canvas (tests) a plain pale-blue triangle. */
function shieldMaterial(): THREE.Material {
  if (shieldMaterialCache) return shieldMaterialCache
  let map: THREE.Texture | null = null
  try {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      canvas.width = canvas.height = 64
      ctx.clearRect(0, 0, 64, 64)
      ctx.beginPath()
      ctx.moveTo(14, 12)
      ctx.lineTo(50, 12)
      ctx.lineTo(50, 32)
      ctx.quadraticCurveTo(50, 48, 32, 58)
      ctx.quadraticCurveTo(14, 48, 14, 32)
      ctx.closePath()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#6f86ad'
      ctx.fillStyle = '#a9bfe0'
      ctx.fill()
      ctx.stroke()
      map = new THREE.CanvasTexture(canvas)
      map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
      map.colorSpace = THREE.SRGBColorSpace
    }
  } catch {
    map = null
  }
  shieldMaterialCache = map
    ? new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshBasicMaterial({ color: '#a9bfe0', side: THREE.DoubleSide })
  return shieldMaterialCache
}

let treeMaterialCache: THREE.Material | null = null
/**
 * A Choice tree gift on the path (T-0190): a small lilac blossom ✿ as a canvas picture, the same for
 * every step, so a year of them is one draw call (D-0051); the flat garden shows each step's own
 * picture. Without a canvas (tests) a plain lilac triangle.
 */
function treeMaterial(): THREE.Material {
  if (treeMaterialCache) return treeMaterialCache
  let map: THREE.Texture | null = null
  try {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      canvas.width = canvas.height = 64
      ctx.clearRect(0, 0, 64, 64)
      ctx.font = 'bold 54px serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 5
      ctx.strokeStyle = '#7a5fa8'
      ctx.strokeText('✿', 32, 34)
      ctx.fillStyle = '#c9b8e8'
      ctx.fillText('✿', 32, 34)
      map = new THREE.CanvasTexture(canvas)
      map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
      map.colorSpace = THREE.SRGBColorSpace
    }
  } catch {
    map = null
  }
  treeMaterialCache = map
    ? new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshBasicMaterial({ color: '#c9b8e8', side: THREE.DoubleSide })
  return treeMaterialCache
}

const SNOW = new THREE.Color('#f1f4fa')

/** The year's path as up to six instanced meshes in one group; null when there are no stones. */
export function buildPath(fit: PathFit, path: GardenPath, season: Season, night = false): THREE.Group | null {
  if (!path.stones.length) return null
  const group = new THREE.Group()
  group.name = 'path'
  const plain = path.stones.filter((s) => !isGold(s))
  const gold = path.stones.filter(isGold)
  const lanterns = path.stones.filter((s) => markOf(s, 'lantern'))
  const benches = path.stones.filter((s) => markOf(s, 'bench'))
  const notes = path.stones.filter((s) => markOf(s, 'note'))
  const shields = path.stones.filter((s) => markOf(s, 'shield'))
  const gifts = path.stones.filter((s) => markOf(s, 'tree'))
  // marks stand in the places their stones keep free, sized to fit them (T-0135 review, fix 4)
  const k = markScale(fit)
  const colour = new THREE.Color()

  if (plain.length) {
    const mesh = new THREE.InstancedMesh(DISC, plainMaterial, plain.length)
    plain.forEach((s, i) => {
      const p = pathPoint(fit, s.place)
      const d = stoneSize(fit, false)
      mesh.setMatrixAt(i, at(p.x, 0.012, p.z, d, 1, d))
      try {
        colour.set(s.color)
      } catch {
        colour.set('#9a8f80')
      }
      // in winter a pale cap of snow: the colour still shows through
      if (season === 'winter') colour.lerp(SNOW, 0.35)
      mesh.setColorAt(i, colour)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.name = 'path-stones'
    group.add(mesh)
  }
  if (gold.length) {
    const mesh = new THREE.InstancedMesh(GOLD_DISC, night ? goldNight : goldDay, gold.length)
    const halo = new THREE.InstancedMesh(HALO, haloMaterial, gold.length)
    gold.forEach((s, i) => {
      const p = pathPoint(fit, s.place)
      const d = stoneSize(fit, true)
      mesh.setMatrixAt(i, at(p.x, 0.018, p.z, d, 1, d))
      halo.setMatrixAt(i, at(p.x, 0.008, p.z, d * 1.35, 1, d * 1.35))
    })
    mesh.instanceMatrix.needsUpdate = true
    halo.instanceMatrix.needsUpdate = true
    mesh.name = 'path-gold'
    halo.name = 'path-gold-glow'
    group.add(halo)
    group.add(mesh)
  }
  if (lanterns.length) {
    const mesh = new THREE.InstancedMesh(lanternGeometry, lanternMaterial, lanterns.length)
    lanterns.forEach((s, i) => {
      const p = markAt(fit, s.place, markOf(s, 'lantern')!)
      mesh.setMatrixAt(i, at(p.x, 0, p.z, k, k, k))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.name = 'path-lanterns'
    group.add(mesh)
  }
  if (benches.length) {
    const mesh = new THREE.InstancedMesh(benchGeometry, gardenMaterial, benches.length)
    benches.forEach((s, i) => {
      const bench = markOf(s, 'bench')!
      const p = markAt(fit, s.place, bench)
      const lane = fit.lanes[pathPoint(fit, bench.place ?? s.place).lane]
      // facing the path: along a lane that runs down, the bench turns with it
      const turn = lane.dir === 'down' ? Math.PI / 2 : 0
      mesh.setMatrixAt(
        i,
        new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(k, k, k)),
      )
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.name = 'path-benches'
    group.add(mesh)
  }
  if (notes.length) {
    const mesh = new THREE.InstancedMesh(NOTE_TRIANGLE, noteMaterial(), notes.length)
    // standing up, leaning back towards the camera's angle, beside the stone's middle
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0))
    notes.forEach((s, i) => {
      const p = pathPoint(fit, s.place)
      const d = stoneSize(fit, isGold(s))
      const size = d * 0.42
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p.x + d * 0.22, 0.03, p.z + d * 0.1), lean, new THREE.Vector3(size, size, size)))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.name = 'path-notes'
    group.add(mesh)
  }
  if (shields.length) {
    const mesh = new THREE.InstancedMesh(NOTE_TRIANGLE, shieldMaterial(), shields.length)
    // like a note: standing up on its pale stone, leaning back towards the camera
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0))
    shields.forEach((s, i) => {
      const p = pathPoint(fit, s.place)
      const d = stoneSize(fit, false)
      const size = d * 0.4
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0.03, p.z), lean, new THREE.Vector3(size, size, size)))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.name = 'path-shields'
    group.add(mesh)
  }
  if (gifts.length) {
    const mesh = new THREE.InstancedMesh(NOTE_TRIANGLE, treeMaterial(), gifts.length)
    // like a note, on the other side of the stone; a bigger step stands a little bigger
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0))
    gifts.forEach((s, i) => {
      const p = pathPoint(fit, s.place)
      const d = stoneSize(fit, isGold(s))
      const step = Math.max(1, ...(markOf(s, 'tree')!.steps ?? [1]))
      const size = d * (0.36 + step * 0.04)
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p.x - d * 0.24, 0.03, p.z + d * 0.1), lean, new THREE.Vector3(size, size, size)))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.name = 'path-tree'
    group.add(mesh)
  }
  return group
}
