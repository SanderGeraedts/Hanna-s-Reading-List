import type { Book } from './library'
import { localDay } from './library'
import { SQUARES, bingoYear } from './bingo'
import { challengeYears } from './trophies'

/**
 * The bingo album (Hanna, 29 Nov 2026): every full card, to flip through, with
 * the book that filled each square. Worked out from the cards remembered on
 * the books (`bingoCards`) and the cards found full now, so nothing new is
 * saved for it.
 */

export interface AlbumSquare {
  id: string
  label: string
  /** the book that ticked it; undefined when no single book did, or the book is gone */
  book?: Book
}

export interface AlbumCard {
  /** "2026:2", also what a device remembers it celebrated */
  key: string
  year: number
  card: number
  /** the day it was full */
  day: string
  squares: AlbumSquare[]
}

/** Every full card of every year, the newest last. */
export function bingoAlbum(books: Book[], today = localDay(), swaps?: ReadonlyMap<string, string>): AlbumCard[] {
  const byId = new Map(books.map((b) => [b.id, b]))
  const out: AlbumCard[] = []
  for (const year of challengeYears(books, today))
    for (const c of bingoYear(books, year, today, swaps).finished)
      out.push({
        key: `${c.year}:${c.card}`,
        year: c.year,
        card: c.card,
        day: c.endsAt.slice(0, 10),
        squares: c.squares.map((id) => {
          const book = byId.get(c.ticks[id] ?? '')
          return { id, label: SQUARES[id]?.label ?? id, ...(book && { book }) }
        }),
      })
  return out
}

/** "Card 2 · 2026 · full on 12 Nov" */
export function albumTitle(c: AlbumCard): string {
  const d = new Date(`${c.day}T12:00:00Z`)
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return `Card ${c.card} · ${c.year} · full on ${day}`
}
