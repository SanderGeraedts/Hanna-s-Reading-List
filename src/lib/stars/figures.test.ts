import { describe, expect, it } from 'vitest'
import { CONSTELLATIONS } from './constellations'
import { FIGURES, FIGURE_BOUNDS, figurePoints, figureTransform, ownStars } from './figures'

describe('constellation figure drawings (Night page, 4 Dec 2026)', () => {
  it('draws every constellation, each for a real one', () => {
    for (const c of CONSTELLATIONS) expect(FIGURES[c.id], c.id).toBeTruthy()
    const ids = new Set(CONSTELLATIONS.map((c) => c.id))
    for (const id of ['orion', 'scorpius', 'ursa-major', 'cygnus', 'cassiopeia', 'leo', 'gemini']) expect(FIGURES[id], id).toBeTruthy()
    for (const id of Object.keys(FIGURES)) expect(ids.has(id), id).toBe(true)
  })

  it('keeps every figure inside its constellation’s own box', () => {
    for (const [id, d] of Object.entries(FIGURES)) {
      const pts = figurePoints(d)
      expect(pts.length, id).toBeGreaterThan(4)
      for (const [x, y] of pts) {
        expect(x, `${id} x`).toBeGreaterThanOrEqual(FIGURE_BOUNDS.min)
        expect(x, `${id} x`).toBeLessThanOrEqual(FIGURE_BOUNDS.max)
        expect(y, `${id} y`).toBeGreaterThanOrEqual(FIGURE_BOUNDS.min)
        expect(y, `${id} y`).toBeLessThanOrEqual(FIGURE_BOUNDS.max)
      }
    }
  })

  it('puts the own box onto the stars where they are drawn', () => {
    const c = CONSTELLATIONS.find((x) => x.id === 'orion')!
    const own = ownStars(c)
    // drawn at half size, moved 10 across and 20 down
    const at = own.map((p) => ({ x: p.x / 2 + 10, y: p.y / 2 + 20 }))
    expect(figureTransform(c, at)).toBe('matrix(0.5 0 0 0.5 10 20)')
  })
})
