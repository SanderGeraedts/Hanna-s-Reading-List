import { useState } from 'react'
import type { Book } from '#/lib/library'
import { SEALS, STAMPS } from '#/lib/bookPost/catalog'
import { MAX_POSTCARDS_ROOM, sameKey, unpackPostcard } from '#/lib/bookPost/store'
import type { Post } from '#/lib/bookPost/store'
import { albumCards } from '#/lib/bookPost/goodnight'
import type { Goodnight } from '#/lib/bookPost/goodnight'
import { GoodnightPostcard } from './GoodnightPostcard'
import { postcardMessage, senderOf } from '#/lib/bookPost/wishes'
import { PostcardFront, SealArt, StampArt } from './BookPostArt'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const dayLabel = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`

interface CardProps {
  packed: string
  post: Post | undefined
  books: readonly Book[]
  flipped: boolean
  onFlip: () => void
  onShowBook?: (id: string) => void
  /** a fresh card flutters onto the counter */
  fresh?: boolean
}

/**
 * A thank-you postcard (Hanna, 5 December 2026, T-0168): the front shows the animal at home with
 * the parcel; a tap flips it over to the message, the stamp and seal she used and which book it was.
 */
export function BookPostcard({ packed, post, books, flipped, onFlip, onShowBook, fresh }: CardProps) {
  const card = unpackPostcard(packed)
  const sender = card ? senderOf(card.who, post) : null
  if (!card || !sender) return null
  const book = books.find((b) => sameKey(b.id, card.book))
  const message = postcardMessage(packed, sender, book?.title)
  const uid = `${packed}${fresh ? 'f' : ''}`.replace(/[^\w-]/g, '_')
  return (
    <div className={`bp-postcard${flipped ? ' bp-flipped' : ''}${fresh ? ' bp-fresh' : ''}`}>
      <button type="button" className="bp-postcard-turn" aria-pressed={flipped} onClick={onFlip} aria-label={`Postcard from ${sender.name}. ${flipped ? 'Turn it back to the picture' : 'Turn it over'}`}>
        <span className="bp-postcard-inner">
          <span className="bp-postcard-face bp-front" aria-hidden={flipped}>
            <PostcardFront sender={sender} wrap={card} uid={uid} />
          </span>
          <span className="bp-postcard-face bp-back" aria-hidden={!flipped}>
            <span className="bp-back-text">
              <span className="bp-message">{message}</span>
              <span className="bp-signed">Love, {sender.first}</span>
            </span>
            <span className="bp-back-side">
              <StampArt stamp={card.stamp} uid={`${uid}-b`} size={34} />
              <SealArt seal={card.seal} size={26} />
            </span>
          </span>
        </span>
      </button>
      {flipped && (
        <p className="small-text bp-postcard-about">
          {book ? (
            onShowBook ? (
              <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
                {book.title}
              </button>
            ) : (
              <strong>{book.title}</strong>
            )
          ) : (
            'A book you sent'
          )}{' '}
          · {STAMPS[card.stamp]?.name} stamp, {SEALS[card.seal]?.name} seal · {dayLabel(card.day)}
        </p>
      )}
    </div>
  )
}

/**
 * Her postcards, newest first (the newest 12 are kept, 30 in the `games` field, T-0171); each flips
 * on its own. With `goodnight` her goodnight postcards (T-0225) hang among them by their day, the
 * newest `max` in all.
 */
export function BookPostcardAlbum({
  post,
  books,
  onShowBook,
  goodnight,
  max = MAX_POSTCARDS_ROOM,
}: {
  post: Post | undefined
  books: readonly Book[]
  onShowBook?: (id: string) => void
  goodnight?: readonly Goodnight[]
  max?: number
}) {
  const [open, setOpen] = useState<number | null>(null)
  const thanks = (post?.c ?? []).map((packed) => ({ packed, day: unpackPostcard(packed)?.day ?? '' }))
  const cards = goodnight ? albumCards(thanks, goodnight, max) : [...thanks].reverse().map((t) => ({ kind: 'thanks' as const, ...t }))
  if (!cards.length) return <p className="album-empty">Every parcel you post in Book post brings a thank-you postcard.</p>
  return (
    <ul className="bp-album">
      {cards.map((c, i) => (
        <li key={c.kind === 'thanks' ? `${c.packed}-${i}` : `gn-${c.card.week}`}>
          {c.kind === 'thanks' ? (
            <BookPostcard packed={c.packed} post={post} books={books} flipped={open === i} onFlip={() => setOpen(open === i ? null : i)} onShowBook={onShowBook} />
          ) : (
            <GoodnightPostcard card={c.card} post={post} flipped={open === i} onFlip={() => setOpen(open === i ? null : i)} />
          )}
        </li>
      ))}
    </ul>
  )
}
