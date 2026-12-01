import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildDog } from './dogModel'
import type { DogPose } from './dogModel'
import { buildBall, buildBasket, buildBowl, buildCarriedBook, buildToys, dogDrawCost } from './dogProps'

/**
 * The phone budget (T-0154 Done when 1, D-0121 §8): the dog with her basket, cushion, leash, bowl
 * and toys (and the ball and a book in her mouth) at most 8 draw calls and 6,000 triangles on a
 * phone (`low`), counted like `renderer.info`. Moving her never adds an object.
 */
describe('her dog on a phone', () => {
  const set = () => {
    const g = new THREE.Group()
    const dog = buildDog('low')
    dog.mouth.add(buildCarriedBook('#8e6b54'))
    // the most the room ever shows: five toys found on walks and the postcard envelope (T-0155)
    g.add(dog.root, buildBasket('low').root, buildBowl('low'), buildToys('low', 3, { found: ['a', 'd', 'f', 'h', 'k'], envelope: true }), buildBall('low'))
    return { g, dog }
  }

  it('stays within 8 draw calls and 6,000 triangles with her basket and toys', () => {
    const { g } = set()
    const c = dogDrawCost(g, false)
    console.info(`dog low: ${c.calls} draw calls, ${Math.round(c.triangles)} triangles`)
    expect(c.calls).toBeLessThanOrEqual(8)
    expect(c.triangles).toBeLessThanOrEqual(6000)
  })

  it('costs the same in every pose, so moving her adds nothing', () => {
    const { g, dog } = set()
    const before = dogDrawCost(g, false)
    const poses: DogPose[] = ['stand', 'trot', 'sit', 'lie', 'sleep', 'belly', 'bow', 'playDead', 'hind', 'paw', 'peekaboo', 'spin', 'shake']
    for (const pose of poses) {
      dog.apply({ pose, t: 1.3, wag: 1, wagT: 0.4, mouth: 'carry', eyesClosed: 1, earsUp: 1 })
      expect(dogDrawCost(g, false), pose).toEqual(before)
    }
  })
})
