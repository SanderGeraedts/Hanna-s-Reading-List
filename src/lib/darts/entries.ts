import type { Window } from './tournaments'
import { dayDiff, tournamentOf } from './tournaments'

/**
 * "How many players?" (Hanna, 29 November): a week before each knock-out from her darts calendar
 * she picks the size of its field (8 to 1024 players, 32 when she doesn't pick) or "Skip this
 * one" (no points, no penalty). One choice per tournament window.
 *
 * Kept on this device only: the darts key on the server (D-0117) has no room for it without
 * changing what the server saves, so it lives in localStorage, like the checkout puzzle's record
 * (`puzzleStats.ts`). On another device the tournament plays with 32 players.
 */

export const SIZES = [8, 16, 32, 64, 128, 256, 512, 1024] as const
export type Size = (typeof SIZES)[number]
export const DEFAULT_SIZE: Size = 32
/** the card shows from this many days before the start */
export const ASK_DAYS = 7

export type Entry = Size | 'skip'
/** `code:start` → her choice for that window */
export type Entries = Record<string, Entry>

export const entriesKey = 'hannas-reading-list:darts-entries'
/** sent on `window` after a change, so every view that plays the tournaments works them out again */
export const ENTRIES_EVENT = 'hannas-reading-list:darts-entries'

export const windowKey = (w: Pick<Window, 'code' | 'start'>) => `${w.code}:${w.start}`

const isSize = (v: unknown): v is Size => (SIZES as readonly unknown[]).includes(v)

/** Only well-formed choices: a known key shape and a size from the list, or "skip". */
export function cleanEntries(raw: unknown): Entries {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: Entries = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-z]:\d{4}-\d{2}-\d{2}$/.test(k)) continue
    if (v === 'skip' || isSize(v)) out[k] = v
  }
  return out
}

export function readEntries(): Entries {
  try {
    if (typeof localStorage === 'undefined') return {}
    return cleanEntries(JSON.parse(localStorage.getItem(entriesKey) ?? '{}'))
  } catch {
    return {}
  }
}

export function writeEntries(entries: Entries): void {
  try {
    localStorage.setItem(entriesKey, JSON.stringify(cleanEntries(entries)))
  } catch {
    /* no storage: kept for this visit only */
  }
  try {
    window.dispatchEvent(new Event(ENTRIES_EVENT))
  } catch {
    /* not in a browser */
  }
}

/**
 * Her choice for a window, changed. Only before the window starts: once it runs, the bracket is
 * drawn and stays as it is (the choice comes back unchanged).
 */
export function setEntry(entries: Entries, w: Window, entry: Entry, today: string): Entries {
  if (today >= w.start) return entries
  return { ...entries, [windowKey(w)]: entry }
}

/** The field size for a window: her pick, else 32. */
export const sizeOf = (entries: Entries, w: Pick<Window, 'code' | 'start'>): Size => {
  const e = entries[windowKey(w)]
  return e && e !== 'skip' ? e : DEFAULT_SIZE
}

export const skipped = (entries: Entries, w: Pick<Window, 'code' | 'start'>) => entries[windowKey(w)] === 'skip'

/** How many rounds a field makes: 8 → 3, 32 → 5, 1024 → 10. */
export const roundsFor = (size: number) => Math.round(Math.log2(size))

/**
 * The knock-out the card asks about: the next one that starts in 1 to 7 days. The Premier League
 * isn't a knock-out, so it never asks.
 */
export function askWindow(windows: readonly Window[], today: string): Window | null {
  return (
    windows
      .filter((w) => tournamentOf(w.code)?.format === 'ko')
      .filter((w) => {
        const days = dayDiff(today, w.start)
        return days >= 1 && days <= ASK_DAYS
      })
      .sort((a, b) => a.start.localeCompare(b.start))[0] ?? null
  )
}
