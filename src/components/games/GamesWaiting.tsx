import { atticFullLine } from '#/lib/packing'
import type { Book } from '#/lib/library'
import { GAMES, gamesWaiting, waitingText } from '#/lib/games'
import type { GamesState } from '#/lib/games'
import { COLLECTIONS, completeLines } from '#/lib/bookbinding'
import type { Bind } from '#/lib/bookbinding'
import { doneLines } from '#/lib/bookPost/store'
import type { Collection, Post } from '#/lib/bookPost/store'

/**
 * Book post's complete collections (Hanna, 5 December 2026, T-0168): only on the dashboard, a line
 * each ("🎉 Every stamp in Book post collected, time to ask for a new batch") until she taps
 * Got it, which is saved. No pop-up.
 */
export function bookPostDoneLines(post: Post | undefined, onGotIt: (id: Collection) => void) {
  const lines = doneLines(post)
  if (!lines.length) return undefined
  return (
    <ul className="waiting-list games-waiting bp-done">
      {lines.map((l) => (
        <li key={l.id}>
          <div className="waiting-info">
            <p className="waiting-title">{l.text}</p>
            <button type="button" className="btn small" onClick={() => onGotIt(l.id)}>
              Got it
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * The dashboard's quiet line for the 🎲 Games page (Hanna, 5 December 2026): what waits there (a
 * seed packets or a month to pack), in one line that opens Games. Nothing otherwise.
 */
export function gamesWaitingLine(books: readonly Book[], days: Iterable<string>, games: GamesState, today: string, onOpen: (() => void) | undefined) {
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

/**
 * Bookbinding's "collection complete" lines (Hanna, T-0167): only on the dashboard, one per
 * collection she unlocked whole, each until she taps Got it (saved with her shelf). Nothing
 * otherwise.
 */
export function bindingCompleteLines(bind: Bind | undefined, onGotIt: ((k: number) => void) | undefined) {
  if (!onGotIt) return undefined
  const lines = completeLines(bind)
  if (!lines.length) return undefined
  return (
    <ul className="waiting-list bb-complete">
      {lines.map((k) => (
        <li key={k}>
          <span className="badge-icon" aria-hidden>
            🎉
          </span>
          <div className="waiting-info">
            <p className="waiting-title">
              <strong>{COLLECTIONS[k].line}</strong>
            </p>
            <p className="muted small-text">
              <button type="button" className="btn small" onClick={() => onGotIt(k)}>
                Got it
              </button>
            </p>
          </div>
        </li>
      ))}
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
