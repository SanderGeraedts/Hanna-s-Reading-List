import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CROWN_HEIGHT, SHELF, computeLayout, fitShelf } from '#/lib/shelfLayout'
import { demoShelf } from '#/lib/devDemo'
import { CABINET, cabinetTop } from './darts/DartsRoom'
import { TREE_REACH, treeSpot } from './ChristmasRoom'
import { BOOK_BUTTON_CLEAR_PX, ROOM_REACH, cameraZ, frameCase, topShareFor } from './cameraAim'
import { MUSIC_AT, MUSIC_SCALE, MUSIC_TURN } from './RoomExtras'
import { musicCornerGeometry } from './music/musicModels'
import { buildBasket, buildBowl, buildToys } from './dog/dogProps'
import { BASKET_TURN, DESK_PROPS, QUICK_CLEAR_PX, basketHome } from './dog/DogInRoom'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'

/**
 * The room's framing on a computer (Hanna, 30 November 2026): her dog's basket stands where the
 * armchair stood, left of the case, with the music corner beside it, and her bowl, toys and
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
const CASES = [
  [1.4, 1.35],
  [1.68, 1.35],
  [2.2, 1.79],
  [2.8, 2.23],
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
  const g = musicCornerGeometry()
  const music = new THREE.Group()
  music.add(new THREE.Mesh(g.wood), new THREE.Mesh(g.metal))
  const s = suitcaseSpot(caseWidth, FRONT)
  return [
    { name: 'music corner', box: place(music, MUSIC_AT(side, FRONT), MUSIC_TURN, [-MUSIC_SCALE, MUSIC_SCALE, MUSIC_SCALE]) },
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

/** the desktop camera as BookshelfScene places it at full view */
function cameraFor(caseWidth: number, caseHeight: number, w: number, h: number, headerShare: number, stack: number) {
  const f = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack, widthPx: w, musicCorner: true })
  const cam = new THREE.PerspectiveCamera(35, w / h, 0.05, 60)
  const y = caseHeight - f.viewH * (0.5 - topShareFor(headerShare)) + stack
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
      expect(left).toBeGreaterThanOrEqual(-side + ROOM_REACH.music.x)
      const music = pieces.find((p) => p.name === 'music corner')!.box
      expect(music.max.z).toBeLessThanOrEqual(FRONT + ROOM_REACH.music.z)
      const basket = pieces.find((p) => p.name === 'basket')!.box
      expect(basket.min.x).toBeGreaterThanOrEqual(-side + ROOM_REACH.basket.x)
      expect(basket.max.z).toBeLessThanOrEqual(FRONT + ROOM_REACH.basket.z)
      expect(Math.max(...pieces.map((p) => p.box.max.z))).toBeLessThanOrEqual(FRONT + ROOM_REACH.floor.z)
    }
  })

  it('the 📖 button’s column is the one the phone keeps clear of too', () => {
    expect(BOOK_BUTTON_CLEAR_PX).toBe(QUICK_CLEAR_PX)
  })

  it('her basket, the music corner, bowl, toys, envelope and suitcase are fully in view, right of the 📖 button', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES)
        for (const headerShare of HEADERS)
          for (const stack of STACKS) {
            const { cam } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack)
            for (const piece of roomPieces(caseWidth))
              for (const c of corners(piece.box)) {
                const p = px(c, cam, w, h)
                const at = `${piece.name}, case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
                expect(p.x, `left of ${at}`).toBeGreaterThanOrEqual(QUICK_CLEAR_PX - 0.5)
                expect(p.x, `right of ${at}`).toBeLessThanOrEqual(w)
                expect(p.y, `bottom of ${at}`).toBeLessThanOrEqual(h - 0.02 * h)
                // nothing of it under the header
                expect(p.y, `top of ${at}`).toBeGreaterThanOrEqual(headerShare * h)
              }
          }
  })

  it('the whole case stays in view, its top and the stack below the header', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES)
        for (const headerShare of HEADERS)
          for (const stack of STACKS) {
            const { cam } = cameraFor(caseWidth, caseHeight, w, h, headerShare, stack)
            const side = caseWidth / 2
            const at = `case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`
            expect(px(new THREE.Vector3(side, 0, FRONT), cam, w, h).x, `right side, ${at}`).toBeLessThanOrEqual(w * 0.99)
            expect(px(new THREE.Vector3(-side, 0, FRONT), cam, w, h).x, `left side, ${at}`).toBeGreaterThanOrEqual(0)
            // the case's top board and the stack on it clear of the header (the crown's moulding may reach a touch above, as always)
            const top = px(new THREE.Vector3(0, caseHeight + stack, 0), cam, w, h)
            expect(top.y, `top, ${at}`).toBeGreaterThanOrEqual(headerShare * h)
            expect(px(new THREE.Vector3(0, caseHeight + CROWN_HEIGHT + stack, 0), cam, w, h).y, `crown, ${at}`).toBeGreaterThan(0)
            expect(px(new THREE.Vector3(side, 0, FRONT), cam, w, h).y, `foot, ${at}`).toBeLessThanOrEqual(h)
          }
  })

  it('the books stay large: at most about a fifth further away on the case each screen gets', () => {
    // the case as the room shapes it for this screen (fitShelf), for the demo shelf and a short one
    for (const books of [demoShelf('2026-11-30'), demoShelf('2026-11-30').slice(0, 12)])
      // with the header's real height at each size (measured on the dev server, 30 November)
      for (const [w, h, headerShare] of [
        [1024, 700, 0.261],
        [1280, 800, 0.23],
        [1440, 900, 0.204],
        [1920, 1080, 0.119],
      ])
        for (const stack of STACKS) {
          const { caseWidth, caseHeight } = computeLayout(books, fitShelf(books, w / h))
          const before = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare)
          const now = frameCase(caseWidth, caseHeight, w / h, false, 1, headerShare, { stack, widthPx: w, musicCorner: true })
          expect(now.toCase).toBeGreaterThanOrEqual(before.toCase)
          expect(now.toCase / before.toCase, `case ${caseWidth}×${caseHeight}, ${w}×${h}, header ${headerShare}, stack ${stack}`).toBeLessThanOrEqual(1.22)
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
        const room = frameCase(caseWidth, caseHeight, 1, false, 1, headerShare, { stack: 0, widthPx: 900, musicCorner: true })
        expect(room.toCase).toBeLessThanOrEqual(plain.toCase * 1.3 + 1e-9)
      }
  })

  it('the camera moves left only as far as her corner needs, never right', () => {
    for (const [caseWidth, caseHeight] of CASES)
      for (const [w, h] of SIZES) {
        const f = frameCase(caseWidth, caseHeight, w / h, false, 1, 0.12, { stack: 0, widthPx: w, musicCorner: true })
        expect(f.x).toBeLessThanOrEqual(0)
        expect(f.x).toBeGreaterThan(-caseWidth / 2)
      }
  })

  it('an upright phone keeps its own framing (the 🐾 button takes her to the basket)', () => {
    const phone = frameCase(0.58, 2.67, 390 / 844, true, 1, 0)
    const withRoom = frameCase(0.58, 2.67, 390 / 844, true, 1, 0, { stack: 0.2, widthPx: 390, musicCorner: true })
    expect(withRoom).toEqual(phone)
    expect(withRoom.x).toBe(0)
  })

  it('zoomed in, the pan decides where the camera stands', () => {
    const f = frameCase(1.68, 1.35, 1.6, false, 2, 0.12, { stack: 0.12, widthPx: 1280, musicCorner: true })
    expect(f.x).toBe(0)
  })
})
