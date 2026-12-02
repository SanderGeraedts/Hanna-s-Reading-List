import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { SORT_LABELS, allSeries, isRead, seriesNext, sortSeries, splitCompleted } from '#/lib/seriesPage'
import type { SeriesNext, SeriesRow, SeriesSort } from '#/lib/seriesPage'
import { readNextChoices } from '#/lib/readNext'
import { isUpNext } from '#/lib/upNext'
import { Cover } from './common'

/**
 * The Series page (T-0132, D-0100): every series on her shelf, its books as covers in order;
 * read ones in colour, the rest greyed, the one she is reading with a thin progress bar, and a
 * dashed spot for a number the series skips. A–Z, or sorted as she chooses (kept on this device).
 */

const SORT_KEY = 'hannas-reading-list:series-sort'
const SORTS: readonly SeriesSort[] = ['az', 'progress', 'author', 'recent']

function readSort(): SeriesSort {
  try {
    const v = localStorage.getItem(SORT_KEY)
    return SORTS.includes(v as SeriesSort) ? (v as SeriesSort) : 'az'
  } catch {
    return 'az'
  }
}

export function SeriesPage({
  books,
  onShowBook,
  onAddUpNext,
}: {
  books: Book[]
  onShowBook: (id: string) => void
  /** Put on Up next (upNext.ts): the series books before it come along */
  onAddUpNext?: (book: Book) => void
}) {
  const [sort, setSort] = useState<SeriesSort>(readSort)
  const [query, setQuery] = useState('')
  const all = useMemo(() => allSeries(books), [books])
  const q = query.trim().toLowerCase()
  const rows = useMemo(
    () => sortSeries(q ? all.filter((r) => r.name.toLowerCase().includes(q) || r.author.toLowerCase().includes(q)) : all, sort),
    [all, sort, q],
  )
  // the next book up follows the read-next rules (readNext.ts): never book 3 before book 2
  const choiceIds = useMemo(() => new Set(readNextChoices(books).map((b) => b.id)), [books])
  const { open, completed } = splitCompleted(rows)
  const card = (r: SeriesRow) => <SeriesCard key={r.key} row={r} choiceIds={choiceIds} onShowBook={onShowBook} onAddUpNext={onAddUpNext} />
  const pick = (next: SeriesSort) => {
    setSort(next)
    try {
      localStorage.setItem(SORT_KEY, next)
    } catch {
      /* only this device's choice */
    }
  }

  return (
    <div className="dashboard">
      <div className="series-page">
        <header className="series-head">
          <h1>Series</h1>
          <div className="series-tools">
            <input className="input" type="search" placeholder="Find a series…" aria-label="Find a series" value={query} onChange={(e) => setQuery(e.target.value)} />
            <label className="sort">
              <span className="muted">Sort</span>
              <select className="input" value={sort} onChange={(e) => pick(e.target.value as SeriesSort)}>
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>
        {all.length === 0 ? (
          <p className="muted">No series on your shelf yet: a series shows here once two of its books are on your shelf.</p>
        ) : rows.length === 0 ? (
          <p className="muted">No series matches “{query}”.</p>
        ) : (
          <>
            {open.length > 0 && <ul className="series-rows-page">{open.map(card)}</ul>}
            {/* a whole series finished moves to its own shelf (Hanna, 29 Nov) */}
            {completed.length > 0 && (
              <section className="series-completed" aria-label="Completed series">
                <h2>★ Completed</h2>
                <ul className="series-rows-page">{completed.map(card)}</ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function SeriesCard({
  row: r,
  choiceIds,
  onShowBook,
  onAddUpNext,
}: {
  row: SeriesRow
  choiceIds: ReadonlySet<string>
  onShowBook: (id: string) => void
  onAddUpNext?: (book: Book) => void
}) {
  const next = seriesNext(r, choiceIds)
  return (
    <li className={next.kind === 'done' ? 'dash-card series-page-row done' : 'dash-card series-page-row'}>
      <div className="series-row-head">
        <h2>
          {next.kind === 'done' && <span aria-label="finished">★ </span>}
          {r.name}
        </h2>
        <span className="muted small-text">
          {r.author && `${r.author} · `}
          {r.read} of {r.total} read
        </span>
      </div>
      {/* "3 of 7" as a row of little spines: read ones filled, the one she reads half, gaps dashed */}
      <div className="series-spines" role="img" aria-label={`${r.read} of ${r.total} read`}>
        {r.slots.map((s, i) => (
          <span
            key={s.book?.id ?? `gap-${i}`}
            className={!s.book ? 'spine gap' : isRead(s.book) ? 'spine read' : s.book.status === 'reading' ? 'spine reading' : 'spine'}
            {...(s.book?.status === 'reading' && !isRead(s.book) && { style: { '--fill': `${Math.round((s.book.progress ?? 0) * 100)}%` } as React.CSSProperties })}
          >
            {s.index}
          </span>
        ))}
      </div>
      <ol className="series-covers">
        {r.slots.map((s, i) =>
          s.book ? (
            <SeriesCover key={s.book.id} book={s.book} index={s.index} onShowBook={onShowBook} />
          ) : (
            <li key={`gap-${i}`} className="series-gap" aria-label={`Number ${s.index}: not on your shelf`}>
              <span>#{s.index}</span>
              <span className="small-text">not on your shelf</span>
            </li>
          ),
        )}
      </ol>
      <NextUp next={next} onShowBook={onShowBook} onAddUpNext={onAddUpNext} />
    </li>
  )
}

/** The next book up in an unfinished series, with a button to put it on Up next. */
function NextUp({ next, onShowBook, onAddUpNext }: { next: SeriesNext; onShowBook: (id: string) => void; onAddUpNext?: (book: Book) => void }) {
  if (next.kind === 'done') return null
  if (next.kind === 'missing')
    return <p className="series-next muted small-text">Next up: {next.index !== undefined ? `#${next.index}, ` : ''}not on your shelf yet</p>
  const book = next.book
  const title = (
    <button type="button" className="link-btn small-text" onClick={() => onShowBook(book.id)}>
      {book.title}
    </button>
  )
  if (next.kind === 'reading') return <p className="series-next small-text">Reading now: {title}</p>
  return (
    <p className="series-next small-text">
      <span>Next up: {title}</span>
      {isUpNext(book) ? (
        <span className="muted">On Up next ✓</span>
      ) : next.canPile && onAddUpNext ? (
        <button type="button" className="btn small primary" onClick={() => onAddUpNext(book)}>
          Put on Up next
        </button>
      ) : null}
    </p>
  )
}

function SeriesCover({ book, index, onShowBook }: { book: Book; index?: number; onShowBook: (id: string) => void }) {
  const read = isRead(book)
  const reading = book.status === 'reading'
  const state = read ? 'read' : reading ? `reading, ${Math.round((book.progress ?? 0) * 100)}%` : 'not read yet'
  return (
    <li className={read || reading ? 'series-cover lit' : 'series-cover'}>
      <button type="button" className="cover-btn" onClick={() => onShowBook(book.id)} aria-label={`${index !== undefined ? `#${index} ` : ''}${book.title}: ${state}`} title={book.title}>
        <Cover book={book} />
      </button>
      {reading && (
        <span className="series-progress" aria-hidden>
          <span style={{ width: `${Math.round((book.progress ?? 0) * 100)}%` }} />
        </span>
      )}
      {index !== undefined && <span className="series-number small-text muted">#{index}</span>}
    </li>
  )
}
