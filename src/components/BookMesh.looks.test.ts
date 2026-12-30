import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { glowColour, shelfBlock, souvenirSpot } from './BookMesh'
import { plainLook, shelfPiece } from './bookGeometry'
import { GOLD, contrastRatio, spineColours, spineTone } from './textures'
import { SHELF_LIGHT, shelfLightLevel } from '#/lib/roomExtras'
import { STRIP, stripSpots } from './ShelfLight'
import { SHELF, rowFloorY } from '#/lib/shelfLayout'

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
  it('has one strip per half on a computer, none of it behind the middle post (T-0285)', () => {
    const spots = stripSpots(4, 1.2, 0.05)
    expect(spots).toHaveLength(8)
    for (const s of spots) expect(Math.abs(s.x) - s.width / 2).toBeGreaterThan(0.025)
  })
})

describe('a souvenir in a thin book beside the middle post (T-0285, tester)', () => {
  it('stays out of the post and the sides, and keeps its place elsewhere', () => {
    const dims = { w: 0.12, h: 0.19, t: 0.014 }
    const wood = { innerWidth: 1.03, post: 0.05 }
    for (const kind of ['postcard', 'map', 'flower', 'receipt'] as const)
      for (let i = 0; i < 40; i++) {
        const seed = `book-${i}`
        const free = souvenirSpot(dims, kind, seed)
        for (const x of [0.025 + 0.004 + dims.t / 2, -0.025 - 0.004 - dims.t / 2, 0.515 - dims.t / 2, -0.515 + dims.t / 2]) {
          const s = souvenirSpot(dims, kind, seed, { x, ...wood })
          const at = x + s.z
          expect(Math.abs(at) - s.half).toBeGreaterThanOrEqual(0.025 - 1e-9)
          expect(Math.abs(at) + s.half).toBeLessThanOrEqual(0.515 + 1e-9)
          // still in its book
          expect(Math.abs(s.z)).toBeLessThan(s.half + dims.t / 2)
        }
        expect(souvenirSpot(dims, kind, seed, { x: 0.25, ...wood }).z).toBeCloseTo(free.z, 12)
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
  it('stands the lines upright on the fore-edge of a shelf hardcover', () => {
    // only the page block faces +x at the fore-edge's middle; the boards' rounded edges are cloth
    const g = shelfPiece(dims, plainLook('hardcover', 'fresh'))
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
