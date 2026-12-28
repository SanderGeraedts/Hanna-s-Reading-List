/**
 * Dashboard blocks fold away by themselves (Hanna, 3 Dec 2026, "fewer blocks"): a daily block she
 * hasn't tapped for two weeks moves into Fun & extras, shown whole after the fun blocks (T-0272;
 * the separate "More" row is gone). Tapping it there starts its two weeks again, and it is back
 * among the daily blocks the next time the dashboard opens: where blocks go is settled when the
 * dashboard opens, never while she looks at it. Fun & extras blocks never fold by the clock.
 *
 * Kept per device in localStorage, like the rest of the dashboard's small marks: for each block
 * the day its clock started (`from`: the last tap, or the first day it was shown) and the last
 * day it was shown (`seen`).
 *
 * - A brand-new block starts its clock on the first day it is shown, so nothing folds on day one.
 * - A block that was away two weeks or more (quiet, hidden, only on Sundays or in December…)
 *   starts fresh when it comes back, so it doesn't fold the moment it has something to say.
 * - 'Waiting for you' never folds, nor does a block she starred as a favourite or hid herself
 *   (hidden blocks stay in Arrange's Hidden list).
 */

import type { BlockId } from './dashboardLayout'

export const FOLD_AFTER_DAYS = 14
export const BLOCK_USE_KEY = 'hannas-reading-list:dashboard:block-use'

/** Blocks that never fold away by themselves. */
export const NEVER_FOLDS: readonly BlockId[] = ['waiting']

export interface BlockUse {
  /** the day the clock started: her last tap, or the first day it was shown (yyyy-mm-dd) */
  from: string
  /** the last day the block was shown (yyyy-mm-dd) */
  seen: string
}
export type BlockUses = Partial<Record<string, BlockUse>>

const DAY = /^\d{4}-\d{2}-\d{2}$/
const isDay = (v: unknown): v is string => typeof v === 'string' && DAY.test(v)

/** Whole days from `a` to `b` (both yyyy-mm-dd). */
export const daysFrom = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

/** Saved marks made safe: anything odd is dropped (so that block simply starts fresh). */
export function cleanUses(raw: unknown): BlockUses {
  const out: BlockUses = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const u = v as Record<string, unknown> | null
    if (u && typeof u === 'object' && isDay(u.from) && isDay(u.seen)) out[id] = { from: u.from, seen: u.seen }
  }
  return out
}

/**
 * The blocks shown today noted as seen. A block never seen before, or away for two weeks or
 * more, starts its clock today. Returns the same object when nothing changed.
 */
export function noteShown(uses: BlockUses, ids: readonly BlockId[], today: string): BlockUses {
  let next: BlockUses | null = null
  for (const id of ids) {
    const u = uses[id]
    if (u && u.seen === today) continue
    next ??= { ...uses }
    next[id] = !u || daysFrom(u.seen, today) >= FOLD_AFTER_DAYS ? { from: today, seen: today } : { ...u, seen: today }
  }
  return next ?? uses
}

/** She tapped the block: its two weeks start again today. */
export function noteUsed(uses: BlockUses, id: BlockId, today: string): BlockUses {
  const u = uses[id]
  if (u && u.from === today && u.seen === today) return uses
  return { ...uses, [id]: { from: today, seen: today } }
}

/**
 * The blocks, of those shown today, that fold into Fun & extras: untapped for 14 days or more.
 * `keep` are blocks that never fold here (her favourites). Same order as `ids`.
 */
export function foldedAway(uses: BlockUses, ids: readonly BlockId[], today: string, keep: readonly BlockId[] = []): BlockId[] {
  return ids.filter((id) => {
    if (NEVER_FOLDS.includes(id) || keep.includes(id)) return false
    const u = uses[id]
    // never seen: its clock starts today; away two weeks or more: it starts fresh today (noteShown)
    if (!u || daysFrom(u.seen, today) >= FOLD_AFTER_DAYS) return false
    return daysFrom(u.from, today) >= FOLD_AFTER_DAYS
  })
}

export function loadUses(): BlockUses {
  try {
    return cleanUses(JSON.parse(localStorage.getItem(BLOCK_USE_KEY) ?? 'null'))
  } catch {
    return {}
  }
}

export function saveUses(uses: BlockUses) {
  try {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify(uses))
  } catch {
    // private window or full storage: the blocks simply don't fold away on this device
  }
}
