import { useCallback, useState } from 'react'
import { daysBetween } from '#/lib/creatures/days'
import type { SeriesEgg } from '#/lib/creatures/seriesEggs'

/**
 * "🥚 New series egg: …" in Waiting for you (T-0136 review): for 3 days from the day the egg was
 * earned, until she puts it away. Which ones she put away is a note about this device only.
 */

const KEY = 'hannas-reading-list:series-eggs-seen'
export const NEW_SERIES_EGG_DAYS = 3

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** The newest series egg earned in the last 3 days that she hasn't put away, or null. */
export function freshSeriesEgg(eggs: readonly SeriesEgg[], today: string, seen: readonly string[]): SeriesEgg | null {
  return eggs.filter((e) => daysBetween(e.day, today) < NEW_SERIES_EGG_DAYS && !seen.includes(e.id)).at(-1) ?? null
}

export function useSeriesEggSeen(): [string[], (id: string) => void] {
  const [seen, setSeen] = useState<string[]>(() => (typeof window === 'undefined' ? [] : read()))
  const see = useCallback((id: string) => {
    const next = [...read().filter((x) => x !== id), id].slice(-50)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
    setSeen(next)
  }, [])
  return [seen, see]
}
