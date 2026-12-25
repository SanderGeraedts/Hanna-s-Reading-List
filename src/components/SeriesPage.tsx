import { useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { SORT_LABELS, allSeries, isRead, seriesNext, sortSeries, splitCompleted } from '#/lib/seriesPage'
import type { SeriesNext, SeriesRow, SeriesSort } from '#/lib/seriesPage'
import { readNextChoices } from '#/lib/readNext'
import { isUpNext } from '#/lib/upNext'
import { seriesGroups } from '#/lib/series'
import { sleepSeriesKeys } from '#/lib/sleepSeries'
import {
  comingSoon,
  isHanging,
  lastActivity,
  monthYear,
  releaseNotes,
  seriesMembers,
  seriesSummary,
  shortDay,
  soonLabel,
  typedDayPatches,
  typedNextOut,
  weekdayName,
} from '#/lib/seriesShelf'
import type { ReleaseNote, SoonItem, TypedDay } from '#/lib/seriesShelf'

/**
 * The Series page (T-0132, D-0100), knitted in T-0242: every series on her shelf as a row of spines
 * on a little wooden shelf (read in colour, unread faded, the one she reads filled to its progress,
 * a dashed slot for a number the series skips), a knitted name tag and progress strip. On top: the
 * release-day note, the summary, Coming out soon and the series left hanging.
 */

const SORT_KEY = 'hannas-reading-list:series-sort'
const SORTS: readonly SeriesSort[] = ['az', 'progress', 'author', 'recent']
const SOON_SHOWN = 8
const HANGING_SHOWN = 3
const NO_WISHES: Book[] = []

function readSort(): SeriesSort {
  try {
    const v = localStorage.getItem(SORT_KEY)
    return SORTS.includes(v as SeriesSort) ? (v as SeriesSort) : 'az'
  } catch {
    return 'az'
  }
}

type UpNextFn = (book: Book) => void

export function SeriesPage({
  books,
  wishes = NO_WISHES,
  onShowBook,
  onAddUpNext,
  onUpdate,
  today = localDay(),
}: {
  books: Book[]
  /** her wishlist: its series books count for Coming out soon and the release-day note */
  wishes?: Book[]
  onShowBook: (id: string) => void
  /** Put on Up next (upNext.ts): the series books before it come along */
  onAddUpNext?: UpNextFn
  /** saves a book change: the typed release day of a series' next book */
  onUpdate?: (id: string, patch: Partial<Book>) => void
  today?: string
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
  const choiceIds = useMemo(() => new Set(readNextChoices(books, today).map((b) => b.id)), [books, today])
  const sleepKeys = useMemo(() => sleepSeriesKeys(books, seriesGroups(books)), [books])
  const members = useMemo(() => seriesMembers(books, wishes), [books, wishes])
  const hanging = useMemo(
    () =>
      all
        .map((r) => ({ row: r, next: seriesNext(r, choiceIds) }))
        .filter(({ row, next }) => isHanging(row, next, sleepKeys, today))
        .sort((a, b) => lastActivity(a.row).localeCompare(lastActivity(b.row))),
    [all, choiceIds, sleepKeys, today],
  )
  const hangingKeys = useMemo(() => new Set(hanging.map((h) => h.row.key)), [hanging])
  const summary = useMemo(() => seriesSummary(all, hangingKeys), [all, hangingKeys])
  const soon = useMemo(() => comingSoon(all, books, wishes, today), [all, books, wishes, today])
  const notes = useMemo(() => releaseNotes(all, books, wishes, today), [all, books, wishes, today])
  const { open, completed } = splitCompleted(rows)
  const card = (r: SeriesRow) => (
    <SeriesCard
      key={r.key}
      row={r}
      choiceIds={choiceIds}
      typed={typedNextOut(r, members.get(r.key), today)}
      canType={!!onUpdate && r.read < r.total && !sleepKeys.has(r.key)}
      today={today}
      onShowBook={onShowBook}
      onAddUpNext={onAddUpNext}
      onSetDay={(day) => {
        for (const [id, patch] of typedDayPatches(r, day)) onUpdate?.(id, patch)
      }}
    />
  )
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
        ) : (
          <>
            {notes.length > 0 && <ReleaseBanner notes={notes} today={today} choiceIds={choiceIds} onShowBook={onShowBook} onAddUpNext={onAddUpNext} />}
            <SummaryTags summary={summary} />
            {soon.length > 0 && <ComingSoon items={soon} onShowBook={onShowBook} />}
            {hanging.length > 0 && <LeftHanging items={hanging} onShowBook={onShowBook} onAddUpNext={onAddUpNext} />}
            {rows.length === 0 ? (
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
          </>
        )}
      </div>
    </div>
  )
}

/** "★ 3 done" · "5 in progress" · "2 left hanging" (a link to its section); 0 is left out. */
function SummaryTags({ summary: s }: { summary: ReturnType<typeof seriesSummary> }) {
  if (!s.done && !s.inProgress && !s.hanging && !s.notStarted) return null
  return (
    <section className="series-summary" aria-label="Your series">
      {(s.done > 0 || s.inProgress > 0 || s.hanging > 0) && (
        <p className="series-summary-tags">
          {s.done > 0 && <span className="knit-tag">★ {s.done} done</span>}
          {s.inProgress > 0 && <span className="knit-tag">{s.inProgress} in progress</span>}
          {s.hanging > 0 && (
            <a className="knit-tag" href="#series-hanging">
              {s.hanging} left hanging
            </a>
          )}
        </p>
      )}
      {s.notStarted > 0 && <p className="series-summary-rest small-text">{s.notStarted} not started yet</p>}
    </section>
  )
}

function UpNextButton({ book, canPile, onAddUpNext }: { book: Book; canPile: boolean; onAddUpNext?: UpNextFn }) {
  if (book.wish) return null
  if (isUpNext(book)) return <span className="muted">On Up next ✓</span>
  if (!canPile || !onAddUpNext) return null
  return (
    <button type="button" className="btn small primary" onClick={() => onAddUpNext(book)}>
      Put on Up next
    </button>
  )
}

/** The pink note on a release day and the 6 days after (role status: heard once). */
function ReleaseBanner({
  notes,
  today,
  choiceIds,
  onShowBook,
  onAddUpNext,
}: {
  notes: ReleaseNote[]
  today: string
  choiceIds: ReadonlySet<string>
  onShowBook: (id: string) => void
  onAddUpNext?: UpNextFn
}) {
  return (
    <section className="series-release" role="status">
      {notes.map((n) => (
        <p key={n.kind === 'book' ? n.book.id : `typed-${n.series}`} className="series-release-line">
          <ReleaseText note={n} today={today} onShowBook={onShowBook} />
          {n.kind === 'book' && <UpNextButton book={n.book} canPile={choiceIds.has(n.book.id)} onAddUpNext={onAddUpNext} />}
        </p>
      ))}
    </section>
  )
}

function ReleaseText({ note: n, today, onShowBook }: { note: ReleaseNote; today: string; onShowBook: (id: string) => void }) {
  const isToday = n.day === today
  if (n.kind === 'typed')
    return <span>🎉 The next {n.series} book is out {isToday ? 'today' : `since ${weekdayName(n.day)}`} (your date)</span>
  return (
    <span>
      🎉 {isToday ? 'Out today' : `Out since ${weekdayName(n.day)}`}:{' '}
      <button type="button" className="link-btn" onClick={() => onShowBook(n.book.id)}>
        {n.book.title}
      </button>{' '}
      ({n.series}
      {n.index !== undefined ? ` #${n.index}` : ''})
    </span>
  )
}

function ComingSoon({ items, onShowBook }: { items: SoonItem[]; onShowBook: (id: string) => void }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, SOON_SHOWN)
  return (
    <section className="dash-card series-soon" aria-labelledby="series-soon-h">
      <h2 id="series-soon-h">Coming out soon</h2>
      <ul className="series-soon-list">
        {shown.map((x) => (
          <li key={x.kind === 'book' ? x.book.id : `typed-${x.key}`}>
            <span className="knit-tag series-date">{soonLabel(x)}</span>
            {x.kind === 'book' ? (
              <>
                <button type="button" className="link-btn" onClick={() => onShowBook(x.book.id)}>
                  {x.book.title}
                </button>
                <span className="muted small-text">
                  {x.series}
                  {x.index !== undefined ? ` #${x.index}` : ''}
                </span>
              </>
            ) : (
              <>
                <span>Next {x.series} book</span>
                <span className="muted small-text">your date</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {!all && items.length > SOON_SHOWN && (
        <button type="button" className="link-btn small-text" onClick={() => setAll(true)}>
          Show {items.length - SOON_SHOWN} more
        </button>
      )}
    </section>
  )
}

function LeftHanging({
  items,
  onShowBook,
  onAddUpNext,
}: {
  items: Array<{ row: SeriesRow; next: SeriesNext }>
  onShowBook: (id: string) => void
  onAddUpNext?: UpNextFn
}) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, HANGING_SHOWN)
  return (
    <section className="series-hanging" id="series-hanging" aria-labelledby="series-hanging-h" tabIndex={-1}>
      <h2 id="series-hanging-h">Left hanging</h2>
      <ul className="series-rows-page">
        {shown.map(({ row, next }) => {
          if (next.kind !== 'book') return null
          const book = next.book
          return (
            <li key={row.key} className="dash-card series-hanging-card">
              <p>
                You last read {row.name} in {monthYear(lastActivity(row))}. Pick it back up?
              </p>
              <div className="series-hanging-next">
                <Spine book={book} onShowBook={onShowBook} small />
                <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
                  {book.title}
                </button>
                <UpNextButton book={book} canPile={next.canPile} onAddUpNext={onAddUpNext} />
              </div>
            </li>
          )
        })}
      </ul>
      {!all && items.length > HANGING_SHOWN && (
        <button type="button" className="link-btn small-text" onClick={() => setAll(true)}>
          Show {items.length - HANGING_SHOWN} more
        </button>
      )}
    </section>
  )
}

export function SeriesCard({
  row: r,
  choiceIds,
  typed,
  canType,
  today,
  onShowBook,
  onAddUpNext,
  onSetDay,
}: {
  row: SeriesRow
  choiceIds: ReadonlySet<string>
  typed?: TypedDay
  canType: boolean
  today: string
  onShowBook: (id: string) => void
  onAddUpNext?: UpNextFn
  onSetDay: (day: string | null) => void
}) {
  const next = seriesNext(r, choiceIds)
  const done = next.kind === 'done'
  const share = r.total ? r.read / r.total : 0
  return (
    <li className={done ? 'dash-card series-page-row done' : 'dash-card series-page-row'}>
      <div className="series-row-head">
        <h2 className="series-name-tag">
          {done && <span aria-label="finished">★ </span>}
          {r.name}
        </h2>
        <span className="muted small-text">
          {r.author && `${r.author} · `}
          {r.read} of {r.total} read
        </span>
      </div>
      <ol className="series-shelf">
        {r.slots.map((s, i) =>
          s.book ? (
            <li key={s.book.id}>
              <Spine book={s.book} index={s.index} onShowBook={onShowBook} />
            </li>
          ) : (
            <li key={`gap-${i}`} className="series-spine gap" aria-label={`Number ${s.index}: not on your shelf`}>
              <span className="series-spine-no">#{s.index}</span>
            </li>
          ),
        )}
      </ol>
      <div className={done ? 'series-knit-progress done' : 'series-knit-progress'} role="img" aria-label={`${r.read} of ${r.total} read`}>
        <span className="knit" style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
      <NextUp next={next} onShowBook={onShowBook} onAddUpNext={onAddUpNext} />
      {canType && <TypedDayRow typed={typed} today={today} onSetDay={onSetDay} />}
    </li>
  )
}

/** "+ Next book's release day": a day she types herself, shown under Coming out soon. */
function TypedDayRow({ typed, today, onSetDay }: { typed?: TypedDay; today: string; onSetDay: (day: string | null) => void }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const opener = useRef<HTMLButtonElement>(null)
  const close = () => {
    setEditing(false)
    requestAnimationFrame(() => opener.current?.focus())
  }
  if (editing)
    return (
      <form
        className="series-typed-form small-text"
        onSubmit={(e) => {
          e.preventDefault()
          if (!value) return
          onSetDay(value)
          close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }}
      >
        <label>
          Next book comes out on <input className="input" type="date" min={today} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
        </label>
        <button type="submit" className="btn small primary" disabled={!value}>
          Save
        </button>
        <button type="button" className="btn small" onClick={close}>
          Cancel
        </button>
      </form>
    )
  const open = () => {
    setValue(typed?.day ?? '')
    setEditing(true)
  }
  if (typed)
    return (
      <p className="series-typed small-text">
        <span>
          Next book: {shortDay(typed.day)} <span className="muted">(your date)</span>
        </span>
        <button type="button" className="link-btn small-text" ref={opener} onClick={open}>
          Change
        </button>
        <button type="button" className="link-btn small-text" onClick={() => onSetDay(null)}>
          Remove
        </button>
      </p>
    )
  return (
    <p className="series-typed small-text">
      <button type="button" className="link-btn small-text" ref={opener} onClick={open}>
        + Next book's release day
      </button>
    </p>
  )
}

/** Spine size by pages: 76–96 px high, 16–26 px wide; no pages: 86 high, 20 wide. */
function spineSize(pages?: number): { h: number; w: number } {
  if (!pages || pages <= 0) return { h: 86, w: 20 }
  const t = Math.min(1, Math.max(0, (pages - 100) / 600))
  return { h: Math.round(76 + 20 * t), w: Math.round(16 + 10 * t) }
}

/** Dark or light ink for text on a spine colour. */
function inkOn(color: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return '#fff'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? '#2b2233' : '#fff'
}

function Spine({ book, index, small, onShowBook }: { book: Book; index?: number; small?: boolean; onShowBook: (id: string) => void }) {
  const read = isRead(book)
  const reading = !read && book.status === 'reading'
  const progress = Math.round((book.progress ?? 0) * 100)
  const state = read ? 'read' : reading ? `reading, ${progress}%` : 'not read yet'
  const { h, w } = spineSize(book.pages)
  const scale = small ? 0.6 : 1
  const style = {
    '--c': book.color || '#8a7a9a',
    '--ink': inkOn(book.color || ''),
    '--fill': `${progress}%`,
    height: `${Math.round(h * scale)}px`,
    width: `${Math.max(16, Math.round(w * scale))}px`,
  } as React.CSSProperties
  return (
    <button
      type="button"
      className={`series-spine ${read ? 'read' : reading ? 'reading' : 'unread'}`}
      style={style}
      onClick={() => onShowBook(book.id)}
      aria-label={`${index !== undefined ? `#${index} ` : ''}${book.title}: ${state}`}
      title={book.title}
    >
      {!small && w >= 20 && (
        <span className="series-spine-title" aria-hidden>
          {book.title}
        </span>
      )}
      {!small && index !== undefined && (
        <span className="series-spine-no" aria-hidden>
          {index}
        </span>
      )}
    </button>
  )
}

/** The next book up in an unfinished series, with a button to put it on Up next. */
function NextUp({ next, onShowBook, onAddUpNext }: { next: SeriesNext; onShowBook: (id: string) => void; onAddUpNext?: UpNextFn }) {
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
      <UpNextButton book={book} canPile={next.canPile} onAddUpNext={onAddUpNext} />
    </p>
  )
}
