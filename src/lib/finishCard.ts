import type { Book } from './library'
import { RATING_ASK_FROM, lastFinish, pendingRatings } from './ratingAsk'
import { reactionsOf } from './reactions'

/**
 * One finish card (Hanna, 3 December 2026, TODO (3)): after she finishes a book, Waiting for you
 * holds ONE card for it, answered whenever she likes: stars (in halves), her reaction stickers
 * and the spice level together. It replaces the separate asks. It only asks what is still missing
 * on the book; a book with all three answered gets no card. Save or Skip counts the finish as
 * asked (`ratingAsked`, as before); Later puts the card away for the rest of the day on this device.
 * No new fields on the book: the answers go in `rating`, `reactions` and `spice`.
 */

/** What the card still has to ask about this book. */
export interface FinishParts {
  stars: boolean
  stickers: boolean
  spice: boolean
}

export const missingParts = (b: Book): FinishParts => ({
  stars: !b.rating,
  stickers: reactionsOf(b).length === 0,
  // 0 is No spice, said on purpose
  spice: b.spice === undefined,
})

export const anyMissing = (p: FinishParts) => p.stars || p.stickers || p.spice

/** The latest finish has been answered: Save or Skip on the card, or all three filled in anywhere. */
export const finishAnswered = (b: Book): boolean => {
  const last = lastFinish(b)
  if (last && b.ratingAsked && b.ratingAsked >= last) return true
  return !anyMissing(missingParts(b))
}

/** The finished books with a card waiting, newest finish first. */
export function finishCards(books: Book[], from = RATING_ASK_FROM): Book[] {
  return pendingRatings(books, from)
    .filter((b) => anyMissing(missingParts(b)))
    .sort((a, b) => lastFinish(b)!.localeCompare(lastFinish(a)!) || a.title.localeCompare(b.title))
}

/** This device's "Later": book id → the day she put its card away. */
export const FINISH_LATER = 'hannas-reading-list:finish-later'
export type LaterMap = Record<string, string>

/** The cards not put away today. Later only holds for the day it was tapped. */
export const notLater = (cards: Book[], later: LaterMap, today: string): Book[] => cards.filter((b) => later[b.id] !== today)

/** Later on one card: remembered for today only; older days are dropped. */
export const laterPatch = (later: LaterMap, id: string, today: string): LaterMap => {
  const next: LaterMap = {}
  for (const [k, v] of Object.entries(later)) if (v === today) next[k] = v
  next[id] = today
  return next
}

export function readLater(): LaterMap {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(FINISH_LATER) ?? '{}')
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
    return Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'))
  } catch {
    return {}
  }
}

export function writeLater(later: LaterMap) {
  try {
    localStorage.setItem(FINISH_LATER, JSON.stringify(later))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}
