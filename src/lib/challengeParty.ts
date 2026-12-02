import type { Book } from './library'
import { localDay } from './library'
import { alphabetRounds } from './alphabet'
import type { AlphabetKind } from './alphabet'
import { bingoAlbum } from './bingoAlbum'
import { toCelebrate } from './challengeCelebrate'

/**
 * The party for a full bingo card and a finished alphabet (Hanna, 29 Nov
 * 2026): confetti and a line saying what she did and that a fresh card or
 * round has started. Like the challenge confetti (D-0064 §4), a device
 * remembers what it has celebrated, and its first look celebrates nothing.
 */

export interface PartyItem {
  /** "bingo:2026:2", "az:title:2026:1" */
  id: string
  text: string
}

/** Everything there is to party about: every full card and every finished alphabet. */
export function partyItems(books: Book[], today = localDay(), swaps?: ReadonlyMap<string, string>): PartyItem[] {
  const out: PartyItem[] = bingoAlbum(books, today, swaps).map((c, i) => ({
    id: `bingo:${c.key}`,
    text: `Bingo! Card ${c.card} is full${i === 0 ? ' and you earned the 🎯 Full bingo card badge' : ''}. A new card with new, a little harder squares has started.`,
  }))
  const year = Number(today.slice(0, 4))
  for (const kind of ['title', 'author'] as AlphabetKind[])
    for (const r of alphabetRounds(books, year, today, kind).finished)
      out.push({
        id: `az:${kind}:${year}:${r.round}`,
        text: `All 26 letters${kind === 'author' ? ' (authors)' : ''}${r.round > 1 ? `, round ${r.round}` : ''}! A fresh A–Z round has started.`,
      })
  return out
}

/** What to party about now, and what the device remembers from now on. */
export function partyNow(items: PartyItem[], seen: readonly string[] | null): { show: PartyItem[]; remember: string[] } {
  const { remember } = toCelebrate(
    items.map((i) => i.id),
    seen,
  )
  if (seen === null) return { show: [], remember }
  const known = new Set(seen)
  return { show: items.filter((i) => !known.has(i.id)), remember }
}
