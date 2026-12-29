import { useEntries } from './darts/useEntries'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Darts } from '#/lib/darts/store'
import type { Dog } from '#/lib/dog/store'
import { yearInDarts } from '#/lib/darts/season'
import { readLog, yearPuzzleRows } from '#/lib/darts/puzzleStats'
import type { ShareSpec } from '#/lib/shareImage'
import { storySubtitle, yearStory } from '#/lib/yearStory'
import type { StorySlide } from '#/lib/yearStory'
import { Cover } from './common'
import { ShareButton } from './ShareButton'
import { StarRating } from './StarRating'
import { usePractice } from './PracticeContext'
import { useSeat } from './SeatContext'
import { comboDays, yearMusic } from '#/lib/garden/music'
import { ConcertSlide, ProgrammeSlide } from './music/ConcertSlides'
import { YearPosterSlide } from './YearPoster'
import { winners } from '#/lib/awards'
import type { Awards } from '#/lib/awards'
import { YearSkies } from './StarSky'
import { albumYearCounts } from '#/lib/albumYear'
import { yearAlbums } from '#/lib/albums'
import type { YearAlbum } from '#/lib/albums'
import { useCelebrationSettings } from './useCelebrations'
import { useKeptDays } from './KeptDaysContext'
import { ReplayPlayer } from './ShelfReplay'
import { FIRST_REPLAY_YEAR, replayEvents } from '#/lib/replay'
import type { SortKey } from '#/lib/sortKeys'
import type { Wood } from '#/lib/room'
import { DEFAULT_ROOM } from '#/lib/room'
import { GuessReveal, useGuessSlide } from './PredictYear'
import type { YearGuess } from '#/lib/predictYear'

/**
 * The album shelf on its slide (Hanna, 5 December 2026): the albums that got something that year,
 * each spine with its icon, how many things came in and how full that made it.
 */
function StoryAlbums({ albums }: { albums: YearAlbum[] }) {
  return (
    <div className="story-albums">
      <ul className="story-album-row">
        {albums.map((a) => (
          <li key={a.id} className="story-album" style={{ ['--cover' as string]: a.cover }} aria-label={`${a.name}: ${a.line}`}>
            <span className="story-album-icon" aria-hidden>
              {a.icon}
            </span>
            <span className="story-album-name" aria-hidden>
              {a.name}
            </span>
            <span className="story-album-fill" aria-hidden>
              <span style={{ height: `${Math.max(8, Math.round(a.full * 100))}%` }} />
            </span>
            <span className="story-album-got" aria-hidden>
              +{a.got}
            </span>
          </li>
        ))}
      </ul>
      <div className="story-album-plank" aria-hidden />
    </div>
  )
}

/**
 * The star sky on the sleep slide (Hanna, 3 December 2026, TODO LIST parts 12–14): the year's four
 * season skies side by side, each as it stood at that season's end. Nothing without stars.
 */
function StorySky({ books, year }: { books: Book[]; year: number }) {
  return <YearSkies books={books} year={year} />
}

/** The year's concert and its programme (T-0156 Design B4, B5), before the closing slide. */
type Slide =
  | StorySlide
  | (Omit<StorySlide, 'id' | 'kind'> & { id: 'concert' | 'programme' | 'poster' | 'albums' | 'replay'; kind: 'concert' | 'programme' | 'poster' | 'albums' | 'replay' })
  | (Omit<StorySlide, 'id' | 'kind'> & { id: 'guess'; kind: 'guess'; guess: YearGuess })

/**
 * The year wrap-up story (T-0081, D-0061): her year full screen, one fact per
 * slide, tapped through at her own pace. It opens only from ▶ Play, nothing
 * advances by itself, and the last slide is the one she shares as a picture
 * (drawn by the existing shareImage code).
 *
 * Nothing is saved: which slide she is on lives only while it is open.
 */
export function YearStory({
  books,
  year,
  onShowBook,
  onClose,
  darts,
  dog,
  podcast,
  awards,
  replay,
  accountId = null,
  start,
}: {
  books: Book[]
  year: number
  onShowBook: (id: string) => void
  onClose: () => void
  /** her darts settings: a Darts page when the kick-off was in or before that year (T-0152) */
  darts?: Darts
  /** her dog: her World Cup partner on the Darts page (Hanna, 3 December) */
  dog?: Dog
  /** her podcast darts pages per day: they count in tournament games */
  podcast?: Record<string, number>
  /** her year awards (2 Dec 2026): each winner is a slide before the closing one */
  awards?: Awards
  /**
   * the shelf replay's slide (T-0250 Design 9): her wood and Arrange by for the little bookcase;
   * `books` swaps in the dev demo's year, `open` starts the story on that slide (the demo)
   */
  replay?: { wood?: Wood; arrangement?: SortKey | null; books?: Book[]; open?: boolean }
  /** for her year guesses (T-0253): revealed on a slide before the closing one */
  accountId?: string | null
  /** `poster` opens the story straight on its poster page (🖼️ Poster in Look back, T-0273) */
  start?: 'poster'
}) {
  const [entries] = useEntries()
  const dartsYear = useMemo(() => {
    const fromGame = darts ? yearInDarts(books, darts, year, localDay(), entries, dog, podcast) : null
    // the checkout puzzle's year (Hanna, 29 November): on this device only
    const puzzle = yearPuzzleRows(readLog(), year)
    return fromGame || puzzle.length ? { rows: [...(fromGame?.rows ?? []), ...puzzle] } : null
  }, [books, darts, year, entries, dog, podcast])
  const kept = useKeptDays()
  const base = yearStory(books, year, undefined, dartsYear, kept)
  // the year's concert (T-0156): only for a year with at least one musician
  const practice = usePractice().days
  const { seat } = useSeat()
  const music = yearMusic(books, year, practice, comboDays(books, practice), undefined, seat)
  const concert: Slide[] = music.musicians.length
    ? [
        { id: 'concert', kind: 'concert', title: "The year's concert" },
        { id: 'programme', kind: 'programme', title: 'Concert programme' },
      ]
    : []
  // the year poster (1 Dec 2026): the very last slide, shared or saved as a picture
  const poster: Slide[] = base.empty ? [] : [{ id: 'poster', kind: 'poster', title: `Your ${year} poster` }]
  // her award winners (Year awards, Hanna 29 Nov): one book slide each, after the concert
  const won: Slide[] = winners(books, awards, year).map(({ award, book }) => ({ id: `award-${award.id}`, kind: 'book', title: `${award.emoji} ${award.name}`, book, stars: book.rating }))
  // her album shelf (Hanna, 5 Dec 2026): how full each album got that year, after the reading pages
  const celebrations = useCelebrationSettings()
  const albums = useMemo(() => yearAlbums(albumYearCounts(books, year, localDay(), { celebrations })), [books, year, celebrations])
  const gotAll = albums.reduce((n, a) => n + a.got, 0)
  const shelf: Slide[] = base.empty || albums.length === 0 ? [] : [{ id: 'albums', kind: 'albums', title: 'Your albums', label: `${gotAll} new ${gotAll === 1 ? 'thing' : 'things'} in ${albums.length} ${albums.length === 1 ? 'album' : 'albums'}` }]
  // Watch your shelf grow (T-0250): right after the opening slide, from 2027, when anything happened
  const replayBooks = replay?.books ?? books
  const grows = useMemo(() => year >= FIRST_REPLAY_YEAR && replayEvents(replayBooks, year, `${year}-12-31`).length > 0, [replayBooks, year])
  const replaySlide: Slide[] = grows ? [{ id: 'replay', kind: 'replay', title: 'Watch your shelf grow' }] : []
  const opened: Slide[] = [...base.slides.slice(0, 1), ...replaySlide, ...base.slides.slice(1)]
  // her year guesses (T-0253): after the award winners, before the closing summary
  const guesses: Slide[] = useGuessSlide(year, accountId)
  const slides: Slide[] = [...opened.slice(0, -1), ...shelf, ...concert, ...won, ...guesses, ...opened.slice(-1), ...poster]
  const story = { ...base, slides }
  // the poster is always the last page: Infinity stays on it while pages load in before it
  const [rawAt, setAt] = useState(() => (start === 'poster' ? Infinity : replay?.open && grows ? 1 : 0))
  const at = Math.min(rawAt, story.slides.length - 1)
  const slide: Slide = story.slides[at]
  const last = at >= story.slides.length - 1
  const stage = useRef<HTMLDivElement>(null)

  const next = useCallback(() => setAt((i) => Math.min(i + 1, story.slides.length - 1)), [story.slides.length])
  const back = useCallback(() => setAt((i) => Math.max(0, Math.min(i, story.slides.length - 1) - 1)), [story.slides.length])

  // the story takes the keyboard while it is open; focus comes back to ▶ Play on close. Once,
  // on opening: the parent hands a new onClose on every render, and running this again would pull
  // the focus back to the stage and forget where it came from (as in SeasonStory, 5 December 2026)
  const keys = useRef({ onClose, next, back })
  keys.current = { onClose, next, back }
  useEffect(() => {
    const came = document.activeElement
    stage.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return keys.current.onClose()
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar') {
        // a button in the story handles its own Enter and Space
        if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return
        e.preventDefault()
        keys.current.next()
      }
      if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        e.preventDefault()
        keys.current.back()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (came instanceof HTMLElement && document.contains(came)) came.focus()
    }
  }, [])

  const share = (): ShareSpec => ({
    title: `${year} in books`,
    subtitle: storySubtitle(base),
    columns: story.books.length > 6 ? 4 : 3,
    aspect: 1.5,
    tiles: story.books.slice(0, 12).map((b) => ({ label: '', caption: b.title, cover: b.coverUrl, color: b.color, on: true })),
  })

  // straight on the page, not inside the dashboard: the story covers the header too
  return createPortal(
    <div
      className="story-backdrop"
      data-look="walnut"
      // a tap anywhere moves on, except on the last slide, where only the buttons do
      onClick={last ? undefined : next}
    >
      <div
        className="story"
        role="dialog"
        aria-modal="true"
        aria-label={`${year} in books`}
        tabIndex={-1}
        ref={stage}
      >
        <div className="story-top">
          <ol className="story-progress" aria-label={`Slide ${at + 1} of ${story.slides.length}`}>
            {story.slides.map((s, i) => (
              <li key={s.id} className={i <= at ? 'done' : undefined} aria-hidden />
            ))}
          </ol>
          <button
            type="button"
            className="btn icon small story-close"
            aria-label="Close the story"
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
          >
            ×
          </button>
        </div>

        {/* the replay's ticker would chatter: there only its highlight line is live (T-0250 Design 7) */}
        <div className="story-slide" aria-live={slide.kind === 'replay' ? 'off' : 'polite'}>
          <h2 className={slide.kind === 'darts' ? 'story-heading big' : 'story-heading'}>{slide.title}</h2>
          {slide.kind === 'replay' ? (
            <div className="story-replay">
              <ReplayPlayer
                props={{ books: replayBooks, year, to: `${year}-12-31`, arrangement: replay?.arrangement ?? null, wood: replay?.wood ?? DEFAULT_ROOM.wood }}
                endDay="31 December"
                endLine="Your year"
              />
            </div>
          ) : slide.kind === 'guess' && 'guess' in slide ? (
            <>
              {slide.label && <p className="story-label">{slide.label}</p>}
              <GuessReveal books={books} year={year} guess={slide.guess} />
            </>
          ) : slide.kind === 'albums' ? (
            <div className="story-summary">
              <StoryAlbums albums={albums} />
              {slide.label && <p className="story-label">{slide.label}</p>}
            </div>
          ) : slide.kind === 'poster' ? (
            <YearPosterSlide books={books} year={year} />
          ) : slide.kind === 'concert' ? (
            <ConcertSlide music={music} />
          ) : slide.kind === 'programme' ? (
            <ProgrammeSlide year={year} music={music} />
          ) : slide.kind === 'book' && slide.book ? (
            <div className="story-book">
              <button
                className="cover-btn"
                aria-label={slide.book.title}
                onClick={(e) => {
                  e.stopPropagation()
                  onShowBook(slide.book!.id)
                }}
              >
                <Cover book={slide.book} />
              </button>
              <p className="story-title">{slide.book.title}</p>
              {slide.stars !== undefined && <StarRating value={slide.stars} size="small" />}
              {slide.label && <p className="muted">{slide.label}</p>}
            </div>
          ) : (slide.kind === 'darts' || slide.kind === 'records') && slide.rows ? (
            <div className="story-summary">
              <dl className="records">
                {slide.rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : slide.kind === 'sleep' ? (
            <div className="story-summary story-sleep">
              {/* HOOK: the year's star sky picture (TODO LIST parts 12–14) goes here, above her nights */}
              <StorySky books={books} year={year} />
              {slide.value && <p className="story-value">{slide.value}</p>}
              {slide.label && <p className="story-label">{slide.label}</p>}
              {slide.rows && (
                <dl className="records">
                  {slide.rows.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ) : slide.kind === 'summary' ? (
            <div className="story-summary">
              {story.empty ? (
                <p className="muted">{slide.label}</p>
              ) : (
                <>
                  <dl className="records">
                    {story.facts.map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="story-line end">{story.closing}</p>
                </>
              )}
            </div>
          ) : (
            <>
              {slide.value && <p className="story-value">{slide.value}</p>}
              {slide.label && <p className="story-label">{slide.label}</p>}
              {slide.places && slide.places.length > 0 && (
                <ul className="story-places">
                  {slide.places.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="story-actions" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn small" disabled={at === 0} onClick={back}>
            ‹ Back
          </button>
          {/* the summary keeps its own share picture; the poster after it has Share and Save picture */}
          {slide.kind === 'summary' && !story.empty && <ShareButton spec={share} label={`your ${year} in books`} />}
          {last ? (
            <>
              <button type="button" className="btn primary small" onClick={onClose}>
                Close
              </button>
            </>
          ) : (
            <button type="button" className="btn primary small" onClick={next}>
              Next ›
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
