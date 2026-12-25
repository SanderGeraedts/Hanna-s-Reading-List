import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { cleanNook, mergeNook } from '#/lib/nook'
import type { Nook } from '#/lib/nook'
import { isNookPreview, nookDemoNook } from '#/lib/nookDemo'
import type { NookPreview } from '#/lib/nookDemo'
import { useGamesRoom } from './games/useGamesRoom'

/**
 * 🛋️ The Reading nook's picks (T-0254, D-0136): always kept on this device, and under `nook` in the
 * `games` field once the server keeps it (the games room; nothing is sent while the read said
 * `kept: false`). Per year the longer list of kept pieces wins (`mergeNook`), so a pick made offline
 * or signed out goes up the next time the field is there.
 *
 * The dev server's previews (`?preview=nook-empty|nook|nook-full|nook-next`) never save: they start
 * from made-up picks and keep what she does in this tab only, under a demo key.
 */

const deviceKey = (accountId: string | null) => `hannas-reading-list:nook:${accountId ?? 'guest'}`
const DEMO_KEY = 'hrl-dev-nook'

export function nookPreview(): NookPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return isNookPreview(p) ? p : null
}

const listeners = new Set<() => void>()
const cache = new Map<string, { text: string | null; value: Nook | undefined }>()

function read(storage: 'local' | 'session', key: string): Nook | undefined {
  let text: string | null = null
  try {
    text = (storage === 'local' ? globalThis.localStorage : globalThis.sessionStorage)?.getItem(key) ?? null
  } catch {
    text = null
  }
  const c = cache.get(`${storage}:${key}`)
  if (c && c.text === text) return c.value
  let value: Nook | undefined
  try {
    value = text ? cleanNook(JSON.parse(text)) : undefined
  } catch {
    value = undefined
  }
  cache.set(`${storage}:${key}`, { text, value })
  return value
}

function write(storage: 'local' | 'session', key: string, n: Nook | undefined) {
  try {
    const s = storage === 'local' ? globalThis.localStorage : globalThis.sessionStorage
    if (n) s?.setItem(key, JSON.stringify(n))
    else s?.removeItem(key)
  } catch {
    /* storage blocked: the account's copy still holds them */
  }
  for (const l of listeners) l()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export interface NookStore {
  nook: Nook | undefined
  /** the whole nook changed (its `at` is set by the change) */
  change: (f: (now: Nook | undefined) => Nook | undefined) => void
}

export function useNook(accountId: string | null): NookStore {
  const preview = nookPreview()
  const room = useGamesRoom(accountId)
  const key = preview ? `${DEMO_KEY}:${preview}` : deviceKey(accountId)
  const storage = preview ? 'session' : 'local'
  const here = useSyncExternalStore(
    subscribe,
    () => read(storage, key),
    () => undefined,
  )
  // the previews lend made-up picks, from the address only
  const [lent] = useState<Nook | undefined>(() => (preview ? nookDemoNook(preview) : undefined))
  const nook = useMemo(() => (preview ? mergeNook(here, lent) : mergeNook(here, room.nook)), [preview, here, lent, room.nook])

  // a newer copy on this device goes up once the server keeps the field
  useEffect(() => {
    if (preview || !room.kept || !here) return
    const merged = mergeNook(room.nook, here)
    if (JSON.stringify(merged) !== JSON.stringify(room.nook)) room.change((r) => ({ ...r, nook: mergeNook(r.nook, here) }))
  }, [preview, room, here])

  const change = useCallback(
    (f: (now: Nook | undefined) => Nook | undefined) => {
      const now = read(storage, key)
      const base = preview ? mergeNook(now, lent) : mergeNook(now, room.read().nook)
      const next = cleanNook(f(base))
      write(storage, key, next)
      // never written to the server from a preview, nor while it doesn't keep the field
      if (!preview && next) room.change((r) => ({ ...r, nook: mergeNook(r.nook, next) }))
    },
    [preview, storage, key, lent, room],
  )

  return { nook, change }
}
