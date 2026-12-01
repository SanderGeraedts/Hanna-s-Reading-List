import type { CabinetTrophy } from './part2'
import type { TournamentResult, Window } from './tournaments'
import { decodeWindows, runningOn } from './tournaments'
import type { Darts } from './store'
import { dartsDays } from './store'

/**
 * Part 3's hooks into part 2 (T-0152 Design §5, D-0119 §2): a tournament win earns that
 * tournament's winner flights and a shape in the trophy cabinet, and while a window runs the darts
 * look is on by itself. Nothing is saved: all of it is worked out from the windows and her pages.
 */

/** the winner flights part 2 knows (`rewards.ts`), by tournament code */
export const FLIGHT_OF: Readonly<Record<string, string>> = { w: 'worlds', p: 'premier', m: 'matchplay' }

/** The tournaments she won, as part 2's `tournamentWins`. */
export const tournamentWins = (results: readonly TournamentResult[]): string[] => [
  ...new Set(results.filter((r) => r.champion && FLIGHT_OF[r.window.code]).map((r) => FLIGHT_OF[r.window.code])),
]

/** A cabinet shape per tournament she won, newest first. */
export function tournamentTrophies(results: readonly TournamentResult[]): CabinetTrophy[] {
  return results
    .filter((r) => r.champion)
    .map((r) => ({ shelf: 'tournament' as const, id: `t-${r.window.code}-${r.window.start}`, match: 0, her: 1, worm: 0, start: r.window.start, end: r.window.end }))
    .reverse()
}

/** The windows her settings hold. */
export const savedWindows = (d: Darts): Window[] => decodeWindows(d.t, dartsDays(d))

/** A tournament window runs on `day` (the darts look's automatic start). */
export const tournamentRunning = (d: Darts, day: string) => !!runningOn(savedWindows(d), day)
