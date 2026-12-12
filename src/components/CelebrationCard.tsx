import { AlbumLink } from './albums/openAlbum'
import { useEffect, useMemo, useState } from 'react'
import { nyeCountdown } from '#/lib/newYear'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { christmasDays } from '#/lib/christmas'
import type { CelebrationSettings, Occurrence } from '#/lib/celebrations'
import { celebrationOf, celebrationsOn, isOn } from '#/lib/celebrations'
import {
  celebrationLine,
  celebrationName,
  birthdayBook,
  birthdayYear,
  celebrationCollection,
  cosiestBooks,
  giftIdea,
  keepsakeCount,
  keepsakeFor,
  keepsakeFound,
  sinterklaasPoem,
  worldBookDayFact,
  yearInOneLine,
} from '#/lib/celebrationExtras'
import { confetti } from './Confetti'

/** The birthday's and the New Year's confetti show once per device and day. */
const CONFETTI_KEY = 'hannas-reading-list:celebration-confetti'

/** The hint under a day with a secret badge to earn (the badge's name stays a surprise). */
const BADGE_HINTS: Partial<Record<Occurrence['id'], string>> = {
  halloween: 'Finish a mystery, horror or ghost story this week for a special badge.',
  'book-week': 'Finish a Dutch book this week for a special badge.',
  pride: 'Finish an LGBTQ+ story this month for a special badge.',
  kinderboekenweek: 'Reread a childhood favourite this week for a special badge.',
}

/**
 * The celebration days card (Hanna, 29 November 2026): on a celebration day, its kind line, what
 * the day brings (her reading year and present on her birthday, the Sint's poem, a gift idea, a
 * fact, the cosiest books), this year's keepsake and the way into the Celebrations collection.
 * In the week before her birthday it suggests her birthday book. Hidden on every other day.
 */
export function CelebrationCard({
  books,
  settings,
  loaded = true,
  onShowBook,
  now,
}: {
  books: Book[]
  settings: CelebrationSettings
  loaded?: boolean
  onShowBook?: (id: string) => void
  /** tests and screenshots: a pinned clock */
  now?: Date
}) {
  const clock = now ?? new Date()
  const today = localDay(clock)
  const hour = clock.getHours()
  const on = useMemo(() => celebrationsOn(today, settings), [today, settings])
  const days = useMemo(() => (loaded ? christmasDays(books) : new Set<string>()), [books, loaded])
  const bdayBook = useMemo(
    () => (loaded && isOn('birthday', settings) ? birthdayBook(books, today, settings.birthday) : undefined),
    [books, today, settings, loaded],
  )
  const count = useMemo(() => keepsakeCount(celebrationCollection(days, today, settings)), [days, today, settings])

  const party = on.some((o) => o.id === 'birthday' || (o.id === 'new-year' && today === o.to))
  useEffect(() => {
    if (!party || !loaded) return
    try {
      if (localStorage.getItem(CONFETTI_KEY) === today) return
      localStorage.setItem(CONFETTI_KEY, today)
    } catch {
      /* storage blocked: show it anyway */
    }
    confetti({ gold: true })
  }, [party, today, loaded])

  if (!on.length && !bdayBook) return null
  const showBook = (b: Book) =>
    onShowBook ? (
      <button type="button" className="link-btn" onClick={() => onShowBook(b.id)}>
        {b.title}
      </button>
    ) : (
      <strong>{b.title}</strong>
    )

  return (
    <section className="dash-card celebration-card" aria-labelledby="celebration-title">
      <h2 id="celebration-title">
        {on.length ? (
          <>
            <span aria-hidden>{on.map((o) => celebrationOf(o.id).emoji).join(' ')} </span>
            {on.map((o) => celebrationName(o, today)).join(' · ')}
          </>
        ) : (
          <>
            <span aria-hidden>🎂 </span>Your birthday is coming
          </>
        )}
      </h2>
      {on.map((o) => (
        <Day key={o.id} o={o} books={books} days={days} today={today} hour={hour} settings={settings} showBook={showBook} pinned={now} />
      ))}
      {bdayBook && (
        <p className="small-text celebration-bday-book">
          <span aria-hidden>🎂 </span>
          {bdayBook.inDays === 0 ? 'Your birthday book: ' : `Your birthday is in ${bdayBook.inDays} ${bdayBook.inDays === 1 ? 'day' : 'days'}. A birthday book from your pile: `}
          {showBook(bdayBook.book)}
          {bdayBook.inDays === 0 ? '. Finish a book today for a secret surprise.' : '.'}
        </p>
      )}
      {/* the collection is in 📚 Albums now (Hanna, 5 Dec 2026) */}
      <AlbumLink id="celebrations" label={`Celebrations collection (${count})`} />
    </section>
  )
}

/** New Year's Eve's countdown (T-0204): "4 h 12 min to 2027", all day on 31 December, a cosy box of its own. */
function NyeCountdown({ pinned }: { pinned?: Date }) {
  const [now, setNow] = useState(() => pinned ?? new Date())
  useEffect(() => {
    if (pinned) return setNow(pinned)
    const tick = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(tick)
  }, [pinned])
  const text = nyeCountdown(now)
  if (!text) return null
  return (
    <p className="celebration-countdown" role="timer" aria-live="off">
      <span aria-hidden>🕛 </span>
      {text}
    </p>
  )
}

function Day({
  o,
  books,
  days,
  today,
  hour,
  settings,
  showBook,
  pinned,
}: {
  o: Occurrence
  books: Book[]
  days: ReadonlySet<string>
  today: string
  hour: number
  settings: CelebrationSettings
  showBook: (b: Book) => React.ReactNode
  /** tests: a pinned clock for the countdown */
  pinned?: Date
}) {
  const keepsake = keepsakeFor(o.id, o.year)
  const found = keepsakeFound(o, days, today)
  const sintDay = o.id === 'sinterklaas' && today === `${o.year}-12-05`
  const sintMorning = o.id === 'sinterklaas' && today === `${o.year}-12-06`
  const line = sintMorning ? (hour < 12 ? 'Sinterklaas came by in the night: look in your shoe!' : 'Sinterklaas has gone home to Spain until next year.') : celebrationLine(o, today)
  const year = o.id === 'birthday' ? birthdayYear(books, today, settings.birthday) : null
  const gift = o.id === 'mothers-day' || o.id === 'fathers-day' ? giftIdea(books, o) : undefined
  const cosy = o.id === 'autumn-cosy' ? cosiestBooks(books) : []
  return (
    <div className="celebration-day">
      <p>{line}</p>
      {year && (
        <p className="small-text">
          Since your last birthday: {year.books} {year.books === 1 ? 'book' : 'books'} and {year.pages.toLocaleString('en-GB')} pages.
          {year.favourite && <> Your favourite: {showBook(year.favourite)}.</>}
        </p>
      )}
      {o.id === 'world-book-day' && <p className="fact-text">{worldBookDayFact(o.year)}</p>}
      {sintDay && (
        <blockquote className="celebration-poem">
          {sinterklaasPoem(books, today).map((l, i, all) => (
            <span key={i}>
              {l}
              {i < all.length - 1 && <br />}
            </span>
          ))}
        </blockquote>
      )}
      {o.id === 'new-year' && today === o.from && <NyeCountdown pinned={pinned} />}
      {o.id === 'new-year' && <p className="small-text">Your reading year in one line: {yearInOneLine(books, o.year)}</p>}
      {gift && <p className="small-text">An idea to give: {showBook(gift)}.</p>}
      {cosy.length > 0 && (
        <p className="small-text">
          The cosiest books on your pile:{' '}
          {cosy.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ', '}
              {showBook(b)}
            </span>
          ))}
          .
        </p>
      )}
      {BADGE_HINTS[o.id] && <p className="small-text">{BADGE_HINTS[o.id]}</p>}
      {keepsake && o.id === 'birthday' && (
        <p className="small-text celebration-keepsake">
          <span aria-hidden>{keepsake.emoji} </span>Your present this year: <strong>{keepsake.name}</strong>
        </p>
      )}
      {keepsake && o.id !== 'birthday' && (
        <p className="small-text celebration-keepsake">
          {found ? (
            <>
              <span aria-hidden>{keepsake.emoji} </span>
              {sintMorning && hour < 12 ? 'In your shoe' : "This year's keepsake"}: <strong>{keepsake.name}</strong>
            </>
          ) : (
            "Read today to find this year's keepsake."
          )}
        </p>
      )}
    </div>
  )
}
