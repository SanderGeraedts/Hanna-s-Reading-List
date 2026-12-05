import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { DOG_DEFAULT_COLOURS, LIGHT_FELT, buildDog } from './dogModel'
import type { DogFrame, DogRig } from './dogModel'
import { BASKET_DOG_SIZE, BASKET_RX, BASKET_RZ } from './DogInRoom'
import { supportOf } from './dogGround'

/**
 * Hanna's "improve dog b" (5 December 2026): the felt dog reads white-gold in the room's warm
 * light, fits her basket, keeps her face right in the tricks on her back and side, hides her eyes
 * behind her ears in peekaboo, has a smooth jaw line, a proper little coat, and her Piet cap sits
 * on her big head.
 */

const meshOf = (rig: DogRig, name = 'dog') => {
  let mesh: THREE.SkinnedMesh | undefined
  rig.root.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh && o.name === name) mesh = o as THREE.SkinnedMesh
  })
  if (!mesh) throw new Error(`no ${name}`)
  return mesh
}

/** The posed vertices of a skinned mesh in the rig's space, with the name of each one's main bone. */
function posed(rig: DogRig, frame: DogFrame, name = 'dog'): Array<{ p: THREE.Vector3; bone: string }> {
  rig.apply(frame)
  rig.root.position.set(0, 0, 0)
  rig.root.rotation.set(0, 0, 0)
  rig.root.updateMatrixWorld(true)
  const mesh = meshOf(rig, name)
  mesh.skeleton.update()
  const names = mesh.skeleton.bones.map((b) => b.name)
  const idx = mesh.geometry.attributes.skinIndex
  const w = mesh.geometry.attributes.skinWeight
  const out: Array<{ p: THREE.Vector3; bone: string }> = []
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
    let best = 0
    for (let k = 1; k < 4; k++) if (w.getComponent(i, k) > w.getComponent(i, best)) best = k
    out.push({ p: mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld), bone: names[idx.getComponent(i, best)] })
  }
  return out
}

const bonePos = (rig: DogRig, n: string) => rig.root.getObjectByName(n)!.getWorldPosition(new THREE.Vector3())

/** linear luminance of an sRGB colour */
const lum = (hex: string) => {
  const c = new THREE.Color(hex)
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
}

describe('her felt look, improved (Hanna, 5 December 2026)', () => {
  it('lets her white-gold coat glow a little in the warm room light, and leaves a darker coat as it is', () => {
    expect(lum(DOG_DEFAULT_COLOURS.coat)).toBeGreaterThan(LIGHT_FELT.to)
    expect(lum(DOG_DEFAULT_COLOURS.feather)).toBeGreaterThan(LIGHT_FELT.to)
    // a golden or red coat from the picker gets none of it
    expect(lum('#d9a05b')).toBeLessThan(LIGHT_FELT.from)
    expect(lum('#b0623a')).toBeLessThan(LIGHT_FELT.from)
    const material = meshOf(buildDog('low')).material as THREE.MeshPhysicalMaterial
    const shader = {
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <roughnessmap_fragment>\n#include <emissivemap_fragment>\n#include <lights_physical_fragment>',
      uniforms: {},
    } as unknown as THREE.WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, undefined as unknown as THREE.WebGLRenderer)
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance += diffuseColor.rgb')
  })

  it('fits in her basket asleep and lying: nothing of her over its rim', () => {
    for (const q of ['low', 'high'] as const) {
      const rig = buildDog(q)
      for (const frame of [{ pose: 'sleep', eyesClosed: 1 }, { pose: 'lie', lookPitch: 0.8 }] as DogFrame[]) {
        // as the room places her: centred over the cushion by her footprint, at her basket size,
        // turned as the basket is (both face the room at 0.35)
        const s = supportOf(rig, frame)
        let worst = 0
        for (const { p, bone } of posed(rig, frame)) {
          if (bone.startsWith('tail')) continue
          const x = (p.x - s.x) * BASKET_DOG_SIZE
          const z = (p.z - s.z) * BASKET_DOG_SIZE
          const r = (x / BASKET_RX) ** 2 + (z / BASKET_RZ) ** 2
          worst = Math.max(worst, r)
        }
        console.info(`basket fit ${q} ${frame.pose}: ${worst.toFixed(2)}`)
        expect(worst, `${q} ${frame.pose}`).toBeLessThan(1)
      }
    }
  })

  it('covers her eyes with her floppy ears in peekaboo', () => {
    const rig = buildDog('high')
    const pts = posed(rig, { pose: 'peekaboo' })
    for (const eye of ['eyeL', 'eyeR']) {
      const e = bonePos(rig, eye)
      const ear = eye === 'eyeL' ? 'earL' : 'earR'
      // ear felt right in front of the eye, as seen from the front
      const cover = pts.filter(({ p, bone }) => bone === ear && Math.abs(p.x - e.x) < 0.02 && Math.abs(p.y - e.y) < 0.02 && p.z > e.z)
      expect(cover.length, eye).toBeGreaterThan(0)
    }
    // and only then: sitting, her eyes are free
    const sit = posed(rig, { pose: 'sit' })
    const e = bonePos(rig, 'eyeL')
    expect(sit.some(({ p, bone }) => bone === 'earL' && Math.abs(p.x - e.x) < 0.02 && Math.abs(p.y - e.y) < 0.02 && p.z > e.z)).toBe(false)
  })

  it('keeps her face the right way round on her back, and her upper ear close to her head playing dead', () => {
    const rig = buildDog('low')
    const up = (frame: DogFrame) => {
      rig.apply(frame)
      rig.root.updateMatrixWorld(true)
      // the head's own "up" in the room
      return new THREE.Vector3(0, 1, 0).transformDirection(rig.root.getObjectByName('head')!.matrixWorld).y
    }
    // on her back her head lies on its cheek, not upside down
    expect(up({ pose: 'belly' })).toBeGreaterThan(-0.5)
    // playing dead, the upper (left) ear lies on her head: none of it stands off higher than her skull
    const pts = posed(rig, { pose: 'playDead' })
    const skull = Math.max(...pts.filter((v) => v.bone === 'head').map((v) => v.p.y))
    const ear = Math.max(...pts.filter((v) => v.bone === 'earL').map((v) => v.p.y))
    expect(ear).toBeLessThan(skull + 0.01)
  })

  it('has one soft jaw line: her chin stays inside her muzzle and cheeks', () => {
    const rig = buildDog('high')
    const pts = posed(rig, { pose: 'stand' })
    const front = (bone: string, y: number) => Math.max(-Infinity, ...pts.filter((v) => v.bone === bone && Math.abs(v.p.y - y) < 0.006).map((v) => v.p.z))
    const chin = pts.filter((v) => v.bone === 'jaw')
    const chinLow = Math.min(...chin.map((v) => v.p.y))
    const faceLow = Math.min(...pts.filter((v) => v.bone === 'head' && v.p.z > bonePos(rig, 'head').z + 0.1).map((v) => v.p.y))
    // the chin never hangs below the face, nor sticks out in front of the muzzle above it
    expect(chinLow).toBeGreaterThan(faceLow)
    for (const v of chin) expect(v.p.z).toBeLessThanOrEqual(front('head', v.p.y) + 0.002)
  })

  it('wears her raincoat up to her collar, and her Piet cap on her big head', () => {
    const rig = buildDog('low', { outfit: { coat: 'raincoat', pietCap: true } })
    const coat = posed(rig, { pose: 'stand' }, 'dog-coat')
    const collar = bonePos(rig, 'neck')
    // the coat comes up her chest to her neck, not a band round her middle
    expect(Math.max(...coat.map((v) => v.p.y))).toBeGreaterThan(collar.y + 0.01)
    expect(Math.max(...coat.map((v) => v.p.z))).toBeGreaterThan(collar.z + 0.06)
    // the cap sits on her crown: its bottom in the felt, its top above her head
    const body = posed(rig, { pose: 'stand' })
    const crown = Math.max(...body.filter((v) => v.bone === 'head').map((v) => v.p.y))
    const cap = new THREE.Box3().setFromObject(rig.root.getObjectByName('dog-piet-cap')!)
    expect(cap.min.y).toBeLessThan(crown)
    expect(cap.max.y).toBeGreaterThan(crown + 0.02)
  })

  it('has smooth round eyes up close on a computer', () => {
    const mesh = meshOf(buildDog('high'))
    const names = mesh.skeleton.bones.map((b) => b.name)
    const idx = mesh.geometry.attributes.skinIndex
    let eye = 0
    for (let i = 0; i < idx.count; i++) if (names[idx.getX(i)] === 'eyeL') eye++
    expect(eye).toBeGreaterThan(200)
  })
})
