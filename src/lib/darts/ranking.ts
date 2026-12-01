import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'

/**
 * The darts ranking of her books (T-0152 Design §7): the top 16 books she finished that year, by
 * stars, then re-reads (sleep reads never), head to head in a bracket. She picks every match's
 * winner; the picks stay on this device while she plays, only the champion is saved (D-0117 `w`).
 */

/** The biggest bracket that fits: 16, 8, 4 or 2 books; 0 when fewer than 2. */
export const bracketSize = (n: number) => (n >= 16 ? 16 : n >= 8 ? 8 : n >= 4 ? 4 : n >= 2 ? 2 : 0)

/** The books of the year's ranking, best seed first. */
export function rankingBooks(books: readonly Book[], year: string): Book[] {
  const sleep = sleepReadIds(books as Book[])
  const finishedIn = (b: Book) => (b.finished ?? []).filter((d) => d.startsWith(year)).length
  const pool = books.filter((b) => !b.wish && !sleep.has(b.id) && finishedIn(b) > 0)
  pool.sort(
    (a, b) =>
      (b.rating ?? 0) - (a.rating ?? 0) ||
      (b.finished?.length ?? 0) - (a.finished?.length ?? 0) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  )
  return pool.slice(0, bracketSize(pool.length))
}

/** The first round's order: seed 1 against the last seed, 2 against the second-last, … in bracket order. */
export function seedOrder(n: number): number[] {
  let order = [0]
  while (order.length < n) {
    const size = order.length * 2
    order = order.flatMap((s) => [s, size - 1 - s])
  }
  return order
}

export const ROUND_NAMES: Record<number, string> = { 16: 'Last 16', 8: 'Quarter-final', 4: 'Semi-final', 2: 'Final' }

export interface RankingState {
  /** rounds[r]: the ids still in, in bracket order (rounds[0] is the whole field) */
  rounds: string[][]
  /** the match to pick now, or null once a champion is crowned */
  match: { round: string; number: number; of: number; a: string; b: string } | null
  champion: string | null
  /** how many of the picks counted (the rest were for books no longer in the bracket) */
  used: number
}

/** Where the bracket stands after `picks` (winner ids in the order she picked them). Bad picks are ignored. */
export function rankingState(ids: readonly string[], picks: readonly string[]): RankingState {
  if (ids.length < 2) return { rounds: [[...ids]], match: null, champion: null, used: 0 }
  const order = seedOrder(ids.length).map((i) => ids[i])
  const rounds: string[][] = [order]
  let p = 0
  let field = order
  while (field.length > 1) {
    const winners: string[] = []
    for (let i = 0; i < field.length; i += 2) {
      const a = field[i]
      const b = field[i + 1]
      const pick = picks[p]
      if (pick !== a && pick !== b) {
        rounds.push(winners)
        return { rounds, match: { round: ROUND_NAMES[field.length] ?? 'Round', number: i / 2 + 1, of: field.length / 2, a, b }, champion: null, used: p }
      }
      winners.push(pick)
      p++
    }
    rounds.push(winners)
    field = winners
  }
  return { rounds, match: null, champion: field[0], used: p }
}
