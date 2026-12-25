import type { Book } from './library'
import { demoShelf } from './devDemo'
import { demoGuess } from './predictYear'
import { pileBooks } from './someday'

/**
 * The demo shelf for 🔮 Predict your year's July and December previews (T-0253, dev server only):
 * the demo shelf made again for the preview's day, so 2027 has made-up reading. For the reveal the
 * pile ends on the made-up guess exactly, so spot on, close and not even close all show. Only a
 * demo shelf is ever replaced (every id `demo-…`); anything else gives null and stays as it is.
 */
export function predictDemoShelf(shelf: unknown, today: string, reveal: boolean): Book[] | null {
  if (!Array.isArray(shelf) || shelf.length === 0 || !shelf.every((b) => typeof b?.id === 'string' && b.id.startsWith('demo-'))) return null
  const books = demoShelf(today)
  if (!reveal) return books
  const want = demoGuess(Number(today.slice(0, 4))).p!
  const pile = pileBooks(books).filter((b) => !b.series)
  const day = `${today.slice(0, 4)}-12-30`
  for (const b of pile.slice(0, Math.max(0, pileBooks(books).length - want))) Object.assign(b, { status: 'read', finished: [day], readCount: 1, progress: 1 })
  return books
}
