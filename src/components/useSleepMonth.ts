import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Book } from '#/lib/library'
import { cleanSleepPicks, mergeSleepPicks, sleepMonthDemo, withPick } from '#/lib/sleepMonth'
import type { SleepPicks } from '#/lib/sleepMonth'
import { useGamesRoom } from './games/useGamesRoom'

/**
 * 🌙 Sleep read of the month's picks (T-0258, D-0136): always kept on this device, and under `sm` in
 * the `games` field once the server keeps it (the games room; nothing is sent while the read said
 * `kept: false`). The newer copy wins a month both picked.
 *
 * The dev server's previews (`?preview=sleep-month`, `?preview=sleep-month-jan`) never save: they
 * use made-up sleep nights on the demo shelf's books and keep their picks in this tab only.
 */

const deviceKey = (accountId: string | null) => `hannas-reading-list:sleep-month:${accountId ?? 'guest'}`
const DEMO_KEY = 'hrl-dev-sleep-month'

export function sleepMonthPreview(): 'sleep-month' | 'sleep-month-jan' | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return p === 'sleep-month' || p === 'sleep-month-jan' ? p : null
}

const listeners = new Set<() => void>()
const cache = new Map<string, { text: string | null; value: SleepPicks | undefined }>()
const storageOf = (s: 'local' | 'session') => (s === 'local' ? globalThis.localStorage : globalThis.sessionStorage)

function read(storage: 'local' | 'session', key: string): SleepPicks | undefined {
  let text: string | null = null
  try {
    text = storageOf(storage)?.getItem(key) ?? null
  } catch {
    text = null
  }
  const c = cache.get(`${storage}:${key}`)
  if (c && c.text === text) return c.value
  let value: SleepPicks | undefined
  try {
    value = text ? cleanSleepPicks(JSON.parse(text)) : undefined
  } catch {
    value = undefined
  }
  cache.set(`${storage}:${key}`, { text, value })
  return value
}

function write(storage: 'local' | 'session', key: string, s: SleepPicks | undefined) {
  try {
    if (s) storageOf(storage)?.setItem(key, JSON.stringify(s))
    else storageOf(storage)?.removeItem(key)
  } catch {
    /* storage blocked: the account's copy still holds them */
  }
  for (const l of listeners) l()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export interface SleepMonth {
  /** the books the feature looks at: hers, or the preview's made-up sleep reads */
  books: Book[]
  picks: SleepPicks | undefined
  pick: (month: string, id: string) => void
}

export function useSleepMonth(accountId: string | null, books: Book[], today: string): SleepMonth {
  const preview = sleepMonthPreview()
  const room = useGamesRoom(accountId)
  const key = preview ? `${DEMO_KEY}:${preview}` : deviceKey(accountId)
  const storage = preview ? 'session' : 'local'
  const here = useSyncExternalStore(
    subscribe,
    () => read(storage, key),
    () => undefined,
  )
  const demo = useMemo(() => (preview ? sleepMonthDemo(books, today) : null), [preview, books, today])
  // the preview's made-up picks are lent from the address only
  const [lent] = useState(() => demo?.picks)
  const picks = useMemo(() => (preview ? mergeSleepPicks(lent, here) : mergeSleepPicks(room.sm, here)), [preview, here, lent, room.sm])

  // a newer copy on this device goes up once the server keeps the field
  useEffect(() => {
    if (preview || !room.kept || !here) return
    const merged = mergeSleepPicks(room.sm, here)
    if (JSON.stringify(merged) !== JSON.stringify(room.sm)) room.change((r) => ({ ...r, sm: mergeSleepPicks(r.sm, here) }))
  }, [preview, room, here])

  const pick = useCallback(
    (month: string, id: string) => {
      const now = read(storage, key)
      const base = preview ? mergeSleepPicks(lent, now) : mergeSleepPicks(room.read().sm, now)
      const next = withPick(base, month, id)
      write(storage, key, next)
      // never written to the server from a preview, nor while it doesn't keep the field
      if (!preview) room.change((r) => ({ ...r, sm: mergeSleepPicks(r.sm, next) }))
    },
    [preview, storage, key, lent, room],
  )

  return { books: demo?.books ?? books, picks, pick }
}
