import { useEffect, useId, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { NOT_IN_PASSPORT, countrySuggestions, inAPassport, ownChoices, stampLabel } from '#/lib/passport'
import type { PlaceChoice } from '#/lib/passport'

/**
 * Picking a book's 🛂 passport stamp (T-0255): the book's own countries and worlds first, then
 * "Another country…" (a combobox over the map's countries), then "Not in my passport", and "Back
 * to automatic" once she has chosen. Choosing saves at once (`onPick`); Escape closes without a
 * change. Used in the book panel and from "Pick a country" on the passport page.
 */
export function PassportPicker({ book, onPick, onClose }: { book: Book; onPick: (value: string | undefined) => void; onClose: () => void }) {
  const own = ownChoices(book)
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState(0)
  const listId = useId()
  const box = useRef<HTMLDivElement>(null)
  const rows = countrySuggestions(typed).filter((r) => !own.some((o) => o.value === r.value))
  const shown = rows.length > 0
  const at = Math.min(active, rows.length - 1)
  const choose = (value: string | undefined) => {
    onPick(value)
    onClose()
  }

  useEffect(() => {
    // the first choice (or the search box) gets the focus when the list opens
    box.current?.querySelector<HTMLElement>('button, input')?.focus()
  }, [])

  return (
    <div
      className="passport-picker"
      ref={box}
      role="group"
      aria-label={`Passport stamp for ${book.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
    >
      {own.length > 0 && (
        <ul className="passport-picker-own">
          {own.map((c: PlaceChoice) => (
            <li key={c.value}>
              <button type="button" className="btn small" aria-pressed={book.passportPlace === c.value} onClick={() => choose(c.value)}>
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        className="input"
        role="combobox"
        aria-label="Another country"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={listId}
        aria-activedescendant={shown ? `${listId}-${at}` : undefined}
        placeholder="Another country…"
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value)
          setActive(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (rows.length) setActive((at + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            if (shown) choose(rows[at].value)
          }
        }}
      />
      <ul className="passport-picker-list" id={listId} role="listbox" aria-label="Countries" hidden={!shown}>
        {rows.map((r, i) => (
          <li
            key={r.value}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === at}
            className={i === at ? 'active' : undefined}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(r.value)}
          >
            {r.label}
          </li>
        ))}
      </ul>
      <div className="passport-picker-more">
        <button type="button" className="btn small" aria-pressed={book.passportPlace === NOT_IN_PASSPORT} onClick={() => choose(NOT_IN_PASSPORT)}>
          Not in my passport
        </button>
        {book.passportPlace !== undefined && (
          <button type="button" className="btn small" onClick={() => choose(undefined)}>
            Back to automatic
          </button>
        )}
        <button type="button" className="btn small" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}

/** "🛂 Passport stamp: France · Change" in the book panel, for a book finished in 2027 or later. */
export function PassportStampRow({ book, onUpdate }: { book: Book; onUpdate: (patch: Partial<Book>) => void }) {
  const [open, setOpen] = useState(false)
  if (!inAPassport(book)) return null
  const label = book.passportPlace === NOT_IN_PASSPORT ? 'not in my passport' : stampLabel(book)
  return (
    <div className="field passport-row">
      <span>
        <span aria-hidden>🛂 </span>Passport stamp: {label ?? 'none yet'} ·{' '}
        <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {label ? 'Change' : 'Pick a country'}
        </button>
      </span>
      {open && <PassportPicker book={book} onPick={(value) => onUpdate({ passportPlace: value })} onClose={() => setOpen(false)} />}
    </div>
  )
}
