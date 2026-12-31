import { isDark } from './daylight'
import type { WeatherTown } from './room'

/**
 * What the weather window shows (D-0111 §2). The weather comes from Open-Meteo through
 * `src/server/weather.ts`; everything here is plain logic, so it can be tested without it.
 * The room's own light never follows the weather (D-0111 §7): it only decides what the
 * glass shows and whether the fire is lit.
 */

/** The five skies the window can show. */
export type Sky = 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog'

export const SKY_WORDS: Record<Sky, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  snow: 'Snow',
  fog: 'Fog',
}

/** The weather in her town as last fetched. `at` is when (ms since 1970, the device's clock). */
export interface Weather {
  sky: Sky
  /** Open-Meteo's own day or night for the town */
  day: boolean
  tempC: number
  at: number
}

/**
 * An Open-Meteo (WMO) weather code as one of the five skies, or null for a code it doesn't
 * know. Storms and drizzle count as rain, snow showers and snow grains as snow.
 */
export function skyOfCode(code: number): Sky | null {
  if (!Number.isInteger(code)) return null
  if (code === 0 || code === 1) return 'clear'
  if (code === 2 || code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  // drizzle 51–57, rain 61–67, rain showers 80–82, thunderstorms 95–99
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) return 'rain'
  // snow 71–75, snow grains 77, snow showers 85–86
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  return null
}

/** Weather older than this is not shown: the window goes back to the app's day and night. */
export const STALE_AFTER_MS = 3 * 60 * 60 * 1000
/** Asked at most this often (D-0111 §2). */
export const REFRESH_MS = 30 * 60 * 1000

/** What the glass shows: a sky, day or night, and whether it is her town's real weather. */
export interface WindowView {
  sky: Sky
  night: boolean
  /** her town's weather, fresh; false is the app's own day and night */
  live: boolean
  tempC?: number
}

/**
 * The window's view. With no town, no weather (not fetched yet, or the fetch failed) or
 * weather older than three hours it is the app's own day: a clear sky by day, stars from
 * when it really is dark (D-0168). Otherwise her town's weather, with Open-Meteo's own day or night.
 */
export function windowView(o: { town?: WeatherTown; weather: Weather | null; now: Date }): WindowView {
  const w = o.weather
  const age = w ? o.now.getTime() - w.at : Infinity
  if (!o.town || !w || !(age >= -60_000 && age <= STALE_AFTER_MS)) return { sky: 'clear', night: isDark(o.now), live: false }
  return { sky: w.sky, night: !w.day, live: true, tempC: w.tempC }
}

/**
 * Whether sun and moon shine in through the window (D-0168): under a clear sky in her town, or with no town
 * picked, which counts as clear. A town whose weather isn't known just now counts as not clear.
 */
export const shinesIn = (view: WindowView, town?: WeatherTown): boolean => view.sky === 'clear' && (view.live || !town)

/** "Utrecht, Netherlands" */
export const townLabel = (t: WeatherTown) => (t.country ? `${t.name}, ${t.country}` : t.name)

/** The town line in 🎨: "Rain, 6 °C" with fresh weather, else "Showing day and night". */
export function weatherWords(view: WindowView): string {
  if (!view.live || view.tempC === undefined) return 'Showing day and night'
  return `${SKY_WORDS[view.sky]}, ${Math.round(view.tempC)} °C`
}
