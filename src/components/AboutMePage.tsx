import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { NEED_BOOKS, NEED_YEAR, NO_PAGES, addStart, dropStart, latestFirst, kindCovers, paceShown, readerLine, readerOf, slowStarsLine, usableBooks, usableLine, yearsSide } from '#/lib/aboutMe'
import type { Kind, Reader, StartSuggestion, Unusable, YearPart, YearsSide } from '#/lib/aboutMe'
import type { seriesGroups } from '#/lib/series'
import { longDay } from '#/lib/bookBirthdays'
import { sleepReadIds } from '#/lib/sleepSeries'
import { slowOn } from '#/lib/slowBooksStore'
import type { SlowBooks } from '#/lib/slowBooksStore'
import { openNextBookOn } from './bookPanelTab'
import { BarFill, Cover } from './common'

interface Props {
  books: Book[]
  /** the shelf's own series groups, for the sleep series (working them out again would be slow) */
  groups: ReturnType<typeof seriesGroups>
  /** her two switches, for the line at the foot */
  slow: SlowBooks | undefined
  onShowBook: (id: string) => void
  /** opens a book over this page, so she keeps her place in the list */
  onOpenHere: (id: string) => void
  /** saves her yes to a suggested start date */
  onUpdate: (id: string, patch: (book: Book) => Partial<Book>) => void
  /** a book is open: when it closes, focus goes back to its row */
  panelOpen?: boolean
  /** Settings, at the card with the switches */
  onSettings: () => void
}

const booksText = (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`

/**
 * 🪞 About me, a tab of My books (T-0294): which books she takes slowly, which fly by, and this year
 * next to last year. It only says what enough books support (aboutMe.ts), and nothing is saved.
 */
export function AboutMePage({ books, groups, slow, onShowBook, onOpenHere, onUpdate, panelOpen = false, onSettings }: Props) {
  const today = localDay()
  const sleep = useMemo(() => sleepReadIds(books, groups), [books, groups])
  const reader = useMemo(() => readerOf(books, sleep, today), [books, sleep, today])
  const years = useMemo(() => yearsSide(books, sleep, today), [books, sleep, today])
  const usable = useMemo(() => usableBooks(books, sleep, today), [books, sleep, today])
  const n = reader.measured.length
  const enough = n >= NEED_BOOKS
  // busy in the list before the 12th book: it stays where it is, unfolded, until she leaves the page
  const [stay, setStay] = useState(false)
  /** she did something in the list: a folded one doesn't close by itself */
  const [busy, setBusy] = useState(false)
  const folded = enough && !stay
  const [all, setAll] = useState(false)
  const [opened, setOpened] = useState<string | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const wasOpen = useRef(panelOpen)
  useEffect(() => {
    // a filled in book has left the list: then the list itself takes the focus
    if (wasOpen.current && !panelOpen && opened)
      (list.current?.querySelector<HTMLElement>(`[data-book="${CSS.escape(opened)}"]`) ?? list.current)?.focus({ preventScroll: true })
    wasOpen.current = panelOpen
  }, [panelOpen, opened])
  // start dates added on this visit: their rows stay where they are, with an Undo, so nothing moves under her finger
  const [added, setAdded] = useState<Record<string, { row: Unusable; day: string }>>({})
  const kept = books.flatMap((book) => {
    const a = Object.hasOwn(added, book.id) ? added[book.id] : undefined
    return a && book.started?.includes(a.day) ? [{ ...a, book }] : []
  })
  const days = new Map(kept.map((a) => [a.book.id, a.day]))
  const still = new Set(usable.missing.map((m) => m.book.id))
  const rows = [...usable.missing, ...kept.filter((a) => !still.has(a.book.id)).map((a) => ({ ...a.row, book: a.book, lacks: [] }))].sort(latestFirst)
  const missing = rows.length > 0 && (
    <Missing
      rows={rows}
      count={usable.missing.length}
      days={days}
      onStart={(row, day) => {
        if (!enough) setStay(true)
        setBusy(true)
        onUpdate(row.book.id, addStart(day))
        setAdded((now) => ({ ...now, [row.book.id]: { row, day } }))
      }}
      onUndo={(row, day) => {
        onUpdate(row.book.id, dropStart(day))
        setAdded(({ [row.book.id]: _, ...rest }) => rest)
      }}
      folded={folded}
      open={busy}
      all={all}
      onAll={setAll}
      list={list}
      onOpen={({ book, lacks }) => {
        // the dates are on Reading, the pages under More
        openNextBookOn(lacks.some((l) => l !== NO_PAGES) ? 'reading' : 'more')
        if (!enough) setStay(true)
        setBusy(true)
        setOpened(book.id)
        onOpenHere(book.id)
      }}
    />
  )
  return (
    <div className="dashboard">
      <div className="stats-page about-page">
        <header className="challenges-head">
          <h1>About me</h1>
          {usable.missing.length > 0 ? (
            <p className="muted">{usableLine(usable)}</p>
          ) : (
            enough && <p className="muted">From {n} finished books. Sleep reads are left out.</p>
          )}
        </header>
        {enough ? <Kinds reader={reader} onShowBook={onShowBook} /> : <TooFew n={n} />}
        {!folded && missing}
        {(enough || years.enough) && <Years years={years} />}
        {!enough && <Soon years={years.enough} />}
        {folded && missing}
        <p className="small-text about-foot">
          {footLine(slowOn(slow, 'h'), slowOn(slow, 'q'))}{' '}
          <button type="button" className="link-btn" onClick={onSettings}>
            Change this in Settings
          </button>
        </p>
      </div>
    </div>
  )
}

function footLine(hint: boolean, question: boolean): string {
  if (hint && question) return 'You get a hint before a slow kind of book, and a small question when one lies still.'
  if (hint) return 'You get a hint before a slow kind of book.'
  if (question) return 'You get a small question when a book lies still.'
  return 'Hints and questions are off.'
}

function Kinds({ reader, onShowBook }: { reader: Reader; onShowBook: (id: string) => void }) {
  const { slow, fast, usual } = reader
  const max = Math.max(usual, ...slow.map((k) => k.pace), ...fast.map((k) => k.pace))
  const card = { usual, max, onShowBook }
  return (
    <>
      <section className="dash-card" aria-label="In one sentence">
        <p className="about-lead">{readerLine(reader)}</p>
      </section>
      {(slow.length > 0 || fast.length > 0) && (
        <div className="about-two">
          {slow.length > 0 && <KindCard id="about-slow" title="Books you take slowly" kinds={slow} close={slowStarsLine(reader)} {...card} />}
          {fast.length > 0 && (
            <KindCard id="about-fast" title="Books that fly by" kinds={fast} close={slow.length > 0 ? `Nice to have one of these ready after ${slow[0].one}.` : undefined} {...card} />
          )}
        </div>
      )}
    </>
  )
}

function KindCard({
  id,
  title,
  kinds,
  usual,
  max,
  close,
  onShowBook,
}: {
  id: string
  title: string
  kinds: Kind[]
  usual: number
  /** the fastest pace on both cards: one scale */
  max: number
  close?: string
  onShowBook: (id: string) => void
}) {
  const perDay = (pace: number) => `${paceShown(pace)} ${paceShown(pace) === 1 ? 'page' : 'pages'} a day`
  return (
    <section className="dash-card" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p className="muted small-text">Pages a day, from the day you start to the day you finish</p>
      <ul className="hbars">
        {kinds.map((k) => (
          <BarRow
            key={k.id}
            label={k.label}
            sub={`${k.note ? `${k.note} · ` : ''}${booksText(k.books.length)}`}
            spoken={`${k.label}, ${k.noteSpoken ? `${k.noteSpoken}, ` : ''}from ${booksText(k.books.length)}: ${perDay(k.pace)}`}
            value={String(paceShown(k.pace))}
            share={k.pace / max}
            look="best"
          />
        ))}
        <BarRow label="Your usual" sub="all books" spoken={`Your usual, all books: ${perDay(usual)}`} value={String(paceShown(usual))} share={usual / max} look="compare" />
      </ul>
      <div className="about-covers">
        {kindCovers(kinds[0]).map((b) => (
          <button key={b.id} type="button" className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
            <Cover book={b} small />
          </button>
        ))}
      </div>
      {close && <p>{close}</p>}
    </section>
  )
}

/** One bar; the row is read out as one sentence, the pieces are for the eye. */
function BarRow({ label, sub, spoken, value, share, look }: { label: string; sub?: string; spoken: string; value: string; share: number; look?: 'best' | 'compare' }) {
  return (
    <li>
      <span className="visually-hidden">{spoken}</span>
      <span className="about-label" aria-hidden>
        {label}
        {sub && <span className="muted small-text">{sub}</span>}
      </span>
      <span className="hbar-track" aria-hidden>
        {share > 0 && <span className={look ? `hbar ${look}` : 'hbar'} style={{ width: `${share * 100}%` }} />}
      </span>
      <span className="hbar-value" aria-hidden>
        {value}
      </span>
    </li>
  )
}

function Years({ years }: { years: YearsSide }) {
  const { year, now, then, upTo, whole } = years
  return (
    <section className="dash-card" aria-labelledby="about-years">
      <h2 id="about-years">{whole ? `${year} next to ${year - 1}` : 'This year next to last year'}</h2>
      {years.enough ? (
        <>
          <p className="muted small-text">
            {whole ? 'Both whole years' : `Up to ${upTo} in both years`}: {booksText(now)} in {year}, {then} in {year - 1}
          </p>
          {years.parts.length > 0 && (
            <div className="about-years">
              {years.parts.map((p) => (
                <YearBars key={p.id} part={p} year={year} />
              ))}
            </div>
          )}
          {years.genres && <p>{years.genres}</p>}
          {whole && (
            <p className="muted small-text">
              {year + 1} next to {year} comes here by itself, once both have {NEED_YEAR} finished books up to the same day.
            </p>
          )}
        </>
      ) : (
        <>
          {/* "up to the same day": on 1 January last year is one day long too */}
          <p>This shows up once both years have {NEED_YEAR} finished books up to the same day.</p>
          <p className="muted small-text">
            Up to {upTo}: {then} in {year - 1} · {now} in {year}
          </p>
        </>
      )}
    </section>
  )
}

function YearBars({ part, year }: { part: YearPart; year: number }) {
  const max = Math.max(part.then, part.now)
  const row = (y: number, value: number, look?: 'compare') => {
    const text = `${value.toLocaleString('en-GB')}${part.unit ?? ''}`
    return <BarRow label={String(y)} spoken={`${y}: ${text}`} value={text} share={value / max} look={look} />
  }
  return (
    <div>
      <h3>{part.title}</h3>
      <p className="muted small-text">{part.line}</p>
      <ul className="hbars">
        {row(year - 1, part.then, 'compare')}
        {row(year, part.now)}
      </ul>
    </div>
  )
}

function TooFew({ n }: { n: number }) {
  return (
    <section className="dash-card" aria-labelledby="about-few">
      <h2 id="about-few">Getting to know you as a reader</h2>
      <p>
        This page needs {NEED_BOOKS} finished books with a start date and a page count, so that what it says is really true. {n === 0 ? 'You have none yet.' : `You have ${n}.`}
      </p>
      <span className="progress-bar" role="progressbar" aria-label="Books so far" aria-valuenow={n} aria-valuemin={0} aria-valuemax={NEED_BOOKS}>
        <BarFill pct={(n / NEED_BOOKS) * 100} />
      </span>
      <p className="muted small-text">
        {n} of {NEED_BOOKS} books. It counts by itself when you start and finish a book here. Sleep reads are left out.
      </p>
    </section>
  )
}

/** Rows shown before "Show all N". */
const FIRST = 10

/** The finished books the page can't use yet, each with what it is missing; a tap opens the book. */
function Missing({
  rows,
  count,
  days,
  folded,
  open,
  all,
  onAll,
  list: ref,
  onOpen,
  onUndo,
  onStart,
}: {
  /** what is missing something, and the books just given a start date */
  rows: Unusable[]
  count: number
  /** the start dates added on this visit, by book */
  days: ReadonlyMap<string, string>
  folded: boolean
  /** folded, but she was busy in it */
  open: boolean
  all: boolean
  onAll: (all: boolean) => void
  list: RefObject<HTMLUListElement | null>
  onOpen: (m: Unusable) => void
  onUndo: (row: Unusable, day: string) => void
  onStart: (row: Unusable, day: string) => void
}) {
  const title = count ? `${booksText(count)} missing something` : 'Nothing is missing any more'
  const [said, setSaid] = useState('')
  const list = (
    <div className="about-list">
      {count > 0 && <p className="muted small-text">Tap a book to fill it in. It counts straight away.</p>}
      <p className="visually-hidden" role="status">
        {said}
      </p>
      <ul className="about-missing" ref={ref} tabIndex={-1}>
        {(all ? rows : rows.slice(0, FIRST)).map((row) => {
          const { book, lacks, suggest } = row
          return (
          <li key={book.id}>
            <button type="button" data-book={book.id} onClick={() => onOpen({ book, lacks })}>
              <Cover book={book} small />
              <span>
                <span>{book.title}</span> <span className="muted small-text">{lacks.join(' · ')}</span>
              </span>
            </button>
            <StartDate
              title={book.title}
              suggest={suggest}
              added={days.get(book.id)}
              onStart={(day) => {
                onStart(row, day)
                setSaid(`${book.title}: started on ${longDay(day)}.`)
              }}
              onUndo={(day) => {
                onUndo(row, day)
                setSaid(`${book.title}: start date taken back.`)
              }}
            />
          </li>
          )
        })}
      </ul>
      {rows.length > FIRST && (
        <button type="button" className="link-btn" aria-expanded={all} onClick={() => onAll(!all)}>
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  )
  if (folded)
    return (
      <details className="dash-card about-fold" open={open || undefined}>
        <summary>{title}</summary>
        {list}
      </details>
    )
  return (
    <section className="dash-card" aria-labelledby="about-missing">
      <h2 id="about-missing">{title}</h2>
      {list}
    </section>
  )
}

/** A second tap this soon after the first is the same tap. */
const SAME_TAP = 600

/** A suggested start date and its Undo: one button in one place, so a double tap does one thing. */
function StartDate({ title, suggest, added, onStart, onUndo }: { title: string; suggest?: StartSuggestion; added?: string; onStart: (day: string) => void; onUndo: (day: string) => void }) {
  const last = useRef(-Infinity)
  const day = added ?? suggest?.day
  if (!day) return null
  const before = !added && suggest?.before
  return (
    <div className="about-suggest">
      <span className="small-text">
        {added ? 'Started on' : 'First in your calendar on'} {longDay(day)}
        {before && `, with ${Math.round(before * 100)}% already read, so you began earlier`}
      </span>
      <button
        type="button"
        className="btn small"
        aria-label={added ? `Undo the start date of ${title}` : `Use as start date of ${title}: ${longDay(day)}`}
        onClick={(e) => {
          if (e.timeStamp - last.current < SAME_TAP) return
          last.current = e.timeStamp
          if (added) onUndo(day)
          else onStart(day)
        }}
      >
        {added ? 'Undo' : 'Use as start date'}
      </button>
    </div>
  )
}

function Soon({ years }: { years: boolean }) {
  return (
    <section className="dash-card" aria-labelledby="about-soon">
      <h2 id="about-soon">What will be here</h2>
      <ul className="about-soon">
        <li>
          <span aria-hidden>🫖</span>
          <span>Which books you take slowly</span>
        </li>
        <li>
          <span aria-hidden>🪁</span>
          <span>Which books fly by</span>
        </li>
        {!years && (
          <li>
            <span aria-hidden>🌱</span>
            <span>How this year is different from last year, once both years have {NEED_YEAR} books</span>
          </li>
        )}
      </ul>
    </section>
  )
}
