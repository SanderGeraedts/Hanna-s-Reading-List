import { describe, expect, it } from 'vitest'
import { bookcaseGeometry } from './bookcaseGeometry'
import { CASE, CASE_WOODS } from '#/lib/bookcase'
import { LADDER } from '#/lib/libraryLadder'
import { SHELF, caseHeightOf, crownHeight } from '#/lib/shelfLayout'
import { POST_W } from '#/lib/tallCase'

/** The whole bookcase in one geometry (D-0161, T-0285 Design): its size, its budget and its light. */

const computer = (rows: number) => bookcaseGeometry({ innerWidth: 1.1, rows, post: POST_W, wood: CASE_WOODS.walnut, dreamy: false })
const phone = (rows: number) => bookcaseGeometry({ innerWidth: 0.62, rows, wood: CASE_WOODS.walnut, dreamy: false })
const triangles = (g: ReturnType<typeof computer>) => g.index!.count / 3

describe.each([
  ['a computer', computer, true, 12_000],
  ['a phone', phone, false, 2_500],
] as const)('the case on %s', (_, build, builtIn, most) => {
  // 150 books are about 8 shelves on a computer and 14 on a phone
  const rows = builtIn ? 8 : 14
  const g = build(rows)

  it(`is one piece of at most ${most} triangles`, () => {
    expect(g.groups.length).toBeLessThanOrEqual(1)
    expect(triangles(g)).toBeLessThanOrEqual(most)
  })

  it('has a glow between 0 and 1 and a real direction at every corner', () => {
    const glow = g.attributes.aGlow
    const n = g.attributes.normal
    expect(glow.count).toBe(g.attributes.position.count)
    for (let i = 0; i < glow.count; i++) {
      expect(glow.getX(i)).toBeGreaterThanOrEqual(0)
      expect(glow.getX(i)).toBeLessThanOrEqual(1)
      expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 2)
    }
  })

  it('turns every face to the side its corners look at, so none is seen through', () => {
    const [p, n, ix] = [g.attributes.position, g.attributes.normal, g.index!]
    let wrong = 0
    for (let t = 0; t < ix.count; t += 3) {
      const [a, b, c] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]
      const u = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)]
      const v = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)]
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const area = Math.hypot(...f)
      if (area < 1e-9) continue
      const dot = [a, b, c].reduce((s, i) => s + f[0] * n.getX(i) + f[1] * n.getY(i) + f[2] * n.getZ(i), 0) / area
      if (dot < 0) wrong++
    }
    expect(wrong).toBe(0)
  })

  it('has inner sides from the plinth to the crown, so no wall shows beside a board (T-0285)', () => {
    const p = g.attributes.position
    const n = g.attributes.normal
    const half = (builtIn ? 1.1 : 0.62) / 2
    for (const [x, to] of [[half, -1], [-half, 1], ...(builtIn ? [[POST_W / 2, 1], [-POST_W / 2, -1]] : [])]) {
      const ys: number[] = []
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 1e-6 && Math.abs(n.getX(i) - to) < 1e-6) ys.push(p.getY(i))
      expect(Math.min(...ys)).toBeCloseTo(SHELF.base, 6)
      expect(Math.max(...ys)).toBeCloseTo(caseHeightOf(rows), 6)
    }
  })

  it('stands on the floor, against the wall, and is as high as its crown', () => {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    expect(min.y).toBeCloseTo(0, 6)
    expect(max.y).toBeCloseTo(caseHeightOf(rows) + crownHeight(builtIn), 6)
    expect(min.z).toBeCloseTo(-SHELF.depth / 2 - 0.02, 6)
    expect(max.z).toBeLessThanOrEqual(SHELF.depth / 2 + 0.0551)
    expect(max.x).toBeCloseTo(-min.x, 6)
  })
})

describe('the ladder\'s rail on the computer\'s case', () => {
  it('runs 1.3 cm free of the blocks on the columns', () => {
    expect(LADDER.railOut - LADDER.railR - CASE.block.out).toBeGreaterThanOrEqual(0.0129)
  })
})
