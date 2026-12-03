import type { DartsPages } from './pages'
import type { Dog } from '../dog/store'
import { hasMet } from '../dog/store'
import { KM_A_DAY, walkOn } from '../dog/walks'
import { levelOf, paceOf } from '../dog/friendship'

/**
 * The World Cup with her dog (Hanna, 29 November 2026; built 3 December): when a World Cup window
 * (code `c`) runs and she has met her dog, the knock-out is a pairs event with the dog as her
 * partner. The team's score is her darts pages plus the dog's walk kilometres on the round's days
 * turned into points, boosted a little by their friendship level, so caring for the dog helps the
 * team. The opposing pairs bring a usual day's walk too. Worked out, never saved; the dog gets no
 * darts rewards. No dog set up: the World Cup is a normal knock-out.
 */

/** points for one kilometre the dog walks */
export const KM_POINTS = 2
/** a usual day's walk in points: what an opposing pair's partner brings each day */
export const USUAL_PARTNER_POINTS = KM_A_DAY * KM_POINTS
/** +5% on the team's score per friendship level above the first … */
export const BOOST_STEP = 0.05
/** … at most +25% */
export const BOOST_MAX = 0.25

/** The team's boost for a friendship level: 1.00 at level 1, +5% a level, at most 1.25. */
export const teamBoost = (level: number) => Math.round((1 + Math.min(BOOST_MAX, BOOST_STEP * Math.max(0, Math.floor(level) - 1))) * 100) / 100

/** Points for a walk in tenths of a km (whole points). */
export const walkPoints = (tenths: number) => Math.round((Math.max(0, tenths) / 10) * KM_POINTS)

/** Her partner in the World Cup: the dog's name (her own data, read at run time), its walk on a day and the boost. */
export interface Partner {
  name: string
  /** the dog's walk on a day, in tenths of a km */
  tenthsOn: (day: string) => number
  /** the team's boost from their friendship level */
  boost: number
}

/**
 * Her dog as her World Cup partner, or null when no dog is set up. The walk is the one she sees on
 * the dog's walk: her pages against her usual day, at the pace of their friendship.
 */
export function dogPartner(dog: Dog | undefined, rawByDay: DartsPages): Partner | null {
  if (!dog || !hasMet(dog)) return null
  const level = levelOf(dog.p)
  const pace = paceOf(level)
  return { name: dog.n!, tenthsOn: (day) => walkOn(rawByDay, day, pace), boost: teamBoost(level) }
}

/** The team's score: her pages and the dog's points, times the boost. */
export const teamScore = (pages: number, partnerPoints: number, boost: number) => Math.round((pages + partnerPoints) * boost)
