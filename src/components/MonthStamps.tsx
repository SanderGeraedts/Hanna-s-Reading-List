import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { challengeFor, ownMonthPicks, thisMonth } from '#/lib/monthChallenge'
import type { PicksOf } from '#/lib/monthChallenge'
import { isMonthly } from '#/lib/ownChallenges'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { monthStamp, stampsDone, yearOfMonths } from '#/lib/monthThemes'
import type { MonthStamp } from '#/lib/monthThemes'
import { Ring } from './MoreGoals'
import { monthName } from './common'
import { FeltPatch } from './FeltPatch'
import type { FeltColour, PatchShape } from '#/lib/feltPatch'

/** Each month's stamp as a sewn-on felt patch (T-0230): January to December, a shape and a felt. */
const STAMP_FELT: readonly [PatchShape, FeltColour][] = [
  ['star', 'slate'],
  ['heart', 'rose'],
  ['scallop', 'sage'],
  ['circle', 'slate'],
  ['scallop', 'rose'],
  ['star', 'mustard'],
  ['circle', 'sage'],
  ['square', 'mustard'],
  ['heart', 'oat'],
  ['scallop', 'mustard'],
  ['square', 'rose'],
  ['star', 'sage'],
]

/**
 * The month's theme and the year of months (Hanna, 29 November 2026; see monthThemes.ts): a
 * small ring for this month's theme, and twelve stamps for the year.
 */

/** Every monthly challenge's picks: the Monthly challenge's, then her own book-a-month ones. */
export function usePicks(books: Book[], own: readonly OwnChallenge[]): PicksOf[] {
  return useMemo(
    () => [(y: number) => challengeFor(books, y), ...own.filter(isMonthly).map((c) => ownMonthPicks(c, books))],
    [books, own],
  )
}

const stampLine = (s: MonthStamp) =>
  s.stamped ? (s.ownDone && s.done < s.target ? 'Stamped with your own book' : 'Stamped!') : `${s.target - s.done} more to go`

/** This month's theme with its ring: on the dashboard and at the top of the year card. */
export function ThemeNow({ stamp }: { stamp: MonthStamp }) {
  const month = monthName(Number(stamp.month.slice(5, 7)))
  return (
    <div className="theme-now">
      <Ring done={stamp.stamped ? stamp.target : stamp.done} goal={stamp.target} label={`${month} theme, ${stamp.theme.name}: ${stamp.done} of ${stamp.target} books${stamp.stamped ? ', stamped' : ''}`} />
      <div>
        <span className="small-text muted">{month}’s theme</span>
        <strong>
          <span aria-hidden>{stamp.theme.icon}</span> {stamp.theme.name}
        </strong>
        <p className="muted small-text">
          Finish {stamp.target} books: {stamp.theme.what}, or your own book for {month}. {stampLine(stamp)}
        </p>
      </div>
    </div>
  )
}

/** The dashboard's ring for this month's theme. */
export function ThemeNowRow({ books, own }: { books: Book[]; own: readonly OwnChallenge[] }) {
  const today = localDay()
  const picks = usePicks(books, own)
  const stamp = useMemo(() => monthStamp(books, thisMonth(today), picks, today), [books, picks, today])
  return <ThemeNow stamp={stamp} />
}

/** The year of months on the Challenges page: this month's theme, then twelve stamps. */
export function YearOfMonthsCard({ books, own, year }: { books: Book[]; own: readonly OwnChallenge[]; year: number }) {
  const today = localDay()
  const picks = usePicks(books, own)
  const months = useMemo(() => yearOfMonths(books, year, picks, today), [books, year, picks, today])
  const current = months.find((m) => m.current)
  const n = stampsDone(months)
  return (
    <section className="dash-card year-of-months" aria-labelledby="year-of-months-title">
      <div className="dash-card-head">
        <h2 id="year-of-months-title">A year of months</h2>
        <span className="muted small-text">{`${n} of 12 stamps${n === 12 ? ' · 📮 Badge!' : ''}`}</span>
      </div>
      {current && <ThemeNow stamp={current} />}
      <ul className="month-stamps" aria-label={`Month stamps ${year}`}>
        {months.map((m) => {
          const name = monthName(Number(m.month.slice(5, 7)))
          const [shape, felt] = STAMP_FELT[(Number(m.month.slice(5, 7)) + 11) % 12]
          const state = m.stamped ? 'stamped' : m.future ? 'still to come' : m.current ? `${m.done} of ${m.target}` : 'no stamp'
          const label = `${name}: ${m.theme.name}, ${state}`
          return (
            <li
              key={m.month}
              className={`month-stamp${m.stamped ? ' stamped' : ''}${m.current ? ' current' : ''}${m.future ? ' future' : ''}`}
              aria-label={label}
              title={`${label} (${m.theme.what})`}
            >
              <FeltPatch className="month-stamp-icon" shape={shape} colour={felt} sewn={m.stamped}>
                {m.theme.icon}
              </FeltPatch>
              <span className="month-stamp-name" aria-hidden>
                {name.slice(0, 3)}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="muted small-text">Each month has a theme that follows the season. Sleep reads don't count.</p>
    </section>
  )
}
