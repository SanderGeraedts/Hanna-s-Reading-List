import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { NEED_BOOKS, NEED_YEAR, kindCovers, paceShown, readerLine, readerOf, slowStarsLine, yearsSide } from '#/lib/aboutMe'
import type { Kind, Reader, YearPart, YearsSide } from '#/lib/aboutMe'
import type { seriesGroups } from '#/lib/series'
import { sleepReadIds } from '#/lib/sleepSeries'
import { slowOn } from '#/lib/slowBooksStore'
import type { SlowBooks } from '#/lib/slowBooksStore'
import { BarFill, Cover } from './common'

interface Props {
  books: Book[]
  /** the shelf's own series groups, for the sleep series (working them out again would be slow) */
  groups: ReturnType<typeof seriesGroups>
  /** her two switches, for the line at the foot */
  slow: SlowBooks | undefined
  onShowBook: (id: string) => void
  /** Settings, at the card with the switches */
  onSettings: () => void
}

const booksText = (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`

/**
 * 🪞 About me, a tab of My books (T-0294): which books she takes slowly, which fly by, and this year
 * next to last year. It only says what enough books support (aboutMe.ts), and nothing is saved.
 */
export function AboutMePage({ books, groups, slow, onShowBook, onSettings }: Props) {
  const today = localDay()
  const sleep = useMemo(() => sleepReadIds(books, groups), [books, groups])
  const reader = useMemo(() => readerOf(books, sleep, today), [books, sleep, today])
  const years = useMemo(() => yearsSide(books, sleep, today), [books, sleep, today])
  const n = reader.measured.length
  const enough = n >= NEED_BOOKS
  return (
    <div className="dashboard">
      <div className="stats-page about-page">
        <header className="challenges-head">
          <h1>About me</h1>
          {enough && <p className="muted">From {n} finished books. Sleep reads are left out.</p>}
        </header>
        {enough ? <Kinds reader={reader} onShowBook={onShowBook} /> : <TooFew n={n} />}
        {(enough || years.enough) && <Years years={years} />}
        {!enough && <Soon years={years.enough} />}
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
        This page needs {NEED_BOOKS} finished books with a start day and a page count, so that what it says is really true. {n === 0 ? 'You have none yet.' : `You have ${n}.`}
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
