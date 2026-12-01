/**
 * The darts look (D-0119): flight bookmarks, dartboard medals and trophies in
 * the book nooks. This is the one function that answers "is the darts look on
 * now?"; nothing else decides it.
 *
 * 1. December, with the Christmas look on: only on darts days, from 14:00
 *    local time, whatever the switch says (§3).
 * 2. Otherwise on while one of her tournament windows runs (part 3, §2).
 * 3. Otherwise her switch (`l`, off by default).
 */

export interface LookInput {
  /** her switch (D-0117 `l`) */
  switchOn: boolean
  now: Date
  /** is this local day (yyyy-mm-dd) a darts day? (from `d`; none before part 3) */
  isDartsDay?: (day: string) => boolean
  /** the Christmas look (D-0113) is on */
  christmasOn?: boolean
  /** a tournament window runs today (part 3) */
  tournament?: boolean
}

export const DECEMBER_FROM_HOUR = 14

const localDayOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function dartsLookOn({ switchOn, now, isDartsDay, christmasOn, tournament }: LookInput): boolean {
  if (christmasOn && now.getMonth() === 11) {
    return !!isDartsDay?.(localDayOf(now)) && now.getHours() >= DECEMBER_FROM_HOUR
  }
  if (tournament) return true
  return switchOn
}

/** The muted line under the switch, only when it applies. */
export const lookNote = (now: Date, christmasOn: boolean | undefined) =>
  christmasOn && now.getMonth() === 11 ? 'December: darts days from 14:00' : null

/** Which ring of the dartboard medal lights up: read once, twice, three times or more (D-0119 §1). */
export const dartsMedalRing = (reads: number): 'outer' | 'inner' | 'bull' => (reads >= 3 ? 'bull' : reads === 2 ? 'inner' : 'outer')
