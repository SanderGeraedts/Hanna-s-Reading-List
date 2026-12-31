import { describe, expect, it } from 'vitest'
import { glassGeometry } from './CosyExtras'
import type { WindowView } from '#/lib/weather'

/** The mean colour of the glass's sky, whose corners come first in its geometry. */
const skyAt = (view: WindowView, dusk: number, hour: 'afternoon' | 'evening', quiet = 0) => {
  const g = glassGeometry(view, false, false, undefined, undefined, undefined, hour, dusk, quiet)
  return Array.from({ length: 18 * 3 }, (_, i) => g.attributes.color.array[i])
}

describe('the window at dusk (T-0286)', () => {
  it.each(['clear', 'cloudy', 'rain', 'fog'] as const)('glides from the day to the evening, %s', (sky) => {
    const day = { sky, night: false, live: false }
    let was = skyAt(day, 0, 'afternoon')
    for (let d = 0.05; d < 1.001; d += 0.05) {
      const now = skyAt(day, Math.min(1, d), 'afternoon')
      now.forEach((v, i) => expect(Math.abs(v - was[i])).toBeLessThan(0.12))
      was = now
    }
    // and the evening's own sky follows without a step
    skyAt({ ...day, night: true }, 1, 'evening').forEach((v, i) => expect(v).toBeCloseTo(was[i], 2))
  })
  it('has no step at a sunrise in the quiet night, nor when that night comes and goes', () => {
    const day = { sky: 'clear', night: false, live: false } as const
    const night = { ...day, night: true }
    skyAt(night, 1, 'evening', 0.9).forEach((v, i) => expect(v).toBeCloseTo(skyAt(day, 1, 'afternoon', 0.9)[i], 2))
    expect(skyAt(night, 1, 'evening', 1)).not.toEqual(skyAt(night, 1, 'evening', 0))
  })
})
