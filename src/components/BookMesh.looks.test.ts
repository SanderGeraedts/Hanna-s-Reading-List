import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { BODY_WEAR, curvedSpine, glowColour, hardcoverParts, hardcoverSizes, shelfBlock, shelfHardcover, takeShelfHardcover } from './BookMesh'
import { GOLD, contrastRatio, spineColours, spineTone } from './textures'
import { SHELF_LIGHT, shelfLightLevel } from '#/lib/roomExtras'
import { STRIP, stripSpots } from './ShelfLight'
import { SHELF, rowFloorY } from '#/lib/shelfLayout'

describe('a paperback is soft, a hardcover has boards (BOOKS A)', () => {
  const dims = { w: 0.19, h: 0.29, t: 0.034 }
  it('a paperback cover is thinner and flush with its pages', () => {
    const hard = hardcoverSizes(dims)
    const soft = hardcoverSizes(dims, true)
    expect(soft.board).toBeLessThan(hard.board / 2)
    expect(soft.over).toBeLessThan(hard.over / 4)
  })
  it('is still one shelf piece of two groups (paper, cover), at most 300 vertices, the full size', () => {
    const g = shelfHardcover(dims, true)
    expect(g.groups.length).toBe(2)
    expect(g.attributes.position.count).toBeLessThanOrEqual(300)
    g.computeBoundingBox()
    const size = g.boundingBox!.getSize(new THREE.Vector3())
    // its softly curved spine bows out a little past the covers (T-0227)
    expect(size.x).toBeGreaterThan(dims.w)
    expect(size.x).toBeLessThan(dims.w + dims.t * 0.1)
    expect(size.y).toBeCloseTo(dims.h, 6)
    expect(size.z).toBeCloseTo(dims.t, 6)
  })
  it('soft and hard books of one size do not share a shelf geometry', () => {
    const a = takeShelfHardcover(dims)
    const b = takeShelfHardcover(dims, true)
    const c = takeShelfHardcover(dims, true)
    expect(a.geometry).not.toBe(b.geometry)
    expect(b.geometry).toBe(c.geometry)
    ;[a, b, c].forEach((x) => x.release())
  })
})

describe('soft spines and wear on the whole book (T-0227, Hanna 17 December 2026)', () => {
  const dims = { w: 0.19, h: 0.29, t: 0.034 }
  const span = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox()
    return g.boundingBox!.getSize(new THREE.Vector3())
  }
  it("a hardcover's spine is square (within its own board), a paperback's bows out", () => {
    const s = hardcoverSizes(dims)
    expect(span(curvedSpine(s.board, dims.h, dims.t, false)).x).toBeLessThanOrEqual(s.board + 1e-9)
    const p = hardcoverSizes(dims, true)
    expect(span(curvedSpine(p.board, dims.h, dims.t, true)).x).toBeGreaterThan(p.board * 1.5)
  })
  it('the spine shows its whole picture, unstretched: the texture follows the height (Hanna, 21 December 2026)', () => {
    for (const soft of [false, true]) {
      const s = hardcoverSizes(dims, soft)
      const g = curvedSpine(s.board, dims.h, dims.t, soft)
      const pos = g.attributes.position
      const uv = g.attributes.uv
      const face = g.groups.find((grp) => grp.materialIndex === 1)!
      for (let k = face.start; k < face.start + face.count; k++) {
        const i = g.index!.getX(k)
        // v runs from 0 at the bottom to 1 at the top, in step with the spine's own height
        expect(uv.getY(i)).toBeCloseTo((pos.getY(i) + dims.h / 2) / dims.h, 6)
      }
    }
  })
  it('a battered book splays and its corners are softer; a new one is crisp', () => {
    expect(BODY_WEAR.new).toEqual({ round: 0, corner: 0, fan: 0, lift: 0 })
    expect(span(shelfHardcover(dims, false, 'battered')).z).toBeGreaterThan(dims.t + BODY_WEAR.battered.fan)
    expect(span(shelfHardcover(dims, false, 'new')).z).toBeCloseTo(dims.t, 6)
    // the front board's fore-edge top corner: drawn in on a battered book, square on a new one
    const corner = (tier: 'new' | 'battered') => {
      const pos = hardcoverParts(dims, false, tier).front.attributes.position
      let best = Infinity
      for (let i = 0; i < pos.count; i++) best = Math.min(best, Math.hypot(dims.w / 2 - pos.getX(i), dims.h / 2 - pos.getY(i)))
      return best
    }
    expect(corner('battered')).toBeGreaterThan(corner('new') * 2)
  })
  it('the wear steps share one shape per size and step', () => {
    const a = takeShelfHardcover(dims, false, 'loved')
    const b = takeShelfHardcover(dims, false, 'loved')
    const c = takeShelfHardcover(dims, false, 'battered')
    expect(a.geometry).toBe(b.geometry)
    expect(a.geometry).not.toBe(c.geometry)
    ;[a, b, c].forEach((x) => x.release())
  })
})

describe('the warm shelf light', () => {
  it('is stronger in the evening, and a gentle lift by day', () => {
    expect(shelfLightLevel(true)).toBeGreaterThan(shelfLightLevel(false))
    expect(shelfLightLevel(false)).toBeGreaterThan(0)
    // a lift, not a floodlight: it must leave the room's own light the main light
    expect(SHELF_LIGHT.night).toBeLessThanOrEqual(0.25)
  })
  it('mixes its warm colour into the glow by share, and leaves the old white and honey as they were', () => {
    expect(glowColour(0, 0).getHexString()).toBe('ffffff')
    const led = glowColour(0, 1)
    expect(led.getHexString()).toBe(new THREE.Color(SHELF_LIGHT.colour).getHexString())
    // warm: more red than blue
    expect(led.r).toBeGreaterThan(led.b)
    const half = glowColour(0.5, 0)
    expect(half.r).toBeCloseTo(1, 5)
    expect(half.b).toBeLessThan(1)
  })
  it('has one strip under the board above every row, along the front, inside the case', () => {
    const rows = 4
    const spots = stripSpots(rows, 1.2)
    expect(spots).toHaveLength(rows)
    for (const s of spots) {
      // above the books of its row, just under the next board up
      const floor = rowFloorY(s.row, rows)
      expect(s.y).toBeGreaterThan(floor + 0.36)
      expect(s.y + STRIP.height / 2).toBeCloseTo(floor - SHELF.board + SHELF.rowHeight, 9)
      expect(s.width).toBeLessThan(1.2)
      expect(s.z).toBeLessThan(SHELF.depth / 2)
    }
  })
})

describe('page lines on every page edge (T-0227, Hanna 17 December 2026)', () => {
  const dims = { w: 0.19, h: 0.29, t: 0.034 }
  // the page picture's lines run across its v: on every paper side v must follow the book's thickness (z)
  const foreEdge = (g: THREE.BufferGeometry, only?: Set<number>) => {
    const pos = g.attributes.position
    const uv = g.attributes.uv
    const nor = g.attributes.normal
    const out: Array<{ y: number; z: number; v: number }> = []
    for (let i = 0; i < pos.count; i++) if ((!only || only.has(i)) && nor.getX(i) > 0.99 && pos.getX(i) > 0) out.push({ y: pos.getY(i), z: pos.getZ(i), v: uv.getY(i) })
    return out
  }
  const followsThickness = (pts: Array<{ y: number; z: number; v: number }>) => {
    expect(pts.length).toBeGreaterThanOrEqual(4)
    for (const a of pts)
      for (const b of pts) {
        // the same page (same z) has one v from top to bottom, and v changes across the pages
        if (Math.abs(a.z - b.z) < 1e-9) expect(a.v).toBeCloseTo(b.v, 6)
        else expect(Math.abs(a.v - b.v)).toBeGreaterThan(0.1)
      }
  }
  it('stands the lines upright on the fore-edge of the simple shelf block', () => {
    followsThickness(foreEdge(shelfBlock(dims)))
  })
  it('stands the lines upright on the fore-edge of the shelf hardcover', () => {
    // only the page block faces +x at the fore-edge's middle; the boards' rounded edges are cloth
    const g = shelfHardcover(dims, false, 'fresh')
    const paper = g.groups[0]
    followsThickness(foreEdge(g, new Set(Array.from(g.index!.array.slice(paper.start, paper.start + paper.count)))))
  })
})

describe('no gold on a paper spine (T-0227, Hanna 17 December 2026)', () => {
  it("the series label and emblem take the title's ink, softened, and still read on the spine", () => {
    for (const bg of ['#1d2a44', '#7a2e2e', '#f2e6c8', '#2f5d46', '#c9b6e4']) {
      const { ink } = spineColours(bg)
      const tone = spineTone(bg, ink)
      expect(tone).not.toBe(GOLD)
      expect(contrastRatio(tone, bg)).toBeGreaterThanOrEqual(3)
    }
  })
})
