import * as THREE from 'three'
import type { PlayPlace } from '#/lib/creatures/denPlay'

/**
 * One frame of a pet at play in the den (`denPlay.ts`): it trots to where the game wants it at
 * its running pace and, once there, turns to face its playmate. Shared by the current pet and
 * the pets walking the floor, so both play by the same steps. No path finding: the games are
 * played on open rug (`PLAY_PLACE`), clear of the bowl and the toy's spot.
 */
export function stepPlay(pos: THREE.Vector3, facing: { current: number }, place: PlayPlace, speed: number, d: number): { moved: boolean; there: boolean } {
  const dx = place.x - pos.x
  const dz = place.z - pos.z
  const dist = Math.hypot(dx, dz)
  // a chase runs; trotting over to a game is a quick walk
  const pace = speed * (place.pose === 'run' ? 2.6 : 1.8)
  let moved = false
  if (dist > 0.003) {
    const step = Math.min(dist, pace * d)
    pos.x += (dx / dist) * step
    pos.z += (dz / dist) * step
    moved = step > 1e-5
  }
  const there = dist <= 0.06
  // running round the loop: face the way the loop goes; arrived: face the playmate
  const want = there ? place.turn : Math.atan2(dx, dz)
  const diff = THREE.MathUtils.euclideanModulo(want - facing.current + Math.PI, Math.PI * 2) - Math.PI
  facing.current += diff * Math.min(1, 8 * d)
  return { moved: moved && (place.pose === 'run' || !there), there }
}
