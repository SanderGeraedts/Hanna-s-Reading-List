import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Wood } from '#/lib/room'
import { mergePainted } from './soft'
import type { Piece } from './soft'
import { woodTexture } from './textures'

/**
 * Her case's own wood on other furniture (the mantel, the trophy cabinet: T-0286 review), without a draw
 * of its own: painted pieces and wooden ones go into one geometry, and `aWood` says per corner how much of
 * the wood's picture shows. The picture is the bookcase's, drawn once and shared.
 */

const drawn = new Map<Wood, THREE.CanvasTexture>()
/** The wood's one picture for everything in the room. Disposing it only frees the graphics card: it is sent again when something still uses it. */
export function sharedWood(wood: Wood): THREE.Texture {
  let t = drawn.get(wood)
  if (!t) {
    // she has one wood at a time: the last one's picture is not kept
    drawn.clear()
    drawn.set(wood, (t = woodTexture(wood)))
  }
  return t
}

/** The wood's picture is 1.6 m along the grain and 0.4 m across, as on the bookcase. */
const GRAIN = { along: 1.6, across: 0.4 }

type V2 = [number, number]
/** which way a wooden piece's grain runs; `mantel`: over its front in bands, as Hanna approved it (30 December 2026) */
const GRAINS = {
  along: (x: number, y: number, z: number): V2 => [x / GRAIN.along + 0.2, (y - z) / GRAIN.across + 0.13],
  up: (x: number, y: number, z: number): V2 => [y / GRAIN.along + 0.2, (x + z) / GRAIN.across + 0.13],
  mantel: (x: number, y: number, z: number): V2 => [(y + z) * 1.4 + 0.2, x * 0.9 + 0.5],
}

/** Painted pieces and wooden ones as one geometry; a wooden piece's colour goes times the wood's picture. */
export function mergeWooden(painted: readonly Piece[], wooden: Partial<Record<keyof typeof GRAINS, readonly Piece[]>>): THREE.BufferGeometry {
  const kinds = [[painted, null], ...Object.entries(wooden).map(([k, list]) => [list, GRAINS[k as keyof typeof GRAINS]])] as Array<[readonly Piece[], (typeof GRAINS)['along'] | null]>
  const parts = kinds.filter(([list]) => list.length > 0).map(([list, grain]) => {
    const g = mergePainted(list)
    const p = g.attributes.position
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; grain && i < p.count; i++) uv.set(grain(p.getX(i), p.getY(i), p.getZ(i)), i * 2)
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setAttribute('aWood', new THREE.BufferAttribute(new Float32Array(p.count).fill(grain ? 1 : 0), 1))
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('woodPaint: pieces that cannot be merged')
  return merged
}

/** The material for `mergeWooden`: painted corners as they are, wooden ones with the picture and the case's soft shine. */
export function woodenMaterial(wood: Wood, roughness = 0.9): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ map: sharedWood(wood), vertexColors: true, roughness })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aWood;\nvarying float vWood;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvWood = aWood;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWood;')
      .replace('#include <map_fragment>', 'diffuseColor *= mix( vec4( 1.0 ), texture2D( map, vMapUv ), vWood );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, 0.5, vWood );')
  }
  material.customProgramCacheKey = () => 'wooden'
  return material
}
