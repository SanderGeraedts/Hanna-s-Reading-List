import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { glowColour, hardcoverSizes, shelfHardcover, takeShelfHardcover } from './BookMesh'
import { SHELF_LIGHT, shelfLightLevel } from '#/lib/roomExtras'
import { STRIP, stripSpots } from './ShelfLight'
import { SHELF, rowFloorY } from '#/lib/shelfLayout'

describe('a paperback is soft, a hardcover has boards (BOOKS A)', () => {
  const dims = { w: 0.19, h: 0.29, t: 0.034 }
  it('a paperback cover is thinner and flush with its pages', () => {
    const hard = hardcoverSizes(dims)
    const soft = hardcoverSizes(dims, true)
    expect(soft.board).toBeLessThan(hard.board / 2)
    expect(soft.over).toBeLessThan(hard.over / 4)
  })
  it('is still one shelf piece of two groups (paper, cover), at most 300 vertices, the full size', () => {
    const g = shelfHardcover(dims, true)
    expect(g.groups.length).toBe(2)
    expect(g.attributes.position.count).toBeLessThanOrEqual(300)
    g.computeBoundingBox()
    const size = g.boundingBox!.getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(dims.w, 6)
    expect(size.y).toBeCloseTo(dims.h, 6)
    expect(size.z).toBeCloseTo(dims.t, 6)
  })
  it('soft and hard books of one size do not share a shelf geometry', () => {
    const a = takeShelfHardcover(dims)
    const b = takeShelfHardcover(dims, true)
    const c = takeShelfHardcover(dims, true)
    expect(a.geometry).not.toBe(b.geometry)
    expect(b.geometry).toBe(c.geometry)
    ;[a, b, c].forEach((x) => x.release())
  })
})

describe('the warm shelf light', () => {
  it('is stronger in the evening, and a gentle lift by day', () => {
    expect(shelfLightLevel(true)).toBeGreaterThan(shelfLightLevel(false))
    expect(shelfLightLevel(false)).toBeGreaterThan(0)
    // a lift, not a floodlight: it must leave the room's own light the main light
    expect(SHELF_LIGHT.night).toBeLessThanOrEqual(0.25)
  })
  it('mixes its warm colour into the glow by share, and leaves the old white and honey as they were', () => {
    expect(glowColour(0, 0).getHexString()).toBe('ffffff')
    const led = glowColour(0, 1)
    expect(led.getHexString()).toBe(new THREE.Color(SHELF_LIGHT.colour).getHexString())
    // warm: more red than blue
    expect(led.r).toBeGreaterThan(led.b)
    const half = glowColour(0.5, 0)
    expect(half.r).toBeCloseTo(1, 5)
    expect(half.b).toBeLessThan(1)
  })
  it('has one strip under the board above every row, along the front, inside the case', () => {
    const rows = 4
    const spots = stripSpots(rows, 1.2)
    expect(spots).toHaveLength(rows)
    for (const s of spots) {
      // above the books of its row, just under the next board up
      const floor = rowFloorY(s.row, rows)
      expect(s.y).toBeGreaterThan(floor + 0.36)
      expect(s.y + STRIP.height / 2).toBeCloseTo(floor - SHELF.board + SHELF.rowHeight, 9)
      expect(s.width).toBeLessThan(1.2)
      expect(s.z).toBeLessThan(SHELF.depth / 2)
    }
  })
})
