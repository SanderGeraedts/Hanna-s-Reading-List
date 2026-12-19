import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { GALLERY_DESK, GALLERY_PHONE } from '#/lib/gallery'
import { frameAt, frameGeometry, mouldingColours, pictureCells, pictureGeometry, pictureSize } from './GalleryWall'
import { gallerySpot } from './CosyExtras'

/** The gallery wall (T-0239 Design §4): frames in one draw, pictures in one, and a tap finds its frame. */
describe('the gallery wall', () => {
  it('has oak, cream and wallpaper-coloured mouldings in turn, never gold', () => {
    expect(mouldingColours('lavender')).toEqual(['#b08d57', '#f5efe6', '#c9b6e4'])
    const g = frameGeometry(GALLERY_DESK, 'midnight')
    const c = g.attributes.color
    const gold = new THREE.Color('#d9b26a')
    for (let i = 0; i < c.count; i++) expect(Math.abs(c.getX(i) - gold.r) + Math.abs(c.getY(i) - gold.g) + Math.abs(c.getZ(i) - gold.b)).toBeGreaterThan(0.01)
  })

  it('lays every picture in its own cell of one canvas (1024 x 512 on a computer, 512 x 256 on a phone)', () => {
    for (const [frames, W, H] of [
      [GALLERY_DESK, 1024, 512],
      [GALLERY_PHONE, 512, 256],
    ] as const) {
      const cells = pictureCells(frames, W, H)
      cells.forEach((c, i) => {
        expect(c.x + c.w).toBeLessThanOrEqual(W)
        expect(c.y + c.h).toBeLessThanOrEqual(H)
        if (i > 0) expect(c.x).toBeGreaterThanOrEqual(cells[i - 1].x + cells[i - 1].w)
        // the cell has the picture's shape
        const p = pictureSize(frames[i])
        expect(c.h / c.w).toBeCloseTo(p.h / p.w, 1)
      })
      const g = pictureGeometry(frames, W, H)
      // two triangles a picture, frame i first
      expect(g.index!.count).toBe(frames.length * 6)
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) {
        expect(uv.getX(i)).toBeGreaterThanOrEqual(0)
        expect(uv.getX(i)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('finds the frame a tap hit', () => {
    expect(frameAt(0)).toBe(0)
    expect(frameAt(1)).toBe(0)
    expect(frameAt(5)).toBe(2)
    expect(frameAt(undefined)).toBe(-1)
  })

  it('hangs right of the case, above the fireplace; on a darts day without the fireplace where the favourites hung', () => {
    expect(gallerySpot(1.2, 2, { dartsNoFire: false, windowBesideCase: true })).toEqual([0.6 + 0.37, 1.26])
    const darts = gallerySpot(1.2, 2, { dartsNoFire: true, windowBesideCase: false })
    expect(darts).toEqual([-0.6 - 0.42, 1.34])
    // the frames span about side+0.16 to side+0.61
    const xs = GALLERY_DESK.flatMap((f) => [0.37 + f.x - f.w / 2, 0.37 + f.x + f.w / 2])
    expect(Math.min(...xs)).toBeCloseTo(0.165, 2)
    expect(Math.max(...xs)).toBeCloseTo(0.605, 2)
  })
})
