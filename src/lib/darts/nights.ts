import type { DartsPages } from './pages'
import { addDaysIso } from './ical'

/**
 * Darts days and darts nights (D-0118 §4, T-0152 Design §2 and §4). On a darts day her pages count
 * double in 501 and the tournaments (all day); the room's darts-night look is on from 18:00 to
 * midnight; "Between legs" asks for 10 pages that day, and each darts day that got them is a night
 * badge, counted on the Darts tab only (not in the dashboard's badges).
 */

export const NIGHT_FROM_HOUR = 18
export const BETWEEN_LEGS = 10

/** The darts-night double for 501 and the tournaments. */
export const dartsNight = (days: ReadonlySet<string>) => (day: string) => days.has(day)

/** The room's darts-night look: a darts day, from 18:00 to midnight (local time). */
export function nightRoomOn(days: ReadonlySet<string>, now: Date): boolean {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return days.has(day) && now.getHours() >= NIGHT_FROM_HOUR
}

/** Between legs today: her darts pages (never doubled) against the goal of 10. */
export function betweenLegs(byDay: DartsPages, day: string): { pages: number; done: boolean } {
  const pages = Math.floor(byDay[day]?.pages ?? 0)
  return { pages, done: pages >= BETWEEN_LEGS }
}

/** Night badges: darts days up to today on which she read 10 pages or more. */
export function nightBadges(byDay: DartsPages, days: ReadonlySet<string>, today: string): number {
  let n = 0
  for (const d of days) if (d <= today && (byDay[d]?.pages ?? 0) >= BETWEEN_LEGS) n++
  return n
}

/** Monday to Sunday of the week `day` is in. */
export function weekOf(day: string): string[] {
  const wd = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7
  const monday = addDaysIso(day, -wd)
  return Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i))
}

/**
 * The "Darts this week?" card (D-0118 §4): only in a week with no calendar days, and only until
 * she has ticked a day or said "No darts this week".
 */
export function showWeekCard(today: string, calendarDays: ReadonlySet<string>, dartsDays: ReadonlySet<string>, answeredNone: boolean): boolean {
  if (answeredNone) return false
  const week = weekOf(today)
  return !week.some((d) => calendarDays.has(d) || dartsDays.has(d))
}

/** The week has calendar days, so the calendar decides and no ticks are asked for. */
export const weekFromCalendar = (today: string, calendarDays: ReadonlySet<string>) => weekOf(today).some((d) => calendarDays.has(d))

type ScoreLeg = { match: number; set: number; start: string; herLeft: number; wormLeft: number }
type ScoreSet = { her: number; worm: number }

/** The room's scoreboard: pages left, sets in the match and legs in the set, for both sides. */
export interface RoomScore {
  nick: string
  her: number
  worm: string
  theirs: number
  /** sets won in the match: hers, then her opponent's */
  sets: [number, number]
  /** legs won in the set being played: hers, then her opponent's */
  legs: [number, number]
  /** the darts-night look (a darts day from 18:00): the oche mat and the soft light come only then */
  night: boolean
}

/**
 * The room's scoreboard (T-0152 Design §4; every day from 3 December 2026, Hanna: "the darts-night
 * scoreboard in the room every day"), or null before the kick-off: her pages left and her opponent's
 * in the leg being played, with the sets and legs for both. When a leg was won today and the next
 * starts tomorrow (legs won before SAME_DAY_FROM), the leg that ended today; from SAME_DAY_FROM the
 * next leg starts today, so it shows the new leg.
 */
export function dartsNightRoom(
  game: { current: ScoreLeg; legs: ReadonlyArray<ScoreLeg>; matches: ReadonlyArray<{ her: number; worm: number; sets: ReadonlyArray<ScoreSet> }> } | null,
  days: ReadonlySet<string>,
  now: Date,
  names: { nick: string; worm: string },
): RoomScore | null {
  if (!game) return null
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const leg = game.current.start <= today ? game.current : game.legs.filter((l) => l.start <= today).at(-1)
  if (!leg) return null
  const match = game.matches[leg.match - 1]
  const set = match?.sets[leg.set - 1]
  return {
    nick: names.nick,
    her: Math.max(0, Math.round(leg.herLeft)),
    worm: names.worm,
    theirs: Math.max(0, Math.round(leg.wormLeft)),
    sets: [match?.her ?? 0, match?.worm ?? 0],
    legs: [set?.her ?? 0, set?.worm ?? 0],
    night: nightRoomOn(days, now),
  }
}
