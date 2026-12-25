import { useId, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { monthName, sleepMonthCard, sleepMonthShelf, spotLabel } from '#/lib/sleepMonth'
import type { ShelfSpot } from '#/lib/sleepMonth'
import { Cover } from '../common'
import { useSleepMonth } from '../useSleepMonth'
import { NightFelt } from './NightFelt'

/** a felt colour per month, January first: soft night blankets */
const BLANKETS = ['#8fa8d8', '#d79bb4', '#9cc5a1', '#e3b77d', '#b6a0d6', '#7fb7c4', '#e39a8c', '#c9b46e', '#a58cc4', '#d6926a', '#8cb38f', '#c97f95']

const stars = (r: number | undefined) => (r ? `${'★'.repeat(Math.floor(r))}${r % 1 ? '½' : ''}` : '')

/** The month's sleep reads to pick from, the suggestion first and marked. */
function Choices({ reads, picked, month, onPick }: { reads: Book[]; picked?: string; month: string; onPick: (b: Book) => void }) {
  return (
    <ul className="sleep-month-choices" aria-label={`Sleep reads of ${monthName(month)}`}>
      {reads.map((b, i) => (
        <li key={b.id}>
          <button type="button" className={`sleep-month-choice${picked === b.id ? ' on' : ''}`} aria-pressed={picked === b.id} onClick={() => onPick(b)}>
            <Cover book={b} small />
            <span>
              <strong>{b.title}</strong>
              <span className="small-text muted">
                {stars(b.rating)}
                {i === 0 && <> {b.rating ? '· ' : ''}Suggested</>}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/**
 * "Sleep read of <month>" in Waiting for you (T-0258): from the first of the month, last month's
 * sleep reads to pick the cosiest from; it waits until she picks. After the pick a short "Tucked
 * in!" until OK. Nothing when last month had one sleep read (it wins by itself) or none.
 */
export function useSleepMonthWaiting(books: Book[], accountId: string | null, today: string, heard: boolean) {
  const sm = useSleepMonth(accountId, books, today)
  const [done, setDone] = useState<{ month: string; title: string } | null>(null)
  const card = useMemo(() => sleepMonthCard(sm.books, sm.picks, today), [sm.books, sm.picks, today])
  if (!heard) return null
  if (done)
    return (
      <ul className="waiting-list fresh-start sleep-month-card">
        <li>
          <span className="fresh-start-icon" aria-hidden>
            🌙
          </span>
          <div className="waiting-info">
            <p className="waiting-title">
              <strong>Tucked in! 💤</strong>
            </p>
            <p className="small-text">
              {done.title} is your sleep read of {monthName(done.month)}. It's on the felt shelf on the Night page.
            </p>
            <div className="chips">
              <button type="button" className="btn small primary tall" onClick={() => setDone(null)}>
                OK
              </button>
            </div>
          </div>
        </li>
      </ul>
    )
  if (!card) return null
  return (
    <ul className="waiting-list fresh-start sleep-month-card">
      <li>
        <span className="fresh-start-icon" aria-hidden>
          🌙
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>Sleep read of {monthName(card.month)}</strong>
          </p>
          <h3 className="fresh-start-step">Which one was the cosiest?</h3>
          <Choices
            reads={card.reads}
            month={card.month}
            onPick={(b) => {
              sm.pick(card.month, b.id)
              setDone({ month: card.month, title: b.title })
            }}
          />
        </div>
      </li>
    </ul>
  )
}

/** A felt blanket over the bottom of a cover, its month stitched on. */
function Blanket({ month, filter, mark }: { month: string; filter: string; mark?: string }) {
  const colour = BLANKETS[Number(month.slice(5, 7)) - 1]
  return (
    <svg className="sleep-month-blanket" viewBox="0 0 60 44" aria-hidden>
      <g filter={`url(#${filter})`}>
        <path d="M1 10 C10 4 20 13 30 8 S50 4 59 10 L59 43 L1 43 Z" fill={colour} />
        <path d="M1 10 C10 4 20 13 30 8 S50 4 59 10 L59 17 C50 12 40 20 30 15 S10 13 1 17 Z" fill="#f6ecd6" opacity={0.55} />
      </g>
      <path d="M4 21 C14 17 22 24 30 20 S48 17 56 21" fill="none" stroke="#fff8e8" strokeWidth={0.9} strokeDasharray="2.2 1.6" strokeLinecap="round" />
      <text x={30} y={35} textAnchor="middle" className="sleep-month-stitch">
        {mark ?? monthName(month, false).toUpperCase()}
      </text>
    </svg>
  )
}

/** An empty spot: a felt moon asleep. */
function Moon({ filter }: { filter: string }) {
  return (
    <svg className="sleep-month-moon" viewBox="0 0 60 90" aria-hidden>
      <g filter={`url(#${filter})`}>
        <path d="M36 26 A20 20 0 1 0 40 62 A16 16 0 1 1 36 26 Z" fill="#f3d98a" />
      </g>
      <path d="M24 44 q3 3 6 0" fill="none" stroke="#5b4a2e" strokeWidth={1.2} strokeLinecap="round" />
      <text x={43} y={30} className="sleep-month-z">
        z
      </text>
      <text x={49} y={21} className="sleep-month-z small">
        z
      </text>
    </svg>
  )
}

function Spot({ spot, filter, onShowBook }: { spot: ShelfSpot; filter: string; onShowBook?: (id: string) => void }) {
  const label = spotLabel(spot)
  if (spot.kind === 'moon')
    return (
      <li className="sleep-month-spot moon" title={label}>
        <span className="visually-hidden">{label}</span>
        <Moon filter={filter} />
        <span className="sleep-month-name" aria-hidden>
          {monthName(spot.month, false).toUpperCase()}
        </span>
      </li>
    )
  if (spot.kind === 'waiting')
    return (
      <li className="sleep-month-spot waiting" title={label}>
        <span className="visually-hidden">{label}</span>
        <span className="sleep-month-bed" aria-hidden />
        <Blanket month={spot.month} filter={filter} mark="?" />
      </li>
    )
  return (
    <li className="sleep-month-spot">
      <button type="button" className="sleep-month-book" title={label} aria-label={`${label}. Open the book`} onClick={() => onShowBook?.(spot.book.id)}>
        <Cover book={spot.book} small />
        <Blanket month={spot.month} filter={filter} />
      </button>
    </li>
  )
}

/**
 * The felt shelf on the Night page (T-0258): a row per year, newest first, each month's sleep read
 * tucked in a felt blanket with the month stitched on; a sleeping moon for a month without sleep
 * reads. Tap a book to open it. During the month after, a picked month can be changed here.
 */
export function SleepMonthShelf({ books, accountId, today, onShowBook }: { books: Book[]; accountId: string | null; today: string; onShowBook?: (id: string) => void }) {
  const sm = useSleepMonth(accountId, books, today)
  const filter = `sleep-felt-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const rows = useMemo(() => sleepMonthShelf(sm.books, sm.picks, today), [sm.books, sm.picks, today])
  const [changing, setChanging] = useState(false)
  if (!rows.length) return null
  const change = rows[0].spots.find((s): s is Extract<ShelfSpot, { kind: 'book' }> => s.kind === 'book' && s.canChange)
  const reads = change ? sleepMonthCard(sm.books, undefined, today)?.reads : undefined
  return (
    <section className="dash-card sleep-month-shelf" aria-labelledby="sleep-month-title">
      <svg width={0} height={0} className="sleep-month-defs" aria-hidden focusable="false">
        <defs>
          <NightFelt id={filter} />
        </defs>
      </svg>
      <h2 id="sleep-month-title">Sleep reads of the month</h2>
      {rows.map((r) => (
        <div key={r.year} className="sleep-month-row">
          <h3 className="small-text">{r.year}</h3>
          <ul className="sleep-month-spots">
            {r.spots.map((s) => (
              <Spot key={s.month} spot={s} filter={filter} onShowBook={onShowBook} />
            ))}
          </ul>
        </div>
      ))}
      {change && reads && (
        <>
          <button type="button" className="link-btn" aria-expanded={changing} onClick={() => setChanging((c) => !c)}>
            {changing ? 'Keep it' : `Change ${monthName(change.month, true).split(' ')[0]}'s pick`}
          </button>
          {changing && (
            <Choices
              reads={reads}
              month={change.month}
              picked={change.book.id}
              onPick={(b) => {
                sm.pick(change.month, b.id)
                setChanging(false)
              }}
            />
          )}
        </>
      )}
    </section>
  )
}
