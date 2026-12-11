import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { MONTH_NAMES, guestId, monthPick, starLabel, yearStars } from '#/lib/somedayMonth'
import { PILE_CAP } from '#/lib/someday'
import type { SdMonth } from '#/lib/somedayMonth/store'
import { Cover } from './common'

/**
 * The Someday book of the month on the Challenges page (T-0198, Hanna 11 December 2026): this
 * month's surprise book from Someday (tap opens it), "Pick another" once a month, and the year's
 * twelve stars: ⭐ finished within its month, a dim star for a past month without, an empty one for
 * the months to come.
 */
export function SomedayMonthCard({
  books,
  sd,
  year,
  onShowBook,
  onRepick,
  today = localDay(),
}: {
  books: Book[]
  sd: SdMonth | undefined
  /** the year the page shows */
  year: number
  onShowBook: (id: string) => void
  /** "Pick another"; left out: the button isn't offered (a year looked back on, or not saved yet) */
  onRepick?: () => void
  today?: string
}) {
  const thisYear = Number(today.slice(0, 4))
  const pick = useMemo(() => monthPick(sd, books, today), [sd, books, today])
  const stars = useMemo(() => yearStars(sd, books, year, today), [sd, books, year, today])
  const guest = useMemo(() => guestId(sd, books, today), [sd, books, today])
  const lit = stars.filter((s) => s === 'star').length
  const monthName = MONTH_NAMES[Number(today.slice(5, 7)) - 1]
  return (
    <section className="dash-card someday-month" aria-labelledby="someday-month-title">
      <div className="dash-card-head">
        <h2 id="someday-month-title">Someday book of the month</h2>
        <span className="muted small-text">{`${lit} of 12 ⭐`}</span>
      </div>
      {year === thisYear &&
        (pick?.book ? (
          <div className="challenge-now someday-month-now">
            <button className="cover-btn" aria-label={`Open ${pick.book.title}`} onClick={() => onShowBook(pick.book!.id)}>
              <Cover book={pick.book} small />
            </button>
            <div>
              <span className="small-text muted">{monthName}’s surprise from Someday</span>
              <button type="button" className="link-btn" onClick={() => onShowBook(pick.book!.id)}>
                <strong>{pick.book.title}</strong>
              </button>
              {pick.book.authors.length > 0 && <span className="small-text">{pick.book.authors.join(', ')}</span>}
              <p className="muted small-text">
                {pick.done
                  ? `⭐ Done for ${monthName}!`
                  : guest === pick.book.id
                    ? `A guest on your pile this month: it doesn’t count toward your ${PILE_CAP}.`
                    : pick.book.status === 'reading'
                      ? 'Reading it now.'
                      : `Finish it in ${monthName} for a star.`}
              </p>
              {pick.canRepick && onRepick && !pick.done && (
                <button type="button" className="btn small" onClick={onRepick}>
                  Pick another
                </button>
              )}
              {pick.repicked && !pick.done && <p className="muted small-text">You picked another this month.</p>}
            </div>
          </div>
        ) : pick ? (
          <p className="small-text">
            This month’s book is no longer on your shelf.{' '}
            {pick.canRepick && onRepick && (
              <button type="button" className="btn small" onClick={onRepick}>
                Pick another
              </button>
            )}
          </p>
        ) : (
          <p className="muted small-text">Nothing on Someday to pick from.</p>
        ))}
      <ul className="someday-month-stars" aria-label={`Someday books of ${year}`}>
        {stars.map((s, i) => {
          const label = starLabel(s, i)
          return (
            <li key={i} className={`someday-star ${s}`} aria-label={label} title={label}>
              <span className="someday-star-icon" aria-hidden>
                {s === 'star' || s === 'missed' ? '★' : '☆'}
              </span>
              <span className="someday-star-name" aria-hidden>
                {MONTH_NAMES[i].slice(0, 3)}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="muted small-text">Each month the app picks one book from Someday. Finish it within its month for a star.</p>
    </section>
  )
}

/** The dashboard's line for it, in This month's challenges (T-0198). */
export function SomedayMonthLine({ books, sd, onShowBook, today = localDay() }: { books: Book[]; sd: SdMonth | undefined; onShowBook: (id: string) => void; today?: string }) {
  const pick = useMemo(() => monthPick(sd, books, today), [sd, books, today])
  if (!pick?.book) return null
  const book = pick.book
  return (
    <li className="challenge-now someday-month-line">
      <button className="cover-btn" aria-label={`Open ${book.title}`} onClick={() => onShowBook(book.id)}>
        <Cover book={book} small />
      </button>
      <div>
        <span className="small-text muted">This month’s Someday book:</span>
        <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
          <strong>{book.title}</strong>
        </button>
        {pick.done && <p className="small-text">⭐ Done!</p>}
      </div>
    </li>
  )
}
