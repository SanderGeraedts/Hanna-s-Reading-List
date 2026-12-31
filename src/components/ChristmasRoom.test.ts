import { describe, expect, it } from 'vitest'
import { CASE } from '#/lib/bookcase'
import { BATCH_2026 } from '#/lib/christmasBatches'
import { SHELF } from '#/lib/shelfLayout'
import { christmasPieces } from './ChristmasRoom'
import type { ChristmasRoomProps } from './ChristmasRoom'

/** The Christmas room's pieces (T-0146 Design): bulbs per door, the star at 24, the wreath's flames. */

const base: ChristmasRoomProps = {
  caseWidth: 1.68,
  caseHeight: 1.5,
  christmas: true,
  doorsOpen: 10,
  decorations: BATCH_2026.decorations.slice(0, 10),
  candles: null,
  fireplace: true,
  weatherWindow: true,
  portrait: false,
}
/** glowing pieces that are tiny gems: the lit bulbs */
const bulbs = (p: ReturnType<typeof christmasPieces>) => p.glow.filter((x) => x.geometry.type === 'SphereGeometry').length
const star = (p: ReturnType<typeof christmasPieces>) => p.glow.some((x) => !['SphereGeometry', 'LatheGeometry'].includes(x.geometry.type))

describe('the Christmas room', () => {
  it('on 10 December has 10 lit bulbs and no lit star', () => {
    const p = christmasPieces(base)
    expect(bulbs(p)).toBe(10)
    expect(star(p)).toBe(false)
  })
  it('with door 24 open has 24 lit bulbs and the gold star', () => {
    const p = christmasPieces({ ...base, doorsOpen: 24, decorations: BATCH_2026.decorations })
    expect(bulbs(p)).toBe(24)
    expect(star(p)).toBe(true)
  })
  it('lights one wreath flame per lit candle, and has two window candle flames', () => {
    const flames = (candles: number) => christmasPieces({ ...base, candles }).glow.filter((x) => x.geometry.type === 'LatheGeometry').length
    expect(flames(1)).toBe(1 + 2)
    expect(flames(4)).toBe(4 + 2)
  })
  it('shows only the wreath outside December (29 and 30 November)', () => {
    const p = christmasPieces({ ...base, christmas: false, candles: 1 })
    expect(bulbs(p)).toBe(0)
    expect(p.glow).toHaveLength(1)
  })
})

describe('the Christmas room after the review', () => {
  it('on an upright phone the tree stands on top of the case, with its bulbs and star', () => {
    const p = christmasPieces({ ...base, portrait: true, doorsOpen: 24, decorations: BATCH_2026.decorations })
    const lit = p.glow.filter((x) => x.geometry.type === 'SphereGeometry')
    expect(lit).toHaveLength(24)
    for (const b of lit) expect(b.position![1]).toBeGreaterThan(base.caseHeight)
    expect(star(p)).toBe(true)
  })
  it('the wreath’s four candles stand at four different widths, so all can be counted from the front', () => {
    const p = christmasPieces({ ...base, christmas: false, candles: 4 })
    const xs = p.glow.map((x) => x.position![0].toFixed(3))
    expect(new Set(xs).size).toBe(4)
    // lit from the front left: one candle on the first Sunday is the leftmost
    const one = christmasPieces({ ...base, christmas: false, candles: 1 }).glow[0].position![0]
    expect(one).toBe(Math.min(...p.glow.map((x) => x.position![0])))
  })
  it('both stockings hang right of the tree on the mantel', () => {
    const p = christmasPieces(base)
    const stockings = p.solid.filter((x) => x.color === '#ffffff' && x.geometry.type !== 'IcosahedronGeometry' && x.position![1] > 0.3 && x.position![1] < 0.5)
    expect(stockings.length).toBeGreaterThanOrEqual(2)
    for (const s of stockings) expect(s.position![0]).toBeGreaterThan(base.caseWidth / 2 + 0.1 + 0.11)
  })
})

describe('the Christmas room beside the Now-reading stack (T-0153: T-0146 with T-0138)', () => {
  // the wreath is the only dark-green torus; the standing decorations stand on the case top at z 0.06
  const wreathX = (p: ReturnType<typeof christmasPieces>) => p.solid.find((x) => x.geometry.type === 'TorusGeometry')!.position![0]
  for (const portrait of [false, true]) {
    it(`keeps the wreath off the stack${portrait ? ' on an upright phone' : ''}`, () => {
      const plain = wreathX(christmasPieces({ ...base, fireplace: false, candles: 2, portrait }))
      const stack = { left: plain - 0.12, right: plain + 0.12 }
      const x = wreathX(christmasPieces({ ...base, fireplace: false, candles: 2, portrait, stack }))
      expect(x + 0.08 <= stack.left || x - 0.08 >= stack.right).toBe(true)
    })
  }
  it('stands no decoration on the stack', () => {
    const stack = { left: -0.45, right: -0.2 }
    const top = base.caseHeight + 0.08
    const p = christmasPieces({ ...base, decorations: BATCH_2026.decorations, stack })
    const onTop = p.solid.filter((x) => !!x.position && Math.abs(x.position[1] - top) < 0.2 && Math.abs(x.position![2] - 0.06) < 0.05)
    expect(onTop.length).toBeGreaterThan(0)
    for (const x of onTop) expect(x.position![0] < stack.left - 0.03 || x.position![0] > stack.right + 0.03).toBe(true)
  })
})

describe("Hanna's local test, 29 November (T-0153)", () => {
  it('on a computer the tree stands clear of the fireplace opening, even seen from the front, and off the case', async () => {
    const { treeSpot, fireOpeningLeft, TREE_REACH } = await import('./ChristmasRoom')
    for (const caseWidth of [0.9, 1.68, 2.4]) {
      const t = treeSpot(caseWidth, 1.5, false)
      // the camera stands about 3.5 m from the case: what stands 0.2 m nearer looks about 7% further out
      const seen = (x: number, z: number) => x * (3.5 + 0.01) / (3.5 - z)
      expect(seen(t.x + TREE_REACH * t.k, t.z)).toBeLessThan(fireOpeningLeft(caseWidth))
      // the pot (0.075 across at scale 1) stays in front of the case
      expect(t.z - 0.075 * t.k).toBeGreaterThanOrEqual(0.15)
      // and its branches in front of the built-in case's column and plinth (T-0285)
      expect(t.z - TREE_REACH * t.k).toBeGreaterThanOrEqual(SHELF.depth / 2 + CASE.plinth.out)
    }
  })
  it('an unlit bulb is a soft pastel bauble, never grey', async () => {
    const { UNLIT_BAUBLES } = await import('./ChristmasRoom')
    const p = christmasPieces({ ...base, doorsOpen: 0 })
    const unlit = p.solid.filter((x) => x.geometry.type === 'SphereGeometry' && UNLIT_BAUBLES.includes(x.color as string))
    expect(unlit).toHaveLength(24)
    expect(new Set(unlit.map((x) => x.color)).size).toBeGreaterThan(1)
    for (const c of UNLIT_BAUBLES) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeGreaterThan(25)
    }
  })
  it('the phone keeps its piece count', () => {
    const count = (doorsOpen: number) => { const p = christmasPieces({ ...base, portrait: true, doorsOpen }); return p.solid.length + p.glow.length }
    expect(count(0)).toBe(count(10))
  })
})

describe("the Advent wreath's place (Hanna's local test, 29 November, T-0153)", () => {
  const ring = (p: ReturnType<typeof christmasPieces>) => p.solid.find((x) => x.geometry.type === 'TorusGeometry')!.position!
  const flames = (p: ReturnType<typeof christmasPieces>) => p.glow.filter((x) => x.geometry.type === 'LatheGeometry')
  it('on a computer with the fireplace it lies on the mantel, clear of the tree, all four candles at four widths, lit per Sunday', async () => {
    const { treeSpot, TREE_REACH } = await import('./ChristmasRoom')
    const p = christmasPieces({ ...base, candles: 3 })
    const [x, y] = ring(p)
    const side = base.caseWidth / 2
    expect(y).toBeCloseTo(0.55, 2)
    expect(x).toBeGreaterThan(side + 0.1)
    expect(x).toBeLessThan(side + 0.58)
    const t = treeSpot(base.caseWidth, base.caseHeight, false)
    // seen from the front, the tree (nearer the camera) stays left of the wreath's ring
    expect(((t.x + TREE_REACH * t.k) * 3.51) / (3.5 - t.z)).toBeLessThan(x - 0.08)
    const lit = flames(p).filter((f) => Math.abs(f.position![1] - (y - 0.02 + 0.105)) < 0.01)
    expect(lit).toHaveLength(3)
    const candleXs = p.solid.filter((s) => s.geometry.type === 'CylinderGeometry' && Math.abs(s.position![1] - (y - 0.02 + 0.06)) < 0.005).map((s) => s.position![0].toFixed(3))
    expect(new Set(candleXs).size).toBe(4)
  })
  it('on a computer without the fireplace it stays on top of the case', () => {
    expect(ring(christmasPieces({ ...base, fireplace: false, candles: 1 }))[1]).toBeCloseTo(base.caseHeight + 0.08 + 0.02, 3)
  })
  it('on an upright phone it lies in the shelf spot it is given, else on top of the case', () => {
    const spot = { x: -0.3, y: 0.46, z: 0.05 }
    expect(ring(christmasPieces({ ...base, portrait: true, candles: 1, wreathShelf: spot })).slice(0, 2)).toEqual([spot.x, spot.y + 0.02])
    expect(ring(christmasPieces({ ...base, portrait: true, candles: 1, wreathShelf: null }))[1]).toBeCloseTo(base.caseHeight + 0.1, 3)
  })
})

describe("the weather window and the frames (Hanna's local test, 29 November, T-0153)", () => {
  it('the window hangs above the reading corner (lamp and basket, where the armchair stood) when it is in view, else above the case; the frames step aside', async () => {
    const { weatherWindowSpot, framesSpot, WINDOW } = await import('./CosyExtras')
    const side = base.caseWidth / 2
    const chair = weatherWindowSpot(base.caseWidth, base.caseHeight, true)
    expect(chair.aboveCase).toBe(false)
    expect(chair.x).toBeLessThan(-side - 0.3)
    expect(weatherWindowSpot(base.caseWidth, base.caseHeight, false)).toMatchObject({ aboveCase: true, sill: base.caseHeight + 0.08 + WINDOW.sillGap })
    // the three frames (0.13 wide, gaps between) never overlap the window
    const [fx, fy] = framesSpot(base.caseWidth, base.caseHeight, true)
    const framesHalf = (3 * 0.13 + 2 * 0.039) / 2
    expect(Math.abs(fx - chair.x)).toBeGreaterThan(framesHalf + WINDOW.w / 2)
    expect(fy).toBeGreaterThan(base.caseHeight)
    expect(framesSpot(base.caseWidth, base.caseHeight, false)).toEqual([-side - 0.42, 1.34])
  })
  it('the window candles stand on the window wherever it hangs', () => {
    const glowX = (corner: boolean) => christmasPieces({ ...base, corner }).glow.filter((x) => x.geometry.type === 'LatheGeometry').map((x) => x.position![0])
    const side = base.caseWidth / 2
    for (const x of glowX(true)) expect(x).toBeLessThan(-side - 0.3)
    for (const x of glowX(false)) expect(x).toBeGreaterThan(0)
  })
})

describe("all four Advent candles seen from the room's camera (Hanna's local test, 29 November, T-0153)", () => {
  // the room's camera: in front of the case's middle, about 3.5 m off, a little above the mantel
  const seenXs = async (p: ReturnType<typeof christmasPieces>, camX: number, camY: number, camZ: number) => {
    const THREE = await import('three')
    const cam = new THREE.PerspectiveCamera(35, 1280 / 800, 0.05, 60)
    cam.position.set(camX, camY, camZ)
    cam.lookAt(camX, camY, 0)
    cam.updateMatrixWorld()
    const candles = p.solid.filter((x) => x.geometry.type === 'CylinderGeometry' && ['#b592e6', '#f293b5'].includes(x.color as string))
    return candles.map((c) => {
      const mid = new THREE.Vector3(...(c.position as [number, number, number])).project(cam)
      const edge = new THREE.Vector3(c.position![0] + 0.011, c.position![1], c.position![2]).project(cam)
      return { x: mid.x, half: Math.abs(edge.x - mid.x), colour: c.color }
    })
  }
  const check = (seen: Array<{ x: number; half: number; colour: unknown }>) => {
    expect(seen).toHaveLength(4)
    // left to right on screen: lilac, lilac, pink, lilac, each a full candle width from the next
    const sorted = [...seen].sort((a, b) => a.x - b.x)
    expect(sorted.map((s) => s.colour)).toEqual(['#b592e6', '#b592e6', '#f293b5', '#b592e6'])
    for (let i = 1; i < 4; i++) expect(sorted[i].x - sorted[i - 1].x).toBeGreaterThanOrEqual(sorted[i].half + sorted[i - 1].half)
  }
  it('on the mantel, seen from in front of the case (the wreath to the right)', async () => {
    for (const camY of [0.6, 0.9, 1.2]) check(await seenXs(christmasPieces({ ...base, candles: 1 }), 0, camY, 3.6))
  })
  it('on a phone shelf, seen from either side', async () => {
    for (const x of [-0.35, 0.35]) {
      const p = christmasPieces({ ...base, portrait: true, candles: 1, wreathShelf: { x, y: 0.47, z: 0.05 } })
      check(await seenXs(p, 0, 0.9, 2.6))
    }
  })
  it('one more lit each Advent Sunday, from the left', () => {
    for (const n of [1, 2, 3, 4]) {
      const flames = christmasPieces({ ...base, christmas: false, candles: n }).glow.filter((x) => x.geometry.type === 'LatheGeometry' && x.position![1] > 0.5 && x.position![1] < 0.7)
      expect(flames).toHaveLength(n)
    }
  })
})
