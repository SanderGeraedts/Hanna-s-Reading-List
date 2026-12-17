/**
 * Her own things in the room (T-0227 part 3, Hanna 14 December 2026): a free starter set (a plant,
 * a candle, little bookends, a photo frame, a mug) and things unlocked by reading, that she puts on
 * the bookcase's shelves (after a book, like her treasures) or on the room's surfaces (the window
 * seat, the mantelpiece, the side table, the floor).
 *
 * Where she put them is saved **on this device only** (localStorage): Hanna chose that over the
 * nearly full synced extras, so the server at Sander's home never changes. Which things she has is
 * worked out from her books every time; nothing about them is saved anywhere else.
 */

/** The things' felt models (treasureModels.ts). */
export type ThingKind =
  | 'thing-plant'
  | 'thing-candle'
  | 'thing-bookends'
  | 'thing-photo'
  | 'thing-mug'
  | 'thing-lantern'
  | 'thing-teapot'
  | 'thing-fox'
  | 'thing-starlamp'

/** What unlocks a thing: what she has read so far. */
export interface ThingProgress {
  /** books she finished (re-reads not counted twice) */
  booksRead: number
  /** series she finished */
  seriesFinished: number
  /** books she read more than once */
  reread: number
}

export interface ThingDef {
  kind: ThingKind
  emoji: string
  name: string
  /** how she gets it, in plain words (shown while it is still locked) */
  how: string
  unlocked: (p: ThingProgress) => boolean
}

const always = () => true

export const THINGS: readonly ThingDef[] = [
  { kind: 'thing-plant', emoji: '🪴', name: 'A potted plant', how: 'Yours from the start', unlocked: always },
  { kind: 'thing-candle', emoji: '🕯️', name: 'A candle', how: 'Yours from the start', unlocked: always },
  { kind: 'thing-bookends', emoji: '📚', name: 'Little bookends', how: 'Yours from the start', unlocked: always },
  { kind: 'thing-photo', emoji: '🖼️', name: 'A photo frame', how: 'Yours from the start', unlocked: always },
  { kind: 'thing-mug', emoji: '☕', name: 'A mug', how: 'Yours from the start', unlocked: always },
  { kind: 'thing-lantern', emoji: '🏮', name: 'A lantern', how: 'Finish a series', unlocked: (p) => p.seriesFinished >= 1 },
  { kind: 'thing-teapot', emoji: '🫖', name: 'A teapot', how: 'Finish 10 books', unlocked: (p) => p.booksRead >= 10 },
  { kind: 'thing-fox', emoji: '🦊', name: 'A felt fox', how: 'Read a book again', unlocked: (p) => p.reread >= 1 },
  { kind: 'thing-starlamp', emoji: '⭐', name: 'A star lamp', how: 'Finish 50 books', unlocked: (p) => p.booksRead >= 50 },
]

export const THING_KINDS: ReadonlySet<string> = new Set(THINGS.map((t) => t.kind))

/** The key a thing has in Arrange treasures (never the same as a treasure's). */
export const thingKey = (kind: ThingKind) => `mine:${kind}`
export const kindOfKey = (key: string): ThingKind | undefined => {
  const k = key.startsWith('mine:') ? key.slice(5) : ''
  return THING_KINDS.has(k) ? (k as ThingKind) : undefined
}

/** The things she has now, in the catalogue's order. */
export const ownedThings = (p: ThingProgress): ThingDef[] => THINGS.filter((t) => t.unlocked(p))
/** The ones still to unlock, with how. */
export const lockedThings = (p: ThingProgress): ThingDef[] => THINGS.filter((t) => !t.unlocked(p))

// ---- where she put them --------------------------------------------------------------------

/** The room's surfaces, and how many things each holds. */
export type RoomSpot = 'seat' | 'mantel' | 'table' | 'floor'
export const SPOTS: Readonly<Record<RoomSpot, { label: string; emoji: string; holds: number }>> = {
  seat: { label: 'Window seat', emoji: '🪟', holds: 3 },
  mantel: { label: 'Mantelpiece', emoji: '🔥', holds: 4 },
  table: { label: 'Side table', emoji: '🛋️', holds: 2 },
  floor: { label: 'Floor', emoji: '🧺', holds: 3 },
}
export const SPOT_IDS = Object.keys(SPOTS) as RoomSpot[]

/** Where a thing is: after a book on the shelf, or on a room surface. */
export type ThingWhere = { book: string } | { spot: RoomSpot }

/** Her placements, oldest first: [kind, where]. */
export type Placements = Array<[ThingKind, ThingWhere]>

/** At most this many of her things on the bookcase at once, two by one book. */
export const MAX_ON_SHELF = 6
export const PER_BOOK = 2
/** A book id longer than this is not kept (hers are 36 characters). */
const MAX_BOOK = 40

export const STORAGE_KEY = 'hannas-reading-list:room-things'

const okWhere = (w: unknown): w is ThingWhere => {
  if (!w || typeof w !== 'object') return false
  const o = w as Record<string, unknown>
  if (typeof o.book === 'string') return o.book.length > 0 && o.book.length <= MAX_BOOK
  return typeof o.spot === 'string' && o.spot in SPOTS
}

/** Her placements made safe: known things, known places, each thing once, every limit kept. */
export function cleanPlacements(raw: unknown): Placements {
  const list = Array.isArray(raw) ? raw : []
  let out: Placements = []
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string' || !THING_KINDS.has(e[0]) || !okWhere(e[1])) continue
    const where: ThingWhere = 'book' in e[1] ? { book: e[1].book } : { spot: e[1].spot }
    out = placeThing(out, e[0] as ThingKind, where)
  }
  return out
}

const sameSpot = (a: ThingWhere, b: ThingWhere) => ('book' in a && 'book' in b && a.book === b.book) || ('spot' in a && 'spot' in b && a.spot === b.spot)

/**
 * She puts `kind` at `where` (it leaves wherever it was). A full surface, a book with two things
 * already, or a seventh thing on the bookcase bumps the oldest one there back into her collection.
 */
export function placeThing(list: Placements, kind: ThingKind, where: ThingWhere): Placements {
  if (!THING_KINDS.has(kind) || !okWhere(where)) return list
  let p = list.filter(([k]) => k !== kind)
  const holds = 'spot' in where ? SPOTS[where.spot].holds : PER_BOOK
  const here = p.filter(([, w]) => sameSpot(w, where))
  if (here.length >= holds) {
    const bump = here[0][0]
    p = p.filter(([k]) => k !== bump)
  }
  if ('book' in where) {
    const shelf = p.filter(([, w]) => 'book' in w)
    if (shelf.length >= MAX_ON_SHELF) {
      const bump = shelf[0][0]
      p = p.filter(([k]) => k !== bump)
    }
  }
  return [...p, [kind, where]]
}

/** She takes it back into her collection. */
export const removeThing = (list: Placements, kind: ThingKind): Placements => list.filter(([k]) => k !== kind)

/** Only the things she still has (a lock can't come back, but a catalogue change could drop one). */
export const ownedPlacements = (list: Placements, owned: readonly ThingDef[]): Placements => {
  const has = new Set(owned.map((t) => t.kind))
  return list.filter(([k]) => has.has(k))
}

/** The things on one surface, in the order she put them there (slot 0 first). */
export const onSpot = (list: Placements, spot: RoomSpot): ThingKind[] => list.filter(([, w]) => 'spot' in w && w.spot === spot).map(([k]) => k)

/** The things on the bookcase, as the shelf layout takes treasures: after their book. */
export const onShelf = (list: Placements): Array<{ kind: ThingKind; key: string; bookIds: string[] }> =>
  list.flatMap(([k, w]) => ('book' in w ? [{ kind: k, key: thingKey(k), bookIds: [w.book] }] : []))

/** Read her placements from this device (nothing, or something broken: none). */
export function loadPlacements(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Placements {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as { v?: unknown; p?: unknown }
    return parsed && parsed.v === 1 ? cleanPlacements(parsed.p) : []
  } catch {
    return []
  }
}

/** Keep her placements on this device. A full or blocked storage loses only this, quietly. */
export function savePlacements(list: Placements, storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage) {
  try {
    if (list.length === 0) storage?.removeItem(STORAGE_KEY)
    else storage?.setItem(STORAGE_KEY, JSON.stringify({ v: 1, p: cleanPlacements(list) }))
  } catch {
    // private browsing or a full storage: the room simply forgets
  }
}
