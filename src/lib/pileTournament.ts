import type { Book } from './library'
import { wishScore } from './wish'
import type { Wish } from './wish'

/**
 * The pile tournament (Hanna, 29 November 2026): she picks 4, 8 or 16 books from the ones she
 * could read next (readNextChoices, so series order stays strict), optionally narrowed like Make a
 * wish; two covers side by side, she taps the one she wants more, round after round, until one is
 * left. The winner goes to the top of Up next; the others are left as they were. Nothing is saved
 * until the winner is known.
 */

export const TOURNAMENT_SIZES = [4, 8, 16] as const
export type TournamentSize = (typeof TOURNAMENT_SIZES)[number]

/** The largest size she can pick from this many books (at least 2 books for a final). */
export const sizesFor = (count: number) => TOURNAMENT_SIZES.filter((n) => n <= count)

/**
 * The books that play: the ones meeting all her wishes first, then the closest, shuffled within
 * each, `size` of them (fewer when there aren't that many: the largest power of two that fits).
 */
export function tournamentPool(choices: readonly Book[], wish: Wish, size: number, random: () => number = Math.random): Book[] {
  const shuffled = [...choices]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const ranked = shuffled
    .map((b, i) => ({ b, i, s: wishScore(b, wish) }))
    .sort((x, y) => y.s.met - x.s.met || x.i - y.i)
    .map((x) => x.b)
  let n = Math.min(size, ranked.length)
  // a bracket needs a power of two
  n = n < 2 ? n : 2 ** Math.floor(Math.log2(n))
  return ranked.slice(0, n)
}

export interface Bracket {
  /** this round's books, in pairs: 0 v 1, 2 v 3, … */
  round: Book[]
  /** the winners of this round so far */
  winners: Book[]
  /** which round (1 first) */
  number: number
}

export const startBracket = (books: Book[]): Bracket => ({ round: books, winners: [], number: 1 })

/** The two books of the match she is on, or undefined when there is a champion. */
export function currentMatch(b: Bracket): [Book, Book] | undefined {
  const i = b.winners.length * 2
  return i + 1 < b.round.length ? [b.round[i], b.round[i + 1]] : undefined
}

/** She picks `id` in the current match; the next round starts when this one is done. */
export function pick(b: Bracket, id: string): Bracket {
  const match = currentMatch(b)
  if (!match) return b
  const winner = match.find((m) => m.id === id)
  if (!winner) return b
  const winners = [...b.winners, winner]
  if (winners.length * 2 < b.round.length) return { ...b, winners }
  return { round: winners, winners: [], number: b.number + 1 }
}

/** The winner, once only one book is left. */
export const champion = (b: Bracket): Book | undefined => (b.round.length === 1 ? b.round[0] : undefined)

/** "Final", "Semi-final", "Quarter-final" or "Round 1" by how many books are left in the round. */
export function roundName(b: Bracket): string {
  const n = b.round.length
  return n === 2 ? 'Final' : n === 4 ? 'Semi-final' : n === 8 ? 'Quarter-final' : `Round ${b.number}`
}

/** "Match 2 of 4" in this round. */
export function matchText(b: Bracket): string {
  return `Match ${b.winners.length + 1} of ${b.round.length / 2}`
}
