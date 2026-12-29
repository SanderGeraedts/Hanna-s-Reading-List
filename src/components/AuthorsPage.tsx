import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { allAuthors, authorGroups, authorNumbers, authorSeries, fullDay, matchesAuthor, monthYear, rowLabel, rowLine, thousands } from '#/lib/authors'
import type { Author, BookRowInfo, GroupId } from '#/lib/authors'
import { allSeries } from '#/lib/seriesPage'
import { readNextChoices } from '#/lib/readNext'
import { sleepShelfIds } from '#/lib/someday'
import { inkOn } from '#/lib/ink'
import { BarFill } from './common'
import { SeriesCard } from './SeriesPage'

/**
 * ✍️ Authors (T-0260): every author on her shelf, most read first, and a page per author with her
 * books by them, her numbers and their series. Only her own books; no outside lookup, nothing saved.
 */

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function AuthorsPage({
  books,
  author,
  onAuthor,
  onShowBook,
  onAddUpNext,
  panelOpen = false,
  today = localDay(),
}: {
  /** her shelf (no wishes) */
  books: Book[]
  /** the author whose page shows (their key), or null for the list */
  author: string | null
  onAuthor: (key: string | null) => void
  /** opens a book's panel over this page */
  onShowBook: (id: string) => void
  onAddUpNext?: (book: Book) => void
  /** whether a book's panel is open over the page, so closing it returns the focus to its row */
  panelOpen?: boolean
  today?: string
}) {
  const authors = useMemo(() => allAuthors(books), [books])
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const lastShown = useRef<string | null>(author)

  // back on the list: the focus goes to the row of the author that was open
  useLayoutEffect(() => {
    if (author) {
      lastShown.current = author
      return
    }
    const key = lastShown.current
    if (!key) return
    lastShown.current = null
    listRef.current?.querySelector<HTMLButtonElement>(`[data-author="${CSS.escape(key)}"]`)?.focus()
  }, [author])

  if (author) {
    const found = authors.find((a) => a.key === author)
    return (
      <AuthorView
        key={author}
        author={found}
        books={books}
        today={today}
        onBack={() => onAuthor(null)}
        onShowBook={onShowBook}
        onAddUpNext={onAddUpNext}
        panelOpen={panelOpen}
      />
    )
  }

  const shown = query.trim() ? authors.filter((a) => matchesAuthor(a.name, query)) : authors
  return (
    <div className="dashboard">
      <div className="series-page authors-page" ref={listRef}>
        <header className="series-head">
          <h1>Authors</h1>
          {authors.length > 0 && (
            <div className="series-tools">
              <input
                className="input"
                type="search"
                placeholder="Find an author…"
                aria-label="Find an author"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )}
        </header>
        {authors.length === 0 ? (
          <p className="series-summary-rest">No authors yet: once a book is on your shelf, its author shows here.</p>
        ) : (
          <>
            <p className="series-summary-rest">{count(authors.length, 'author', 'authors')} on your shelf</p>
            <SearchAnnouncer query={query} found={shown.length} />
            {shown.length === 0 ? (
              <p className="series-summary-rest">No author matches “{query.trim()}”.</p>
            ) : (
              <ul className="authors-list">
                {shown.map((a) => (
                  <AuthorRow key={a.key} author={a} onOpen={() => onAuthor(a.key)} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/** A polite "12 authors" once typing stops. */
function SearchAnnouncer({ query, found }: { query: string; found: number }) {
  const [text, setText] = useState('')
  useEffect(() => {
    if (!query.trim()) {
      setText('')
      return
    }
    const t = setTimeout(() => setText(found ? count(found, 'author', 'authors') : 'No author matches'), 600)
    return () => clearTimeout(t)
  }, [query, found])
  return (
    <p className="visually-hidden" aria-live="polite">
      {text}
    </p>
  )
}

function AuthorRow({ author: a, onOpen }: { author: Author; onOpen: () => void }) {
  const total = a.books.length
  const onShelf = `${total} on your shelf`
  const line = a.read ? `${a.read} read · ${onShelf}` : onShelf
  return (
    <li className="dash-card authors-row">
      <button type="button" className="authors-row-btn" data-author={a.key} onClick={onOpen} aria-label={`${a.name}: ${a.read} read, ${onShelf}`}>
        <span className="series-name-title authors-name-title">{a.name}</span>
        <span className="muted small-text">
          {line}
          {a.rating !== undefined && ` · ★ ${a.rating.toFixed(1)}`}
        </span>
      </button>
      {total > 1 && (
        <div className="progress-bar" role="img" aria-label={`${a.read} of ${total} read`}>
          <BarFill pct={Math.round((a.read / total) * 100)} />
        </div>
      )}
    </li>
  )
}

function AuthorView({
  author,
  books,
  today,
  onBack,
  onShowBook,
  onAddUpNext,
  panelOpen,
}: {
  author?: Author
  books: Book[]
  today: string
  onBack: () => void
  onShowBook: (id: string) => void
  onAddUpNext?: (book: Book) => void
  panelOpen: boolean
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const lastBook = useRef<string | null>(null)
  const nameSeen = useRef(author?.name ?? '')
  if (author) nameSeen.current = author.name
  useEffect(() => heading.current?.focus(), [])
  // closing a book's panel opened from here returns the focus to its row
  const wasOpen = useRef(panelOpen)
  useEffect(() => {
    if (wasOpen.current && !panelOpen && lastBook.current) {
      page.current?.querySelector<HTMLButtonElement>(`[data-book="${CSS.escape(lastBook.current)}"]`)?.focus({ preventScroll: true })
    }
    wasOpen.current = panelOpen
  }, [panelOpen])

  const sleepIds = useMemo(() => sleepShelfIds(books), [books])
  const groups = useMemo(() => (author ? authorGroups(author, books, sleepIds) : []), [author, books, sleepIds])
  const numbers = useMemo(() => (author ? authorNumbers(author) : null), [author])
  const series = useMemo(() => (author ? authorSeries(author, allSeries(books)) : []), [author, books])
  const choiceIds = useMemo(() => new Set(readNextChoices(books, today).map((b) => b.id)), [books, today])

  const open = (id: string) => {
    lastBook.current = id
    onShowBook(id)
  }
  const back = (
    <button type="button" className="link-btn authors-back" onClick={onBack}>
      ← Authors
    </button>
  )

  if (!author || !numbers)
    return (
      <div className="dashboard">
        <div className="series-page authors-page" ref={page}>
          {back}
          <h1 ref={heading} tabIndex={-1} className="authors-name">
            {nameSeen.current || 'Authors'}
          </h1>
          <p className="series-summary-rest">No books by {nameSeen.current || 'this author'} on your shelf any more.</p>
        </div>
      </div>
    )

  const tags: string[] = []
  if (numbers.read) tags.push(`${numbers.read} read`)
  if (numbers.pages) tags.push(`${thousands(numbers.pages)} pages`)
  if (numbers.first && numbers.latest) {
    if (numbers.first === numbers.latest) tags.push(`Finished ${fullDay(numbers.latest)}`)
    else tags.push(`First finished ${monthYear(numbers.first)}`, `Latest ${fullDay(numbers.latest)}`)
  }
  return (
    <div className="dashboard">
      <div className="series-page authors-page" ref={page}>
        {back}
        <header className="authors-head">
          <h1 ref={heading} tabIndex={-1} className="authors-name">
            {author.name}
          </h1>
          <p className="series-summary-rest">{count(author.books.length, 'book', 'books')} on your shelf</p>
        </header>
        {numbers.read > 0 ? (
          <p className="series-summary-tags authors-numbers">
            {tags.slice(0, 2).map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
            {numbers.average !== undefined && (
              <span className="tag">
                ★ {numbers.average.toFixed(1)} average
                {numbers.rated < numbers.read && <span className="authors-from"> from {count(numbers.rated, 'rating', 'ratings')}</span>}
              </span>
            )}
            {tags.slice(2).map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </p>
        ) : (
          <p className="series-summary-rest">You haven't finished a book by {author.name} yet.</p>
        )}
        {groups.map((g) => (
          <section key={g.id} className="dash-card authors-group" aria-labelledby={`authors-${g.id}`}>
            <h2 id={`authors-${g.id}`}>{g.title}</h2>
            <ul className="authors-books">
              {g.rows.map((r) => (
                <li key={r.book.id}>
                  <BookRow row={r} group={g.id} onOpen={() => open(r.book.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {series.length > 0 && (
          <section className="authors-series" aria-labelledby="authors-their-series">
            <h2 id="authors-their-series" className="authors-series-title">
              Their series
            </h2>
            <ul className="series-rows-page">
              {series.map((r) => (
                <SeriesCard
                  key={r.key}
                  row={r}
                  choiceIds={choiceIds}
                  canType={false}
                  today={today}
                  onShowBook={open}
                  onAddUpNext={onAddUpNext}
                  onSetDay={() => {}}
                />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

function BookRow({ row, group, onOpen }: { row: BookRowInfo; group: GroupId; onOpen: () => void }) {
  const b = row.book
  const line = rowLine(row)
  return (
    <button type="button" className="authors-book" data-book={b.id} onClick={onOpen} aria-label={rowLabel(row, group)}>
      {b.coverUrl ? (
        <img className="authors-cover" src={b.coverUrl} alt="" width={40} height={60} loading="lazy" />
      ) : (
        <span className="authors-cover" style={{ background: b.color || '#8a7a9a', '--ink': inkOn(b.color || '#8a7a9a') } as React.CSSProperties} aria-hidden>
          {b.title.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span className="authors-book-text">
        <span className="authors-book-title" title={b.title}>
          {b.title}
        </span>
        {line && <span className="muted small-text">{line}</span>}
      </span>
    </button>
  )
}
