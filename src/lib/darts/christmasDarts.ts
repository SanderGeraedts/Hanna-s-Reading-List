/**
 * Christmas in darts (Hanna, 12 December 2026, T-0203), every year, only the look:
 * - 20–26 December the creature players and the Bookworm wear a small Christmas hat;
 * - 24–26 December a "Christmas break 🎄" sign on the tournament card. Only a sign: no game, day or
 *   score changes (the running Worlds must not shift).
 * `?preview=christmas-darts` on the dev server shows both today.
 */

/** the dev preview's name (`devPreview.ts`) */
export const CHRISTMAS_DARTS_PREVIEW = 'christmas-darts'

export const HATS_FROM = '12-20'
export const HATS_TO = '12-26'
export const BREAK_FROM = '12-24'
export const BREAK_TO = '12-26'

export interface ChristmasDarts {
  /** the creature players and the Bookworm wear a Christmas hat */
  hats: boolean
  /** the "Christmas break 🎄" sign on the tournament card */
  breakSign: boolean
}

const between = (day: string, from: string, to: string) => {
  const md = day.slice(5, 10)
  return md >= from && md <= to
}

/** Christmas in darts on `day` (yyyy-mm-dd); `preview` shows it all. */
export function christmasDarts(day: string, preview = false): ChristmasDarts {
  if (preview) return { hats: true, breakSign: true }
  return { hats: between(day, HATS_FROM, HATS_TO), breakSign: between(day, BREAK_FROM, BREAK_TO) }
}

/** On the dev server only: `?preview=christmas-darts` is on in this browser. */
export const christmasDartsPreview = (): boolean =>
  !!import.meta.env.DEV && typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).__hrlDevPreview === CHRISTMAS_DARTS_PREVIEW
