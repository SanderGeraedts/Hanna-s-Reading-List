import type { ThingKind } from './roomThings'
import type { Book } from './library'
import { timesRead } from './library'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'
import { DOG_BEST_FRIEND } from './shelfLife'
import type { KeepsakeModel } from './keepsakeModels'

/**
 * Shelf treasures (Hanna, 29 November 2026, docs/handover-2026-11-29.md "The shelf — Hanna's
 * choices"): little objects she EARNS on the shelf, on top of the decorations she buys in the shop.
 *
 * - a keepsake from a 5-star book, standing next to it: what it is comes from its genres and tropes
 *   (a sword for fantasy, a teacup for a cosy read, a magnifying glass for a mystery, …);
 * - a little trophy at the end of a series she finished (every book of it on her shelf read);
 * - milestone pieces at 25, 50 and 100 finished books (a lamp, a globe, a stack of gold books),
 *   next to the book that made the number;
 * - her dog as a bookend at Best friend: that one already stands among the bookends (shelfLife),
 *   so it only shows in the collection here.
 *
 * Sleep reads never count, and neither do wishes. Everything is worked out from her books (and her
 * dog's friendship); nothing is saved. Only the 12 newest stand on the shelf (a phone's budget); the
 * older ones move to the "Shelf treasures" collection by themselves.
 */

export type KeepsakeKind = 'sword' | 'teacup' | 'magnifier' | 'rocket' | 'ghost' | 'heart' | 'compass' | 'quill'
export type MilestoneKind = 'lamp' | 'globe' | 'gold-books'
/** what a treasure from her books is */
export type BookTreasureKind = KeepsakeKind | MilestoneKind | 'trophy'
/** what stands on the shelf: a treasure from her books, or a holiday keepsake (5 Dec 2026, keepsakeModels) */
export type TreasureKind = BookTreasureKind | KeepsakeModel | ThingKind

export interface Treasure {
  /** stable key */
  key: string
  /** `celebration`: a holiday keepsake (shelfArrange, Hanna 5 Dec 2026) */
  group: 'keepsake' | 'series' | 'milestone' | 'celebration'
  kind: TreasureKind
  /** its emoji in the collection */
  emoji: string
  /** what she sees in the collection, e.g. "A sword from The Hobbit" */
  label: string
  /** the book(s) it stands next to: one book, or every book of a finished series (the shelf puts it after the last) */
  bookIds: string[]
  /** the day she earned it (yyyy-mm-dd), '' when her books have no finish day for it */
  day: string
  /** a holiday keepsake stands on the shelf by itself up to this day (the holiday + 2 weeks) */
  until?: string
}

/** How many treasures stand on the shelf at once; the older ones are in the collection. */
export const ON_SHELF = 12

/** Finished-book milestones and their pieces. */
export const MILESTONES: ReadonlyArray<readonly [number, MilestoneKind]> = [
  [25, 'lamp'],
  [50, 'globe'],
  [100, 'gold-books'],
]

export const TREASURE_NAMES: Record<BookTreasureKind, string> = {
  sword: 'A sword',
  teacup: 'A teacup',
  magnifier: 'A magnifying glass',
  rocket: 'A little rocket',
  ghost: 'A friendly ghost',
  heart: 'A heart',
  compass: 'A compass',
  quill: 'A quill',
  trophy: 'A series trophy',
  lamp: 'A reading lamp',
  globe: 'A globe',
  'gold-books': 'A stack of gold books',
}

export const TREASURE_EMOJI: Record<BookTreasureKind | 'dog', string> = {
  sword: '⚔️',
  teacup: '🍵',
  magnifier: '🔍',
  rocket: '🚀',
  ghost: '👻',
  heart: '💖',
  compass: '🧭',
  quill: '🪶',
  trophy: '🏆',
  lamp: '💡',
  globe: '🌍',
  'gold-books': '📚',
  dog: '🐶',
}

/**
 * Which keepsake a book gives, by its genres and tropes, the first rule that fits; a quill when none
 * does (a classic, a poem, a memoir, or a book without genres).
 */
const KEEPSAKE_RULES: ReadonlyArray<readonly [KeepsakeKind, RegExp, RegExp | null]> = [
  // [kind, genres, tropes]
  ['teacup', /cosy|cozy|feel[- ]?good|humou?r/i, /found family/i],
  ['magnifier', /myster|crime|thriller|detective/i, /locked room|heist|unreliable narrator/i],
  ['sword', /fantas|mytholog/i, /chosen one|quest/i],
  ['rocket', /science fiction|sci-?fi|dystop/i, /time loop/i],
  ['ghost', /horror|ghost|paranormal/i, null],
  ['heart', /romance|romantasy/i, /lovers|fake dating|slow burn|only one bed|second chance|marriage of convenience|grumpy|forced proximity|love triangle/i],
  ['compass', /adventure|historical/i, /dual timeline/i],
]

export function keepsakeKind(book: Book): KeepsakeKind {
  const genres = book.genres ?? []
  const tropes = book.tropes ?? []
  for (const [kind, g, t] of KEEPSAKE_RULES) {
    if (genres.some((x) => g.test(x)) || (t && tropes.some((x) => t.test(x)))) return kind
  }
  return 'quill'
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const daysOf = (b: Book) => (b.finished ?? []).filter((d) => DAY.test(d)).sort()
/** The day she first finished it ('' when unknown). */
const firstDay = (b: Book) => daysOf(b)[0] ?? ''
/** The day she last finished it ('' when unknown). */
const lastDay = (b: Book) => daysOf(b).at(-1) ?? ''

/** A finished book that counts: read at least once, not a wish, not a sleep read. */
function countedBooks(books: readonly Book[]): Book[] {
  const sleep = sleepReadIds(books as Book[])
  return books.filter((b) => !b.wish && !sleep.has(b.id) && timesRead(b) > 0)
}

/** Every treasure she has earned, newest first (undated ones last, the same order every time). */
export function shelfTreasures(books: readonly Book[]): Treasure[] {
  const counted = countedBooks(books)
  const out: Treasure[] = []

  // 1. a keepsake for every 5-star book
  for (const b of counted) {
    if ((b.rating ?? 0) < 5) continue
    const kind = keepsakeKind(b)
    out.push({ key: `keepsake:${b.id}`, group: 'keepsake', kind, emoji: TREASURE_EMOJI[kind], label: `${TREASURE_NAMES[kind]} from ${b.title}`, bookIds: [b.id], day: lastDay(b) })
  }

  // 2. a trophy for every finished series (at least two of its books on her shelf, all read)
  const groups = seriesGroups(books as Book[])
  const countedIds = new Set(counted.map((b) => b.id))
  const series = new Map<string, { name: string; ids: string[]; done: boolean; day: string }>()
  for (const b of books) {
    if (b.wish) continue
    const g = groups.get(b.id)
    if (!g?.key) continue
    const s = series.get(g.key) ?? { name: g.name, ids: [], done: true, day: '' }
    s.ids.push(b.id)
    s.done &&= countedIds.has(b.id)
    const d = firstDay(b)
    if (d > s.day) s.day = d
    series.set(g.key, s)
  }
  for (const [key, s] of series) {
    if (!s.done || s.ids.length < 2) continue
    out.push({ key: `series:${key}`, group: 'series', kind: 'trophy', emoji: TREASURE_EMOJI.trophy, label: `A trophy for finishing ${s.name}`, bookIds: s.ids, day: s.day })
  }

  // 3. milestone pieces, next to the book that made the number
  const inOrder = [...counted].sort((a, b) => firstDay(a).localeCompare(firstDay(b)) || a.id.localeCompare(b.id))
  for (const [n, kind] of MILESTONES) {
    const b = inOrder[n - 1]
    if (!b) continue
    out.push({ key: `milestone:${n}`, group: 'milestone', kind, emoji: TREASURE_EMOJI[kind], label: `${TREASURE_NAMES[kind]} for ${n} finished books (${b.title})`, bookIds: [b.id], day: firstDay(b) })
  }

  return out.sort((a, b) => b.day.localeCompare(a.day) || a.key.localeCompare(b.key))
}

/** The treasures that stand on the shelf (the 12 newest) and the ones in the collection. */
export function splitTreasures(all: readonly Treasure[]): { shelf: Treasure[]; collection: Treasure[] } {
  return { shelf: all.slice(0, ON_SHELF), collection: all.slice(ON_SHELF) }
}

/** Her dog's bookend, earned at Best friend (the bookend itself is drawn with the others, shelfLife). */
export const dogBookendEarned = (dogPoints: number | undefined) => (dogPoints ?? 0) >= DOG_BEST_FRIEND

/** What the shelf layout needs: where each treasure goes, what it is and which one (to pick it up in Arrange treasures). */
export interface TreasurePlace {
  kind: TreasureKind
  /** it stands after the last of these books on the shelf; none: after the last book of the shelf */
  bookIds: string[]
  /** the treasure's key (left out: the kind) */
  key?: string
}

export const treasurePlaces = (shelf: readonly Treasure[]): TreasurePlace[] => shelf.map((t) => ({ kind: t.kind, bookIds: t.bookIds, key: t.key }))

/**
 * Which book each treasure stands after, for books in shelf order: a one-book treasure after its
 * book, a series trophy after the series' last book on the shelf. Books that aren't on the shelf
 * (a filter, a different arrangement) simply take theirs with them. Up to two by one book; the
 * first ones in `places` win (Arrange treasures puts the ones she placed herself first). A
 * treasure with no book (a holiday keepsake) stands after the shelf's last book.
 */
export function treasureAnchors(order: readonly Book[], places: readonly TreasurePlace[], perBook = 2): Map<string, TreasurePlace[]> {
  const index = new Map(order.map((b, i) => [b.id, i]))
  const out = new Map<string, TreasurePlace[]>()
  for (const p of places) {
    let best = p.bookIds.length ? -1 : order.length - 1
    for (const id of p.bookIds) best = Math.max(best, index.get(id) ?? -1)
    if (best < 0) continue
    const id = order[best].id
    const list = out.get(id) ?? []
    if (list.length >= perBook) continue
    list.push(p)
    out.set(id, list)
  }
  return out
}
