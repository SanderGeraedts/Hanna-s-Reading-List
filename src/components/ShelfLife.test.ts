import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { slimCaseGeometry } from './ShelfLife'
import { SLIM_CD_ATLAS } from './textures'
import { SLIM_CD } from '#/lib/shelfLife'

/** The slim CD case next to a paper book (BOOKS B, after the UX review). */
describe('the slim CD case', () => {
  const g = slimCaseGeometry()
  const uv = g.attributes.uv
  const facesU = (face: number) => Array.from({ length: 4 }, (_, k) => uv.getX(face * 4 + k))

  it('is one draw: one geometry with no material groups', () => {
    expect(g.groups).toHaveLength(0)
  })
  it('is a slim case: a CD case wide and tall, thin along the shelf', () => {
    g.computeBoundingBox()
    const size = g.boundingBox!.getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(SLIM_CD.t, 6)
    expect(size.y).toBeCloseTo(SLIM_CD.h, 6)
    expect(size.z).toBeCloseTo(SLIM_CD.w, 6)
  })
  it('shows the CD spine (hinges, "CD", title) on the face towards her and plastic over the insert on its sides', () => {
    const within = (us: number[], [a, b]: readonly [number, number]) => us.every((u) => u >= a - 1e-6 && u <= b + 1e-6)
    // BoxGeometry faces: +x, -x, +y, -y, +z (towards her), -z
    expect(within(facesU(4), SLIM_CD_ATLAS.spine)).toBe(true)
    expect(within(facesU(0), SLIM_CD_ATLAS.cover)).toBe(true)
    expect(within(facesU(1), SLIM_CD_ATLAS.cover)).toBe(true)
    for (const f of [2, 3, 5]) expect(within(facesU(f), SLIM_CD_ATLAS.plastic)).toBe(true)
  })
})
