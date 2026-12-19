import { useState } from 'react'
import type { Book } from '#/lib/library'
import { timesRead } from '#/lib/library'
import { letterAsk, missingParts } from '#/lib/finishCard'
import { ratingText, spiceText, NO_SPICE } from '#/lib/ratings'
import { StarRating } from './StarRating'
import { ReactionStickers } from './ReactionStickers'
import { Cover } from './common'
import { BLIND_DATE_STICKER, finishedBlindDate } from '#/lib/blindDate'

interface Props {
  book: Book
  onShowBook: (id: string) => void
  /** Save: what she picked (only the parts that were asked), and the finish counts as asked */
  onSave: (patch: Partial<Book>) => void
  /** Skip: the finish counts as asked, nothing is saved */
  onSkip: () => void
  /** Later: the card goes away for today, on this device */
  onLater?: () => void
  /** the optional award nomination, under the questions */
  nominate?: React.ReactNode
  /** "Choose your bonus" from her 🌳 Choice tree (T-0190), when this finish still has a choice waiting */
  bonus?: React.ReactNode
  /** a sleep read: the card asks only for stars (Hanna, 3 December 2026) */
  sleep?: boolean
}

/**
 * One finished book's card in Waiting for you (Hanna, 3 December 2026): stars, stickers and spice
 * on one card, only the parts still missing on the book. Her taps stay on the card until Save,
 * so a part she has just answered doesn't jump away while she is still choosing.
 */
export function FinishCard({ book, onShowBook, onSave, onSkip, onLater, nominate, bonus, sleep = false }: Props) {
  // what was missing when the card came: fixed, so the card doesn't change shape under her
  const [ask] = useState(() => missingParts(book, sleep))
  // "Count for T or N?" for an article title (D-0144): nothing chosen beforehand; no choice saves N
  const [letters] = useState(() => letterAsk(book, sleep))
  const [letter, setLetter] = useState<string | undefined>(undefined)
  const [rating, setRating] = useState<number | undefined>(undefined)
  const [spice, setSpice] = useState<number | undefined>(undefined)
  const [reactions, setReactions] = useState<string[] | undefined>(undefined)
  const again = timesRead(book) > 1
  const save = () => {
    const patch: Partial<Book> = {}
    if (ask.stars && rating) patch.rating = rating
    if (ask.spice && spice !== undefined) patch.spice = spice
    if (ask.stickers && reactions?.length) patch.reactions = reactions
    if (letters) patch.titleLetter = letter ?? letters.next
    onSave(patch)
  }
  // Skip saves the next word's letter, so the A–Z question is never asked twice
  const skip = () => (letters ? onSave({ titleLetter: letters.next }) : onSkip())
  return (
    <li data-rating-for={book.id} className="finish-card">
      <button type="button" className="cover-btn" aria-label={`Open ${book.title}`} onClick={() => onShowBook(book.id)}>
        <Cover book={book} small />
      </button>
      <div className="waiting-info">
        <p className="waiting-title">
          <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
            <strong>{book.title}</strong>
          </button>
          <span className="muted small-text"> · {again ? 'You read it again!' : 'You finished it!'} How was it?</span>
        </p>
        {/* a finished blind date (T-0179): its heart-and-ribbon sticker, also in the Celebrations album */}
        {finishedBlindDate(book) && (
          <p className="blind-date-sticker small-text">
            <span className="blind-date-sticker-art" aria-hidden>
              {BLIND_DATE_STICKER}
            </span>{' '}
            A blind date, finished! Its sticker is in your Celebrations album.
          </p>
        )}
        {ask.stars && (
          <div className="waiting-rate finish-part">
            <span className="finish-part-label small-text">Stars</span>
            <StarRating value={rating} onChange={setRating} label={`Rating for ${book.title}`} />
            <span className="muted small-text">{ratingText(rating)}</span>
          </div>
        )}
        {ask.stickers && (
          <div className="finish-part">
            <span className="finish-part-label small-text">Stickers</span>
            <ReactionStickers book={{ ...book, reactions }} onUpdate={(patch) => setReactions(patch.reactions)} />
          </div>
        )}
        {ask.spice && (
          <div className="waiting-rate finish-part">
            <span className="finish-part-label small-text">Spice</span>
            <StarRating kind="spice" value={spice} onChange={setSpice} label={`Spice level for ${book.title}`} />
            <button
              type="button"
              className="format-chip no-spice"
              aria-pressed={spice === NO_SPICE}
              onClick={() => setSpice(spice === NO_SPICE ? undefined : NO_SPICE)}
            >
              No spice
            </button>
            <span className="muted small-text">{spiceText(spice)}</span>
          </div>
        )}
        {letters && (
          <div className="waiting-rate finish-part">
            <span className="finish-part-label small-text">A–Z</span>
            <span className="small-text">
              Count for {letters.article} or {letters.next}?
            </span>
            {[letters.article, letters.next].map((l) => (
              <button
                key={l}
                type="button"
                className="format-chip"
                aria-pressed={letter === l}
                aria-label={`Count ${book.title} for ${l}`}
                onClick={() => setLetter(letter === l ? undefined : l)}
              >
                {l}
              </button>
            ))}
          </div>
        )}
        {nominate}
        {bonus}
        <div className="chips">
          <button type="button" className="btn small primary" aria-label={`Save: ${book.title}`} onClick={save}>
            Save
          </button>
          {onLater && (
            <button type="button" className="btn small" aria-label={`Later: ${book.title}`} onClick={onLater}>
              Later
            </button>
          )}
          <button type="button" className="btn small" aria-label={`Skip: ${book.title}`} onClick={skip}>
            Skip
          </button>
        </div>
      </div>
    </li>
  )
}

