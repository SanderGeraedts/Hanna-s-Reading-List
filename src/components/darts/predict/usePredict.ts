import { useEffect, useSyncExternalStore } from 'react'
import { EMPTY_PREDICT, cleanPredict, mergePredict } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import { loadPredict, savePredict } from '#/server/games'

/**
 * The prediction brackets on this device (T-0170, D-0136): always kept here (one localStorage key),
 * and in the `games` field on the server at Sander's home once it has one. The newer copy by `at`
 * wins; nothing is ever sent when the server said it doesn't keep them. Blocked storage or a
 * server that can't be reached is quiet: the brackets work on this device.
 */

export const PREDICT_KEY = 'hannas-reading-list:darts-predict'

let cache: { text: string | null; value: Predict } | null = null
const listeners = new Set<() => void>()
/** what the server said: it keeps the brackets, it doesn't, or not asked yet */
let server: 'unknown' | 'kept' | 'not' = 'unknown'
let pushTimer: ReturnType<typeof setTimeout> | undefined

export function readPredict(): Predict {
  let text: string | null = null
  try {
    text = globalThis.localStorage?.getItem(PREDICT_KEY) ?? null
  } catch {
    text = null
  }
  if (cache && cache.text === text) return cache.value
  let value: Predict
  try {
    value = text ? cleanPredict(JSON.parse(text)) : EMPTY_PREDICT
  } catch {
    value = EMPTY_PREDICT
  }
  cache = { text, value }
  return value
}

function store(p: Predict) {
  try {
    globalThis.localStorage?.setItem(PREDICT_KEY, JSON.stringify(p))
  } catch {
    /* storage blocked: it lives until the page closes */
    cache = { text: null, value: p }
  }
  for (const l of listeners) l()
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => e.key === PREDICT_KEY && l()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

function pushSoon(now = false) {
  if (server !== 'kept') return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(
    () => {
      void savePredict({ data: readPredict() }).then(
        (a) => {
          if (!a.kept) server = 'not'
        },
        () => {
          /* offline: the device copy is newer, so it goes up at the next load */
        },
      )
    },
    now ? 0 : 800,
  )
}

/** A change she made: stamped with the time, kept on this device, and sent up when the server keeps it. */
export function writePredict(next: Predict) {
  store(cleanPredict({ ...next, at: Date.now() }))
  pushSoon()
}

export function usePredict(): [Predict, (next: Predict) => void] {
  const p = useSyncExternalStore(subscribe, readPredict, () => EMPTY_PREDICT)
  return [p, writePredict]
}

/** Meets the server once per account and whenever the page comes back into view. */
export function usePredictSync(accountId: string | null) {
  useEffect(() => {
    if (!accountId) {
      server = 'not'
      return
    }
    let live = true
    const pull = () =>
      loadPredict().then(
        (a) => {
          if (!live) return
          if (!a.kept) {
            server = 'not'
            return
          }
          server = 'kept'
          const device = readPredict()
          const m = mergePredict(device.at ? device : null, a.predict)
          if (m.value !== device && m.value.at !== device.at) store(m.value)
          if (m.up) pushSoon(true)
        },
        () => {
          /* not signed in on the server, or it can't be reached: this device keeps its own */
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
}
