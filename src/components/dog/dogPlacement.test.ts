import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CASE } from '#/lib/bookcase'
import { SHELF } from '#/lib/shelfLayout'
import { LAMP_AT, lampFoot, LEMON_DECEMBER_FLOOR, LEMON_DECEMBER_FLOOR_SCALE } from '../RoomExtras'
import { SHOE_PLAIN } from '../CelebrationRoom'
import { lemonTreeGeometry } from '../LemonTree'
import { BASKET_RX, BASKET_RZ, BASKET_TURN, DESK_PROPS, LOGGED_FACING, basketHome, loggedFrame } from './DogInRoom'
import { ENVELOPE_SIZE, buildToys } from './dogProps'

/**
 * The armchair went (Hanna, 30 November): her dog's basket stands where it stood, left of the
 * case, with her bowl, toys and the postcard envelope beside it; the lamp keeps its place and the
 * December lemon tree (D-0131, where the music corner stood) stands beside the basket. Nothing stands in anything else, in the case or in the wall.
 */

const front = SHELF.depth / 2
const WALL = -SHELF.depth / 2 - 0.02
const GAP = 0.02
/** where the armchair's centre stood, its turn and size (RoomExtras' CHAIR_AT before 30 November); it was 0.84 × 0.6 in its own frame */
const ARMCHAIR = (side: number): [number, number] => [-side - 0.48, front + 0.02]
const CHAIR_TURN = 0.55
const CHAIR_SCALE = 0.88
const BOWL_R = 0.076

/** three.js rotation about y, on the floor plane */
const turn = (x: number, z: number, t: number): [number, number] => [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)]

for (const side of [0.55, 0.9, 1.4]) {
  const [hx, , hz] = basketHome(side, front)
  /** inside the basket's oval (turned as it stands), grown by `m` */
  const inBasket = (x: number, z: number, m = GAP) => {
    const [a, b] = turn(x - hx, z - hz, -BASKET_TURN)
    return (a / (BASKET_RX + m)) ** 2 + (b / (BASKET_RZ + m)) ** 2 < 1
  }
  /** points around the basket's rim */
  const rim: [number, number][] = Array.from({ length: 72 }, (_, i) => {
    const [x, z] = turn(Math.cos((i / 72) * Math.PI * 2) * BASKET_RX, Math.sin((i / 72) * Math.PI * 2) * BASKET_RZ, BASKET_TURN)
    return [hx + x, hz + z]
  })
  const inCase = (x: number, z: number, m = 0) => x > -side - m && x < side + m && z < front + m
  const [lx, , lz] = LAMP_AT(side, front)
  const nearLamp = (x: number, z: number, m = GAP) => Math.hypot(x - lx, z - lz) < lampFoot(false) + m
  const bowl: [number, number] = [hx + DESK_PROPS.bowl[0], hz + DESK_PROPS.bowl[1]]
  const toysAt: [number, number] = [hx + DESK_PROPS.toys[0], hz + DESK_PROPS.toys[1]]
  /** every vertex of the toys (with five found toys and the envelope) on the floor, as placed */
  const toys = (() => {
    const g = buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: DESK_PROPS.envelope }).geometry
    const p = g.attributes.position
    return Array.from({ length: p.count }, (_, i): [number, number] => [toysAt[0] + p.getX(i), toysAt[1] + p.getZ(i)])
  })()
  const envelope = (() => {
    const [ex, ez] = DESK_PROPS.envelope
    return { x: toysAt[0] + ex, z: toysAt[1] + ez }
  })()
  /** every vertex of the lemon tree at its fullest, on the floor where it stands in December */
  const music = (() => {
    const [cx, , cz] = LEMON_DECEMBER_FLOOR(side, front)
    const out: [number, number][] = []
    for (const geo of Object.values(lemonTreeGeometry('lemons', 12))) {
      if (!geo) continue
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) out.push([cx + LEMON_DECEMBER_FLOOR_SCALE * p.getX(i), cz + LEMON_DECEMBER_FLOOR_SCALE * p.getZ(i)])
    }
    return out
  })()

  describe(`the basket where the armchair stood (a case ${side * 2} m wide)`, () => {
    it('stands where the armchair stood: left of the case, its centre inside the chair’s old footprint', () => {
      const [cx, cz] = ARMCHAIR(side)
      const [a, b] = turn(hx - cx, hz - cz, -CHAIR_TURN)
      expect(Math.abs(a)).toBeLessThan(0.42 * CHAIR_SCALE)
      expect(Math.abs(b)).toBeLessThan(0.3 * CHAIR_SCALE)
      expect(Math.max(...rim.map(([x]) => x))).toBeLessThan(-side - GAP)
    })

    it('is clear of the case, the wall and the lamp', () => {
      for (const [x, z] of rim) {
        expect(inCase(x, z, GAP)).toBe(false)
        expect(z).toBeGreaterThan(WALL + GAP)
        expect(nearLamp(x, z)).toBe(false)
      }
      expect(inBasket(lx, lz, lampFoot(false) + GAP)).toBe(false)
    })

    it('the lemon tree in December stands beside it, clear of the basket, the lamp, the case and the wall', () => {
      for (const [x, z] of music) {
        expect(inBasket(x, z, 0.03)).toBe(false)
        expect(nearLamp(x, z)).toBe(false)
        expect(inCase(x, z)).toBe(false)
        expect(z).toBeGreaterThan(WALL)
      }
      // beside it: on its left, never in front of it towards the room
      expect(Math.max(...music.map(([x]) => x))).toBeLessThan(hx)
      expect(Math.max(...music.map(([, z]) => z))).toBeLessThan(hz + BASKET_RZ)
    })

    it('her bowl stands outside the basket and in front of the case, clear of the lamp and the December lemon tree', () => {
      for (let i = 0; i < 36; i++) {
        const x = bowl[0] + Math.cos((i / 36) * Math.PI * 2) * BOWL_R
        const z = bowl[1] + Math.sin((i / 36) * Math.PI * 2) * BOWL_R
        expect(inBasket(x, z, 0)).toBe(false)
        expect(inCase(x, z)).toBe(false)
        expect(nearLamp(x, z)).toBe(false)
      }
      expect(Math.min(...music.map(([x, z]) => Math.hypot(x - bowl[0], z - bowl[1])))).toBeGreaterThan(BOWL_R + GAP)
    })

    it('her toys and the envelope lie outside the basket, the bowl, the case, the wall and the lamp', () => {
      for (const [x, z] of toys) {
        expect(inBasket(x, z, 0), `in the basket at ${x.toFixed(3)}, ${z.toFixed(3)}`).toBe(false)
        // the built-in case stands on a plinth that comes out a little (T-0285)
        expect(z < front + CASE.plinth.out && Math.abs(x) < side + CASE.plinth.out, `in the case at ${(x + side).toFixed(3)}, ${(z - front).toFixed(3)}`).toBe(false)
        expect(z).toBeGreaterThan(WALL)
        expect(nearLamp(x, z)).toBe(false)
      }
      // the envelope stands between the basket and the bowl, not in the bowl
      expect(envelope.x).toBeGreaterThan(hx)
      expect(envelope.x).toBeLessThan(bowl[0])
      expect(Math.abs(envelope.x - bowl[0]) > ENVELOPE_SIZE[0] / 2 + BOWL_R || Math.abs(envelope.z - bowl[1]) > BOWL_R + 0.012).toBe(true)
    })

    it('the Sinterklaas shoe (no fireplace, no cabinet) stands clear of her bowl and toys', () => {
      const [sx, , sz] = SHOE_PLAIN(side, front)
      expect(Math.hypot(sx - bowl[0], sz - bowl[1])).toBeGreaterThan(BOWL_R + 0.08)
      for (const [x, z] of toys) expect(Math.abs(x - sx) < 0.1 && Math.abs(z - sz) < 0.12).toBe(false)
      expect(inCase(sx, sz - 0.06)).toBe(false)
    })
  })
}

describe('logging pages: she sits up in her basket and wags, looking towards the books (Hanna, 30 November)', () => {
  it('rises from her rest into a sit and back, wagging the whole time', () => {
    for (const k of [0.05, 0.5, 0.95]) {
      const f = loggedFrame(k, 1, 'sleep')
      expect(f.pose).toBe('sleep')
      expect(f.to).toBe('sit')
      expect(f.wag).toBe(1)
    }
    expect(loggedFrame(0.5, 1).mix).toBe(1)
    expect(loggedFrame(0, 1).mix).toBe(0)
    expect(loggedFrame(1, 1).mix).toBeCloseTo(0, 5)
  })

  it('turns towards the books: the case is to her left, so she faces right of the room and looks further that way', () => {
    // 0 faces the room, π/2 faces the case
    expect(LOGGED_FACING).toBeGreaterThan(BASKET_TURN)
    expect(LOGGED_FACING).toBeLessThan(Math.PI / 2)
    expect(loggedFrame(0.5, 1).lookYaw!).toBeGreaterThan(0)
    // and tilts her head, curious (5 December 2026); none before she has sat up
    expect(Math.abs(loggedFrame(0.5, 1).headTilt!)).toBeGreaterThan(0.5)
    expect(loggedFrame(0, 1).headTilt).toBe(0)
    // the books are right of her basket in the room: her facing points towards +x
    const dir = new THREE.Vector3(Math.sin(LOGGED_FACING), 0, Math.cos(LOGGED_FACING))
    expect(dir.x).toBeGreaterThan(0.5)
  })
})
