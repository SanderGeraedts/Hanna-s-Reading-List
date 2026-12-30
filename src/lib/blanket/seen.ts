import { deviceStorage } from '../deviceStorage'
import type { Finish } from './finishes'

/**
 * Which squares she has already seen on this device (T-0293, D-0157): only those that came later are sewn
 * on. By book and which finish of it, so correcting a date doesn't sew a square again. Nothing of it goes
 * to the server.
 */

/** Per book the finishes she has seen: 1 is the first. */
type Seen = Record<string, number[]>
type Store = Pick<Storage, 'getItem' | 'setItem'>

/** A preview has a key of its own, so trying one never touches what she has seen. */
export const seenKey = (accountId: string | null, preview?: string | null) => (preview ? `hrl-dev-blanket-seen:${preview}` : `hannas-reading-list:blanket-seen:${accountId ?? 'guest'}`)

function parse(text: string | null): Seen | null {
  if (!text) return null
  try {
    const v = JSON.parse(text) as unknown
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null
    return Object.fromEntries(Object.entries(v).filter(([, n]) => Array.isArray(n))) as Seen
  } catch {
    return null
  }
}

/**
 * She looks at `shown`: gives the squares that are new to her, and remembers them. The first time on a
 * device, everything there is (`all`) counts as seen. When storage is blocked nothing is ever new.
 */
export function lookAt(all: readonly Finish[], shown: readonly Finish[], key: string, storage: Store | undefined = deviceStorage()): Finish[] {
  try {
    const had = parse(storage?.getItem(key) ?? null)
    const fresh = had ? shown.filter((f) => !had[f.id]?.includes(f.nth)) : []
    if (had && !fresh.length) return []
    const now: Seen = { ...had }
    for (const f of had ? fresh : all) now[f.id] = [...new Set([...(now[f.id] ?? []), f.nth])]
    storage?.setItem(key, JSON.stringify(now))
    return storage ? fresh : []
  } catch {
    // private mode or full storage: then nothing is sewn on
    return []
  }
}
