import type { Book } from '#/lib/library'
import { Cover } from './common'

/**
 * One row of the shelf search's list (T-0243): the book's cover (its colour when it has none),
 * its title, the author and why it matched. A tap, a click or Enter picks it.
 */
export function SearchRow({
  book,
  hint,
  active,
  onHover,
  onPick,
}: {
  book: Book
  hint?: string
  active: boolean
  onHover: () => void
  onPick: (id: string) => void
}) {
  return (
    <button className={active ? 'search-row active' : 'search-row'} onMouseEnter={onHover} onClick={() => onPick(book.id)}>
      <Cover book={book} small />
      <span className="search-text">
        <strong title={book.title}>{book.title}</strong>
        <span>{book.authors.join(', ') || 'Unknown author'}</span>
        {hint && <span className="muted">{hint}</span>}
      </span>
    </button>
  )
}
