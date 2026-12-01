import * as THREE from 'three'
import type { DogFrame, DogPose, DogRig } from './dogModel'

/**
 * How she stands on a surface in a pose (T-0154, Hanna 29 Nov: first "melting into the basket",
 * then "not sitting in the basket"). Her support is measured from her skinned shape **without
 * the tail** (a tail may rest on or a little into the cushion), and her footprint's middle is
 * found too, so in her basket she sits centred over the cushion, paws on it, not floating.
 */
export const BED_MARGIN = 0.003

export interface Support {
  /** her lowest point without the tail, in her own frame */
  low: number
  /** the middle of her footprint (without the tail), in her own frame */
  x: number
  z: number
}

const isTail = (name: string) => name.startsWith('tail')

/** Her support in a frame, from the skinned vertices whose main bone is not the tail. */
export function supportOf(rig: DogRig, frame: DogFrame): Support {
  rig.apply(frame)
  rig.root.position.set(0, 0, 0)
  rig.root.rotation.set(0, 0, 0)
  rig.root.updateMatrixWorld(true)
  let mesh: THREE.SkinnedMesh | null = null
  rig.root.traverse((o) => {
    if (!mesh && (o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh
  })
  if (!mesh) return { low: 0, x: 0, z: 0 }
  const m = mesh as THREE.SkinnedMesh
  m.skeleton.update()
  const idx = m.geometry.attributes.skinIndex
  const wt = m.geometry.attributes.skinWeight
  const bones = m.skeleton.bones
  const toRoot = new THREE.Matrix4().copy(rig.root.matrixWorld).invert().multiply(m.matrixWorld)
  const v = new THREE.Vector3()
  const box = new THREE.Box3()
  let low = Infinity
  const n = m.geometry.attributes.position.count
  for (let i = 0; i < n; i++) {
    // the bone that moves this vertex most
    let best = 0
    for (let k = 1; k < 4; k++) if (wt.getComponent(i, k) > wt.getComponent(i, best)) best = k
    if (isTail(bones[idx.getComponent(i, best)]?.name ?? '')) continue
    m.getVertexPosition(i, v)
    v.applyMatrix4(toRoot)
    box.expandByPoint(v)
    low = Math.min(low, v.y)
  }
  return { low: Number.isFinite(low) ? low : 0, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }
}

/** Each pose's support, measured once per rig. */
export function supportByPose(rig: DogRig, poses: readonly DogPose[]): Record<string, Support> {
  const out: Record<string, Support> = {}
  for (const pose of poses) out[pose] = supportOf(rig, { pose, t: 0 })
  return out
}

/** How high to stand her so her support rests on a surface at `surface`. */
export const liftFor = (low: number, surface: number) => surface + BED_MARGIN - low
