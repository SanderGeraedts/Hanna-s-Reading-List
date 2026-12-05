import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildDog } from '#/components/dog/dogModel'
import type { DogFrame, DogMouth, DogPose, DogRig, PawVariant } from '#/components/dog/dogModel'
import {
  buildBall,
  buildBasket,
  buildBiscuit,
  buildBowl,
  buildBrush,
  buildCarriedBook,
  buildToys,
  buildTub,
  dogDrawCost,
} from '#/components/dog/dogProps'

const POSES: DogPose[] = ['stand', 'trot', 'sit', 'lie', 'sleep', 'belly', 'bow', 'sitPretty', 'playDead', 'hind', 'paw', 'peekaboo', 'spin', 'shake']

function fullSet(quality: 'low' | 'high') {
  const group = new THREE.Group()
  const dog = buildDog(quality)
  dog.mouth.add(buildCarriedBook('#8e6b54'))
  const basket = buildBasket(quality)
  group.add(dog.root, basket.root, buildBowl(quality), buildToys(quality, 3), buildBall(quality))
  return { group, dog, basket }
}

const skinned = (rig: DogRig) => {
  let mesh: THREE.SkinnedMesh | undefined
  rig.root.traverse((o) => {
    // her body (the coat shell, 3 December 2026, is a second skinned mesh)
    if ((o as THREE.SkinnedMesh).isSkinnedMesh && o.name === 'dog') mesh = o as THREE.SkinnedMesh
  })
  if (!mesh) throw new Error('no skinned mesh')
  return mesh
}

/** The box of the posed dog herself (skinned positions), without anything in her mouth. */
function posedBox(rig: DogRig, frame: DogFrame): THREE.Box3 {
  rig.apply(frame)
  rig.root.updateMatrixWorld(true)
  const mesh = skinned(rig)
  const box = new THREE.Box3()
  const v = new THREE.Vector3()
  const n = mesh.geometry.attributes.position.count
  for (let i = 0; i < n; i++) box.expandByPoint(mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld))
  return box
}

const count = (o: THREE.Object3D) => {
  let n = 0
  o.traverse(() => n++)
  return n
}

describe('the dog model', () => {
  it('the whole set fits a phone: at most 8 draw calls and 6,000 triangles on low', () => {
    const low = dogDrawCost(fullSet('low').group, false)
    const high = dogDrawCost(fullSet('high').group, false)
    const dogLow = dogDrawCost(buildDog('low').root, false)
    const dogHigh = dogDrawCost(buildDog('high').root, false)
    console.info(
      `dog set low: ${low.calls} calls, ${low.triangles} triangles (dog alone ${dogLow.calls}/${dogLow.triangles}); ` +
        `high: ${high.calls} calls, ${high.triangles} triangles (dog alone ${dogHigh.calls}/${dogHigh.triangles})`,
    )
    expect(low.calls).toBeLessThanOrEqual(8)
    expect(low.triangles).toBeLessThanOrEqual(6000)
    expect(dogLow.triangles).toBeLessThanOrEqual(3500)
    expect(dogHigh.triangles).toBeLessThanOrEqual(7500)
  })

  it('every pose, paw, mouth and wag keeps the object count and the cost', () => {
    const { group, dog } = fullSet('low')
    const objects = count(group)
    const cost = dogDrawCost(group, false)
    const check = (frame: DogFrame, what: string) => {
      dog.apply(frame)
      expect(count(group), what).toBe(objects)
      expect(dogDrawCost(group, false), what).toEqual(cost)
    }
    for (const pose of POSES) {
      check({ pose, t: 0.37 }, pose)
      check({ pose: 'stand', to: pose, mix: 0.5, t: 1.1, wag: 1, wagT: 0.3 }, `stand→${pose}`)
    }
    for (const paw of ['paw', 'highFive', 'wave'] as PawVariant[]) check({ pose: 'paw', paw, t: 0.2 }, paw)
    for (const mouth of ['closed', 'open', 'carry'] as DogMouth[]) check({ pose: 'sit', mouth }, mouth)
    check({ pose: 'sit', headTilt: -1, earsUp: 1, eyesClosed: 1, lookYaw: 0.8, lookPitch: 0.4, lean: 1, wag: 1, wagT: 2 }, 'overlays')
  })

  it('stands like a small retriever: about 0.32 m at the shoulder and 0.5 to 0.6 m long', () => {
    const rig = buildDog('low')
    rig.apply({ pose: 'stand' })
    rig.root.updateMatrixWorld(true)
    const mesh = skinned(rig)
    const v = new THREE.Vector3()
    let shoulder = 0
    let nose = -Infinity
    let rump = Infinity
    let minY = Infinity
    const pos = mesh.geometry.attributes.position
    const skin = mesh.geometry.attributes.skinIndex
    const tail = new Set(mesh.skeleton.bones.map((b, i) => (b.name.startsWith('tail') ? i : -1)).filter((i) => i >= 0))
    for (let i = 0; i < pos.count; i++) {
      mesh.getVertexPosition(i, v)
      minY = Math.min(minY, v.y)
      if (v.z > -0.1 && v.z < 0.07) shoulder = Math.max(shoulder, v.y)
      nose = Math.max(nose, v.z)
      if (!tail.has(skin.getX(i))) rump = Math.min(rump, v.z)
    }
    console.info(`stand: shoulder ${shoulder.toFixed(3)} m, nose to rump ${(nose - rump).toFixed(3)} m, lowest ${minY.toFixed(3)}`)
    expect(shoulder).toBeGreaterThan(0.3)
    expect(shoulder).toBeLessThan(0.34)
    expect(nose - rump).toBeGreaterThan(0.5)
    expect(nose - rump).toBeLessThan(0.6)
    expect(Math.abs(minY)).toBeLessThan(0.01)
    // THREE's own precise box agrees that she stands on the floor
    const box = new THREE.Box3().setFromObject(rig.root, true)
    expect(box.min.y).toBeGreaterThan(-0.02)
  })

  it('every pose keeps her on the floor; sitting and lying she stays under 0.45 m', () => {
    const rig = buildDog('low')
    const lines: string[] = []
    for (const pose of POSES) {
      for (const t of [0, 0.13, 0.41, 0.77]) {
        const box = posedBox(rig, { pose, t, wag: 1, wagT: t })
        expect(box.min.y, `${pose} t=${t}`).toBeGreaterThanOrEqual(-0.02)
        if (t === 0) lines.push(`${pose} ${box.min.y.toFixed(3)}..${box.max.y.toFixed(3)} long ${(box.max.z - box.min.z).toFixed(2)} wide ${(box.max.x - box.min.x).toFixed(2)}`)
      }
    }
    console.info(lines.join('\n'))
    for (const pose of ['sit', 'lie', 'sleep', 'belly', 'playDead', 'peekaboo'] as DogPose[]) {
      const box = posedBox(rig, { pose })
      // sitting, her head is a touch higher than standing (0.46 m), as a real dog's is
      expect(box.max.y, pose).toBeLessThan(pose === 'sit' ? 0.48 : 0.45)
      expect(box.min.y, pose).toBeLessThan(0.03) // she does not float
    }
    // lying flat she is low; curled asleep she is short
    expect(posedBox(rig, { pose: 'playDead' }).max.y).toBeLessThan(0.3)
    expect(posedBox(rig, { pose: 'lie', lookPitch: 0.8 }).min.y).toBeGreaterThanOrEqual(-0.02)
    const asleep = posedBox(rig, { pose: 'sleep' })
    expect(Math.max(asleep.max.z - asleep.min.z, asleep.max.x - asleep.min.x)).toBeLessThan(0.52)
    // halfway through the flop she is still on the floor
    for (const mix of [0.25, 0.5, 0.75]) {
      expect(posedBox(rig, { pose: 'stand', to: 'playDead', mix }).min.y, `flop ${mix}`).toBeGreaterThanOrEqual(-0.02)
    }
  })

  it('has a retriever’s head: a broad skull and a deep, medium muzzle (3 December 2026)', () => {
    const rig = buildDog('high')
    const mesh = skinned(rig)
    const pos = mesh.geometry.attributes.position
    const skin = mesh.geometry.attributes.skinIndex
    const weight = mesh.geometry.attributes.skinWeight
    const head = mesh.skeleton.bones.findIndex((b) => b.name === 'head')
    let skull = 0
    let top = -Infinity
    let bottom = Infinity
    for (let i = 0; i < pos.count; i++) {
      if (skin.getX(i) !== head || weight.getX(i) < 0.99) continue
      const z = pos.getZ(i)
      if (z > 0.17 && z < 0.23) skull = Math.max(skull, Math.abs(pos.getX(i)))
      if (z > 0.284 && z < 0.292) {
        top = Math.max(top, pos.getY(i))
        bottom = Math.min(bottom, pos.getY(i))
      }
    }
    console.info(`skull ${(skull * 2).toFixed(3)} m wide, muzzle ${(top - bottom).toFixed(3)} m deep`)
    expect(skull * 2).toBeGreaterThan(0.115)
    expect(top - bottom).toBeGreaterThan(0.045)
  })

  it('moves like a dog: a tail carried low with a curve, a trot in diagonal pairs, and a relaxed down on one hip', () => {
    const rig = buildDog('low')
    const at = (name: string) => rig.root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
    const pose = (f: DogFrame) => {
      rig.apply(f)
      rig.root.updateMatrixWorld(true)
    }
    // standing, the tail hangs from the croup and curves up again towards the tip
    pose({ pose: 'stand' })
    const [t1, t3, t4] = [at('tail1'), at('tail3'), at('tail4')]
    const rest = Object.fromEntries(['pawL', 'pawR', 'footL', 'footR'].map((n) => [n, at(n).y]))
    expect(t4.y).toBeLessThan(t1.y - 0.04)
    expect(t3.y - t4.y).toBeLessThan(t1.y - t3.y)
    // trotting, the diagonal feet rise and fall together, and the two fronts take turns
    const lift: Record<string, number[]> = { pawL: [], pawR: [], footL: [], footR: [] }
    let headLow = Infinity
    let headHigh = -Infinity
    for (let k = 0; k < 40; k++) {
      pose({ pose: 'trot', t: (k / 40) * 0.5 })
      for (const n of Object.keys(lift)) lift[n].push(at(n).y - rest[n])
      const h = at('head').y - at('chest').y
      headLow = Math.min(headLow, h)
      headHigh = Math.max(headHigh, h)
    }
    const corr = (a: number[], b: number[]) => {
      const m = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length
      const [ma, mb] = [m(a), m(b)]
      let ab = 0
      let aa = 0
      let bb = 0
      a.forEach((v, i) => {
        ab += (v - ma) * (b[i] - mb)
        aa += (v - ma) ** 2
        bb += (b[i] - mb) ** 2
      })
      return ab / Math.sqrt(aa * bb)
    }
    expect(corr(lift.pawL, lift.footR)).toBeGreaterThan(0.3)
    expect(corr(lift.pawR, lift.footL)).toBeGreaterThan(0.3)
    expect(corr(lift.pawL, lift.pawR)).toBeLessThan(-0.3)
    expect(headHigh - headLow).toBeGreaterThan(0.004) // a slight nod
    // lying down, her hips roll over: both hind feet lie out to her left
    pose({ pose: 'lie' })
    expect((at('footL').x + at('footR').x) / 2).toBeGreaterThan(0.03)
    expect(Math.abs(at('pawL').x + at('pawR').x) / 2).toBeLessThan(0.05) // front legs straight ahead
  })

  it('a pose is the same whenever it is applied (no state leaks between frames)', () => {
    const rig = buildDog('low')
    const a = posedBox(rig, { pose: 'sit' }).clone()
    posedBox(rig, { pose: 'belly', eyesClosed: 1, earsUp: 1, mouth: 'open', lean: 1, wag: 1, wagT: 3 })
    const b = posedBox(rig, { pose: 'sit' })
    expect(b.min.distanceTo(a.min)).toBeLessThan(1e-6)
    expect(b.max.distanceTo(a.max)).toBeLessThan(1e-6)
  })

  it('setLook recolours her without adding objects; best friend, muddy and shiny toggle', () => {
    const rig = buildDog('low')
    const mesh = skinned(rig)
    const objects = count(rig.root)
    const colours = () => Array.from(mesh.geometry.attributes.color.array as Float32Array)
    const material = mesh.material as THREE.MeshStandardMaterial
    const base = colours()
    const named = (n: string) => rig.root.getObjectByName(n) as THREE.Object3D
    expect(named('dog-tag').visible).toBe(true)
    expect(named('dog-heart').visible).toBe(false)

    rig.setLook({ colours: { coat: '#c98a4b' } })
    expect(colours()).not.toEqual(base)
    expect(count(rig.root)).toBe(objects)

    rig.setLook({ bestFriend: true })
    expect(colours()).toEqual(base)
    expect(named('dog-tag').visible).toBe(false)
    expect(named('dog-heart').visible).toBe(true)
    expect(dogDrawCost(rig.root, false).calls).toBe(2)

    // holiday mode: sunglasses only while a holiday is on, without new objects
    expect(named('dog-sunglasses').visible).toBe(false)
    rig.setLook({ sunglasses: true })
    expect(named('dog-sunglasses').visible).toBe(true)
    expect(count(rig.root)).toBe(objects)
    rig.setLook({})
    expect(named('dog-sunglasses').visible).toBe(false)

    rig.setLook({ muddy: true })
    const muddy = colours()
    expect(muddy).not.toEqual(base)
    rig.setLook({})
    expect(colours()).toEqual(base)

    const rough = material.roughness
    rig.setLook({ shiny: true })
    expect(material.roughness).toBeLessThan(rough)
    rig.setLook({})
    expect(material.roughness).toBe(rough)
    expect(count(rig.root)).toBe(objects)
    rig.dispose()
  })

  it('her things are one mesh each, and the basket tag can be hidden', () => {
    const basket = buildBasket('low')
    const one = (o: THREE.Object3D) => dogDrawCost(o, false)
    expect(one(basket.root).calls).toBe(1)
    const mesh = basket.root.children[0] as THREE.Mesh
    const all = mesh.geometry.drawRange.count
    basket.setEmptyTag(false)
    expect(mesh.geometry.drawRange.count).toBeLessThan(all === Infinity ? Number.MAX_VALUE : all)
    basket.setEmptyTag(true)
    const size = new THREE.Box3().setFromObject(basket.root).getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(0.5, 1)
    expect(size.z).toBeCloseTo(0.38, 1)
    expect(size.y).toBeGreaterThan(0.1)
    expect(basket.bed.y).toBeGreaterThan(0.03)
    for (const m of [buildBowl('low'), buildToys('low'), buildToys('low', 1), buildBall('low'), buildCarriedBook('#aa3355'), buildTub('low'), buildBrush(), buildBiscuit()]) {
      expect(one(m).calls).toBe(1)
      expect(m.castShadow).toBe(false)
      expect(new THREE.Box3().setFromObject(m).min.y).toBeGreaterThan(-0.04)
    }
    expect(one(buildToys('low', 1)).triangles).toBeLessThan(one(buildToys('low', 3)).triangles)
    const tub = new THREE.Box3().setFromObject(buildTub('low')).getSize(new THREE.Vector3())
    expect(tub.z).toBeGreaterThan(0.6)
    basket.dispose()
  })
})

describe('her bow tie on concert days (Hanna, 5 December 2026)', () => {
  it('shows on her collar in the charm’s place only while worn', () => {
    const rig = buildDog('low')
    const named = (n: string) => rig.root.getObjectByName(n) as THREE.Object3D
    rig.setLook({})
    expect(named('dog-bow-tie').visible).toBe(false)
    expect(named('dog-tag').visible).toBe(true)
    rig.setLook({ bestFriend: true, outfit: { bowTie: true } })
    expect(named('dog-bow-tie').visible).toBe(true)
    expect(named('dog-tag').visible).toBe(false)
    expect(named('dog-heart').visible).toBe(false)
    expect(named('dog-bandana').visible).toBe(false)
    // on the neck, near the tag
    const tag = named('dog-tag').getWorldPosition(new THREE.Vector3())
    expect(named('dog-bow-tie').getWorldPosition(new THREE.Vector3()).distanceTo(tag)).toBeLessThan(0.03)
    rig.dispose()
  })
})
