import type { Book } from './library'
import { localDay } from './library'
import { pileMonths } from './pile'

/**
 * The lemon tree in the book room (D-0131, Hanna 2 December 2026): it replaces the yearly plant
 * in the same pot and grows with every **shrinking month**, a calendar month from December 2026
 * on in which she read more books from her pile than she added to it. What counts as "the pile"
 * is whatever `pileMonths` says; this only counts its months.
 *
 * Only **finished** months count, so a month can never take a step back: a month that grew
 * simply doesn't count, and nothing is ever subtracted. The month she is in shows as "so far".
 */

/** The first month that counts. */
export const LEMON_START = { year: 2026, month: 12 }

export type LemonStage = 'sprout' | 'seedling' | 'little-bush' | 'bush' | 'young-tree' | 'blossom' | 'lemons'

/** The steps, smallest first, and how many shrinking months each needs. Her pile is big: two years to lemons. */
export const LEMON_STEPS: Array<{ stage: LemonStage; from: number; name: string }> = [
  { stage: 'sprout', from: 0, name: 'a sprout' },
  { stage: 'seedling', from: 1, name: 'a seedling' },
  { stage: 'little-bush', from: 3, name: 'a little bush' },
  { stage: 'bush', from: 6, name: 'a bush' },
  { stage: 'young-tree', from: 10, name: 'a young tree' },
  { stage: 'blossom', from: 16, name: 'a little lemon tree in blossom' },
  { stage: 'lemons', from: 24, name: 'a lemon tree with lemons' },
]

/** With the full tree, one more lemon every this many shrinking months, so there is always a next one. */
export const MONTHS_PER_LEMON = 3
export const FIRST_LEMONS = 3
export const MAX_LEMONS = 12

export interface LemonTree {
  /** finished shrinking months since December 2026 */
  months: number
  stage: LemonStage
  /** lemons on the tree (0 before the full tree) */
  lemons: number
  /** whether the month she is in has shrunk so far */
  shrinkingNow: boolean
  /** the next step: what it becomes and at how many months; null only with every lemon grown */
  next: { name: string; at: number } | null
  /** the line under the tree */
  label: string
}

const plural = (n: number) => (n === 1 ? '1 month' : `${n} months`)

/** The months from December 2026 to today's month, both included (0 before it). */
function monthsSinceStart(today: string): number {
  const now = +today.slice(0, 4) * 12 + (+today.slice(5, 7) - 1)
  const start = LEMON_START.year * 12 + (LEMON_START.month - 1)
  return Math.max(0, now - start + 1)
}

/** How many lemons hang on the full tree after `months` shrinking months. */
export const lemonsFor = (months: number) =>
  months < 24 ? 0 : Math.min(MAX_LEMONS, FIRST_LEMONS + Math.floor((months - 24) / MONTHS_PER_LEMON))

export function lemonTree(books: Book[], today = localDay()): LemonTree {
  const all = pileMonths(books, today, monthsSinceStart(today))
  // pileMonths keeps net = added − read: below 0 the pile shrank
  const shrank = (m: { net: number }) => m.net < 0
  const done = all.slice(0, -1)
  const current = all.at(-1)
  const months = done.filter(shrank).length
  const shrinkingNow = !!current && shrank(current)
  const step = [...LEMON_STEPS].reverse().find((s) => months >= s.from)!
  const lemons = lemonsFor(months)
  let next: LemonTree['next'] = null
  const after = LEMON_STEPS.find((s) => s.from > months)
  if (after) next = { name: after.name, at: after.from }
  else if (lemons < MAX_LEMONS) {
    const at = 24 + (lemons - FIRST_LEMONS + 1) * MONTHS_PER_LEMON
    next = { name: 'another lemon', at }
  }
  const parts = [`Your lemon tree: ${plural(months)} your pile shrank.`]
  if (next) parts.push(`Next: ${next.name} at ${next.at}.`)
  if (shrinkingNow) parts.push('This month your pile is shrinking so far.')
  return { months, stage: step.stage, lemons, shrinkingNow, next, label: parts.join(' ') }
}
