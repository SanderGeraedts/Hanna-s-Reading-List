import { PLAYER_COUNT, creatureName } from './players'
import type { Game, TournamentResult, Window } from './tournaments'
import { HER, tournamentOf } from './tournaments'
import { tournamentPoints } from './orderOfMerit'

/**
 * Recurring rivals (Hanna, 29 November): the 63 creature players come back every tournament, each
 * with a darts nickname of their own ("The Spiky Hedgehog"), the same on every device and every
 * year. Made up; never real players' names. Tournaments she doesn't win are won by a rival (the
 * bracket plays out); those titles show on the rival's profile and count in the Order of Merit.
 * Everything here is worked out from the tournaments; nothing is saved.
 */

/** Three nicknames per animal: the first, second and third player with that animal. */
const NICKNAMES: Record<string, readonly [string, string, string]> = {
  Hedgehog: ['Spiky', 'Prickly', 'Rolling'],
  Frog: ['Leaping', 'Bouncing', 'Croaking'],
  Fox: ['Sly', 'Silver', 'Flash'],
  Badger: ['Steady', 'Stripy', 'Midnight'],
  Rabbit: ['Quick', 'Thumping', 'Fluffy'],
  Owl: ['Wise', 'Night', 'Hooting'],
  Otter: ['Lucky', 'Slippery', 'Splashing'],
  Mole: ['Digging', 'Velvet', 'Tunnel'],
  Squirrel: ['Nutty', 'Bushy', 'Acrobatic'],
  Mouse: ['Mighty', 'Tiny', 'Squeaky'],
  Duck: ['Dabbling', 'Diving', 'Golden'],
  Hare: ['Racing', 'Moonlit', 'Mad'],
  Robin: ['Cheery', 'Red', 'Singing'],
  Toad: ['Warty', 'Grumpy', 'Gentle'],
  Deer: ['Graceful', 'Royal', 'Dashing'],
  Beaver: ['Busy', 'Toothy', 'Tireless'],
  Snail: ['Speedy', 'Spiral', 'Patient'],
  Wren: ['Little', 'Bold', 'Darting'],
  Vole: ['Sneaky', 'Whiskered', 'Riverbank'],
  Lamb: ['Woolly', 'Springy', 'Dozy'],
  Goose: ['Honking', 'Grey', 'Gliding'],
}

/** A small picture per creature. */
export const CREATURE_EMOJI: Readonly<Record<string, string>> = {
  Hedgehog: '🦔',
  Frog: '🐸',
  Fox: '🦊',
  Badger: '🦡',
  Rabbit: '🐰',
  Owl: '🦉',
  Otter: '🦦',
  Mole: '🐾',
  Squirrel: '🐿️',
  Mouse: '🐭',
  Duck: '🦆',
  Hare: '🐇',
  Robin: '🐦',
  Toad: '🐸',
  Deer: '🦌',
  Beaver: '🦫',
  Snail: '🐌',
  Wren: '🐦',
  Vole: '🐭',
  Lamb: '🐑',
  Goose: '🪿',
}

/** One of the 63 regulars (not her, not an extra entrant of a big field). */
export const isRival = (p: number) => Number.isInteger(p) && p >= 0 && p < PLAYER_COUNT

/** "Hedgehog" for "Pip the Hedgehog". */
export const animalOf = (p: number) => creatureName(p).split(' the ')[1] ?? ''

/** "The Spiky Hedgehog": a regular's nickname; an extra entrant has only its name. */
export function nicknameOf(p: number): string {
  if (!isRival(p)) return creatureName(p)
  const animal = animalOf(p)
  const k = Math.floor(p / Object.keys(NICKNAMES).length)
  return `The ${NICKNAMES[animal]?.[k] ?? 'Mystery'} ${animal}`
}

export const emojiOf = (p: number) => CREATURE_EMOJI[animalOf(p)] ?? '🎯'

export interface Title {
  player: number
  code: string
  /** the year it ended in */
  year: string
  window: Window
}

/** The winner of a tournament's final once it is decided (her as -1), else undefined. */
export function winnerOf(r: TournamentResult): number | undefined {
  if (r.ko) return r.ko.rounds[r.ko.rounds.length - 1]?.[0]?.winner
  return r.pl?.final?.[2]?.winner
}

/** The runner-up of a decided final, else undefined. */
function runnerUpOf(r: TournamentResult): number | undefined {
  const f = r.ko ? r.ko.rounds[r.ko.rounds.length - 1]?.[0] : r.pl?.final?.[2]
  if (!f || f.winner === undefined) return undefined
  return f.winner === f.a ? f.b : f.a
}

/** The titles the rivals won: every decided final she didn't win, oldest first. */
export function rivalTitles(results: readonly TournamentResult[]): Title[] {
  const out: Title[] = []
  for (const r of results) {
    const w = winnerOf(r)
    if (w !== undefined && isRival(w)) out.push({ player: w, code: r.window.code, year: r.window.end.slice(0, 4), window: r.window })
  }
  return out
}

/**
 * The rivals' tournament points in `year` (the Order of Merit's year, by a window's start):
 * the champion of a decided final gets what she would (final reached + the win), the runner-up the
 * final's points. With `day`, only finals over before it.
 */
export function rivalBonus(results: readonly TournamentResult[], year: string, day?: string): Map<number, number> {
  const out = new Map<number, number>()
  const add = (p: number | undefined, pts: number) => {
    if (p !== undefined && isRival(p)) out.set(p, (out.get(p) ?? 0) + pts)
  }
  for (const r of results) {
    if (!r.window.start.startsWith(year) || (day && r.window.end >= day)) continue
    add(winnerOf(r), tournamentPoints(4, true))
    add(runnerUpOf(r), tournamentPoints(4, false))
  }
  return out
}

export interface RivalRecord {
  won: number
  lost: number
}

/** A decided game of hers: the opponent and whether she won. */
export interface HerGame {
  opponent: number
  won: boolean
}

const herGame = (g: Game): HerGame | null => {
  if (g.winner === undefined || (g.a !== HER && g.b !== HER)) return null
  return { opponent: g.a === HER ? g.b : g.a, won: g.winner === HER }
}

/** Her decided games in the tournaments: knock-out rounds, league nights and the final night. */
export function tournamentGames(results: readonly TournamentResult[]): HerGame[] {
  const out: HerGame[] = []
  for (const r of results) {
    const games = r.ko ? r.ko.path.map((p) => p.game) : [...(r.pl?.her.map((h) => h.game) ?? []), ...(r.pl?.final ?? [])]
    for (const g of games) {
      const h = herGame(g)
      if (h) out.push(h)
    }
  }
  return out
}

/** Her head-to-head record against each rival she has met. */
export function headToHeads(games: readonly HerGame[]): Map<number, RivalRecord> {
  const out = new Map<number, RivalRecord>()
  for (const g of games) {
    const r = out.get(g.opponent) ?? { won: 0, lost: 0 }
    if (g.won) r.won++
    else r.lost++
    out.set(g.opponent, r)
  }
  return out
}

/**
 * One revenge line (Hanna): after she was knocked out, "The Spiky Hedgehog beat you in the UK
 * Open — revenge at the World Matchplay?", while the next tournament is still to come or running
 * and starts within 60 days of the loss. Null otherwise.
 */
export function revengeLine(results: readonly TournamentResult[], windows: readonly Window[], today: string): string | null {
  let last: { r: TournamentResult; opp: number } | null = null
  for (const r of results) {
    const lost = r.ko
      ? r.ko.out
        ? r.ko.path.at(-1)?.game
        : undefined
      : r.pl?.final?.find((g) => (g.a === HER || g.b === HER) && g.winner !== undefined && g.winner !== HER)
    if (!lost || lost.winner === undefined) continue
    if (!last || r.window.start >= last.r.window.start) last = { r, opp: lost.winner }
  }
  if (!last || !isRival(last.opp)) return null
  const lostOn = last.r.window
  const next = windows
    .filter((w) => w.start > lostOn.start && w.end >= today && !(w.code === lostOn.code && w.start === lostOn.start))
    .sort((a, b) => a.start.localeCompare(b.start))[0]
  if (!next) return null
  const days = (Date.parse(`${next.start}T00:00:00Z`) - Date.parse(`${lostOn.end}T00:00:00Z`)) / 86_400_000
  if (days > 60) return null
  return `${nicknameOf(last.opp)} beat you in the ${tournamentOf(lostOn.code)!.short} — revenge at the ${tournamentOf(next.code)!.short}?`
}

export interface RivalProfile {
  player: number
  name: string
  nickname: string
  creature: string
  emoji: string
  /** Order of Merit place now */
  place: number | null
  points: number
  /** "World Matchplay 2027", newest first */
  titles: string[]
  record: RivalRecord
}

/** A rival's profile card. */
export function rivalProfile(
  p: number,
  merit: { rows: ReadonlyArray<{ player: number; place: number; points: number }> },
  titles: readonly Title[],
  records: ReadonlyMap<number, RivalRecord>,
): RivalProfile {
  const row = merit.rows.find((r) => r.player === p)
  return {
    player: p,
    name: creatureName(p),
    nickname: nicknameOf(p),
    creature: animalOf(p),
    emoji: emojiOf(p),
    place: row?.place ?? null,
    points: row?.points ?? 0,
    titles: titles
      .filter((t) => t.player === p)
      .map((t) => `${tournamentOf(t.code)!.full} ${t.year}`)
      .reverse(),
    record: records.get(p) ?? { won: 0, lost: 0 },
  }
}
