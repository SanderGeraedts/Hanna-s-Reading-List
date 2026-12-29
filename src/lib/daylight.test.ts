import { describe, expect, it } from 'vitest'
import { IS_DARK_NOW, isDark } from './daylight'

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
