import type { Book } from './library'
import type { Garden } from './walledGarden'
import { mergeGarden, packetsEarned, packetsWaiting } from './walledGarden'
import { mergePack } from './packing'
import type { Bind } from './bookbinding'
import { mergeBind } from './bookbinding'
import { mergePost, newFriendsWaiting } from './bookPost/store'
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
  { id: 'bind', icon: '🪡', name: 'Bookbinding', blurb: 'Rebind a finished book as a special edition.' },
  // Treasure map (Hanna, 9 Dec 2026, T-0180): a step per reading day, keepsakes only
  { id: 'map', icon: '🗺️', name: 'Treasure map', blurb: 'Every reading day is a step to this month’s chest.' },
  // Paper boats (Hanna, 9 Dec 2026, T-0181): just sailing, never a dot
  { id: 'boats', icon: '⛵', name: 'Paper boats', blurb: 'Watch a paper boat sail for every book you are reading.' },
  // Cover jigsaw (Hanna, 9 Dec 2026, T-0183): never a dot
  { id: 'jigsaw', icon: '🧩', name: 'Cover jigsaw', blurb: 'Put a finished book’s cover back together, piece by piece.' },
  // Spine sort (Hanna, 9 Dec 2026, T-0184): endless levels, never a dot
  { id: 'sort', icon: '📚', name: 'Spine sort', blurb: 'Sort mixed-up spines into one colour per shelf.' },
  // Bookish Battles (Hanna, 14 Dec 2026, T-0228): never a dot, a battle never nags
  { id: 'battles', icon: '⚔️', name: 'Bookish Battles', blurb: 'Your reading makes your felt hero stronger, one creature a week.' },
  // Book post (Hanna, 5 Dec 2026, T-0168): always the last card
  { id: 'post', icon: '📮', name: 'Book post', blurb: "Wrap a finished book for an animal friend's wish." },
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
  /** Bookbinding is always there to play: never a dot (Hanna, T-0167) */
  bind: number
  /** the treasure map just walks along with her reading: never a dot (T-0180) */
  map: number
  /** Paper boats only sail: never a dot (T-0181) */
  boats: number
  /** the cover jigsaw is always there to play: never a dot (T-0183) */
  jigsaw: number
  /** Spine sort is always there to play: never a dot (T-0184) */
  sort: number
  /** Bookish Battles never nags: never a dot (T-0228) */
  battles: number
  /** new post friends who wrote for the first time (Book post, T-0168) */
  post: number
}

/** What waits in each game. `days` are her reading days (readingDays). */
export function gamesWaiting(books: readonly Book[], days: Iterable<string>, x: GamesState, _today?: string): Waiting {
  return {
    garden: packetsWaiting(x.garden, packetsEarned(days, books)),
    pack: 0,
    bind: 0,
    map: 0,
    boats: 0,
    jigsaw: 0,
    sort: 0,
    battles: 0,
    post: newFriendsWaiting(x.post),
  }
}

export const waitsIn = (w: Waiting, id: GameId) => w[id] > 0

/** A short line per game that waits, for the card and the dashboard. */
export function waitingText(w: Waiting, id: GameId): string | null {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  if (id === 'garden') return w.garden ? `${n(w.garden, 'seed packet', 'seed packets')} in the basket` : null
  if (id === 'bind') return null
  if (id === 'post') return w.post ? `${w.post === 1 ? 'A new friend' : `${w.post} new friends`} wrote to you in Book post` : null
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
