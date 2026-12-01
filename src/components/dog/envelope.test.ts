import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { BASKET_BACK_PHONE, PHONE_SCALE } from './DogInRoom'
import { ENVELOPE_AT, ENVELOPE_SIZE, buildToys, onEnvelope } from './dogProps'

/**
 * T-0155 second UX review: lying in front of the basket's front rim, the postcard envelope was cut
 * in half by the bottom of the screen at 1280×800. It now stands up between the basket and the
 * bowl, behind the front rim's line and in front of the case, bigger than before. Since
 * 30 November this is its place on an upright phone; on a computer the basket stands where the
 * armchair stood and dogPlacement.test.ts checks the envelope there.
 */

/** where the toys lie from the basket's centre (DogInRoom: home + (0.42, 0, 0.06)) */
const TOYS = { x: 0.42, z: 0.06 }

function envelopeBox(): THREE.Box3 {
  const withIt = buildToys('high', 3, { envelope: true }).geometry
  const without = buildToys('high', 3, {}).geometry
  // the envelope's vertices are the ones added last
  const p = withIt.attributes.position
  const box = new THREE.Box3()
  for (let i = without.attributes.position.count; i < p.count; i++) box.expandByPoint(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)))
  return box
}

describe('the postcard envelope by her basket (T-0155 review)', () => {
  const box = envelopeBox()
  const size = box.getSize(new THREE.Vector3())

  it('is bigger than before (0.11 × 0.075) and stands up, so it reads from the room camera', () => {
    expect(size.x).toBeGreaterThanOrEqual(0.15)
    expect(size.y).toBeGreaterThanOrEqual(0.1)
  })

  it('stands between the basket and the bowl, behind the basket\'s middle and in front of the case', () => {
    const cx = (box.min.x + box.max.x) / 2 + TOYS.x
    const front = box.max.z + TOYS.z
    const back = box.min.z + TOYS.z
    // right of the basket's middle, left of the bowl's far side (bowl at about +0.34 ± 0.076)
    expect(cx).toBeGreaterThan(0.2)
    expect(cx).toBeLessThan(0.42)
    // no further forward than the basket's middle (it was 0.31 in front of it)
    expect(front).toBeLessThan(0)
    // not inside the case (whose front is BASKET_BACK_PHONE behind the basket's middle; drawn at PHONE_SCALE about it)
    expect(back * PHONE_SCALE).toBeGreaterThan(-BASKET_BACK_PHONE)
    expect(box.min.y).toBeGreaterThanOrEqual(-0.001)
  })

  it('a tap on it is told apart from a tap on the toys', () => {
    expect(onEnvelope({ x: ENVELOPE_AT[0], z: ENVELOPE_AT[2] })).toBe(true)
    expect(onEnvelope({ x: ENVELOPE_AT[0] + ENVELOPE_SIZE[0] / 2 - 0.005, z: ENVELOPE_AT[2] })).toBe(true)
    // the rope toy's middle and the bone
    expect(onEnvelope({ x: -0.13, z: 0.03 })).toBe(false)
    expect(onEnvelope({ x: 0.12, z: -0.05 })).toBe(false)
  })
})
