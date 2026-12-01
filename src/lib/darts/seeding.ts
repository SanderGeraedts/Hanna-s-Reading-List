import { PLAYER_COUNT } from './players'

/**
 * Seeding by the Order of Merit (Hanna, 29 November): in a knock-out the top-ranked players are
 * kept apart in the early rounds, like a real seeded bracket (seed 1 and seed 2 can only meet in
 * the final), and the unseeded players are drawn in around them. A higher ranking means easier
 * early rounds and the toughest rivals later. The UK Open has no seeding: an open random draw
 * every round. Everything comes from the window's seed and her Order of Merit place at the start,
 * so a bracket stays the same all tournament. Nothing is saved.
 *
 * Only windows from `SEEDING_FROM` on are seeded: the brackets she already played (and the
 * trophies she won in them) stay exactly as they were.
 */

export const SEEDING_FROM = '2026-12-01'
/** the tournament with an open draw every round */
export const OPEN_DRAW = 'u'

const HER = -1

/**
 * The seed numbers slot by slot in a bracket of `n` (a power of two): 2 → [1, 2], 4 → [1, 4, 2, 3],
 * 8 → [1, 8, 4, 5, 2, 7, 3, 6]. Pairs of neighbours meet first; 1 and 2 are in different halves.
 */
export function bracketOrder(n: number): number[] {
  let order = [1]
  while (order.length < n) {
    const m = order.length * 2
    order = order.flatMap((s) => [s, m + 1 - s])
  }
  return order
}

/** How many seeds a field has: half of it, at most 32 (8 players → 4 seeds, 32 → 16). */
export const seedCount = (size: number) => Math.max(1, Math.min(32, Math.floor(size / 2)))

/** The list shuffled by `rnd` (a new array). */
export function shuffled<T>(rnd: () => number, list: readonly T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export interface SeededBracket {
  /** the players slot by slot: neighbours (0–1, 2–3, …) meet in the first round */
  field: number[]
  /** the seeded players, best first (seed 1 is `seeds[0]`) */
  seeds: number[]
}

/**
 * A seeded bracket of `size` from `ranking` (her, -1, and the 63 regulars, best first): the top
 * `seedCount(size)` are the seeds, placed by `bracketOrder`; the other places are drawn from the
 * rest (she is always in), and a field over 64 is filled with extra entrants.
 */
export function seededBracket(rnd: () => number, size: number, ranking: readonly number[]): SeededBracket {
  const regulars = ranking.filter((p) => p === HER || (p >= 0 && p < PLAYER_COUNT))
  if (!regulars.includes(HER)) regulars.push(HER)
  const S = Math.min(seedCount(size), regulars.length)
  const seeds = regulars.slice(0, S)
  const rest = regulars.slice(S)
  const need = size - S
  const others = shuffled(rnd, rest.filter((p) => p !== HER))
  const pool = rest.includes(HER) ? [HER, ...others.slice(0, need - 1)] : others.slice(0, need)
  for (let i = PLAYER_COUNT; pool.length < need; i++) pool.push(i)
  const drawn = shuffled(rnd, pool)
  let k = 0
  const field = bracketOrder(size).map((s) => (s <= S ? seeds[s - 1] : drawn[k++]))
  return { field, seeds }
}

/**
 * How hard an opponent pushes her in a seeded or open-draw knock-out: 0.9 to 1.1 by their season
 * strength (0.6–1.4), so an early round against an unseeded player is a little easier.
 */
export const toughness = (strength: number) => 0.9 + (0.2 * (strength - 0.6)) / 0.8
