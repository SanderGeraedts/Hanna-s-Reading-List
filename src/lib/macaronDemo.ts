import type { Book } from './library'
import { sweetDemoBooks } from './sweetShopDemo'

/**
 * 🧁 The Macarons page's dev previews (T-0266, dev server only): made-up books, lent from the
 * address, never the real shelf and never saved. They reuse the Sweet shop's made-up books.
 *
 * - `macarons`: this year (every size, two sleep reads, audiobooks, a book without a cover colour,
 *   a re-read) and a few books in the two years before.
 * - `macarons-big`: a big year of 52 books: the top plate heaped high, the newest on the cloth.
 * - `macarons-empty`: nothing finished this year yet (the empty stand and its tag), books before.
 */
export const MACARON_PREVIEWS = ['macarons', 'macarons-big', 'macarons-empty'] as const
export type MacaronPreview = (typeof MACARON_PREVIEWS)[number]
export const isMacaronPreview = (x: unknown): x is MacaronPreview => typeof x === 'string' && (MACARON_PREVIEWS as readonly string[]).includes(x)

const COVERS = ['#e8a0b4', '#9fc5e8', '#b4a7d6', '#b6d7a8', '#ffe599', '#f9cb9c', '#d5a6bd', '#76a5af', '#c27ba0', '#8e7cc3', '#93c47d', '#e06666']

function bigYear(y: number): Book[] {
  return Array.from({ length: 52 }, (_, k) => {
    const month = Math.floor(k / 4.5) + 1
    const day = (k % 4) * 7 + 2
    return {
      id: `demo-macarons-big-${k + 1}`,
      title: `Book ${k + 1} of the year`,
      authors: ['A. Writer'],
      color: k % 11 === 5 ? '' : COVERS[k % COVERS.length],
      status: 'read' as const,
      addedAt: 1,
      editedAt: 1,
      pages: [150, 260, 420, 610][k % 4],
      ...(k % 9 === 4 ? { sleepRead: true } : {}),
      ...(k % 5 === 0 ? { rating: 4.5 } : {}),
      finished: [`${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`],
    }
  })
}

export function macaronDemoBooks(p: MacaronPreview, year: number): Book[] {
  if (p === 'macarons-empty') return sweetDemoBooks('sweets-empty', year)
  if (p === 'macarons-big') return [...bigYear(year), ...sweetDemoBooks('sweets-empty', year)]
  const books = sweetDemoBooks('sweets', year)
  // a re-read this year is still one macaron
  return books.map((b) => (b.title === 'The Hobbit' ? { ...b, finished: [`${year}-07-14`, `${year}-12-01`] } : b))
}
