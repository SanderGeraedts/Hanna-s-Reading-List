import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { wishLine } from '#/lib/creatures/personality'
import type { Wish } from '#/lib/creatures/personality'
import { wishBooks } from '#/lib/creatures/wishBooks'

/**
 * A creature's wish of the day, as a line she can tap (Hanna, 5 December 2026): it opens the books
 * she could use for it (wishBooks.ts). A tap on a book opens it; with no book of that kind on her
 * pile, "No <genre> book on your pile yet" and the bookcase filtered on that genre.
 */
export function CreatureWish({ wish, books, onShowBook, onOpenGenre }: { wish: Wish; books: Book[]; onShowBook: (id: string) => void; onOpenGenre?: (genre: string) => void }) {
  const [open, setOpen] = useState(false)
  const fit = useMemo(() => (open ? wishBooks(wish, books) : null), [open, wish, books])
  const line = wishLine(wish)
  // a wish come true has nothing more to show
  if (wish.done) return <p className="small-text">{line}</p>
  const bookButton = (b: Book) => (
    <button type="button" className="link-btn" onClick={() => onShowBook(b.id)}>
      {b.title}
    </button>
  )
  return (
    <div className="creature-wish">
      <button type="button" className="link-btn creature-wish-line" aria-expanded={open} onClick={() => setOpen(!open)}>
        {line}
      </button>
      {fit?.kind === 'reading' && (
        <p className="small-text muted">{fit.book ? <>You are reading {bookButton(fit.book)}.</> : 'Start a book from your pile to make it come true.'}</p>
      )}
      {fit?.kind === 'genre' &&
        (fit.books.length ? (
          <p className="small-text muted">
            {fit.reading ? 'You are reading ' : `${fit.genre} on your pile: `}
            {fit.books.map((b, i) => (
              <span key={b.id}>
                {i > 0 && ', '}
                {bookButton(b)}
              </span>
            ))}
            .
          </p>
        ) : (
          <p className="small-text muted">
            No {fit.genre.toLowerCase()} book on your pile yet.{' '}
            {onOpenGenre && (
              <button type="button" className="link-btn" onClick={() => onOpenGenre(fit.genre)}>
                {fit.genre} on your bookcase ›
              </button>
            )}
          </p>
        ))}
    </div>
  )
}
