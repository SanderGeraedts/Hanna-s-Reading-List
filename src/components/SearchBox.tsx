import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import type { SeriesInfo } from '#/lib/series'
import { searchShelf } from '#/lib/search'
import { loadRecent, recentBooks } from '#/lib/recentBooks'

interface Props {
  books: Book[]
  detectedSeries: Map<string, SeriesInfo>
  /** take the book off the shelf */
  onPick: (id: string) => void
  /** what matches the search, for the shelf to light up; null when there's no search */
  onMatches?: (ids: string[] | null) => void
  /** the books the Recent list may show (default: `books`); one no longer here is skipped */
  recentFrom?: Book[]
  /** the book open right now, left out of Recent */
  openId?: string | null
}

const SHOWN = 50

/** Search the shelf: a button that opens a search field with a list of matching books. Also opens with "/". */
export function SearchBox({ books, detectedSeries, onPick, onMatches, recentFrom, openId }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const hits = useMemo(() => searchShelf(books, query, detectedSeries), [books, query, detectedSeries])

  // Recent (to-do item 6): her last opened books, read from this device each time the search opens
  const [recentIds, setRecentIds] = useState<string[]>([])
  useEffect(() => {
    if (open) setRecentIds(loadRecent())
  }, [open])
  const recent = useMemo(
    () => (open && !query.trim() ? recentBooks(recentIds, recentFrom ?? books, openId) : []),
    [open, query, recentIds, recentFrom, books, openId],
  )
  // the arrow keys walk the results, or Recent while the search is empty
  const list = query.trim() ? hits.slice(0, SHOWN).map((h) => h.book) : recent

  useEffect(() => setActive(0), [query])

  // the shelf lights up what matches, also after the search closes, until it's cleared
  const searching = query.trim().length >= 2
  const matchKey = searching ? hits.map((h) => h.book.id).join(' ') : null
  useEffect(() => {
    onMatches?.(matchKey === null ? null : matchKey ? matchKey.split(' ') : [])
  }, [matchKey, onMatches])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement
      if (e.key === '/' && !typing && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // a click or tap anywhere else closes it
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [open])

  const pick = (id: string) => {
    setOpen(false)
    onPick(id)
  }

  return (
    <div className="search" ref={box}>
      <button
        className="btn search-btn"
        aria-label="Search the shelf"
        aria-expanded={open}
        title="Search the shelf (/)"
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      {!open && searching && (
        <button
          type="button"
          className="btn small search-clear"
          aria-label={`Stop lighting up books matching “${query.trim()}”`}
          title="Clear the search"
          onClick={() => setQuery('')}
        >
          “{query.trim()}” · {hits.length} ✕
        </button>
      )}
      {open && (
        <div className="search-pop">
          <input
            className="input"
            type="search"
            autoFocus
            aria-label="Search the shelf"
            placeholder="Title, author, genre, language, friend…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                setOpen(false)
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((i) => Math.min(i + 1, list.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((i) => Math.max(i - 1, 0))
              } else if (e.key === 'Enter' && list[active]) {
                pick(list[active].id)
              }
            }}
          />
          {query.trim() && (
            <p className="muted search-count" role="status">
              {hits.length === 0
                ? 'No book on the shelf matches.'
                : `${hits.length} book${hits.length === 1 ? '' : 's'}${hits.length > SHOWN ? ` (first ${SHOWN} shown)` : ''}`}
            </p>
          )}
          {recent.length > 0 && (
            <>
              <p className="muted search-count" id="search-recent">
                Recent
              </p>
              <ul className="search-results" aria-labelledby="search-recent">
                {recent.map((b, i) => (
                  <li key={b.id}>
                    <button
                      className={i === active ? 'active' : undefined}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => pick(b.id)}
                    >
                      <span className="swatch" style={{ background: b.color }} aria-hidden />
                      <span className="search-text">
                        <strong>{b.title}</strong>
                        <span>{b.authors.join(', ') || 'Unknown author'}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {hits.length > 0 && (
            <ul className="search-results">
              {hits.slice(0, SHOWN).map((h, i) => (
                <li key={h.book.id}>
                  <button
                    className={i === active ? 'active' : undefined}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(h.book.id)}
                  >
                    <span className="swatch" style={{ background: h.book.color }} aria-hidden />
                    <span className="search-text">
                      <strong>{h.book.title}</strong>
                      <span>{h.book.authors.join(', ') || 'Unknown author'}</span>
                      {h.hint && <span className="muted">{h.hint}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
