import { createServerFn } from '@tanstack/react-start'
import { skyOfCode } from '#/lib/weather'
import type { Sky } from '#/lib/weather'

/**
 * The weather window's outside service (D-0111 §2): Open-Meteo, free for non-commercial use,
 * with no key and no account (guardrails group 1).
 *
 *   geocoding: https://geocoding-api.open-meteo.com/v1/search   (a typed town → places)
 *   forecast:  https://api.open-meteo.com/v1/forecast           (a place → the weather now)
 *
 * Only the typed town or a latitude and longitude are sent; nothing is logged or kept here.
 * Every call has a timeout, and anything odd (down, slow, a changed answer) gives `null`
 * without throwing, so the window quietly shows the app's own day and night.
 */

export const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search'
export const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const TIMEOUT_MS = 6000
const HEADERS = { 'User-Agent': 'HannasReadingList/0.1 (personal reading list app)', Accept: 'application/json' }

/** One place a typed town could mean: "Utrecht, Utrecht, Netherlands". */
export interface TownMatch {
  name: string
  region?: string
  country?: string
  lat: number
  lon: number
}

/** The weather now in a place. */
export interface WeatherNow {
  sky: Sky
  day: boolean
  tempC: number
}

async function getJson(url: URL): Promise<unknown> {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 100) : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/**
 * The places a typed town could be, at most five. An empty list: no such town. `null`: the
 * service could not be reached or answered something odd.
 */
export async function lookupTowns(query: string): Promise<TownMatch[] | null> {
  const name = query.trim().slice(0, 100)
  if (name.length < 2) return []
  const url = new URL(GEOCODING)
  url.searchParams.set('name', name)
  url.searchParams.set('count', '5')
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')
  const json = await getJson(url)
  if (!json || typeof json !== 'object') return null
  // no match: Open-Meteo leaves `results` out
  const results = (json as { results?: unknown }).results
  if (results === undefined) return []
  if (!Array.isArray(results)) return null
  const out: TownMatch[] = []
  for (const r of results) {
    if (!r || typeof r !== 'object') continue
    const o = r as Record<string, unknown>
    const town = text(o.name)
    const lat = num(o.latitude)
    const lon = num(o.longitude)
    if (!town || lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue
    const region = text(o.admin1)
    const country = text(o.country)
    out.push({ name: town, ...(region && { region }), ...(country && { country }), lat, lon })
    if (out.length === 5) break
  }
  return out
}

/** The weather now at a latitude and longitude, or `null` on any failure. */
export async function weatherAt(lat: number, lon: number): Promise<WeatherNow | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const url = new URL(FORECAST)
  // two decimals (about a kilometre) is plenty for the weather, and sends no more than that
  url.searchParams.set('latitude', lat.toFixed(2))
  url.searchParams.set('longitude', lon.toFixed(2))
  url.searchParams.set('current', 'temperature_2m,weather_code,is_day')
  const json = await getJson(url)
  const current = json && typeof json === 'object' ? (json as { current?: unknown }).current : null
  if (!current || typeof current !== 'object') return null
  const c = current as Record<string, unknown>
  const code = num(c.weather_code)
  const tempC = num(c.temperature_2m)
  const sky = code === null ? null : skyOfCode(code)
  if (!sky || tempC === null || (c.is_day !== 0 && c.is_day !== 1)) return null
  return { sky, day: c.is_day === 1, tempC }
}

/** Finds the places a typed town could be (the 🎨 panel's *Find*). */
export const findTown = createServerFn({ method: 'GET' })
  .validator((input: { query: string }) => ({ query: String(input?.query ?? '').slice(0, 100) }))
  .handler(({ data }) => lookupTowns(data.query))

/** The weather now in her town (the weather window). */
export const getWeather = createServerFn({ method: 'GET' })
  .validator((input: { lat: number; lon: number }) => ({ lat: Number(input?.lat), lon: Number(input?.lon) }))
  .handler(({ data }) => weatherAt(data.lat, data.lon))
