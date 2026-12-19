import type { Book } from './library'
import { formatsOf, localDay, timesRead } from './library'
import { AUDIO_FORMATS } from './listening'
import { bookKind } from './bookLooks'

/**
 * "Life on the shelf" (BOOKS B, Hanna's choices of 29 November 2026, docs/handover-2026-11-29.md
 * "How the books look"): gap piles, leaning books, bookends, the slim CD case next to a paper book
 * she also listens to, the just-read face-out and the book she is reading pulled out a little.
 *
 * Everything here is worked out when the shelf is drawn and never written to a book (D-0044): no
 * `pose`, no position. It is deterministic, so the same shelf always looks the same, and her own
 * pose choice always wins.
 */

/** A bookend: the little figure at the end of a row that holds the books up. */
export const BOOKEND = { w: 0.085, h: 0.16, d: 0.12, gap: 0.006 }

/** The slim CD case leaning next to a paper book she also has on Storytel or as an audiobook. */
export const SLIM_CD = { w: 0.205, h: 0.195, t: 0.016, lean: 0.14 }

/** A gap pile: 2–4 books, and a hand's width clear of the shelf above (never touching it). */
export const PILE = { min: 2, max: 4, clear: 0.03 }

/** About every other row with a CD case or box set has one leaning on its neighbour, room allowing (Hanna, 1 Dec). */
export const CD_LEAN_SHARE = 0.5

/** How far a leaning book tips (radians): a gentle 5–7.5°. */
export const LEAN = { min: 0.09, max: 0.13 }

/** How far the book she is reading now sticks out of the row, as if just put back. */
export const PULLED_OUT = 0.03

/**
 * The tiny, lived-in untidiness of every other standing book: pushed in a little or pulled forward
 * a few millimetres, a hair off upright (Hanna, 17 December 2026: a little lived-in).
 */
export const JITTER = { push: 0.009, tilt: 0.004 }

/**
 * A newly added book falling into its place (BOOKS B): how high above it still is, how long it
 * still waits for its turn (a batch falls one after another, like rain) and how fast it falls.
 */
export interface Drop {
  height: number
  wait: number
  speed: number
}

/**
 * One frame of a drop. While `held` (the Add or scan dialog is open, or another page covers the
 * shelf) nothing moves, not even the wait, so she sees the whole fall once the shelf shows again
 * (tester, 1 December). `skip` (she tapped the shelf) lands it at once. Changes `d` in place.
 */
export function stepDrop(d: Drop, dt: number, { held = false, skip = false }: { held?: boolean; skip?: boolean } = {}): Drop {
  if (d.height <= 0) return d
  if (skip) {
    d.height = 0
    return d
  }
  if (held) return d
  if (d.wait > 0) {
    d.wait = Math.max(0, d.wait - dt)
    return d
  }
  d.speed += 9.8 * 0.6 * dt
  d.height = Math.max(0, d.height - d.speed * dt)
  return d
}

/** How long her most recently finished book stands face-out as a "just read" display. */
export const JUST_READ_DAYS = 7

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

/** A paper book she also has on Storytel or as an audiobook: a slim CD case leans next to it. */
export function hasListenCopy(book: Book): boolean {
  if (bookKind(book) !== 'paper') return false
  const formats = formatsOf(book)
  return formats.some((f) => AUDIO_FORMATS.includes(f)) && formats.some((f) => !AUDIO_FORMATS.includes(f))
}

const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000

/**
 * Her most recently finished book, for a week after she finished it (sleep reads count: it's looks,
 * Hanna 29 November). Undefined when nothing was finished in the last 7 days, or when she is reading
 * it again. Ties go to the book that was finished last in the list, then the id, so it never flips.
 */
export function justReadBook(books: readonly Book[], today = localDay()): Book | undefined {
  const now = dayNumber(today)
  let best: { book: Book; day: string } | undefined
  for (const b of books) {
    if (b.wish || b.status !== 'read') continue
    const day = [...(b.finished ?? [])].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1)
    if (!day) continue
    const age = now - dayNumber(day)
    if (age < 0 || age >= JUST_READ_DAYS) continue
    if (!best || day > best.day || (day === best.day && b.id > best.book.id)) best = { book: b, day }
  }
  return best?.book
}

/**
 * A leaning book's centre and the room it takes, for a book `along` wide and `up` tall that tips by
 * `angle` radians: positive tips its top to the left (against its left neighbour), negative to the
 * right (against a bookend after it). `start` is where its room begins (the left neighbour's right
 * edge plus a hair); `contact` is the height of what it leans on.
 *
 * - Leaning left, it stands on its bottom-left corner and its left edge touches the neighbour's top
 *   corner (or its own top corner touches a taller neighbour): a shorter neighbour gets overhung.
 * - Leaning right, it stands on its bottom-right corner, its bottom-left corner lifted at `start`,
 *   and `end` is where the bookend's face must be so its right edge rests on the bookend's top.
 *
 * `cx` is the centre's distance from `start`, `cy` its height above the shelf floor, and `end` the
 * right end of what it takes along the shelf (for leaning right, where the bookend starts).
 */
export function leaned(along: number, up: number, angle: number, contact: number): { cx: number; cy: number; end: number } {
  const a = Math.abs(angle)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const reach = Math.min(contact, up * cos) * Math.tan(a)
  const cy = (along / 2) * sin + (up / 2) * cos
  if (angle >= 0) {
    const foot = reach // the bottom-left corner, from `start`
    return { cx: foot + (along / 2) * cos - (up / 2) * sin, cy, end: foot + along * cos }
  }
  const foot = along * cos // the bottom-right corner, from `start`
  return { cx: foot - (along / 2) * cos + (up / 2) * sin, cy, end: foot + reach }
}

/** A leaning book's angle, the same every time: 5–7.5°, positive (to the left) or negative. */
export function leanAngle(id: string, side: 1 | -1): number {
  return side * (LEAN.min + hash(`lean:${id}`) * (LEAN.max - LEAN.min))
}

/** Every other standing book's tiny push-in (metres, into the case) and tilt (radians). */
export function jitterOf(id: string): { push: number; tilt: number } {
  // push > 0: pushed in; < 0: pulled forward (at most 60 % of the push)
  return { push: (hash(`push:${id}`) * 1.6 - 0.6) * JITTER.push, tilt: (hash(`tilt:${id}`) * 2 - 1) * JITTER.tilt }
}

/** The cute pastel animal bookends, always there. */
export const ANIMAL_BOOKENDS = ['cat', 'owl', 'fox', 'bunny', 'bear'] as const
export type AnimalBookend = (typeof ANIMAL_BOOKENDS)[number]
/**
 * Real bookends (T-0227, Hanna 17 December 2026: realer books), mixed in with the animals: a heavy
 * block of oak with a rounded top, a black iron L-bracket and a block of pale marble. Plain and
 * heavy, like the ones that hold up the books in a real bookcase.
 */
export const REAL_BOOKENDS = ['oak', 'iron', 'marble'] as const
export type RealBookend = (typeof REAL_BOOKENDS)[number]
/** The bookends every shelf may get, earned or not: the animals and the real ones. */
export const PLAIN_BOOKENDS: readonly (AnimalBookend | RealBookend)[] = [...ANIMAL_BOOKENDS, ...REAL_BOOKENDS]
/**
 * The earned bookends (Hanna, 29 November): her dog (at friendship "Best friend"), a darts trophy
 * (her first darts title), a series trophy for every 5 series finished, and a creature when one of
 * hers is fully grown. Each needs the other feature's data; without it, it simply isn't there.
 */
export type EarnedBookend = 'dog' | 'darts' | 'series' | 'creature'
export type BookendKind = AnimalBookend | RealBookend | EarnedBookend

export interface Earned {
  /** her dog's friendship points (Best friend at 900); undefined before she met her dog */
  dogPoints?: number
  /** she won a darts title */
  dartsTitle?: boolean
  /** how many series she has finished (every book read) */
  seriesFinished?: number
  /** one of her creatures is fully grown */
  creatureGrown?: boolean
}

export const DOG_BEST_FRIEND = 900

/** Her earned bookends, in a fixed order. */
export function earnedBookends(e: Earned): EarnedBookend[] {
  const out: EarnedBookend[] = []
  if ((e.dogPoints ?? 0) >= DOG_BEST_FRIEND) out.push('dog')
  if (e.dartsTitle) out.push('darts')
  for (let i = 0; i < Math.floor(Math.max(0, e.seriesFinished ?? 0) / 5); i++) out.push('series')
  if (e.creatureGrown) out.push('creature')
  return out
}

/**
 * The bookends dealt out across the shelves, in shelf order: her earned ones, the animals and the
 * real ones in a random-looking mix that is the same every time (no reshuffle), each earned one
 * shown once, and the others repeating as often as there are shelves. `count` is how many are wanted.
 */
export function bookendMix(earned: readonly EarnedBookend[], count: number): BookendKind[] {
  const animals = [...PLAIN_BOOKENDS].sort((a, b) => hash(`end:${a}`) - hash(`end:${b}`))
  const out: BookendKind[] = []
  let e = 0
  let n = 0
  for (let i = 0; i < count; i++) {
    // an earned one on roughly every other shelf until they are all out, in a fixed mixed order
    if (e < earned.length && (hash(`slot:${i}`) < 0.55 || count - i <= earned.length - e)) out.push(earned[e++])
    else out.push(animals[n++ % animals.length])
  }
  return out
}

/** How many series she has finished: every book of the series on her shelf read at least once. */
export function seriesFinishedCount(books: readonly Book[], seriesKeyOf: (b: Book) => string | undefined): number {
  const bySeries = new Map<string, boolean>()
  for (const b of books) {
    if (b.wish) continue
    const key = seriesKeyOf(b)
    if (!key) continue
    const read = timesRead(b) > 0
    bySeries.set(key, (bySeries.get(key) ?? true) && read)
  }
  return [...bySeries.values()].filter(Boolean).length
}

/**
 * How far a standing book's centre moves when it tips by `angle` radians round the bottom corner on
 * the side it tips to (positive: its top to the left), so that corner stays on the shelf: for a
 * neighbour tipping into the gap a taken-out book leaves.
 */
export function tipOffset(along: number, up: number, angle: number): { dx: number; dy: number } {
  const a = Math.abs(angle)
  const side = angle >= 0 ? 1 : -1
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return { dx: side * ((along / 2) * (cos - 1) - (up / 2) * sin), dy: (along / 2) * sin + (up / 2) * (cos - 1) }
}

/**
 * The tip of the books either side of a taken-out one (Hanna, 29 November: its neighbours tip
 * slightly into the gap and straighten when it goes back): each into its half of the gap, never
 * more than about 6°. `row` is the shelf's standing books in order, as [id, thickness, height].
 */
export function neighbourTips(row: ReadonlyArray<{ id: string; t: number; h: number }>, openId: string): Map<string, number> {
  const out = new Map<string, number>()
  const i = row.findIndex((b) => b.id === openId)
  if (i < 0) return out
  const gap = row[i].t
  const tipFor = (h: number) => Math.min(0.1, Math.asin(Math.min(1, (gap * 0.45) / h)))
  const left = row[i - 1]
  const right = row[i + 1]
  // the left neighbour's top goes right (negative), the right one's goes left
  if (left) out.set(left.id, -tipFor(left.h))
  if (right) out.set(right.id, tipFor(right.h))
  return out
}
