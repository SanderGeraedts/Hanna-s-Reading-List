import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { jumpLine, sheepJumps, shownSheep, yearFlock } from '#/lib/garden/sheep'
import type { Flock, SheepKind } from '#/lib/garden/sheep'

/**
 * Counting sheep on the Garden page (TODO LIST part 11): the shown year's flock, the sheep drawn on
 * the hill, and whether the newest one jumps the fence now. The jump is seen once on each device:
 * the night it was for is kept in this browser only, and nothing else is stored.
 */

export const SHEEP_SEEN_KEY = 'hannas-reading-list:sheep-jumped'

function readSeen(): string | null {
  try {
    return localStorage.getItem(SHEEP_SEEN_KEY)
  } catch {
    return null
  }
}

export interface SheepNow {
  flock: Flock
  /** the grazing sheep drawn on the hill */
  kinds: SheepKind[]
  /** the newest sheep, when it jumps the fence now */
  jumper: SheepKind | null
  /** sheep not drawn: the "+M" */
  more: number
  /** "A new sheep jumped the fence…", while it jumps */
  line: string
}

export function useSheep(books: readonly Book[], year: number, today: string): SheepNow {
  const flock = useMemo(() => yearFlock(books, year, today), [books, year, today])
  // what this device had seen when the garden opened: the jump plays for this visit only
  const [seen] = useState(readSeen)
  const thisYear = year === Number(today.slice(0, 4))
  const newest = flock.sheep.at(-1)
  const jumps = thisYear && sheepJumps(flock, today, seen)
  useEffect(() => {
    if (!jumps || !newest) return
    try {
      localStorage.setItem(SHEEP_SEEN_KEY, newest.day)
    } catch {
      /* a private window: it jumps again next time, which is fine */
    }
  }, [jumps, newest])
  return useMemo(() => {
    const { shown, more } = shownSheep(flock)
    const kinds = shown.map((s) => s.kind)
    if (jumps && newest) {
      kinds.pop()
      return { flock, kinds, jumper: newest.kind, more, line: jumpLine(newest, today) }
    }
    return { flock, kinds, jumper: null, more, line: '' }
  }, [flock, jumps, newest, today])
}
