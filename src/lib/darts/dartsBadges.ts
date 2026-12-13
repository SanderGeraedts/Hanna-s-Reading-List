import type { Badge } from '../badges'
import type { Book } from '../library'
import { fromPile } from '../pile'
import { sleepReadIds } from '../sleepSeries'
import type { Darts } from './store'
import type { Dog } from '../dog/store'
import { season } from './season'
import type { Season } from './season'
import type { EntryChoices } from './tournaments'
import { HER, TOURNAMENTS } from './tournaments'
import { PLAYER_COUNT } from './players'

/**
 * Darts badges inside the app's badges (Hanna, 29 November): worked out from her books and darts
 * settings like everything in darts, so nothing new is saved. "Top 16" also reads her best-ever
 * Order of Merit place (D-0117 `m`). No coins, no page bonus: badges only.
 */

export type DartsBadge = Omit<Badge, 'tier'>

/** the secret ones' riddles: a hint, never the answer */
export const DARTS_RIDDLES: Record<string, string> = {
  'darts-big-fish': 'Check out with a book so thick it barely fits on the oche.',
  'darts-bullseye': 'The last book of a series finds the very middle of the board.',
  'darts-worlds': 'Lift the biggest trophy of the darts year.',
}

const firstDay = (days: Array<string | undefined>) => days.filter((d): d is string => !!d).sort()[0]

/** The day a running count first reaches `goal`, and the count so far. */
function countTo(days: string[], goal: number): { earned: boolean; on?: string; done: number } {
  const sorted = [...days].sort()
  return sorted.length >= goal ? { earned: true, on: sorted[goal - 1], done: sorted.length } : { earned: false, done: sorted.length }
}

/**
 * Every darts badge, from a worked-out season (`season.ts`). Before the kick-off there are none
 * (darts isn't played yet, so its medals don't fill the grid).
 */
export function dartsBadgesFrom(s: Season, books: readonly Book[], d: Darts): DartsBadge[] {
  if (!s.game) return []
  const out: DartsBadge[] = []
  const add = (id: string, icon: string, name: string, how: string, r: { earned: boolean; on?: string; done?: number }, goal?: number, secret?: boolean) =>
    out.push({
      id,
      icon,
      name,
      how,
      earned: r.earned,
      ...(r.on && { on: r.on }),
      ...(goal && !r.earned && !secret && { progress: { done: Math.min(goal, r.done ?? 0), goal } }),
      ...(secret && { secret: true, riddle: DARTS_RIDDLES[id] }),
    })
  const once = (day: string | undefined) => (day ? { earned: true, on: day } : { earned: false })
  const game = s.game
  // wins in a match she chose easy don't count for badges (Hanna, 13 December 2026, T-0207); a 180 is her reading, so it does
  const legs = game.legs.filter((l) => game.matches[l.match - 1]?.level !== 'e')
  const moments = legs.flatMap((l) => l.moments)
  const momentDay = (kind: string) => firstDay(moments.filter((m) => m.kind === kind).map((m) => m.day))

  add('darts-first-leg', '🎯', 'First leg won', 'Win a leg of 501', once(firstDay(legs.filter((l) => l.winner === 'her').map((l) => l.end))))
  add('darts-first-180', '💯', 'First 180', 'Read three times your usual day on one day', once(firstDay(game.legs.flatMap((l) => l.moments).filter((m) => m.kind === '180').map((m) => m.day))))
  add('darts-nine-darter', '✨', 'Nine-darter', 'Win a leg within 9 days, reading every one of them', once(momentDay('nine-darter')))

  // every regular rival beaten at least once, in any tournament or Players Championship night
  const beaten = new Map<number, string>()
  const beat = (p: number, day: string | undefined) => {
    if (p < 0 || p >= PLAYER_COUNT || !day) return
    const was = beaten.get(p)
    if (!was || day < was) beaten.set(p, day)
  }
  for (const t of s.tournaments) {
    for (const { round, game } of t.ko?.path ?? []) if (game.winner === HER) beat(game.a === HER ? game.b : game.a, t.ko!.roundDays[round]?.at(-1))
    for (const { night, game } of t.pl?.her ?? []) if (game.winner === HER) beat(game.a === HER ? game.b : game.a, night)
    for (const game of t.pl?.final ?? []) if (game.winner === HER) beat(game.a === HER ? game.b : game.a, t.pl!.finalNight ?? undefined)
  }
  for (const g of s.pc?.her ?? []) if (g.won) beat(g.opponent, g.night)
  add('darts-every-rival', '🤝', 'Beat every rival once', `Beat each of the ${PLAYER_COUNT} rivals at least once`, countTo([...beaten.values()], PLAYER_COUNT), PLAYER_COUNT)

  // a title in every tournament
  const titles = new Map<string, string>()
  for (const t of s.tournaments)
    if (t.champion) {
      const day = t.ko?.roundDays.at(-1)?.at(-1) ?? t.pl?.finalNight ?? t.window.end
      const was = titles.get(t.window.code)
      if (!was || day < was) titles.set(t.window.code, day)
    }
  add('darts-every-title', '🏆', 'A title in every tournament', `Win each of the ${TOURNAMENTS.length} tournaments once`, countTo([...titles.values()], TOURNAMENTS.length), TOURNAMENTS.length)

  // top 16 in the Order of Merit, now or ever
  const best = Math.min(d.m ?? 999, s.merit.points > 0 ? s.merit.place : 999)
  add('darts-top-16', '📈', 'Top 16 in the Order of Merit', 'Reach the top 16 of the Order of Merit', { earned: best <= 16 })

  // pile books cleared during tournaments: a book from the pile finished while a window ran
  const sleep = sleepReadIds(books as Book[])
  const played = s.tournaments.map((t) => t.window)
  const cleared: string[] = []
  for (const b of books) {
    if (b.wish || sleep.has(b.id)) continue
    const day = [...(b.finished ?? [])].sort().find((f) => fromPile(b, f) && played.some((w) => w.start <= f && f <= w.end))
    if (day) cleared.push(day)
  }
  add('darts-pile-10', '🧹', 'Pile clearer', 'Clear 10 pile books during tournaments', countTo(cleared, 10), 10)

  // secret ones
  add('darts-big-fish', '🐟', 'Big fish', 'Check out a leg with a book of 170 pages or more', once(momentDay('big-fish')), undefined, true)
  add('darts-bullseye', '🔴', 'Bullseye finish', 'Check out a leg with the last book of a series', once(momentDay('bullseye')), undefined, true)
  const worlds = s.tournaments.find((t) => t.window.code === 'w' && t.champion)
  add('darts-worlds', '🌍', 'World champion', 'Win the World Championship', once(worlds ? (worlds.ko?.roundDays.at(-1)?.at(-1) ?? worlds.window.end) : undefined), undefined, true)
  return out
}

/** The darts badges for her books and darts settings on `today` (none before the kick-off). */
export function dartsBadges(
  books: readonly Book[],
  d: Darts | undefined,
  today: string,
  entries: EntryChoices = {},
  repaired?: ReadonlySet<string>,
  /** her dog, her World Cup partner */
  dog?: Dog,
  /** her podcast darts pages per day: they count in tournaments */
  podcast?: Record<string, number>,
): DartsBadge[] {
  if (!d?.k || d.k > today) return []
  return dartsBadgesFrom(season(books, d, today, [], entries, repaired, dog, podcast), books, d)
}
