import type { Book } from '../library'
import { pagesLeft } from './pages'
import { checkoutFor } from './checkout'

/**
 * The checkout on the bookmark (T-0150 Design §7, D-0116 §9): a book she's reading with 1 to 170
 * pages left shows the checkout for that number ("T20 T20 Bull", "D16"); none above 170, at 0, or
 * for a number without a finish.
 */
export function bookCheckout(b: Book): string | null {
  if (b.status !== 'reading') return null
  const left = pagesLeft(b)
  if (left === null || left < 1 || left > 170) return null
  return checkoutFor(left)
}
