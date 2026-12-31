import { describe, expect, it } from 'vitest'
import { IS_DARK_NOW, dayShare, isDark, lampShare } from './daylight'

/** The minute (world time) at which it turns dark or light between two moments. */
function turn(from: string, to: string): string {
  const start = isDark(new Date(from))
  for (let t = Date.parse(from); t <= Date.parse(to); t += 60_000) if (isDark(new Date(t)) !== start) return new Date(t).toISOString().slice(11, 16)
  return 'never'
}
/** minutes between two times of day */
const apart = (a: string, b: string) => {
  const m = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3)
  return Math.abs(m(a) - m(b))
}

describe('when it is dark in the Netherlands (T-0275)', () => {
  // Utrecht's own times, in the clock she sees: winter is +01:00, summer +02:00
  it.each([
    ['the winter solstice, sunrise', '2026-12-21T06:00+01:00', '2026-12-21T12:00+01:00', '07:46'],
    ['the winter solstice, sunset', '2026-12-21T12:00+01:00', '2026-12-21T20:00+01:00', '15:30'],
    ['the summer solstice, sunrise', '2026-06-21T01:00+02:00', '2026-06-21T12:00+02:00', '03:19'],
    ['the summer solstice, sunset', '2026-06-21T12:00+02:00', '2026-06-22T00:00+02:00', '20:03'],
    ['the spring equinox, sunset', '2027-03-20T12:00+01:00', '2027-03-20T22:00+01:00', '17:48'],
  ])('%s', (_, from, to, utc) => expect(apart(turn(from, to), utc)).toBeLessThanOrEqual(4))

  it('is light all day and dark all night, also on both sides of midnight', () => {
    for (const t of ['2026-12-28T09:30+01:00', '2026-12-28T16:00+01:00', '2026-06-21T06:00+02:00', '2026-06-21T21:30+02:00']) expect(isDark(new Date(t)), t).toBe(false)
    for (const t of [
      '2026-12-28T17:00+01:00',
      '2026-12-28T23:59+01:00',
      '2026-12-29T00:01+01:00',
      '2026-12-29T08:00+01:00',
      '2026-06-21T22:30+02:00',
      '2026-06-21T23:59+02:00',
      '2026-06-22T00:01+02:00',
      '2026-06-22T04:30+02:00',
    ])
      expect(isDark(new Date(t)), t).toBe(true)
  })

  it('does not jump when the clock changes: sunset moves an hour on the clock, not in the sky', () => {
    expect(apart(turn('2027-03-27T12:00Z', '2027-03-27T22:00Z'), turn('2027-03-28T12:00Z', '2027-03-28T22:00Z'))).toBeLessThanOrEqual(3)
  })

  it('the script in <head> says the same, every minute of a year, both clock changes included (T-0290)', () => {
    let now = 0
    // the script's own text, with a clock that this test holds
    const inHead = new Function('Date', `return function () { return ${IS_DARK_NOW} }`)({ now: () => now }) as () => boolean
    const wrong: string[] = []
    let turns = 0
    let before: boolean | null = null
    for (now = Date.parse('2026-12-29T00:00Z'); now < Date.parse('2027-12-29T00:00Z'); now += 60_000) {
      const dark = inHead()
      if (dark !== isDark(new Date(now))) wrong.push(new Date(now).toISOString())
      if (before !== null && dark !== before) turns++
      before = dark
    }
    expect(wrong).toEqual([])
    // one sunrise and one sunset a day
    expect(turns).toBe(730)
  }, 30_000)
})

describe('the lamps at dusk (T-0286 review)', () => {
  it('come on over about ten minutes, all the way at sunset, the whole year round', () => {
    for (const month of [0, 2, 5, 8, 11]) {
      const noon = Date.UTC(2026, month, 20, 12)
      const share = Array.from({ length: 12 * 60 }, (_, i) => lampShare(new Date(noon + i * 60_000)))
      const [first, full] = [share.findIndex((s) => s > 0), share.findIndex((s) => s === 1)]
      const sunset = share.findIndex((_, i) => isDark(new Date(noon + i * 60_000)))
      expect(full).toBe(sunset)
      expect(full - first).toBeGreaterThanOrEqual(8)
      expect(full - first).toBeLessThanOrEqual(12)
      for (let i = 1; i < share.length; i++) expect(Math.abs(share[i] - share[i - 1])).toBeLessThan(0.16)
    }
  })
})

describe('how far the day is (D-0168)', () => {
  it('runs from 0 at sunrise to 1 at sunset, half at the sun’s highest', () => {
    expect(dayShare(new Date('2026-06-21T13:41+02:00'))).toBeCloseTo(0.5, 1)
    let was = 0
    for (let h = 9; h <= 16; h++) {
      const now = dayShare(new Date(`2026-12-21T${String(h).padStart(2, '0')}:00+01:00`))
      expect(now).toBeGreaterThan(was)
      expect(now).toBeLessThanOrEqual(1)
      was = now
    }
  })
})
