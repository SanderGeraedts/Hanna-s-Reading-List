import { BLANKET_PREVIEWS, blanketDemoBooks, isBlanketPreview } from './blanketDemo'
import type { Book } from './library'
import { PIECES_PER_SPOT, PIECE_COUNT, SLEEPING_DOG, SPOT_COUNT, emptyCorner, keepPiece, packCorner } from './nook'
import type { Corner, Nook } from './nook'

/**
 * The Reading nook's dev previews (T-0254, dev server only): a made-up 2027 shelf and made-up
 * picks, lent from the address. Never the real shelf, never saved anywhere but this tab.
 *
 * - `nook-empty`: 1 January 2027, nothing earned.
 * - `nook`: 12 May 2027, 9 earned, 6 kept and placed, 3 waiting.
 * - `nook-full`: 20 December 2027, every piece kept.
 * - `nook-next`: 3 January 2028, an empty 2028 corner, 2 picks still waiting from 2027.
 * - `nook-blanket-…`: the granny blanket and the wool basket (blanketDemo.ts, T-0293).
 */
export const NOOK_PREVIEWS = ['nook-empty', 'nook', 'nook-full', 'nook-next', ...BLANKET_PREVIEWS] as const
export type NookPreview = (typeof NOOK_PREVIEWS)[number]
export const isNookPreview = (x: unknown): x is NookPreview => typeof x === 'string' && (NOOK_PREVIEWS as readonly string[]).includes(x)

/** made-up cover colours, for the blanket and the 'Cover colours' of its days */
const COVERS = ['#b5838d', '#4f7cac', '#6a994e', '#e09f3e', '#7b2cbf', '#2a9d8f', '#d1495b', '#8d6e63']

const book = (n: number, pages: number, finished: string[], log: Record<string, number> = {}): Book => ({
  id: `demo-nook-${n}`,
  title: `Nook book ${n}`,
  authors: ['A. Writer'],
  color: COVERS[(n - 1) % COVERS.length],
  status: finished.length ? 'read' : 'reading',
  addedAt: 1,
  editedAt: 1,
  pages,
  finished,
  readingLog: log,
})

/** Four books (1,000 pages: 3 pieces) and six reading days (2 pieces) in `year`: 9 earned. */
function nineIn(year: number): Book[] {
  const log = (days: string[]) => Object.fromEntries(days.map((d) => [`${year}-${d}`, 20]))
  return [
    book(1, 250, [`${year}-01-20`], log(['01-18', '01-19'])),
    book(2, 300, [`${year}-02-14`], log(['02-12', '02-13'])),
    book(3, 280, [`${year}-03-30`], log(['03-29'])),
    book(4, 170, [`${year}-04-22`], log(['04-21'])),
  ]
}

const keepAll = (pieces: readonly number[]): Corner => pieces.reduce((c, p) => keepPiece(c, p).corner, emptyCorner())

export function nookDemoBooks(p: NookPreview): Book[] {
  if (isBlanketPreview(p)) return blanketDemoBooks(p)
  if (p === 'nook-empty') return []
  if (p === 'nook') return nineIn(2027)
  if (p === 'nook-next') return nineIn(2027)
  // 60 books of 200 pages: 60 + 40 pieces, more than the 60 there are
  return Array.from({ length: PIECE_COUNT }, (_, i) => book(i + 1, 200, [`2027-${String(1 + (i % 11)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`]))
}

export function nookDemoNook(p: NookPreview): Nook | undefined {
  if (p === 'nook-empty' || p === 'nook-blanket-first') return undefined
  // a rocking chair, and for one of them a rag rug and the `Sleeping dog` by the chair
  if (isBlanketPreview(p)) return { at: 1, y: { 2027: packCorner(keepAll(p === 'nook-blanket-dog' ? [0, 15, SLEEPING_DOG] : [0])) } }
  // a rocking chair, heart cushion, rag rug, floor lamp, cup of tea and a sleepy cat
  if (p === 'nook') return { at: 1, y: { 2027: packCorner(keepAll([0, 5, 15, 20, 25, 32])) } }
  if (p === 'nook-next') return { at: 1, y: { 2027: packCorner(keepAll([1, 6, 17, 22, 26, 30, 42])) } }
  // every piece, one of each spot's five in its spot
  const order = Array.from({ length: PIECE_COUNT }, (_, i) => i)
  const c = keepAll(order)
  for (let s = 0; s < SPOT_COUNT; s++) c.spots[s] = s * PIECES_PER_SPOT + (s % PIECES_PER_SPOT)
  return { at: 1, y: { 2027: packCorner(c) } }
}
