import { describe, expect, it } from 'vitest'
import { TREASURE } from '#/lib/shelfLayout'
import { TREASURE_NAMES } from '#/lib/shelfTreasures'
import type { BookTreasureKind, TreasureKind } from '#/lib/shelfTreasures'
import { KEEPSAKE_MODELS } from '#/lib/keepsakeModels'
import { THINGS } from '#/lib/roomThings'
import { MAX_TREASURE_TRIANGLES, treasureFelt, treasureGeometry } from './treasureModels'
import { feltMaterial } from './creatures/felt'
import { sharedCreatureMaterials } from './creatures/model'

/**
 * The treasures and keepsakes as felt toys on a plinth (Hanna, 5 December 2026): each one draw (one
 * merged geometry, colours in its vertices, one shared felt), within its footprint on the shelf,
 * and light enough for her phone: 12 on the shelf stay under 12 draws and 11,000 triangles.
 */

const bookKinds = Object.keys(TREASURE_NAMES) as BookTreasureKind[]
const keepsakeKinds = [...new Set([...Object.values(KEEPSAKE_MODELS).flatMap((y) => Object.values(y ?? {})), 'gift' as const])]
// her own things (T-0227) stand on the same plinth, inside the same footprint
const thingKinds = THINGS.map((t) => t.kind)
const kinds: TreasureKind[] = [...bookKinds, ...keepsakeKinds, ...thingKinds]

describe('felt treasures', () => {
  it('has a model for every treasure and every keepsake', () => {
    expect(bookKinds).toHaveLength(12)
    expect(keepsakeKinds.length).toBeGreaterThanOrEqual(24)
  })

  it.each(kinds)('%s: one geometry with felt colours, on its plinth, inside the footprint, light', (kind) => {
    const g = treasureGeometry(kind)
    expect(g.attributes.color, 'colours in the vertices').toBeTruthy()
    expect(g.index).toBeNull()
    const b = g.boundingBox!
    expect(b.min.y).toBeGreaterThanOrEqual(-1e-6)
    expect(b.max.y).toBeLessThanOrEqual(TREASURE.h)
    expect(b.max.x - b.min.x).toBeLessThanOrEqual(TREASURE.w)
    expect(b.max.z - b.min.z).toBeLessThanOrEqual(TREASURE.d)
    expect(Math.max(Math.abs(b.min.x), Math.abs(b.max.x))).toBeLessThanOrEqual(TREASURE.w / 2)
    expect(Math.max(Math.abs(b.min.z), Math.abs(b.max.z))).toBeLessThanOrEqual(TREASURE.d / 2)
    // something stands on the plinth (taller than the plinth alone)
    expect(b.max.y).toBeGreaterThan(0.015)
    expect(g.attributes.position.count / 3).toBeLessThanOrEqual(MAX_TREASURE_TRIANGLES)
    // made once, shared
    expect(treasureGeometry(kind)).toBe(g)
  })

  it('12 of the heaviest on the shelf: 12 draws, under 11,000 triangles', () => {
    const tris = kinds.map((k) => treasureGeometry(k).attributes.position.count / 3).sort((a, b) => b - a)
    expect(tris.slice(0, 12).reduce((a, b) => a + b, 0)).toBeLessThan(11_000)
  })

  it('one felt material, shared; the picked one glows warm', () => {
    expect(treasureFelt()).toBe(treasureFelt())
    expect(treasureFelt(true)).not.toBe(treasureFelt())
    expect(treasureFelt().vertexColors).toBe(true)
    expect(treasureFelt().sheen).toBeGreaterThan(0)
    expect(treasureFelt(true).emissiveIntensity).toBeGreaterThan(0)
  })

  it("wears the felt creatures' own felt, not a copy of it (bug hunt, 5 December 2026)", () => {
    expect(treasureFelt()).toBe(feltMaterial())
    expect(feltMaterial()).toBe(sharedCreatureMaterials().felt)
    // the picked glow is its own material: the creatures' felt never glows
    treasureFelt(true)
    expect(feltMaterial().emissiveIntensity).toBe(1)
    expect(feltMaterial().emissive.getHex()).toBe(0)
  })
})
