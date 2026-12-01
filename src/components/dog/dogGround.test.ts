import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildDog } from './dogModel'
import type { DogPose } from './dogModel'
import { buildBasket } from './dogProps'
import { liftFor, supportByPose } from './dogGround'

/**
 * She is IN her basket (T-0154, Hanna 29 Nov): never sunk into the cushion and never floating
 * above it. Her support (everything but the tail) rests on the cushion within 1 cm, centred over
 * it, as the room places her.
 */
const BASKET_POSES: DogPose[] = ['stand', 'sit', 'lie', 'sleep', 'belly', 'paw', 'peekaboo', 'playDead']

function cushionTop(basket: ReturnType<typeof buildBasket>) {
  basket.root.updateMatrixWorld(true)
  let top = -1
  const v = new THREE.Vector3()
  basket.root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const p = m.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)
      if (Math.hypot(v.x, v.z) < 0.08) top = Math.max(top, v.y)
    }
  })
  return top
}

describe('her in the basket', () => {
  it('rests on the cushion in every basket pose: not below it, not more than 1 cm above it', () => {
    for (const q of ['low', 'high'] as const) {
      const dog = buildDog(q)
      const basket = buildBasket(q)
      const top = cushionTop(basket)
      const s = supportByPose(dog, BASKET_POSES)
      for (const pose of BASKET_POSES) {
        const y = liftFor(s[pose].low, basket.bed.y + 0.004)
        const lowest = s[pose].low + y
        expect(lowest, `${q} ${pose} not in the cushion`).toBeGreaterThanOrEqual(top - 0.006)
        expect(lowest, `${q} ${pose} not floating`).toBeLessThanOrEqual(top + 0.01)
        // centred: her middle comes over the cushion's middle once the room moves her by it
        expect(Math.abs(s[pose].x), `${q} ${pose} x`).toBeLessThan(0.3)
      }
    }
  })

  it('the tail does not lift her: a sit rests on her paws and haunches', () => {
    const dog = buildDog('low')
    const s = supportByPose(dog, ['stand', 'sit'])
    expect(Math.abs(s.stand.low)).toBeLessThan(0.01)
    expect(s.sit.low).toBeGreaterThan(-0.02)
    // sitting moves her middle backwards, which the room makes up for in the basket
    expect(s.sit.z).toBeLessThan(s.stand.z)
  })
})
