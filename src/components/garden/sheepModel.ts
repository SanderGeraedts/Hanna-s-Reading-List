import * as THREE from 'three'
import type { SheepKind } from '#/lib/garden/sheep'
import { SHEEP_LOOK } from '#/lib/garden/sheep'
import { gardenMaterial, mergeParts } from './plantModel'

/**
 * Counting sheep in the 3D garden (TODO LIST part 11): a small hill just beyond the back of the
 * garden, on the right, with a little fence across it and the flock grazing. The hill, the fence
 * and every grazing sheep are ONE mesh; the sheep that jumps the fence is a second one, so the
 * whole flock costs two draw calls and at most `HILL_TRIANGLES` triangles, however many nights
 * she has had (only `SHEEP_SHOWN` are drawn; the rest are a "+M").
 */

/** The hill, the fence and the most sheep it draws, all in triangles. */
export const HILL_TRIANGLES = 260

/** Where the hill stands, in garden units: beyond the back hedge (z < 0), on the right. */
export function hillPlace(width: number): { x: number; z: number; r: number } {
  const r = Math.min(1.05, Math.max(0.7, width * 0.12))
  return { x: width - r - 0.35, z: -0.45, r }
}
/** How high the top of the hill is. */
export const HILL_TOP = 0.32

const flat = (g: THREE.BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g
  if (out.attributes.uv) out.deleteAttribute('uv')
  return out
}
// a low, six-sided hill with a flat top (24 triangles)
const HILL = flat(new THREE.CylinderGeometry(0.45, 1, 1, 6, 1, false))
// a three-sided post or rail, open at the ends (6 triangles)
const BAR = flat(new THREE.CylinderGeometry(1, 1, 1, 3, 1, true))
// a fleece, a head, a nightcap or a star (8, 8 and 4 triangles)
const BALL = flat(new THREE.OctahedronGeometry(1, 0))
const CAP = flat(new THREE.CylinderGeometry(0, 1, 1, 3, 1, true))

const at = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))

type Part = { geometry: THREE.BufferGeometry; colour: string; matrix: THREE.Matrix4 }

/** One sheep's parts, about 0.16 units long, standing on y = 0 at the origin, facing +x. */
function sheepParts(kind: SheepKind, grazing: boolean, place: THREE.Matrix4): Part[] {
  const look = SHEEP_LOOK[kind]
  const s = 0.085
  const parts: Part[] = [
    // the legs, one short bar under the fleece
    { geometry: BAR, colour: look.face, matrix: at(0, s * 0.35, 0, s * 0.55, s * 0.7, s * 0.3) },
    // the fleece
    { geometry: BALL, colour: look.wool, matrix: at(0, s * 1.05, 0, s * 1.1, s * 0.75, s * 0.8) },
    // the head: down in the grass while it grazes
    { geometry: BALL, colour: look.face, matrix: grazing ? at(s * 1.05, s * 0.55, 0, s * 0.42, s * 0.36, s * 0.32, 0, 0, -0.5) : at(s * 1.1, s * 1.25, 0, s * 0.42, s * 0.36, s * 0.32) },
  ]
  if (kind === 'pyjamas') parts.push({ geometry: CAP, colour: look.extra!, matrix: at(s * 0.95, s * (grazing ? 1.05 : 1.75), 0, s * 0.28, s * 0.5, s * 0.28, 0, 0, -0.6) })
  if (kind === 'starry') parts.push({ geometry: CAP, colour: look.extra!, matrix: at(-s * 0.2, s * 1.9, 0, s * 0.3, s * 0.3, s * 0.3, Math.PI) })
  return parts.map((p) => ({ ...p, matrix: place.clone().multiply(p.matrix) }))
}

/** How high the hill's slope is at (x, z) in its own frame: its top is flat, its foot on the grass. */
export function heightAt(r: number, x: number, z: number): number {
  const rho = Math.hypot(x / r, z / (0.6 * r))
  return HILL_TOP * (1 - Math.max(0, Math.min(1, (rho - 0.45) / 0.55)))
}

/** A point on the hill's slope: `a` the angle round it, `f` how far out (0 the top, 1 the foot). */
export function onHill(r: number, a: number, f: number): { x: number; y: number; z: number } {
  const radius = 0.45 * r + (r - 0.45 * r) * f
  return { x: Math.cos(a) * radius, y: HILL_TOP * (1 - f), z: Math.sin(a) * radius * 0.6 }
}

/** The fence across the hill's front, from x0 to x1 at z, its foot at y. */
export const fenceOf = (r: number) => ({ x0: -0.12, x1: 0.12, z: r * 0.38, y: heightAt(r, 0, r * 0.38) })

/**
 * The hill, the fence and the grazing flock as one mesh (in the hill's own frame: its foot's middle
 * at the origin, the hill flattened front to back), and the sheep that jumps, when there is one, as
 * a second (standing on the near side of the fence: `SheepHill` moves it over).
 */
export function buildSheepHill(kinds: readonly SheepKind[], jumper: SheepKind | null, r: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'sheep-hill'
  const fence = fenceOf(r)
  const parts: Part[] = [
    { geometry: HILL, colour: '#7fae6a', matrix: at(0, HILL_TOP / 2, 0, r, HILL_TOP, r * 0.6) },
    // two posts and a rail
    { geometry: BAR, colour: '#8a6a4a', matrix: at(fence.x0, fence.y + 0.07, fence.z, 0.014, 0.14, 0.014) },
    { geometry: BAR, colour: '#8a6a4a', matrix: at(fence.x1, fence.y + 0.07, fence.z, 0.014, 0.14, 0.014) },
    { geometry: BAR, colour: '#a7835e', matrix: at(0, fence.y + 0.1, fence.z, 0.012, 0.3, 0.012, 0, 0, Math.PI / 2) },
  ]
  // the flock spread over the slope, each turned its own way, none on the fence
  kinds.forEach((kind, i) => {
    const a = -Math.PI * 0.95 + ((i * 2.399) % (Math.PI * 1.9))
    const f = 0.3 + ((i * 0.37) % 0.55)
    const p = onHill(r, a, f)
    const nearFence = Math.abs(p.x) < 0.2 && p.z > 0
    const x = nearFence ? p.x + (p.x < 0 ? -0.25 : 0.25) : p.x
    parts.push(...sheepParts(kind, i % 3 !== 2, at(x, heightAt(r, x, p.z), p.z, 1, 1, 1, 0, a * 1.7, 0)))
  })
  const hill = new THREE.Mesh(mergeParts(parts), gardenMaterial)
  hill.name = 'sheep-flock'
  g.add(hill)
  if (jumper) {
    const j = new THREE.Mesh(mergeParts(sheepParts(jumper, false, new THREE.Matrix4())), gardenMaterial)
    j.name = 'sheep-jumper'
    g.add(j)
  }
  return g
}

/** The jumper at time `t` seconds into its jump (0 to `JUMP_SECONDS`), over the fence from left to right. */
export const JUMP_SECONDS = 2.6
export function jumpAt(r: number, t: number): { x: number; y: number; z: number } {
  const fence = fenceOf(r)
  const k = Math.max(0, Math.min(1, t / JUMP_SECONDS))
  // a trot up to the fence, the leap, and a trot away
  const x = -0.45 + k * 0.9
  const leap = Math.max(0, 1 - Math.pow((x - 0) / 0.16, 2))
  return { x, y: heightAt(r, x, fence.z) + leap * 0.2, z: fence.z }
}
