import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { LEDGE, MANTEL_TOP, NICHE, WALL_FIRE, ceilingAt, flatWallFrom, ledgePlan, mantelAt, mugPlace, openingHalf, wallFront, wallSky } from '#/lib/roomWall'
import { MUG } from '#/lib/cosyRoom'
import { SHELF, caseHeightOf, crownHeight } from '#/lib/shelfLayout'
import { tallCaseInnerWidth, tallWindow, POST_ROOM } from '#/lib/tallCase'
import { LADDER, TRAY, asideReach, ladderOutAt, ladderShape, trayHeight } from '#/lib/libraryLadder'
import type { RoomTouch } from '#/lib/celebrations'
import { cameraZ, frameCase } from './cameraAim'
import { albumShelfGeometry, albumShelfSpot } from './AlbumWallShelf'
import { BEDTIME_SPOTS_BUILT_IN, pillowPieces, trayPieces } from './BedtimeCorner'
import { celebrationPieces, shoeSpot, standingPieces } from './CelebrationRoom'
import { TREE_REACH, christmasPieces, fireOpeningLeft, treeSpot } from './ChristmasRoom'
import { WINDOW, gallerySpot, mergePainted, wallFireplaceGeometry, weatherWindowSpot } from './CosyExtras'
import type { Piece } from './CosyExtras'
import { WALL_LIGHTS, wallLightsGeometry, wallLightsPath } from './EveningLights'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'
import { lemonTreeGeometry } from './LemonTree'
import { LAMP_AT, LAMP_SHADE, LAMP_SHADE_Y, lampFoot, lampScale, LEMON_DECEMBER_FLOOR, LEMON_DECEMBER_FLOOR_SCALE, plantSpot } from './RoomExtras'
import { CABINET, BOARD_RADIUS, cabinetTop, dartsAt } from './darts/DartsRoom'
import { BASKET_TURN, BUILT_IN_PROPS, basketHome } from './dog/DogInRoom'
import { ENVELOPE_AT, ENVELOPE_SIZE, buildBasket, buildBowl, buildToys } from './dog/dogProps'
import { cosyKeep } from './cosyFloorSpot'

/**
 * The things in the room beside the bookcase in its alcove (T-0285, D-0166): clear of the wall that now
 * stands before the case, clear of each other, and in view where she starts.
 */
const FRONT = SHELF.depth / 2
const WALL = wallFront(true)
/** the computer's case widths, from a tablet on its side to a wide screen */
const WIDTHS = [...new Set([1024, 1280, 1440, 1920, 2560].map((w) => tallCaseInnerWidth(w, POST_ROOM)))].map((inner) => inner + SHELF.side * 2)
const LAMP_FOOT = lampFoot(true)
const ROWS = [2, 3, 4, 5, 8, 14, 20]

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const at = (o: THREE.Object3D | THREE.BufferGeometry, x: number, y: number, z: number, turn = 0, k = 1) => {
  const m = o instanceof THREE.BufferGeometry ? new THREE.Mesh(o) : o
  m.position.set(x, y, z)
  m.rotation.y = turn
  m.scale.setScalar(k)
  m.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(m, true)
}
/** every corner of the pieces is before the wall (or, before the case, before its front), over the floor and under the ceiling */
function outside(g: THREE.BufferGeometry, caseWidth: number, crownTop: number, what: string) {
  const p = g.attributes.position
  const inner = caseWidth - SHELF.side * 2
  const ceiling = ceilingAt(crownTop, true) ?? Infinity
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.abs(p.getX(i)), p.getY(i), p.getZ(i)]
    if (x > openingHalf(inner, z - FRONT)) expect(z, `${what} in the wall at ${p.getX(i).toFixed(3)}, ${y.toFixed(3)}`).toBeGreaterThanOrEqual(WALL - 0.003)
    if (y > ceiling + 1e-6) throw new Error(`${what} in the ceiling at ${y}`)
  }
}
const lemonBox = (x: number, z: number, k: number) => {
  const all = new THREE.Group()
  for (const part of Object.values(lemonTreeGeometry('lemons', 12))) if (part) all.add(new THREE.Mesh(part))
  return at(all, x, 0, z, 0, k)
}

/** her corner left of the case, each as a box */
function corner(caseWidth: number) {
  const side = caseWidth / 2
  const [hx, , hz] = basketHome(side, FRONT, true)
  const P = BUILT_IN_PROPS
  const [lx, , lz] = LAMP_AT(side, FRONT, true)
  const toys = buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: false }).geometry
  const env = v(hx + P.toys[0] + P.envelope[0], 0, hz + P.toys[1] + P.envelope[1])
  return {
    basket: at(buildBasket('high').root, hx, 0, hz, BASKET_TURN),
    bowl: at(buildBowl('high'), hx + P.bowl[0], 0, hz + P.bowl[1]),
    toys: at(toys, hx + P.toys[0], 0, hz + P.toys[1]),
    envelope: new THREE.Box3(v(env.x - ENVELOPE_SIZE[0] / 2, 0, env.z - 0.014), v(env.x + ENVELOPE_SIZE[0] / 2, ENVELOPE_AT[1] * 2, env.z + 0.014)),
    ball: new THREE.Box3(v(hx + P.ball[0] - 0.035, 0, hz + P.ball[1] - 0.035), v(hx + P.ball[0] + 0.035, 0.07, hz + P.ball[1] + 0.035)),
    lampFoot: new THREE.Box3(v(lx - LAMP_FOOT, 0, lz - LAMP_FOOT), v(lx + LAMP_FOOT, 0.03, lz + LAMP_FOOT)),
    tray: at(mergePainted(trayPieces(BEDTIME_SPOTS_BUILT_IN.tray, true)), hx, 0, hz),
    pillow: at(mergePainted(pillowPieces(BEDTIME_SPOTS_BUILT_IN.pillow, '#345')), hx, 0, hz),
  }
}

/** every corner of the basket where it stands */
function basketPoints(caseWidth: number): THREE.Vector3[] {
  const [hx, , hz] = basketHome(caseWidth / 2, FRONT, true)
  const root = buildBasket('high').root
  at(root, hx, 0, hz, BASKET_TURN)
  const out: THREE.Vector3[] = []
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) out.push(v(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(o.matrixWorld))
  })
  return out
}

/** her first view, on the floor */
function view(caseWidth: number, w: number, h: number, lemonLeft: boolean, rows = 8) {
  const caseHeight = caseHeightOf(rows)
  const f = frameCase(caseWidth, caseHeight, w / h, false, 1, 0.12, { stack: 0, crown: crownHeight(true), widthPx: w, lemonLeft })
  const cam = new THREE.PerspectiveCamera(35, w / h, 0.05, 60)
  cam.position.set(f.x, f.scroll!.min, cameraZ(f.toCase))
  cam.updateMatrixWorld()
  return (p: THREE.Vector3) => {
    const q = p.clone().project(cam)
    return { x: ((q.x + 1) / 2) * w, y: ((1 - q.y) / 2) * h }
  }
}
const corners = (b: THREE.Box3) => [b.min.x, b.max.x].flatMap((x) => [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].map((z) => v(x, y, z))))

describe('her corner left of the alcove', () => {
  it.each(WIDTHS)('stands before the wall and clear of the case (%f)', (w) => {
    for (const [name, b] of Object.entries(corner(w))) {
      const beside = b.min.x < -openingHalf(w - 0.08, SHELF.depth)
      if (beside) expect(b.min.z, name).toBeGreaterThan(WALL)
      expect(b.min.z, name).toBeGreaterThan(FRONT + 0.03)
    }
  })

  it.each(WIDTHS)('nothing stands in anything else (%f)', (w) => {
    const c = corner(w)
    const apart = (a: THREE.Box3, b: THREE.Box3) => !a.intersectsBox(b)
    for (const [a, b] of [
      // (the bowl and the toys lie as they did: dogPlacement.test.ts)
      ['bowl', 'envelope'], ['bowl', 'lampFoot'], ['bowl', 'ball'], ['bowl', 'pillow'], ['bowl', 'tray'], ['bowl', 'basket'],
      ['envelope', 'lampFoot'], ['envelope', 'pillow'], ['envelope', 'tray'], ['envelope', 'toys'], ['envelope', 'basket'],
      ['ball', 'pillow'], ['ball', 'tray'], ['ball', 'basket'], ['tray', 'lampFoot'],
    ] as const) expect(apart(c[a], c[b]), `${a} in ${b}`).toBe(true)
    // the basket is an oval and the lamp's foot a disc: by their real outline
    const [lx, , lz] = LAMP_AT(w / 2, FRONT, true)
    const [px, , pz] = basketHome(w / 2, FRONT, true).map((n, i) => n + (i ? BEDTIME_SPOTS_BUILT_IN.pillow[1] : BEDTIME_SPOTS_BUILT_IN.pillow[0]))
    const [tx, , tz] = LEMON_DECEMBER_FLOOR(w / 2, FRONT, true)
    for (let a = 0; a < 6.3; a += 0.1) expect(((lx + LAMP_FOOT * Math.cos(a) - px) / 0.13) ** 2 + ((lz + LAMP_FOOT * Math.sin(a) - pz) / 0.095) ** 2, 'the lamp in the pillow').toBeGreaterThan(1)
    for (const q of basketPoints(w)) {
      if (q.y < 0.03) expect(Math.hypot(q.x - lx, q.z - lz), 'the basket on the lamp').toBeGreaterThan(LAMP_FOOT)
      expect(c.tray.containsPoint(q), 'the basket in the tray').toBe(false)
      // the pillow is 26 by 9 by 19 cm, round all over
      expect(((q.x - px) / 0.13) ** 2 + ((q.y - 0.045) / 0.045) ** 2 + ((q.z - pz) / 0.095) ** 2, 'the basket in the pillow').toBeGreaterThan(1)
      expect(Math.hypot(q.x - tx, q.z - tz), 'the basket in the lemon tree').toBeGreaterThan(0.14 * LEMON_DECEMBER_FLOOR_SCALE)
    }
  })

  it('is whole in her first view, at 1280×800 and 1920×1080, in November and December', () => {
    for (const [sw, sh] of [[1280, 800], [1440, 900], [1920, 1080]] as const)
      for (const december of [false, true]) {
        const w = tallCaseInnerWidth(sw, POST_ROOM) + 0.08
        const px = view(w, sw, sh, december)
        const things: Record<string, THREE.Box3> = { ...corner(w) }
        if (december) {
          const [x, , z] = LEMON_DECEMBER_FLOOR(w / 2, FRONT, true)
          things.lemon = lemonBox(x, z, LEMON_DECEMBER_FLOOR_SCALE)
        }
        for (const [name, b] of Object.entries(things))
          for (const c of name === 'basket' ? basketPoints(w) : corners(b)) {
            const q = px(c)
            expect(q.x, `${name} at the left, ${sw}`).toBeGreaterThan(0)
            expect(q.y, `${name} at the bottom, ${sw}`).toBeLessThan(sh)
          }
      }
  })

  it.each(WIDTHS)('the lamp hides neither the album shelf nor the ledge, from where she looks (%f)', (w) => {
    const [x] = LAMP_AT(w / 2, FRONT, true)
    const album = at(albumShelfGeometry(), ...albumShelfSpot(w, true))
    expect(album.min.z).toBeGreaterThanOrEqual(WALL - 1e-6)
    // the shade's left edge against the board's right end, as she sees them
    const px = view(w, 1280, 800, false)
    const k = lampScale(true)
    expect(px(v(x - LAMP_SHADE.bottom * k, (LAMP_SHADE_Y - LAMP_SHADE.h / 2) * k, LAMP_AT(w / 2, FRONT, true)[2])).x).toBeGreaterThan(px(v(-w / 2 - LEDGE.x + LEDGE.w / 2, LEDGE.tops[0], WALL)).x)
    expect(-w / 2 - LEDGE.x - LEDGE.w / 2).toBeGreaterThan(album.max.x)
  })

  it('the lamp leaves wall in view beside the alcove, with a tall case and a low one', () => {
    for (const [sw, sh] of [[1024, 768], [1180, 820], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]] as const)
      for (const rows of [2, 3, 8]) {
        const w = tallCaseInnerWidth(sw, POST_ROOM) + 0.08
        const px = view(w, sw, sh, false, rows)
        const [x, , z] = LAMP_AT(w / 2, FRONT, true)
        const k = lampScale(true)
        const edge = -openingHalf(w - 0.08, NICHE.deep)
        for (const [y, r] of [[LAMP_SHADE_Y - LAMP_SHADE.h / 2, LAMP_SHADE.bottom], [LAMP_SHADE_Y + LAMP_SHADE.h / 2, LAMP_SHADE.top]] as const) {
          // the round shade's right edge as she sees it, all the way round
          const right = Math.max(...Array.from({ length: 64 }, (_, i) => (i / 32) * Math.PI).map((a) => px(v(x + r * k * Math.cos(a), y * k, z + r * k * Math.sin(a))).x))
          expect(px(v(edge, y * k, WALL)).x - right, `${sw}, ${rows} shelves`).toBeGreaterThanOrEqual((12 * sw) / 1280)
        }
      }
  })

  it('the lemon tree stands clear of the wall and her basket in December', () => {
    for (const w of WIDTHS) {
      const [x, , z] = LEMON_DECEMBER_FLOOR(w / 2, FRONT, true)
      const b = lemonBox(x, z, LEMON_DECEMBER_FLOOR_SCALE)
      expect(b.min.z).toBeGreaterThan(WALL)
      expect(b.max.y).toBeLessThan(albumShelfSpot(w, true)[1])
    }
  })
})

describe('the fireplace in the wall', () => {
  it('its fire is left of the zoom buttons, further than the opening’s middle, at 1280 and 1920', () => {
    for (const [sw, sh] of [[1280, 800], [1920, 1080]] as const) {
      const w = tallCaseInnerWidth(sw, POST_ROOM) + 0.08
      const px = view(w, sw, sh, false)
      const x = w / 2 + WALL_FIRE.x
      // the flames reach 7 cm right of the middle
      expect(px(v(x + 0.07, 0.1, WALL - 0.06)).x).toBeLessThan(sw - 60)
      expect(px(v(x, 0.1, WALL)).x).toBeLessThan(sw - 60)
    }
  })

  it('stands beside the alcove, its firebox behind the wall and wholly behind its own opening', () => {
    const g = wallFireplaceGeometry('walnut')
    g.computeBoundingBox()
    for (const w of WIDTHS) expect(w / 2 + WALL_FIRE.x + g.boundingBox!.min.x).toBeGreaterThan(flatWallFrom(w))
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getZ(i) < -0.012) expect(Math.abs(p.getX(i))).toBeLessThanOrEqual(WALL_FIRE.openW / 2 + 0.0101)
    expect(g.boundingBox!.max.y).toBeCloseTo(MANTEL_TOP, 5)
  })

  it('the plant, the wreath and the vase have room beside each other on the mantel', () => {
    for (const w of WIDTHS) {
      const plant = plantSpot(w, { fireplace: true, dartsCorner: true, dayRoom: false, builtIn: true })
      const m = mantelAt(w, true)
      expect(plant.at[1]).toBe(MANTEL_TOP)
      // in December the lemon tree is on the floor; the vase stands right of the wreath
      expect(m[0] + 0.135 - 0.03).toBeGreaterThan(m[0] + 0.08)
      expect(m[0] + 0.135 + 0.03).toBeLessThan(w / 2 + WALL_FIRE.x + WALL_FIRE.mantel.w / 2)
      const pot = lemonBox(plant.at[0], plant.at[2], plant.scale)
      expect(pot.min.z).toBeGreaterThan(WALL - 0.03)
      expect(plant.at[0] + 0.05).toBeLessThan(m[0] + 0.135 - 0.03)
    }
  })
})

describe('on the right-hand floor', () => {
  it('the Christmas tree stands before the wall and left of the fire, as she sees it', () => {
    for (const w of WIDTHS) {
      const t = treeSpot(w, 3, false, true)
      expect(t.z - TREE_REACH * t.k).toBeGreaterThan(WALL)
      const seen = (x: number, z: number) => (x * 3.5) / (3.5 - z)
      expect(seen(t.x + TREE_REACH * t.k, t.z)).toBeLessThan(seen(fireOpeningLeft(w, true), WALL) + 0.01)
      const s = suitcaseSpot(w, FRONT)
      expect(Math.abs(s.x - t.x)).toBeGreaterThan(SUITCASE.w / 2 + TREE_REACH * t.k)
    }
  })

  it('the plant and the shoe stand before the wall', () => {
    for (const w of WIDTHS)
      for (const dayRoom of [false, true]) {
        const p = plantSpot(w, { fireplace: false, dartsCorner: dayRoom, dayRoom, builtIn: true })
        expect(lemonBox(p.at[0], p.at[2], p.scale).min.z).toBeGreaterThan(WALL)
        if (dayRoom) expect(p.at[0] - 0.17).toBeGreaterThan(w / 2 + dartsAt(true).x + CABINET.w / 2 - 0.02)
        const shoe = shoeSpot({ caseWidth: w, fireplace: true, dartsDay: false, builtIn: true })
        expect(shoe[2] - 0.055).toBeGreaterThan(WALL + WALL_FIRE.face)
      }
  })

  it('the cosy floor keeps clear of the tree and the plant where they stand now', () => {
    for (const w of WIDTHS) {
      const t = treeSpot(w, 2, false, true)
      expect(cosyKeep(w, 2, true).some((k) => k.x === t.x && k.z === t.z)).toBe(true)
    }
  })

  it('the dartboard, its cabinet and the fireplace have room beside each other', () => {
    for (const w of WIDTHS) {
      const d = dartsAt(true)
      expect(w / 2 + d.x - BOARD_RADIUS).toBeGreaterThan(flatWallFrom(w))
      expect(d.xByFire - CABINET.w / 2).toBeGreaterThan(WALL_FIRE.x + WALL_FIRE.mantel.w / 2)
      expect(cabinetTop(w, false, true)[2] - CABINET.d / 2).toBeGreaterThan(WALL)
    }
  })
})

describe('on the wall', () => {
  it('window, curtains and pictures hang under the ceiling at every height', () => {
    for (const w of WIDTHS)
      for (const rows of ROWS) {
        const h = caseHeightOf(rows)
        const ceiling = ceilingAt(h + crownHeight(true), true) ?? Infinity
        const win = weatherWindowSpot(w, h, false, true)
        const size = tallWindow(h + crownHeight(true))
        expect(win.aboveCase).toBe(false)
        // the rod and the curtains reach at most 4.5 cm over the frame
        expect(win.sill + size.h + 0.045).toBeLessThan(ceiling)
        expect(win.x + size.w / 2 + (0.06 * size.w) / WINDOW.w).toBeLessThan(-openingHalf(w - 0.08, 1))
        for (const dartsNoFire of [false, true]) {
          const [x, y] = gallerySpot(w, h, { dartsNoFire, windowBesideCase: true, builtIn: true })
          expect(y + 0.21).toBeLessThan(ceiling)
          expect(x - 0.21).toBeGreaterThan(flatWallFrom(w))
          if (dartsNoFire) expect(y - 0.21 > 1.25 + BOARD_RADIUS || x - 0.21 > w / 2 + dartsAt(true).x + 0.17).toBe(true)
        }
      }
  })

  it('the fairy lights run on the wall: under the ceiling before the cornice, or over the alcove, tails at its corners', () => {
    for (const w of WIDTHS)
      for (const rows of ROWS) {
        const h = caseHeightOf(rows)
        const crownTop = h + crownHeight(true)
        const g = wallLightsGeometry(w, h, true, true)
        outside(g, w, crownTop, 'fairy lights')
        g.computeBoundingBox()
        // before the cornice, which reaches 5.5 cm
        expect(g.boundingBox!.min.z).toBeGreaterThan(FRONT + 0.055)
        const { pins, pinY } = wallLightsPath(w, h, true)
        expect(Math.abs(pins[0])).toBeGreaterThan(flatWallFrom(w))
        if (ceilingAt(crownTop, true) !== null) expect(crownTop - pinY + WALL_LIGHTS.sag).toBeLessThan(0.04)
        else expect(pinY - WALL_LIGHTS.sag).toBeGreaterThan(crownTop + 0.05)
      }
  })
})

describe('what stood on the crown', () => {
  const plan = (w: number, o: Partial<Parameters<typeof ledgePlan>[1]> = {}) => ledgePlan(w, { big: 0, small: 0, piet: false, peek: false, wreath: false, mug: false, vase: false, ...o })
  const paint = (list: Piece[]) => mergePainted(list)

  it('has no ledge on a day without anything for it', () => {
    expect(plan(1.11).boards).toEqual([])
  })

  const nowhere = { onTop: true, wreath: false, fireplace: false, cabinet: false, peekingPiet: false }
  it('the mug that found no shelf stands on the mantel or the cabinet, and on the ledge only as a last choice', () => {
    expect(mugPlace({ ...nowhere, onTop: false, fireplace: true })).toBe(null)
    expect(mugPlace({ ...nowhere, fireplace: true })).toBe('mantel')
    expect(mugPlace({ ...nowhere, cabinet: true })).toBe('cabinet')
    expect(mugPlace(nowhere)).toBe('ledge')
    // the Advent wreath lies in the middle, or the peeking Piet has the room beside the plant
    for (const o of [{ fireplace: true }, { cabinet: true }]) expect(mugPlace({ ...nowhere, ...o, wreath: true })).toBe('ledge')
    expect(mugPlace({ ...nowhere, fireplace: true, peekingPiet: true })).toBe('ledge')
    expect(mugPlace({ ...nowhere, cabinet: true, peekingPiet: true })).toBe('cabinet')
  })

  it('the mug, the plant and the vase have room beside each other on the mantel', () => {
    const [x, y] = mantelAt(1.11, true)
    const plant = plantSpot(1.11, { fireplace: true, dartsCorner: false, dayRoom: false, builtIn: true })
    const pot = lemonTreeGeometry('sprout').pot
    pot.computeBoundingBox()
    expect(x - MUG.radius).toBeGreaterThan(plant.at[0] + pot.boundingBox!.max.x * plant.scale)
    // its handle, and the vase's foot 13.5 cm right of the middle
    expect(MUG.reach - MUG.radius).toBeLessThan(0.135 - 0.03)
    expect(y).toBe(MANTEL_TOP)
  })

  it('fills the upper board first: the lower one shows only when the upper is full', () => {
    // the mug alone, with one celebration piece (King's Day), with a flower
    for (const o of [{ mug: true }, { mug: true, big: 1 }, { mug: true, vase: true }, { mug: true, vase: true, big: 1 }, { big: 2 }, { piet: true, mug: true }, { small: 4 }, { mug: true, small: 3 }]) expect(plan(1.11, o).boards, JSON.stringify(o)).toEqual([0])
    // the first free place from the left
    expect(plan(1.11, { mug: true }).mug![0]).toBeCloseTo(-1.11 / 2 - LEDGE.x - (0.75 * LEDGE.w) / 2)
    expect(plan(1.11, { mug: true, big: 1 }).mug![0]).toBeCloseTo(-1.11 / 2 - LEDGE.x + (0.25 * LEDGE.w) / 2)
    // December: the mug stands among the decorations
    expect(plan(1.11, { mug: true, small: 5 }).boards).toEqual([0, 1])
    expect(plan(1.11, { mug: true, small: 5 }).small.length).toBe(5)
    // the wreath without a fireplace keeps the lower board
    expect(plan(1.11, { wreath: true, mug: true }).boards).toEqual([0, 1])
    // whoever is on the lower board with free room above it: only what needs more room than is left there
    for (const small of [0, 1, 3, 8]) for (const mug of [false, true]) if (small + (mug ? 1 : 0) > 4) expect(plan(1.11, { small, mug }).small.filter((s) => s[1] === LEDGE.tops[0]).length + (mug ? 1 : 0)).toBe(4)
  })

  it('the lower board leaves its things room under the upper one', () => {
    for (const touch of TOUCHES)
      for (const flags of [{}, { piet: true }, { piet: true, peek: true, mug: true }]) {
        const n = standingPieces([touch])
        if (!n) continue
        const ledge = plan(1.11, { big: n, ...flags })
        const { solid, glow } = celebrationPieces({ touches: [touch], caseWidth: 1.11, caseHeight: 3, portrait: false, builtIn: true, fireplace: true, ledge })
        const low = [...solid, ...glow].filter((p) => Math.abs(p.position![0] + 1.11 / 2 + LEDGE.x) < 0.2 && p.position![1] < LEDGE.tops[0] - LEDGE.board - 0.002)
        if (!low.length || touch === 'sint-pieten') continue
        const g = paint(low)
        g.computeBoundingBox()
        expect(g.boundingBox!.max.y, touch).toBeLessThan(LEDGE.tops[0] - LEDGE.board)
      }
  })

  it('shares the ledge without standing in each other', () => {
    for (const big of [0, 1, 2, 4])
      for (const small of [0, 3, 12])
        for (const flags of Array.from({ length: 32 }, (_, i) => i)) {
          const [piet, wreath, mug, vase, peek] = [1, 2, 4, 8, 16].map((b) => !!(flags & b))
          const p = plan(1.11, { big, small, piet, peek, wreath, mug, vase })
          const taken: Array<[number, number, number]> = [
            ...p.big.map((s): [number, number, number] => [s[1], s[0], 0.075]),
            ...p.small.map((s): [number, number, number] => [s[1], s[0], 0.035]),
            ...(p.peek ? [[p.peek[1], p.peek[0], 0.047] as [number, number, number]] : []),
            ...(p.piet ? [[p.piet[1], p.piet[0], 0.04] as [number, number, number]] : []),
            ...(p.wreath ? [[p.wreath[1], p.wreath[0], 0.08] as [number, number, number]] : []),
            ...(p.mug ? [[p.mug[1], p.mug[0], 0.04] as [number, number, number]] : []),
            ...(p.vase ? [[p.vase[1], p.vase[0], 0.03] as [number, number, number]] : []),
          ]
          for (const [i, a] of taken.entries()) {
            expect(p.boards.some((b) => p.tops[b] === a[0])).toBe(true)
            expect(Math.abs(a[1] + 1.11 / 2 + LEDGE.x) + a[2]).toBeLessThan(LEDGE.w / 2 + 0.02)
            for (const b of taken.slice(i + 1)) if (a[0] === b[0]) expect(Math.abs(a[1] - b[1]), JSON.stringify([a, b])).toBeGreaterThanOrEqual(a[2] + b[2] - 0.006)
          }
          // nothing of hers disappears: only decorations that don't fit lie under the tree
          expect(p.big.length).toBeLessThanOrEqual(big)
          if (big) expect(p.big.length).toBeGreaterThan(0)
          expect([!!p.mug, !!p.vase, !!p.wreath, !!p.piet, !!p.peek]).toEqual([mug, vase, wreath, piet, peek])
        }
  })

  const TOUCHES: RoomTouch[] = ['birthday', 'valentine', 'book-week', 'world-book-day', 'easter', 'kings-day', 'mothers-day', 'fathers-day', 'summer-start', 'summer-holiday', 'pride', 'kinderboekenweek', 'autumn-cosy', 'halloween', 'halloween-night', 'sint-letter', 'sint-shoe', 'sint-pieten', 'winter-start', 'oliebollen', 'fireworks']
  it.each(TOUCHES)('%s: every piece is out of the wall and the ceiling, and none on the crown', (touch) => {
    for (const w of WIDTHS)
      for (const rows of ROWS)
        for (const fireplace of [true, false]) {
          const caseHeight = caseHeightOf(rows)
          const touches: RoomTouch[] = [touch]
          const ledge = plan(w, { big: standingPieces(touches), piet: touch === 'sint-pieten', peek: touch === 'sint-pieten' && !fireplace })
          const cabinet = fireplace ? null : cabinetTop(w, false, true)
          const { solid, glow } = celebrationPieces({ touches, caseWidth: w, caseHeight, portrait: false, builtIn: true, fireplace, dartsDay: !fireplace, cabinetTop: cabinet, ledge })
          const g = paint([...solid, ...glow])
          outside(g, w, caseHeight + crownHeight(true), touch)
          const p = g.attributes.position
          for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < w / 2) expect(p.getY(i)).toBeLessThan(caseHeight + crownHeight(true))
        }
  })

  it('counts the standing pieces the celebrations really have', () => {
    for (const touch of TOUCHES) {
      const spots = new Set<number>()
      const n = standingPieces([touch])
      // each place its own number: a piece that asks for one more than counted would come back to the first
      const ledge = { ...plan(1.11), big: [0, 1, 2, 3, 4].map((i): [number, number, number] => [100 + i * 10, 0.5, 0.3]) }
      const { solid, glow } = celebrationPieces({ touches: [touch], caseWidth: 1.11, caseHeight: 3, portrait: false, builtIn: true, fireplace: true, ledge })
      for (const p of [...solid, ...glow]) if (p.position![0] > 50) spots.add(Math.round((p.position![0] - 100) / 10))
      expect(spots.size, touch).toBe(n)
    }
  })

  it('December: tree, decorations, wreath, stockings, garland and candles out of the wall and ceiling', () => {
    const decorations = ['house', 'candle', 'snowman', 'present', 'nutcracker', 'reindeer', 'lantern', 'teddy', 'sleigh', 'book'].map((shape, i) => ({ id: `${i}`, emoji: '', name: shape, kind: 'stand', shape, colour: '#ffffff' }))
    for (const w of WIDTHS)
      for (const rows of ROWS)
        for (const fire of ['fire', 'cabinet', 'none']) {
          const caseHeight = caseHeightOf(rows)
          const top = fire === 'cabinet' ? cabinetTop(w, false, true) : null
          const ledge = plan(w, { small: decorations.length, wreath: fire === 'none' })
          const { solid, glow } = christmasPieces({ caseWidth: w, caseHeight, christmas: true, doorsOpen: 24, decorations: decorations as never, candles: 4, fireplace: fire === 'fire', weatherWindow: true, portrait: false, builtIn: true, corner: false, dartsDay: fire === 'cabinet', cabinetTop: top, ledge })
          outside(paint([...solid, ...glow]), w, caseHeight + crownHeight(true), `December, ${fire}`)
        }
  })

  it('both stockings hang whole in her first view in December, right of the tree', () => {
    for (const [sw, sh] of [[1280, 800], [1440, 900], [1920, 1080]] as const) {
      const w = tallCaseInnerWidth(sw, POST_ROOM) + 0.08
      const px = view(w, sw, sh, true)
      const { solid } = christmasPieces({ caseWidth: w, caseHeight: caseHeightOf(8), christmas: true, doorsOpen: 0, decorations: [], candles: 4, fireplace: true, weatherWindow: true, portrait: false, builtIn: true, corner: false, ledge: plan(w) })
      const g = paint(solid)
      const p = g.attributes.position
      const tree = treeSpot(w, caseHeightOf(8), false, true)
      const xs: number[] = []
      // what hangs under the mantel's front, right of the tree's stem
      for (let i = 0; i < p.count; i++) if (p.getX(i) > w / 2 + WALL_FIRE.x - 0.1 && p.getY(i) < MANTEL_TOP - 0.04 && p.getY(i) > 0.3 && p.getZ(i) > WALL + 0.1 && Math.hypot(p.getX(i) - tree.x, p.getZ(i) - tree.z) > TREE_REACH * tree.k) xs.push(px(v(p.getX(i), p.getY(i), p.getZ(i))).x)
      expect(xs.length).toBeGreaterThan(50)
      expect(Math.max(...xs), `${sw}`).toBeLessThan(sw - 4)
    }
  })

  it('what floats hangs before the wall, over the pictures and under the ceiling', () => {
    for (const w of WIDTHS) {
      const [x, y, z] = wallSky(w)
      expect(x).toBeGreaterThan(flatWallFrom(w))
      expect(y).toBeGreaterThan(1.26 + 0.21)
      expect(y + 0.25).toBeLessThan(ceilingAt(caseHeightOf(4) + crownHeight(true), true)!)
      expect(z).toBeGreaterThan(WALL)
    }
  })
})

describe('the ladder before the alcove', () => {
  it('never reaches its sides or the wall, at any height and at both ends, its tray neither', () => {
    for (const w of WIDTHS)
      for (const rows of ROWS) {
        const inner = w - 0.08
        const h = caseHeightOf(rows)
        const reach = asideReach(inner)
        const { top } = ladderShape(h)
        for (let y = 0; y <= top; y += 0.1) expect(reach + LADDER.w / 2).toBeLessThan(openingHalf(inner, ladderOutAt(y, h) - LADDER.stileDepth))
        for (let viewY = 0; viewY <= h; viewY += 0.2) {
          const y = trayHeight(viewY, top)
          // the narrowest place the tray could meet, at its back edge
          expect(reach + TRAY.w / 2).toBeLessThan(openingHalf(inner, ladderOutAt(y, h)) - 0.015)
        }
      }
  })
})
