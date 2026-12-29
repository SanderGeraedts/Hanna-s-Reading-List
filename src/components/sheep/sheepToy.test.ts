import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { inspectCreature, sharedCreatureMaterials } from '../creatures/model'
import { FOLD, SINK, STANDING, fold } from '#/lib/night/flockMoves'
import { makeSheep, moveSheep, poseSheep } from './sheepToy'
import type { SheepEyes, SheepPose } from './sheepToy'
import { SHEEP_KINDS, SHEEP_VERSION, daySheep, nightSheep, sheepStillNames } from './sheepStillPaths'

/** The toy sheep (T-0276 Design §1, §2 and §4): one model, five kinds, four poses, and their pictures. */

const POSES: readonly SheepPose[] = ['stand', 'graze', 'lie', 'sleep']

/** The lowest point of what is really drawn: hidden lids don't count. */
function lowest(root: THREE.Object3D): number {
  root.updateMatrixWorld(true)
  let low = Infinity
  const v = new THREE.Vector3()
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const at = o.geometry.attributes.position
    for (let i = 0; i < at.count; i++) low = Math.min(low, v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).y)
  })
  return low
}

describe('the toy sheep', () => {
  it.each(SHEEP_KINDS)('builds %s within its budget, in the shared felt', (kind) => {
    for (const [q, cap] of [['high', 7_800], ['low', 3_050]] as const) {
      const sheep = makeSheep(kind, q)
      const { triangles, drawCalls } = inspectCreature(sheep)
      expect(triangles, q).toBeLessThanOrEqual(cap)
      expect(drawCalls, q).toBeLessThanOrEqual(13)
      const wool = sheep.getObjectByName('part:body')!.children[0] as THREE.Mesh
      expect(wool.material).toBe(sharedCreatureMaterials().felt)
      wool.geometry.computeBoundingBox()
      expect(Number.isFinite(wool.geometry.boundingBox!.max.y)).toBe(true)
    }
  })

  it.each(SHEEP_KINDS)('stands %s on the ground in every pose', (kind) => {
    const sheep = makeSheep(kind, 'high')
    for (const pose of POSES) {
      poseSheep(sheep, pose, 1)
      expect(Math.abs(lowest(sheep)), pose).toBeLessThanOrEqual(0.02)
    }
  })

  it('keeps its feet on the ground on the way down and up (T-0276 step 5)', () => {
    for (const q of ['high', 'low'] as const) {
      const sheep = makeSheep('white', q)
      for (let t = 0; t <= FOLD + SINK; t += 0.1) {
        moveSheep(sheep, { ...STANDING, ...fold(t) })
        expect(Math.abs(lowest(sheep)), `${q} at ${t.toFixed(1)} s`).toBeLessThanOrEqual(0.035)
      }
      // and it lies exactly as its picture does
      moveSheep(sheep, { ...STANDING, ...fold(FOLD + SINK) })
      const lying = sheep.getObjectByName('part:head')!.position.clone()
      poseSheep(sheep, 'sleep', 0)
      expect(sheep.getObjectByName('part:head')!.position.distanceTo(lying)).toBeLessThan(1e-6)
    }
  })

  it('shows the eyes open, half shut or shut, never two at once', () => {
    const sheep = makeSheep('white', 'low')
    const shown = (eyes: SheepEyes) => {
      poseSheep(sheep, 'stand', eyes)
      return ['part:eyes', 'part:half', 'part:lids'].filter((n) => sheep.getObjectByName(n)!.visible)
    }
    expect(shown(1)).toEqual(['part:eyes'])
    // the half lid lies over the eye
    expect(shown(0.5)).toEqual(['part:eyes', 'part:half'])
    expect(shown(0)).toEqual(['part:lids'])
  })

  it('comes back to standing from any pose', () => {
    const sheep = makeSheep('pyjamas', 'low')
    const places = () => sheep.children.map((o) => [...o.position.toArray(), ...o.scale.toArray(), o.rotation.x, o.rotation.z])
    const before = places()
    for (const pose of POSES) poseSheep(sheep, pose, 0)
    expect(places()).not.toEqual(before)
    poseSheep(sheep, 'stand', 1)
    expect(places()).toEqual(before)
  })
})

describe("the toy sheep's pictures", () => {
  const dir = join(process.cwd(), 'public', 'creatures', 'sheep')

  it('has all 30, small enough, and no others', () => {
    const names = sheepStillNames()
    expect(new Set(names).size).toBe(30)
    expect(names.filter((n) => !existsSync(join(dir, n)))).toEqual([])
    expect(readdirSync(dir).sort()).toEqual([...names].sort())
    let total = 0
    for (const n of names) {
      expect(readFileSync(join(dir, n)).subarray(8, 12).toString('latin1'), n).toBe('WEBP')
      const { size } = statSync(join(dir, n))
      expect(size, n).toBeLessThanOrEqual(16 * 1024)
      total += size
    }
    expect(total).toBeLessThanOrEqual(400 * 1024)
  })

  it('asks for them with their version, so her phone never keeps an old one', () => {
    expect(nightSheep('lilac', 'sleep')).toBe(`/creatures/sheep/night-lilac-sleep.webp?v=${SHEEP_VERSION}`)
    expect(daySheep('white', 'awake')).toBe(`/creatures/sheep/day-white-awake.webp?v=${SHEEP_VERSION}`)
  })
})
