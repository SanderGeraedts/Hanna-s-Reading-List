import type { BlockId } from './dashboardLayout'
import { isDark } from './daylight'
import type { Season } from './garden/seasons'

/**
 * What of the light paper look (D-0149) needs a rule: which pastel a card has, and when it is
 * candlelight. The colours themselves are the tokens at the top of styles.css.
 */

/** Hanna's six pastels, one per kind of card. */
export type Tint = 'lilac' | 'peach' | 'mint' | 'pink' | 'blue' | 'butter'

/** The pastel of each kind of card (`data-tint`): its bar above the title, its bars, rings and washes. */
export const BLOCK_TINT: Record<BlockId, Tint> = {
  // reading now, and looking back on it
  readingtoday: 'lilac',
  yourweek: 'lilac',
  reading: 'lilac',
  calendar: 'lilac',
  series: 'lilac',
  pace: 'lilac',
  recent: 'lilac',
  myyear: 'lilac',
  wrapped: 'lilac',
  top: 'lilac',
  authors: 'lilac',
  tropes: 'lilac',
  covers: 'lilac',
  world: 'lilac',
  // what comes next
  upnext: 'peach',
  pile: 'peach',
  next: 'peach',
  pick: 'peach',
  newforyou: 'peach',
  again: 'peach',
  // goals and challenges
  monthgoal: 'mint',
  challenge: 'mint',
  bingo: 'mint',
  alphabet: 'mint',
  badges: 'mint',
  // waiting on her
  waiting: 'pink',
  lent: 'pink',
  // night and listening
  night: 'blue',
  podcasts: 'blue',
  treehouse: 'blue',
  // play and surprises
  todaysgames: 'butter',
  village: 'butter',
  celebration: 'butter',
  advent: 'butter',
  fact: 'butter',
  onthisday: 'butter',
  yourworld: 'butter',
  creatures: 'butter',
  garden: 'butter',
  bookshop: 'butter',
}

/** The greeting card has the season's pastel. */
export const SEASON_TINT: Record<Season, Tint> = { spring: 'mint', summer: 'butter', autumn: 'peach', winter: 'blue' }

/** `?preview=candle` or `?preview=cream` on the dev server; null: by the clock. */
export type CandlePreview = 'candle' | 'cream' | null

/**
 * Whether the pages in the paper look are lit by candlelight: from sunset to sunrise (Hanna, 28
 * December 2026), and all day while night mode is on (D-0085).
 */
export function candleOn(now: Date, nightMode: boolean, preview: CandlePreview = null): boolean {
  if (preview) return preview === 'candle'
  return nightMode || isDark(now)
}
