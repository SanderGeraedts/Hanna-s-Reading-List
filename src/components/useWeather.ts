import { useEffect, useState } from 'react'
import { getWeather } from '#/server/weather'
import { REFRESH_MS } from '#/lib/weather'
import type { Weather } from '#/lib/weather'
import type { WeatherTown } from '#/lib/room'

const KEY = 'hannas-reading-list:weather'

/** The last weather, kept on this device with the place it is for. */
interface Cached extends Weather {
  lat: number
  lon: number
}

const samePlace = (c: Cached | null, t: WeatherTown | undefined) => !!c && !!t && c.lat === t.lat && c.lon === t.lon

function readCache(): Cached | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Cached | null
    return c && typeof c.at === 'number' && typeof c.lat === 'number' && typeof c.lon === 'number' ? c : null
  } catch {
    return null
  }
}

/**
 * The weather in her town for the weather window (D-0111 §2), through the server function. Asked
 * when the app opens and at most once every 30 minutes; the last answer is kept on this device, so
 * opening the app twice in a few minutes asks once. Only while the window is on and has a town.
 *
 * `failed`: the last try got nothing (offline, Open-Meteo down, an odd answer). The window then
 * shows the app's own day and night once the weather it has is older than three hours.
 */
export function useWeather(town: WeatherTown | undefined, on: boolean) {
  const [weather, setWeather] = useState<Weather | null>(() => {
    const c = typeof window === 'undefined' ? null : readCache()
    return samePlace(c, town) ? c : null
  })
  const [failed, setFailed] = useState(false)
  const lat = town?.lat
  const lon = town?.lon
  useEffect(() => {
    setFailed(false)
    if (!on || lat === undefined || lon === undefined) return
    const place = { lat, lon, name: '' }
    const cached = readCache()
    setWeather(samePlace(cached, place) ? cached : null)
    let gone = false
    const ask = async () => {
      const c = readCache()
      if (samePlace(c, place) && Date.now() - c!.at < REFRESH_MS) return
      let now: Awaited<ReturnType<typeof getWeather>> = null
      try {
        now = await getWeather({ data: { lat, lon } })
      } catch {
        now = null
      }
      if (gone) return
      if (!now) {
        setFailed(true)
        return
      }
      const next: Cached = { ...now, at: Date.now(), lat, lon }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* storage blocked: it still holds for this visit */
      }
      setFailed(false)
      setWeather(next)
    }
    void ask()
    const t = setInterval(() => void ask(), REFRESH_MS)
    return () => {
      gone = true
      clearInterval(t)
    }
  }, [on, lat, lon])
  return { weather: on && town ? weather : null, failed: on && !!town && failed }
}
