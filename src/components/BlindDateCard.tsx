import { useEffect, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { BLIND_DATE_BOW, BLIND_DATE_STICKER, lengthClue, pickParcel, readSentBack, sendBackPatch, writeSentBack } from '#/lib/blindDate'
import { Cover } from './common'
import { Dialog, DialogFoot } from './Dialog'

/**
 * The Blind dates page of the Celebrations album (T-0179): a heart-and-ribbon sticker for each
 * blind date she finished, newest first, each with its cover.
 */
export function BlindDateStickers({ books, onShowBook }: { books: Book[]; onShowBook?: (id: string) => void }) {
  return (
    <ul className="blind-date-stickers">
      {books.map((b) => (
        <li key={b.id}>
          <button type="button" className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook?.(b.id)}>
            <Cover book={b} small />
          </button>
          <span className="blind-date-sticker-art" aria-hidden>
            {BLIND_DATE_STICKER}
          </span>
          <span className="small-text">{b.title}</span>
        </li>
      ))}
    </ul>
  )
}

/** How long the paper comes off, when motion is welcome. */
export const UNWRAP_MS = 700

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * 📦 Blind date with a book (T-0179): ONE wrapped parcel from the books she could read next, with
 * only its length on the tag. Unwrap shows the book: "Let's read it" puts it in Up next with a bow,
 * "Not now" sends it back to the pile (this device remembers, so it doesn't come again for a while)
 * and another parcel can be asked at once. With reduced motion the paper comes off at once.
 */
export function BlindDateCard({
  choices,
  onAccept,
  onClose,
}: {
  /** what she could read next (readNextChoices) */
  choices: Book[]
  /** "Let's read it": the bow and Up next */
  onAccept: (book: Book) => void
  onClose: () => void
}) {
  const [parcel, setParcel] = useState<Book | null>(() => pickParcel(choices, { sent: readSentBack() }))
  const [stage, setStage] = useState<'wrapped' | 'unwrapping' | 'open' | 'sent-back'>('wrapped')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // the unwrapping timer only stops when the sheet goes (a new onClose on every render must not stop it)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const unwrap = () => {
    if (reducedMotion()) return setStage('open')
    setStage('unwrapping')
    timer.current = setTimeout(() => setStage('open'), UNWRAP_MS)
  }
  const notNow = () => {
    if (!parcel) return
    writeSentBack(sendBackPatch(readSentBack(), parcel.id))
    setStage('sent-back')
  }
  const another = () => {
    setParcel(pickParcel(choices, { sent: readSentBack(), not: parcel?.id }))
    setStage('wrapped')
  }

  return (
    <Dialog title="Blind date" emoji="📦" size="small" onClose={onClose}>
      {!parcel ? (
        <p className="muted">No parcels right now: there are no books on your pile to wrap.</p>
      ) : stage === 'sent-back' ? (
        <div className="blind-date-body">
          <p>Back on your pile. It won’t come wrapped again for a while.</p>
          <DialogFoot>
            <button className="btn" onClick={onClose}>
              Close
            </button>
            <button className="btn primary" onClick={another}>
              <span aria-hidden>📦</span> Another parcel
            </button>
          </DialogFoot>
        </div>
      ) : stage === 'open' ? (
        <div className="blind-date-body blind-date-open">
          <div className="blind-date-book">
            <Cover book={parcel} />
            <span className="blind-date-book-text">
              <strong>{parcel.title}</strong>
              {parcel.authors[0] && <span className="muted small-text">{parcel.authors[0]}</span>}
            </span>
          </div>
          <DialogFoot>
            <button className="btn" onClick={notNow}>
              Not now
            </button>
            <button
              className="btn primary"
              onClick={() => {
                onAccept(parcel)
                onClose()
              }}
            >
              <span aria-hidden>{BLIND_DATE_BOW}</span> Let’s read it
            </button>
          </DialogFoot>
        </div>
      ) : (
        <div className="blind-date-body">
          <div className={`blind-parcel${stage === 'unwrapping' ? ' unwrapping' : ''}`} aria-hidden>
            <span className="blind-parcel-ribbon-v" />
            <span className="blind-parcel-ribbon-h" />
            <span className="blind-parcel-bow">{BLIND_DATE_BOW}</span>
          </div>
          <p className="blind-parcel-tag" aria-live="polite">
            <span className="muted small-text">The only clue:</span> <strong>{lengthClue(parcel)}</strong>
          </p>
          <DialogFoot>
            <button className="btn primary" disabled={stage === 'unwrapping'} onClick={unwrap}>
              Unwrap
            </button>
          </DialogFoot>
        </div>
      )}
    </Dialog>
  )
}
