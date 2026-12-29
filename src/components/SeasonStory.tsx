import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Darts } from '#/lib/darts/store'
import type { Dog } from '#/lib/dog/store'
import type { Garden } from '#/lib/garden/garden'
import { spanInDarts } from '#/lib/darts/season'
import { yearAlbum } from '#/lib/garden/album'
import { shortDay } from '#/lib/garden/sheep'
import type { AlbumPage } from '#/lib/garden/album'
import { snapshotBlob } from '#/lib/garden/snapshotImage'
import { previousSeasonSpan } from '#/lib/garden/seasons'
import type { SeasonSpan } from '#/lib/garden/seasons'
import { litStars, seasonSky, starSky } from '#/lib/stars/starSky'
import type { LitConstellation } from '#/lib/stars/starSky'
import { constellationsOf } from '#/lib/stars/constellations'
import { SEASON_STORY_SEEN, seasonStory, seasonStoryDue, seasonStoryLine } from '#/lib/seasonStory'
import type { SeasonSlide } from '#/lib/seasonStory'
import { seasonStoryPreviewOf } from '#/lib/devPreview'
import { Cover } from './common'
import { StarRating } from './StarRating'
import { SkyPicture } from './StarSky'
import { useEntries } from './darts/useEntries'
import { useCelebrationSettings } from './useCelebrations'
import type { SintRecord } from '#/lib/sintStore'

/** The garden picture of the season, drawn only while its slide shows (like the garden album). */
function GardenPicture({ page }: { page: AlbumPage }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let gone = false
    let made: string | null = null
    void snapshotBlob(page)
      .catch(() => null)
      .then((blob) => {
        if (gone || !blob) return
        made = URL.createObjectURL(blob)
        setUrl(made)
      })
    return () => {
      gone = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [page])
  return url ? <img src={url} alt={`Your garden, ${page.label}`} /> : <div className="season-garden-wait" aria-hidden />
}

interface StoryProps {
  books: Book[]
  span: SeasonSpan
  onShowBook: (id: string) => void
  onClose: () => void
  darts?: Darts
  dog?: Dog
  garden?: Garden
  today?: string
  /** her Sinterklaas record: the songs her shoe brought */
  sint?: SintRecord
  /** her podcast darts pages per day: they count in tournament games */
  podcast?: Record<string, number>
}

/**
 * The season story (Hanna, 5 December 2026): the season that just ended, one thing per slide,
 * tapped through at her own pace like the year story, ending with "Welcome to <next season>".
 * It only opens from Waiting for you; nothing advances by itself and nothing is saved.
 */
export function SeasonStory({ books, span, onShowBook, onClose, darts, dog, garden, sint, podcast, today = localDay() }: StoryProps) {
  const [entries] = useEntries()
  const settings = useCelebrationSettings()
  const skyYear = Number(span.to.slice(0, 4))
  const sky = useMemo(() => seasonSky(starSky(books, today), skyYear, span.season), [books, today, skyYear, span.season])
  const page = useMemo(() => {
    const path = garden?.years.find((y) => y.year === skyYear)?.path
    const p = yearAlbum(books, path, skyYear, today).find((x) => x.page === span.season)
    return p && (p.tree.books > 0 || p.stones.length > 0) ? p : null
  }, [books, garden, skyYear, span.season, today])
  const dartsRows = useMemo(() => (darts ? spanInDarts(books, darts, span.from, span.to, today, entries, dog, podcast) : null), [books, darts, span, today, entries, dog, podcast])
  const story = useMemo(
    () =>
      seasonStory(books, span, today, {
        sky: { stars: litStars(sky), finished: sky.constellations.filter((l) => l.doneOn).length, constellations: sky.constellations.length },
        // the picture says the garden's numbers itself; the line says which day it shows
        garden: page ? { line: `As it stood on ${shortDay(page.day)}` } : null,
        darts: dartsRows,
        settings,
        sint,
      }),
    [books, span, today, sky, page, dartsRows, settings, sint],
  )
  // the new season's constellations, still to light: shown as faint outlines on the welcome slide
  const welcomeSky = useMemo<LitConstellation[]>(() => constellationsOf(story.next).map((c) => ({ c, nights: [], year: skyYear })), [story.next, skyYear])

  const [at, setAt] = useState(0)
  const slide: SeasonSlide = story.slides[Math.min(at, story.slides.length - 1)]
  const last = at >= story.slides.length - 1
  const stage = useRef<HTMLDivElement>(null)
  const next = useCallback(() => setAt((i) => Math.min(i + 1, story.slides.length - 1)), [story.slides.length])
  const back = useCallback(() => setAt((i) => Math.max(0, i - 1)), [])

  // the story takes the keyboard while it is open; focus goes back to where it was on close. Once,
  // on opening: the parent hands a new onClose on every render, and running this again would pull
  // the focus back to the stage and forget where it came from (bug hunt, 5 December 2026)
  const keys = useRef({ onClose, next, back })
  keys.current = { onClose, next, back }
  useEffect(() => {
    const came = document.activeElement
    stage.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return keys.current.onClose()
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar') {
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

  return createPortal(
    <div className="story-backdrop" data-look="walnut" onClick={last ? undefined : next}>
      <div className="story season-story" role="dialog" aria-modal="true" aria-label={`${story.label}: your season story`} tabIndex={-1} ref={stage}>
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

        <div className="story-slide" aria-live="polite">
          <h2 className={slide.kind === 'darts' ? 'story-heading big' : 'story-heading'}>{slide.title}</h2>
          {slide.kind === 'book' && slide.book ? (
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
          ) : slide.kind === 'sky' ? (
            <div className="season-sky">
              <SkyPicture list={sky.constellations} bonus={sky.bonus} label={slide.title} width={300} height={200} />
              {slide.value && <p className="story-value">{slide.value}</p>}
              {slide.label && <p className="story-label">{slide.label}</p>}
            </div>
          ) : slide.kind === 'garden' && page ? (
            <div className="season-garden">
              <GardenPicture page={page} />
              {slide.label && <p className="story-label">{slide.label}</p>}
            </div>
          ) : slide.kind === 'darts' && slide.rows ? (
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
          ) : slide.kind === 'holiday' && slide.holidays ? (
            <ul className="season-holidays">
              {slide.holidays.map((h) => (
                <li key={h.id}>
                  <span className="season-holiday-emoji" aria-hidden>
                    {h.emoji}
                  </span>
                  <strong>{h.name}</strong>
                  {h.lines.map((l) => (
                    <span key={l} className="muted small-text">
                      {l}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          ) : slide.kind === 'welcome' ? (
            <div className="season-sky season-welcome">
              {slide.value && <p className="story-value">{slide.value}</p>}
              <SkyPicture list={welcomeSky} label={`The ${story.next} sky`} width={300} height={170} outline />
              {slide.label && <p className="story-label">{slide.label}</p>}
              {slide.names && (
                <ul className="story-places">
                  {slide.names.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {slide.value && <p className="story-value">{slide.value}</p>}
              {slide.label && <p className="story-label">{slide.label}</p>}
            </>
          )}
        </div>

        <div className="story-actions" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn small" disabled={at === 0} onClick={back}>
            ‹ Back
          </button>
          {last ? (
            <button type="button" className="btn primary small" onClick={onClose}>
              Close
            </button>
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

const readSeen = () => {
  try {
    return localStorage.getItem(SEASON_STORY_SEEN)
  } catch {
    return null
  }
}

/**
 * The season story's line in Waiting for you (Hanna, 5 December 2026): from the first day of a new
 * season through its first month, until she has opened it on this device. It never opens by
 * itself; ▶ Play opens it and closing it marks it seen. `?preview=season-story` on the dev server
 * shows it any day. Undefined when there is nothing waiting, so the dashboard can leave it out.
 */
export function useSeasonStoryWaiting(
  books: Book[],
  today: string,
  extras: { onShowBook: (id: string) => void; darts?: Darts; dog?: Dog; garden?: Garden; sint?: SintRecord; podcast?: Record<string, number> },
): React.ReactNode | undefined {
  const [seen, setSeen] = useState(readSeen)
  const [preview] = useState(() => (import.meta.env.DEV && typeof location !== 'undefined' ? seasonStoryPreviewOf(location.search) : false))
  const [open, setOpen] = useState(false)
  const due = preview ? previousSeasonSpan(today) : seasonStoryDue(today, seen)
  if (!due) return undefined
  const close = () => {
    setOpen(false)
    try {
      localStorage.setItem(SEASON_STORY_SEEN, due.id)
    } catch {
      /* storage blocked: it still holds for this visit */
    }
    setSeen(due.id)
  }
  return (
    <ul className="waiting-list season-story-waiting">
      <li>
        <span className="badge-icon" aria-hidden>
          📖
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>{seasonStoryLine(due)}</strong>
          </p>
          <p className="muted small-text">A few pages about the season that just ended.</p>
          <div className="chips">
            <button type="button" className="btn small primary" onClick={() => setOpen(true)}>
              ▶ Play
            </button>
          </div>
        </div>
      </li>
      {open && <SeasonStory books={books} span={due} today={today} onShowBook={extras.onShowBook} onClose={close} darts={extras.darts} dog={extras.dog} garden={extras.garden} sint={extras.sint} podcast={extras.podcast} />}
    </ul>
  )
}
