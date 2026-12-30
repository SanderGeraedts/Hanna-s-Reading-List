import type { Book } from './library'
import { sweetDemoBooks } from './sweetShopDemo'

/**
 * 🧁 The Macarons page's dev previews (T-0266, dev server only): made-up books, lent from the
 * address, never the real shelf and never saved. They reuse the Sweet shop's made-up books.
 *
 * - `macarons`: this year (every size, two sleep reads, audiobooks, a book without a cover colour,
 *   a re-read) and a few books in the two years before.
 * - `macarons-28`, `macarons-big` and `macarons-100`: years of 28, 52 and 100 books with every face on twelve
 *   covers from white to black: 20 on the stand, the others in their month's box (T-0303). With 100 one
 *   box holds a single macaron and one fifteen.
 * - `macarons-empty`: nothing finished this year yet (the empty stand and its tag), books before.
 */
export const MACARON_PREVIEWS = ['macarons', 'macarons-28', 'macarons-big', 'macarons-100', 'macarons-empty'] as const
export type MacaronPreview = (typeof MACARON_PREVIEWS)[number]
export const isMacaronPreview = (x: unknown): x is MacaronPreview => typeof x === 'string' && (MACARON_PREVIEWS as readonly string[]).includes(x)

export const COVERS = ['#f7f3ea', '#1c1a22', '#ec9cb0', '#3d5f92', '#9fc97f', '#7d5140', '#e0a93a', '#8e4fae', '#d8685f', '#f3e08a', '#2f4a3d', '#b9cfe6']

/** How many books each month. */
const YEARS = {
  'macarons-28': [3, 2, 3, 2, 3, 2, 3, 2, 2, 2, 2, 2],
  'macarons-big': [5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 2],
  'macarons-100': [8, 1, 9, 7, 10, 8, 15, 9, 8, 9, 9, 7],
}

function fullYear(preview: keyof typeof YEARS, y: number): Book[] {
  const days = YEARS[preview].flatMap((n, m) => Array.from({ length: n }, (_, k) => [m + 1, 2 + Math.floor((k * 26) / n)]))
  return days.map(([month, day], k) => {
    return {
      id: `demo-${preview}-${k + 1}`,
      title: `Book ${k + 1} of the year`,
      authors: ['A. Writer'],
      color: COVERS[(k * 5 + Math.floor(k / 12)) % COVERS.length],
      status: 'read' as const,
      addedAt: 1,
      editedAt: 1,
      pages: [150, 260, 420, 610][k % 4],
      ...(k % 9 === 4 ? { sleepRead: true } : {}),
      ...(k % 3 === 1 ? { rating: 5 } : k % 5 === 0 ? { rating: 4.5 } : {}),
      finished: [`${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`],
    }
  })
}

export function macaronDemoBooks(p: MacaronPreview, year: number): Book[] {
  if (p === 'macarons-empty') return sweetDemoBooks('sweets-empty', year)
  if (p !== 'macarons') return [...fullYear(p, year), ...sweetDemoBooks('sweets-empty', year)]
  const books = sweetDemoBooks('sweets', year)
  // a re-read this year is still one macaron
  return books.map((b) => (b.title === 'The Hobbit' ? { ...b, finished: [`${year}-07-14`, `${year}-12-01`] } : b))
}
