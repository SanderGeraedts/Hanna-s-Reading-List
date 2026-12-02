import { describe, expect, it } from 'vitest'
import { CORNER_LAWN, MUSIC_LAWN, pathFit, pathPoint, yearLayout } from './pathView'
import { cornerBox, cornerPlaces } from './cornerView'
import { POND_MAX } from './corner'
import { musicPlaces, lawnBox } from './musicView'
import { BED_D, spotPoint } from './view'

/** Where the reading corner stands (Garden part 1): on its own lawn, clear of beds, path and music. */

describe('the reading corner’s place', () => {
  it('adds its lawn below the beds and above the music lawn, moving no bed', () => {
    const plain = yearLayout(3, 1, true, true, true)
    const withCorner = yearLayout(3, 1, true, true, true, true)
    expect(withCorner.depth - plain.depth).toBeCloseTo(CORNER_LAWN)
    expect(withCorner.beds).toEqual(plain.beds)
    const corner = cornerBox(withCorner, true)
    const music = lawnBox(withCorner)
    expect(corner.z1).toBeLessThanOrEqual(music.z0 + 1e-9)
    expect(withCorner.stripZ - MUSIC_LAWN).toBeCloseTo(corner.z1)
  })

  for (const beds of [1, 3, 10])
    for (const columns of [1, 2])
      for (const music of [false, true]) {
        it(`stands clear of the beds, the path and the lawn's edges (${beds} beds, ${columns} columns${music ? ', music' : ''})`, () => {
          const layout = yearLayout(beds, columns, true, true, music, true)
          const p = cornerPlaces(layout, music)
          const lastBed = Math.max(...layout.beds.map((b) => b.z)) + BED_D
          expect(p.lawn.z0).toBeGreaterThanOrEqual(lastBed)
          for (const at of [p.tree, p.bench, p.dog, p.pond]) {
            expect(at.x).toBeGreaterThanOrEqual(p.lawn.x0)
            expect(at.x).toBeLessThanOrEqual(p.lawn.x1)
            expect(at.z).toBeGreaterThanOrEqual(p.lawn.z0)
            expect(at.z).toBeLessThanOrEqual(p.lawn.z1)
          }
          // the biggest pond stays on its lawn, sideways, and clear of the dog
          expect(p.pond.x + POND_MAX).toBeLessThanOrEqual(p.lawn.x1 + 1e-9)
          expect(p.pond.x - POND_MAX).toBeGreaterThan(p.dog.x + 0.3)
          // no stone and no plant spot lies on the corner
          const fit = pathFit(beds, columns)
          for (let i = 0; i < 480; i += 7) expect(pathPoint(fit, i).z).toBeLessThan(p.lawn.z0)
          for (const box of layout.beds) expect(spotPoint(layout, box.bed, 11).z).toBeLessThan(p.lawn.z0)
          if (music) {
            const places = musicPlaces(layout, { bandstand: '2026-01-07', musicians: [], herSeat: true, practiceDays: 7, notes: 7 })!
            expect(places.lawn.z0).toBeGreaterThanOrEqual(p.lawn.z1 - 1e-9)
          }
        })
      }

  it('puts the bench in front of the tree and the dog beside the bench', () => {
    const p = cornerPlaces(yearLayout(1, 1, true, true, false, true))
    expect(p.bench.z).toBeGreaterThan(p.tree.z)
    expect(Math.hypot(p.dog.x - p.bench.x, p.dog.z - p.bench.z)).toBeLessThan(0.8)
  })
})
