import { useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Book } from '#/lib/library'
import { authorSuggestions, pickAuthor } from '#/lib/authorSuggest'

/**
 * The Author(s) field when adding a book by hand (Hanna, 4 December 2026): while she types, the
 * matching authors from her shelves show under it; a tap fills in that name (for the author after
 * the last comma). Typing on as before still works for a new author.
 */
export function AuthorField({ value, onChange, books }: { value: string; onChange: (value: string) => void; books: readonly Book[] }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useMemo(() => (open ? authorSuggestions(books, value) : []), [open, books, value])
  return (
    <div
      className="field author-field"
      // the list stays open while the focus moves into it (Tab to a name), and closes once it leaves both
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <label htmlFor={id}>Author(s)</label>
      <input
        id={id}
        ref={input}
        className="input"
        placeholder="Separate with commas"
        autoComplete="off"
        value={value}
        aria-autocomplete="list"
        aria-controls={list.length ? `${id}-list` : undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {list.length > 0 && (
        <ul
          className="author-suggest"
          id={`${id}-list`}
          aria-label="Authors on your shelves"
          style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}
        >
          {list.map((name) => (
            <li key={name}>
              <button
                type="button"
                className="btn small author-suggest-item"
                // keep the focus in the field, so the list doesn't close before the tap lands
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(pickAuthor(value, name))
                  // back to the field: a pick with the keyboard leaves the focus on a button that goes away
                  input.current?.focus()
                  setOpen(false)
                }}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
