import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { cleanLevels, mergeLevels, sameLevels, setLevel } from '#/lib/darts/levels'
import type { Level, MatchLevels } from '#/lib/darts/levels'
import { useGamesRoom } from '../games/useGamesRoom'

/**
 * Her easy / normal / hard per 501 match (T-0207). Kept in the account's `games` field under `lv`
 * (D-0136, synced across her devices through the games room) and always also on this device (the
 * D-0136 §3 pattern), so it works signed out, on the demo, and before the room has loaded. The two
 * copies are merged (`mergeLevels`); a device copy the room lacks is sent up once the room is kept.
 */

const deviceKey = (accountId: string | null) => `hannas-reading-list:darts-levels:${accountId ?? 'local'}`

const memory = new Map<string, string | null>()
const cache = new Map<string, { text: string | null; value: MatchLevels | undefined }>()
const listeners = new Set<() => void>()

function readText(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

/** This device's copy for the account (or signed out). */
export function readDeviceLevels(accountId: string | null): MatchLevels | undefined {
  const key = deviceKey(accountId)
  const text = readText(key)
  const hit = cache.get(key)
  if (hit && hit.text === text) return hit.value
  let value: MatchLevels | undefined
  try {
    value = text ? cleanLevels(JSON.parse(text)) : undefined
  } catch {
    value = undefined
  }
  cache.set(key, { text, value })
  return value
}

function storeDevice(accountId: string | null, l: MatchLevels | undefined) {
  const key = deviceKey(accountId)
  const text = l ? JSON.stringify(l) : null
  memory.set(key, text)
  try {
    if (text) globalThis.localStorage?.setItem(key, text)
    else globalThis.localStorage?.removeItem(key)
  } catch {
    /* storage blocked: the memory copy holds for this visit */
  }
  for (const f of listeners) f()
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => e.key?.startsWith('hannas-reading-list:darts-levels:') && l()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

export interface MatchLevelsState {
  levels: MatchLevels | undefined
  /** her answer for match `n` (started `start`); refused after its first day */
  choose: (n: number, start: string, level: Level, today: string) => void
}

export function useMatchLevels(accountId: string | null): MatchLevelsState {
  const room = useGamesRoom(accountId)
  const device = useSyncExternalStore(
    subscribe,
    () => readDeviceLevels(accountId),
    () => undefined,
  )
  const levels = useMemo(() => mergeLevels(device, room.lv), [device, room.lv])

  // a choice made on this device before the room was kept (or loaded) goes up once it is
  useEffect(() => {
    if (!room.kept || !device) return
    if (sameLevels(mergeLevels(room.lv, device), room.lv)) return
    room.change((r) => ({ ...r, lv: mergeLevels(r.lv, device) }))
  }, [room, device])

  return useMemo(
    () => ({
      levels,
      choose: (n: number, start: string, level: Level, today: string) => {
        const now = mergeLevels(readDeviceLevels(accountId), room.read().lv)
        const next = setLevel(now, n, level, { start, today, at: Date.now() })
        if (sameLevels(next, now)) return
        storeDevice(accountId, next)
        room.change((r) => ({ ...r, lv: mergeLevels(r.lv, next) }))
      },
    }),
    [levels, accountId, room],
  )
}
