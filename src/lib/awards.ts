import type { Book } from './library'
import { isSleepRead } from './sleepSeries'
import { seriesGroups } from './series'
import { MAX_NOMINATIONS } from './awardsStore'
import type { Awards, YearAwards } from './awardsStore'
import type { ReactionId } from './reactions'

export type { Awards, YearAwards } from './awardsStore'
export { AWARD_IDS, MAX_NOMINATIONS, cleanAwards } from './awardsStore'

/**
 * Her own year awards (Hanna, 29 November 2026): a fixed set of eight (she may skip any), only
 * books she finished that year, never sleep reads. She nominates during the year (a book's panel,
 * or right after rating a book she finished); from 20 December "Award night" opens in Waiting for
 * you, with her nominations topped up by her best-rated books (stickers help: 😭 → Made me cry);
 * she picks the winners, changeable until 31 January, and they become slides in that year's story.
 * Saved in the extras entry (D-0107) as `awards`; nothing on the server changes.
 */
export const AWARDS = [
  { id: 'best', emoji: '🏆', name: 'Best book' },
  { id: 'twist', emoji: '🤯', name: 'Best plot twist', sticker: 'twist' },
  { id: 'char', emoji: '💜', name: 'Favourite character', sticker: 'swoon' },
  { id: 'surprise', emoji: '🎁', name: 'Biggest surprise', sticker: 'think' },
  { id: 'cry', emoji: '😭', name: 'Made me cry', sticker: 'cried' },
  { id: 'cover', emoji: '🎨', name: 'Best cover' },
  { id: 'series', emoji: '📚', name: 'Best series' },
  { id: 'unput', emoji: '🔥', name: "Couldn't put it down", sticker: 'unputdownable' },
] as const satisfies ReadonlyArray<{ id: string; emoji: string; name: string; sticker?: ReactionId }>

export type AwardId = (typeof AWARDS)[number]['id']
export type Award = (typeof AWARDS)[number]

/** how many nominees award night shows per award */
export const NOMINEES = 5

/** The year whose award night is open on `today`: 20–31 December that year, or January for last year. */
export function awardNightYear(today: string): number | null {
  const y = Number(today.slice(0, 4))
  const md = today.slice(5)
  if (md >= '12-20') return y
  if (md <= '01-31') return y - 1
  return null
}

/** The books she finished in `year`, without sleep reads, newest finish first. */
export function awardBooks(books: Book[], year: number): Book[] {
  const groups = seriesGroups(books)
  const last = new Map<string, string>()
  for (const b of books)
    for (const d of b.finished ?? []) if (d.startsWith(`${year}-`) && d > (last.get(b.id) ?? '')) last.set(b.id, d)
  return books
    .filter((b) => last.has(b.id) && !isSleepRead(b, books, groups))
    .sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!))
}

/** The year a nomination from a book's panel counts for: its latest finish. */
export function finishYear(book: Pick<Book, 'finished'>): number | null {
  const last = [...(book.finished ?? [])].sort().at(-1)
  return last ? Number(last.slice(0, 4)) : null
}

export const nominated = (awards: Awards | undefined, year: number, id: AwardId, bookId: string) =>
  !!awards?.[year]?.n?.[id]?.includes(bookId)

const withYear = (awards: Awards | undefined, year: number, change: (y: YearAwards) => YearAwards): Awards => {
  const next = change({ ...(awards?.[year] ?? {}) })
  const out = { ...(awards ?? {}) }
  if (next.n && !Object.keys(next.n).length) delete next.n
  if (next.w && !Object.keys(next.w).length) delete next.w
  if (next.n || next.w) out[year] = next
  else delete out[year]
  return out
}

/** Nominate a book for an award, or take the nomination back; at most 3 per award (the oldest goes). */
export function toggleNomination(awards: Awards | undefined, year: number, id: AwardId, bookId: string): Awards {
  return withYear(awards, year, (y) => {
    const now = y.n?.[id] ?? []
    const list = now.includes(bookId) ? now.filter((x) => x !== bookId) : [...now, bookId].slice(-MAX_NOMINATIONS)
    const n = { ...(y.n ?? {}) }
    if (list.length) n[id] = list
    else delete n[id]
    return { ...y, n }
  })
}

/** Pick (or, tapped again, un-pick) the winner of an award. */
export function pickWinner(awards: Awards | undefined, year: number, id: AwardId, bookId: string): Awards {
  return withYear(awards, year, (y) => {
    const w = { ...(y.w ?? {}) }
    if (w[id] === bookId) delete w[id]
    else w[id] = bookId
    return { ...y, w }
  })
}

/**
 * Award night's nominees for one award: her nominations first, then her best-rated books of the
 * year with the award's sticker, then her best-rated books, up to 5. "Best series" takes series
 * books only (one per series).
 */
export function nominees(books: Book[], awards: Awards | undefined, year: number, award: Award): Book[] {
  let pool = awardBooks(books, year)
  if (award.id === 'series') {
    const seen = new Set<string>()
    pool = pool.filter((b) => b.series && !seen.has(b.series) && seen.add(b.series))
  }
  const byId = new Map(pool.map((b) => [b.id, b]))
  const out: Book[] = []
  const add = (b: Book | undefined) => {
    if (b && !out.includes(b) && out.length < NOMINEES) out.push(b)
  }
  for (const id of awards?.[year]?.n?.[award.id] ?? []) add(byId.get(id) ?? (award.id === 'series' ? pool.find((p) => p.series && p.series === books.find((x) => x.id === id)?.series) : undefined))
  const rated = [...pool].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  const sticker = 'sticker' in award ? award.sticker : undefined
  if (sticker) rated.filter((b) => b.reactions?.includes(sticker)).forEach(add)
  rated.forEach(add)
  return out
}

/** The winners of a year, in the awards' order, for the year story. */
export function winners(books: Book[], awards: Awards | undefined, year: number): { award: Award; book: Book }[] {
  const w = awards?.[year]?.w ?? {}
  return AWARDS.flatMap((award) => {
    const book = books.find((b) => b.id === w[award.id])
    return book ? [{ award, book }] : []
  })
}
