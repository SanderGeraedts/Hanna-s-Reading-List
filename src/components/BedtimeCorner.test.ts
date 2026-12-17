import { describe, expect, it } from 'vitest'
import { mergePainted } from './CosyExtras'
import { BEDTIME_SPOTS, BEDTIME_SPOTS_PHONE, lampShade, pillowPieces, trayPieces } from './BedtimeCorner'

const triangles = (g: { getAttribute: (n: string) => { count: number } }) => g.getAttribute('position').count / 3

describe('bedtime in the room stays light on a phone (T-0226)', () => {
  it('the tray, the tea, the small lamp and the pillow with its book are a few hundred triangles in one draw (plus the shade)', () => {
    const g = mergePainted([...trayPieces(BEDTIME_SPOTS.tray, true), ...pillowPieces(BEDTIME_SPOTS.pillow, '#345')])
    const shade = lampShade(BEDTIME_SPOTS.tray)
    const total = triangles(g) + (shade.index ? shade.index.count / 3 : triangles(shade))
    expect(total).toBeLessThan(900)
    g.dispose()
    shade.dispose()
  })
  it('the book lies on the pillow only after a sleep read', () => {
    expect(pillowPieces(BEDTIME_SPOTS.pillow, null)).toHaveLength(3)
    const withBook = pillowPieces(BEDTIME_SPOTS.pillow, '#345')
    expect(withBook).toHaveLength(6)
    expect(withBook[4].color).toBe('#345')
    for (const p of withBook) p.geometry.dispose()
  })
  it('the tray and the pillow keep clear of each other and of the basket (its half sizes 0.25 × 0.19)', () => {
    for (const spots of [BEDTIME_SPOTS, BEDTIME_SPOTS_PHONE]) {
      const [tx, tz] = spots.tray
      const [px, pz] = spots.pillow
      // the tray is 0.2 wide, the pillow 0.26
      expect(Math.abs(px - tx)).toBeGreaterThan(0.1 + 0.13)
      // in front of the basket, or clear of it to its left
      expect(pz - 0.095).toBeGreaterThan(0.19)
      expect(Math.abs(tx) - 0.1 > 0.25 || tz - 0.065 > 0.19).toBe(true)
    }
  })
})
