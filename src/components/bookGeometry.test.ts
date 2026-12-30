import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { HINGE, RIBBON, coverSheet, handParts, shelfPiece, takeShelfPiece } from './bookGeometry'
import type { BodyLook } from './bookGeometry'
import { shelfBlock } from './BookMesh'
import { BOOK_SHAPES } from '#/lib/bookLooks'
import type { WearTier } from '#/lib/bookLooks'
import { COVER_FOLD, COVER_FRAME, CREASES, CREASE_AT, PANEL_PROUD, PAPER_U, bodySizes, spineZones } from '#/lib/bookBuild'
import { SHAPE_SIZE } from '#/lib/shelfLayout'
import { JITTER } from '#/lib/shelfLife'
import { tapeSpot } from './textures'

/** The bodies of the four shapes (T-0283, D-0158). */

const TIERS: WearTier[] = ['new', 'fresh', 'hint', 'loved', 'battered']
const SIZES = { pocket: { w: 0.146, h: 0.225, t: 0.03 }, paperback: { w: 0.18, h: 0.27, t: 0.028 }, hardcover: { w: 0.2, h: 0.295, t: 0.036 }, tall: { w: 0.26, h: 0.33, t: 0.05 } }

const every: Array<{ name: string; dims: typeof SIZES.pocket; look: BodyLook }> = []
for (const shape of BOOK_SHAPES)
  for (const tier of TIERS)
    for (const rough of [false, true])
      for (const tail of [false, true]) {
        const boards = shape === 'hardcover' || shape === 'tall'
        if (tail && !boards) continue
        every.push({ name: `${shape} ${tier}${rough ? ' rough' : ''}${tail ? ' ribbon' : ''}`, dims: SIZES[shape], look: { shape, tier, rough, tail, ...(boards && { colour: 1 as const }) } })
      }

const triangles = (g: THREE.BufferGeometry) => g.index!.count / 3
const box = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox()
  return g.boundingBox!
}

/** Every corner of the spine's painted front, with where it is and where it looks on the picture. */
function spineFace(g: THREE.BufferGeometry, group: number, onShelf: boolean) {
  const { start, count } = g.groups.find((x) => x.materialIndex === group)!
  const seen = new Set<number>()
  for (let k = start; k < start + count; k++) seen.add(g.index!.getX(k))
  const [pos, uv] = [g.attributes.position, g.attributes.uv]
  return [...seen]
    .map((i) => ({ x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i), u: uv.getX(i), v: uv.getY(i) }))
    // on the shelf the covers and the spine's ends share the group: they all take one point of plain cloth
    .filter((p) => !onShelf || !(Math.abs(p.u - 0.5) < 1e-6 && Math.abs(p.v - 0.925) < 1e-6))
}

describe('the spine shows its whole picture, unstretched, on every shape at every wear (lesson #381)', () => {
  for (const shape of BOOK_SHAPES)
    for (const tier of TIERS)
      it(`${shape}, ${tier}`, () => {
        const dims = SIZES[shape]
        const s = bodySizes(dims, shape, tier)
        const look: BodyLook = { shape, tier, rough: false, tail: false }
        for (const [g, group, onShelf] of [
          [shelfPiece(dims, look, true), 1, true],
          [shelfPiece(dims, look, false), 1, true],
          [handParts(dims, look).spine, 1, false],
        ] as const) {
          const face = spineFace(g, group, onShelf)
          expect(face.length).toBeGreaterThanOrEqual(8)
          for (const p of face) {
            expect(Math.abs(p.u - (p.z / s.spineT + 0.5))).toBeLessThan(0.004)
            expect(p.v).toBeCloseTo(p.y / dims.h + 0.5, 5)
          }
          // both ends of the picture are there
          expect(Math.min(...face.map((p) => p.v))).toBeLessThan(0.001)
          expect(Math.max(...face.map((p) => p.v))).toBeGreaterThan(0.999)
          expect(Math.min(...face.map((p) => p.u))).toBeCloseTo(0, 5)
          expect(Math.max(...face.map((p) => p.u))).toBeCloseTo(1, 5)
        }
      })
})

describe('a book on the shelf stays one light piece', () => {
  it('has two groups, paper then cover, for every shape, wear, rough edge and ribbon', () => {
    for (const { name, dims, look } of every)
      for (const lite of [true, false]) {
        const g = shelfPiece(dims, look, lite)
        expect(g.groups.map((x) => x.materialIndex), name).toEqual([0, 1])
        expect(g.groups[0].start).toBe(0)
        expect(g.groups[1].start).toBe(g.groups[0].count)
        expect(g.groups[0].count + g.groups[1].count).toBe(g.index!.count)
        expect(Array.from(g.attributes.position.array).every(Number.isFinite), name).toBe(true)
      }
  })

  it('has fewer triangles on a phone than on a computer, and never many', () => {
    for (const { name, dims, look } of every) {
      const [phone, computer] = [triangles(shelfPiece(dims, look, true)), triangles(shelfPiece(dims, look, false))]
      expect(phone, name).toBeLessThan(computer)
      expect(phone, name).toBeLessThanOrEqual(420)
      expect(computer, name).toBeLessThanOrEqual(900)
    }
  })

  it('never reaches past its own thickness, so it cannot touch a neighbour', () => {
    for (const { name, dims, look } of every)
      for (const g of [shelfPiece(dims, look, true), shelfPiece(dims, look, false)]) {
        const b = box(g)
        expect(b.max.z, name).toBeLessThanOrEqual(dims.t / 2 + 1e-6)
        expect(b.min.z, name).toBeGreaterThanOrEqual(-dims.t / 2 - 1e-6)
        expect(b.max.x, name).toBeLessThanOrEqual(dims.w / 2 + 1e-6)
        expect(b.max.y, name).toBeLessThanOrEqual(dims.h / 2 + 1e-6)
        if (!look.tail) {
          expect(b.min.y, name).toBeCloseTo(-dims.h / 2, 5)
          expect(b.min.x, name).toBeGreaterThanOrEqual(-dims.w / 2 - PANEL_PROUD - 1e-6)
        }
      }
  })

  it('hangs a thin ribbon out in front of the board, in its own colour of the paper picture', () => {
    const dims = SIZES.hardcover
    const look: BodyLook = { shape: 'hardcover', tier: 'fresh', rough: false, colour: 2, tail: true }
    const g = shelfPiece(dims, look)
    const b = box(g)
    expect(b.min.y).toBeCloseTo(-dims.h / 2 - RIBBON.hang, 2)
    expect(b.min.x).toBeCloseTo(-dims.w / 2 - RIBBON.out, 2)
    const [pos, uv] = [g.attributes.position, g.attributes.uv]
    let seen = 0
    for (let i = 0; i < pos.count; i++)
      if (pos.getY(i) < -dims.h / 2 - 0.003) {
        seen++
        expect(uv.getX(i)).toBeGreaterThan(PAPER_U)
        expect(Math.floor((1 - uv.getY(i)) * 3)).toBe(2)
      }
    expect(seen).toBeGreaterThan(6)
  })

  it('lays the ribbon over the shelf\'s edge, also for the book that stands furthest back', () => {
    const dims = SIZES.hardcover
    // from its spine to the front of the shelf: the front line (12 mm), its push back, and the edge's trim
    const edge = 0.012 + JITTER.push + 0.004
    for (const lite of [true, false]) {
      const bare = shelfPiece(dims, { shape: 'hardcover', tier: 'fresh', rough: false, colour: 2, tail: false }, lite)
      const g = shelfPiece(dims, { shape: 'hardcover', tier: 'fresh', rough: false, colour: 2, tail: true }, lite)
      expect(g.attributes.position.count).toBeGreaterThan(bare.attributes.position.count)
      const pos = g.attributes.position
      let seen = 0
      for (let k = 0; k < g.groups[0].count; k += 3) {
        const at = [0, 1, 2].map((i) => g.index!.getX(k + i)).map((i) => [-dims.w / 2 - pos.getX(i), pos.getY(i) + dims.h / 2])
        for (const [a, b] of [[at[0], at[1]], [at[1], at[2]], [at[2], at[0]]]) {
          if (Math.min(a[0], b[0]) > edge || Math.max(a[0], b[0]) < edge) continue
          const share = a[0] === b[0] ? 0 : (edge - a[0]) / (b[0] - a[0])
          expect(a[1] + (b[1] - a[1]) * share).toBeGreaterThan(0)
          seen++
        }
      }
      expect(seen).toBeGreaterThan(0)
    }
  })

  it('has no square corner behind a worn, rounded one, at the spine or in the cover and pages behind it', () => {
    for (const { name, dims, look } of every) {
      if (look.tier !== 'loved' && look.tier !== 'battered') continue
      const s = bodySizes(dims, look.shape, look.tier)
      for (const lite of [true, false]) {
        const pos = shelfPiece(dims, { ...look, tail: false }, lite).attributes.position
        for (let i = 0; i < pos.count; i++) {
          if (pos.getX(i) > -dims.w / 2 + s.board + 1e-6) continue
          // undo the covers' opening, then how far this corner may reach at its distance from the middle
          const share = THREE.MathUtils.clamp(pos.getX(i) / dims.w + 0.5, 0, 1)
          const z = Math.abs(pos.getZ(i)) / (1 + (2 * s.fan * share * share) / s.spineT)
          const over = Math.max(0, z - (s.spineT / 2 - s.corner))
          const round = s.corner - Math.sqrt(Math.max(0, s.corner ** 2 - over ** 2))
          expect(Math.abs(pos.getY(i)), name).toBeLessThanOrEqual(dims.h / 2 - round + 1e-5)
        }
      }
    }
  })

  it('keeps the pages out of the ribbon colours', () => {
    const g = shelfPiece(SIZES.paperback, { shape: 'paperback', tier: 'loved', rough: true, tail: false })
    const { start, count } = g.groups[0]
    for (let k = start; k < start + count; k++) expect(g.attributes.uv.getX(g.index!.getX(k))).toBeLessThanOrEqual(PAPER_U + 1e-6)
    const block = shelfBlock(SIZES.paperback)
    for (let k = 0; k < block.groups[0].count; k++) expect(block.attributes.uv.getX(block.index!.getX(k))).toBeLessThanOrEqual(PAPER_U + 1e-6)
  })

  it('is shared by books of the same body, and freed with the last of them', () => {
    const look: BodyLook = { shape: 'pocket', tier: 'new', rough: false, tail: false }
    const a = takeShelfPiece(SIZES.pocket, look)
    const b = takeShelfPiece(SIZES.pocket, { ...look })
    const c = takeShelfPiece(SIZES.pocket, { ...look, tier: 'battered' })
    expect(a.geometry).toBe(b.geometry)
    expect(c.geometry).not.toBe(a.geometry)
    let freed = 0
    a.geometry.addEventListener('dispose', () => freed++)
    a.release()
    a.release()
    expect(freed).toBe(0)
    b.release()
    expect(freed).toBe(1)
    c.release()
  })
})

describe('the simple block (Detailed books off)', () => {
  it('stays twelve triangles in two draws', () => {
    const g = shelfBlock(SIZES.tall)
    expect(triangles(g)).toBe(12)
    expect(g.groups).toHaveLength(2)
  })
})

describe('every side looks outward', () => {
  /** looking straight at a side from outside must meet a front face first: nothing is inside out. */
  const hits = (g: THREE.BufferGeometry, from: THREE.Vector3, to: THREE.Vector3) => {
    const mesh = new THREE.Mesh(g, g.groups.length ? Array.from({ length: 2 }, () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })) : new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
    const dir = to.clone().sub(from).normalize()
    const hit = new THREE.Raycaster(from, dir).intersectObject(mesh)[0]
    return hit?.face ? hit.face.normal.dot(dir) : undefined
  }
  it('on the shelf piece and the parts in her hand', () => {
    for (const { name, dims, look } of every) {
      const parts = handParts(dims, look)
      const merged = [shelfPiece(dims, look, true), shelfPiece(dims, look, false)]
      const view = (x: number, y: number, z: number, a: number, b: number): [THREE.Vector3, THREE.Vector3] => {
        // aim off the middle, so the ray never meets a seam
        const o = new THREE.Vector3(x ? 0 : a, y ? 0 : x ? a : b, z ? 0 : b)
        return [o.clone().add(new THREE.Vector3(x, y, z)), o]
      }
      const sides = [view(1, 0, 0, 0.031, 0.0013), view(-1, 0, 0, 0.031, 0.0013), view(0, 1, 0, 0.021, 0.0013), view(0, -1, 0, 0.021, 0.0013), view(0, 0, 1, 0.021, 0.033), view(0, 0, -1, 0.021, 0.033)]
      for (const g of merged) sides.forEach(([a, b], i) => expect(hits(g, a, b), `${name} side ${i}`).toBeLessThan(-0.5))
      expect(hits(parts.front, ...sides[4]), name).toBeLessThan(-0.5)
      expect(hits(parts.back, ...sides[5]), name).toBeLessThan(-0.5)
      expect(hits(parts.spine, ...sides[1]), name).toBeLessThan(-0.5)
      expect(hits(parts.pages, ...sides[0]), name).toBeLessThan(-0.5)
      expect(hits(parts.pages, ...sides[2]), name).toBeLessThan(-0.5)
      expect(hits(coverSheet(dims, look, true), ...sides[4]), name).toBeLessThan(-0.5)
    }
  })
})

describe('no slit in a book to look through (T-0309)', () => {
  /** What is drawn: only front faces stop the eye. The first face met, front or back, must be a front one. */
  const paint = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  const whole = (parts: Record<string, THREE.BufferGeometry>) => Object.values(parts).map((g) => new THREE.Mesh(g, [paint, paint]))
  const pieces = (dims: typeof SIZES.pocket, look: BodyLook) => ({
    phone: whole({ shelf: shelfPiece(dims, look, true) }),
    computer: whole({ shelf: shelfPiece(dims, look, false) }),
    hand: whole(handParts(dims, look)),
  })
  const meets = (meshes: THREE.Mesh[], from: THREE.Vector3, dir: THREE.Vector3) => {
    const hit = new THREE.Raycaster(from, dir).intersectObjects(meshes)[0]
    return hit?.face ? hit.face.normal.dot(dir) : undefined
  }

  it('the edges of both covers are there, at the head, the foot and the fore-edge', () => {
    for (const { name, dims, look } of every) {
      const s = bodySizes(dims, look.shape, look.tier)
      for (const [detail, meshes] of Object.entries(pieces(dims, look)))
        for (const side of [1, -1])
          for (const [edge, dir] of [['head', [0, -1, 0]], ['foot', [0, 1, 0]], ['fore-edge', [-1, 0, 0]]] as const) {
            // halfway through the board, a little off the middle of the book; the covers open towards the fore-edge
            const open = (x: number) => 1 + (2 * s.fan * (x / dims.w + 0.5) ** 2) / s.spineT
            const x = edge === 'fore-edge' ? dims.w / 2 : 0.0213
            const at = new THREE.Vector3(x, 0.0131, side * (s.spineT / 2 - s.board / 2) * open(x))
            const v = new THREE.Vector3(...dir)
            expect(meets(meshes, at.addScaledVector(v, -1), v), `${name} ${detail} ${edge} ${side}`).toBeLessThan(-0.5)
          }
    }
  })

  it('from every side the first thing met faces the eye', () => {
    // the same looks every run, but other ones for every book: half from anywhere, half skimming along one side of it
    let seed = 7
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
    for (const { name, dims, look } of every) {
      // a ribbon hanging out is a thin strip beside the book, and the same book without it is here too
      if (look.tail) continue
      for (const [detail, meshes] of Object.entries(pieces(dims, look))) {
        let through = 0
        for (let i = 0; i < 120; i++) {
          const dir = new THREE.Vector3(r(), r(), r())
          if (i % 2) dir.setComponent(i % 3, dir.getComponent(i % 3) < 0 ? -1.5 : 1.5)
          dir.normalize()
          const at = new THREE.Vector3(r() * dims.w, r() * dims.h, r() * dims.t)
          at.addScaledVector(dir, -1)
          const inside = (dx: number, dy: number) => (meets(meshes, at.clone().add(new THREE.Vector3(dx, dy, 0)), dir) ?? -1) > 1e-6
          // a hole has some width: two edges a thousandth of a millimetre apart show nothing
          const hair = 0.00005
          if (inside(0, 0) && [[hair, 0], [-hair, 0], [0, hair], [0, -hair]].filter(([dx, dy]) => inside(dx, dy)).length > 1) through++
        }
        expect(through, `${name} ${detail}`).toBe(0)
      }
    }
  }, 20_000)
})

describe('what is painted lies where it belongs', () => {
  it('no frame line of a painted cover lies in the hinge or its shade, on the narrowest stiff cover too (T-0283)', () => {
    const frame = COVER_FRAME.clear / COVER_FRAME.w
    expect(frame).toBeGreaterThan(COVER_FOLD.to + 0.005)
    expect(frame).toBeGreaterThan((HINGE.from + HINGE.w - 0.004) / (SHAPE_SIZE.hardcover.h[0] * 0.58))
  })

  it('keeps the reading creases out of the middle 42 % where the title is', () => {
    for (const x of CREASE_AT) expect(Math.abs(x - 0.5)).toBeGreaterThan(0.21)
    expect(TIERS.map((t) => CREASES[t].count)).toEqual([0, 1, 2, 3, 5])
  })
  it('leaves most of a stiff spine to the raised panel', () => {
    for (const t of [0.025, 0.03, 0.07]) expect(spineZones({ w: 0.2, h: 0.3, t }, 'hardcover').panel).toBeGreaterThan(0.55)
  })
  it('never puts the tape over the title', () => {
    const H = 1000
    const clear = (s: ReturnType<typeof tapeSpot>, title: { from: number; to: number }) => !s || s.y + s.h / 2 < title.from || s.y - s.h / 2 > title.to
    for (let from = 60; from < 400; from += 20)
      for (let to = from + 100; to < 960; to += 40)
        for (const free of [true, false]) expect(clear(tapeSpot(H, { free, title: { from, to }, bottom: 960 }), { from, to })).toBe(true)
    expect(tapeSpot(H, { free: true, title: { from: 300, to: 700 }, bottom: 960 })!.y).toBeCloseTo(130)
    expect(tapeSpot(H, { free: false, title: { from: 300, to: 700 }, bottom: 960 })!.y).toBeGreaterThan(700)
  })
})
