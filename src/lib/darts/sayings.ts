/**
 * Darts sayings (D-0119 §4), only while the darts look is on. They replace
 * existing short texts in the same places; where a place has no text today,
 * nothing new is added.
 */

export const CHECKOUT_MAX = 170

/** "Game on!" when she starts a book (null when the look is off). */
export const startSaying = (lookOn: boolean) => (lookOn ? 'Game on!' : null)

/** "Good darts!" after logging pages (null when the look is off). */
export const loggedSaying = (lookOn: boolean) => (lookOn ? 'Good darts!' : null)

/** "32 left · Check out!" on a reading book with 170 pages or fewer left; null otherwise. */
export function checkoutSaying(lookOn: boolean, pagesLeft: number | undefined): string | null {
  if (!lookOn || pagesLeft === undefined || pagesLeft <= 0 || pagesLeft > CHECKOUT_MAX) return null
  return `${Math.round(pagesLeft)} left · Check out!`
}

/** Pages left in a book with a page count (undefined for one without). */
export const pagesLeft = (book: { pages?: number; progress?: number }) =>
  book.pages && book.pages > 0 ? Math.round(book.pages * (1 - (book.progress ?? 0))) : undefined
