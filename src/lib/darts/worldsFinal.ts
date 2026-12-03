import type { Game, TournamentResult } from './tournaments'
import { HER, WORLDS, dayDiff } from './tournaments'

/**
 * The Worlds final is a big night (Hanna, 29 November 2026; built 3 December): on the nights of
 * the World Championship final with her in it, a bigger walk-on and the room in a festive
 * darts-hall style; when she wins it, a big celebration with the Worlds trophy and the gold flight
 * (earned in `rewards.ts`, inside darts). Once the final is decided, the new champion's walk-on
 * (hers or a rival's) can be replayed for a few days. All worked out from the season; nothing is saved.
 */

/** the days after the final on which the champion's walk-on can be replayed (and her celebration shows) */
export const AFTER_DAYS = 3

export interface WorldsFinal {
  /** the window's start, the key of this final on this device */
  key: string
  /** the year on the trophy: the year the Worlds end */
  year: string
  /** the final's days */
  days: string[]
  /** her final opponent, when she is in the final */
  opponent: number | null
  /** today is a final night and she plays in it, not decided yet */
  bigNight: boolean
  /** the final once decided: champion and runner-up with their scores */
  result: { champion: number; runnerUp: number; champ: number; runner: number } | null
  /** she won it and it was decided at most AFTER_DAYS ago: the celebration */
  celebrate: boolean
  /** decided at most AFTER_DAYS ago: the champion's walk-on replay */
  replay: boolean
}

const resultOf = (g: Game): WorldsFinal['result'] => {
  if (g.winner === undefined) return null
  const aWon = g.winner === g.a
  return aWon ? { champion: g.a, runnerUp: g.b, champ: g.sa, runner: g.sb } : { champion: g.b, runnerUp: g.a, champ: g.sb, runner: g.sa }
}

/**
 * The newest World Championship's final as it stands on `today`, or null before its final round
 * has days, or when the Worlds aren't in her calendar (or she skipped them).
 */
export function worldsFinal(results: readonly TournamentResult[], today: string): WorldsFinal | null {
  const r = results.filter((x) => x.window.code === WORLDS && x.ko && x.window.start <= today).at(-1)
  const ko = r?.ko
  if (!r || !ko) return null
  const last = ko.names.length - 1
  const days = ko.roundDays[last] ?? []
  if (!days.length || days[0] > today) return null
  const game = ko.rounds[last]?.[0]
  const herIn = !!game && (game.a === HER || game.b === HER)
  const result = game ? resultOf(game) : null
  const since = dayDiff(days.at(-1)!, today)
  const recent = !!result && since >= 1 && since <= AFTER_DAYS
  return {
    key: r.window.start,
    year: r.window.end.slice(0, 4),
    days,
    opponent: herIn ? (game!.a === HER ? game!.b : game!.a) : null,
    bigNight: herIn && !result && days.includes(today),
    result,
    celebrate: recent && result!.champion === HER,
    replay: recent,
  }
}

/** This device remembers the final whose big walk-on and celebration she has seen (by `key`). */
export const WORLDS_WALKON_SEEN = 'hrl:darts:worlds-walkon'
export const WORLDS_CHAMPION_SEEN = 'hrl:darts:worlds-champion'
export const WORLDS_SEEN_KEYS = [WORLDS_WALKON_SEEN, WORLDS_CHAMPION_SEEN] as const

/** Whether the big walk-on (or the celebration) of this final was seen on this device. */
export function seenOnDevice(storageKey: string, key: string): boolean {
  try {
    return localStorage.getItem(storageKey) === key
  } catch {
    return false
  }
}
export function markSeenOnDevice(storageKey: string, key: string) {
  try {
    localStorage.setItem(storageKey, key)
  } catch {
    /* storage blocked: it shows again next visit */
  }
}

/** The sign under the board on her final night. */
export const FINAL_SIGN = 'World Championship · Final'

/** The crowd's signs in the festive room (no real venue or player names). */
export const CROWD_SIGNS = ['180!', 'Game on!', 'One more chapter!', 'Final night', 'Read it, throw it!'] as const

/** The crowd's sign for her by name ("Go Hanna!"), from her darts nickname. */
export const cheerSign = (nick: string) => `Go ${nick}!`
