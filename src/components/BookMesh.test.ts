import { describe, expect, it } from 'vitest'
import { MATCH_DIM, MATCH_FORWARD, MATCH_GLOW, bookLight } from './BookMesh'

describe('search highlight strength (#184)', () => {
  it('pins the values from the design', () => {
    expect(MATCH_GLOW).toBe(0.6)
    expect(MATCH_DIM).toBe(0.82)
    expect(MATCH_FORWARD).toBe(0.06)
  })

  it('lights a book on the shelf normally when no search is on', () => {
    expect(bookLight(0, 0, 0)).toEqual({ emissive: 0, shade: 1 })
  })

  it('gives a match a glow of 0.6 at full brightness', () => {
    expect(bookLight(0, 1, 0)).toEqual({ emissive: 0.6, shade: 1 })
  })

  it('leaves a book that does not match at 18% brightness, without glow', () => {
    const { emissive, shade } = bookLight(0, 0, 1)
    expect(emissive).toBe(0)
    expect(shade).toBeCloseTo(0.18, 5)
  })

  it('lights a taken-out book evenly, without glow or dimming', () => {
    expect(bookLight(1, 0, 0)).toEqual({ emissive: 1, shade: 0 })
    expect(bookLight(1, 1, 0)).toEqual({ emissive: 1, shade: 0 })
    expect(bookLight(1, 0, 1)).toEqual({ emissive: 1, shade: 0 })
  })
})

describe('a book on the shelf on a phone is drawn in two parts (T-0003)', () => {
  it('has the paper sides first, then the cover with the spine last, as two groups', async () => {
    const { shelfBlock } = await import('./BookMesh')
    // a CD case or an e-reader: only its spine apart
    expect(shelfBlock({ w: 0.13, h: 0.2, t: 0.03 }, false).groups).toEqual([
      { start: 0, count: 30, materialIndex: 0 },
      { start: 30, count: 6, materialIndex: 1 },
    ])
    const g = shelfBlock({ w: 0.13, h: 0.2, t: 0.03 })
    expect(g.groups).toEqual([
      { start: 0, count: 18, materialIndex: 0 },
      { start: 18, count: 18, materialIndex: 1 },
    ])
    // no big side of a book is paper: its front and back are the plain cover, all from one spot of the spine's picture
    const covers = Array.from(g.index!.array).slice(18, 30)
    expect(covers.every((i) => Math.abs(Math.abs(g.attributes.position.getZ(i)) - 0.015) < 1e-6)).toBe(true)
    expect(new Set(covers.map((i) => `${g.attributes.uv.getX(i)},${g.attributes.uv.getY(i)}`)).size).toBe(1)
    // the last six indices are the spine side (-x): every corner at x = -w/2
    const pos = g.attributes.position
    const idx = Array.from(g.index!.array).slice(30)
    expect(idx.every((i) => Math.abs(pos.getX(i) + 0.065) < 1e-6)).toBe(true)
    expect(g.index!.count).toBe(36)
  })
})

describe('which look a book gets (T-0034)', () => {
  it('follows Detailed books and whether the book is out, not the device', async () => {
    const { bookLook } = await import('./BookMesh')
    expect(bookLook({ detailed: true, takenOut: false })).toBe('shelf-hardcover')
    expect(bookLook({ detailed: true, takenOut: true })).toBe('hardcover')
    expect(bookLook({ detailed: false, takenOut: false })).toBe('shelf-block')
    expect(bookLook({ detailed: false, takenOut: true })).toBe('block')
  })
})

