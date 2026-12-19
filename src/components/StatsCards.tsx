import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { LONG_FROM, SHORT_UNDER, allTimeRecords, bookLengths, monthYear, pace } from '#/lib/statsMore'
import type { RecordKey } from '#/lib/statsMore'
import { RECORDS_FROM } from '#/lib/personalRecords'
import type { StatsYear } from '#/lib/yearCompare'

/** "2 December 2026" */
const longDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/**
 * The new Stats cards (T-0241): Book lengths and Pace, on This year and All years each for its own
 * span, and the all-time Records tab. Knitted bars per the Design: yarn is decoration only, every
 * value stands beside its bar in text.
 */

const fmt = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`

/** One knitted bar with its label and count beside it. */
function KnitBar({ label, value, max, best }: { label: string; value: number; max: number; best?: boolean }) {
  return (
    <li>
      <span className="hbar-label">{label}</span>
      <span className="hbar-track knit-track">
        <span className={best ? 'hbar knit knit-best' : 'hbar knit'} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </span>
      <span className="hbar-value">{fmt(value)}</span>
    </li>
  )
}

export function BookLengthsCard({ books, span, onShowBook }: { books: Book[]; span: StatsYear; onShowBook: (id: string) => void }) {
  const l = useMemo(() => bookLengths(books, span), [books, span])
  const groups = [
    { label: 'Short', value: l.short, hint: `under ${SHORT_UNDER} pages` },
    { label: 'Medium', value: l.medium, hint: `${SHORT_UNDER}–${LONG_FROM - 1} pages` },
    { label: 'Long', value: l.long, hint: `${LONG_FROM}+ pages` },
  ]
  const max = Math.max(...groups.map((g) => g.value))
  const id = `lengths-title-${span}`
  return (
    <section className="dash-card" aria-labelledby={id}>
      <h2 id={id}>Book lengths</h2>
      {l.counted === 0 ? (
        <p className="muted">No finished books with a page count yet.</p>
      ) : (
        <>
          <ul className="hbars knit-bars">
            {groups.map((g) => (
              <KnitBar key={g.label} label={`${g.label} (${g.hint})`} value={g.value} max={max} best={g.value === max && max > 0} />
            ))}
          </ul>
          <p className="small-text">Average: {plural(l.average, 'page')}</p>
          {l.thickest && (
            <p className="small-text">
              Thickest:{' '}
              <button className="link-btn" onClick={() => onShowBook(l.thickest!.book.id)}>
                {l.thickest.book.title}
              </button>{' '}
              <span className="muted">({plural(l.thickest.pages, 'page')})</span>
            </p>
          )}
        </>
      )}
      {l.unknown > 0 && (
        <p className="muted small-text">
          {l.unknown === 1 ? "1 book without a page count isn't counted." : `${fmt(l.unknown)} books without a page count aren't counted.`}
        </p>
      )}
    </section>
  )
}

export function PaceCard({ books, span, today = localDay() }: { books: Book[]; span: StatsYear; today?: string }) {
  const p = useMemo(() => pace(books, span, today), [books, span, today])
  const id = `pace-title-${span}`
  const bestYear = p.years?.length ? Math.max(...p.years.map((y) => y.perReadingDay)) : 0
  return (
    <section className="dash-card" aria-labelledby={id}>
      <h2 id={id}>Pace</h2>
      {p.readingDays === 0 ? (
        <p className="muted">Your pace shows up once you log some reading.</p>
      ) : (
        <>
          <p className="stats-number">
            <strong>{fmt(p.perReadingDay)}</strong>
            <span className="muted">pages on a reading day</span>
          </p>
          <p className="small-text">{plural(p.perDay, 'page')} a day on average</p>
          <p className="small-text">
            {p.bookDays !== undefined ? `A book takes you about ${plural(p.bookDays, 'day')}` : 'Finish two books to see how long a book takes you.'}
          </p>
          {p.month && (
            <>
              <p className="small-text">
                This month: {plural(p.month.now, 'page')} a day ({p.month.lastName}: {fmt(p.month.last)})
              </p>
              <ul className="hbars knit-bars" aria-hidden>
                <KnitBar label="This month" value={p.month.now} max={Math.max(p.month.now, p.month.last)} />
                <li>
                  <span className="hbar-label">{p.month.lastName}</span>
                  <span className="hbar-track knit-track">
                    <span className="hbar knit knit-compare" style={{ width: `${Math.max(p.month.now, p.month.last) ? (p.month.last / Math.max(p.month.now, p.month.last)) * 100 : 0}%` }} />
                  </span>
                  <span className="hbar-value">{fmt(p.month.last)}</span>
                </li>
              </ul>
            </>
          )}
          {p.years && p.years.length > 0 && (
            <div className="knit-columns" role="img" aria-label={`Pages on a reading day: ${p.years.map((y) => `${y.year}: ${y.perReadingDay}`).join(', ')}`}>
              {[...p.years].reverse().map((y) => (
                <span key={y.year} className="knit-column">
                  <span className="knit-column-value muted">{fmt(y.perReadingDay)}</span>
                  <span
                    className={y.perReadingDay === bestYear ? 'knit knit-col knit-best' : 'knit knit-col'}
                    style={{ height: `${bestYear ? (y.perReadingDay / bestYear) * 100 : 0}%` }}
                  />
                  <span className="rhythm-label muted">{y.year}</span>
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

/** The Records tab (T-0241): all-time records, "New this year" on the ones set this calendar year. */
export function AllTimeRecordsCard({
  books,
  kept,
  onShowBook,
  onOpenSeries,
  now,
}: {
  books: Book[]
  kept?: ReadonlySet<string>
  onShowBook: (id: string) => void
  onOpenSeries?: () => void
  now?: Date
}) {
  const r = useMemo(() => allTimeRecords(books, now ?? new Date(), kept), [books, now, kept])
  const p = r.personal
  const bookBtn = (b: Book) => (
    <button className="link-btn" onClick={() => onShowBook(b.id)}>
      {b.title}
    </button>
  )
  const seriesBtn = (name: string) =>
    onOpenSeries ? (
      <button className="link-btn" onClick={onOpenSeries}>
        {name}
      </button>
    ) : (
      name
    )
  const set = (day?: string) => day && <span className="muted"> · set in {monthYear(day)}</span>
  const rows: Array<{ key: RecordKey; label: string; value: React.ReactNode }> = []
  if (p.longest) rows.push({ key: 'longest', label: 'Longest book', value: <>{bookBtn(p.longest.book)} <span className="muted">{plural(p.longest.pages, 'page')}</span>{set(p.longest.day)}</> })
  if (p.fastest)
    rows.push({ key: 'fastest', label: 'Fastest read', value: <>{bookBtn(p.fastest.book)} <span className="muted">{p.fastest.days === 1 ? 'in one day' : `in ${fmt(p.fastest.days)} days`}</span>{set(p.fastest.day)}</> })
  if (p.streak) rows.push({ key: 'streak', label: 'Longest reading streak', value: <>{plural(p.streak, 'day')} in a row{set(p.streakEnd)}</> })
  if (p.booksMonth) rows.push({ key: 'booksMonth', label: 'Best month', value: <>{plural(p.booksMonth.books, 'book')} in {monthYear(p.booksMonth.month)}</> })
  if (p.pagesDay) rows.push({ key: 'pagesDay', label: 'Most pages in a day', value: <>{plural(p.pagesDay.pages, 'page')}{set(p.pagesDay.day)}</> })
  if (r.series.finished > 0) rows.push({ key: 'seriesFinished', label: 'Series finished', value: plural(r.series.finished, 'series', 'series') })
  const ls = r.series.longest
  if (ls)
    rows.push({
      key: 'longestSeries',
      label: 'Longest series read',
      value: ls.completed ? <>{seriesBtn(ls.name)} · {plural(ls.books, 'book')}</> : <>{plural(ls.books, 'book')} of {seriesBtn(ls.name)} so far</>,
    })
  return (
    <section className="dash-card" aria-labelledby="alltime-records-title">
      <h2 id="alltime-records-title">Records</h2>
      {/* every record counts from this day, so "set in December 2026" makes sense (UX review) */}
      <p className="muted small-text records-from">Counting from {longDay(RECORDS_FROM)}.</p>
      {rows.length === 0 ? (
        <p className="muted">Your records show up here once you have finished a book.</p>
      ) : (
        <dl className="records">
          {rows.map((row) => (
            <div key={row.key}>
              <dt>{row.label}</dt>
              <dd>
                {row.value}
                {r.newThisYear.has(row.key) && <span className="knit-tag knit-tag-new">New this year</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
