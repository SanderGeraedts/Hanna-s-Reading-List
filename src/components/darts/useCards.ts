import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { cleanTc, mergeTc } from '#/lib/darts/cards'
import type { TradingCards } from '#/lib/darts/cards'
import { useGamesRoom } from '../games/useGamesRoom'

/**
 * 🃏 The trading cards' saved part (T-0261, D-0136): how many cards she opened and whom she swapped
 * in, per season. Always kept on this device, and under `tc` in the games room once the server keeps
 * the field; the newer `at` wins as a whole. While `?bracket=demo` is on (the dev server only) it
 * lives in memory only: never written to the device, the room or the server.
 */

/** `predictDemo.ts`'s backup key (not imported: the demo stays out of the app's bundle) */
export const DEMO_BACKUP_KEY = 'hrl-dev-bracket-backup'

const deviceKey = (accountId: string | null) => `hannas-reading-list:cards:${accountId ?? 'guest'}`

/** the bracket demo is on: its backup of her brackets is there */
export function cardsDemo(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    const v = globalThis.localStorage?.getItem(DEMO_BACKUP_KEY)
    return v !== null && v !== undefined
  } catch {
    return false
  }
}

const listeners = new Set<() => void>()
const cache = new Map<string, { text: string | null; value: TradingCards | undefined }>()
let demo: TradingCards | undefined

function read(key: string): TradingCards | undefined {
  let text: string | null = null
  try {
    text = globalThis.localStorage?.getItem(key) ?? null
  } catch {
    text = null
  }
  const c = cache.get(key)
  if (c && c.text === text) return c.value
  let value: TradingCards | undefined
  try {
    value = text ? cleanTc(JSON.parse(text)) : undefined
  } catch {
    value = undefined
  }
  cache.set(key, { text, value })
  return value
}

function write(key: string, t: TradingCards | undefined) {
  try {
    if (t) globalThis.localStorage?.setItem(key, JSON.stringify(t))
    else globalThis.localStorage?.removeItem(key)
  } catch {
    /* storage blocked: the account's copy still holds them */
  }
  for (const l of listeners) l()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Forget the demo's cards (tests). */
export const forgetDemoCards = () => {
  demo = undefined
}

export interface CardsStore {
  tc: TradingCards | undefined
  demo: boolean
  change: (f: (now: TradingCards | undefined) => TradingCards | undefined) => void
}

export function useCards(accountId: string | null): CardsStore {
  const isDemo = cardsDemo()
  const room = useGamesRoom(accountId)
  const key = deviceKey(accountId)
  const here = useSyncExternalStore(
    subscribe,
    () => (isDemo ? demo : read(key)),
    () => undefined,
  )
  const tc = useMemo(() => (isDemo ? here : mergeTc(here, room.tc)), [isDemo, here, room.tc])

  // a newer copy on this device goes up once the server keeps the field
  useEffect(() => {
    if (isDemo || !room.kept || !here) return
    const merged = mergeTc(room.tc, here)
    if (JSON.stringify(merged) !== JSON.stringify(room.tc)) room.change((r) => ({ ...r, tc: mergeTc(r.tc, here) }))
  }, [isDemo, room, here])

  const change = useCallback(
    (f: (now: TradingCards | undefined) => TradingCards | undefined) => {
      if (isDemo) {
        demo = cleanTc(f(demo))
        for (const l of listeners) l()
        return
      }
      const next = cleanTc(f(mergeTc(read(key), room.read().tc)))
      write(key, next)
      if (next) room.change((r) => ({ ...r, tc: mergeTc(r.tc, next) }))
    },
    [isDemo, key, room],
  )

  return { tc, demo: isDemo, change }
}
