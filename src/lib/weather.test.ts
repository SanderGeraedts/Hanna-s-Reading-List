import { describe, expect, it } from 'vitest'
import { STALE_AFTER_MS, shinesIn, skyOfCode, weatherWords, windowView } from './weather'
import type { Weather } from './weather'

/** The weather window (T-0144, D-0111 §2). */

const town = { name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
// winter dates on the Dutch clock, on a machine in any time zone: dark is the Dutch sun's (daylight.ts)
const at = (d: string) => new Date(`${d}+01:00`)

describe('sun and moon through the window (D-0168)', () => {
  const now = at('2026-12-31T10:00')
  const shines = (sky: Weather['sky'] | null, o: { picked?: boolean; hoursOld?: number } = {}) => {
    const picked = o.picked === false ? undefined : town
    const weather: Weather | null = sky && { sky, day: true, tempC: 9, at: now.getTime() - (o.hoursOld ?? 0) * 3600_000 }
    return shinesIn(windowView({ town: picked, weather, now }), picked)
  }
  it('shine with a clear sky in her town, and with no town picked', () => {
    expect(shines('clear')).toBe(true)
    expect(shines(null, { picked: false })).toBe(true)
  })
  it('never with clouds, rain, snow or fog, nor while her town’s weather isn’t known', () => {
    for (const sky of ['cloudy', 'rain', 'snow', 'fog'] as const) expect(shines(sky), sky).toBe(false)
    expect(shines(null)).toBe(false)
    expect(shines('clear', { hoursOld: 4 })).toBe(false)
  })
})

describe('weather codes', () => {
  it('maps Open-Meteo weather codes to clear / cloudy / rain / snow / fog', () => {
    expect([0, 1].map(skyOfCode)).toEqual(['clear', 'clear'])
    expect([2, 3].map(skyOfCode)).toEqual(['cloudy', 'cloudy'])
    expect([45, 48].map(skyOfCode)).toEqual(['fog', 'fog'])
    expect([61, 63, 65, 66, 67, 80, 81, 82].every((c) => skyOfCode(c) === 'rain')).toBe(true)
    expect([71, 73, 75, 77].every((c) => skyOfCode(c) === 'snow')).toBe(true)
  })

  it('counts drizzle and thunderstorms as rain, snow showers as snow', () => {
    expect([51, 53, 55, 56, 57].every((c) => skyOfCode(c) === 'rain')).toBe(true)
    expect([95, 96, 99].every((c) => skyOfCode(c) === 'rain')).toBe(true)
    expect([85, 86].every((c) => skyOfCode(c) === 'snow')).toBe(true)
  })

  it('knows nothing of codes Open-Meteo does not send', () => {
    expect([4, 50, 100, -1, 2.5].map(skyOfCode)).toEqual([null, null, null, null, null])
  })

  it('keeps day or night from the weather itself', () => {
    const now = at('2026-11-29T21:00:00')
    const rainyNight: Weather = { sky: 'rain', day: false, tempC: 6, at: now.getTime() - 60_000 }
    expect(windowView({ town, weather: rainyNight, now })).toEqual({ sky: 'rain', night: true, live: true, tempC: 6 })
    const snowyDay: Weather = { sky: 'snow', day: true, tempC: -1, at: now.getTime() }
    expect(windowView({ town, weather: snowyDay, now })).toMatchObject({ sky: 'snow', night: false, live: true })
  })
})

describe('window fallback', () => {
  const fresh = (now: Date): Weather => ({ sky: 'rain', day: true, tempC: 6, at: now.getTime() - 10 * 60_000 })

  it('no town: the app’s own day/night, a clear sky by day and stars at night', () => {
    const noon = at('2026-11-29T13:00:00')
    const evening = at('2026-11-29T21:00:00')
    expect(windowView({ weather: fresh(noon), now: noon })).toEqual({ sky: 'clear', night: false, live: false })
    expect(windowView({ weather: null, now: evening })).toEqual({ sky: 'clear', night: true, live: false })
  })

  it('weather older than 3 hours: day/night', () => {
    const now = at('2026-11-29T21:00:00')
    const old: Weather = { sky: 'rain', day: true, tempC: 6, at: now.getTime() - STALE_AFTER_MS - 1 }
    expect(windowView({ town, weather: old, now })).toEqual({ sky: 'clear', night: true, live: false })
    const justInTime: Weather = { ...old, at: now.getTime() - STALE_AFTER_MS }
    expect(windowView({ town, weather: justInTime, now }).live).toBe(true)
  })

  it('a failed fetch: day/night', () => {
    const now = at('2026-11-29T13:00:00')
    // the hook gives no weather when the server function returned null
    expect(windowView({ town, weather: null, now })).toEqual({ sky: 'clear', night: false, live: false })
  })

  it('says in words what the window shows', () => {
    const now = at('2026-11-29T21:00:00')
    expect(weatherWords(windowView({ town, weather: { sky: 'rain', day: false, tempC: 5.6, at: now.getTime() }, now }))).toBe('Rain, 6 °C')
    expect(weatherWords(windowView({ town, weather: null, now }))).toBe('Showing day and night')
  })
})
