import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { WALL_FIRE } from '#/lib/roomWall'
import { fireplaceGeometry, wallFireplaceGeometry } from './CosyExtras'
import { CABINET, cabinetGeometry, cabinetShelfTop } from './darts/DartsRoom'
import { PHONE_PUMPKINS, seasonGeometry, seasonSpot } from './RoomExtras'

const wooden = (g: THREE.BufferGeometry) => {
  const [p, w] = [g.attributes.position, g.attributes.aWood]
  return Array.from({ length: p.count }, (_, i) => i).filter((i) => w.getX(i) === 1).map((i) => [p.getX(i), p.getY(i), p.getZ(i)])
}
const span = (at: number[][], axis: number) => Math.max(...at.map((q) => q[axis])) - Math.min(...at.map((q) => q[axis]))

describe("the case's own wood on other furniture (T-0286 review)", () => {
  it.each([['in the wall', wallFireplaceGeometry()], ['free-standing', fireplaceGeometry()]] as const)('the mantel %s has it, with round edges, and the stone has not', (_, g) => {
    const top = wooden(g)
    expect(top.length).toBeGreaterThan(100)
    // only the mantel: nothing wooden lower than the two boards
    expect(span(top, 1)).toBeLessThan(0.05)
    // round: many heights along the front edge of the top board, not a corner
    const front = Math.max(...top.map((q) => q[2]))
    const heights = new Set(top.filter((q) => q[2] > front - 0.013).map((q) => q[1].toFixed(4)))
    expect(heights.size).toBeGreaterThanOrEqual(6)
  })
  it('the mantel in the wall keeps its size', () => {
    const top = wooden(wallFireplaceGeometry())
    expect(span(top, 0)).toBeCloseTo(WALL_FIRE.mantel.w, 3)
    expect(Math.max(...top.map((q) => q[2]))).toBeCloseTo(WALL_FIRE.mantel.out, 3)
  })
  it('the trophy cabinet is all of that wood, open in front, as high as before', () => {
    const g = cabinetGeometry()
    expect(wooden(g)).toHaveLength(g.attributes.position.count)
    g.computeBoundingBox()
    expect(g.boundingBox!.max.y).toBeCloseTo(CABINET.h, 4)
    expect(g.boundingBox!.min.y).toBeCloseTo(0, 4)
    // three shelves with room for the tallest cup (9 cm)
    for (const row of [0, 1, 2]) expect((row ? cabinetShelfTop(row - 1) - 0.016 : CABINET.h - 0.06) - cabinetShelfTop(row)).toBeGreaterThan(0.1)
  })
})

describe('the pumpkins on an upright phone (T-0286 review)', () => {
  it('lie left and right of her basket, not behind it', () => {
    // half the phone's case, and her basket there (DogInRoom: 0.25 half wide at 0.65 of its size, its middle a little left)
    const side = 0.318
    const g = seasonGeometry('pumpkins', '#b9a3d8', side)
    const x0 = seasonSpot(side, 0.15, false)[0]
    const xs = Array.from({ length: g.attributes.position.count }, (_, i) => x0 + g.attributes.position.getX(i))
    const [right, left] = [xs.filter((x) => x > 0), xs.filter((x) => x < 0)]
    expect(Math.min(...right)).toBeGreaterThan(0.12)
    expect(Math.max(...left)).toBeLessThan(-0.18)
    expect(PHONE_PUMPKINS.left(side) + x0).toBeCloseTo(-side + 0.065, 6)
  })
})
