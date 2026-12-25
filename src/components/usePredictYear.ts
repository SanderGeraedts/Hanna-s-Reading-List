import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { cleanGuesses, demoGuess, mergeGuesses } from '#/lib/predictYear'
import type { Guesses, YearGuess } from '#/lib/predictYear'
import { useGamesRoom } from './games/useGamesRoom'

/**
 * 🔮 Predict your year's guesses (T-0253, D-0136): always kept on this device, and under `guess` in
 * the `games` field once the server keeps it (the games room; nothing is sent while the read said
 * `kept: false`). Per year the copy with the newer `at` wins.
 *
 * The dev server's previews (`?preview=predict-jan|predict-july|predict-reveal`) never save: they
 * keep their guesses in this tab only, July and December starting from made-up sealed ones.
 */

const deviceKey = (accountId: string | null) => `hannas-reading-list:guess:${accountId ?? 'guest'}`
const DEMO_KEY = 'hrl-dev-predict'

export type PredictPreview = 'predict-jan' | 'predict-july' | 'predict-reveal'

export function predictPreview(): PredictPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return p === 'predict-jan' || p === 'predict-july' || p === 'predict-reveal' ? p : null
}

const listeners = new Set<() => void>()
const cache = new Map<string, { text: string | null; value: Guesses | undefined }>()

function read(storage: 'local' | 'session', key: string): Guesses | undefined {
  let text: string | null = null
  try {
    text = (storage === 'local' ? globalThis.localStorage : globalThis.sessionStorage)?.getItem(key) ?? null
  } catch {
    text = null
  }
  const c = cache.get(`${storage}:${key}`)
  if (c && c.text === text) return c.value
  let value: Guesses | undefined
  try {
    value = text ? cleanGuesses(JSON.parse(text)) : undefined
  } catch {
    value = undefined
  }
  cache.set(`${storage}:${key}`, { text, value })
  return value
}

function write(storage: 'local' | 'session', key: string, g: Guesses | undefined) {
  try {
    const s = storage === 'local' ? globalThis.localStorage : globalThis.sessionStorage
    if (g) s?.setItem(key, JSON.stringify(g))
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

export interface PredictYear {
  guesses: Guesses | undefined
  /** one year's guesses changed (and `at` set to now) */
  change: (year: number, change: (now: YearGuess | undefined) => Omit<YearGuess, 'at'>) => void
}

export function usePredictYear(accountId: string | null): PredictYear {
  const preview = predictPreview()
  const room = useGamesRoom(accountId)
  const key = preview ? `${DEMO_KEY}:${preview}` : deviceKey(accountId)
  const storage = preview ? 'session' : 'local'
  const here = useSyncExternalStore(
    subscribe,
    () => read(storage, key),
    () => undefined,
  )
  // the previews lend made-up sealed guesses for 2027, from the address only
  const [lent] = useState<Guesses | undefined>(() => (preview && preview !== 'predict-jan' ? { 2027: { ...demoGuess(2027), at: 1 } } : undefined))
  const guesses = useMemo(() => (preview ? mergeGuesses(here, lent) : mergeGuesses(here, room.guess)), [preview, here, lent, room.guess])

  // a newer copy on this device goes up once the server keeps the field
  useEffect(() => {
    if (preview || !room.kept || !here) return
    const merged = mergeGuesses(room.guess, here)
    if (JSON.stringify(merged) !== JSON.stringify(room.guess)) room.change((r) => ({ ...r, guess: mergeGuesses(r.guess, here) }))
  }, [preview, room, here])

  const change = useCallback(
    (year: number, f: (now: YearGuess | undefined) => Omit<YearGuess, 'at'>) => {
      const now = read(storage, key)
      const base = preview ? mergeGuesses(now, lent) : mergeGuesses(now, room.read().guess)
      const next = mergeGuesses(base, { [year]: { ...f(base?.[year]), at: Math.max(Date.now(), (base?.[year]?.at ?? 0) + 1) } })
      write(storage, key, next)
      // never written to the server from a preview, nor while it doesn't keep the field
      if (!preview) room.change((r) => ({ ...r, guess: mergeGuesses(r.guess, next) }))
    },
    [preview, storage, key, lent, room],
  )

  return { guesses, change }
}
