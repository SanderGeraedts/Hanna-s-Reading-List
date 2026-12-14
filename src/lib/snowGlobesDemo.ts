import type { Season } from './garden/seasons'
import { BIG_PIECES, FULL_DAYS, GLOBE_SEASONS, MEDIUM_PIECES, SMALL_PIECES } from './snowGlobes'
import type { Globe, GlobeYear } from './snowGlobes'

/**
 * The dev demo's globe room (T-0222): `?globes=demo` on the dev server puts two made-up past globe
 * years on the shelves above her real ones, so the room shows more than one shelf; `?globes=off`
 * takes them away. Kept on this browser only, never saved anywhere else, and only ever imported
 * by the dev server (a production build drops it).
 */

export const GLOBES_DEMO_KEY = 'hannas-reading-list:globes-demo'

/** Turn the made-up years on or off from the address. */
export function applyGlobesDemo(search: string, storage: Pick<Storage, 'setItem' | 'removeItem'>): void {
  const want = new URLSearchParams(search).get('globes')
  try {
    if (want === 'demo') storage.setItem(GLOBES_DEMO_KEY, '1')
    else if (want === 'off') storage.removeItem(GLOBES_DEMO_KEY)
  } catch {
    // blocked storage: no demo years
  }
}

const made = (season: Season, year: number, days: number, medium: number, big: number): Globe => {
  const d = Math.min(days, FULL_DAYS)
  return {
    season,
    year,
    days: d,
    fill: d / FULL_DAYS,
    small: SMALL_PIECES[season].slice(0, d),
    medium: MEDIUM_PIECES[season].slice(0, medium),
    big: BIG_PIECES[season].slice(0, big),
    full: d >= FULL_DAYS,
  }
}

/** Her real globe years, with two made-up years before them when the demo is on. */
export function demoGlobeYears(storage: Pick<Storage, 'getItem'>, real: readonly GlobeYear[]): GlobeYear[] | null {
  let on = false
  try {
    on = storage.getItem(GLOBES_DEMO_KEY) === '1'
  } catch {
    on = false
  }
  if (!on) return null
  const first = real[0]?.year ?? 2026
  const counts = [
    [64, 6, 2, 38, 4, 1, 52, 7, 2, 21, 3, 0],
    [45, 5, 1, 60, 10, 3, 33, 4, 1, 58, 8, 4],
  ]
  const fake = counts.map((c, k) => ({
    year: first - 2 + k,
    globes: GLOBE_SEASONS.map((s, i) => made(s, first - 2 + k, c[i * 3], c[i * 3 + 1], c[i * 3 + 2])) as Array<Globe | null>,
  }))
  return [...fake, ...real]
}
