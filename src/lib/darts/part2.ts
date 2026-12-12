import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { seriesGroups } from '../series'
import { usualReadingDay } from './pages'
import type { DartsPages } from './pages'
import type { Game } from './game'
import type { Darts } from './store'
import { dartboard } from './board'
import type { Board } from './board'
import { aroundTheClock, clockFinishes } from './aroundTheClock'
import type { Clock } from './aroundTheClock'
import { dartsPack } from './pack'
import type { PackChallenge } from './pack'
import type { DartsRecord } from './rewards'
import { checkoutRate } from './history'
import { oneEightyBooks } from './arrange'
import type { DartsShelfInfo } from './arrange'

/**
 * Darts part 2 worked out from part 1's state (T-0151): the board, around the
 * clock, the pack, the record for flights, the shelf groups and the
 * trophies. Pure; nothing here is saved (D-0116).
 */

export const pagesOn = (byDay: DartsPages) => (day: string) => byDay[day]?.pages ?? 0
export const usualOn = (byDay: DartsPages) => (day: string) => usualReadingDay(byDay, day)

/** Her record for flights and barrels, from the 501 timeline. An easy match she won doesn't count (T-0207). */
export function dartsRecord(game: Game | null): DartsRecord {
  const legs = game?.legs ?? []
  const won = legs.filter((l) => l.winner === 'her')
  const matchesWon = (game?.matches ?? []).filter((m) => m.winner === 'her' && m.level !== 'e')
  const hardWins = matchesWon.filter((m) => m.level === 'h').length
  return {
    legsWon: won.length,
    matchesWon: matchesWon.length,
    ...(hardWins && { hardWins }),
    had180: legs.some((l) => l.moments.some((m) => m.kind === '180')),
    // like the Nine-darter badge, not in an easy match
    nineDarter: won.some((l) => l.moments.some((m) => m.kind === 'nine-darter') && game?.matches[l.match - 1]?.level !== 'e'),
    checkout: (({ won, of }) => ({ won, of }))(checkoutRate(game)),
  }
}

/** Her won legs as the pack needs them: the day and the checkout book's pages. */
export const dartsCheckouts = (game: Game | null) =>
  (game?.legs ?? []).filter((l) => l.winner === 'her' && l.end && l.checkout).map((l) => ({ day: l.end!, pages: l.checkout!.quarter ? 0 : l.checkout!.pages }))

/** What Arrange by darts needs to know about each book. */
export function shelfInfo(game: Game | null, byDay: DartsPages, books: readonly Book[], from: string | undefined): DartsShelfInfo {
  const won = (game?.legs ?? []).filter((l) => l.winner === 'her' && l.checkout)
  const days180 = (game?.legs ?? []).flatMap((l) => l.moments.filter((m) => m.kind === '180').map((m) => m.day))
  const scored = new Set<string>()
  if (from) for (const [day, d] of Object.entries(byDay)) if (day >= from) for (const [id, p] of Object.entries(d.books)) if (p > 0) scored.add(id)
  return {
    bullseye: new Set(won.filter((l) => l.moments.some((m) => m.kind === 'bullseye')).map((l) => l.checkout!.bookId)),
    checkout: new Set(won.map((l) => l.checkout!.bookId)),
    bookOfTheMatch: new Set((game?.matches ?? []).flatMap((m) => (m.bookOfMatch ? [m.bookOfMatch.bookId] : []))),
    oneEighty: oneEightyBooks(books, days180, (b, day) => byDay[day]?.books[b.id] ?? 0),
    tournament: new Set(),
    scored,
  }
}

export interface CabinetTrophy {
  shelf: 'match' | 'tournament' | 'bookworm'
  id: string
  match: number
  her: number
  worm: number
  start: string
  end: string
  bookId?: string
}

/** The trophy cabinet: her match trophies, then The Bookworm's, newest first. */
export function cabinetTrophies(game: Game | null): CabinetTrophy[] {
  const done = (game?.matches ?? []).filter((m) => m.winner && m.end).reverse()
  return done.map((m) => ({
    shelf: m.winner === 'her' ? 'match' : 'bookworm',
    id: `m${m.number}`,
    match: m.number,
    her: m.her,
    worm: m.worm,
    start: m.start,
    end: m.end!,
    bookId: m.bookOfMatch?.bookId,
  }))
}

/**
 * A "Perfect board" trophy for every board of the year she filled (all 62 rings, Hanna,
 * 29 November), newest first, on the cabinet's big-cup shelf: `pb-<year>-<board>`.
 */
export function perfectBoardTrophies(board: Pick<Board, 'year' | 'perfect'>): CabinetTrophy[] {
  return board.perfect
    .map((end, i) => ({ shelf: 'tournament' as const, id: `pb-${board.year}-${i + 1}`, match: 0, her: 1, worm: 0, start: i === 0 ? `${board.year}-01-01` : board.perfect[i - 1], end }))
    .reverse()
}

/** Names for the nook trophies, newest first: her matches, then her big fish. */
export function nookTrophyNames(game: Game | null): string[] {
  const matches = cabinetTrophies(game)
    .filter((t) => t.shelf === 'match')
    .map((t) => `Match ${t.match}`)
  const fish = (game?.legs ?? []).filter((l) => l.winner === 'her' && l.moments.some((m) => m.kind === 'big-fish')).length
  return [...matches, ...Array.from({ length: Math.min(fish, 3) }, () => 'Big fish')]
}

export interface Part2 {
  sleep: Set<string>
  board: Board
  clock: Clock
  pack: PackChallenge[]
  record: DartsRecord
}

export function part2(books: Book[], darts: Darts, byDay: DartsPages, game: Game | null, today: string): Part2 {
  const from = darts.k ?? today
  const year = Number(today.slice(0, 4))
  const sleep = sleepReadIds(books)
  const groups = seriesGroups(books)
  const pages = pagesOn(byDay)
  const usual = usualOn(byDay)
  return {
    sleep,
    board: dartboard(books, year, darts.b, sleep, today),
    clock: aroundTheClock(clockFinishes(books, sleep, (b) => !!groups.get(b.id)?.key, from)),
    pack: dartsPack({ books, sleep, year, from, upTo: today, pagesOn: pages, usualOn: usual, checkouts: dartsCheckouts(game) }),
    record: dartsRecord(game),
  }
}
