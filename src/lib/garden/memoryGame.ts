import type { ChoiceEvent } from '../creatures/choices'
import { mixedHash } from '../creatures/hash'
import type { Book } from '../library'
import { counterOf } from './logEvents'

/**
 * Memory cards (handover TODO LIST part 2, item 10d): pairs of her own book covers, face down;
 * she turns two at a time and a pair stays open. Eight pairs, or fewer when she has fewer covers
 * (at least three pairs, or there is no game). Finishing a game gives her creatures a cookie,
 * once a day.
 *
 * The cookie is saved as one `place` event, key `g:mc`, with the day and the number of cookies
 * the game has given in all; the creatures' balance adds that number as a bonus (`creature.ts`),
 * so it follows her to every device with no change on the server.
 */

export const MAX_PAIRS = 8
export const MIN_PAIRS = 3
export const MEMORY_COOKIE_KEY = 'g:mc'
/** What a finished game gives, once a day. */
export const MEMORY_COOKIES = 1

export interface MemoryCard {
  /** the card's place in the grid */
  i: number
  bookId: string
  title: string
  cover: string
}

/** The books that can be a card: on her shelf (not the wishlist), with a cover, each once. */
export function coverBooks(books: readonly Book[]): Book[] {
  const seen = new Set<string>()
  const out: Book[] = []
  for (const b of books) {
    if (b.wish || !b.coverUrl || seen.has(b.coverUrl)) continue
    seen.add(b.coverUrl)
    out.push(b)
  }
  return out
}

/** How many pairs a game has: 0 when there are too few covers. */
export const pairsFor = (covers: number) => (covers < MIN_PAIRS ? 0 : Math.min(MAX_PAIRS, covers))

/** A deck for a game: `seed` picks the books and shuffles the cards (same seed, same deck). */
export function dealDeck(books: readonly Book[], seed: number): MemoryCard[] {
  const pool = coverBooks(books)
  const pairs = pairsFor(pool.length)
  if (!pairs) return []
  const picked = [...pool]
    .map((b) => ({ b, r: mixedHash(`memory-pick:${seed}:${b.id}`) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, pairs)
    .map((x) => x.b)
  const cards = [...picked, ...picked]
    .map((b, k) => ({ b, r: mixedHash(`memory-deal:${seed}:${k}`) }))
    .sort((a, b) => a.r - b.r)
  return cards.map(({ b }, i) => ({ i, bookId: b.id, title: b.title, cover: b.coverUrl! }))
}

export interface MemoryState {
  /** cards turned up and not yet matched (0, 1 or 2) */
  open: number[]
  /** cards matched, by place */
  matched: number[]
  moves: number
}

export const NEW_GAME: MemoryState = { open: [], matched: [], moves: 0 }

/**
 * Turning a card. Two open cards that don't match are turned back by the next tap (or by the
 * page after a moment, with `hideOpen`). A matched or already-open card does nothing.
 */
export function turnCard(deck: readonly MemoryCard[], st: MemoryState, i: number): MemoryState {
  if (!deck[i] || st.matched.includes(i) || st.open.includes(i)) return st
  // a pair that didn't match is turned back before the next card goes up
  const open = st.open.length >= 2 ? [] : st.open
  const next = [...open, i]
  if (next.length < 2) return { ...st, open: next }
  const [a, b] = next
  const moves = st.moves + 1
  if (deck[a].bookId === deck[b].bookId) return { open: [], matched: [...st.matched, a, b], moves }
  return { ...st, open: next, moves }
}

/** Turns back two open cards that didn't match. */
export const hideOpen = (st: MemoryState): MemoryState => (st.open.length >= 2 ? { ...st, open: [] } : st)

export const isWon = (deck: readonly MemoryCard[], st: MemoryState) => deck.length > 0 && st.matched.length === deck.length

/** The cookie state: given today already, and how many the game has given in all. */
export function memoryCookies(log: readonly ChoiceEvent[], today: string): { today: boolean; total: number } {
  const { n, last } = counterOf(log, MEMORY_COOKIE_KEY)
  return { today: last === today, total: n * MEMORY_COOKIES }
}

/** The event for a won game's cookie, or null when today's is given already. */
export function memoryCookieEvent(log: readonly ChoiceEvent[], today: string) {
  const { n, last } = counterOf(log, MEMORY_COOKIE_KEY)
  if (last === today) return null
  return { kind: 'place', key: MEMORY_COOKIE_KEY, day: today, n: n + 1 } as const
}

/** The cookies the memory game has given in all: added to the creatures' bonus. */
export const memoryBonus = (log: readonly ChoiceEvent[]) => counterOf(log, MEMORY_COOKIE_KEY).n * MEMORY_COOKIES
