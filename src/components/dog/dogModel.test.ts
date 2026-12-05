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

  it('stands like a small felt-toy retriever: a big round head as wide as her body, stubby legs, about 0.5 m tall (5 December 2026)', () => {
    const rig = buildDog('low')
    rig.apply({ pose: 'stand' })
    rig.root.updateMatrixWorld(true)
    const mesh = skinned(rig)
    const v = new THREE.Vector3()
    const pos = mesh.geometry.attributes.position
    const skin = mesh.geometry.attributes.skinIndex
    const names = mesh.skeleton.bones.map((b) => b.name)
    let top = -Infinity
    let nose = -Infinity
    let rump = Infinity
    let minY = Infinity
    let head = 0
    let body = 0
    let belly = Infinity
    for (let i = 0; i < pos.count; i++) {
      mesh.getVertexPosition(i, v)
      const bone = names[skin.getX(i)]
      minY = Math.min(minY, v.y)
      top = Math.max(top, v.y)
      nose = Math.max(nose, v.z)
      if (!bone.startsWith('tail')) rump = Math.min(rump, v.z)
      if (bone === 'head') head = Math.max(head, Math.abs(v.x))
      if (bone === 'hips' || bone === 'spine' || bone === 'chest') body = Math.max(body, Math.abs(v.x))
      if (bone === 'spine') belly = Math.min(belly, v.y)
    }
    console.info(`stand: ${top.toFixed(3)} m tall, nose to rump ${(nose - rump).toFixed(3)} m, head ${(head * 2).toFixed(3)} m wide, body ${(body * 2).toFixed(3)} m, belly ${belly.toFixed(3)} m up`)
    expect(top).toBeGreaterThan(0.45)
    expect(top).toBeLessThan(0.53)
    expect(nose - rump).toBeGreaterThan(0.45)
    expect(nose - rump).toBeLessThan(0.6)
    // the chibi head: at least as wide as her body
    expect(head).toBeGreaterThanOrEqual(body)
    // stubby legs: her tummy a hand above the floor
    expect(belly).toBeLessThan(0.13)
    expect(Math.abs(minY)).toBeLessThan(0.01)
    // THREE's own precise box agrees that she stands on the floor
    const box = new THREE.Box3().setFromObject(rig.root, true)
    expect(box.min.y).toBeGreaterThan(-0.02)
  })

  it('every pose keeps her on the floor; sitting she stays under 0.52 m and lying under 0.46 m', () => {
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
      // sitting, her big head is a touch higher than standing (0.49 m)
      expect(box.max.y, pose).toBeLessThan(pose === 'sit' ? 0.52 : 0.46)
      expect(box.min.y, pose).toBeLessThan(0.03) // she does not float
    }
    // lying flat she is low; curled asleep she is short
    expect(posedBox(rig, { pose: 'playDead' }).max.y).toBeLessThan(0.37)
    expect(posedBox(rig, { pose: 'lie', lookPitch: 0.8 }).min.y).toBeGreaterThanOrEqual(-0.02)
    const asleep = posedBox(rig, { pose: 'sleep' })
    expect(Math.max(asleep.max.z - asleep.min.z, asleep.max.x - asleep.min.x)).toBeLessThan(0.52)
    // halfway through the flop she is still on the floor
    for (const mix of [0.25, 0.5, 0.75]) {
      expect(posedBox(rig, { pose: 'stand', to: 'playDead', mix }).min.y, `flop ${mix}`).toBeGreaterThanOrEqual(-0.02)
    }
  })

  it('has a felt toy’s face: a big round head, a short cream muzzle and big glossy eyes (5 December 2026)', () => {
    const rig = buildDog('high')
    const mesh = skinned(rig)
    const pos = mesh.geometry.attributes.position
    const skin = mesh.geometry.attributes.skinIndex
    const gloss = mesh.geometry.attributes.gloss
    const names = mesh.skeleton.bones.map((b) => b.name)
    let skull = 0
    let front = -Infinity
    let eyeGloss = 0
    let eyeCount = 0
    for (let i = 0; i < pos.count; i++) {
      const bone = names[skin.getX(i)]
      if (bone === 'head') {
        skull = Math.max(skull, Math.abs(pos.getX(i)))
        front = Math.max(front, pos.getZ(i))
      }
      if (bone === 'eyeL' || bone === 'eyeR') {
        eyeCount++
        eyeGloss += gloss.getX(i)
      }
    }
    const eyeL = rig.root.getObjectByName('eyeL')!.getWorldPosition(new THREE.Vector3())
    const eyeR = rig.root.getObjectByName('eyeR')!.getWorldPosition(new THREE.Vector3())
    const headBone = rig.root.getObjectByName('head')!.getWorldPosition(new THREE.Vector3())
    console.info(`skull ${(skull * 2).toFixed(3)} m wide, eyes ${eyeL.distanceTo(eyeR).toFixed(3)} m apart, muzzle reaches ${(front - headBone.z).toFixed(3)} m forward`)
    expect(skull * 2).toBeGreaterThan(0.25)
    // big eyes set wide on the big head, glossy (one mesh: the felt's gloss is per vertex)
    expect(eyeL.distanceTo(eyeR)).toBeGreaterThan(0.11)
    expect(eyeGloss / eyeCount).toBe(1)
    // a short muzzle: the face stays round
    expect(front - headBone.z).toBeLessThan(0.2)
  })

  it('moves like a dog: a fluffy tail curling up, a trot in diagonal pairs, and a relaxed down on one hip', () => {
    const rig = buildDog('low')
    const at = (name: string) => rig.root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
    const pose = (f: DogFrame) => {
      rig.apply(f)
      rig.root.updateMatrixWorld(true)
    }
    // standing, the felt toy's fluffy tail curls softly up from the croup
    pose({ pose: 'stand' })
    const [t1, t3, t4] = [at('tail1'), at('tail3'), at('tail4')]
    const rest = Object.fromEntries(['pawL', 'pawR', 'footL', 'footR'].map((n) => [n, at(n).y]))
    expect(t4.y).toBeGreaterThan(t1.y + 0.03)
    expect(t4.y - t3.y).toBeGreaterThan(0)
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
    // (in her own frame: lying, she turns across her basket, 5 December 2026)
    pose({ pose: 'lie' })
    const own = (n: string) => rig.root.getObjectByName('root')!.worldToLocal(at(n))
    expect((own('footL').x + own('footR').x) / 2).toBeGreaterThan(0.03)
    expect(Math.abs(own('pawL').x + own('pawR').x) / 2).toBeLessThan(0.05) // front legs straight ahead
  })

  it('breathes while resting: her middle swells and settles; without breathing (reduce motion) she keeps still', () => {
    const rig = buildDog('low')
    // the girth of her middle: the box of the vertices the breathing bone moves
    const mesh = skinned(rig)
    const breath = mesh.skeleton.bones.findIndex((b) => b.name === 'breath')
    const sk = mesh.geometry.attributes.skinIndex
    const sw = mesh.geometry.attributes.skinWeight
    const middle: number[] = []
    for (let i = 0; i < sk.count; i++) for (let k = 0; k < 4; k++) if (sk.getComponent(i, k) === breath && sw.getComponent(i, k) > 0.2) middle.push(i)
    const width = (f: DogFrame) => {
      rig.apply(f)
      rig.root.updateMatrixWorld(true)
      const box = new THREE.Box3()
      const v = new THREE.Vector3()
      for (const i of middle) box.expandByPoint(mesh.getVertexPosition(i, v))
      return box.max.x - box.min.x + (box.max.y - box.min.y)
    }
    for (const pose of ['lie', 'sleep', 'sit'] as DogPose[]) {
      const sizes = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4].map((t) => width({ pose, t, breathe: 1 }))
      expect(Math.max(...sizes) - Math.min(...sizes), pose).toBeGreaterThan(0.002)
      expect(Math.max(...sizes) - Math.min(...sizes), pose).toBeLessThan(0.03) // gentle
      const still = [0, 0.4, 0.8, 1.2].map((t) => width({ pose, t, breathe: 0 }))
      expect(Math.max(...still) - Math.min(...still), pose).toBeLessThan(1e-9)
    }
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
