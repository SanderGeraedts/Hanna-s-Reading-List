import { useContext, useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingStreak } from '#/lib/insights'
import { position, quickBooks, stepOf, stepPatch } from '#/lib/quickUpdate'
import { dayText, daysToFinish } from '#/lib/finishEstimate'
import { placeLine, streakLine, weekDots } from '#/lib/todayDashboard'
import { Cover } from './common'
import { OpenLink } from './OpenLink'
import { deriveOrders, openOrder } from '#/lib/bookshop/orders'
import { OrderRow } from './bookshop/BookshopCard'
import type { OrderPet } from './bookshop/BookshopCard'
import { useReducedMotion } from './creatures/pose'
import { DartsLookOn } from './darts/lookContext'
import { checkoutSaying, pagesLeft } from '#/lib/darts/sayings'
import { useKeptDays } from './KeptDaysContext'
import { useHoliday, useStreakDays } from './StreakContext'
import { sleepReadIds } from '#/lib/sleepSeries'
import { DartsLine } from './darts/DartsLine'
import { BracketLine } from './darts/predict/BracketLine'
import { DogLine } from './dog/DogLine'
import type { DartsState } from './darts/useDarts'
import { PracticeLine } from './music/PracticeLine'

type Update = (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void

/**
 * Reading today (T-0124, D-0093): the one card about the books she is on, in place of the strip
 * at the top, Currently reading, Finish by and the week calendar. This week as seven dots, the
 * streak in a line, and per book: progress, the finish day, where it is set, and + to log today's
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
  pet = null,
  darts,
  onOpenDarts,
  onOpenBracket,
  onOpenOrchestra,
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
  /** the pet that brings a customer order: her shelf pet, else her current pet (T-0136) */
  pet?: OrderPet | null
  /** darts (T-0150): one line under the streak, never a block (D-0093) */
  darts?: DartsState
  onOpenDarts?: () => void
  /** the 🔮 bracket line while a bracket tab shows (T-0170) */
  onOpenBracket?: () => void
  /** the 🎻 beside the practice line: the Orchestra page */
  onOpenOrchestra?: () => void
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
  // a repaired day (skip days) keeps the streak going
  const streakDays = useStreakDays()
  const { holiday } = useHoliday()
  const streak = useMemo(() => readingStreak(books, undefined, streakDays, holiday), [books, streakDays, holiday])
  const all = useMemo(() => quickBooks(books), [books])
  // a sleep read she is on is not in Reading today: it is only on the Sleep shelf (Hanna, 3 December 2026)
  const sleep = useMemo(() => sleepReadIds(books), [books])
  const reading = all.filter((b) => b.status === 'reading' && !sleep.has(b.id))
  const paused = all.filter((b) => b.status === 'paused' && !sleep.has(b.id))

  return (
    <section className="dash-card reading-today" aria-labelledby="reading-today-title">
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
      <p className={`small-text reading-streak${goalLine ? ' with-goal' : ''}`}>
        {/* the streak is about her days: one tap to the calendar (Hanna, 3 Dec 2026) */}
        {onOpenCalendar ? (
          <button type="button" className="link-btn" onClick={onOpenCalendar}>
            {streakLine(streak)}
          </button>
        ) : (
          streakLine(streak)
        )}
      </p>
      {goalLine && <p className="muted small-text reading-goal">{goalLine}</p>}
      {/* music practice (T-0156 Design A1): one toggle line under the streak, above darts */}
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
            <ReadingRow key={b.id} book={b} onShowBook={onShowBook} onUpdate={onUpdate} onOpenMap={onOpenMap} />
          ))}
        </ul>
      )}
      {order && <OrderRow order={order} today={today} pet={pet} reduce={reduce} onShowBook={onShowBook} line />}
      {paused.length > 0 && (
        <p className="muted small-text">
          Paused:{' '}
          {paused.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ', '}
              <button type="button" className="link-btn" onClick={() => onShowBook(b.id)}>
                {b.title}
              </button>
            </span>
          ))}
        </p>
      )}
    </section>
  )
}

function ReadingRow({ book, onShowBook, onUpdate, onOpenMap }: { book: Book; onShowBook: (id: string) => void; onUpdate: Update; onOpenMap?: () => void }) {
  const pct = Math.round((book.progress ?? 0) * 100)
  const eta = daysToFinish(book)
  const at = position(book)
  const unit = stepOf(book).unit
  const step = unit === 'pages' ? 10 : unit === 'time' ? 15 : 5
  const stepWord = unit === 'pages' ? `${step} pages` : unit === 'time' ? `${step} minutes` : `${step}%`
  const place = placeLine(book)
  const checkout = checkoutSaying(useContext(DartsLookOn), pagesLeft(book))
  return (
    <li className="reading-row">
      <button type="button" className="cover-btn" onClick={() => onShowBook(book.id)} aria-label={`Open ${book.title}`}>
        <Cover book={book} small />
      </button>
      <div className="reading-row-text">
        <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
          <strong>{book.title}</strong>
        </button>
        <span className="progress-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${book.title} progress`}>
          <span style={{ width: `${pct}%` }} />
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
        <button type="button" className="btn small" onClick={() => onUpdate(book.id, (b) => stepPatch(b, 1))} aria-label={`${book.title}: one ${unit === 'pages' ? 'page' : unit === 'time' ? 'minute' : 'percent'} on`}>
          +1
        </button>
        <button type="button" className="btn small" onClick={() => onUpdate(book.id, (b) => stepPatch(b, step))} aria-label={`${book.title}: ${stepWord} on`}>
          +{step}
        </button>
      </div>
    </li>
  )
}

/**
 * What the week dots say to a screen reader: the days she read, without "of N days", so it never
 * sounds like a score just before this week's goal line (T-0137).
 */
export const dotsLabel = (read: number) =>
  read === 0 ? 'No reading yet this week' : `Read on ${read} ${read === 1 ? 'day' : 'days'} so far this week`
