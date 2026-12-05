import { describe, expect, it } from 'vitest'
import { seasonPieces } from './CosyExtras'
import { windowSeason } from '#/lib/seasonLook'

/** The season outside the room's window (Hanna, 5 December 2026): part of the glass, no extra draw. */

const at = (u: number, v: number, z = 0): [number, number, number] => [u, v, z]
const day = { sky: 'clear', night: false }

describe('the season in the window', () => {
  it('blossom, leaves and snow fall past the glass, each in the season’s colours', () => {
    const petals = seasonPieces(windowSeason('spring', day), at)
    expect(petals.length).toBe(14)
    expect(petals.every((p) => p.fall)).toBe(true)
    expect(new Set(petals.map((p) => p.color))).toEqual(new Set(windowSeason('spring', day).colours))
    expect(seasonPieces(windowSeason('autumn', day), at).filter((p) => p.fall)).toHaveLength(12)
    expect(seasonPieces(windowSeason('winter', day), at).filter((p) => p.fall)).toHaveLength(18)
  })

  it('a taller window gets as many for its size', () => {
    expect(seasonPieces(windowSeason('spring', day), at, 2)).toHaveLength(28)
  })

  it('adds no second snow when the real snow or the Christmas room already has it falling', () => {
    expect(seasonPieces(windowSeason('winter', day), at, 1, true)).toHaveLength(0)
  })

  it('summer: a sun that stands still by day, fireflies at night', () => {
    const sun = seasonPieces(windowSeason('summer', day), at)
    expect(sun).toHaveLength(2)
    expect(sun.some((p) => p.fall)).toBe(false)
    expect(seasonPieces(windowSeason('summer', { sky: 'clear', night: true }), at)).toHaveLength(6)
  })
})
