import { useEffect } from 'react'

/**
 * Opening a book from an address (T-0133, D-0101 §4): `/?book=<id>`, the reminder's link,
 * opens that book's panel and then takes `book` off the address, so Back and a reload don't
 * open it again. The shelf comes from this device first and the sync later, so a book that
 * isn't there yet is waited for; once the first sync has finished (`settled`) an id that still
 * isn't on the shelf is dropped quietly: the shelf, no panel, no message.
 */
export function useBookFromLink({
  wanted,
  books,
  ready,
  settled,
  open,
  clear,
}: {
  /** the id in the address, if any */
  wanted: string | undefined
  books: ReadonlyArray<{ id: string }>
  /** this device's copy of the shelf is on screen */
  ready: boolean
  /** the first sync has finished (or there is none to wait for) */
  settled: boolean
  open: (id: string) => void
  /** takes `book` off the address, without a new history step */
  clear: () => void
}) {
  useEffect(() => {
    if (!wanted || !ready) return
    if (books.some((b) => b.id === wanted)) {
      open(wanted)
      clear()
    } else if (settled) clear()
  }, [wanted, books, ready, settled, open, clear])
}
