import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF, caseHeightOf, computeLayout, crownHeight, fitShelf } from '#/lib/shelfLayout'
import { AVG_SPINE, READABLE_SPINE_PX, ROOM_BESIDE, rowsToFill, viewStart } from '#/lib/tallCase'
import { demoShelf } from '#/lib/devDemo'
import { CABINET, cabinetTop } from './darts/DartsRoom'
import { TREE_REACH, treeSpot } from './ChristmasRoom'
import { BOOK_BUTTON_CLEAR_PX, ROOM_REACH, SQUARE_ASPECT, cameraZ, frameCase, topShareFor } from './cameraAim'
import { LEMON_DECEMBER_FLOOR, LEMON_DECEMBER_FLOOR_SCALE } from './RoomExtras'
import { lemonTreeGeometry } from './LemonTree'
import { buildBasket, buildBowl, buildToys } from './dog/dogProps'
import { BASKET_TURN, DESK_PROPS, QUICK_CLEAR_PX, basketHome } from './dog/DogInRoom'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'

/**
 * The room's framing on a computer (Hanna, 30 November 2026): her dog's basket stands where the
 * armchair stood, left of the case, with (in December, D-0131) the lemon tree beside it, and her bowl, toys and
 * envelope and the holiday suitcase on the floor in front of the case. At 1024×700 the basket was
 * cut off at the left edge and the round 📖 button covered part of it; at 1280×800 the bowl, toys
 * and suitcase were cut off at the bottom, worse with the Now-reading stack lifting the view.
 * Now all of it is in view at every desktop size, right of the 📖 button's column.
 */

const FRONT = SHELF.depth / 2
const SIZES = [
  [1024, 700],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
] as const
// the tall computer case (D-0134): 25 to 30 books wide, three shelves up to a full library's nine
const CASES = [
  [1.03, 1.35],
  [1.03, 2.67],
  [1.18, 1.79],
  [1.18, 3.99],
] as const
// the header's height as a share of the view: none, the header alone, with the filter rows open
// (about 250 px of 700 at 1024×700)
const HEADERS = [0, 0.12, 0.25, 0.37]
const STACKS = [0, 0.12, 0.25]

/** every point of the room's left corner and floor pieces as drawn on a computer */
function roomPieces(caseWidth: number): { name: string; box: THREE.Box3 }[] {
  const side = caseWidth / 2
  const [hx, , hz] = basketHome(side, FRONT)
  const place = (o: THREE.Object3D, p: [number, number, number], turn = 0, scale: [number, number, number] = [1, 1, 1]) => {
    o.position.set(...p)
    o.rotation.y = turn
    o.scale.set(...scale)
    o.updateMatrixWorld(true)
    return new THREE.Box3().setFromObject(o)
  }
  // the lemon tree at its fullest, where it stands in December (where the music corner stood)
  const g = lemonTreeGeometry('lemons', 12)
  const lemon = new THREE.Group()
  for (const part of Object.values(g)) if (part) lemon.add(new THREE.Mesh(part))
  const s = suitcaseSpot(caseWidth, FRONT)
  return [
    { name: 'lemon tree', box: place(lemon, LEMON_DECEMBER_FLOOR(side, FRONT), 0, [LEMON_DECEMBER_FLOOR_SCALE, LEMON_DECEMBER_FLOOR_SCALE, LEMON_DECEMBER_FLOOR_SCALE]) },
    // the basket, and room above its rim for her sitting up in it
    { name: 'basket', box: ((b) => b.set(b.min, b.max.clone().setY(b.max.y + 0.3)))(place(buildBasket('high').root, [hx, 0, hz], BASKET_TURN)) },
    { name: 'bowl', box: place(buildBowl('high'), [hx + DESK_PROPS.bowl[0], 0, hz + DESK_PROPS.bowl[1]]) },
    {
      name: 'toys and envelope',
      box: place(new THREE.Mesh(buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: DESK_PROPS.envelope }).geometry), [hx + DESK_PROPS.toys[0], 0, hz + DESK_PROPS.toys[1]]),
    },
    { name: 'suitcase', box: new THREE.Box3(new THREE.Vector3(s.x - SUITCASE.w / 2, 0, s.z - SUITCASE.d / 2), new THREE.Vector3(s.x + SUITCASE.w / 2, SUITCASE.h + 0.035, s.z + SUITCASE.d / 2)) },
  ]
}

const corners = (b: THREE.Box3) => {
  const out: THREE.Vector3[] = []
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z))
  return out
}

/**
 * The desktop camera as BookshelfScene places it at full view: scrolled down to the floor strip
 * (where the view starts, D-0134), or up to the case's top.
 */
function cameraFor(caseWidth: number, caseHeight: number, w: number, h: number, headerShare: number, stack: number, at: 'floor' | 'top' = 'floor') {
  const f = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack, crown: crownHeight(true), widthPx: w, lemonLeft: true })
  const cam = new THREE.PerspectiveCamera(35, w / h, 0.05, 60)
  const y = at === 'floor' ? f.scroll!.min : f.scroll!.max
  cam.position.set(f.x, y, cameraZ(f.toCase))
  cam.lookAt(f.x, y, 0)
  cam.updateMatrixWorld()
  return { cam, f }
}

/** a point's place on the screen, in pixels from the top left */
const px = (p: THREE.Vector3, cam: THREE.Camera, w: number, h: number) => {
  const q = p.clone().project(cam)
  return { x: ((q.x + 1) / 2) * w, y: ((1 - q.y) / 2) * h }
}

describe('the room in view on a computer (Hanna, 30 November)', () => {
  it('the reach the camera keeps covers every drawn piece of her corner and the floor', () => {
    for (const [caseWidth] of CASES) {
      const side = caseWidth / 2
      const pieces = roomPieces(caseWidth)
      const left = Math.min(...pieces.map((p) => p.box.min.x))
      expect(left).toBeGreaterThanOrEqual(-side + ROOM_REACH.lemon.x)
      const lemon = pieces.find((p) => p.name === 'lemon tree')!.box
      expect(lemon.max.z).toBeLessThanOrEqual(FRONT + ROOM_REACH.lemon.z)
      const basket = pieces.find((p) => p.name === 'basket')!.box
      expect(basket.min.x).toBeGreaterThanOrEqual(-side + ROOM_REACH.basket.x)
      expect(basket.max.z).toBeLessThanOrEqual(FRONT + ROOM_REACH.basket.z)
      expect(Math.max(...pieces.map((p) => p.box.max.z))).toBeLessThanOrEqual(FRONT + ROOM_REACH.floor.z)
    }
  })

  it('the 📖 button’s column is the one the phone keeps clear of too', () => {
    expect(BOOK_BUTTON_CLEAR_PX).toBe(QUICK_CLEAR_PX)
  })

  it('her basket, the December lemon tree, bowl, toys, envelope and suitcase are fully in view, right of the 📖 button', () => {
    // the pieces hang on the case's width only: built once for each case, not for every window
    for (const [caseWidth, caseHeight] of CASES) {
      const pieces = roomPieces(caseWidth).map(({ name, box }) => ({ name, points: corners(box) }))
      for (const [w, h] of SIZES)
        for (const headerShare of HEADERS)
          for (const stack of STACKS) {
            const { cam } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack)
            for (const piece of pieces)
              for (const c of piece.points) {
                const p = px(c, cam, w, h)
                const at = `${piece.name}, case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
                expect(p.x, `left of ${at}`).toBeGreaterThanOrEqual(QUICK_CLEAR_PX - 0.5)
                expect(p.x, `right of ${at}`).toBeLessThanOrEqual(w)
                expect(p.y, `bottom of ${at}`).toBeLessThanOrEqual(h - 0.02 * h)
                // nothing of it under the header
                expect(p.y, `top of ${at}`).toBeGreaterThanOrEqual(headerShare * h)
              }
          }
    }
  })

  it('the case’s sides are always in view; scrolled up, its top and the stack sit below the header; at the floor, its foot shows', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES)
        for (const headerShare of HEADERS)
          for (const stack of STACKS) {
            const side = caseWidth / 2
            const at = `case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
            for (const where of ['floor', 'top'] as const) {
              const { cam } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack, where)
              expect(px(new THREE.Vector3(side, caseHeight / 2, FRONT), cam, w, h).x, `right side, ${where}, ${at}`).toBeLessThanOrEqual(w * 0.99)
              expect(px(new THREE.Vector3(-side, caseHeight / 2, FRONT), cam, w, h).x, `left side, ${where}, ${at}`).toBeGreaterThanOrEqual(0)
            }
            const { cam: top } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack, 'top')
            // the whole carved cornice and a stack on it clear of the header (D-0161)
            expect(px(new THREE.Vector3(0, caseHeight + crownHeight(true) + stack, 0), top, w, h).y, `cornice, ${at}`).toBeGreaterThanOrEqual(headerShare * h - 0.5)
            const { cam: floor } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack, 'floor')
            expect(px(new THREE.Vector3(side, 0, FRONT), floor, w, h).y, `foot, ${at}`).toBeLessThanOrEqual(h)
          }
  })

  it('the case fills the view: a few books leave no big strip of floor and no scroll; a full library scrolls', () => {
    for (const [w, h, headerShare] of [
      [1280, 800, 0.23],
      [1920, 1080, 0.119],
    ]) {
      const fit = fitShelf([], w / h, new Map(), true, w, true)
      const caseWidth = fit.innerWidth + SHELF.side * 2
      const crown = crownHeight(true)
      const f0 = frameCase(caseWidth, 0, w / h, false, 1, headerShare, { stack: 0, widthPx: w, lemonLeft: false })
      const rows = rowsToFill({ floorY: f0.floorY!, viewH: f0.viewH, topShare: topShareFor(headerShare), rowHeight: SHELF.rowHeight, board: SHELF.board, base: SHELF.base, crown, least: fit.minRows })
      const filled = frameCase(caseWidth, caseHeightOf(rows), w / h, false, 1, headerShare, { stack: 0, crown, widthPx: w, lemonLeft: false })
      // the scroll is at most half a shelf: the case reaches from the floor strip to the header
      expect(filled.scroll!.max - filled.scroll!.min, `${w}×${h}`).toBeLessThanOrEqual(SHELF.rowHeight / 2 + 1e-9)
      // so it starts at the top (T-0285 Review), with the whole case in view: the cornice under the header, the plinth above the bottom edge
      const { min, max } = filled.scroll!
      const y = viewStart(min, max, true)
      expect(y).toBe(max)
      expect(y + filled.viewH / 2 - headerShare * filled.viewH, `cornice ${w}×${h}`).toBeGreaterThanOrEqual(caseHeightOf(rows) + crown)
      expect(y - filled.viewH / 2, `plinth ${w}×${h}`).toBeLessThan(0)
      const full = frameCase(caseWidth, caseHeightOf(9), w / h, false, 1, headerShare, { stack: 0, crown, widthPx: w, lemonLeft: false })
      expect(full.scroll!.max - full.scroll!.min, `${w}×${h}`).toBeGreaterThan(1)
      // the camera stands as far back for nine shelves as for three: the books keep their size
      expect(full.toCase).toBeCloseTo(filled.toCase, 9)
    }
  })

  it('the spines read: an average spine is 16–19 px on a laptop, 26 px on a large screen (zoom + brings them closer)', () => {
    const demo = demoShelf('2026-11-30')
    for (const [w, h, headerShare, least] of [
      [1280, 800, 0.23, 16],
      [1440, 900, 0.204, 19],
      [1920, 1080, 0.119, READABLE_SPINE_PX],
    ]) {
      const fit = fitShelf(demo, w / h, new Map(), true, w)
      const { caseWidth, caseHeight } = computeLayout(demo, fit)
      const f = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack: 0, widthPx: w, lemonLeft: true })
      expect((AVG_SPINE / f.viewW) * w, `${w}×${h}`).toBeGreaterThanOrEqual(least)
      // the estimate the width is chosen with is near the real framing
      expect(Math.abs(f.viewW - caseWidth - ROOM_BESIDE), `${w}×${h}`).toBeLessThan(0.5)
    }
  })

  it('the tree and the Advent wreath right of the case stay in view (in a square window they may slide out: the books come first)', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES)
        for (const headerShare of HEADERS)
          for (const stack of STACKS) {
            const { cam } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack)
            const top = cabinetTop(caseWidth, false)
            const t = treeSpot(caseWidth, caseHeight, false)
            const at = `case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
            // the wreath (radius about 0.08) on the cabinet, and the tree's right reach
            expect(px(new THREE.Vector3(top[0] + 0.08, top[1] + 0.1, top[2]), cam, w, h).x, `wreath, ${at}`).toBeLessThanOrEqual(w)
            expect(px(new THREE.Vector3(t.x + TREE_REACH * t.k, 0, t.z), cam, w, h).x, `tree, ${at}`).toBeLessThanOrEqual(w)
            expect(top[0]).toBeCloseTo(caseWidth / 2 + CABINET.x, 5)
          }
  })

  it('a square window prefers the books: at most 1.3 times further back than the case alone, her basket still in view', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const headerShare of HEADERS) {
        const plain = frameCase(caseWidth, caseHeight, 1, false, 1, headerShare)
        const room = frameCase(caseWidth, caseHeight, 1, false, 1, headerShare, { stack: 0, widthPx: 900, lemonLeft: true })
        expect(room.toCase).toBeLessThanOrEqual(plain.toCase * 1.3 + 1e-9)
      }
  })

  it('the camera moves left only as far as her corner needs, never right', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES) {
        const f = frameCase(caseWidth, caseHeight, w / h, false, 1, 0.12, { stack: 0, widthPx: w, lemonLeft: true })
        expect(f.x).toBeLessThanOrEqual(0)
        expect(f.x).toBeGreaterThan(-caseWidth / 2)
      }
  })

  it('a tall window (700×800, 750×800, 800×900) shows the whole case width: the books come first, before her basket (T-0270)', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of [[700, 800], [750, 800], [800, 900]] as const)
        for (const headerShare of HEADERS) {
          const f = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack: 0, widthPx: w, lemonLeft: true })
          const at = `case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}`
          // the case's front, from its left end to its right end, inside the view
          expect(f.x + f.viewW / 2, `right end, ${at}`).toBeGreaterThanOrEqual(caseWidth / 2 - 1e-9)
          expect(f.x - f.viewW / 2, `left end, ${at}`).toBeLessThanOrEqual(-caseWidth / 2 + 1e-9)
          expect(f.x).toBeLessThanOrEqual(0)
        }
  })

  it('a wide window keeps the room framing as before (T-0270 changes only tall windows)', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of [[1000, 700], [1280, 800]] as const) {
        const f = frameCase(caseWidth, caseHeight, w / h, false, 1, 0.12, { stack: 0, widthPx: w, lemonLeft: true })
        expect(w / h).toBeGreaterThanOrEqual(SQUARE_ASPECT)
        expect(f.x).toBeLessThanOrEqual(0)
      }
  })

  it('an upright phone keeps its own framing (the 🐾 button takes her to the basket)', () => {
    const phone = frameCase(0.58, 2.67, 390 / 844, true, 1, 0)
    const withRoom = frameCase(0.58, 2.67, 390 / 844, true, 1, 0, { stack: 0.2, widthPx: 390, lemonLeft: true })
    expect(withRoom).toEqual(phone)
    expect(withRoom.x).toBe(0)
  })

  it('zoomed in, the pan decides where the camera stands', () => {
    const f = frameCase(1.68, 1.35, 1.6, false, 2, 0.12, { stack: 0.12, widthPx: 1280, lemonLeft: true })
    expect(f.x).toBe(0)
  })
})
