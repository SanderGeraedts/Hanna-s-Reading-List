import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildDog } from './dogModel'
import type { DogLook, DogPose } from './dogModel'
import { buildBall, buildBasket, buildBowl, buildCarriedBook, buildToys, dogDrawCost } from './dogProps'

/**
 * The phone budget (T-0154 Done when 1, D-0121 §8): the dog with her basket, cushion, leash, bowl
 * and toys (and the ball and a book in her mouth) at most 8 draw calls and 6,000 triangles on a
 * phone (`low`), counted like `renderer.info`. Moving her never adds an object. Her outfits
 * (3 December 2026) count too: the most she wears is a coat and a bandana at once.
 */
describe('her dog on a phone', () => {
  const set = (look?: DogLook) => {
    const g = new THREE.Group()
    const dog = buildDog('low', look)
    dog.mouth.add(buildCarriedBook('#8e6b54'))
    // the most the room ever shows: five toys found on walks and the postcard envelope (T-0155)
    g.add(dog.root, buildBasket('low').root, buildBowl('low'), buildToys('low', 3, { found: ['a', 'd', 'f', 'h', 'k'], envelope: true }), buildBall('low'))
    return { g, dog }
  }
  const looks: Array<[string, DogLook | undefined]> = [
    ['no outfit', undefined],
    ['the raincoat and the darts bandana', { outfit: { coat: 'raincoat', darts: true }, bestFriend: true }],
    ['the sweater and a bandana', { outfit: { coat: 'sweater', bandana: '#c8b1ee' } }],
    // 5 December: the Piet cap takes the bandana's place, so a coat + cloth + cap stays within 8
    ['the raincoat, the darts bandana and the Piet cap', { outfit: { coat: 'raincoat', darts: true, pietCap: true }, bestFriend: true }],
    ['the raincoat, a bandana and the bow tie', { outfit: { coat: 'raincoat', bandana: '#c8b1ee', bowTie: true } }],
  ]

  for (const [name, look] of looks)
    it(`stays within 8 draw calls and 6,000 triangles with her basket and toys (${name})`, () => {
      const { g } = set(look)
      const c = dogDrawCost(g, false)
      console.info(`dog low, ${name}: ${c.calls} draw calls, ${Math.round(c.triangles)} triangles`)
      expect(c.calls).toBeLessThanOrEqual(8)
      expect(c.triangles).toBeLessThanOrEqual(6000)
    })

  it('shows the bandana in the charm’s place and the coat only while worn', () => {
    const { dog } = set()
    const find = (n: string) => dog.root.getObjectByName(n)!
    expect(find('dog-bandana').visible).toBe(false)
    expect(find('dog-coat').visible).toBe(false)
    expect(find('dog-tag').visible).toBe(true)
    dog.setLook({ outfit: { bandana: '#a6dfc4', coat: 'sweater' } })
    expect(find('dog-bandana').visible).toBe(true)
    expect(find('dog-coat').visible).toBe(true)
    expect(find('dog-tag').visible).toBe(false)
    dog.setLook({})
    expect(find('dog-bandana').visible).toBe(false)
    expect(find('dog-coat').visible).toBe(false)
  })

  it('costs the same in every pose, so moving her adds nothing', () => {
    const { g, dog } = set({ outfit: { coat: 'raincoat', darts: true } })
    const before = dogDrawCost(g, false)
    const poses: DogPose[] = ['stand', 'trot', 'sit', 'lie', 'sleep', 'belly', 'bow', 'playDead', 'hind', 'paw', 'peekaboo', 'spin', 'shake']
    for (const pose of poses) {
      dog.apply({ pose, t: 1.3, wag: 1, wagT: 0.4, mouth: 'carry', eyesClosed: 1, earsUp: 1 })
      expect(dogDrawCost(g, false), pose).toEqual(before)
    }
  })
})
