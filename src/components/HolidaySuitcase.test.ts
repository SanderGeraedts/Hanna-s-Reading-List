import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF } from '#/lib/shelfLayout'
import type { Season } from '#/lib/roomExtras'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'
import { TREE_REACH, treeSpot } from './ChristmasRoom'
import { seasonGeometry } from './RoomExtras'
import { buildBasket, buildBowl, buildToys } from './dog/dogProps'
import { BASKET_TURN, DESK_PROPS, basketHome } from './dog/DogInRoom'
import { cameraZ, frameCase } from './cameraAim'

/**
 * The holiday suitcase's spot (UX review, 30 November 2026): it stood against the Christmas tree's
 * pot and the season's piece, half below the screen at 1280×800. Now: fully in view, with room on
 * every side, clear of the tree, the season's piece, and her basket, bowl, toys and envelope. Since
 * 30 November the armchair is gone and the basket stands where it stood, left of the case; the
 * camera takes in the floor in front of the case even with the Now-reading stack (roomFraming).
 */

const FRONT = SHELF.depth / 2
const MARGIN = 0.04

type Rect = { x0: number; x1: number; z0: number; z1: number }
const rectOf = (b: THREE.Box3, dx: number, dz: number): Rect => ({ x0: b.min.x + dx, x1: b.max.x + dx, z0: b.min.z + dz, z1: b.max.z + dz })
const apart = (a: Rect, b: Rect, m = MARGIN) => a.x1 + m <= b.x0 || b.x1 + m <= a.x0 || a.z1 + m <= b.z0 || b.z1 + m <= a.z0

/** the suitcase's footprint on the floor, turned */
function suitcaseRect(caseWidth: number): Rect {
  const s = suitcaseSpot(caseWidth, FRONT)
  const c = Math.abs(Math.cos(s.turn))
  const n = Math.abs(Math.sin(s.turn))
  const ex = (SUITCASE.w / 2) * c + (SUITCASE.d / 2) * n
  const ez = (SUITCASE.w / 2) * n + (SUITCASE.d / 2) * c
  return { x0: s.x - ex, x1: s.x + ex, z0: s.z - ez, z1: s.z + ez }
}

/** the suitcase's 8 corners, for the camera */
function corners(caseWidth: number): THREE.Vector3[] {
  const s = suitcaseSpot(caseWidth, FRONT)
  const m = new THREE.Matrix4().compose(new THREE.Vector3(s.x, 0, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.turn, 0)), new THREE.Vector3(1, 1, 1))
  const out: THREE.Vector3[] = []
  for (const x of [-SUITCASE.w / 2, SUITCASE.w / 2])
    for (const y of [0, SUITCASE.h + 0.008 + SUITCASE.handle])
      for (const z of [-SUITCASE.d / 2, SUITCASE.d / 2]) out.push(new THREE.Vector3(x, y, z).applyMatrix4(m))
  return out
}

// the tall computer case (D-0134) is 1.03–1.18 wide; the wider ones are the cases before it
const WIDTHS = [1.03, 1.18, 1.4, 1.68, 2.2, 2.8]

describe('the holiday suitcase (UX review)', () => {
  // the room's framing on a computer (roomFraming): every header height up to the tall filter rows,
  // with and without the Now-reading stack, at the four desktop sizes
  it('is fully in view at every desktop size, with and without the Now-reading stack', () => {
    for (const caseWidth of WIDTHS)
      for (const caseHeight of [1.35, 1.6, 2.0, 2.4, 3.55])
        for (const [w, h] of [
          [1024, 700],
          [1280, 800],
          [1440, 900],
          [1920, 1080],
        ])
          for (const headerShare of [0, 0.12, 0.25, 0.37])
            for (const stack of [0, 0.12, 0.25]) {
              const f = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack, widthPx: w, lemonLeft: true })
              const cam = new THREE.PerspectiveCamera(35, w / h, 0.05, 60)
              // scrolled down to the floor strip, where the view starts (D-0134)
              const y = f.scroll!.min
              cam.position.set(f.x, y, cameraZ(f.toCase))
              cam.lookAt(f.x, y, 0)
              cam.updateMatrixWorld()
              for (const p of corners(caseWidth)) {
                const q = p.clone().project(cam)
                const at = `${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
                expect(Math.abs(q.x), `x at ${at}`).toBeLessThan(0.95)
                expect(q.y, `bottom at ${at}`).toBeGreaterThan(-0.95)
              }
            }
  })

  it('stands in front of the case, never inside it', () => {
    for (const caseWidth of WIDTHS) expect(suitcaseRect(caseWidth).z0).toBeGreaterThan(FRONT + 0.01)
  })

  it('keeps clear of the Christmas tree and its pot', () => {
    for (const caseWidth of WIDTHS)
      for (const caseHeight of [1.6, 2.4]) {
        const t = treeSpot(caseWidth, caseHeight, false)
        const r = TREE_REACH * t.k
        expect(apart(suitcaseRect(caseWidth), { x0: t.x - r, x1: t.x + r, z0: t.z - r, z1: t.z + r }), `tree at ${caseWidth}`).toBe(true)
      }
  })

  it('keeps clear of every season’s piece at the right foot', () => {
    const seasons: Season[] = ['pumpkins', 'tree', 'flowers', 'sunflowers']
    for (const caseWidth of WIDTHS)
      for (const season of seasons) {
        const g = seasonGeometry(season)
        g.body.computeBoundingBox()
        g.trim.computeBoundingBox()
        const box = g.body.boundingBox!.clone().union(g.trim.boundingBox!)
        // on a computer the piece stands at (side − 0.16, front + 0.3) (RoomExtras)
        const piece = rectOf(box, caseWidth / 2 - 0.16, FRONT + 0.3)
        expect(apart(suitcaseRect(caseWidth), piece), `${season} at ${caseWidth}`).toBe(true)
      }
  })

  it('keeps clear of her basket, bowl, toys and envelope in the armchair’s old corner', () => {
    for (const caseWidth of WIDTHS) {
      const side = caseWidth / 2
      const [hx, , hz] = basketHome(side, FRONT)
      const placed = (o: THREE.Object3D, x: number, z: number, turn = 0) => {
        o.position.set(x, 0, z)
        o.rotation.y = turn
        o.updateMatrixWorld(true)
        return new THREE.Box3().setFromObject(o)
      }
      const me = suitcaseRect(caseWidth)
      const basket = placed(buildBasket('high').root, hx, hz, BASKET_TURN)
      const bowl = placed(buildBowl('high'), hx + DESK_PROPS.bowl[0], hz + DESK_PROPS.bowl[1])
      // five toys found on walks and the postcard envelope: the toys' furthest reach
      const toys = placed(new THREE.Mesh(buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: DESK_PROPS.envelope }).geometry), hx + DESK_PROPS.toys[0], hz + DESK_PROPS.toys[1])
      expect(apart(me, rectOf(basket, 0, 0)), `basket at ${caseWidth}`).toBe(true)
      expect(apart(me, rectOf(bowl, 0, 0)), `bowl at ${caseWidth}`).toBe(true)
      expect(apart(me, rectOf(toys, 0, 0)), `toys and envelope at ${caseWidth}`).toBe(true)
      // the basket's whole corner is left of the suitcase
      expect(me.x0).toBeGreaterThan(basket.max.x + MARGIN)
    }
  })
})
