import { describe, expect, it } from 'vitest'
import { RIBBON_PASTELS, bowHalfSpan, bowSize, hsl, hueGap, ribbonColor } from './ribbonLook'

describe('the Up next ribbon (Hanna, 2 December)', () => {
  it('reads a colour', () => {
    expect(hsl('#ff0000').h).toBeCloseTo(0, 6)
    expect(hsl('#00ff00').h).toBeCloseTo(120, 6)
    expect(hsl('#0000ff').h).toBeCloseTo(240, 6)
    expect(hsl('#808080').s).toBe(0)
    expect(hueGap(350, 10)).toBe(20)
    expect(hueGap(0, 180)).toBe(180)
  })

  it('is a pastel that stands out from the spine: never beige on yellow', () => {
    const onYellow = ribbonColor('#f5c842')
    expect(RIBBON_PASTELS).toContain(onYellow)
    // lilac or sky on a yellow spine, far round the colour wheel; not a pale yellow or beige
    expect(hueGap(hsl(onYellow).h, hsl('#f5c842').h)).toBeGreaterThan(120)
    expect(['#c9b3f2', '#a9d3f5']).toContain(onYellow)
  })

  it('picks a contrasting pastel for every spine colour, and pink for a grey one', () => {
    for (const spine of ['#e5484d', '#f2843a', '#f5c842', '#4fb365', '#3d8fe0', '#5b5bd6', '#a35bd0', '#d9c7a1']) {
      const c = ribbonColor(spine)
      expect(RIBBON_PASTELS).toContain(c)
      expect(hueGap(hsl(c).h, hsl(spine).h)).toBeGreaterThan(90)
      // a pastel: light
      expect(hsl(c).l).toBeGreaterThan(0.75)
    }
    expect(ribbonColor('#777777')).toBe(RIBBON_PASTELS[0])
    expect(ribbonColor('#111111')).toBe(RIBBON_PASTELS[0])
  })

  it('has a bow like her gift-bow picture (2 Dec): about 78% of the spine wide, within its edges', () => {
    for (const t of [0.006, 0.012, 0.018, 0.03, 0.05, 0.075, 0.1]) {
      const b = bowSize(t)
      // a little bigger than before (half the spine), and never past the spine's edges
      expect(b.width).toBeLessThanOrEqual(t * 0.85 + 1e-12)
      expect(bowHalfSpan(b) * 2).toBeCloseTo(b.width, 9)
      if (t >= 0.018 && t <= 0.06) {
        expect(b.width / t).toBeGreaterThanOrEqual(0.7)
        expect(b.width / t).toBeLessThanOrEqual(0.85)
      }
    }
    for (const b of [bowSize(0.018), bowSize(0.04), bowSize(0.075)]) {
      // wide flat loops, broader at their ends, tipped up, with a smaller inner fold
      expect(b.loopL).toBeGreaterThan(b.ribbonW)
      expect(b.loopFlare).toBeGreaterThan(1)
      expect(b.inner).toBeLessThan(1)
      expect(b.loopTilt).toBeGreaterThan(0)
      // a short, wide knot
      expect(b.knotW).toBeLessThan(b.loopL)
      // long tails: 1.3-1.6 loops long, spread apart, with a V notch
      expect(b.tailL / b.loopL).toBeGreaterThanOrEqual(1.3)
      expect(b.tailL / b.loopL).toBeLessThanOrEqual(1.6)
      expect(b.tailSwing).toBeGreaterThan(0)
      expect(b.notch).toBeGreaterThan(0)
      expect(b.notch).toBeLessThan(b.tailL / 2)
    }
  })
})
