import { useEffect, useRef } from 'react'
import type { NextOffer } from '#/lib/nextInSeries'

/**
 * The next book of the series, offered after a finish (T-0134 Design §5): in Waiting for you the
 * finished book's row turns into it after Done or Skip; in the book panel it is a small Next field.
 * Nothing about it is saved: Not now and OK only close it.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "3 March 2027" */
export const longDate = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`

/** The words of an offer, without its buttons. */
export function offerText(offer: NextOffer): string {
  switch (offer.kind) {
    case 'start':
      return `Next: ${offer.book.title}`
    case 'wish':
      return `Next: Book ${offer.index}`
    case 'wished':
      return `Next: ${offer.book.title || `Book ${offer.index}`} · on your wishlist`
    case 'later':
      return `${offer.index !== undefined ? `Book ${offer.index}` : offer.book.title} comes out ${longDate(offer.date)}`
  }
}

export function NextOfferView({
  offer,
  onStart,
  onAddWish,
  onClose,
  autoFocus = false,
}: {
  offer: NextOffer
  onStart: () => void
  onAddWish: () => void
  onClose: () => void
  /** move focus to the first button when it appears (the row it replaces had focus) */
  autoFocus?: boolean
}) {
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (autoFocus) first.current?.focus()
  }, [autoFocus])
  return (
    <div className="next-offer">
      <p className="next-offer-text">{offerText(offer)}</p>
      <div className="chips">
        {offer.kind === 'start' && (
          <>
            <button ref={first} type="button" className="btn small primary" aria-label={`Start reading ${offer.book.title}`} onClick={onStart}>
              Start reading
            </button>
            <button type="button" className="btn small" onClick={onClose}>
              Not now
            </button>
          </>
        )}
        {offer.kind === 'wish' && (
          <>
            <button ref={first} type="button" className="btn small primary" aria-label={`Add Book ${offer.index} of ${offer.series} to your wishlist`} onClick={onAddWish}>
              Add to wishlist
            </button>
            <button type="button" className="btn small" onClick={onClose}>
              Not now
            </button>
          </>
        )}
        {(offer.kind === 'wished' || offer.kind === 'later') && (
          <button ref={first} type="button" className="btn small" onClick={onClose}>
            OK
          </button>
        )}
      </div>
    </div>
  )
}
