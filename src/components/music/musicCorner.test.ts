import { describe, expect, it } from 'vitest'
import { SHELF } from '#/lib/shelfLayout'
import { LAMP_AT, LAMP_FOOT, MUSIC_AT, MUSIC_SCALE, MUSIC_TURN } from '../RoomExtras'
import { BASKET_RX, BASKET_RZ, BASKET_TURN, basketHome } from '../dog/DogInRoom'
import { musicCornerGeometry } from './musicModels'

/**
 * T-0154/T-0155 second UX review: the music corner's instrument stand stood in the left part of
 * her dog's basket. Since 30 November the armchair is gone and the basket stands where it stood
 * (Hanna); the corner stands beside the basket, on its left, with a gap, and clear of the lamp,
 * the bookcase and the wall. (dogPlacement.test.ts checks the rest of the basket's corner.)
 */

const side = 0.9 // any case width: everything here is placed from the case's left side
const front = SHELF.depth / 2
const GAP = 0.03

/** three.js rotation about y, on the floor plane */
const turn = (x: number, z: number, t: number): [number, number] => [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)]

/** the music corner's footprint on the floor, every vertex of both stands, as placed in the room */
function musicFootprint(): [number, number][] {
  const g = musicCornerGeometry()
  const [cx, , cz] = MUSIC_AT(side, front)
  const out: [number, number][] = []
  for (const geo of [g.wood, g.metal]) {
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [x, z] = turn(-MUSIC_SCALE * p.getX(i), MUSIC_SCALE * p.getZ(i), MUSIC_TURN)
      out.push([cx + x, cz + z])
    }
  }
  return out
}

/** inside the basket (its oval, turned as DogInRoom places it on a computer), grown by `m` */
function inBasket(x: number, z: number, m: number) {
  const [hx, , hz] = basketHome(side, front)
  const [a, b] = turn(x - hx, z - hz, -BASKET_TURN)
  return (a / (BASKET_RX + m)) ** 2 + (b / (BASKET_RZ + m)) ** 2 < 1
}

describe('the music corner beside her dog (T-0154/T-0155 review; the basket in the armchair’s place, 30 Nov)', () => {
  const foot = musicFootprint()

  it('no part of either stand is in the basket, with a gap', () => {
    expect(foot.filter(([x, z]) => inBasket(x, z, GAP))).toHaveLength(0)
  })

  it('stands beside the basket on its left, not in front of it', () => {
    const [hx, , hz] = basketHome(side, front)
    expect(Math.max(...foot.map(([x]) => x))).toBeLessThan(hx)
    expect(Math.max(...foot.map(([, z]) => z))).toBeLessThan(hz + BASKET_RZ)
  })

  it('stays out of the lamp, the case and the wall', () => {
    const [lx, , lz] = LAMP_AT(side, front)
    for (const [x, z] of foot) {
      expect(Math.hypot(x - lx, z - lz)).toBeGreaterThan(LAMP_FOOT)
      expect(x > -side && z < front).toBe(false)
      expect(z).toBeGreaterThan(-front - 0.02)
    }
  })
})
