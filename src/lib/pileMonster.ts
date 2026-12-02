import type { Book } from './library'
import { localDay } from './library'
import { onThePile, pileFinishDays, pileJoins } from './someday'

/**
 * The pile monster (Hanna, 2 December 2026): a cute little monster in the pile block, made of her
 * pile books' spines. Its size is her pile (only books on the pile, never Someday); a book finished
 * from the pile makes it shrink with a happy munch, a book joining the pile makes it gulp and grow
 * a bit, days without reading only make it sleepy. Nothing is saved: what it last showed on this
 * device is a "seen" mark in localStorage, so the munch plays once per device.
 */

/** The monster's scale with an empty pile: tiny and happy. */
export const EMPTY_SCALE = 0.45
/** The scale with one book. */
export const MIN_SCALE = 0.55
/** The scale from this many books on: it never outgrows the card. */
export const FULL_AT = 40

/**
 * The monster's size for a pile of `count` books, from EMPTY_SCALE (empty) through MIN_SCALE (1
 * book) to 1 (FULL_AT books or more). It grows fast at first and slower later (a square root), so
 * every book shows but a big pile still fits.
 */
export function monsterScale(count: number): number {
  if (!(count > 0)) return EMPTY_SCALE
  const t = Math.min(1, Math.sqrt((count - 1) / (FULL_AT - 1)))
  return Math.round((MIN_SCALE + (1 - MIN_SCALE) * t) * 1000) / 1000
}

/** "12 books to munch", "1 book to munch", and a party line when the pile is empty. */
export function munchLine(count: number): string {
  if (count <= 0) return 'All munched: your pile is empty! 🎉'
  return `${count} ${count === 1 ? 'book' : 'books'} to munch`
}

const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000

/** Whole days since the last reading day up to `today` (0 = read today); undefined when she never read. */
export function daysSinceReading(readDays: Iterable<string>, today = localDay()): number | undefined {
  let last: string | undefined
  for (const d of readDays) if (d <= today && (!last || d > last)) last = d
  return last === undefined ? undefined : Math.round(dayNumber(today) - dayNumber(last))
}

/** How it feels: a party when the pile is empty, else awake or (a bit / very) sleepy. Never cross. */
export type MonsterMood = 'party' | 'awake' | 'drowsy' | 'sleepy'

/**
 * The monster's mood: party with an empty pile; drowsy (droopy eyes) after 2 days without reading,
 * sleepy (droopy eyes and zzz) after 4. Days without reading never change its size.
 */
export function monsterMood(count: number, daysWithout: number | undefined): MonsterMood {
  if (count <= 0) return 'party'
  if (daysWithout === undefined) return 'awake'
  if (daysWithout >= 4) return 'sleepy'
  if (daysWithout >= 2) return 'drowsy'
  return 'awake'
}

/** What the monster last showed on this device. */
export interface MonsterSeen {
  /** books on the pile */
  count: number
  /** finishes from the pile so far (pileFinishDays) */
  finishes: number
  /** joins to the pile so far (pileJoins) */
  joins: number
  /** the empty-pile party has played (cleared again once the pile has books) */
  party?: boolean
}

/** What it is now, worked out from her books. */
export function monsterNow(books: readonly Book[], today = localDay()): MonsterSeen {
  return {
    count: books.filter(onThePile).length,
    finishes: pileFinishDays(books, today).length,
    joins: pileJoins(books, today).length,
  }
}

export interface MonsterChange {
  /** munch: a pile book was finished; gulp: a book joined the pile; none: nothing to play */
  event: 'munch' | 'gulp' | 'none'
  /** the size to start from before easing to the new size */
  fromCount: number
  /** throw the empty-pile confetti now */
  party: boolean
  /** the mark to remember on this device */
  seen: MonsterSeen
}

/**
 * What changed since this device last saw the monster. The first time (nothing seen) nothing
 * plays, it only remembers. A finish wins over a join (both since last time: it munches). The
 * empty-pile party plays once, and again only after the pile had books in between.
 */
export function monsterChange(prev: MonsterSeen | undefined, now: MonsterSeen): MonsterChange {
  const party = now.count === 0 && !prev?.party
  const seen: MonsterSeen = { ...now, party: now.count === 0 ? true : undefined }
  if (!prev) return { event: 'none', fromCount: now.count, party, seen }
  const event = now.finishes > prev.finishes ? 'munch' : now.joins > prev.joins ? 'gulp' : 'none'
  return { event, fromCount: event === 'none' ? now.count : prev.count, party, seen }
}

/** Mixes a hex colour toward white, for the monster's pastel spines. A bad colour gives soft lilac. */
export function pastel(hex: string, amount = 0.45): string {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim())
  if (!m) return '#d9c8f0'
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  const mix = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16)
    return Math.round(v + (255 - v) * amount)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${mix(0)}${mix(2)}${mix(4)}`
}

/** Soft colours for a monster with an empty pile. */
export const EMPTY_SPINES = ['#f7c6d9', '#c9e7d6', '#d9c8f0', '#fde2b8']

/** The pastel spine colours its body is made of: her pile books, newest first, at most `max`. */
export function monsterSpines(books: readonly Book[], max = 14): string[] {
  const pile = books.filter(onThePile).sort((a, b) => b.addedAt - a.addedAt || a.id.localeCompare(b.id))
  if (pile.length === 0) return EMPTY_SPINES
  return pile.slice(0, max).map((b) => pastel(b.color))
}

const SEEN_KEY = 'pileMonster.seen'

/** This device's seen mark, read safely. */
export function readMonsterSeen(): MonsterSeen | undefined {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (!raw) return undefined
    const v = JSON.parse(raw) as Partial<MonsterSeen>
    if (typeof v.count !== 'number' || typeof v.finishes !== 'number' || typeof v.joins !== 'number') return undefined
    return { count: v.count, finishes: v.finishes, joins: v.joins, party: v.party === true ? true : undefined }
  } catch {
    return undefined
  }
}

export function writeMonsterSeen(seen: MonsterSeen) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  } catch {
    /* storage blocked: it holds for this visit */
  }
}
