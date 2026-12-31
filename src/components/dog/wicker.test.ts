import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildBasket } from './dogProps'
import { WEAVE, WEAVE_BANDS, weaveAt, weaveTextures } from './wicker'

const light = ([r, g, b]: readonly number[]) => 0.3 * r + 0.6 * g + 0.1 * b

/** The basket is woven thickly inside and out, on a phone too (T-0286, UX review 31 December 2026). */
describe('the weave of the dog basket', () => {
  it('has thick strands with a dark gap between every two coils', () => {
    const [from, to] = WEAVE_BANDS.coils
    const across = (v: number) => Array.from({ length: 16 }, (_, i) => light(weaveAt(i / 16, v).colour)).reduce((a, b) => a + b) / 16
    for (let i = 1; i < WEAVE.coils; i++) {
      const gap = from + ((to - from) * i) / WEAVE.coils
      expect(across(gap)).toBeLessThan(across(gap + (to - from) / WEAVE.coils / 2) * 0.65)
    }
  })
  it('fits together where the picture repeats, and is plain white for the cushion, leash and tag', () => {
    for (const v of [0.05, 0.3, 0.6, 0.8]) weaveAt(0, v).colour.forEach((c, i) => expect(c).toBeCloseTo(weaveAt(1, v).colour[i], 3))
    expect(weaveAt(0.3, WEAVE_BANDS.plain).colour).toEqual([255, 255, 255])
  })
  it.each(['low', 'high'] as const)('lies on the inside and the outside of the wall and on a round rim (%s)', (quality) => {
    const mesh = buildBasket(quality).root.children[0] as THREE.Mesh
    const material = mesh.material as THREE.MeshStandardMaterial
    expect(material.map).toBe(weaveTextures(quality === 'low').map)
    // a phone's weave is painted in the colours alone
    expect(!!material.normalMap).toBe(quality === 'high')
    const [p, n, uv] = [mesh.geometry.attributes.position, mesh.geometry.attributes.normal, mesh.geometry.attributes.uv]
    let [inside, outside] = [0, 0]
    const rim = new Set<string>()
    for (let i = 0; i < p.count; i++) {
      if (uv.getY(i) > WEAVE_BANDS.rim[1]) continue
      const out = p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)
      if (uv.getY(i) <= WEAVE_BANDS.coils[1]) out > 0 ? outside++ : inside++
      // the rim, cut at the back
      else if (Math.abs(p.getX(i)) < 1e-6 && p.getZ(i) < 0) rim.add(p.getZ(i).toFixed(4))
    }
    expect(inside).toBeGreaterThan(50)
    expect(outside).toBeGreaterThan(50)
    // no angular rim: at least six flats round it
    expect(rim.size).toBeGreaterThanOrEqual(6)
  })
})
