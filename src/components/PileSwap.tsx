import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { onPileSince, pileBooks, pileFill, swapLine, swapPatches, toPilePatch } from '#/lib/someday'
import { Cover } from './common'

/**
 * The swap question (Hanna, 10 December 2026, D-0138): her pile holds at most 15 books, so when
 * it is full and a book wants to join (a new book, "Move to my pile", a tournament winner, "Yes,
 * to my pile"), she picks which pile book goes back to Someday to make room, or the book stays on
 * Someday. Nothing moves until she picks; closing keeps the book on Someday.
 *
 * Its own modal dialog, so it also opens over the Add a book dialog.
 */
export function PileSwap({
  books,
  incoming,
  onSwap,
  onClose,
}: {
  /** her shelf, to list the pile and count it */
  books: readonly Book[]
  /** the book that wants to join the pile (on Someday while she decides) */
  incoming: Book
  /** she picked `out` to go back to Someday: `incoming` takes its place */
  onSwap: (out: Book) => void
  /** "Keep it on Someday", or closed: nothing moves */
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal?.()
  }, [])
  const fill = useMemo(() => pileFill(books), [books])
  // longest waiting first; the books she queued in Up next last
  const pile = useMemo(
    () =>
      pileBooks(books)
        .filter((b) => b.id !== incoming.id)
        .sort((a, b) => Number(typeof a.upNext === 'number') - Number(typeof b.upNext === 'number') || onPileSince(a).localeCompare(onPileSince(b)) || a.id.localeCompare(b.id)),
    [books, incoming.id],
  )
  const close = () => {
    if (dialog.current?.open) dialog.current.close()
    else onClose()
  }

  return (
    <dialog
      ref={dialog}
      className="dialog pile-swap"
      aria-label="Make room on your pile"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="dialog-body">
        <header className="dialog-header">
          <h2>Make room on your pile?</h2>
          <button className="icon-btn" onClick={close} aria-label="Close">
            ×
          </button>
        </header>
        <p className="pile-swap-line">{swapLine(fill)}</p>
        <p className="small-text">
          <strong>{incoming.title}</strong> waits on Someday for now. Pick a book to go back to Someday, and <strong>{incoming.title}</strong> takes its place.
        </p>
        <ul className="pile-swap-list">
          {pile.map((b) => (
            <li key={b.id}>
              <button type="button" className="pile-swap-book" aria-label={`Send ${b.title} back to Someday`} onClick={() => onSwap(b)}>
                <Cover book={b} small />
                <span className="pile-swap-title">
                  {b.title}
                  {b.authors[0] && <span className="muted small-text"> · {b.authors[0]}</span>}
                  {typeof b.upNext === 'number' && <span className="muted small-text"> · Up next</span>}
                </span>
                <span className="muted small-text pile-swap-back" aria-hidden>
                  ☁️ back
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="chips">
          <button type="button" className="btn small tall" onClick={close}>
            Keep {incoming.title} on Someday
          </button>
        </div>
      </div>
    </dialog>
  )
}

/**
 * Joining the pile with the cap (D-0138): `join(book)` moves a Someday book onto the pile when
 * there is room, and otherwise asks the swap question (`node`, to render). `ask(book)` asks
 * straight away, for a book already put on Someday because the pile was full; `then` runs after
 * a swap, once the shelf has the swap in it (Up next adds the book then).
 */
export function usePileJoin(books: readonly Book[], onUpdate: (id: string, patch: Partial<Book>) => void, today = localDay()) {
  const [queue, setQueue] = useState<Array<{ id: string; then?: () => void }>>([])
  const ask = useCallback((book: Book, then?: () => void) => setQueue((q) => (q.some((x) => x.id === book.id) ? q : [...q, { id: book.id, then }])), [])
  const join = useCallback(
    (book: Book) => {
      if (pileFill(books).room) onUpdate(book.id, toPilePatch(today))
      else ask(book)
    },
    [books, onUpdate, today, ask],
  )
  const incoming = queue.length ? books.find((b) => b.id === queue[0].id) : undefined
  const next = () => setQueue((q) => q.slice(1))
  const node = incoming ? (
    <PileSwap
      key={incoming.id}
      books={books}
      incoming={incoming}
      onSwap={(out) => {
        for (const [id, patch] of swapPatches(incoming, out, today)) onUpdate(id, patch)
        const then = queue[0].then
        next()
        if (then) setTimeout(then, 0)
      }}
      onClose={next}
    />
  ) : null
  return { join, ask, node }
}
