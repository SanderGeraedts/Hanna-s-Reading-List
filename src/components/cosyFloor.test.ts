import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF } from '#/lib/shelfLayout'
import type { Book } from '#/lib/library'
import { CASE } from '#/lib/bookcase'
import { LAMP_AT, lampFoot, plantSpot, seasonGeometry, seasonSpot } from './RoomExtras'
import { lemonTreeGeometry } from './LemonTree'
import { TREE_REACH, treeSpot } from './ChristmasRoom'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'
import { BEDTIME_SPOTS } from './BedtimeCorner'
import { BASKET_RX, BASKET_RZ, BASKET_TURN, DESK_PROPS, basketHome } from './dog/DogInRoom'
import { buildToys } from './dog/dogProps'
import {
  COSY_DESK,
  COSY_FRONT_MAX,
  candleStand,
  layoutReach,
  COSY_GAP,
  COSY_MAX_H,
  COSY_PHONE,
  PLAIN_BOOKS,
  RUG_COLOURS,
  cosyCandidates,
  cosyFloorGeometry,
  footPoints,
  layoutFeet,
  pileBookAt,
  pileBooks,
  pileGeometry,
  pileRoom,
} from './CosyFloor'
import { TOY_CELL, cosyFloorLayout, toysKeep } from './cosyFloorSpot'
import { flameSpots } from './EveningLights'

/**
 * The cosy floor (T-0239 Design §3): the blanket, the tea and the Up next pile stand at least
 * 3 cm clear of everything else on the floor, for the narrowest and the widest case on a computer,
 * moving in 5 cm steps when they clash (left first, never past the bowl); nothing stands taller
 * than 13 cm. On an upright phone only the rug lies there (the dog's things fill that floor).
 */

const front = SHELF.depth / 2
const DESIGN = cosyCandidates(0)[0]
const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#335577', status: 'want', addedAt: 1, ...over }) as Book

/** every vertex of a geometry on the floor (x, z), moved and scaled */
const floorPoints = (g: THREE.BufferGeometry, x: number, z: number, k = 1): Array<[number, number]> => {
  const p = g.attributes.position
  return Array.from({ length: p.count }, (_, i): [number, number] => [x + k * p.getX(i), z + k * p.getZ(i)])
}

for (const side of [0.45, 0.55, 0.6, 0.7, 0.8, 0.9, 1.1, 1.4]) {
  const caseWidth = side * 2
  const layout = cosyFloorLayout(caseWidth)
  const dx = layout.dx
  const feet = layoutFeet(layout)
  const edge = feet.flatMap((f) => footPoints(f, 16))
  const [hx, , hz] = basketHome(side, front)
  /** the nearest of the cosy pieces' edges to a point */
  const gapTo = ([x, z]: [number, number]) => Math.min(...edge.map(([a, b]) => Math.hypot(a - x, b - z)))
  /** is a point inside one of the pieces' footprints? */
  const inside = ([x, z]: [number, number]) =>
    feet.some((f) => {
      const c = Math.cos(-f.turn)
      const s = Math.sin(-f.turn)
      const a = (x - f.x) * c + (z - f.z) * s
      const b = -(x - f.x) * s + (z - f.z) * c
      return Math.abs(a) < f.hw && Math.abs(b) < f.hd
    })
  const clear = (pts: Array<[number, number]>) => pts.every((p) => !inside(p) && gapTo(p) >= COSY_GAP - 1e-6)

  describe(`the cosy floor in front of a case ${caseWidth} m wide (${layout.fit}, moved ${dx} m)`, () => {
    it('moves only in 5 cm steps, never so far left that the pile passes the bowl, and keeps its pile or its tea unless nothing has room (only the rug then)', () => {
      expect(Math.abs(Math.round(dx * 100)) % 5).toBe(0)
      expect(COSY_DESK.pile.x + dx).toBeGreaterThanOrEqual(hx + DESK_PROPS.bowl[0] - 1e-9)
      expect(layout.pile !== null || layout.tea !== null || layout.fit === 'rug').toBe(true)
      if (layout.pile) expect(layout.pile.y === 0 || layout.blanket !== null).toBe(true)
    })

    it('stands clear of the case, the basket, the lamp and the bedtime tray and pillow', () => {
      for (const [, z] of edge) expect(z).toBeGreaterThan(front + COSY_GAP)
      const rim = Array.from({ length: 72 }, (_, i): [number, number] => {
        const a = (i / 72) * Math.PI * 2
        const x = Math.cos(a) * BASKET_RX
        const z = Math.sin(a) * BASKET_RZ
        return [hx + x * Math.cos(BASKET_TURN) + z * Math.sin(BASKET_TURN), hz - x * Math.sin(BASKET_TURN) + z * Math.cos(BASKET_TURN)]
      })
      expect(clear(rim)).toBe(true)
      const [lx, , lz] = LAMP_AT(side, front)
      expect(gapTo([lx, lz])).toBeGreaterThan(lampFoot(false) + COSY_GAP)
      // the tray (0.2 x 0.13) and the pillow (0.26 x 0.19) at their spots from the basket
      const box = ([cx, cz]: readonly [number, number], hw: number, hd: number): Array<[number, number]> =>
        footPoints({ x: hx + cx, z: hz + cz, hw, hd, turn: 0 }, 8)
      expect(clear(box(BEDTIME_SPOTS.tray, 0.1, 0.065))).toBe(true)
      expect(clear(box(BEDTIME_SPOTS.pillow, 0.13, 0.095))).toBe(true)
    })

    it(`lies no further forward than front + ${COSY_FRONT_MAX} m, the pile and the candles included, so it shows whole at 1280x800 (T-0239 review)`, () => {
      expect(layoutReach(layout)).toBeLessThanOrEqual(COSY_FRONT_MAX + 1e-9)
      const all = layoutFeet(layout, front, true).flatMap((f) => footPoints(f, 16))
      for (const [, z] of all) expect(z).toBeLessThanOrEqual(front + COSY_FRONT_MAX + 1e-9)
      const stand = candleStand(layout)
      if (stand) for (const s of flameSpots(stand, 3)) expect(s[2] + 0.03).toBeLessThanOrEqual(front + COSY_FRONT_MAX + 1e-9)
      // the side-by-side row: the tray right of the blanket, 2 cm apart
      if (layout.fit === 'side by side') expect(layout.tea!.x).toBeGreaterThan(layout.blanket!.x)
    })

    it("stands clear of her dog's bowl and toys (five found and the envelope)", () => {
      const bowl: [number, number] = [hx + DESK_PROPS.bowl[0], hz + DESK_PROPS.bowl[1]]
      expect(gapTo(bowl)).toBeGreaterThan(0.076 + COSY_GAP)
      const toys = buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: DESK_PROPS.envelope }).geometry
      expect(clear(floorPoints(toys, hx + DESK_PROPS.toys[0], hz + DESK_PROPS.toys[1]))).toBe(true)
      // the ball
      expect(gapTo([hx + 0.2, hz + 0.2])).toBeGreaterThan(0.04 + COSY_GAP)
    })

    it("stands clear of every season's pieces, the Christmas tree, the lemon tree on the floor and the suitcase", () => {
      for (const season of ['pumpkins', 'tree', 'flowers', 'sunflowers'] as const) {
        const g = seasonGeometry(season)
        expect(clear([...floorPoints(g.body, side - 0.16, front + 0.3), ...floorPoints(g.trim, side - 0.16, front + 0.3)])).toBe(true)
      }
      const t = treeSpot(caseWidth, 2, false)
      expect(gapTo([t.x, t.z])).toBeGreaterThan(TREE_REACH * t.k + COSY_GAP)
      for (const spot of [plantSpot(caseWidth, { fireplace: false, dartsCorner: false, dayRoom: false }), plantSpot(caseWidth, { fireplace: false, dartsCorner: true, dayRoom: true })]) {
        const pts = Object.values(lemonTreeGeometry('lemons', 12)).flatMap((g) => (g ? floorPoints(g, spot.at[0], spot.at[2], spot.scale) : []))
        expect(clear(pts)).toBe(true)
      }
      const s = suitcaseSpot(caseWidth, front)
      expect(clear(footPoints({ x: s.x, z: s.z, hw: SUITCASE.w / 2, hd: SUITCASE.d / 2, turn: s.turn }, 8))).toBe(true)
    })
  })
}

describe('the cosy floor pieces', () => {
  it('stand no taller than 13 cm, with the pile of four thick books too', () => {
    const g = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout: DESIGN })
    g.computeBoundingBox()
    expect(g.boundingBox!.max.y).toBeLessThanOrEqual(COSY_MAX_H)
    const thick = pileBooks([1, 2, 3, 4].map((n) => book(`b${n}`, { pages: 1400, upNext: n })), 'lavender')
    const p = pileGeometry(thick)
    p.computeBoundingBox()
    expect(p.boundingBox!.max.y).toBeLessThanOrEqual(COSY_MAX_H + 1e-9)
    // on the low blanket too
    const low = cosyCandidates(0)[1]
    const onBlanket = pileGeometry(pileBooks([1, 2, 3, 4].map((n) => book(`b${n}`, { pages: 1400, upNext: n })), 'lavender', pileRoom(low.pile!.y)), low.pile!.y)
    onBlanket.computeBoundingBox()
    expect(onBlanket.boundingBox!.max.y).toBeLessThanOrEqual(COSY_MAX_H + 1e-9)
  })

  it('hides the cup at bedtime and keeps the empty tray', () => {
    const day = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout: DESIGN })
    const night = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: false, layout: DESIGN })
    expect(night.attributes.position.count).toBeLessThan(day.attributes.position.count)
    // the tray is still there: something stands where the tea is
    const at = new THREE.Vector3(DESIGN.tea!.x, 0, front + DESIGN.tea!.z)
    const p = night.attributes.position
    const near = Array.from({ length: p.count }).some((_, i) => Math.abs(p.getX(i) - at.x) < 0.13 && Math.abs(p.getZ(i) - at.z) < 0.08 && p.getY(i) > 0.012)
    expect(near).toBe(true)
  })

  it('is only the rug on an upright phone, round and in her wallpaper colour', () => {
    for (const wallpaper of ['lavender', 'midnight'] as const) {
      const g = cosyFloorGeometry({ portrait: true, wallpaper, cup: true, layout: DESIGN })
      g.computeBoundingBox()
      const b = g.boundingBox!
      expect(b.max.y).toBeLessThan(0.01)
      expect(b.max.x - b.min.x).toBeCloseTo(COSY_PHONE.rug.d, 1)
      expect((b.min.z + b.max.z) / 2).toBeCloseTo(front + COSY_PHONE.rug.z, 2)
      // the main colour is in it
      const main = new THREE.Color(RUG_COLOURS[wallpaper].main)
      const c = g.attributes.color
      const near = Array.from({ length: c.count }).some((_, i) => Math.abs(c.getX(i) - main.r) < 0.05 && Math.abs(c.getY(i) - main.g) < 0.05 && Math.abs(c.getZ(i) - main.b) < 0.05)
      expect(near).toBe(true)
    }
  })
})

describe('the Up next pile', () => {
  it('lies number 1 on top, each book its own, and a tap finds the book it hit', () => {
    const books = pileBooks([book('one', { upNext: 1 }), book('two', { upNext: 2 }), book('three', { upNext: 3 })], 'lavender')
    expect(books.map((b) => b.id)).toEqual(['one', 'two', 'three'])
    const g = pileGeometry(books)
    // 12 triangles a book, book i first
    expect(g.attributes.position.count).toBe(3 * 36)
    expect(pileBookAt(0)).toBe(0)
    expect(pileBookAt(13)).toBe(1)
    expect(pileBookAt(35)).toBe(2)
    expect(pileBookAt(undefined)).toBe(-1)
    // the top book (book 0) is the highest
    const p = g.attributes.position
    const top = (i: number) => Math.max(...Array.from({ length: 36 }, (_, v) => p.getY(i * 36 + v)))
    expect(top(0)).toBeGreaterThan(top(1))
    expect(top(1)).toBeGreaterThan(top(2))
  })

  it('maps only the top book’s top to the cover; the rest are colour swatches', () => {
    const g = pileGeometry(pileBooks([book('one'), book('two')], 'lavender'))
    const uv = g.attributes.uv
    // the top face of book 0 is its third face (vertices 12 to 17): inside the cover's part of the picture
    for (let v = 12; v < 18; v++) expect(uv.getX(v)).toBeLessThanOrEqual(176 / 256 + 1e-9)
    // book 1's top: a single swatch point on the right
    for (let v = 36 + 12; v < 36 + 18; v++) expect(uv.getX(v)).toBeGreaterThan(0.75)
  })

  it('lies the same every time, each book turned within a quarter radian', () => {
    const a = pileBooks([book('x'), book('y')], 'lavender')
    const b = pileBooks([book('x'), book('y')], 'lavender')
    expect(a).toEqual(b)
    for (const p of a) expect(Math.abs(p.turn)).toBeLessThanOrEqual(0.25)
    for (const p of a) expect(p.t).toBeGreaterThanOrEqual(0.015 - 1e-9)
  })

  it('with an empty Up next: three plain pretty books that open nothing', () => {
    const plain = pileBooks([], 'midnight')
    expect(plain).toHaveLength(3)
    expect(plain.every((b) => b.id === undefined)).toBe(true)
    expect(plain.map((b) => b.colour)).toEqual([RUG_COLOURS.midnight.main, ...PLAIN_BOOKS])
  })
})

describe("her dog's toys as the cosy floor sees them (T-0239 review)", () => {
  it('follow the toys\' real outline: every toy point is covered, and no cell lies more than a centimetre from a toy', () => {
    const keep = toysKeep()
    const toys = buildToys('high', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: DESK_PROPS.envelope }).geometry
    const pts = floorPoints(toys, 0, 0)
    // covered: every vertex of the toys lies in a kept circle
    for (const [x, z] of pts) expect(keep.some((k) => Math.hypot(x - k.x, z - k.z) <= k.r + 1e-9)).toBe(true)
    // no bigger than they are: the circles are 1 cm cells, not 5 cm ones
    expect(TOY_CELL).toBe(0.01)
    for (const k of keep) expect(k.r).toBeLessThan(0.0075)
  })
})

describe("the season's piece by the case's foot (T-0285, tester)", () => {
  it.each([['on an upright phone', false], ['on a computer', true]] as const)('stands clear of the plinth and the shelves %s', (_, corner) => {
    for (const season of ['pumpkins', 'tree', 'flowers', 'sunflowers'] as const) {
      const g = seasonGeometry(season)
      for (const part of [g.body, g.trim]) {
        const p = part.attributes.position
        const [low, high]: [number[], number[]] = [[], []]
        for (let i = 0; i < (p?.count ?? 0); i++) (p.getY(i) <= SHELF.base ? low : high).push(seasonSpot(0.35, 0.15, corner)[2] + p.getZ(i) - 0.15)
        // the pumpkins are round and widest just above the plinth: measured whole; a tree's branches hang above it
        if (season === 'pumpkins') low.push(...high)
        expect(Math.min(...low, 1), season).toBeGreaterThan(CASE.plinth.out)
        expect(Math.min(...high, 1), season).toBeGreaterThan(0)
      }
    }
  })
})
