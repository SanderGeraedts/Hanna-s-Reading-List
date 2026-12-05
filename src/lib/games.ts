import type { Book } from './library'
import type { Tidy } from './tidy'
import { roomWaiting } from './tidy'
import type { Garden } from './walledGarden'
import { mergeGarden, packetsEarned, packetsWaiting } from './walledGarden'
import { mergePack, monthsToPack } from './packing'
import { bakesToMake, mergeBakes } from './kitchen'

/**
 * The 🎲 Games page (Hanna, grilled 5 December 2026): one playroom under More (pinnable), a card
 * per game, each with a dot while something waits there. Tidy up moved in here; `?view=tidy`
 * still opens it (`?view=games&game=tidy`).
 */

export const GAMES = [
  { id: 'tidy', icon: '🧹', name: 'Tidy up', blurb: 'Put every room in order, then someone moves in.' },
  { id: 'garden', icon: '🌷', name: 'Walled garden', blurb: 'Grow two of a kind into something new.' },
  { id: 'pack', icon: '📦', name: 'Packing', blurb: "Pack a month's books snugly into a box." },
  { id: 'kitchen', icon: '🧁', name: 'Kitchen', blurb: 'Bake something for every book you finish.' },
] as const

export type GameId = (typeof GAMES)[number]['id']
export const isGameId = (x: unknown): x is GameId => typeof x === 'string' && GAMES.some((g) => g.id === x)

export interface GamesState {
  tidy?: Tidy
  garden?: Garden
  pack?: string[]
  bakes?: string[]
}

export interface Waiting {
  /** a key and a closed room */
  tidy: boolean
  /** seed packets in the basket */
  garden: number
  /** months ready to pack */
  pack: number
  /** bakes to make */
  kitchen: number
}

/** What waits in each game. `days` are her reading days (readingDays). */
export function gamesWaiting(books: readonly Book[], days: Iterable<string>, x: GamesState, today: string): Waiting {
  return {
    tidy: roomWaiting(books, x.tidy),
    garden: packetsWaiting(x.garden, packetsEarned(days, books)),
    pack: monthsToPack(books, today, x.pack).length,
    kitchen: bakesToMake(books, x.bakes).length,
  }
}

export const waitsIn = (w: Waiting, id: GameId) => (id === 'tidy' ? w.tidy : w[id] > 0)

/** A short line per game that waits, for the card and the dashboard. */
export function waitingText(w: Waiting, id: GameId): string | null {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  if (id === 'tidy') return w.tidy ? 'A new room is waiting' : null
  if (id === 'garden') return w.garden ? `${n(w.garden, 'seed packet', 'seed packets')} in the basket` : null
  if (id === 'pack') return w.pack ? `${n(w.pack, 'month', 'months')} ready to pack` : null
  return w.kitchen ? `${n(w.kitchen, 'new bake', 'new bakes')} to make` : null
}

/** The games' keys merged against a save from another view or device (the extras' saveExtras). */
export function mergeGamesExtras(before: GamesState, next: GamesState): GamesState {
  const out: GamesState = {}
  const garden = mergeGarden(before.garden, next.garden)
  if (garden) out.garden = garden
  const pack = mergePack(before.pack, next.pack)
  if (pack) out.pack = pack
  const bakes = mergeBakes(before.bakes, next.bakes)
  if (bakes) out.bakes = bakes
  return out
}
