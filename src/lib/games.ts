import type { Book } from './library'
import type { Garden } from './walledGarden'
import { mergeGarden, packetsEarned, packetsWaiting } from './walledGarden'
import { mergePack } from './packing'
import type { Bind } from './bookbinding'
import { mergeBind } from './bookbinding'
import { mergePost } from './bookPost/store'
import type { Post } from './bookPost/store'

/**
 * The 🎲 Games page (Hanna, grilled 5 December 2026): one playroom under More (pinnable), a card
 * per game, each with a dot while something waits there. Tidy up and the Kitchen were taken out
 * again on 5 December 2026 (Hanna, T-0166), with her saved rooms and bakes; an old `?view=tidy`
 * or `?game=tidy` link opens the playroom.
 */

export const GAMES = [
  { id: 'garden', icon: '🌷', name: 'Walled garden', blurb: 'Grow two of a kind into something new.' },
  { id: 'pack', icon: '📦', name: 'Packing', blurb: "Pack a month's books snugly into a box." },
  // Bookbinding, Treasure map, Paper boats, Cover jigsaw, Spine sort, Bookish Battles and Book post
  // were taken out on 24 Dec 2026 (Hanna: never played). What they made stays: Book post's
  // postcards and Bookbinding's editions in the albums, picked spine colours on the shelf; their
  // saved state (bind, post, battles) is still merged and kept, so nothing she earned is lost.
  // An old ?game= link to one of them opens the playroom.
] as const

export type GameId = (typeof GAMES)[number]['id']
export const isGameId = (x: unknown): x is GameId => typeof x === 'string' && GAMES.some((g) => g.id === x)

export interface GamesState {
  garden?: Garden
  pack?: string[]
  bind?: Bind
  post?: Post
}

export interface Waiting {
  /** seed packets in the basket */
  garden: number
  /** months ready to pack */
  pack: number
}

/**
 * What waits in each game. `days` are her reading days (readingDays). `opened`: the packets opened in the garden with
 * areas (T-0301), null while that isn't known yet; without it the old garden counts.
 */
export function gamesWaiting(books: readonly Book[], days: Iterable<string>, x: GamesState & { opened?: number | null }, _today?: string): Waiting {
  const earned = packetsEarned(days, books)
  return {
    garden: x.opened === undefined ? packetsWaiting(x.garden, earned) : x.opened === null ? 0 : Math.max(0, earned.length - x.opened),
    pack: 0,
  }
}

export const waitsIn = (w: Waiting, id: GameId) => w[id] > 0

/** A short line per game that waits, for the card and the dashboard. */
export function waitingText(w: Waiting, id: GameId): string | null {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  if (id === 'garden') return w.garden ? `${n(w.garden, 'seed packet', 'seed packets')} in the basket` : null
  return null
}

/** The games' keys merged against a save from another view or device (the extras' saveExtras). */
export function mergeGamesExtras(before: GamesState, next: GamesState): GamesState {
  const out: GamesState = {}
  const garden = mergeGarden(before.garden, next.garden)
  if (garden) out.garden = garden
  const pack = mergePack(before.pack, next.pack)
  if (pack) out.pack = pack
  const bind = mergeBind(before.bind, next.bind)
  if (bind) out.bind = bind
  const post = mergePost(before.post, next.post)
  if (post) out.post = post
  return out
}
