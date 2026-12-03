import type { Book } from './library'

/**
 * "Sleep reads count", a switch per challenge (Hanna, 3 December 2026, TODO LIST part 5, item 19).
 * Off (the default) is as before: sleep reads never count in her own challenges.
 *
 * Kept ON THIS DEVICE ONLY, as a list of challenge ids: the challenges and the extras entry (D-0107)
 * are cleaned by code the server at Sander's home uses when it saves them (`cleanChallenges` and
 * `cleanExtras`), and that cleaning drops any key it doesn't know. Syncing the switch across her
 * devices needs that cleaning to keep a new key, which is Sander's to change.
 */

export const SLEEP_COUNTS_KEY = 'hannas-reading-list:sleep-counts'

/** The ids of the challenges where sleep reads count, on this device. */
export function readSleepCounts(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SLEEP_COUNTS_KEY) ?? '[]')
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)) : [])
  } catch {
    return new Set()
  }
}

/** Switch "Sleep reads count" on or off for one challenge, on this device. */
export function writeSleepCounts(id: string, on: boolean) {
  const ids = readSleepCounts()
  if (on) ids.add(id)
  else ids.delete(id)
  try {
    if (ids.size) localStorage.setItem(SLEEP_COUNTS_KEY, JSON.stringify([...ids].sort()))
    else localStorage.removeItem(SLEEP_COUNTS_KEY)
  } catch {
    /* storage blocked: the switch holds for this visit only */
  }
}

/**
 * The books as a challenge counts them: with "Sleep reads count" on, her sleep reads are counted
 * like any book (their sleep marks left out for the count only; nothing is saved).
 */
export function booksForChallenge<T extends Book>(c: { id: string }, books: T[], counts: ReadonlySet<string> = readSleepCounts()): T[] {
  if (!counts.has(c.id)) return books
  return books.map((b) => (b.sleepRead || b.sleepSeries ? { ...b, sleepRead: undefined, sleepSeries: undefined } : b))
}
