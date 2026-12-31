import { atticFullLine } from '#/lib/packing'
import type { Book } from '#/lib/library'
import { GAMES, gamesWaiting, waitingText } from '#/lib/games'
import type { GamesState } from '#/lib/games'

/**
 * The dashboard's quiet line for the 🎲 Games page (Hanna, 5 December 2026): what waits there (a
 * seed packets or a month to pack), in one line that opens Games. Nothing otherwise.
 */
export function gamesWaitingLine(books: readonly Book[], days: Iterable<string>, games: GamesState & { opened?: number | null }, today: string, onOpen: (() => void) | undefined) {
  if (!onOpen) return undefined
  const w = gamesWaiting(books, days, games, today)
  const lines = GAMES.map((g) => waitingText(w, g.id)).filter((t): t is string => !!t)
  if (!lines.length) return undefined
  const text = lines.map((t, i) => (i === 0 ? t : t[0].toLowerCase() + t.slice(1))).join(', ')
  return (
    <ul className="waiting-list games-waiting">
      <li>
        <span className="badge-icon" aria-hidden>
          🎲
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>Something is waiting in Games</strong>
          </p>
          <p className="muted small-text">
            {text}.{' '}
            <button type="button" className="link-btn" onClick={onOpen}>
              Play ›
            </button>
          </p>
        </div>
      </li>
    </ul>
  )
}

/** Packing's attic is full (Hanna, 5 December 2026): a dashboard line until she taps Got it. */
export function atticFullLines(pack: readonly string[] | undefined, seen: boolean, onGotIt: (() => void) | undefined) {
  const line = onGotIt && atticFullLine(pack, seen)
  if (!line) return undefined
  return (
    <ul className="waiting-list">
      <li>
        <span className="badge-icon" aria-hidden>
          🎉
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>{line.replace(/^🎉 /, '')}</strong>
          </p>
          <p className="muted small-text">
            <button type="button" className="btn small" onClick={onGotIt}>
              Got it
            </button>
          </p>
        </div>
      </li>
    </ul>
  )
}
