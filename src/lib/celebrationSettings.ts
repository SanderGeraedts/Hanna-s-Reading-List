import { isBirthday } from './birthday'
import { isCelebrationId } from './celebrations'
import type { CelebrationId } from './celebrations'

/**
 * Her celebration settings, kept only on this device (like her birthday, D-0039): the
 * celebrations she switched off in 🎨 (all are on by default) and her dog's birthday (`MM-DD`, a
 * day and a month, never a name). Nothing here is part of the shelf, the account or anything sent
 * to the server, so it needs nothing new from the server at Sander's home. Blocked storage or a
 * bad value reads as the defaults, and nothing here throws.
 */

export const CELEBRATIONS_KEY = 'hannas-reading-list:celebrations'

export interface StoredCelebrations {
  /** the celebrations switched off */
  off: CelebrationId[]
  /** her dog's birthday, `MM-DD` */
  dog?: string
}

/** A stored value made safe: unknown ids dropped, a bad dog birthday left out. */
export function cleanCelebrations(raw: unknown): StoredCelebrations {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const off = Array.isArray(r.off) ? [...new Set(r.off.filter(isCelebrationId))] : []
  return isBirthday(r.dog) ? { off, dog: r.dog } : { off }
}

let cache: { text: string | null; value: StoredCelebrations } | null = null

/** This device's celebration settings (the same object while nothing changes, for React). */
export function readCelebrations(): StoredCelebrations {
  let text: string | null = null
  try {
    text = globalThis.localStorage?.getItem(CELEBRATIONS_KEY) ?? null
  } catch {
    text = null
  }
  if (cache && cache.text === text) return cache.value
  let value: StoredCelebrations
  try {
    value = cleanCelebrations(text ? JSON.parse(text) : null)
  } catch {
    value = { off: [] }
  }
  cache = { text, value }
  return value
}

const listeners = new Set<() => void>()

/** Be told when the settings change (here, or in another tab); returns the unsubscribe. */
export function subscribeCelebrations(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === CELEBRATIONS_KEY || e.key === null) listener()
  }
  globalThis.addEventListener?.('storage', onStorage)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener?.('storage', onStorage)
  }
}

/** Keep the settings on this device. True when they were stored. */
export function writeCelebrations(next: StoredCelebrations): boolean {
  let stored = false
  const clean = cleanCelebrations(next)
  try {
    globalThis.localStorage?.setItem(CELEBRATIONS_KEY, JSON.stringify(clean))
    stored = true
  } catch {
    // blocked storage: the change simply isn't kept
  }
  for (const l of listeners) l()
  return stored
}

/** Switch one celebration on or off. */
export function setCelebrationOn(current: StoredCelebrations, id: CelebrationId, on: boolean): StoredCelebrations {
  const off = current.off.filter((x) => x !== id)
  return { ...current, off: on ? off : [...off, id] }
}
