import { useEffect, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { AddFollowUp } from './AddFollowUp'
import { Dialog } from './Dialog'
import type { FollowUpHandle } from './AddFollowUp'

/**
 * The after-adding steps on their own, for a book that joined the shelf from
 * somewhere other than the add dialog: a wish she has just bought (T-0072,
 * "I bought it ›"). It asks exactly what the add dialog asks — how she has it
 * and what it cost — with the wish's price already in the field.
 *
 * It is a dialog she opened by pressing a button, so D-0013 (no pop-ups) holds.
 */
export function FollowUpDialog({
  book,
  onUpdate,
  onClose,
  returnFocusId,
}: {
  book: Book | null
  onUpdate: (id: string, patch: Partial<Book>) => void
  onClose: () => void
  /** the id of the element focus goes back to; the row it was opened from has gone to the shelf */
  returnFocusId?: string
}) {
  const handle = useRef<FollowUpHandle>(null)

  const close = () => {
    // closing early keeps what was valid in the price field
    handle.current?.flush()
    onClose()
  }
  // Done and Skip close it once their answer is on the book, as they always did
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (done) close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  if (!book) return null
  return (
    <Dialog title="Add a book" onClose={close} returnFocus={() => (returnFocusId ? document.getElementById(returnFocusId) : null)}>
      <AddFollowUp
        book={book}
        from="bought"
        onUpdate={onUpdate}
        handle={handle}
        initialPrice={book.price}
        onDone={() => setDone(true)}
      />
    </Dialog>
  )
}
