import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BookshelfScene } from './BookshelfScene'
import type { BookshelfSceneProps } from './BookshelfScene'
import { describeFailure, deviceInfo } from '#/lib/shelfDiagnosis'
import { troubleLine } from '#/lib/trouble'
import type { ShelfFailure } from '#/lib/shelfDiagnosis'
import { DEFAULT_ROOM } from '#/lib/room'
import type { Room } from '#/lib/room'
import { seasonRoom } from '#/lib/roomSeason'
import type { Season } from '#/lib/garden/seasons'
import { usePhoneRoom } from './usePhoneRoom'

/**
 * The 3D bookshelf, with a way out when the browser can't draw it (#181):
 * WebGL can't be started, a picture for the shelf can't be painted, or the
 * phone drops the drawing when it runs out of memory. Instead of an empty
 * room (or an empty page) she gets a note and "Try again", which draws the
 * shelf from scratch.
 */
export function SafeBookshelf({
  onRoom,
  season,
  onDrawn,
  ...props
}: Omit<BookshelfSceneProps, 'onDrawn'> & {
  onRoom?: (room: Room) => void
  /** true once the room is really on the screen, false when it can't be drawn (T-0287) */
  onDrawn?: (drawn: boolean) => void
  /** the room's season (T-0287): the extras that wait for theirs aren't drawn; `room` stays as she saved it */
  season?: Season
}) {
  // why it failed, as one line for the note's Details; null while it works
  const [failed, setFailed] = useState<string | null>(null)
  // a new key draws the shelf from scratch: a new canvas and WebGL context
  const [attempt, setAttempt] = useState(0)
  const started = useRef(Date.now())
  const count = props.books.length
  const fail = useCallback(
    (f: ShelfFailure) => setFailed((prev) => prev ?? describeFailure(f, count, deviceInfo())),
    [count],
  )
  const lost = useCallback(() => fail({ kind: 'lost', afterSeconds: (Date.now() - started.current) / 1000 }), [fail])
  const error = useCallback((e: unknown) => fail({ kind: 'error', message: e instanceof Error ? e.message : String(e) }), [fail])
  const phone = usePhoneRoom()
  const drawn = useMemo(() => (props.room && season ? seasonRoom(props.room, season, phone) : props.room), [props.room, season, phone])
  const told = useRef(onDrawn)
  told.current = onDrawn
  const drew = useCallback(() => told.current?.(true), [])
  useEffect(() => {
    if (failed !== null) told.current?.(false)
  }, [failed])
  if (failed !== null) {
    const retry = () => {
      setFailed(null)
      started.current = Date.now()
      setAttempt((a) => a + 1)
    }
    const room = props.room ?? DEFAULT_ROOM
    return (
      <ShelfError
        details={failed}
        onRetry={retry}
        // offered while the books are detailed, never switched by itself (D-0158)
        onSimpleBooks={
          room.detailedBooks && onRoom
            ? () => {
                onRoom({ ...room, detailedBooks: false })
                retry()
              }
            : undefined
        }
      />
    )
  }
  return (
    <SceneBoundary key={attempt} onError={error}>
      <BookshelfScene {...props} room={drawn} onContextLost={lost} onDrawn={drew} />
    </SceneBoundary>
  )
}

/**
 * The note in the middle of the page, styled like the empty-shelf note. Its
 * words come from `trouble.ts`, like every other failure (D-0088): what
 * happened, what it means for her books, and what she can do.
 */
export function ShelfError({ onRetry, onSimpleBooks, details }: { onRetry: () => void; onSimpleBooks?: () => void; details?: string }) {
  const line = troubleLine('shelf-not-drawn')
  return (
    <div className="empty shelf-error" role="status">
      <p>{line.what}</p>
      <p className="shelf-error-sub">{line.safe}</p>
      <p className="shelf-error-sub">{onSimpleBooks ? line.fix : 'Try again — it often works the second time.'}</p>
      <div className="shelf-error-actions">
        <button type="button" className="btn primary" onClick={onRetry}>
          {line.retry}
        </button>
        {onSimpleBooks && (
          <button type="button" className="btn" onClick={onSimpleBooks}>
            Show simple books
          </button>
        )}
      </div>
      {details && (
        <details className="shelf-error-details">
          <summary>Details</summary>
          <code>{details}</code>
        </details>
      )}
    </div>
  )
}

class SceneBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('The bookshelf could not be drawn', error, info.componentStack)
    this.props.onError(error)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
