import type { Book } from '../library'
import { hash } from '../seeded'
import { CODES, FRIENDS_AT_START, MAX_POSTCARDS_ROOM } from './store'
import type { Post } from './store'

/**
 * Goodnight postcards (Hanna, 14 December 2026, T-0225): the first sleep read of each week brings
 * one goodnight postcard from a post friend, curled up sleepy with a little night wish. It is pinned
 * on the corkboard that week and kept with her other postcards.
 *
 * Nothing is saved: the cards are worked out from her reading log (the nights she read a sleep read,
 * and the days she finished one), so the `games` field and the extras stay exactly as they are and
 * her saved postcards load unchanged. They start in the week the plan was made, so she isn't sent a
 * whole year of cards at once.
 */

/** The first week with goodnight postcards: the Monday of the week Hanna asked for them. */
export const GOODNIGHT_FROM = '2026-12-14'

export interface Goodnight {
  /** the Monday of its week, yyyy-mm-dd */
  week: string
  /** the night of that week's first sleep read, yyyy-mm-dd */
  day: string
  /** who sent it: a post friend's CODES character */
  who: string
  /** which night wish (a place in NIGHT_WISHES) */
  wish: number
}

/** Little night wishes, one on each goodnight postcard. */
export const NIGHT_WISHES: readonly string[] = [
  'May your dreams be as soft as a new blanket.',
  'I wish you a moonbeam on your pillow and a star for every page.',
  'Sleep tight, and may the next chapter wait for you kindly.',
  'May your tea stay warm and your toes stay cosy.',
  'I hope you dream of quiet libraries and friendly dragons.',
  'Wishing you the gentlest night and the sleepiest yawn.',
  'May the owls hum you a lullaby tonight.',
  'I wish you a dream with a happy ending.',
  'Rest well. The stars are keeping watch over your bookshelf.',
  'May you drift off in the middle of a lovely sentence.',
  'Wishing you a cloud-soft night and a slow, sunny morning.',
  'Goodnight! May your dreams smell of hot cocoa and pine.',
]

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** The Monday of a day's week (yyyy-mm-dd). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

/** The nights she read a sleep read: reading logged on it, or finished it. `sleep`: her sleep reads' ids. */
export function sleepNights(books: readonly Book[], sleep: ReadonlySet<string>): string[] {
  const days = new Set<string>()
  for (const b of books) {
    if (!sleep.has(b.id)) continue
    for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0 && DAY_RE.test(day)) days.add(day)
    for (const day of b.finished ?? []) if (DAY_RE.test(day)) days.add(day)
  }
  return [...days].sort()
}

/**
 * Her goodnight postcards, newest first: one for every week (from GOODNIGHT_FROM, up to today) with
 * a sleep read in it, dated to that week's first one. The sender is one of the four friends who write
 * from the start, the same on every device and never changing later: picking from the friends who
 * have written by now would change the sender of cards she already has as she posts more parcels.
 * `_post` is kept so the callers stay as they are.
 */
export function goodnightCards(books: readonly Book[], sleep: ReadonlySet<string>, _post: Post | undefined, today: string): Goodnight[] {
  const first = new Map<string, string>()
  for (const day of sleepNights(books, sleep)) {
    if (day < GOODNIGHT_FROM || day > today) continue
    const week = mondayOf(day)
    if (!first.has(week)) first.set(week, day)
  }
  return [...first.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, MAX_POSTCARDS_ROOM)
    .map(([week, day]) => ({ week, day, who: CODES[hash(`goodnight:${week}`) % FRIENDS_AT_START], wish: hash(`goodnight-wish:${week}`) % NIGHT_WISHES.length }))
}

/** This week's goodnight postcard, pinned on the corkboard, or undefined before its first sleep read. */
export const thisWeeksGoodnight = (cards: readonly Goodnight[], today: string): Goodnight | undefined => cards.find((c) => c.week === mondayOf(today))

/** One postcard on the album wall: a thank-you postcard (packed) or a goodnight one. */
export type AlbumCard = { kind: 'thanks'; packed: string; day: string } | { kind: 'goodnight'; card: Goodnight; day: string }

/**
 * Her postcards together, newest first, at most `max`: the thank-you postcards she saved (oldest
 * first in `post.c`, their days packed in) and the goodnight ones. On one day the thank-you card
 * comes first.
 */
export function albumCards(thanks: readonly { packed: string; day: string }[], goodnight: readonly Goodnight[], max = MAX_POSTCARDS_ROOM): AlbumCard[] {
  const all: AlbumCard[] = [
    ...thanks.map((t, i) => ({ kind: 'thanks' as const, packed: t.packed, day: t.day, i })),
    ...goodnight.map((card) => ({ kind: 'goodnight' as const, card, day: card.day, i: -1 })),
  ]
    .sort((a, b) => b.day.localeCompare(a.day) || (a.kind === b.kind ? b.i - a.i : a.kind === 'thanks' ? -1 : 1))
    .slice(0, max)
  return all.map((c) => (c.kind === 'thanks' ? { kind: 'thanks', packed: c.packed, day: c.day } : { kind: 'goodnight', card: c.card, day: c.day }))
}
