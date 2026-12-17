/**
 * The reading journal opened as a book in the app (Hanna, 17 Dec 2026): which pages lie open
 * together, where a turn goes, and which pages to draw ahead. Pure, so it is tested on its own.
 *
 * Page 0 is the felt cover: the journal starts closed (Hanna, 17 Dec 2026). On a computer the open
 * book then shows "My year in numbers" alone on the right with a felt endpaper on the left (the
 * cover's inside), then two pages side by side, the last one alone on the left when the count
 * comes out odd. On a phone it shows one page at a time, the cover first.
 */

export type JournalMode = 'spread' | 'single'

/** One opening of the book: the page on the left and the page on the right (null: none there). */
export type Spread = readonly [left: number | null, right: number | null]

/** Every opening of a journal of `count` pages, in order. */
export function journalSpreads(count: number, mode: JournalMode): Spread[] {
  const n = Math.max(0, Math.floor(count))
  if (n === 0) return []
  if (mode === 'single') return Array.from({ length: n }, (_, i): Spread => [i, null])
  const out: Spread[] = [[null, 0]]
  if (n > 1) out.push([null, 1])
  for (let i = 2; i < n; i += 2) out.push([i, i + 1 < n ? i + 1 : null])
  return out
}

/** The opening a page lies in (for keeping her place when the phone turns or the window narrows). */
export function spreadOfPage(page: number, mode: JournalMode): number {
  const p = Math.max(0, Math.floor(page))
  return mode === 'single' || p < 2 ? p : 1 + Math.floor(p / 2)
}

/** The first page of an opening: the one she was reading, to find again in the other mode. */
export function firstPageOf(spread: Spread): number {
  return spread[0] ?? spread[1] ?? 0
}

/** The opening after a turn: one on or back, never past either cover. */
export function turnTo(at: number, by: -1 | 1, total: number): number {
  if (total <= 0) return 0
  return Math.min(total - 1, Math.max(0, at + by))
}

/** The pages to draw now: the open ones and the next opening's, so the next turn is ready and nothing more is drawn. */
export function pagesToDraw(spreads: readonly Spread[], at: number): number[] {
  const out: number[] = []
  for (const s of [spreads[at], spreads[at + 1]]) for (const p of s ?? []) if (p !== null && !out.includes(p)) out.push(p)
  return out
}

/** A finger's swipe across the page: a turn when it went sideways far enough and more sideways than up or down. */
export function swipeTurn(dx: number, dy: number, min = 40): -1 | 1 | 0 {
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * 1.2) return 0
  return dx < 0 ? 1 : -1
}

/** Whether an opening is the closed book: only the cover (page 0). */
export const isClosed = (spread: Spread | undefined) => !!spread && (spread[0] ?? spread[1]) === 0

/** What a screen reader hears for an opening: "The cover", "Pages 2 and 3 of 14", "Page 2 of 14". */
export function spreadLabel(spread: Spread, count: number): string {
  if (isClosed(spread)) return 'The cover'
  const [l, r] = spread
  if (l !== null && r !== null) return `Pages ${l + 1} and ${r + 1} of ${count}`
  return `Page ${(l ?? r ?? 0) + 1} of ${count}`
}
