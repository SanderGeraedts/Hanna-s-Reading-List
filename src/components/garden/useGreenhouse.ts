import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { canWater, greenhouse, plantOutQueue, potIds, readPots, readWatered } from '#/lib/garden/greenhouse'
import type { GreenhouseView } from '#/lib/garden/greenhouse'

/**
 * The greenhouse's two marks, kept in this browser only (T-0188), like the garden's seen note: which
 * books stood in pots at her last garden visit (so a finished one is planted out on the next), and
 * the day she last watered. Nothing of it is saved on a book; the phone and the computer each keep
 * their own.
 */

export const POTS_KEY = 'hannas-reading-list:greenhouse-pots'
export const WATER_KEY = 'hannas-reading-list:greenhouse-watered'

export interface GreenhouseState {
  view: GreenhouseView
  /** the books to plant out on this visit, in order */
  plantOut: Book[]
  watered: boolean
  /** waters the seedlings: true the first time today, false when they were watered already */
  water: () => boolean
}

export function useGreenhouse(books: readonly Book[], planted: ReadonlySet<string>, today: string): GreenhouseState {
  const view = useMemo(() => greenhouse(books), [books])
  const done = useRef(false)
  const [plantOut, setPlantOut] = useState<Book[]>([])
  useEffect(() => {
    // once per visit, and only once her books are there (an empty first render must not clear the note)
    if (done.current || !books.length) return
    done.current = true
    let before: string[] | null = null
    try {
      before = readPots(JSON.parse(localStorage.getItem(POTS_KEY) ?? 'null'))
    } catch {
      before = null
    }
    const now = potIds(view)
    const ids = plantOutQueue(before, new Set(now), planted)
    try {
      localStorage.setItem(POTS_KEY, JSON.stringify(now))
    } catch {
      /* a private window: the pots simply go out quietly */
    }
    const byId = new Map(books.map((b) => [b.id, b]))
    setPlantOut(ids.map((id) => byId.get(id)).filter((b): b is Book => !!b))
  }, [books, view, planted])

  const [last, setLast] = useState<string | null>(null)
  useEffect(() => {
    try {
      setLast(readWatered(localStorage.getItem(WATER_KEY)))
    } catch {
      setLast(null)
    }
  }, [])
  const water = () => {
    if (!canWater(last, today)) return false
    setLast(today)
    try {
      localStorage.setItem(WATER_KEY, today)
    } catch {
      /* the can is simply ready again on the next visit */
    }
    return true
  }
  return { view, plantOut, watered: !canWater(last, today), water }
}
