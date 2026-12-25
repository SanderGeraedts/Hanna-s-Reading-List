import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { Bind } from '#/lib/bookbinding'
import { MAX_EDITIONS, MAX_EDITIONS_ROOM } from '#/lib/bookbinding'
import type { Post } from '#/lib/bookPost/store'
import { MAX_POSTCARDS, MAX_POSTCARDS_ROOM } from '#/lib/bookPost/store'
import { cleanRoom, mergeRoom, moveBack, moveIn, roomToSaveBack, sameRoom } from '#/lib/gamesRoom'
import type { Room } from '#/lib/gamesRoom'
import type { MatchLevels } from '#/lib/darts/levels'
import type { Battles } from '#/lib/battles'
import type { Guesses } from '#/lib/predictYear'
import type { SleepPicks } from '#/lib/sleepMonth'
import type { Nook } from '#/lib/nook'
import type { TradingCards } from '#/lib/darts/cards'
import { loadRoom, saveRoom } from '#/server/games'

/**
 * Bookbinding and Book post in the `games` field on the server at Sander's home (T-0171, D-0136).
 *
 * Once the server has said it keeps the field, this device remembers that (one localStorage key
 * per account, with its own copy of both games) and the games read and change that copy, which is
 * sent up (merged on the server); their old copies in the extras entry are moved in and taken out
 * of the extras. Until then (today, signed out, or a server without the field) nothing is kept
 * here and the games stay in the extras entry with 12 each, exactly as before.
 */

const roomKey = (accountId: string) => `hannas-reading-list:games-room:${accountId}`

/** this device's copy: `k: 1` means the server keeps the `games` field */
interface Saved extends Room {
  k: 1
}

const memory = new Map<string, string | null>()
let cache: { key: string; text: string | null; value: Saved | null } | null = null
const listeners = new Set<() => void>()

function readText(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

/** This device's copy for the account, or null while the games live in the extras entry. */
export function readSaved(accountId: string | null): Saved | null {
  if (!accountId) return null
  const key = roomKey(accountId)
  const text = readText(key)
  if (cache && cache.key === key && cache.text === text) return cache.value
  let value: Saved | null = null
  try {
    const raw = text ? (JSON.parse(text) as Record<string, unknown>) : null
    if (raw && raw.k === 1) value = { k: 1, ...cleanRoom(raw) }
  } catch {
    value = null
  }
  cache = { key, text, value }
  return value
}

function storeSaved(accountId: string, s: Saved | null) {
  const key = roomKey(accountId)
  const text = s ? JSON.stringify(s) : null
  memory.set(key, text)
  try {
    if (text) globalThis.localStorage?.setItem(key, text)
    else globalThis.localStorage?.removeItem(key)
  } catch {
    /* storage blocked: the memory copy holds for this visit */
  }
  for (const l of listeners) l()
}

const roomOf = (s: Saved): Room => ({ ...(s.bind && { bind: s.bind }), ...(s.post && { post: s.post }), ...(s.lv && { lv: s.lv }), ...(s.bb && { bb: s.bb }), ...(s.guess && { guess: s.guess }), ...(s.sm && { sm: s.sm }), ...(s.nook && { nook: s.nook }), ...(s.tc && { tc: s.tc }) })

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => e.key?.startsWith('hannas-reading-list:games-room:') && l()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

let pushTimer: ReturnType<typeof setTimeout> | undefined

function pushSoon(accountId: string, now = false) {
  clearTimeout(pushTimer)
  pushTimer = setTimeout(
    () => {
      const here = readSaved(accountId)
      if (!here) return
      void saveRoom({ data: roomOf(here) }).then(
        (a) => {
          // not kept (any more): the next load puts the games back into the extras entry
          if (!a.kept) return
          const cur = readSaved(accountId)
          if (!cur) return
          // what another device saved meanwhile comes down; a change made here since stays
          const m = mergeRoom(roomOf(cur), a.room)
          if (!sameRoom(m, roomOf(cur))) storeSaved(accountId, { k: 1, ...m })
        },
        () => {
          /* offline: this device's copy goes up at the next load */
        },
      )
    },
    now ? 0 : 800,
  )
}

/** A change to the games in the room; false (nothing done) while they live in the extras entry. */
export function changeRoom(accountId: string | null, change: (now: Room) => Room): boolean {
  const cur = readSaved(accountId)
  if (!accountId || !cur) return false
  const next = cleanRoom(change(roomOf(cur)))
  if (sameRoom(next, roomOf(cur))) return true
  storeSaved(accountId, { k: 1, ...next })
  pushSoon(accountId)
  return true
}

export interface GamesRoom {
  /** the server keeps the `games` field: Bookbinding and Book post live there, 30 each */
  kept: boolean
  bind: Bind | undefined
  post: Post | undefined
  /** her easy / normal / hard per 501 match (T-0207) */
  lv: MatchLevels | undefined
  /** Bookish Battles (T-0228) */
  bb: Battles | undefined
  /** 🔮 her year guesses (T-0253) */
  guess: Guesses | undefined
  /** 🌙 her sleep reads of the month (T-0258) */
  sm: SleepPicks | undefined
  /** 🛋️ the Reading nook (T-0254) */
  nook: Nook | undefined
  /** 🃏 the darts trading cards (T-0261) */
  tc: TradingCards | undefined
  /** how many special editions and postcards are kept */
  caps: { bind: number; post: number }
  read: () => Room
  change: (change: (now: Room) => Room) => boolean
}

export const ROOM_CAPS = { bind: MAX_EDITIONS_ROOM, post: MAX_POSTCARDS_ROOM }
export const EXTRAS_CAPS = { bind: MAX_EDITIONS, post: MAX_POSTCARDS }

export function useGamesRoom(accountId: string | null): GamesRoom {
  const saved = useSyncExternalStore(
    subscribe,
    () => readSaved(accountId),
    () => null,
  )
  return useMemo(
    () => ({
      kept: !!saved,
      bind: saved?.bind,
      post: saved?.post,
      lv: saved?.lv,
      bb: saved?.bb,
      guess: saved?.guess,
      sm: saved?.sm,
      nook: saved?.nook,
      tc: saved?.tc,
      caps: saved ? ROOM_CAPS : EXTRAS_CAPS,
      read: () => {
        const s = readSaved(accountId)
        return s ? roomOf(s) : {}
      },
      change: (change: (now: Room) => Room) => changeRoom(accountId, change),
    }),
    [saved, accountId],
  )
}

type ExtrasGames = { bind?: Bind; post?: Post }
export type UpdateExtras<X extends ExtrasGames> = (change: (now: X) => X, drop?: readonly ('bind' | 'post')[]) => void

/**
 * Meets the server once per account and whenever the page comes back into view (on the main page
 * only), and moves the extras' copies of both games into the room whenever they show up there
 * while the server keeps the field (also an old copy another device sends up later: the games'
 * own merge keeps the newer).
 */
export function useGamesRoomSync<X extends ExtrasGames>(accountId: string | null, extras: ExtrasGames, updateExtras: UpdateExtras<X>) {
  const update = useRef(updateExtras)
  update.current = updateExtras
  const kept = useGamesRoom(accountId).kept

  useEffect(() => {
    if (!accountId) return
    let live = true
    const pull = () =>
      loadRoom().then(
        (a) => {
          if (!live) return
          const here = readSaved(accountId)
          if (!a.kept) {
            // a server without the field: nothing is written to it; what this device kept goes back to the extras
            if (here) {
              storeSaved(accountId, null)
              update.current((now) => moveBack(now, roomOf(here)))
            }
            return
          }
          const merged = mergeRoom(here ? roomOf(here) : {}, a.room)
          if (!here || !sameRoom(merged, roomOf(here))) storeSaved(accountId, { k: 1, ...merged })
          if (roomToSaveBack(a.room, merged)) pushSoon(accountId, true)
        },
        () => {
          /* not signed in on the server, or it can't be reached: nothing changes */
        },
      )
    void pull()
    const onVisible = () => document.visibilityState === 'visible' && void pull()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [accountId])

  const inExtras = !!(extras.bind || extras.post)
  useEffect(() => {
    // only with this device's room in place, so the extras' copies always have somewhere to go
    if (!accountId || !kept || !inExtras || !readSaved(accountId)) return
    let live = true
    // copied into this device's room first; taken out of the extras only once the server has
    // confirmed it holds them (Hanna's content: nothing may be lost on the way, 6 Dec 2026)
    changeRoom(accountId, (room) => moveIn(room, extras))
    const here = readSaved(accountId)
    if (!here) return
    void saveRoom({ data: roomOf(here) }).then(
      (a) => {
        if (!live || !a.kept) return
        const cur = readSaved(accountId)
        if (cur) {
          const m = mergeRoom(roomOf(cur), a.room)
          if (!sameRoom(m, roomOf(cur))) storeSaved(accountId, { k: 1, ...m })
        }
        update.current((now) => now, ['bind', 'post'])
      },
      () => {
        /* offline: the extras keep their copies and the move is tried again next time */
      },
    )
    return () => {
      live = false
    }
  }, [accountId, kept, inExtras, extras.bind, extras.post])
}
