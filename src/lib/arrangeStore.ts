/**
 * Her own arrangement of the shelf treasures (Hanna, 5 December 2026, "Arrange treasures"): which
 * treasures and holiday keepsakes she put where on the shelf herself, and which she moved back
 * into the collection. It rides in one small `arrange` key in the extras entry (D-0107), so the
 * server at Sander's home never changes and her phone and computer show the same shelf.
 *
 * `p`: the ones she placed, each `[treasure key, the book it stands after]`, oldest first, at most
 * 12 (as many as stand on the shelf); `h`: the ones she moved back into the collection, at most 16;
 * `u`: when she last changed it (ms). Two devices' copies merge as a whole, the newest change
 * winning: it is one arrangement, not a list of separate things. Under 3 kB with every key at its
 * longest; usually a few hundred bytes.
 *
 * No run-time imports, so `extras.ts` can use it without a cycle.
 */
export interface Arrangement {
  p: Array<[string, string]>
  h: string[]
  u: number
}

/** As many as stand on the shelf at once (shelfTreasures' ON_SHELF; a test keeps them equal). */
export const MAX_PLACED = 12
export const MAX_HIDDEN = 16
/** A treasure key longer than this is not kept. */
export const MAX_KEY = 80
/** A book id longer than this is not kept (hers are 36 characters). */
export const MAX_BOOK = 40
/** At most this many she placed herself next to one book (the shelf has room for two). */
export const PER_BOOK = 2

const okKey = (k: unknown): k is string => typeof k === 'string' && k.length > 0 && k.length <= MAX_KEY
const okBook = (k: unknown): k is string => typeof k === 'string' && k.length > 0 && k.length <= MAX_BOOK

/** Her arrangement made safe, or undefined. An empty one is kept (with its time): "Let the shelf choose" on one device wins over an older arrangement on another. */
export function cleanArrangement(raw: unknown): Arrangement | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { p, h, u } = raw as Record<string, unknown>
  if (!(typeof u === 'number' && Number.isFinite(u) && u > 0)) return undefined
  const seen = new Set<string>()
  const placed: Array<[string, string]> = []
  for (const e of Array.isArray(p) ? p : []) {
    if (!Array.isArray(e) || e.length !== 2 || !okKey(e[0]) || !okBook(e[1]) || seen.has(e[0])) continue
    seen.add(e[0])
    placed.push([e[0], e[1]])
  }
  const hidden: string[] = []
  for (const k of Array.isArray(h) ? h : []) {
    if (!okKey(k) || seen.has(k)) continue
    seen.add(k)
    hidden.push(k)
  }
  return { p: placed.slice(-MAX_PLACED), h: hidden.slice(-MAX_HIDDEN), u: Math.round(u) }
}

/** Two devices' copies as one: the newest change wins. */
export function mergeArrangement(a: Arrangement | undefined, b: Arrangement | undefined): Arrangement | undefined {
  const x = cleanArrangement(a)
  const y = cleanArrangement(b)
  if (!x) return y
  if (!y) return x
  return y.u > x.u ? y : x
}

/** What to save back after loading: the newer copy kept here, when the server's is older. */
export function arrangementToSaveBack(server: Arrangement | undefined, here: Arrangement | undefined): Arrangement | undefined {
  const merged = mergeArrangement(server, here)
  return JSON.stringify(merged ?? null) === JSON.stringify(cleanArrangement(server) ?? null) ? undefined : merged
}

/**
 * She puts treasure `key` next to book `bookId`: it is hers there now (and no longer in the
 * collection). A third next to the same book bumps the oldest of the two she put there before; a
 * 13th bumps her oldest placing (that one is chosen by the shelf again).
 */
export function placeTreasure(a: Arrangement | undefined, key: string, bookId: string, now = Date.now()): Arrangement | undefined {
  if (!okKey(key) || !okBook(bookId)) return cleanArrangement(a)
  let p = (a?.p ?? []).filter(([k]) => k !== key)
  const here = p.filter(([, b]) => b === bookId)
  if (here.length >= PER_BOOK) {
    const bump = here[0][0]
    p = p.filter(([k]) => k !== bump)
  }
  p = [...p, [key, bookId] as [string, string]].slice(-MAX_PLACED)
  const h = (a?.h ?? []).filter((k) => k !== key)
  return cleanArrangement({ p, h, u: Math.max(now, (a?.u ?? 0) + 1) })
}

/** She moves treasure `key` back into the collection: it stays off the shelf until she puts it back. */
export function treasureToCollection(a: Arrangement | undefined, key: string, now = Date.now()): Arrangement | undefined {
  if (!okKey(key)) return cleanArrangement(a)
  const p = (a?.p ?? []).filter(([k]) => k !== key)
  const h = [...(a?.h ?? []).filter((k) => k !== key), key].slice(-MAX_HIDDEN)
  return cleanArrangement({ p, h, u: Math.max(now, (a?.u ?? 0) + 1) })
}

/**
 * "Let the shelf choose": nothing of hers is kept, the newest stand on the shelf again. Kept as an
 * empty arrangement with its time (not deleted), so another device's older one doesn't come back.
 */
export const clearArrangement = (a: Arrangement | undefined, now = Date.now()): Arrangement => ({ p: [], h: [], u: Math.max(now, (a?.u ?? 0) + 1) })
