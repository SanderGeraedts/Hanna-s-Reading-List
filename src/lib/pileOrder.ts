import type { Book } from './library'
import { localDay } from './library'
import { pagesFromMinutes } from './listening'
import { readNextChoices } from './readNext'
import { detectSeries } from './series'
import { pileJoinDay } from './someday'

/**
 * Sorting the pile (Hanna, 3 December 2026, TODO LIST part 3 item 12): the To read bookcase can
 * stand shortest or longest first, the longest waiting first, or in series order with the next
 * book of a series first. It is a way of looking, like the Sleep bookcase's last-listened order:
 * the shelf's own order (the arrangement in Sort…) is never changed, and the choice is kept on
 * this device only. The dashboard's pile block lists the pile in the same order.
 */
export type PileOrder = 'shortest' | 'longest' | 'waiting' | 'series'

export const PILE_ORDERS: Array<{ id: PileOrder; label: string; short: string }> = [
  { id: 'shortest', label: 'Shortest first', short: 'shortest first' },
  { id: 'longest', label: 'Longest first', short: 'longest first' },
  { id: 'waiting', label: 'Waiting longest', short: 'waiting longest first' },
  { id: 'series', label: 'Series order', short: 'next in a series first' },
]

export const isPileOrder = (v: unknown): v is PileOrder => PILE_ORDERS.some((o) => o.id === v)

export const PILE_ORDER_KEY = 'hannas-reading-list:pile-order'

/** This visit's pick when the device's storage is blocked (a private window), so it still holds for the visit. */
let visitOnly: { order: PileOrder | null } | null = null

/** The pile order she picked on this device, or null for the shelf's own order. */
export function readPileOrder(): PileOrder | null {
  if (visitOnly) return visitOnly.order
  try {
    const v = localStorage.getItem(PILE_ORDER_KEY)
    return isPileOrder(v) ? v : null
  } catch {
    return null
  }
}

export function writePileOrder(order: PileOrder | null) {
  try {
    if (order) localStorage.setItem(PILE_ORDER_KEY, order)
    else localStorage.removeItem(PILE_ORDER_KEY)
    visitOnly = null
  } catch {
    // storage blocked: the order holds for this visit only
    visitOnly = { order }
  }
}

/** A book's length in pages, its minutes counted as pages when it has no page count; undefined when unknown. */
export function pileLength(b: Book): number | undefined {
  if (b.pages && b.pages > 0) return b.pages
  if (b.minutes && b.minutes > 0) return pagesFromMinutes(b.minutes)
  return undefined
}

/** Since when the book has waited on the pile: the day it joined, else the day she added it. */
export function waitingSince(b: Book): string {
  return pileJoinDay(b) ?? localDay(new Date(b.addedAt))
}

/**
 * The pile books in that order. Ties, and books the order knows nothing about (no length), keep
 * the shelf order they came in, the unknown ones at the end. `shelf` is her whole shelf, for the
 * series order: whether the books before one in its series are read.
 */
export function sortPile(pile: readonly Book[], order: PileOrder, shelf: readonly Book[] = pile): Book[] {
  const at = new Map(pile.map((b, i) => [b.id, i]))
  const keep = (a: Book, b: Book) => at.get(a.id)! - at.get(b.id)!
  switch (order) {
    case 'shortest':
    case 'longest': {
      const sign = order === 'shortest' ? 1 : -1
      return [...pile].sort((a, b) => {
        const x = pileLength(a)
        const y = pileLength(b)
        if (x === undefined || y === undefined) return x === y ? keep(a, b) : x === undefined ? 1 : -1
        return sign * (x - y) || keep(a, b)
      })
    }
    case 'waiting':
      return [...pile].sort((a, b) => waitingSince(a).localeCompare(waitingSince(b)) || keep(a, b))
    case 'series':
      return sortBySeries(pile, shelf, new Set(readNextChoices([...shelf]).map((b) => b.id)))
  }
}

/**
 * Series order: first the next book of a series she can start (`startable`), then the books with
 * no series she can start, then the rest (later in a series, or not out yet); each group in series
 * order, ties in the order they came in. The Someday bookcase (T-0192) passes its own startable books.
 */
export function sortBySeries(pile: readonly Book[], shelf: readonly Book[], startable: ReadonlySet<string>): Book[] {
  const at = new Map(pile.map((b, i) => [b.id, i]))
  const series = detectSeries([...shelf])
  const tier = (b: Book) => (startable.has(b.id) ? (series.has(b.id) ? 0 : 1) : 2)
  const name = (b: Book) => series.get(b.id)?.name.toLowerCase() ?? ''
  const index = (b: Book) => series.get(b.id)?.index ?? Number.POSITIVE_INFINITY
  return [...pile].sort(
    (a, b) =>
      tier(a) - tier(b) ||
      name(a).localeCompare(name(b)) ||
      (index(a) === index(b) ? 0 : index(a) < index(b) ? -1 : 1) ||
      at.get(a.id)! - at.get(b.id)!,
  )
}
