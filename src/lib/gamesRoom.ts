import { MAX_EDITIONS_ROOM, cleanBind, mergeBind } from './bookbinding'
import type { Bind } from './bookbinding'
import { MAX_POSTCARDS_ROOM, cleanPost, mergePost } from './bookPost/store'
import type { Post } from './bookPost/store'
import { byteSize } from './extras'
import { cleanLevels, mergeLevels } from './darts/levels'
import type { MatchLevels } from './darts/levels'
import { cleanBattles, mergeBattles } from './battles'
import type { Battles } from './battles'
import { cleanGuesses, mergeGuesses } from './predictYear'
import type { Guesses } from './predictYear'
import { cleanSleepPicks, mergeSleepPicks } from './sleepMonth'
import type { SleepPicks } from './sleepMonth'
import { cleanNook, mergeNook } from './nook'
import type { Nook } from './nook'
import { cleanTc, mergeTc } from './darts/cards'
import type { TradingCards } from './darts/cards'

/**
 * Bookbinding and Book post in the `games` field on the server at Sander's home (T-0171, D-0136
 * point 4, Q-004): once the server keeps the field, `bind` and `post` live there with room for 30
 * special editions and 30 postcards, and their old copies in the extras entry (D-0107, 12 each)
 * are moved over once and then taken out, so the extras get their room back. Without the field
 * (and signed out) nothing changes: they stay in the extras entry with 12 each.
 *
 * Merging is the games' own: Bookbinding's newest change wins as a whole (`s`), Book post's copy
 * with more parcels posted wins, names and Got its filled in from either. An old copy (from the
 * extras entry, or a device that was away) therefore never beats newer games data.
 */

export interface Room {
  bind?: Bind
  post?: Post
  /**
   * Her easy / normal / hard per 501 match (T-0207, `darts/levels.ts`): only ever in the room, never
   * in the extras entry (it is full). At most LEVELS_MAX characters, about 1.2 kB.
   */
  lv?: MatchLevels
  /** ⚔️ Bookish Battles (T-0228): its own key, at most BATTLES_BUDGET (1.25 kB); the newest copy wins */
  bb?: Battles
  /** 🔮 Predict your year (T-0253): her guesses per year, the last seven; per year the newer `at` wins */
  guess?: Guesses
  /** 🌙 Sleep read of the month (T-0258): her picks, month → book id, at most PICKS_KEPT months; the newer copy wins a month both picked */
  sm?: SleepPicks
  /** 🛋️ the Reading nook (T-0254): her kept pieces and spots per year, at most NOOK_BUDGET (400 bytes) */
  nook?: Nook
  /** 🃏 the darts trading cards (T-0261): per season the cards opened and the swaps, at most TC_BUDGET; the newer `at` wins */
  tc?: TradingCards
}

/**
 * Both games at their very most are about 1.6 kB, the match levels 1.2 kB, Bookish Battles at most
 * 1.25 kB (T-0228; 4 kB before it), the year guesses at most GUESS_BUDGET (T-0253; 5 kB before
 * them), the sleep reads of the month at most PICKS_BUDGET (T-0258), the Reading nook at most
 * NOOK_BUDGET (T-0254: 8 kB since, 6 kB before it); a save larger than this is refused. Only the
 * app's own cap: the server's `games` field holds 64 kB.
 */
export const ROOM_BUDGET = 8 * 1024

export const roomBytes = (r: Room) => byteSize(r)

/** A saved room made safe, with the room's caps (30 editions, 30 postcards). */
export function cleanRoom(raw: unknown): Room {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const out: Room = {}
  const bind = cleanBind(r.bind, MAX_EDITIONS_ROOM)
  if (bind) out.bind = bind
  const post = cleanPost(r.post, MAX_POSTCARDS_ROOM)
  if (post) out.post = post
  const lv = cleanLevels(r.lv)
  if (lv) out.lv = lv
  const bb = cleanBattles(r.bb)
  if (bb) out.bb = bb
  const guess = cleanGuesses(r.guess)
  if (guess) out.guess = guess
  const sm = cleanSleepPicks(r.sm)
  if (sm) out.sm = sm
  const nook = cleanNook(r.nook)
  if (nook) out.nook = nook
  const tc = cleanTc(r.tc)
  if (tc) out.tc = tc
  return out
}

/** Copies merged in order; at a tie the earlier one wins. */
export function mergeRoom(...rooms: readonly (Room | undefined)[]): Room {
  let bind: Bind | undefined
  let post: Post | undefined
  let lv: MatchLevels | undefined
  let bb: Battles | undefined
  let guess: Guesses | undefined
  let sm: SleepPicks | undefined
  let nook: Nook | undefined
  let tc: TradingCards | undefined
  for (const r of rooms) {
    tc = mergeTc(tc, r?.tc)
    bind = mergeBind(bind, r?.bind, MAX_EDITIONS_ROOM)
    post = mergePost(post, r?.post, MAX_POSTCARDS_ROOM)
    lv = mergeLevels(lv, r?.lv)
    bb = mergeBattles(bb, r?.bb)
    guess = mergeGuesses(guess, r?.guess)
    sm = mergeSleepPicks(sm, r?.sm)
    nook = mergeNook(nook, r?.nook)
  }
  return { ...(bind && { bind }), ...(post && { post }), ...(lv && { lv }), ...(bb && { bb }), ...(guess && { guess }), ...(sm && { sm }), ...(nook && { nook }), ...(tc && { tc }) }
}

export const sameRoom = (a: Room, b: Room) => JSON.stringify(cleanRoom(a)) === JSON.stringify(cleanRoom(b))

/** What to send up after loading: the merge, when it holds something the server's copy lacks. */
export function roomToSaveBack(server: Room, here: Room): Room | undefined {
  const merged = mergeRoom(server, here)
  return sameRoom(merged, server) ? undefined : merged
}

/** The extras' copies taken into the room (nothing lost: the games' own merge decides). */
export const moveIn = (room: Room, extras: { bind?: Bind; post?: Post }) => mergeRoom(room, { bind: extras.bind, post: extras.post })

/**
 * The server has no `games` field (any more): the room's games go back into the extras entry,
 * merged with what is there, where the extras' cleaner keeps the newest 12 of each.
 */
export function moveBack<X extends { bind?: Bind; post?: Post }>(extras: X, room: Room): X {
  const out = { ...extras }
  const bind = mergeBind(extras.bind, room.bind)
  const post = mergePost(extras.post, room.post)
  if (bind) out.bind = bind
  else delete out.bind
  if (post) out.post = post
  else delete out.post
  return out
}
