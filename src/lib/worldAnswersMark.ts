import { localDay } from './library'

/**
 * What this device remembers of the books her worlds answered (T-0295, D-0175). Apart from worldAnswers.ts,
 * which knows the shops and the words and is loaded after the page.
 */

/** What this device remembers. */
export interface AnswerMark {
  /** the reading that waits: it stays the one, whatever she finishes meanwhile */
  wait?: string
  /** the readings that had theirs, the last one at the end */
  seen: string[]
  /** the day she saw the last one: it stays until that day is over */
  on?: string
}
export const NO_MARK: AnswerMark = { seen: [] }
const SEEN_MAX = 60
export const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The day in the Netherlands, or this device's own where that is still the day before. */
export function answersToday(now = new Date()): string {
  const [dutch, here] = [localDay(now, 'Europe/Amsterdam'), localDay(now)]
  return dutch < here ? dutch : here
}

/** She looked: this reading had its surprise. */
export const markSeen = (mark: AnswerMark, key: string, today: string): AnswerMark => ({ seen: [...mark.seen.filter((k) => k !== key), key].slice(-SEEN_MAX), on: today })

const markKey = (accountId: string | null) => `hannas-reading-list:world-answers:${accountId ?? 'guest'}`
const cache = new Map<string, { text: string | null; mark: AnswerMark }>()
const listeners = new Set<() => void>()

function parseMark(text: string | null): AnswerMark {
  if (!text) return NO_MARK
  try {
    const m = JSON.parse(text) as Partial<AnswerMark> | null
    return {
      seen: Array.isArray(m?.seen) ? m.seen.filter((k) => typeof k === 'string') : [],
      ...(typeof m?.wait === 'string' && { wait: m.wait }),
      ...(typeof m?.on === 'string' && DAY.test(m.on) && { on: m.on }),
    }
  } catch {
    return NO_MARK
  }
}

/** This device's mark for this account (the same object while nothing changes, for React). */
export function readMark(accountId: string | null): AnswerMark {
  const key = markKey(accountId)
  const had = cache.get(key)
  let text: string | null
  try {
    text = globalThis.localStorage?.getItem(key) ?? null
  } catch {
    // storage blocked: it holds for this visit
    return had?.mark ?? NO_MARK
  }
  if (had && had.text === text) return had.mark
  const mark = parseMark(text)
  cache.set(key, { text, mark })
  return mark
}

export function writeMark(accountId: string | null, mark: AnswerMark): void {
  const key = markKey(accountId)
  const text = JSON.stringify(mark)
  let kept: string | null = text
  try {
    globalThis.localStorage?.setItem(key, text)
    kept = globalThis.localStorage?.getItem(key) ?? null
  } catch {
    try {
      kept = globalThis.localStorage?.getItem(key) ?? null
    } catch {
      kept = null
    }
  }
  cache.set(key, { text: kept, mark })
  for (const l of listeners) l()
}

export function subscribeMark(listener: () => void): () => void {
  listeners.add(listener)
  const heard = (e: StorageEvent) => (e.key === null || e.key.startsWith('hannas-reading-list:world-answers:')) && listener()
  globalThis.addEventListener?.('storage', heard)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener?.('storage', heard)
  }
}
