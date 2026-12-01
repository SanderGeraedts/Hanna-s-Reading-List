import type { Darts } from './store'
import { dartsDays } from './store'
import { tournamentOf } from './tournaments'
import { savedWindows } from './tournamentRewards'
import { DECEMBER_FROM_HOUR } from './look'
import { NIGHT_FROM_HOUR } from './nights'

/**
 * The room on a darts day (Hanna, 29 November, T-0153): the fireplace steps aside for the darts
 * corner, the trophy cabinet takes its spot, the lit scoreboard hangs under the board, and a sign
 * under the board names the tournament. In December the Christmas room keeps the fireplace until
 * 14:00 (D-0119 §3), as the darts look does. Worked out from her darts days and the clock.
 */

const dayOf = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

/** Whether the darts corner takes the fireplace's place now. */
export function dartsDayRoomOn(d: Darts, now: Date, christmasOn: boolean): boolean {
  if (!d.k || !dartsDays(d).has(dayOf(now))) return false
  if (christmasOn && now.getMonth() === 11) return now.getHours() >= DECEMBER_FROM_HOUR
  return true
}

/**
 * The sign under the board: the tournament running today ("World Championship", "Premier League ·
 * Night 6"), else "Darts night" from 18:00, else nothing.
 */
export function dartsDaySign(d: Darts, now: Date): string | null {
  const day = dayOf(now)
  // when two run at once (a knock-out weekend in the league's season), the one that started last
  const w = savedWindows(d)
    .filter((x) => x.start <= day && day <= x.end)
    .sort((a, b) => b.start.localeCompare(a.start))[0]
  if (w) {
    const t = tournamentOf(w.code)
    if (t?.format === 'pl') {
      // the league's nights are its darts days so far
      const night = [...dartsDays(d)].filter((x) => x >= w.start && x <= day).length
      return night > 0 ? `${t.full} · Night ${night}` : t.full
    }
    if (t) return t.full
  }
  return now.getHours() >= NIGHT_FROM_HOUR ? 'Darts night' : null
}
