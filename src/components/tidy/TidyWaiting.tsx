import type { Book } from '#/lib/library'
import { keysLeft, roomWaiting } from '#/lib/tidy'
import type { Tidy } from '#/lib/tidy'

/**
 * The dashboard's quiet line (Hanna, 5 December 2026): "A new room is waiting" while she has a
 * key and a closed room to open with it; it opens 🧹 Tidy up. Nothing otherwise.
 */
export function tidyWaitingLine(books: readonly Book[], tidy: Tidy | undefined, onOpen: (() => void) | undefined) {
  if (!onOpen || !roomWaiting(books, tidy)) return undefined
  const keys = keysLeft(books, tidy)
  return (
    <ul className="waiting-list tidy-waiting">
      <li>
        <span className="badge-icon" aria-hidden>
          🗝️
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>A new room is waiting</strong>
          </p>
          <p className="muted small-text">
            You have {keys} {keys === 1 ? 'key' : 'keys'} for Tidy up.{' '}
            <button type="button" className="link-btn" onClick={onOpen}>
              Pick a room ›
            </button>
          </p>
        </div>
      </li>
    </ul>
  )
}
