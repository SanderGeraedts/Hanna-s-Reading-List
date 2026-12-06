import type { Book } from './library'
import { hash, seeded } from './seeded'

/**
 * Bookbinding (Hanna, grilled 5 December 2026, T-0167): a cosy bindery on the 🎲 Games page where
 * she rebinds a finished book as a special edition. The binder suggests a random finished book;
 * she picks the cloth (a colour from a bookbinder palette of 16, or the book's own colour, in
 * linen, velvet, leather or a floral print) and the finishing (the title in foil, a ribbon
 * bookmark, plain or metal corners, a small emblem). Her newest 12 special editions (30 once the
 * server has the `games` field, T-0171) stand on a
 * special shelf; "Use this colour on my shelf" puts the cloth colour on the real book's spine and
 * "Back to old colour" takes it off again.
 *
 * Some things unlock over time: every second book she rebinds she picks 1 of 3 parcels (the other
 * two come back later). When a whole collection (cloth colours, cloth looks, foils, corners,
 * emblems) is unlocked, the dashboard says so until she taps Got it.
 *
 * Saved in the `games` field on the server when it has one (D-0136, T-0171), otherwise with her
 * shelf in the extras entry (D-0107) as `bind`; kept compact either way: indexes into the
 * fixed lists below and a short key per book (the first 6 characters of its id).
 *
 * Only a type import from the library, so extras.ts can import the cleaner without a cycle.
 */

/* ---- the fixed lists (their order is what is saved: only ever add at the end) ------------- */

export interface Swatch {
  name: string
  hex: string
}

/** The bookbinder palette: the first 8 from the start, the other 8 come in parcels. */
export const PALETTE: readonly Swatch[] = [
  { name: 'Forest green', hex: '#4f7a5c' },
  { name: 'Plum', hex: '#7d4f74' },
  { name: 'Navy', hex: '#3d5280' },
  { name: 'Rose', hex: '#d98ca0' },
  { name: 'Mustard', hex: '#d4a73c' },
  { name: 'Sage', hex: '#a3bf9d' },
  { name: 'Lavender', hex: '#b9a3dc' },
  { name: 'Cream', hex: '#efe3c8' },
  { name: 'Burgundy', hex: '#8c3b4a' },
  { name: 'Teal', hex: '#3f8a8c' },
  { name: 'Sky blue', hex: '#9cc4e4' },
  { name: 'Peach', hex: '#f2b48f' },
  { name: 'Blush', hex: '#f3c6cf' },
  { name: 'Mint', hex: '#a9dcc5' },
  { name: 'Butter', hex: '#f1dc8f' },
  { name: 'Charcoal', hex: '#4a4a52' },
]
export const START_COLOURS = 8
/** The cloth colour code for "the book's own colour" (always there). */
export const OWN = 16

export const LOOKS = ['Linen', 'Velvet', 'Leather', 'Floral print'] as const
export const FOILS: readonly Swatch[] = [
  { name: 'Gold', hex: '#e2bf62' },
  { name: 'Silver', hex: '#d6dbe3' },
  { name: 'Copper', hex: '#dc9a68' },
  { name: 'Rose gold', hex: '#eab3a4' },
]
export const CORNERS = ['Plain', 'Metal'] as const
export const EMBLEMS = ['Star', 'Heart', 'Moon', 'Flower', 'Crown', 'Key'] as const
/** The ribbon bookmark: always all free. */
export const RIBBONS: readonly Swatch[] = [
  { name: 'Red', hex: '#c8505e' },
  { name: 'Pink', hex: '#f0a3bd' },
  { name: 'Lilac', hex: '#b49be0' },
  { name: 'Blue', hex: '#7fa8dd' },
  { name: 'Green', hex: '#79b48f' },
  { name: 'Gold', hex: '#d9b45a' },
  { name: 'Cream', hex: '#f3ead6' },
  { name: 'Ink', hex: '#3b3340' },
]
/** The dark title plate the foil sits on, on the front and the spine, so every foil reads on every cloth. */
export const PLATE = '#2a2030'

/* ---- what unlocks ------------------------------------------------------------------------- */

export type Kind = 'colour' | 'look' | 'foil' | 'corner' | 'emblem'

export interface Unlock {
  kind: Kind
  /** its index in PALETTE, LOOKS, FOILS, CORNERS or EMBLEMS */
  i: number
}

/** The 19 things that come in parcels; bit k of `u` is UNLOCKS[k]. */
export const UNLOCKS: readonly Unlock[] = [
  ...Array.from({ length: 8 }, (_, k) => ({ kind: 'colour' as const, i: START_COLOURS + k })),
  { kind: 'look', i: 1 },
  { kind: 'look', i: 2 },
  { kind: 'look', i: 3 },
  { kind: 'foil', i: 1 },
  { kind: 'foil', i: 2 },
  { kind: 'foil', i: 3 },
  { kind: 'corner', i: 1 },
  { kind: 'emblem', i: 2 },
  { kind: 'emblem', i: 3 },
  { kind: 'emblem', i: 4 },
  { kind: 'emblem', i: 5 },
]
const ALL_BITS = (1 << UNLOCKS.length) - 1

/** What she has from the start, before any parcel. */
const START: Record<Kind, readonly number[]> = {
  colour: [0, 1, 2, 3, 4, 5, 6, 7],
  look: [0],
  foil: [0],
  corner: [0],
  emblem: [0, 1],
}

export const unlockName = (x: Unlock): string => {
  switch (x.kind) {
    case 'colour':
      return `${PALETTE[x.i].name} cloth`
    case 'look':
      return LOOKS[x.i]
    case 'foil':
      return `${FOILS[x.i].name} foil`
    case 'corner':
      return 'Metal corners'
    case 'emblem':
      return `A ${EMBLEMS[x.i].toLowerCase()} emblem`
  }
}

/* ---- saved with her shelf ------------------------------------------------------------------ */

export interface Bind {
  /** the moment of the last change (ms): the newest wins between two devices */
  s: number
  /** books rebound in all (a counter of its own: the shelf keeps only 12) */
  n: number
  /** what she unlocked from parcels: bit k is UNLOCKS[k] */
  u: number
  /** her special editions, oldest first (editionCode) */
  e: string[]
  /** collections whose "complete" line she said Got it to: bit k is COLLECTIONS[k] */
  g?: number
}

/** Kept in the extras entry: the newest 12 (room for the other keys there). */
export const MAX_EDITIONS = 12
/** Kept in the `games` field on the server once it has one (Q-004, D-0136, T-0171): the newest 30. */
export const MAX_EDITIONS_ROOM = 30

/** One special edition. */
export interface Edition {
  /** the first 6 characters of the book's id (bookKey) */
  key: string
  /** PALETTE index, or OWN for the book's own colour */
  colour: number
  look: number
  foil: number
  ribbon: number
  corner: number
  emblem: number
  /** the book's spine colour before "Use this colour on my shelf" ('#rrggbb'), while it can go back */
  old?: string
}

/** A book's short key in the saved editions: 6 characters from a hash of its id (ids that start alike still differ). */
export const bookKey = (id: string) => (hash(id) % 36 ** 6).toString(36).padStart(6, '0')

const EDITION_RE = /^([\w-]{1,6})\.([0-9a-g])([0-3])([0-3])([0-7])([01])([0-5])([0-9a-f]{6})?$/

/** 'a1b2c3.3' + look, foil, ribbon, corner, emblem + the old colour without '#': about 20 bytes. */
export function editionCode(x: Edition): string {
  const old = x.old ? normHex(x.old)?.slice(1) ?? '' : ''
  return `${x.key}.${x.colour.toString(17)}${x.look}${x.foil}${x.ribbon}${x.corner}${x.emblem}${old}`
}

export function readEdition(code: string): Edition | null {
  const m = EDITION_RE.exec(code)
  if (!m) return null
  return {
    key: m[1],
    colour: parseInt(m[2], 17),
    look: Number(m[3]),
    foil: Number(m[4]),
    ribbon: Number(m[5]),
    corner: Number(m[6]),
    emblem: Number(m[7]),
    ...(m[8] && { old: `#${m[8]}` }),
  }
}

/** '#c46' or '#CC4466' → '#cc4466'; anything else → null. */
export function normHex(c: string | undefined): string | null {
  if (typeof c !== 'string') return null
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim())
  if (!m) return null
  const h = m[1].toLowerCase()
  return `#${h.length === 3 ? [...h].map((d) => d + d).join('') : h}`
}

/** A saved `bind` made safe: numbers in range, editions each once per book (the newest), the newest `max`; undefined when empty. */
export function cleanBind(raw: unknown, max = MAX_EDITIONS): Bind | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const s = typeof r.s === 'number' && Number.isFinite(r.s) && r.s >= 0 ? Math.round(r.s) : 0
  const n = Number.isInteger(r.n) && (r.n as number) >= 0 && (r.n as number) <= 100_000 ? (r.n as number) : 0
  const u = Number.isInteger(r.u) && (r.u as number) >= 0 ? (r.u as number) & ALL_BITS : 0
  const g = Number.isInteger(r.g) && (r.g as number) > 0 ? (r.g as number) & ((1 << COLLECTIONS.length) - 1) : 0
  const list: string[] = []
  if (Array.isArray(r.e)) {
    const seen = new Set<string>()
    // the newest of each book wins: walk from the end
    for (let k = r.e.length - 1; k >= 0; k--) {
      const code = r.e[k]
      if (typeof code !== 'string') continue
      const x = readEdition(code)
      if (!x || seen.has(x.key)) continue
      seen.add(x.key)
      list.unshift(editionCode(x))
    }
  }
  const e = list.slice(-max)
  if (n === 0 && u === 0 && e.length === 0 && g === 0) return undefined
  return { s, n, u, e, ...(g && { g }) }
}

/** Phone and computer: the newest change wins as a whole; at the same moment, the one with more books rebound. */
export function mergeBind(a: Bind | undefined, b: Bind | undefined, max = MAX_EDITIONS): Bind | undefined {
  const x = cleanBind(a, max)
  const y = cleanBind(b, max)
  if (!x || !y) return x ?? y
  if (x.s !== y.s) return x.s > y.s ? x : y
  return y.n > x.n ? y : x
}

/** What to save back after loading: this device's bindery, when it is newer than the server's. */
export function bindToSaveBack(server: Bind | undefined, here: Bind | undefined, max = MAX_EDITIONS): Bind | undefined {
  const merged = mergeBind(server, here, max)
  return JSON.stringify(merged ?? null) === JSON.stringify(cleanBind(server, max) ?? null) ? undefined : merged
}

const stamp = (b: Bind | undefined, now: number) => Math.max(now, (b?.s ?? 0) + 1)
const fresh = (): Bind => ({ s: 0, n: 0, u: 0, e: [] })

/* ---- what she has ------------------------------------------------------------------------ */

export const hasBit = (u: number, k: number) => ((u >> k) & 1) === 1

/** The indexes of a kind she can use now: the start set and what she unlocked. */
export function available(b: Bind | undefined, kind: Kind): number[] {
  const out = new Set(START[kind])
  UNLOCKS.forEach((x, k) => {
    if (x.kind === kind && hasBit(b?.u ?? 0, k)) out.add(x.i)
  })
  return [...out].sort((p, q) => p - q)
}

/** How many of a kind are still to come in parcels. */
export const stillLocked = (b: Bind | undefined, kind: Kind) => UNLOCKS.filter((x, k) => x.kind === kind && !hasBit(b?.u ?? 0, k)).length

const bitCount = (u: number) => {
  let c = 0
  for (let k = 0; k < UNLOCKS.length; k++) if (hasBit(u, k)) c++
  return c
}

/** Parcels waiting: one every second book rebound, as long as something is still locked. */
export function parcelsWaiting(b: Bind | undefined): number {
  const opened = bitCount(b?.u ?? 0)
  const earned = Math.floor((b?.n ?? 0) / 2)
  return Math.max(0, Math.min(earned - opened, UNLOCKS.length - opened))
}

/**
 * The three parcels on offer (fewer when fewer things are locked): picked from what is still
 * locked by a seed of how many she opened, so phone and computer offer the same three. The two she
 * leaves go back and can come again later.
 */
export function parcelOffer(b: Bind | undefined): number[] {
  if (parcelsWaiting(b) <= 0) return []
  const u = b?.u ?? 0
  const locked = UNLOCKS.map((_, k) => k).filter((k) => !hasBit(u, k))
  const rand = seeded(hash(`bind:${bitCount(u)}`))
  // a mix: one of each kind first where possible, so it isn't three colours at once
  for (let i = locked.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[locked[i], locked[j]] = [locked[j], locked[i]]
  }
  const out: number[] = []
  const kinds = new Set<Kind>()
  for (const k of locked) if (out.length < 3 && !kinds.has(UNLOCKS[k].kind)) (out.push(k), kinds.add(UNLOCKS[k].kind))
  for (const k of locked) if (out.length < 3 && !out.includes(k)) out.push(k)
  return out
}

/** She picked one of the parcels on offer. Unchanged when it isn't on offer. */
export function pickParcel(b: Bind | undefined, k: number, now: number): Bind | undefined {
  if (!parcelOffer(b).includes(k)) return b
  const base = b ?? fresh()
  return { ...base, u: base.u | (1 << k), s: stamp(b, now) }
}

/* ---- binding ----------------------------------------------------------------------------- */

/** Her finished books (read, or with a finish day), not wishes. */
export const finishedBooks = <B extends Pick<Book, 'status' | 'finished' | 'wish'>>(books: readonly B[]): B[] =>
  books.filter((x) => !x.wish && (x.status === 'read' || (x.finished?.length ?? 0) > 0))

/** The binder's suggestion: any finished book, at random, not `not` when there is another. */
export function suggest<B extends Pick<Book, 'id' | 'status' | 'finished' | 'wish'>>(books: readonly B[], not: string | null, rand: () => number = Math.random): B | null {
  const all = finishedBooks(books)
  const pool = all.length > 1 ? all.filter((x) => x.id !== not) : all
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null
}

export type Design = Omit<Edition, 'key' | 'old'>

export const defaultDesign = (): Design => ({ colour: OWN, look: 0, foil: 0, ribbon: 0, corner: 0, emblem: 0 })

/** Whether every choice in a design is hers to use now (the ribbon is always free). */
export function canUse(b: Bind | undefined, d: Design): boolean {
  return (
    (d.colour === OWN || available(b, 'colour').includes(d.colour)) &&
    available(b, 'look').includes(d.look) &&
    available(b, 'foil').includes(d.foil) &&
    available(b, 'corner').includes(d.corner) &&
    available(b, 'emblem').includes(d.emblem) &&
    d.ribbon >= 0 &&
    d.ribbon < RIBBONS.length
  )
}

/**
 * Bind a book: a new special edition at the end of the shelf, replacing that book's old one (its
 * old colour carried over, so "Back to old colour" still works); the oldest goes when one more than
 * `max` comes (12 in the extras entry, 30 in the `games` field).
 */
export function bindBook(b: Bind | undefined, bookId: string, d: Design, now: number, max = MAX_EDITIONS): Bind {
  const base = b ?? fresh()
  const key = bookKey(bookId)
  const before = base.e.map(readEdition).find((x) => x?.key === key)
  const edition: Edition = { key, ...d, ...(before?.old && { old: before.old }) }
  const e = [...base.e.filter((c) => readEdition(c)?.key !== key), editionCode(edition)].slice(-max)
  return { ...base, n: base.n + 1, e, s: stamp(b, now) }
}

/** A parcel comes with this binding: every second book. */
export const parcelEarnedBy = (n: number) => n > 0 && n % 2 === 0

/** Her special editions, newest last, each with its book (one she removed from the shelf is left out). */
export function editions<B extends Pick<Book, 'id'>>(b: Bind | undefined, books: readonly B[]): { edition: Edition; book: B }[] {
  const byKey = new Map<string, B>()
  for (const x of books) if (!byKey.has(bookKey(x.id))) byKey.set(bookKey(x.id), x)
  const out: { edition: Edition; book: B }[] = []
  for (const c of b?.e ?? []) {
    const edition = readEdition(c)
    const book = edition && byKey.get(edition.key)
    if (edition && book) out.push({ edition, book })
  }
  return out
}

/** The cloth colour of a design for a book: a palette colour, or the book's own. */
export const clothHex = (d: Pick<Design, 'colour'>, book: Pick<Book, 'color'>): string =>
  d.colour === OWN ? normHex(book.color) ?? '#b8a48c' : PALETTE[d.colour]?.hex ?? '#b8a48c'

/* ---- the colour on her shelf -------------------------------------------------------------- */

/** "Use this colour on my shelf": the patch for the book and the bindery remembering the old colour. Null when it is already that colour. */
export function colourOnShelf(b: Bind | undefined, book: Pick<Book, 'id' | 'color'>, now: number): { bind: Bind; color: string } | null {
  const key = bookKey(book.id)
  const codes = b?.e ?? []
  const at = codes.findIndex((c) => readEdition(c)?.key === key)
  const x = at >= 0 ? readEdition(codes[at]) : null
  if (!b || !x) return null
  const color = clothHex(x, book)
  const now0 = normHex(book.color)
  if (now0 === color) return null
  const old = x.old ?? now0 ?? undefined
  const e = [...codes]
  e[at] = editionCode({ ...x, ...(old && { old }) })
  return { bind: { ...b, e, s: stamp(b, now) }, color }
}

/** "Back to old colour": the old colour for the book, forgotten in the bindery. Null without one. */
export function backToOld(b: Bind | undefined, bookId: string, now: number): { bind: Bind; color: string } | null {
  const key = bookKey(bookId)
  const codes = b?.e ?? []
  const at = codes.findIndex((c) => readEdition(c)?.key === key)
  const x = at >= 0 ? readEdition(codes[at]) : null
  if (!b || !x?.old) return null
  const { old, ...rest } = x
  const e = [...codes]
  e[at] = editionCode(rest)
  return { bind: { ...b, e, s: stamp(b, now) }, color: old }
}

/* ---- collections complete (only on the dashboard) ----------------------------------------- */

export const COLLECTIONS: readonly { kind: Kind; line: string }[] = [
  { kind: 'colour', line: 'Every cloth colour in Bookbinding unlocked, time to ask for a new batch' },
  { kind: 'look', line: 'Every cloth look in Bookbinding unlocked, time to ask for a new batch' },
  { kind: 'foil', line: 'Every foil in Bookbinding unlocked, time to ask for a new batch' },
  { kind: 'corner', line: 'Every corner in Bookbinding unlocked, time to ask for a new batch' },
  { kind: 'emblem', line: 'Every emblem in Bookbinding unlocked, time to ask for a new batch' },
]

/** The collections complete that she hasn't said Got it to: their index in COLLECTIONS. */
export function completeLines(b: Bind | undefined): number[] {
  return COLLECTIONS.map((_, k) => k).filter((k) => stillLocked(b, COLLECTIONS[k].kind) === 0 && !hasBit(b?.g ?? 0, k))
}

/** Got it: that collection's line goes. */
export function gotIt(b: Bind | undefined, k: number, now: number): Bind | undefined {
  if (!b || k < 0 || k >= COLLECTIONS.length) return b
  return { ...b, g: (b.g ?? 0) | (1 << k), s: stamp(b, now) }
}
