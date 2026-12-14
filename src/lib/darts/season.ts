import type { Book } from '../library'
import type { Darts } from './store'
import { dartsDays } from './store'
import { dartsFinishes, dartsPagesByDay, withSleepAndPodcast } from './pages'
import type { DartsFinish, DartsPages } from './pages'
import { play501 } from './game'
import { levelsOf } from './levels'
import type { Game } from './game'
import { dartsNight } from './nights'
import { decodeWindows, playTournaments } from './tournaments'
import type { EntryChoices, RankAt, TournamentResult, Window } from './tournaments'
import { addDaysIso } from './ical'
import { meritPoints, orderOfMerit } from './orderOfMerit'
import type { OrderOfMerit } from './orderOfMerit'
import { genreBoost, nightGenres } from './genreNight'
import { playersChampionship, seasonSpan } from './playersChampionship'
import { dogPartner } from './worldCup'
import type { Dog } from '../dog/store'
import type { PlayersChampionship, SeasonSpan } from './playersChampionship'

/**
 * Everything darts part 3 works out, in one place, from her books and darts settings: her darts
 * days, the 501 timeline with darts nights doubled, the tournaments and the Order of Merit. Pure;
 * the Darts tab, the dashboard line and the year in darts all read it, so they agree.
 *
 * The genre of the night (`genreNight.ts`) counts ×1.25 in 501 and the tournaments, on top of the
 * darts-night double; paces, Between legs and night badges read the pages as read.
 */
export interface Season {
  days: Set<string>
  windows: Window[]
  /** darts pages, darts nights doubled and the genre of the night ×1.25 (tournaments) */
  byDay: DartsPages
  /** darts pages as read (paces, Between legs, night badges) */
  rawByDay: DartsPages
  finishes: DartsFinish[]
  game: Game | null
  tournaments: TournamentResult[]
  merit: OrderOfMerit
  /** darts night → the genre of the night */
  genres: Map<string, string>
  /** the season-long Players Championship table; null before the kick-off */
  pc: PlayersChampionship | null
}

/**
 * `entries`: her "How many players?" choices on this device (`entries.ts`); left out, every
 * knock-out has 32 players and none is skipped.
 */
export function season(
  books: readonly Book[],
  d: Darts,
  today: string,
  extraWindows: readonly Window[] = [],
  entries: EntryChoices = {},
  /** days she repaired with a skip day: they count as read for a nine-darter (skip days) */
  repaired?: ReadonlySet<string>,
  /** her dog: her partner in the World Cup (`worldCup.ts`); left out, the World Cup is a normal knock-out */
  dog?: Dog,
  /** her podcast darts pages per day (`podcastPagesByDay`): they count in tournaments, never doubled */
  podcast?: Record<string, number>,
): Season {
  const days = dartsDays(d)
  const fromT = decodeWindows(d.t, days)
  const windows = [...fromT, ...extraWindows.filter((w) => !fromT.some((x) => x.code === w.code && x.start === w.start))]
  const night = dartsNight(days)
  const genres = nightGenres(books, [...days].filter((x) => x <= today))
  const boost = genreBoost(genres)
  const rawByDay = dartsPagesByDay(books)
  const gameByDay = dartsPagesByDay(books, { boost, sleep: true })
  // tournament games: sleep reads and podcasts count too, as they are (Hanna, 12 December 2026)
  const byDay = withSleepAndPodcast(dartsPagesByDay(books, { double: night, boost, sleep: true }), podcast)
  const finishes = dartsFinishes(books)
  const game = d.k && d.k <= today ? play501(gameByDay, finishes, { from: d.k, today, isDartsNight: night, repaired, seasonEnds: worldsEnds(windows), level: levelsOf(d) }) : null
  // seeding (`seeding.ts`): the Order of Merit the day before a window starts, from what had ended by then
  const rank: RankAt = (w, before) =>
    meritOf(
      game,
      before.filter((r) => r.window.end < w.start),
      addDaysIso(w.start, -1),
    ).rows.map((r) => r.player)
  // the harder opponents (T-0206): her pace with sleep reads and podcasts, as they are
  const hardPace = withSleepAndPodcast(dartsPagesByDay(books, { sleep: true }), podcast)
  const tournaments = playTournaments(windows, days, byDay, rawByDay, today, entries, rank, dogPartner(dog, rawByDay), hardPace)
  const merit = meritOf(game, tournaments, today)
  const pc = d.k && d.k <= today ? playersChampionship(days, windows, byDay, rawByDay, seasonSpan(windows, today, d.k), today) : null
  return { days, windows, byDay, rawByDay, finishes, game, tournaments, merit, genres, pc }
}

/**
 * The Order of Merit on `day`: everyone's tournament points (T-0205; `game`, the 501, no longer
 * counts): that day's year before 14 December 2026, and from then the last two years plus the
 * creatures' head start (T-0221, `meritPoints`).
 */
export function meritOf(_game: Game | null, tournaments: readonly TournamentResult[], day: string): OrderOfMerit {
  const { her, creatures } = meritPoints(tournaments, day)
  return orderOfMerit(her, creatures)
}

/** The Players Championship of a season span, as it stood at its end (or today, while it runs). */
export function pcOf(s: Pick<Season, 'days' | 'windows' | 'byDay' | 'rawByDay'>, span: SeasonSpan, today: string): PlayersChampionship {
  const at = span.end && span.end < today ? addDaysIso(span.end, 1) : today
  return playersChampionship(s.days, s.windows, s.byDay, s.rawByDay, span, at)
}

export interface YearInDarts {
  rows: Array<[string, string]>
}

/**
 * The darts page of the year wrap-up (T-0152 Design §8): legs won, 180s, best checkout, trophies
 * and the Order of Merit place, for a year the kick-off was in or before. Rows that are 0 are left
 * out, except legs won. Null before the kick-off.
 */
export function yearInDarts(books: readonly Book[], d: Darts, year: number, today: string, entries: EntryChoices = {}, dog?: Dog, podcast?: Record<string, number>): YearInDarts | null {
  if (!d.k || d.k.slice(0, 4) > String(year)) return null
  const y = String(year)
  const end = `${y}-12-31` < today ? `${y}-12-31` : today
  const s = season(books, d, end, [], entries, undefined, dog, podcast)
  const legs = (s.game?.legs ?? []).filter((l) => l.winner === 'her' && l.end?.startsWith(y))
  const big = (s.game?.legs ?? []).flatMap((l) => l.moments).filter((m) => m.kind === '180' && m.day.startsWith(y)).length
  const best = legs.filter((l) => l.checkout?.score !== undefined).sort((a, b) => b.checkout!.score! - a.checkout!.score!)[0]?.checkout
  const trophies =
    (s.game?.matches ?? []).filter((m) => m.winner === 'her' && m.end?.startsWith(y)).length +
    s.tournaments.filter((t) => t.champion && t.window.start.startsWith(y)).length
  const rows: Array<[string, string]> = [['Legs won', String(legs.length)]]
  if (big) rows.push(['180s', String(big)])
  if (best) rows.push(['Best checkout', `${best.score} · ${best.title}`])
  if (trophies) rows.push(['Trophies', String(trophies)])
  if (s.merit.points > 0) rows.push(['Order of Merit', `#${s.merit.place}`])
  // the World Cup she played in pairs with her dog (Hanna, 3 December): how far the two of them got
  for (const t of s.tournaments) {
    if (!t.ko?.pair || !t.window.start.startsWith(y)) continue
    const result = t.champion ? 'champions 🏆' : t.window.end < end ? (t.ko.names ?? [])[t.reached]?.toLowerCase() : 'still playing'
    if (result) rows.push([`World Cup with ${t.ko.pair.name}`, result])
  }
  return { rows }
}

/** The last day of every Worlds: each ends a darts season, and a Bookworm match still going (Hanna, 3 December 2026). */
export function worldsEnds(windows: readonly Window[]): Set<string> {
  return new Set(windows.filter((w) => w.code === 'w').map((w) => w.end))
}

/**
 * The darts highlights of one season (Hanna, 5 December 2026: the season story): legs won, 180s,
 * best checkout and trophies from `from` to `to`, and her Order of Merit place at the season's end.
 * Rows that are 0 are left out; null before the kick-off or with nothing to say.
 */
export function spanInDarts(books: readonly Book[], d: Darts, from: string, to: string, today: string, entries: EntryChoices = {}, dog?: Dog, podcast?: Record<string, number>): YearInDarts | null {
  if (!d.k || d.k > to) return null
  const end = to < today ? to : today
  const s = season(books, d, end, [], entries, undefined, dog, podcast)
  const inSpan = (day?: string) => !!day && day >= from && day <= end
  const legs = (s.game?.legs ?? []).filter((l) => l.winner === 'her' && inSpan(l.end))
  const big = (s.game?.legs ?? []).flatMap((l) => l.moments).filter((m) => m.kind === '180' && inSpan(m.day)).length
  const best = legs.filter((l) => l.checkout?.score !== undefined).sort((a, b) => b.checkout!.score! - a.checkout!.score!)[0]?.checkout
  const trophies = (s.game?.matches ?? []).filter((m) => m.winner === 'her' && inSpan(m.end)).length + s.tournaments.filter((t) => t.champion && inSpan(t.window.end)).length
  const rows: Array<[string, string]> = []
  if (legs.length) rows.push(['Legs won', String(legs.length)])
  if (big) rows.push(['180s', String(big)])
  if (best) rows.push(['Best checkout', `${best.score} · ${best.title}`])
  if (trophies) rows.push(['Trophies', String(trophies)])
  if (rows.length && s.merit.points > 0) rows.push(['Order of Merit', `#${s.merit.place}`])
  return rows.length ? { rows } : null
}
