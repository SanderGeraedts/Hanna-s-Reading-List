import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import { monthName, sleepMonthCard, sleepMonthShelf, spotLabel } from '#/lib/sleepMonth'
import type { ShelfSpot } from '#/lib/sleepMonth'
import { Cover } from '../common'
import { useSleepMonth } from '../useSleepMonth'
import { BLANKETS } from '#/lib/night/blankets'
import { useCame } from './HillPicture'
import { blanketSrc, plankSrc, sleepMoonSrc } from '#/lib/night/scenePictures'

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
              {done.title} is your sleep read of {monthName(done.month)}. It's on the shelf on the Night page.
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

/**
 * A knitted blanket over the bottom of a cover, its month on it (T-0304). `seen`: the shelf has come into
 * view, so the pictures may be fetched; until then, and without them, it is a plain one in the same colour.
 */
function Blanket({ month, seen, mark }: { month: string; seen: boolean; mark?: string }) {
  const m = Number(month.slice(5, 7))
  const came = useCame(blanketSrc(m), seen)
  return (
    <svg className="sleep-month-blanket" viewBox="0 0 60 44" aria-hidden>
      <rect x={1} y={11} width={58} height={28} rx={2} fill={BLANKETS[m - 1]} />
      <rect x={0} y={4} width={60} height={8} rx={3} fill="#e6dcc4" />
      {came && <image href={blanketSrc(m)} x={-1} y={0} width={62} height={42.6} />}
      <text x={30} y={33} textAnchor="middle" className="sleep-month-stitch">
        {mark ?? monthName(month, false).toUpperCase()}
      </text>
    </svg>
  )
}

/** An empty spot: a toy moon asleep. */
function Moon({ seen }: { seen: boolean }) {
  const came = useCame(sleepMoonSrc, seen)
  return (
    <svg className="sleep-month-moon" viewBox="0 0 60 90" aria-hidden>
      {came ? <image href={sleepMoonSrc} x={4} y={18} width={48} height={48} /> : <path d="M34 26A17 17 0 1 0 43 52A14 14 0 1 1 34 26Z" fill="#e4cd8b" />}
      <text x={43} y={30} className="sleep-month-z">
        z
      </text>
      <text x={49} y={21} className="sleep-month-z small">
        z
      </text>
    </svg>
  )
}

/** Whether the shelf has come (nearly) into view: its pictures are not fetched before. */
function useSeen() {
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (seen || !el) return
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '200px' })
    o.observe(el)
    return () => o.disconnect()
  }, [seen, el])
  return { seen, at: setEl }
}

function Spot({ spot, seen, onShowBook }: { spot: ShelfSpot; seen: boolean; onShowBook?: (id: string) => void }) {
  const label = spotLabel(spot)
  if (spot.kind === 'moon')
    return (
      <li className="sleep-month-spot moon" title={label}>
        <span className="visually-hidden">{label}</span>
        <Moon seen={seen} />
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
        <Blanket month={spot.month} seen={seen} mark="?" />
      </li>
    )
  return (
    <li className="sleep-month-spot">
      <button type="button" className="sleep-month-book" title={label} aria-label={`${label}. Open the book`} onClick={() => onShowBook?.(spot.book.id)}>
        <Cover book={spot.book} small />
        <Blanket month={spot.month} seen={seen} />
      </button>
    </li>
  )
}

/**
 * The shelf on the Night page (T-0258): a row per year, newest first, each month's sleep read tucked
 * in a knitted blanket with the month on it; a sleeping toy moon for a month without sleep
 * reads. Tap a book to open it. During the month after, a picked month can be changed here.
 */
export function SleepMonthShelf({ books, accountId, today, onShowBook }: { books: Book[]; accountId: string | null; today: string; onShowBook?: (id: string) => void }) {
  const sm = useSleepMonth(accountId, books, today)
  const { seen, at } = useSeen()
  const rows = useMemo(() => sleepMonthShelf(sm.books, sm.picks, today), [sm.books, sm.picks, today])
  const [changing, setChanging] = useState(false)
  if (!rows.length) return null
  const change = rows[0].spots.find((s): s is Extract<ShelfSpot, { kind: 'book' }> => s.kind === 'book' && s.canChange)
  const reads = change ? sleepMonthCard(sm.books, undefined, today)?.reads : undefined
  return (
    <section ref={at} className="dash-card sleep-month-shelf" aria-labelledby="sleep-month-title" style={(seen ? { '--plank': `url("${plankSrc}")` } : undefined) as CSSProperties | undefined}>
      <h2 id="sleep-month-title">Sleep reads of the month</h2>
      {rows.map((r) => (
        <div key={r.year} className="sleep-month-row">
          <h3 className="small-text">{r.year}</h3>
          <ul className="sleep-month-spots">
            {r.spots.map((s) => (
              <Spot key={s.month} spot={s} seen={seen} onShowBook={onShowBook} />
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
