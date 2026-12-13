import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { dartsFinishes, dartsPagesByDay, nextQuarter, withPodcastPages } from '#/lib/darts/pages'
import { podcastPagesByDay } from '#/lib/podcasts/listening'
import type { DartsFinish, DartsPages } from '#/lib/darts/pages'
import { play501 } from '#/lib/darts/game'
import type { Game } from '#/lib/darts/game'
import { cleanDarts, dartsDays } from '#/lib/darts/store'
import { dartsNight } from '#/lib/darts/nights'
import { genreBoost, nightGenres } from '#/lib/darts/genreNight'
import type { Darts } from '#/lib/darts/store'
import type { Extras } from '#/lib/extras'
import type { Dog } from '#/lib/dog/store'
import { useOwnChallenges } from '../OwnChallenges'
import { repairedDaySet } from '#/lib/repair'
import { worldsEnds } from '#/lib/darts/season'
import { decodeWindows } from '#/lib/darts/tournaments'
import { canChoose, levelOf, levelsOf, withLevels } from '#/lib/darts/levels'
import type { Level } from '#/lib/darts/levels'
import { useMatchLevels } from './useMatchLevels'

export interface DartsState {
  /** her darts settings (D-0117); `{}` before anything is saved */
  darts: Darts
  /** saves the darts key in the extras entry; false when the device is offline (nothing saved) */
  save: (next: Darts) => boolean
  /** the last save hasn't reached the server at Sander's home */
  notSent: boolean
  byDay: DartsPages
  finishes: DartsFinish[]
  /** the 501 timeline; null before the kick-off */
  game: Game | null
  today: string
  /** her dog (read only): her partner in the World Cup (`worldCup.ts`); left out before she meets it */
  dog?: Dog
  /** her podcast darts pages per day (5 per 15 minutes): they count in 501 and in tournaments */
  podcast?: Record<string, number>
  /** her next quarter mark to check out with (Hanna, 4 December 2026), while she is on a finish */
  next?: ReturnType<typeof nextQuarter>
  /** easy, normal or hard for the match being played (T-0207); left out before the kick-off */
  matchLevel?: MatchLevelNow
}

export interface MatchLevelNow {
  match: number
  /** her answer; left out: not answered (normal) */
  level?: Level
  /** the match's first day: she may still choose or change */
  open: boolean
  choose: (level: Level) => void
}

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false

/**
 * Darts for a view (T-0150): her settings from the extras entry, her darts pages and finishes,
 * and the 501 timeline from the kick-off day to today. Parts 2 and 3 read the same state.
 */
export function useDarts(accountId: string | null, books: Book[], today = localDay()): DartsState {
  const [, , notSent, extras, saveExtras] = useOwnChallenges(accountId)
  return useDartsFrom({ accountId, signedIn: !!accountId, notSent, extras, saveExtras }, books, today)
}

/** The same, from a view that already holds her extras (the dashboard), so nothing is loaded twice. */
export function useDartsFrom(
  {
    accountId,
    signedIn,
    notSent,
    extras,
    saveExtras,
  }: { accountId: string | null; signedIn: boolean; notSent: boolean; extras: Extras; saveExtras: (x: Extras) => void },
  books: Book[],
  today = localDay(),
): DartsState {
  // her easy / normal / hard per match (T-0207), laid on in memory so every view plays the same match
  const levels = useMatchLevels(accountId)
  const darts = useMemo(() => withLevels(extras.darts ?? {}, levels.levels), [extras, levels.levels])
  const byDay = useMemo(() => dartsPagesByDay(books), [books])
  const finishes = useMemo(() => dartsFinishes(books), [books])
  // darts nights (T-0152, D-0118 §4): a darts day's pages count double in 501
  const days = useMemo(() => dartsDays(darts), [darts])
  const nights = useMemo(() => dartsNight(days), [days])
  // repaired days (skip days) count as read for a nine-darter
  const repaired = useMemo(() => repairedDaySet(extras.repaired), [extras.repaired])
  const podcast = useMemo(() => podcastPagesByDay(extras.listen), [extras.listen])
  // the genre of the night counts ×1.25 in 501, on top of the double (as in `season`)
  const gameByDay = useMemo(() => {
    const genres = nightGenres(books, [...days].filter((d) => d <= today))
    // podcast listening counts in 501 too (Hanna, 5 December 2026)
    return withPodcastPages(dartsPagesByDay(books, { ...(genres.size && { boost: genreBoost(genres) }), sleep: true }), podcast)
  }, [books, days, today, byDay, podcast])
  const game = useMemo(
    () =>
      darts.k && darts.k <= today
        ? play501(gameByDay, finishes, { from: darts.k, today, isDartsNight: nights, repaired, seasonEnds: worldsEnds(decodeWindows(darts.t, days)), level: levelsOf({ x: darts.x }) })
        : null,
    [gameByDay, finishes, darts.k, today, nights, repaired, darts.t, days, darts.x],
  )
  const save = (next: Darts) => {
    if (signedIn && !online()) return false
    const clean = cleanDarts(next)
    const x = { ...extras }
    if (clean) x.darts = clean
    else delete x.darts
    saveExtras(x)
    return true
  }
  const onFinish = !!game && game.current.start <= today && game.current.herLeft <= 0 && !game.current.winner
  const next = useMemo(() => (onFinish ? nextQuarter(books) : null), [onFinish, books])
  const last = game?.matches.at(-1)
  const choose = levels.choose
  const matchLevel = useMemo((): MatchLevelNow | undefined => {
    if (!last || last.start > today) return undefined
    const level = levelOf(darts.x, last.number)
    return {
      match: last.number,
      ...(level && { level }),
      open: canChoose(last.start, today),
      choose: (l: Level) => choose(last.number, last.start, l, today),
    }
  }, [last, today, darts.x, choose])
  return { darts, save, notSent, byDay, finishes, game, today, dog: extras.dog, podcast, next, ...(matchLevel && { matchLevel }) }
}
