/**
 * Big moments (D-0116 §6): worked out per day or per leg by the 501 engine (`game.ts`), counted
 * in the stats and called by the caller.
 */

export type DayMoment = '180' | 'ton-forty' | 'ton'
export type LegMoment = 'nine-darter' | 'big-fish' | 'bullseye'
export type Moment = DayMoment | LegMoment | 'whitewash'

export const MOMENT_LABEL: Record<Moment, string> = {
  '180': '180',
  'ton-forty': 'Ton-forty',
  ton: 'Ton',
  'nine-darter': 'Nine-darter',
  'big-fish': 'Big fish',
  bullseye: 'Bullseye finish',
  whitewash: 'Whitewash',
}

/** a checkout book this long or longer is the big fish */
export const BIG_FISH = 170
/** a leg won within this many days, reading on every one of them, is a nine-darter */
export const NINE = 9

/**
 * A day's moment from her darts pages against her usual reading day: 180 at 3 × or more,
 * Ton-forty at 2⅓ ×, Ton at 1⅔ ×; only the highest one.
 */
export function dayMoment(pages: number, usual: number): DayMoment | null {
  if (!(pages > 0) || !(usual > 0)) return null
  // a tiny margin, so exactly 3 × (100 pages on a 33.33 day) still counts
  const r = pages / usual + 1e-9
  if (r >= 3) return '180'
  if (r >= 7 / 3) return 'ton-forty'
  if (r >= 5 / 3) return 'ton'
  return null
}

/** The moments of a leg she won. */
export function legMoments(leg: {
  days: number
  readingDays: number
  checkoutPages: number
  lastOfSeries: boolean
  /** from 30 November 2026's rules (`RULES_FROM` in game.ts): a nine-darter is a leg won within 3 reading days */
  newRules?: boolean
  realReadingDays?: number
}): LegMoment[] {
  const out: LegMoment[] = []
  if (leg.newRules ? (leg.realReadingDays ?? leg.readingDays) <= 3 : leg.days <= NINE && leg.readingDays === leg.days) out.push('nine-darter')
  if (leg.checkoutPages >= BIG_FISH) out.push('big-fish')
  if (leg.lastOfSeries) out.push('bullseye')
  return out
}
