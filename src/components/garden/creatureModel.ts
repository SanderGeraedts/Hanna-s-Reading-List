import * as THREE from 'three'
import type { Stage } from '#/lib/creatures/creature'
import type { SpeciesId } from '#/lib/creatures/species'
import type { VisitDoing } from '#/lib/garden/creatureVisits'
import { creatureFor } from '../creatures/pose'
import { gardenMaterial, mergeParts } from './plantModel'

/**
 * Her creatures visiting the 3D garden (Hanna, 3 December 2026: `creatureVisits.ts`): her own
 * creature's model from the den, made small for the garden. The den's model is about ten meshes
 * and over a thousand triangles, more than the garden's budget (D-0051) can give two visitors, so
 * here it is merged into ONE mesh in its own colours and simplified (its corners gathered onto a
 * coarse grid, the way a model is seen from far off) to at most `VISITOR_TRIANGLES`. Two visitors
 * cost two draw calls and about 500 triangles. Its small prop (a watering can, a leaf, a seed bag)
 * is merged into the same mesh.
 */

/** At most this many triangles per visitor, prop included. */
export const VISITOR_TRIANGLES = 250
/** How tall a visitor stands in the garden, in garden units: a little smaller than her dog. */
export const VISITOR_HEIGHT: Record<Stage, number> = { baby: 0.19, young: 0.23, grown: 0.27 }

interface Tri {
  p: THREE.Vector3[]
  c: THREE.Color
}

/** Every triangle of the den's model (the low one), in the model's own frame, with its colour. */
function trianglesOf(root: THREE.Object3D): Tri[] {
  root.updateMatrixWorld(true)
  const out: Tri[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const material = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial
    // the cheeks' soft blush is see-through: left out
    if (material.transparent) return
    const g = m.geometry
    const pos = g.attributes.position as THREE.BufferAttribute
    const col = g.attributes.color as THREE.BufferAttribute | undefined
    const index = g.index ? Array.from(g.index.array as ArrayLike<number>) : [...Array(pos.count).keys()]
    for (let i = 0; i + 2 < index.length; i += 3) {
      const p = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, index[i + k]).applyMatrix4(m.matrixWorld))
      const c = col ? new THREE.Color().fromBufferAttribute(col, index[i]) : material.color.clone()
      out.push({ p, c })
    }
  })
  return out
}

/**
 * The triangles gathered onto a grid of `n` cells across the model's height: corners in one cell
 * become one corner (where they were on average), and a triangle that shrinks to a line or a
 * point, or doubles another, goes. What is left is the same shape, coarser.
 */
export function gather(tris: readonly Tri[], n: number): Tri[] {
  const box = new THREE.Box3()
  for (const t of tris) for (const p of t.p) box.expandByPoint(p)
  const size = Math.max(1e-6, box.max.y - box.min.y)
  const cell = size / n
  const keyOf = (p: THREE.Vector3) => `${Math.floor((p.x - box.min.x) / cell)},${Math.floor((p.y - box.min.y) / cell)},${Math.floor((p.z - box.min.z) / cell)}`
  const sum = new Map<string, { v: THREE.Vector3; n: number }>()
  for (const t of tris)
    for (const p of t.p) {
      const k = keyOf(p)
      const s = sum.get(k) ?? { v: new THREE.Vector3(), n: 0 }
      s.v.add(p)
      s.n++
      sum.set(k, s)
    }
  const seen = new Set<string>()
  const out: Tri[] = []
  for (const t of tris) {
    const ks = t.p.map(keyOf)
    if (ks[0] === ks[1] || ks[1] === ks[2] || ks[0] === ks[2]) continue
    const id = [...ks].sort().join('|')
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ p: ks.map((k) => sum.get(k)!.v.clone().divideScalar(sum.get(k)!.n)), c: t.c })
  }
  return out
}

/** A visitor's body, 1 unit tall, feet on y = 0, facing +z, at most `VISITOR_TRIANGLES` less its prop. */
const bodies = new Map<string, Tri[]>()
function bodyOf(species: SpeciesId, stage: Stage, shiny: boolean, room: number): Tri[] {
  const key = `${species}|${stage}|${shiny}|${room}`
  const had = bodies.get(key)
  if (had) return had
  const all = trianglesOf(creatureFor(species, stage, shiny, 'low'))
  let tris = all
  for (let n = 16; n >= 4 && tris.length > room; n--) tris = gather(all, n)
  const box = new THREE.Box3()
  for (const t of tris) for (const p of t.p) box.expandByPoint(p)
  const h = Math.max(1e-6, box.max.y - box.min.y)
  const cx = (box.max.x + box.min.x) / 2
  const cz = (box.max.z + box.min.z) / 2
  const out = tris.map((t) => ({ p: t.p.map((p) => new THREE.Vector3((p.x - cx) / h, (p.y - box.min.y) / h, (p.z - cz) / h)), c: t.c }))
  bodies.set(key, out)
  return out
}

const at = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
const flat = (g: THREE.BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g
  if (out.attributes.uv) out.deleteAttribute('uv')
  return out
}
const CAN = flat(new THREE.CylinderGeometry(1, 1, 1, 6, 1, false))
const SPOUT = flat(new THREE.CylinderGeometry(0.5, 1, 1, 4, 1, true))
const BIT = flat(new THREE.OctahedronGeometry(1, 0))
const LEAF = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.5, 0, -0.3, 0, 0, 0.6], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  return g
})()

/** Its prop for what it does, in its 1-unit frame (the front is +z), and the triangles it takes. */
function propParts(doing: VisitDoing, season: string) {
  if (doing === 'water')
    return [
      { geometry: CAN, colour: '#9fc3ec', matrix: at(0.3, 0.18, 0.25, 0.12, 0.2, 0.12) },
      { geometry: SPOUT, colour: '#9fc3ec', matrix: at(0.3, 0.26, 0.42, 0.03, 0.22, 0.03, 1.1) },
      { geometry: BIT, colour: '#bfe3ff', matrix: at(0.3, 0.12, 0.58, 0.035) },
    ]
  if (doing === 'leaf') {
    const colour = season === 'autumn' ? '#d98f3a' : season === 'winter' ? '#a07850' : '#7fb069'
    return [{ geometry: LEAF, colour, matrix: at(0, 1.01, -0.05, 0.55, 1, 0.55, 0, 0.5, 0.15) }]
  }
  if (doing === 'seed') return [{ geometry: BIT, colour: '#d9c08a', matrix: at(0.32, 0.16, 0.12, 0.14, 0.16, 0.12) }]
  return []
}
const PROP_ROOM = 40

/** One visitor as one mesh, its height for its age, standing on y = 0 and facing +z. */
export function buildVisitor(species: SpeciesId, stage: Stage, shiny: boolean, doing: VisitDoing, season: string): THREE.Mesh {
  const body = bodyOf(species, stage, shiny, VISITOR_TRIANGLES - PROP_ROOM)
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array(body.length * 9)
  const col = new Float32Array(body.length * 9)
  body.forEach((t, i) => {
    t.p.forEach((p, k) => {
      p.toArray(pos, i * 9 + k * 3)
      t.c.toArray(col, i * 9 + k * 3)
    })
  })
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  const parts = [{ geometry: g, colour: '#ffffff', matrix: new THREE.Matrix4() }, ...propParts(doing, season)]
  const mesh = new THREE.Mesh(mergeParts(parts), gardenMaterial)
  mesh.name = 'garden-creature'
  mesh.scale.setScalar(VISITOR_HEIGHT[stage])
  return mesh
}
