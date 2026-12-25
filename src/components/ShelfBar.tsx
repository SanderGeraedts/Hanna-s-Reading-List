import { useEffect, useRef, useState } from 'react'
import { SWITCHER_BOOKCASES, clearFilters, formatList, isFiltered, toggleFormat } from '#/lib/shelfFilter'
import type { Book, BookFormat } from '#/lib/library'
import { BookListPdfButton } from './BookListPdf'
import { ReadingJournalButton } from './ReadingJournal'
import type { BookcaseId, FilterOptions, ShelfFilters, ShelfView } from '#/lib/shelfFilter'

/**
 * The bar above the shelf (D-0046): the bookcase switch and a Filters button that opens the
 * filters in a small panel (Hanna, 1 Dec), all in the toolbar's row.
 *
 * It is rendered as the header's own bottom row, so the header's one measured
 * height keeps the top shelf clear of it on every screen (the bug T-0003 and
 * T-0035 fixed): the phone's scrolling case through `topGap`, the computer's
 * whole-case framing through `frameCase`'s header share.
 */

type FilterKey = keyof ShelfFilters

const FILTER_FIELDS: Array<{ key: FilterKey; label: string; numeric?: boolean }> = [
  { key: 'genre', label: 'Genre' },
  { key: 'rating', label: 'Rating', numeric: true },
  { key: 'spice', label: 'Spice', numeric: true },
  { key: 'year', label: 'Year read', numeric: true },
  { key: 'language', label: 'Language' },
  { key: 'trope', label: 'Trope' },
  // only e-books, audiobooks or Storytel: the shelf shows them as e-readers and CD cases (digitalView)
  { key: 'format', label: 'Format' },
]

export function ShelfBar({
  view,
  options,
  onView,
  /** nothing to show with this bookcase and these filters */
  empty,
  /** her whole library, wishes too, for the book list PDF; no PDF button without it */
  books,
}: {
  view: ShelfView
  options: FilterOptions
  onView: (view: ShelfView) => void
  empty: boolean
  books?: Book[]
}) {
  const filtered = isFiltered(view.filters)
  const setFilter = (key: FilterKey, raw: string, numeric: boolean) => {
    const value = raw === '' ? null : numeric ? Number(raw) : raw
    onView({ ...view, filters: { ...view.filters, [key]: value } as ShelfFilters })
  }
  // the filters fold behind one button (Hanna, 1 Dec: "so I can see the shelf better"): the bar is
  // one row, and the filters open in a small panel over the shelf instead of a row of their own
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (bar.current && !bar.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const fields = FILTER_FIELDS.filter(({ key }) => options[key].length > 0)
  const on = FILTER_FIELDS.filter(({ key }) => (view.filters[key] ?? null) !== null).length
  return (
    <div className="shelf-bar" ref={bar}>
      <div className="segmented shelf-cases" role="group" aria-label="Bookcase">
        {SWITCHER_BOOKCASES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={view.bookcase === id ? 'active' : undefined}
            aria-pressed={view.bookcase === id}
            data-bookcase={id}
            onClick={() => onView({ ...view, bookcase: id as BookcaseId })}
          >
            {label}
          </button>
        ))}
      </div>

      {fields.length > 0 && (
        <button
          type="button"
          className={`btn small shelf-filter-toggle${on ? ' active' : ''}`}
          aria-expanded={open}
          aria-controls="shelf-filters"
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden>🔍</span> Filters{on > 0 && ` · ${on}`}
        </button>
      )}
      {filtered && (
        <button
          type="button"
          className="btn small shelf-clear"
          aria-label="Clear filters"
          onClick={() => {
            onView(clearFilters(view))
            // Clear disappears with the last filter, so focus goes to the chosen bookcase
            document.querySelector<HTMLButtonElement>(`.shelf-cases [data-bookcase='${view.bookcase}']`)?.focus()
          }}
        >
          <span aria-hidden>✕</span> Clear
        </button>
      )}
      {books && <BookListPdfButton books={books} bookcase={view.bookcase} />}
      {books && <ReadingJournalButton books={books} />}

      {open && (
        <div className="shelf-filters" id="shelf-filters" role="group" aria-label="Filters">
          {fields.map(({ key, label, numeric }) => {
            const list = options[key]
            const value = view.filters[key] ?? null
            // the format: tick several at once (Hanna, 2 December)
            if (key === 'format') {
              const on = formatList(value === null ? null : String(value))
              return (
                <div key={key} className={`sort shelf-filter shelf-formats${on.length ? ' active' : ''}`} role="group" aria-label={label}>
                  <span className="muted">{label}</span>
                  <span className="chips">
                    {list
                      .filter((o) => o.value !== '')
                      .map((o) => (
                        <button
                          key={o.value}
                          type="button"
                          className="format-chip"
                          aria-pressed={on.includes(o.value as BookFormat)}
                          onClick={() => onView({ ...view, filters: { ...view.filters, format: toggleFormat(view.filters.format, o.value as BookFormat) } })}
                        >
                          {o.label}
                        </button>
                      ))}
                  </span>
                </div>
              )
            }
            return (
              <label key={key} className={`sort shelf-filter${value !== null ? ' active' : ''}`}>
                <span className="muted">{label}</span>
                <select className="input" value={value === null ? '' : String(value)} onChange={(e) => setFilter(key, e.target.value, !!numeric)}>
                  {list.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            )
          })}
        </div>
      )}

      {empty && <p className="shelf-none">{filtered ? 'No books match these filters.' : 'No books here yet.'}</p>}
    </div>
  )
}
