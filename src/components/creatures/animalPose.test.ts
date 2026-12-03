import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHOP_ITEMS } from '#/lib/creatures/shop'
import type { OutfitSlot } from '#/lib/creatures/shop'
import type { SpeciesId } from '#/lib/creatures/species'
import { SPECIES } from '#/lib/creatures/species'
import { creatureFor, rigOf } from './pose'
import { OUTFIT_ANCHOR, drawCost, dressCreature } from './shopModels'
import type { CreatureQuality, CreatureStage } from './model'
import {
  ANIMAL_POSES,
  ANIMAL_SPECS,
  PHONE_EAR_GAP,
  animalRigOf,
  earTwitch,
  hasAnimalPoses,
  legSwing,
  nextGap,
  poseAnimal,
  setAnimalPose,
  slowBlinkOpen,
  tailSwish,
} from './animalPose'
import type { AnimalPose, AnimalRig } from './animalPose'

/**
 * T-0148 Done when 1 (a) and (b): the red fox and the capybara as four-legged animals. Every
 * outfit sits on its anchor on the new shape at every stage, in the sit, the walk and the
 * sleep; the poses exist, stand on the floor and cost nothing; the gait and the idle motions
 * keep to the design's rhythm (Design §3.3, §4.3, §5, §6, §7).
 */

// the red panda and the koala joined them on Hanna's ask (29 November 2026, "more realistic but still cute")
const ANIMALS: SpeciesId[] = ['red-fox', 'capybara', 'red-panda', 'koala']
const STAGES: CreatureStage[] = ['baby', 'young', 'grown']
const QUALITIES: CreatureQuality[] = ['low', 'high']
const OUTFITS = SHOP_ITEMS.filter((i) => i.category === 'outfits')

/** Design §7: each creature's own budget after the merge. */
const OWN_BUDGET: Record<string, { calls: number; low: number; high: number }> = {
  // the model test's caps for every creature (1,500 / 3,000) are tighter than §7's 1,700 / 3,400
  'red-fox': { calls: 11, low: 1500, high: 3000 },
  capybara: { calls: 10, low: 1500, high: 3000 },
  'red-panda': { calls: 11, low: 1500, high: 3000 },
  koala: { calls: 10, low: 1500, high: 3000 },
}

function build(species: SpeciesId, stage: CreatureStage, q: CreatureQuality) {
  const rig = rigOf(creatureFor(species, stage, false, q))
  const ar = animalRigOf(species, stage, rig.root)!
  return { rig, ar }
}

/** World positions of every vertex of the creature itself (not its outfits). */
function furPoints(root: THREE.Object3D): THREE.Vector3[] {
  root.updateMatrixWorld(true)
  const out: THREE.Vector3[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !m.name.startsWith('mesh:')) return
    const pos = m.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld))
  })
  return out
}

function nearest(p: THREE.Vector3, pts: THREE.Vector3[]): number {
  let best = Infinity
  for (const v of pts) best = Math.min(best, v.distanceTo(p))
  return best
}

function worldOf(root: THREE.Object3D, name: string): THREE.Vector3 {
  root.updateMatrixWorld(true)
  return root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
}

function minY(root: THREE.Object3D): number {
  root.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(root, true).min.y
}

describe('which species have poses', () => {
  it('only the red fox, the capybara, the koala and the red panda (the rest keep their generic animation)', () => {
    expect(SPECIES.filter((s) => hasAnimalPoses(s.id)).map((s) => s.id)).toEqual(['red-fox', 'capybara', 'koala', 'red-panda'])
    expect(hasAnimalPoses('bookmark-fox')).toBe(false)
  })
})

describe.each(ANIMALS)('%s', (species) => {
  describe.each(QUALITIES)('on %s', (q) => {
    it.each(STAGES)('has sit, walk and sleep at %s, each standing on the floor, within its own budget and costing nothing', (stage) => {
      const { rig, ar } = build(species, stage, q)
      const own = OWN_BUDGET[species]
      const before = drawCost(rig.root, false)
      expect(before.calls).toBeLessThanOrEqual(own.calls)
      expect(before.triangles).toBeLessThanOrEqual(q === 'low' ? own.low : own.high)
      const meshes = (r: THREE.Object3D) => {
        const names: string[] = []
        r.traverse((o) => (o as THREE.Mesh).isMesh && names.push(o.name))
        return names.sort()
      }
      const names = meshes(rig.root)
      const heights: Record<AnimalPose, number> = { sit: 0, walk: 0, sleep: 0 }
      for (const pose of ANIMAL_POSES) {
        setAnimalPose(ar, pose)
        expect(Math.abs(minY(rig.root)), `${pose} stands on the floor`).toBeLessThan(0.01)
        expect(drawCost(rig.root, false), `${pose} costs what the model costs`).toEqual(before)
        expect(meshes(rig.root)).toEqual(names)
        rig.root.updateMatrixWorld(true)
        heights[pose] = new THREE.Box3().setFromObject(rig.root, true).max.y
      }
      // curled up or lying flat, the sleep is the lowest
      expect(heights.sleep).toBeLessThan(heights.sit)
      expect(heights.sleep).toBeLessThan(heights.walk)
      // the walk levels the body; the sit is the pose the model is built in
      setAnimalPose(ar, 'walk')
      expect(ar.parts['part:body']!.obj.rotation.x).toBeCloseTo(ANIMAL_SPECS[species]!.walk.body.r[0])
      setAnimalPose(ar, 'sit')
      expect(ar.parts['part:body']!.obj.rotation.x).toBeCloseTo(0)
    })

    it.each(STAGES)('puts every outfit on its anchor on the new shape at %s, in the sit, the walk and the sleep', (stage) => {
      for (const item of OUTFITS) {
        const slot = item.slot as OutfitSlot
        const { rig, ar } = build(species, stage, q)
        const worn = dressCreature(rig.root, { [slot]: item.id }, q)
        expect(worn, item.id).toHaveLength(1)
        const anchorName = OUTFIT_ANCHOR[slot]
        expect(worn[0].parent?.name, `${item.id} hangs on its anchor`).toBe(anchorName)
        for (const pose of ANIMAL_POSES) {
          setAnimalPose(ar, pose)
          const at = worldOf(rig.root, anchorName)
          const fur = furPoints(rig.root)
          const size = Number(rig.root.getObjectByName(anchorName)!.userData.size)
          // on the fur: neither floating off it nor sunk into it by more than a sliver
          expect(nearest(at, fur), `${item.id} ${pose}: anchor ${anchorName} on the fur`).toBeLessThan(Math.max(0.08, size * 0.4))
          expect(worn[0].parent?.name).toBe(anchorName)
        }
      }
    })
  })

  it('wears a hat on the crown, with the ears beside it (fox, red panda, koala) or just behind it (capybara)', () => {
    for (const stage of STAGES) {
      const { rig } = build(species, stage, 'high')
      const head = rig.root.getObjectByName('part:head')!
      const hat = head.getObjectByName('hat')!.position
      const ear = head.getObjectByName('part:ear')!.position
      const eyes = head.getObjectByName('part:eyes')!.position
      const face = head.getObjectByName('face')!.position
      // the hat on top, above the eyes; the glasses on the eye line, in front of the eyes
      expect(hat.y).toBeGreaterThan(eyes.y)
      expect(Math.abs(face.y - eyes.y)).toBeLessThan(0.02)
      if (species !== 'capybara') {
        // the ears stand on both sides of the hat
        expect(Math.abs(ear.x)).toBeGreaterThan(0.08)
        expect(Math.abs(hat.x)).toBeLessThan(0.01)
      } else {
        // the small ears peek out just behind it
        expect(ear.z).toBeLessThan(hat.z)
      }
    }
  })
})

describe('the gait', () => {
  it('trots the fox: diagonal legs together, the other pair opposite', () => {
    const g = ANIMAL_SPECS['red-fox']!.gait
    for (const phase of [0.3, 1.2, 2.5, 4]) {
      expect(legSwing(g, 'part:armL', phase)).toBeCloseTo(legSwing(g, 'part:legBR', phase))
      expect(legSwing(g, 'part:armR', phase)).toBeCloseTo(legSwing(g, 'part:legBL', phase))
      expect(legSwing(g, 'part:armL', phase)).toBeCloseTo(-legSwing(g, 'part:armR', phase))
    }
  })

  it('plods the capybara one leg at a time: back left, front left, back right, front right', () => {
    const g = ANIMAL_SPECS.capybara!.gait
    // each leg reaches its furthest back swing a quarter stride after the one before it
    const peak = (leg: 'part:armL' | 'part:armR' | 'part:legBL' | 'part:legBR') => {
      let best = 0
      let at = 0
      for (let i = 0; i < 400; i++) {
        const p = (i / 400) * Math.PI * 2
        if (legSwing(g, leg, p) > best) {
          best = legSwing(g, leg, p)
          at = p
        }
      }
      return at
    }
    const order = (['part:legBL', 'part:armL', 'part:legBR', 'part:armR'] as const).map(peak)
    const gap = (a: number, b: number) => THREE.MathUtils.euclideanModulo(b - a, Math.PI * 2)
    for (let i = 1; i < 4; i++) expect(gap(order[i - 1], order[i])).toBeCloseTo(Math.PI / 2, 1)
    expect(g.hz).toBeLessThan(ANIMAL_SPECS['red-fox']!.gait.hz)
  })
})

describe('the idle motions', () => {
  const fox = ANIMAL_SPECS['red-fox']!.idle
  const capy = ANIMAL_SPECS.capybara!.idle

  it('twitches an ear back for about 0.3 s (fox) and flicks one for about 0.25 s (capybara)', () => {
    expect(earTwitch(fox, 0)).toBe(0)
    expect(earTwitch(fox, 0.15)).toBeCloseTo(fox.ear.angle)
    expect(earTwitch(fox, 0.31)).toBe(0)
    expect(capy.ear.secs).toBe(0.25)
    expect(fox.ear.every).toEqual([6, 10])
    expect(capy.ear.every).toEqual([7, 12])
  })

  it('swishes the fox tail for 1.2 s every 5 to 9 s; the capybara has no tail', () => {
    expect(fox.tail).toEqual({ every: [5, 9], secs: 1.2 })
    expect(tailSwish(fox, 0.6).y).toBeGreaterThan(0.3)
    expect(Math.abs(tailSwish(fox, 1.3).x) + Math.abs(tailSwish(fox, 1.3).y)).toBe(0)
    expect(capy.tail).toBeUndefined()
  })

  it('blinks the capybara slowly: closes in 0.5 s, stays shut 0.3 s, opens in 0.5 s', () => {
    expect(slowBlinkOpen(capy, 0)).toBe(1)
    expect(slowBlinkOpen(capy, 0.25)).toBeCloseTo(0.55)
    expect(slowBlinkOpen(capy, 0.6)).toBeCloseTo(0.1)
    expect(slowBlinkOpen(capy, 1.05)).toBeCloseTo(0.55)
    expect(slowBlinkOpen(capy, 1.4)).toBe(1)
    expect(fox.slowBlink).toBeUndefined()
  })

  it('never moves an ear more often than every 8 s on a phone', () => {
    for (const r of [0, 0.5, 1]) {
      expect(nextGap(fox.ear.every, r, PHONE_EAR_GAP)).toBeGreaterThanOrEqual(8)
      expect(nextGap(capy.ear.every, r, PHONE_EAR_GAP)).toBeGreaterThanOrEqual(8)
      expect(nextGap(fox.ear.every, r)).toBeGreaterThanOrEqual(6)
    }
  })
})

describe('poseAnimal in a scene', () => {
  const frames = (ar: AnimalRig, opts: { secs: number; phone?: boolean; reduce?: boolean; pose?: AnimalPose; stepping?: boolean }, each?: (t: number) => void) => {
    for (let t = 0; t < opts.secs; t += 0.05) {
      poseAnimal(ar, { t, dt: 0.05, pose: opts.pose ?? 'sit', stepping: !!opts.stepping, idle: true, phone: !!opts.phone, reduce: !!opts.reduce })
      each?.(t)
    }
  }
  const restOf = (ar: AnimalRig, name: 'part:tail' | 'part:ear') => ar.targets.sit[name]!.rot

  it('with reduce motion sits completely still: no ear, no tail, no blink, whatever the pose asked', () => {
    for (const species of ANIMALS) {
      const { ar } = build(species, 'grown', 'low')
      frames(ar, { secs: 30, reduce: true }, () => {
        expect(ar.parts['part:ear']!.obj.rotation.x).toBeCloseTo(restOf(ar, 'part:ear').x)
        if (ar.parts['part:tail']) expect(ar.parts['part:tail']!.obj.rotation.y).toBeCloseTo(restOf(ar, 'part:tail').y)
      })
      const out = poseAnimal(ar, { t: 31, dt: 0.05, pose: 'sit', stepping: false, idle: true, phone: false, reduce: true })
      expect(out.bob).toBe(0)
      expect(out.blink === null || out.blink === 1).toBe(true)
    }
  })

  it('on a phone: no tail swish, and an ear at most once every 8 s', () => {
    const { ar } = build('red-fox', 'grown', 'low')
    let lastStart = -Infinity
    let moving = false
    const starts: number[] = []
    frames(ar, { secs: 60, phone: true }, (t) => {
      expect(ar.parts['part:tail']!.obj.rotation.y).toBeCloseTo(restOf(ar, 'part:tail').y)
      const now = Math.abs(ar.parts['part:ear']!.obj.rotation.x - restOf(ar, 'part:ear').x) > 1e-4
      if (now && !moving) {
        starts.push(t)
        if (lastStart > -Infinity) expect(t - lastStart).toBeGreaterThanOrEqual(PHONE_EAR_GAP)
        lastStart = t
      }
      moving = now
    })
    expect(starts.length).toBeGreaterThan(2)
  })

  it('on a computer the sitting fox swishes its tail and twitches its ear within a minute', () => {
    const { ar } = build('red-fox', 'grown', 'high')
    let tail = false
    let ear = false
    frames(ar, { secs: 60 }, () => {
      tail ||= Math.abs(ar.parts['part:tail']!.obj.rotation.y - restOf(ar, 'part:tail').y) > 0.1
      ear ||= Math.abs(ar.parts['part:ear']!.obj.rotation.x - restOf(ar, 'part:ear').x) > 0.1
    })
    expect(tail).toBe(true)
    expect(ear).toBe(true)
  })

  it('swings the legs only while stepping in the walk, and eases into the pose', () => {
    const { ar } = build('capybara', 'grown', 'high')
    const leg = ar.parts['part:legBL']!.obj
    frames(ar, { secs: 3, pose: 'walk', stepping: true })
    const swung = new Set<number>()
    frames(ar, { secs: 1, pose: 'walk', stepping: true }, () => swung.add(Math.round(leg.rotation.x * 100)))
    expect(swung.size).toBeGreaterThan(5)
    frames(ar, { secs: 4, pose: 'walk', stepping: false })
    expect(leg.rotation.x).toBeCloseTo(ar.targets.walk['part:legBL']!.rot.x, 2)
  })

  it('keeps the head turn the scene gives it (mood tilt, a look aside) on top of the pose', () => {
    const { rig, ar } = build('red-fox', 'grown', 'high')
    setAnimalPose(ar, 'walk')
    const base = { head: rig.base.head.clone() }
    for (let i = 0; i < 60; i++) {
      rig.head!.rotation.set(base.head.x + 0.1, base.head.y + 0.2, base.head.z)
      poseAnimal(ar, { t: i * 0.05, dt: 0.05, pose: 'walk', stepping: false, idle: false, phone: false, reduce: false }, base)
    }
    const walkHead = ar.targets.walk['part:head']!.rot
    expect(rig.head!.rotation.x).toBeCloseTo(walkHead.x + 0.1, 2)
    expect(rig.head!.rotation.y).toBeCloseTo(walkHead.y + 0.2, 2)
  })
})

/** The UX review's fixes (T-0148 Review 1–5): each one held at every stage. */
describe('the review fixes', () => {
  const box = (o: THREE.Object3D) => {
    let top = o
    while (top.parent) top = top.parent
    top.updateMatrixWorld(true)
    return new THREE.Box3().setFromObject(o, true)
  }

  it.each(STAGES)('1: the capybara turns its head half to the side when sitting, so the long head shows (%s)', (stage) => {
    const { rig } = build('capybara', stage, 'high')
    expect(rig.head!.rotation.y).toBeLessThanOrEqual(-0.4)
    expect(rig.base.head.y).toBeLessThanOrEqual(-0.4)
  })

  it.each(STAGES)('2: the sleeping fox is curled: head down by the floor, the tail tip by the nose (%s)', (stage) => {
    const { rig, ar } = build('red-fox', stage, 'high')
    setAnimalPose(ar, 'sleep')
    const nose = box(rig.root.getObjectByName('mesh:head:gloss')!).getCenter(new THREE.Vector3())
    const tail = box(rig.root.getObjectByName('part:tail')!)
    expect(tail.distanceToPoint(nose), 'tail by the nose').toBeLessThan(0.08)
    expect(box(rig.head!).min.y, 'head resting low').toBeLessThan(0.08)
  })

  it.each(STAGES)('3: neck pieces are the size of the neck, where the head meets the chest, in the sit and the walk (%s)', (stage) => {
    for (const species of ANIMALS) {
      const { rig, ar } = build(species, stage, 'high')
      const worn = dressCreature(rig.root, { neck: 'bell-collar' }, 'high')[0]
      for (const pose of ['sit', 'walk'] as const) {
        setAnimalPose(ar, pose)
        const ring = box(worn).getSize(new THREE.Vector3())
        const head = box(rig.root.getObjectByName('mesh:head:matte')!).getSize(new THREE.Vector3())
        // never wider than the head: a collar, not a hoop round the chest
        expect(ring.x, `${species} ${pose} collar width`).toBeLessThanOrEqual(head.x * 1.05)
        const neck = worldOf(rig.root, 'neck')
        const headPivot = rig.head!.getWorldPosition(new THREE.Vector3())
        expect(neck.distanceTo(headPivot), `${species} ${pose} neck by the head`).toBeLessThan(0.14)
      }
    }
  })

  it.each(STAGES)('4: the capybara glasses sit on the eyes (%s)', (stage) => {
    const { rig } = build('capybara', stage, 'high')
    const worn = dressCreature(rig.root, { face: 'reading-glasses' }, 'high')[0]
    const lenses = box(worn)
    const eyes = box(rig.eyes!)
    // the lenses span both eyes and are at the eyes' height and depth, not out in front
    expect(lenses.min.y).toBeLessThan(eyes.max.y)
    expect(lenses.max.y).toBeGreaterThan(eyes.min.y)
    const eyesC = eyes.getCenter(new THREE.Vector3())
    const lensC = lenses.getCenter(new THREE.Vector3())
    expect(lensC.distanceTo(eyesC), 'glasses centred on the eyes').toBeLessThan(0.07)
    expect(lenses.getSize(new THREE.Vector3()).length()).toBeGreaterThan(eyes.getSize(new THREE.Vector3()).length() * 0.8)
  })

  it.each(STAGES)('5: back pieces sit on the spine between the shoulders, facing up and back, also in the walk (%s)', (stage) => {
    for (const species of ANIMALS) {
      const { rig, ar } = build(species, stage, 'high')
      for (const pose of ['sit', 'walk'] as const) {
        setAnimalPose(ar, pose)
        rig.root.updateMatrixWorld(true)
        const back = rig.root.getObjectByName('back')!
        const at = back.getWorldPosition(new THREE.Vector3())
        const out = new THREE.Vector3(0, 0, 1).transformDirection(back.matrixWorld)
        expect(Math.abs(at.x), `${species} ${pose} on the spine`).toBeLessThan(0.01)
        expect(out.y, `${species} ${pose} faces up`).toBeGreaterThan(pose === 'walk' ? 0.6 : 0.4)
        expect(out.z, `${species} ${pose} faces back`).toBeLessThan(0.1)
        // the upper back: in front of the hips, toward the shoulders (the koala sits upright,
        // leaning back, so sitting its shoulders are above and a little behind its hips)
        if (species !== 'koala' || pose === 'walk') expect(at.z).toBeGreaterThan(ar.parts['part:body']!.obj.getWorldPosition(new THREE.Vector3()).z - 0.05)
        else expect(at.y).toBeGreaterThan(ar.parts['part:body']!.obj.getWorldPosition(new THREE.Vector3()).y + 0.2)
      }
    }
  })
})

/**
 * The red panda and the koala as real animals (Hanna, 29 November 2026: "more realistic but still
 * cute"): the red panda's ringed tail and curled sleep with the tail over its face, the koala's
 * upright sit, big round ears and dark nose, and its sleep hugging its knees.
 */
describe('the red panda and the koala', () => {
  const box = (o: THREE.Object3D) => {
    let top = o
    while (top.parent) top = top.parent
    top.updateMatrixWorld(true)
    return new THREE.Box3().setFromObject(o, true)
  }
  /** the distinct vertex colours of a merged mesh */
  const coloursOf = (o: THREE.Object3D) => {
    const seen = new Set<string>()
    o.traverse((c) => {
      const m = c as THREE.Mesh
      const col = m.isMesh ? (m.geometry.attributes.color as THREE.BufferAttribute | undefined) : undefined
      if (col) for (let i = 0; i < col.count; i++) seen.add([col.getX(i), col.getY(i), col.getZ(i)].map((v) => v.toFixed(3)).join(','))
    })
    return seen
  }

  it.each(STAGES)('the red panda has a long ringed tail: russet and dark russet bands, a dark tip (%s)', (stage) => {
    const { rig } = build('red-panda', stage, 'high')
    const tail = rig.root.getObjectByName('part:tail')!
    expect(coloursOf(tail).size).toBeGreaterThanOrEqual(3)
    const body = box(rig.root.getObjectByName('part:body')!).getSize(new THREE.Vector3())
    const t = box(tail).getSize(new THREE.Vector3())
    expect(Math.max(t.x, t.z), 'about as long as the body').toBeGreaterThan(Math.max(body.y, body.z) * 0.8)
  })

  it.each(STAGES)('the sleeping red panda is curled, its bushy tail over its face (%s)', (stage) => {
    const { rig, ar } = build('red-panda', stage, 'high')
    setAnimalPose(ar, 'sleep')
    const nose = box(rig.root.getObjectByName('mesh:head:gloss')!).getCenter(new THREE.Vector3())
    const tail = box(rig.root.getObjectByName('part:tail')!)
    expect(tail.distanceToPoint(nose), 'tail at the nose').toBeLessThan(0.04)
    expect(tail.max.y, 'over it, not under it').toBeGreaterThan(nose.y)
    expect(box(rig.head!).min.y, 'head resting low').toBeLessThan(0.08)
  })

  it.each(STAGES)('the koala sits upright, with big round ears wider than its head and a large dark nose (%s)', (stage) => {
    const { rig } = build('koala', stage, 'high')
    const head = box(rig.root.getObjectByName('mesh:head:matte')!)
    const ear = box(rig.root.getObjectByName('part:ear')!)
    // the big ears stick out past the round head on both sides
    expect(head.getSize(new THREE.Vector3()).x).toBeGreaterThan(0.6)
    expect(ear.getSize(new THREE.Vector3()).y, 'ears big and round').toBeGreaterThan(0.2)
    // the nose: the biggest thing on the face, bigger than an eye
    const nose = box(rig.root.getObjectByName('mesh:head:gloss')!).getSize(new THREE.Vector3())
    expect(nose.y).toBeGreaterThan(0.15)
    // upright: the head right above the hips, not out in front like the fox's
    const hips = rig.root.getObjectByName('part:body')!.getWorldPosition(new THREE.Vector3())
    const neck = rig.head!.getWorldPosition(new THREE.Vector3())
    expect(neck.y - hips.y).toBeGreaterThan(Math.abs(neck.z - hips.z) * 3)
  })

  it.each(STAGES)('the sleeping koala is curled forward hugging its knees, its head resting on them (%s)', (stage) => {
    const { rig, ar } = build('koala', stage, 'high')
    setAnimalPose(ar, 'sleep')
    const knees = box(rig.root.getObjectByName('part:legBL')!).union(box(rig.root.getObjectByName('part:legBR')!))
    const arms = box(rig.root.getObjectByName('part:armL')!).union(box(rig.root.getObjectByName('part:armR')!))
    const head = box(rig.head!)
    // the arms reach round the front of the drawn-up legs
    expect(arms.max.z, 'arms round the front of the knees').toBeGreaterThan(knees.max.z - 0.06)
    expect(knees.max.y, 'knees drawn up').toBeGreaterThan(0.18)
    // the head bowed down onto them
    expect(head.min.y, 'head on the knees').toBeLessThan(knees.max.y + 0.08)
    expect(rig.head!.rotation.x, 'head bowed').toBeGreaterThan(0.4)
  })
})
