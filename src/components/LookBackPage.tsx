import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { reviewYear, yearReview } from '#/lib/insightsMore'
import { listenedText } from '#/lib/listening'
import { FIRST_REPLAY_YEAR, yearStarted } from '#/lib/replay'
import { WRAP_SEEN, wrapKey, wrapUpDue } from '#/lib/wrapup'
import { SEASON_STORY_SEEN, seasonStoryDue } from '#/lib/seasonStory'
import type { SeasonSpan } from '#/lib/garden/seasons'
import { endedSeasons, finishedSoFar, lookBackPredict, monthChips, seasonBooks, seasonChipLabel, seasonNowLine } from '#/lib/lookBack'
import type { LookBackPredict } from '#/lib/lookBack'
import type { Darts } from '#/lib/darts/store'
import type { Dog } from '#/lib/dog/store'
import type { Awards } from '#/lib/awards'
import type { SintRecord } from '#/lib/sintStore'
import type { Wood } from '#/lib/room'
import type { SortKey } from '#/lib/sortKeys'
import { useKeptDays } from './KeptDaysContext'
import { YearSelect } from './DashboardMore'
import { YearStory } from './YearStory'
import { ShelfReplayDialog } from './ShelfReplay'
import { WrapUpCard } from './WrapUpCard'
import { SeasonStory } from './SeasonStory'
import { PredictPeekCard, PredictYearCard } from './PredictYear'
import { usePredictYear } from './usePredictYear'
import { useGarden } from './garden/useGarden'

/** How many ended seasons show before `Show earlier seasons`. */
const SEASONS_SHOWN = 4

const readKey = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const writeKey = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

const plural = (n: number, one: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : `${one}s`}`

/** The pink "something waits" dot. */
const NewDot = () => <span className="lookback-dot" role="img" aria-label="new" />

/** A button that stays in place but does nothing while it waits; the reason is visible text next to it. */
function WaitButton({ off, onClick, children, className = 'btn', btnRef }: { off: boolean; onClick: (el: HTMLButtonElement) => void; children: ReactNode; className?: string; btnRef?: React.Ref<HTMLButtonElement> }) {
  return (
    <button type="button" ref={btnRef} className={className} aria-disabled={off ? 'true' : undefined} onClick={(e) => !off && onClick(e.currentTarget)}>
      {children}
    </button>
  )
}

/** A card of Look back: a section labelled by its h2, a big emoji, its line, a preview and its buttons. */
function Card({ id, emoji, title, dot, head, children }: { id: string; emoji: string; title: ReactNode; dot?: boolean; head?: ReactNode; children: ReactNode }) {
  return (
    <section className="dash-card lookback-card" aria-labelledby={`lookback-${id}`}>
      <div className="dash-card-head">
        <h2 id={`lookback-${id}`}>
          <span className="lookback-emoji" aria-hidden>
            {emoji}
          </span>{' '}
          {title}
          {dot && (
            <>
              {' '}
              <NewDot />
            </>
          )}
        </h2>
        {head}
      </div>
      {children}
    </section>
  )
}

/** The season story with her garden (worked out only once a story opens). */
function SeasonStoryOpen(props: { books: Book[]; span: SeasonSpan; today: string; onShowBook: (id: string) => void; onClose: () => void; darts?: Darts; dog?: Dog; sint?: SintRecord; podcast?: Record<string, number> }) {
  const garden = useGarden(props.books)
  return <SeasonStory {...props} garden={garden.garden} />
}

/** A plain pop-up around the Predict steps (the same steps as in Waiting for you). */
function PredictSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const sheet = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    sheet.current?.querySelector<HTMLElement>('input, button:not(.lookback-sheet-close)')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // over the whole app, never under the bottom bar or the round 📖 button
  return createPortal(
    <div className="quick-backdrop lookback-predict-backdrop" onClick={onClose}>
      <section className="quick-sheet lookback-predict-sheet" role="dialog" aria-modal="true" aria-labelledby="lookback-predict-title" ref={sheet} onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2 id="lookback-predict-title">{title}</h2>
          <button type="button" className="btn icon small lookback-sheet-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </section>
    </div>,
    document.body,
  )
}

type Open =
  | { kind: 'replay' }
  | { kind: 'story'; year: number; poster: boolean }
  | { kind: 'wrap'; year: number; month: number }
  | { kind: 'season'; span: SeasonSpan }
  | { kind: 'predict'; predict: LookBackPredict }

/**
 * 🎞️ Look back (Hanna, 28 December 2026, T-0273): a tab of My year with a card for each way to look
 * back on her reading. Each card opens the pop-up it already had, over this page; closing it
 * brings the focus back to the button or chip that opened it.
 */
export function LookBackPage({
  books,
  accountId = null,
  onShowBook,
  onOpenPopup,
  focusPopup = false,
  replay,
  darts,
  dog,
  podcast,
  awards,
  sint,
  today = localDay(),
}: {
  books: Book[]
  accountId?: string | null
  onShowBook: (id: string) => void
  /** `Open the pop-up book`: the Pop-up book page */
  onOpenPopup: () => void
  /** back from the Pop-up book: the focus goes to `Open the pop-up book` */
  focusPopup?: boolean
  /** the shelf replay's books, day, wood and Arrange by (the dev server's replay demo swaps the books and day) */
  replay: { books: Book[]; today: string; arrangement: SortKey | null | undefined; wood: Wood }
  darts?: Darts
  dog?: Dog
  podcast?: Record<string, number>
  awards?: Awards
  sint?: SintRecord
  today?: string
}) {
  const kept = useKeptDays()
  const thisYear = Number(today.slice(0, 4))
  const [open, setOpen] = useState<Open | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const popupBtn = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const firstEarlier = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (focusPopup) popupBtn.current?.focus()
  }, [focusPopup])

  const show = (what: Open, el: HTMLElement) => {
    opener.current = el
    setOpen(what)
  }
  const close = () => {
    setOpen(null)
    // after the pop-up has gone (some give the focus back themselves; this makes sure)
    setTimeout(() => {
      const el = opener.current
      // the card that opened it may have gone (the guesses sealed, the peek put back): the heading then
      if (el && document.contains(el)) el.focus()
      else heading.current?.focus()
    }, 0)
  }

  // 🔮 Predict your year: only in its three windows
  const { guesses, change } = usePredictYear(accountId)
  const predict = lookBackPredict(guesses, today)
  const keepPredict = useRef(false)

  // ▶ Year so far (the replay starts in 2027)
  const replayYear = Number(replay.today.slice(0, 4))
  const replayShown = replayYear >= FIRST_REPLAY_YEAR
  const replayStarted = useMemo(() => replayShown && yearStarted(replay.books, replayYear, replay.today), [replayShown, replay.books, replayYear, replay.today])
  const soFar = useMemo(() => finishedSoFar(replay.books, replayYear, replay.today), [replay.books, replayYear, replay.today])

  // ✨ Year story
  const [storyYear, setStoryYear] = useState(() => reviewYear(new Date(`${today}T12:00:00`)))
  const review = useMemo(() => yearReview(books, storyYear, today, kept), [books, storyYear, today, kept])
  const storyNumbers = [plural(review.books, 'book'), review.pages > 0 && `${review.pages.toLocaleString('en-GB')} pages`, review.minutes > 0 && listenedText(review.minutes)].filter(Boolean) as string[]
  const noStory = review.books === 0

  // 🗓️ Month wrap-ups
  // in January the wrap-ups open on last year while December's wrap-up is still new (T-0273)
  const [wrapYear, setWrapYear] = useState(() => {
    const due = wrapUpDue(today)
    return due && readKey(WRAP_SEEN) !== wrapKey(due.year, due.month) ? due.year : thisYear
  })
  const months = useMemo(() => monthChips(books, wrapYear, today, kept), [books, wrapYear, today, kept])
  const [wrapSeen, setWrapSeen] = useState(() => readKey(WRAP_SEEN))
  const wrapDue = wrapUpDue(today)
  const wrapNew = wrapDue && wrapSeen !== wrapKey(wrapDue.year, wrapDue.month) ? wrapKey(wrapDue.year, wrapDue.month) : null

  // 🍂 Season stories
  const seasons = useMemo(() => endedSeasons(books, today, kept), [books, today, kept])
  const [allSeasons, setAllSeasons] = useState(false)
  const [seasonSeen, setSeasonSeen] = useState(() => readKey(SEASON_STORY_SEEN))
  const seasonNew = seasonStoryDue(today, seasonSeen)?.id ?? null
  const nowLine = seasonNowLine(today)

  // 📖 Pop-up book
  const popup = seasonBooks(books, today)

  const predictCard = predict && (
    <Card id="predict" emoji="🔮" title={`Predict your ${predict.year}`} dot>
      {predict.kind === 'guess' && (
        <>
          <p className="muted">Guess four things about your {predict.year}. Sneak peek in July, answers on 31 December.</p>
          <div className="lookback-actions">
            <button type="button" className="btn primary" onClick={(e) => show({ kind: 'predict', predict }, e.currentTarget)}>
              {predict.started ? 'Carry on guessing' : 'Make your guesses'}
            </button>
          </div>
        </>
      )}
      {predict.kind === 'peek' && (
        <>
          <p className="muted">Halfway: see how your guesses are doing.</p>
          <div className="lookback-actions">
            <button type="button" className="btn primary" onClick={(e) => show({ kind: 'predict', predict }, e.currentTarget)}>
              Sneak peek
            </button>
          </div>
        </>
      )}
      {predict.kind === 'reveal' && (
        <>
          <p className="muted">See how close your guesses were.</p>
          <div className="lookback-actions">
            <button type="button" className="btn primary" onClick={(e) => show({ kind: 'story', year: predict.year, poster: false }, e.currentTarget)}>
              ▶ Play your {predict.year} story
            </button>
          </div>
        </>
      )}
    </Card>
  )

  return (
    <div className="dashboard">
      <div className="lookback-page">
        <header className="challenges-head lookback-head">
          <div>
            <h1 tabIndex={-1} ref={heading}>
              <span aria-hidden>🎞️</span> Look back
            </h1>
            <p className="muted">Your year so far, your stories and your wrap-ups, all in one place.</p>
          </div>
        </header>

        <div className="lookback-grid">
          {predictCard}

          <Card id="replay" emoji="▶" title="Year so far">
            {!replayShown ? (
              <p className="muted">Starts on 1 January {FIRST_REPLAY_YEAR}.</p>
            ) : (
              <>
                <p className="muted">{replayStarted ? 'Watch your shelf grow: your year so far in about a minute.' : 'Your first book of the year starts the replay.'}</p>
                {replayStarted && <p className="lookback-preview">{plural(soFar, 'book')} finished so far this year</p>}
                <div className="lookback-actions">
                  <WaitButton off={!replayStarted} className="btn primary" onClick={(el) => show({ kind: 'replay' }, el)}>
                    <span aria-hidden>▶ </span>Play
                  </WaitButton>
                </div>
              </>
            )}
          </Card>

          <Card id="story" emoji="✨" title={`${storyYear} in books`} head={<YearSelect books={books} year={storyYear} onYear={setStoryYear} label="Year of the story" />}>
            {noStory ? (
              <p className="muted">No books finished in {storyYear} yet. The year's story starts with the first one.</p>
            ) : (
              <p className="lookback-preview">{storyNumbers.join(' · ')}</p>
            )}
            <div className="lookback-actions">
              <WaitButton off={noStory} className="btn primary" onClick={(el) => show({ kind: 'story', year: storyYear, poster: false }, el)}>
                <span aria-hidden>▶ </span>Play
              </WaitButton>
              <WaitButton off={noStory} onClick={(el) => show({ kind: 'story', year: storyYear, poster: true }, el)}>
                <span aria-hidden>🖼️ </span>Poster
              </WaitButton>
            </div>
          </Card>

          <Card id="months" emoji="🗓️" title="Month wrap-ups" head={<YearSelect books={books} year={wrapYear} onYear={setWrapYear} label="Year of the wrap-ups" />}>
            <p className="muted">Pick a month to see its covers, numbers and book of the month.</p>
            {months.length === 0 ? (
              <p className="muted">{wrapYear < thisYear ? `Nothing read in ${wrapYear}.` : 'No month to look back on yet. Your January wrap-up is ready on 1 February.'}</p>
            ) : (
              <ul className="lookback-chips" aria-label={`Month wrap-ups, ${wrapYear}`}>
                {months.map((m) => {
                  const isNew = wrapNew === wrapKey(m.year, m.month)
                  return (
                    <li key={m.month}>
                      <button
                        type="button"
                        className="btn small lookback-chip"
                        onClick={(e) => {
                          if (isNew) {
                            writeKey(WRAP_SEEN, wrapKey(m.year, m.month))
                            setWrapSeen(wrapKey(m.year, m.month))
                          }
                          show({ kind: 'wrap', year: m.year, month: m.month }, e.currentTarget)
                        }}
                      >
                        <span aria-hidden>{m.label}</span>
                        <span className="visually-hidden">{m.name}</span>
                        {isNew && <NewDot />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card id="seasons" emoji="🍂" title="Season stories">
            <p className="muted">A few pages about each season that has ended.</p>
            {seasons.length > 0 && (
              <ul className="lookback-chips" aria-label="Season stories">
                {(allSeasons ? seasons : seasons.slice(0, SEASONS_SHOWN)).map((s, i) => {
                  const isNew = seasonNew === s.id
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        ref={i === SEASONS_SHOWN ? firstEarlier : undefined}
                        className="btn small lookback-chip"
                        onClick={(e) => show({ kind: 'season', span: s }, e.currentTarget)}
                      >
                        {seasonChipLabel(s)}
                        {isNew && <NewDot />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {!allSeasons && seasons.length > SEASONS_SHOWN && (
              <div className="lookback-actions">
                <button
                  type="button"
                  className="btn small"
                  onClick={() => {
                    setAllSeasons(true)
                    setTimeout(() => firstEarlier.current?.focus(), 0)
                  }}
                >
                  Show earlier seasons
                </button>
              </div>
            )}
            {nowLine && <p className="muted">{nowLine}</p>}
          </Card>

          <Card id="popup" emoji="📖" title="Pop-up book">
            <p className="muted">A paper page for each season, with your books standing up from it.</p>
            {popup && (
              <p className="lookback-preview">
                <span aria-hidden>{popup.icon} </span>
                {plural(popup.count, 'book')} this season
              </p>
            )}
            <div className="lookback-actions">
              <button type="button" ref={popupBtn} className="btn" onClick={onOpenPopup}>
                Open the pop-up book
              </button>
            </div>
          </Card>
        </div>
      </div>

      {open?.kind === 'replay' && replayStarted && (
        <ShelfReplayDialog props={{ books: replay.books, year: replayYear, to: replay.today, arrangement: replay.arrangement, wood: replay.wood }} onClose={close} returnFocus={() => opener.current} />
      )}
      {open?.kind === 'story' && (
        <YearStory
          books={books}
          year={open.year}
          start={open.poster ? 'poster' : undefined}
          onShowBook={onShowBook}
          onClose={close}
          accountId={accountId}
          darts={darts}
          dog={dog}
          podcast={podcast}
          awards={awards}
          replay={{ wood: replay.wood, arrangement: replay.arrangement }}
        />
      )}
      {open?.kind === 'wrap' && <WrapUpCard books={books} year={open.year} month={open.month} onShowBook={onShowBook} onClose={close} />}
      {open?.kind === 'season' && (
        <SeasonStoryOpen
          books={books}
          span={open.span}
          today={today}
          onShowBook={onShowBook}
          darts={darts}
          dog={dog}
          sint={sint}
          podcast={podcast}
          onClose={() => {
            const span = open.span
            if (seasonNew === span.id) {
              writeKey(SEASON_STORY_SEEN, span.id)
              setSeasonSeen(span.id)
            }
            close()
          }}
        />
      )}
      {open?.kind === 'predict' && open.predict.kind === 'guess' && (
        <PredictSheet title={`Predict your ${open.predict.year}`} onClose={close}>
          <PredictYearCard
            books={books}
            year={open.predict.year}
            guess={guesses?.[open.predict.year]}
            today={today}
            onChange={(f) => {
              const year = (open.predict as { year: number }).year
              change(year, f)
              // "No guesses this year" seals at once: nothing more to show
              if (!keepPredict.current && f(guesses?.[year]).sealed) close()
            }}
            bare
            onKeep={(keep) => {
              keepPredict.current = keep
              if (!keep) close()
            }}
          />
        </PredictSheet>
      )}
      {open?.kind === 'predict' && open.predict.kind === 'peek' && guesses?.[open.predict.year] && (
        <PredictSheet title={`Sneak peek: halfway through ${open.predict.year}`} onClose={close}>
          <PredictPeekCard
            books={books}
            year={open.predict.year}
            guess={guesses[open.predict.year]!}
            today={today}
            bare
            onSeen={() => {
              change((open.predict as { year: number }).year, (now) => ({ ...now, peek: Date.now() }))
              close()
            }}
          />
        </PredictSheet>
      )}
    </div>
  )
}
