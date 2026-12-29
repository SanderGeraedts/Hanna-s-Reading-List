import { useState } from 'react'
import type { Book } from '#/lib/library'
import { UP_NEXT_MAX, moveInUpNext, orderPatches, upNextList } from '#/lib/upNext'
import type { AddResult } from '#/lib/upNext'
import { Cover } from './common'
import { Dialog } from './Dialog'
import { BLIND_DATE_BOW, isBlindDate } from '#/lib/blindDate'

type Update = (id: string, patch: Partial<Book>) => void

/** Writes a new queue order to the books. */
export function saveOrder(books: readonly Book[], order: readonly Book[], onUpdate: Update) {
  for (const [id, patch] of orderPatches(books, order)) onUpdate(id, patch)
}

/**
 * The Up next card on the dashboard (Hanna, 29 November): five small covers in her order. Tap a
 * cover to open the book; drag a cover to another place (or use ‹ › on a phone) to reorder.
 */
export function UpNextCard({ books, onShowBook, onUpdate }: { books: Book[]; onShowBook: (id: string) => void; onUpdate: Update }) {
  const list = upNextList(books)
  const [dragId, setDragId] = useState<string | null>(null)
  const move = (id: string, to: number) => saveOrder(books, moveInUpNext(list, id, to), onUpdate)
  return (
    <section className="dash-card up-next-card" aria-labelledby="upnext-title">
      <div className="dash-card-head">
        <h2 id="upnext-title">Up next</h2>
        <span className="muted small-text">
          {list.length} of {UP_NEXT_MAX}
        </span>
      </div>
      {list.length === 0 ? (
        <p className="muted small-text">Pick up to five books from your pile with “Add to Up next” in a book’s panel. They get a ribbon on the shelf.</p>
      ) : (
        <ol className="up-next-row">
          {list.map((b, i) => (
            <li
              key={b.id}
              className={dragId === b.id ? 'dragging' : undefined}
              draggable
              onDragStart={(e) => {
                setDragId(b.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragEnd={() => setDragId(null)}
              onDragOver={(e) => dragId && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (dragId && dragId !== b.id) move(dragId, i)
                setDragId(null)
              }}
            >
              <span className="up-next-place" aria-hidden>
                {i + 1}
              </span>
              <button className="cover-btn" title={b.title} aria-label={`${i + 1}. ${b.title}${isBlindDate(b) ? ' (a blind date)' : ''}`} onClick={() => onShowBook(b.id)}>
                <Cover book={b} small titled />
              </button>
              {/* a blind date she said yes to wears a little bow (T-0179) */}
              {isBlindDate(b) && (
                <span className="up-next-bow" title="A blind date" aria-hidden>
                  {BLIND_DATE_BOW}
                </span>
              )}
              <span className="up-next-moves">
                <button type="button" className="link-btn" aria-label={`Move ${b.title} earlier`} disabled={i === 0} onClick={() => move(b.id, i - 1)}>
                  ‹
                </button>
                <button type="button" className="link-btn" aria-label={`Move ${b.title} later`} disabled={i === list.length - 1} onClick={() => move(b.id, i + 1)}>
                  ›
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** Up next is full: she picks which book makes room (never one being added). */
export function UpNextSwap({ add, onPick, onCancel }: { add: AddResult; onPick: (outId: string) => void; onCancel: () => void }) {
  const choices = add.order.filter((b) => !add.added.some((a) => a.id === b.id))
  const names = add.added.map((b) => b.title).join(' and ')
  return (
    <Dialog title="Up next is full" size="small" onClose={onCancel}>
      <p className="small-text">
        To add {names}, which {add.over > 1 ? `${add.over} books go` : 'book goes'} back to the pile?
      </p>
      <ul className="up-next-swap-list">
        {choices.map((b) => (
          <li key={b.id}>
            <button type="button" className="btn" onClick={() => onPick(b.id)}>
              <Cover book={b} small /> <span>{b.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
