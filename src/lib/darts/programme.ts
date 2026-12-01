import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { checkoutOfTheDay } from './checkout'
import type { PlayersChampionship } from './playersChampionship'
import type { TournamentResult } from './tournaments'
import { HER } from './tournaments'

/**
 * The match programme (Hanna, 29 November): one card on the Darts tab on a darts day, like the
 * programme you buy at the door. Tonight's tournament and round, her opponent, the genre of the
 * night with its pile book, her walk-on book (the one she is reading now) and the checkout of the
 * day. All worked out from what the season already knows; nothing is saved.
 */

export interface Programme {
  /** "World Matchplay", "Premier League", "Players Championship" */
  tournament: string
  /** "Quarter-final", "League night 3", "Night 5"; "Out in the last 16" when she is out */
  round: string
  /** her opponent tonight; null when she is out or the draw isn't known */
  opponent: number | null
  genre: string | null
  /** her walk-on book: the book she is reading now */
  walkOn: Book | null
  /** tonight's checkout of the day */
  checkout: number
}

/**
 * Her walk-on book: of the books she is reading now (not sleep reads), the one she read most
 * recently; null when she is reading none.
 */
export function walkOnBook(books: readonly Book[]): Book | null {
  const sleep = sleepReadIds(books as Book[])
  const last = (b: Book) => [...Object.keys(b.readingLog ?? {}), ...(b.started ?? [])].sort().at(-1) ?? ''
  return (
    books
      .filter((b) => b.status === 'reading' && !sleep.has(b.id))
      .sort((a, b) => last(b).localeCompare(last(a)) || a.id.localeCompare(b.id))[0] ?? null
  )
}

interface SeasonBits {
  days: ReadonlySet<string>
  tournaments: readonly TournamentResult[]
  pc: PlayersChampionship | null
  genres: ReadonlyMap<string, string>
}

/** Tonight's tournament, round and opponent: a running tournament first, else a Players Championship night. */
function tonight(s: SeasonBits, today: string): Pick<Programme, 'tournament' | 'round' | 'opponent'> | null {
  for (const r of s.tournaments) {
    if (r.window.start > today || today > r.window.end) continue
    if (r.ko) {
      const ko = r.ko
      const rd = ko.roundDays.findIndex((d) => d.includes(today))
      if (rd < 0) continue
      const mine = ko.path.find((p) => p.round === rd)
      if (!mine) {
        if (ko.out) return { tournament: r.tournament.full, round: `Out in the ${ko.names[ko.reached].toLowerCase()}`, opponent: null }
        continue
      }
      return { tournament: r.tournament.full, round: ko.names[rd], opponent: mine.game.a === HER ? mine.game.b : mine.game.a }
    }
    const pl = r.pl
    if (!pl) continue
    const i = pl.her.findIndex((h) => h.night === today)
    if (i >= 0) {
      const g = pl.her[i].game
      return { tournament: r.tournament.full, round: `League night ${i + 1}`, opponent: g.a === HER ? g.b : g.a }
    }
    if (pl.finalNight === today && pl.final) {
      const g = pl.final.find((x) => x.a === HER || x.b === HER)
      return { tournament: r.tournament.full, round: 'Final night', opponent: g ? (g.a === HER ? g.b : g.a) : null }
    }
  }
  const pcIndex = s.pc?.nights.indexOf(today) ?? -1
  const game = s.pc?.her.find((g) => g.night === today)
  if (s.pc && game) return { tournament: 'Players Championship', round: `Night ${pcIndex + 1}`, opponent: game.opponent }
  return null
}

/** The programme for `today`, or null when it isn't a darts day. */
export function matchProgramme(s: SeasonBits, books: readonly Book[], today: string): Programme | null {
  if (!s.days.has(today)) return null
  const t = tonight(s, today) ?? { tournament: 'Darts night', round: 'Practice night', opponent: null }
  return { ...t, genre: s.genres.get(today) ?? null, walkOn: walkOnBook(books), checkout: checkoutOfTheDay(today).score }
}
