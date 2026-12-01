import { afterEach, describe, expect, it, vi } from 'vitest'
import { lookupTowns, weatherAt } from './weather'

/** The weather server function (T-0144, D-0111 §2), with `fetch` mocked: nothing leaves the test. */

const fetchMock = vi.fn()
const answer = (body: unknown, status = 200) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }))
const urlOf = (call = 0) => new URL(String(fetchMock.mock.calls[call][0]))

vi.stubGlobal('fetch', fetchMock)
afterEach(() => fetchMock.mockReset())

describe('weather server function: the town lookup', () => {
  it('asks geocoding-api.open-meteo.com for the typed town, with no key', async () => {
    answer({ results: [{ name: 'Utrecht', admin1: 'Utrecht', country: 'Netherlands', latitude: 52.09, longitude: 5.12 }] })
    const towns = await lookupTowns('  Utrecht ')
    const url = urlOf()
    expect(url.hostname).toBe('geocoding-api.open-meteo.com')
    expect(url.searchParams.get('name')).toBe('Utrecht')
    expect([...url.searchParams.keys()].some((k) => /key|token|apikey/i.test(k))).toBe(false)
    expect(towns).toEqual([{ name: 'Utrecht', region: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }])
  })

  it('gives several matches back as a list to pick from, at most five', async () => {
    const place = (i: number) => ({ name: 'Springfield', admin1: `State ${i}`, country: 'United States', latitude: 30 + i, longitude: -90 - i })
    answer({ results: Array.from({ length: 7 }, (_, i) => place(i)) })
    const towns = await lookupTowns('Springfield')
    expect(towns).toHaveLength(5)
    expect(towns!.map((t) => t.region)).toEqual(['State 0', 'State 1', 'State 2', 'State 3', 'State 4'])
  })

  it('says "no town" (an empty list) when Open-Meteo has no results', async () => {
    answer({ generationtime_ms: 0.4 })
    expect(await lookupTowns('Qwxzzy')).toEqual([])
  })

  it('returns null without throwing on a timeout, a 500 or odd JSON', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('The operation timed out.', 'TimeoutError'))
    expect(await lookupTowns('Utrecht')).toBeNull()
    answer({ error: true }, 500)
    expect(await lookupTowns('Utrecht')).toBeNull()
    fetchMock.mockResolvedValueOnce(new Response('<html>not json</html>', { status: 200 }))
    expect(await lookupTowns('Utrecht')).toBeNull()
    answer({ results: 'nope' })
    expect(await lookupTowns('Utrecht')).toBeNull()
  })

  it('sends nothing for a town shorter than two letters', async () => {
    expect(await lookupTowns(' a ')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('weather server function: the weather now', () => {
  it('asks api.open-meteo.com for the current weather at the place, with no key', async () => {
    answer({ current: { time: '2026-11-29T21:00', temperature_2m: 6.2, weather_code: 63, is_day: 0 } })
    const w = await weatherAt(52.0907, 5.1214)
    const url = urlOf()
    expect(url.hostname).toBe('api.open-meteo.com')
    expect(url.searchParams.get('latitude')).toBe('52.09')
    expect(url.searchParams.get('longitude')).toBe('5.12')
    expect(url.searchParams.get('current')).toBe('temperature_2m,weather_code,is_day')
    expect([...url.searchParams.keys()].some((k) => /key|token|apikey/i.test(k))).toBe(false)
    expect(w).toEqual({ sky: 'rain', day: false, tempC: 6.2 })
  })

  it('returns null without throwing on a timeout, a 500 or odd JSON', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('The operation timed out.', 'TimeoutError'))
    expect(await weatherAt(52, 5)).toBeNull()
    answer({ reason: 'down' }, 500)
    expect(await weatherAt(52, 5)).toBeNull()
    fetchMock.mockResolvedValueOnce(new Response('{"current":', { status: 200 }))
    expect(await weatherAt(52, 5)).toBeNull()
    answer({ current: { temperature_2m: 'warm', weather_code: 3, is_day: 1 } })
    expect(await weatherAt(52, 5)).toBeNull()
    answer({ current: { temperature_2m: 4, weather_code: 1234, is_day: 1 } })
    expect(await weatherAt(52, 5)).toBeNull()
  })

  it('sends nothing for a place that is not on the globe', async () => {
    expect(await weatherAt(NaN, 5)).toBeNull()
    expect(await weatherAt(95, 5)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
