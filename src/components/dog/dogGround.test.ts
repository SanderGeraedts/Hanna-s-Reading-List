import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildDog } from './dogModel'
import type { DogPose } from './dogModel'
import { buildBasket } from './dogProps'
import { settle } from './DogInRoom'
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

  it('lying awake she lies on it: her front paws touch the cushion and her tummy is close to it (T-0314)', () => {
    for (const q of ['low', 'high'] as const) {
      const dog = buildDog(q)
      const basket = buildBasket(q)
      const s = settle(supportByPose(dog, BASKET_POSES), { pose: 'lie' }, 0, 1, basket.bed.y)
      dog.apply({ pose: 'lie', lookPitch: 0.8 })
      dog.root.position.set(s.x, s.y, s.z)
      dog.root.scale.setScalar(s.size)
      dog.root.updateMatrixWorld(true)
      basket.root.updateMatrixWorld(true)
      const down = new THREE.Raycaster()
      const gap: Record<string, number> = {}
      dog.root.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return
        o.skeleton.update()
        const { skinIndex, skinWeight, position } = o.geometry.attributes
        const v = new THREE.Vector3()
        for (let i = 0; i < position.count; i++) {
          let best = 0
          for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k
          const bone = o.skeleton.bones[skinIndex.getComponent(i, best)].name
          if (!/^(paw|foot|hips|chest)/.test(bone)) continue
          o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)
          if (v.y > 0.12) continue
          down.set(new THREE.Vector3(v.x, 1, v.z), new THREE.Vector3(0, -1, 0))
          gap[bone] = Math.min(gap[bone] ?? 1, v.y - (down.intersectObject(basket.root, true)[0]?.point.y ?? 0))
        }
      })
      for (const bone of ['pawL', 'pawR', 'footL', 'footR']) {
        expect(gap[bone], `${q} ${bone}`).toBeLessThan(0.01)
        expect(gap[bone], `${q} ${bone}`).toBeGreaterThan(-0.01)
      }
      for (const bone of ['hips', 'chest']) expect(gap[bone], `${q} ${bone}`).toBeLessThan(0.02)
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
