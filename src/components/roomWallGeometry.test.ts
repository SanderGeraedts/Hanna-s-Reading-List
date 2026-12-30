import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CASE_BACK, CASE_FRONT, NICHE, ceilingAt, fireHole, openingHalf, wallFront, wallHeight } from '#/lib/roomWall'
import { SHELF, caseHeightOf, crownHeight } from '#/lib/shelfLayout'
import { CASE_WOODS } from '#/lib/bookcase'
import { bookcaseGeometry } from './bookcaseGeometry'
import { roomWallGeometry } from './roomWallGeometry'
import { wallColourAt } from './textures'

/** The wall with the bookcase's alcove in it, and the ceiling (T-0285, D-0166). */

/** what a ray hits first on the wall, from where the camera is */
function hit(g: THREE.BufferGeometry, from: [number, number, number], to: [number, number, number]): THREE.Vector3 | null {
  const a = new THREE.Vector3(...from)
  const ray = new THREE.Raycaster(a, new THREE.Vector3(...to).sub(a).normalize())
  return ray.intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial()))[0]?.point ?? null
}
const top = (rows: number) => caseHeightOf(rows) + crownHeight(true)
const inner = 1.03

describe('where the wall is', () => {
  it('is said in one place: 8 cm before the boards on a computer, behind the case on a phone as before', () => {
    expect(wallFront(true)).toBeCloseTo(SHELF.depth / 2 + 0.08, 9)
    expect(wallFront(false)).toBeCloseTo(-SHELF.depth / 2 - 0.02, 9)
  })

  it('the alcove meets the columns and opens 5 cm outwards on each side', () => {
    expect(openingHalf(inner)).toBeCloseTo(inner / 2 + 0.065, 9)
    expect(openingHalf(inner, NICHE.deep)).toBeCloseTo(inner / 2 + 0.115, 9)
    expect(openingHalf(inner, 5)).toBe(openingHalf(inner, NICHE.deep))
  })

  it('has a ceiling on the cornice from four shelves up, on a computer only', () => {
    expect(ceilingAt(top(3), true)).toBeNull()
    expect(ceilingAt(top(4), true)).toBe(top(4))
    expect(ceilingAt(top(4), false)).toBeNull()
  })
})

describe('the wall on a phone', () => {
  it('is the same flat wall: 30 by 8 m, its colours by height', () => {
    for (const wallpaper of ['lavender', 'midnight'] as const) {
      const g = roomWallGeometry({ wallpaper, crownTop: 3 })
      g.computeBoundingBox()
      expect(g.boundingBox!.min.toArray()).toEqual([-15, 0, Math.fround(CASE_BACK)])
      expect(g.boundingBox!.max.toArray()).toEqual([15, 8, Math.fround(CASE_BACK)])
      expect(g.index!.count / 3).toBe(160)
      const { position: p, uv, color } = g.attributes
      for (let i = 0; i < p.count; i++) {
        expect(uv.getX(i)).toBeCloseTo((p.getX(i) + 15) / 30, 5)
        expect(uv.getY(i)).toBeCloseTo(p.getY(i) / 8, 5)
        expect(color.getX(i)).toBeCloseTo(wallColourAt(wallpaper, p.getY(i)).r, 5)
      }
    }
  })

  it('goes on past the very tallest case, which stood above its end from 18 shelves', () => {
    for (const rows of [18, 25, 40]) {
      const crown = caseHeightOf(rows) + crownHeight(false)
      expect(wallHeight(crown)).toBeGreaterThan(crown + 1)
      const g = roomWallGeometry({ wallpaper: 'lavender', crownTop: crown })
      expect(hit(g, [0, crown + 1, 3], [0, crown + 1, 0])!.z).toBeCloseTo(CASE_BACK, 5)
    }
  })
})

describe('the wall with the alcove', () => {
  const cases = [1.03, 1.18].flatMap((innerWidth) => [2, 3, 4, 8, 20].map((rows) => ({ innerWidth, rows, crownTop: top(rows) })))

  it.each(cases)('closes round the case: no gap beside it, over it or in the corners (%o)', ({ innerWidth, crownTop }) => {
    for (const hole of [null, fireHole(innerWidth + 0.08)]) {
      const g = roomWallGeometry({ wallpaper: 'lavender', crownTop, innerWidth, hole })
      const wood = openingHalf(innerWidth)
      const ceiling = ceilingAt(crownTop, true)
      for (const y of [0.05, 0.45, crownTop / 2, crownTop - 0.02])
        for (let x = wood + 0.002; x < 2.2; x += 0.013)
          for (const s of [-1, 1]) {
            if (hole && s > 0 && x > hole.x0 - 0.02 && x < hole.x1 + 0.02 && y < hole.top) continue
            const p = hit(g, [s * x, y, 3], [s * x, y, 0])
            expect(p, `hole in the wall at ${s * x}, ${y}`).not.toBeNull()
            expect(p!.z).toBeGreaterThan(CASE_FRONT - 0.01)
            expect(p!.z).toBeLessThan(wallFront(true) + 1e-5)
          }
      // looking up: the ceiling, or the wall that closes over the cornice
      if (ceiling !== null) for (const x of [-3, -0.5, 0, 0.6, 3]) expect(hit(g, [x, ceiling - 1, 2], [x, ceiling, 0.5])!.y).toBeCloseTo(ceiling, 5)
      else {
        expect(hit(g, [0, crownTop + 0.4, 3], [0, crownTop + 0.4, 0])!.z).toBeCloseTo(wallFront(true), 5)
        expect(hit(g, [0, crownTop - 0.1, 0.4], [0, crownTop + 0.045, 0.21])!.y).toBeGreaterThan(crownTop)
      }
      // open before the shelves
      expect(hit(g, [0, crownTop / 2, 3], [0, crownTop / 2, 0])).toBeNull()
    }
  })

  it('leaves only the fire’s hole open', () => {
    const hole = fireHole(1.11)
    const g = roomWallGeometry({ wallpaper: 'lavender', crownTop: top(8), innerWidth: 1.03, hole })
    const x = (hole.x0 + hole.x1) / 2
    expect(hit(g, [x, hole.top - 0.02, 3], [x, hole.top - 0.02, 0])).toBeNull()
    expect(hit(g, [x, hole.top + 0.02, 3], [x, hole.top + 0.02, 0])).not.toBeNull()
    expect(hit(g, [hole.x1 + 0.01, 0.1, 3], [hole.x1 + 0.01, 0.1, 0])).not.toBeNull()
    expect(hit(roomWallGeometry({ wallpaper: 'lavender', crownTop: top(8), innerWidth: 1.03 }), [x, 0.1, 3], [x, 0.1, 0])).not.toBeNull()
  })

  it('is one light geometry, plain plaster in the alcove and the pattern unstretched beside it', () => {
    const g = roomWallGeometry({ wallpaper: 'midnight', crownTop: top(14), innerWidth: 1.03, hole: fireHole(1.11) })
    expect(g.groups).toHaveLength(0)
    expect(g.index!.count / 3).toBeLessThan(2500)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      if (uv.getX(i) === 0 && uv.getY(i) === 0) continue
      expect(p.getZ(i)).toBeCloseTo(wallFront(true), 5)
      expect(uv.getX(i)).toBeCloseTo((p.getX(i) + 15) / 30, 5)
      expect(uv.getY(i)).toBeCloseTo(p.getY(i) / 8, 5)
    }
  })
})

describe('the case in the alcove', () => {
  const widest = (post: number, innerWidth: number) => {
    const g = bookcaseGeometry({ innerWidth, rows: 5, post, wood: CASE_WOODS.walnut, dreamy: false })
    g.computeBoundingBox()
    return g.boundingBox!.max.x
  }

  it('ends at the plaster on a computer: plinth and cornice no wider than the columns', () => {
    for (const w of [1.03, 1.18]) expect(widest(0.05, w)).toBeCloseTo(openingHalf(w), 5)
  })

  it('keeps its own cornice and foot past the sides on a phone', () => {
    expect(widest(0, 0.6)).toBeCloseTo(0.3 + 0.09, 5)
  })
})

describe('the alcove on the midnight wallpaper', () => {
  // brightness as painted: linear light to what the screen shows, 0 to 255
  const bright = (g: THREE.BufferGeometry, i: number) => {
    const c = g.attributes.color
    const [r, gr, b] = [c.getX(i), c.getY(i), c.getZ(i)].map((n) => 255 * (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055))
    return 0.299 * r + 0.587 * gr + 0.114 * b
  }
  it.each([3, 8])('has sides lighter than the wall beside them, on both sides (%i shelves)', (rows) => {
    const g = roomWallGeometry({ wallpaper: 'midnight', crownTop: top(rows), innerWidth: 1.03 })
    const p = g.attributes.position
    const mouth = openingHalf(1.03, NICHE.deep)
    const front = wallFront(true)
    for (const s of [-1, 1])
      for (const y of [0, 0.5, 1]) {
        const at = (inside: boolean) =>
          Array.from({ length: p.count }, (_, i) => i).filter((i) => {
            const x = p.getX(i) * s
            const z = p.getZ(i)
            return Math.abs(p.getY(i) - y) < 0.051 && (inside ? x < mouth && x > mouth - NICHE.splay + 0.002 && z < front - 0.011 && z > CASE_FRONT + 0.01 : Math.abs(z - front) < 1e-6 && x > mouth + 0.29 && x < 1.5)
          })
        const [side, wall] = [at(true), at(false)]
        expect(side.length).toBeGreaterThan(0)
        expect(wall.length).toBeGreaterThan(0)
        expect(Math.min(...side.map((i) => bright(g, i))) - Math.max(...wall.map((i) => bright(g, i))), `side ${s}, ${y} m`).toBeGreaterThanOrEqual(12)
      }
  })
})
