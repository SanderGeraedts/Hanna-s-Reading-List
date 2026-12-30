import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { BATCH_2026 } from '#/lib/christmasBatches'
import { LEMON_STEPS } from '#/lib/lemonTree'
import { LEMON_DECEMBER_FLOOR_SCALE, LEMON_DECEMBER_TOP_SCALE, LEMON_TOP_ROOM, lemonDecemberSpot, plantSpot } from './RoomExtras'
import { TREE_REACH, WREATH_ROOM, christmasPieces, fireOpeningLeft, treeSpot, wreathTopX } from './ChristmasRoom'
import { SHOE_PLAIN } from './CelebrationRoom'
import { weatherWindowSpot } from './CosyExtras'
import { lemonTreeGeometry } from './LemonTree'

/**
 * The lemon tree (D-0131): its model, and where it stands in December (Hanna, 2 December 2026:
 * it stays in view while the Christmas room shows, clear of the Christmas tree, the fireplace,
 * the wreath, the darts corner and her dog's basket).
 */

const FRONT = SHELF.depth / 2
const box = (stage: (typeof LEMON_STEPS)[number]['stage'], lemons = 12) => {
  const g = lemonTreeGeometry(stage, lemons)
  const b = new THREE.Box3()
  for (const part of Object.values(g)) if (part) b.union(new THREE.Box3().setFromBufferAttribute(part.attributes.position as THREE.BufferAttribute))
  return b
}

describe('the lemon tree model', () => {
  it('grows taller and wider at every step, and stays under half a metre, like the plant it replaces', () => {
    let last = 0
    for (const { stage } of LEMON_STEPS.slice(0, -1)) {
      const h = box(stage).max.y
      expect(h, stage).toBeGreaterThan(last)
      last = h
    }
    for (const { stage } of LEMON_STEPS) expect(box(stage).max.y, stage).toBeLessThan(0.5)
  })

  it('is light on a phone: at most five draws and a few hundred triangles, lemons and all', () => {
    for (const { stage } of LEMON_STEPS) {
      const g = lemonTreeGeometry(stage, 12)
      const parts = Object.values(g).filter(Boolean) as THREE.BufferGeometry[]
      expect(parts.length).toBeLessThanOrEqual(5)
      const triangles = parts.reduce((n, p) => n + p.attributes.position.count / 3, 0)
      expect(triangles, stage).toBeLessThan(1200)
    }
  })

  it('has blossom from the blossom step and lemons only on the full tree', () => {
    expect(lemonTreeGeometry('young-tree').blossom).toBeNull()
    expect(lemonTreeGeometry('blossom').blossom).not.toBeNull()
    expect(lemonTreeGeometry('blossom', 5).lemons).toBeNull()
    expect(lemonTreeGeometry('lemons', 5).lemons).not.toBeNull()
  })
})

describe('the lemon tree in December on a computer', () => {
  const full = box('lemons')
  for (const caseWidth of [1.1, 1.68, 2.8]) {
    const side = caseWidth / 2
    const { at, scale } = lemonDecemberSpot(caseWidth, 1.5, false)
    const left = at[0] + full.min.x * scale
    const right = at[0] + full.max.x * scale

    it(`stands on the floor left of the case, away from the Christmas tree and the fireplace (case ${caseWidth} m)`, () => {
      expect(at[1]).toBe(0)
      expect(scale).toBe(LEMON_DECEMBER_FLOOR_SCALE)
      expect(right).toBeLessThan(-side)
      const tree = treeSpot(caseWidth, 1.5, false)
      expect(right).toBeLessThan(tree.x - TREE_REACH * tree.k)
      expect(right).toBeLessThan(fireOpeningLeft(caseWidth))
      // not where it stands the rest of the year (on the mantel, by the cabinet or at the right corner)
      for (const o of [
        { fireplace: true, dartsCorner: false, dayRoom: false },
        { fireplace: false, dartsCorner: true, dayRoom: true },
        { fireplace: false, dartsCorner: false, dayRoom: false },
      ])
        expect(plantSpot(caseWidth, o).at[0]).toBeGreaterThan(side)
    })

    it(`keeps below the weather window and clear of the Sinterklaas shoe (case ${caseWidth} m)`, () => {
      expect(full.max.y * scale).toBeLessThan(weatherWindowSpot(caseWidth, 1.5, true).sill)
      const [sx, , sz] = SHOE_PLAIN(side, FRONT)
      expect(Math.hypot(sx - at[0], sz - at[2])).toBeGreaterThan(0.3)
      expect(left).toBeLessThan(at[0])
    })
  }
})

describe('the lemon tree in December on an upright phone', () => {
  for (const caseWidth of [0.58, 0.7, 0.9]) {
    const side = caseWidth / 2
    const caseHeight = 2.67
    const { at, scale } = lemonDecemberSpot(caseWidth, caseHeight, true)
    const top = caseHeight + crownHeight(false)
    const full = box('lemons')

    it(`stands small on top of the case at the left, opposite the tabletop tree (case ${caseWidth} m)`, () => {
      expect(at[1]).toBeCloseTo(top)
      expect(scale).toBe(LEMON_DECEMBER_TOP_SCALE)
      // on the case's top, its whole crown inside the footprint the room keeps for it
      expect(at[0] + full.min.x * scale).toBeGreaterThan(-side - SHELF.side)
      expect(Math.max(-full.min.x, full.max.x, -full.min.z, full.max.z) * scale).toBeLessThanOrEqual(LEMON_TOP_ROOM)
      expect(at[2] + full.max.z * scale).toBeLessThanOrEqual(FRONT)
      const tree = treeSpot(caseWidth, caseHeight, true)
      expect(tree.x - TREE_REACH * tree.k - (at[0] + LEMON_TOP_ROOM)).toBeGreaterThan(0.05)
    })

    it(`keeps clear of the Advent wreath when it stands on top (case ${caseWidth} m)`, () => {
      expect(Math.abs(wreathTopX({ caseWidth, stack: null }) - at[0])).toBeGreaterThanOrEqual(WREATH_ROOM + LEMON_TOP_ROOM - 0.01)
    })

    it(`no Christmas decoration stands in its spot, however many she has (case ${caseWidth} m)`, () => {
      const p = christmasPieces({
        caseWidth,
        caseHeight,
        christmas: true,
        doorsOpen: 24,
        decorations: BATCH_2026.decorations,
        candles: 4,
        fireplace: true,
        weatherWindow: true,
        portrait: true,
        lemonTop: at[0],
      })
      for (const piece of [...p.solid, ...p.glow]) {
        const [x, y] = piece.position ?? [0, 0, 0]
        if (y < top - 0.001) continue
        expect(Math.abs(x - at[0]), `a piece at ${x.toFixed(3)}`).toBeGreaterThan(LEMON_TOP_ROOM)
      }
    })
  }
})
