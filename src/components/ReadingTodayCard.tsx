import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay, statusPatch } from '#/lib/library'
import { STILL_SHOWN, cleanStillShown, lyingStill, movedOn, stillAnswered, withShown } from '#/lib/lyingStill'
import type { StillShown } from '#/lib/lyingStill'
import { deviceStorage } from '#/lib/deviceStorage'
import { useHoliday } from './StreakContext'
import { position, quickBooks, stepOf, stepPatch } from '#/lib/quickUpdate'
import { dayText, daysToFinish } from '#/lib/finishEstimate'
import { placeLine, weekDots } from '#/lib/todayDashboard'
import { BarFill, Cover } from './common'
import { OpenLink } from './OpenLink'
import { deriveOrders, openOrder } from '#/lib/bookshop/orders'
import { OrderRow } from './bookshop/BookshopCard'
import { useReducedMotion } from './creatures/pose'
import { DartsLookOn } from './darts/lookContext'
import { checkoutSaying, pagesLeft } from '#/lib/darts/sayings'
import { useKeptDays } from './KeptDaysContext'
import { sleepReadIds } from '#/lib/sleepSeries'
import { DartsLine } from './darts/DartsLine'
import { BracketLine } from './darts/predict/BracketLine'
import { DogLine } from './dog/DogLine'
import type { DartsState } from './darts/useDarts'
import { PracticeLine } from './music/PracticeLine'

type Update = (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void

/** which standstills this device asked about; a browser that keeps nothing simply forgets */
function readShown(): StillShown {
  try {
    return cleanStillShown(JSON.parse(deviceStorage()?.getItem(STILL_SHOWN) ?? 'null'))
  } catch {
    return {}
  }
}
function writeShown(shown: StillShown) {
  try {
    deviceStorage()?.setItem(STILL_SHOWN, JSON.stringify(shown))
  } catch {
    // storage refused or full: not kept
  }
}

/**
 * Reading today (T-0124, D-0093): the one card about the books she is on, in place of the strip
 * at the top, Currently reading, Finish by and the week calendar. This week as seven dots (the
 * streak stands beside the big number, DayStrip, T-0275), and per book: progress, the finish day, where it is set, and + to log today's
 * reading without opening the book (the same steps as the 📖 quick update).
 */
export function ReadingTodayCard({
  books,
  onShowBook,
  onUpdate,
  onOpenCalendar,
  onOpenMap,
  welcomeLine,
  goalLine,
  darts,
  onOpenDarts,
  onOpenBracket,
  onOpenOrchestra,
  askStill = false,
}: {
  books: Book[]
  onShowBook: (id: string) => void
  onUpdate: Update
  onOpenCalendar?: () => void
  onOpenMap?: () => void
  /** the short welcome when there is no shelf pet to wave (T-0137): "👋 Nice to see you" */
  welcomeLine?: string | null
  /** this week's goal, Monday to Saturday (T-0137): "This week: read on 4 days" */
  goalLine?: string | null
  /** darts (T-0150): one line under the week, never a block (D-0093) */
  darts?: DartsState
  onOpenDarts?: () => void
  /** the 🔮 bracket line while a bracket tab shows (T-0170) */
  onOpenBracket?: () => void
  /** the 🎻 beside the practice line: the Orchestra page */
  onOpenOrchestra?: () => void
  /** ask "Still in the mood for this one?" under a book that lies still (T-0294); off by her switch */
  askStill?: boolean
}) {
  const today = localDay()
  const kept = useKeptDays()
  // a customer order as one small daily line (T-0136 review; Hanna: it stays on the dashboard)
  const order = useMemo(() => {
    try {
      return openOrder(deriveOrders(books, today))
    } catch {
      return null
    }
  }, [books, today])
  const reduce = useReducedMotion()
  const dots = useMemo(() => weekDots(books, today, kept), [books, today, kept])
  const all = useMemo(() => quickBooks(books), [books])
  // a sleep read she is on is not in Reading today: it is only on the Sleep shelf (Hanna, 3 December 2026)
  const sleep = useMemo(() => sleepReadIds(books), [books])
  const awake = all.filter((b) => b.status === 'reading' && !sleep.has(b.id))
  const paused = all.filter((b) => b.status === 'paused' && !sleep.has(b.id))

  // one question a visit: after her answer the next book waits until she comes back
  const { holiday } = useHoliday()
  const [answer, setAnswer] = useState<{ id: string; said?: string } | null>(null)
  const [shown] = useState(readShown)
  const still = useMemo(
    () => (askStill && !answer ? lyingStill(books, sleep, { today, holiday, isOver: (l) => movedOn(shown, l) }) : null),
    [askStill, answer, books, sleep, today, holiday, shown],
  )
  useEffect(() => {
    if (still) writeShown(withShown(readShown(), still, books))
  }, [still, books])
  // on top, so it is seen on a phone; there it stays this visit, so nothing moves under her finger
  const top = still?.book.id ?? answer?.id
  const reading = top ? [...awake].sort((a, b) => Number(b.id === top) - Number(a.id === top)) : awake
  // her answer takes the buttons away: the focus goes to the book's title, wherever it is now
  const card = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!answer?.said) return
    const titles = card.current?.querySelectorAll<HTMLElement>('[data-title-of]') ?? []
    ;[...titles].find((el) => el.dataset.titleOf === answer.id)?.focus()
  }, [answer])

  return (
    <section ref={card} className="dash-card reading-today" aria-labelledby="reading-today-title">
      <div className="dash-card-head">
        <h2 id="reading-today-title">Reading today</h2>
        <OpenLink onOpen={onOpenCalendar} label="Calendar" />
      </div>
      <button type="button" className="week-dots" onClick={onOpenCalendar} aria-label={`${dotsLabel(dots.filter((d) => d.read).length)}. Open the calendar`}>
        {dots.map((d) => (
          <span key={d.day} className={['week-dot', d.read && 'read', d.today && 'today', d.future && 'future'].filter(Boolean).join(' ')} aria-hidden>
            <span className="week-dot-mark" />
            <span className="week-dot-label">{d.label}</span>
          </span>
        ))}
      </button>
      {welcomeLine && <p className="small-text reading-welcome">{welcomeLine}</p>}
      {goalLine && <p className="muted small-text reading-goal">{goalLine}</p>}
      {/* music practice (T-0156 Design A1): one toggle line under the week, above darts */}
      {onOpenOrchestra ? (
        <div className="practice-row">
          <PracticeLine today={today} />
          {/* her musicians are one tap away (Hanna, 3 Dec 2026) */}
          <button type="button" className="btn small quiet open-link" aria-label="Open the Orchestra" title="Orchestra" onClick={onOpenOrchestra}>
            <span aria-hidden>🎻 ›</span>
          </button>
        </div>
      ) : (
        <PracticeLine today={today} />
      )}
      {darts && <DartsLine state={darts} onOpen={onOpenDarts} books={books} />}
      {darts && onOpenBracket && <BracketLine state={darts} onOpen={onOpenBracket} />}
      <DogLine />

      {reading.length === 0 ? (
        <p className="muted small-text">Nothing on the go right now.</p>
      ) : (
        <ul className="reading-today-list">
          {reading.map((b) => (
            <ReadingRow
              key={b.id}
              book={b}
              onShowBook={onShowBook}
              onUpdate={onUpdate}
              onOpenMap={onOpenMap}
              onAnswer={
                still?.book.id === b.id
                  ? (how) => {
                      // reading on is an answer too, saved with the progress itself
                      if (how !== 'read') onUpdate(b.id, (now) => ({ ...(how === 'pause' && statusPatch(now, 'paused')), ...stillAnswered(now) }))
                      setAnswer({ id: b.id, ...(how !== 'read' && { said: how === 'pause' ? 'Paused' : 'It stays on Reading.' }) })
                    }
                  : undefined
              }
            />
          ))}
        </ul>
      )}
      {/* "Paused: <title>" stands right below it: seen once, still read out */}
      <p role="status" className={answer?.said === 'Paused' ? 'visually-hidden' : 'muted small-text still-said'}>
        {answer?.said}
      </p>
      {order && <OrderRow order={order} today={today} reduce={reduce} onShowBook={onShowBook} line />}
      {paused.length > 0 && (
        <p className="muted small-text">
          Paused:{' '}
          {paused.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ', '}
              <button type="button" className="link-btn" data-title-of={b.id} onClick={() => onShowBook(b.id)}>
                {b.title}
              </button>
            </span>
          ))}
        </p>
      )}
    </section>
  )
}

function ReadingRow({
  book,
  onShowBook,
  onUpdate,
  onOpenMap,
  onAnswer,
}: {
  book: Book
  onShowBook: (id: string) => void
  onUpdate: Update
  onOpenMap?: () => void
  /** the book lies still: the question under it, and her answer */
  onAnswer?: (how: 'keep' | 'pause' | 'read') => void
}) {
  const read = (steps: number) => {
    onUpdate(book.id, (b) => ({ ...stepPatch(b, steps), ...(onAnswer && stillAnswered(b)) }))
    onAnswer?.('read')
  }
  const pct = Math.round((book.progress ?? 0) * 100)
  const eta = daysToFinish(book)
  const at = position(book)
  const unit = stepOf(book).unit
  const step = unit === 'pages' ? 10 : unit === 'time' ? 15 : 5
  const stepWord = unit === 'pages' ? `${step} pages` : unit === 'time' ? `${step} minutes` : `${step}%`
  const place = placeLine(book)
  const checkout = checkoutSaying(useContext(DartsLookOn), pagesLeft(book))
  return (
    <li className={onAnswer ? 'reading-row lies-still' : 'reading-row'}>
      <button type="button" className="cover-btn" onClick={() => onShowBook(book.id)} aria-label={`Open ${book.title}`}>
        <Cover book={book} small />
      </button>
      <div className="reading-row-text">
        <button type="button" className="link-btn" data-title-of={book.id} onClick={() => onShowBook(book.id)}>
          <strong>{book.title}</strong>
        </button>
        <span className="progress-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${book.title} progress`}>
          <BarFill pct={pct} />
        </span>
        <span className="muted small-text">
          {at.value} {at.of}
          {checkout ? <> · {checkout}</> : eta !== null && <> · done ≈ {dayText(eta)}</>}
        </span>
        {place &&
          (onOpenMap ? (
            <button type="button" className="link-btn small-text reading-place" onClick={onOpenMap}>
              📍 {place}
            </button>
          ) : (
            <span className="small-text reading-place">📍 {place}</span>
          ))}
      </div>
      <div className="reading-row-steps">
        <button type="button" className="btn small" onClick={() => read(1)} aria-label={`${book.title}: one ${unit === 'pages' ? 'page' : unit === 'time' ? 'minute' : 'percent'} on`}>
          +1
        </button>
        <button type="button" className="btn small" onClick={() => read(step)} aria-label={`${book.title}: ${stepWord} on`}>
          +{step}
        </button>
      </div>
      {onAnswer && (
        <div className="still-ask" role="group" aria-label={`${book.title} is lying still`}>
          <p>
            <strong>Still in the mood for this one?</strong>
          </p>
          <p className="small-text">Putting it aside for a while is fine. Your place is kept.</p>
          <div className="still-ask-buttons">
            <button type="button" className="btn small" onClick={() => onAnswer('keep')}>
              Keep it here
            </button>
            <button type="button" className="btn small" onClick={() => onAnswer('pause')}>
              Pause it
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

/**
 * What the week dots say to a screen reader: the days she read, without "of N days", so it never
 * sounds like a score just before this week's goal line (T-0137).
 */
export const dotsLabel = (read: number) =>
  read === 0 ? 'No reading yet this week' : `Read on ${read} ${read === 1 ? 'day' : 'days'} so far this week`
