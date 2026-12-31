import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { seriesEggs } from '#/lib/creatures/seriesEggs'
import { formatPublished, normalizeIsbn, parsePublished, publishedYear } from '#/lib/bookFacts'
import { seriesGroups } from '#/lib/series'
import { suggest } from '#/lib/suggest'
import { notesOf } from '#/lib/journal'
import { formatDuration, hasAudio, lengthPatch, linkOnFormatChange, listenOnly, listenPages, parseDuration } from '#/lib/listening'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Book, BookFormat, ReadingStatus } from '#/lib/library'
import { FORMAT_LABELS, STATUS_LABELS, formatsOf, localDay, timesRead, withFormats } from '#/lib/library'
import { storytelLink } from '#/lib/storytelLink'
import {
  pageText,
  percentText,
  progressFromPage,
  progressFromPercent,
  progressFromTime,
  timeText,
} from '#/lib/progress'
import { LANGUAGE_CHOICES, languageName } from '#/lib/languages'
import { tidyTitle } from '#/lib/titles'
import { POSES, poseLabel, poseOf, posePatch } from '#/lib/pose'
import type { BookPose } from '#/lib/pose'
import type { SeriesInfo } from '#/lib/series'
import { sleepReadIds } from '#/lib/sleepSeries'
import type { SeriesChoice } from '#/lib/sleepSeries'
import { slowHint as slowHintText } from '#/lib/aboutMe'
import { StarRating } from './StarRating'
import { ROUND, useAsk, useSidePanel } from './Dialog'
import { Cover } from './common'
import { useCountUp } from './useCountUp'
import { panelNumber } from '#/lib/panelNumber'
import { ReactionStickers } from './ReactionStickers'
import { AwardNominate } from './Awards'
import { NO_SPICE, ratingText, spiceText } from '#/lib/ratings'
import { backText } from '#/lib/sceneMath'
import { openNextBookOn, peekWantedTab, takeWantedTab } from './bookPanelTab'
import { MergeSection } from './MergeSection'
import { EdgesField } from './EdgesField'
import { SpineColourField } from './SpineColourField'
import { SetInField } from './SetInField'
import { PassportStampRow } from './PassportStamp'
import { WishRow } from './WishRow'
import { SeasonField } from './SeasonField'
import { EbookButton, EbookLinkField } from './EbookLink'
import { PanelPriceField } from './PriceField'
import { ownsCopy } from '#/lib/price'
import { ebookHref } from '#/lib/ebookLink'
import { findBackText } from '#/lib/findBackText'
import { bookCheckout } from '#/lib/darts/bookmark'
import { SHEET_MAX, SHEET_MIN_PX, clampSheetPx, headerShareOf, openingSheetPx, sheetCap } from './inspectPlacement'
import { Suggestions } from './Suggestions'
import { CharactersField, TropesField } from './TropesField'
import { NextOfferView } from './NextOffer'
import { SomedayMove } from './Someday'
import type { NextOffer } from '#/lib/nextInSeries'
import { PHONE_QUERY } from '#/lib/phoneLayout'

export type Face = 'front' | 'spine' | 'back'

/**
 * The book panel's three tabs, in their order (D-0041, fewer tabs in to-do item 7: Details and
 * Looks are one More tab); it always opens on Reading.
 */
export const TABS = [
  ['reading', 'Reading'],
  ['notes', 'Notes'],
  ['more', 'More'],
] as const

export type TabId = (typeof TABS)[number][0]

/**
 * Opening a book on a given tab (T-0129): Missing details opens a book where the missing
 * detail is filled in. The next panel to open takes it once; otherwise it opens on Reading.
 * The old Details and Looks tabs are now More.
 */
// in bookPanelTab.ts, so pages can ask for a tab without loading the panel (T-0271)
export { openNextBookOn }

interface Props {
  /** her account, for the year awards' nominations (2 Dec 2026); left out = this device only */
  accountId?: string | null
  book: Book
  onFace: (face: Face) => void
  onStatus: (status: ReadingStatus) => void
  onProgress: (progress: number) => void
  /** edits to other details: times read, series */
  onUpdate: (patch: Partial<Book>) => void
  /** series found automatically, shown as a hint when none was entered */
  detectedSeries?: SeriesInfo
  /** genres to suggest: the standard ones and any used on the shelf */
  genreOptions: string[]
  /** the pose the shelf is really drawing this book in, when that is known (D-0073 §3) */
  drawnPose?: BookPose | null
  onChangeCover: () => void
  /** every book on the shelf, to find copies of this one */
  shelf: Book[]
  /** the series this book is in, and whether the whole series is a sleep read */
  sleepSeries?: { name: string; on: boolean }
  /** mark or unmark the whole series as a sleep read */
  onSleepSeries?: (on: boolean) => void
  /**
   * a sleep series she has listened to all of, and isn't on now (Hanna, 3 December 2026): "Again
   * from book 1" starts its book 1 again (a re-read)
   */
  sleepAgain?: { title: string; onAgain: () => void }
  /** a new book by a series author, not asked yet: "Part of a series?" (#131) */
  seriesChoices?: SeriesChoice[]
  /** the answer: a series to join, or null for "Not in a series" */
  onSeriesAnswer?: (choice: SeriesChoice | null) => void
  /** merge another copy into this book */
  onMerge: (otherId: string) => void
  onRemove: () => void
  /** "I bought it ›" on a wish: it joins the shelf today (D-0074 §5); absent for a book on the shelf */
  onBought?: () => void
  /** wishlist books her reading has earned and she hasn't bought yet (T-0139), for the wish row */
  treatBooks?: number
  onClose: () => void
  /** an author's name in the byline tapped: their ✍️ Authors page (T-0260) */
  onAuthor?: (name: string) => void
  /** on phones: called with the share of the screen height the sheet covers */
  onSheet?: (share: number) => void
  /** the header's height in px (0 until measured): the sheet stops below the room the open book needs */
  headerPx?: number
  /**
   * the next book of the series, after she marked this one Read in the panel (T-0134): Start
   * reading switches to it, Add to wishlist opens the search for it
   */
  next?: { offer: NextOffer; onStart: () => void; onAddWish: () => void }
  /** Up next (upNext.ts), for a book on her pile: whether it is in it, and the button's action */
  upNext?: { on: boolean; onToggle: () => void }
  /** the hint before a slow kind of book (T-0294); left out when she turned it off */
  slowHint?: { groups: ReturnType<typeof seriesGroups>; onAbout: () => void }
  /** the Someday shelf (D-0133), for an unread want-to-read book: which side it is on, whether the pile is full (D-0138), and the move */
  someday?: { on: boolean; full?: boolean; onMove: () => void; onSleep?: () => void }
  /**
   * opened from the reminder's link (T-0133): focus goes to the Progress slider (or, without
   * one, to Status) and it is scrolled into view, so the next step is right there
   */
  focusStart?: boolean
}

/** a phone, upright or held sideways (T-0270) */
const SHEET_QUERY = PHONE_QUERY
const SHEET_KEY = 'hannas-reading-list:sheet'
const SHEET_DEFAULT = 0.45
// SHEET_MIN_PX: enough for the handle and the title
export { SHEET_MAX, SHEET_MIN_PX }

function savedSheetShare() {
  try {
    const v = Number(localStorage.getItem(SHEET_KEY))
    return v > 0 && v < 1 ? v : SHEET_DEFAULT
  } catch {
    return SHEET_DEFAULT
  }
}

function saveSheetShare(share: number) {
  try {
    localStorage.setItem(SHEET_KEY, share.toFixed(3))
  } catch {
    /* ignore */
  }
}

/**
 * On phones the panel is a bottom sheet whose height follows a drag on its
 * handle or title. The height is remembered for the next book. It stops where the open book
 * still has a quarter of the screen above it, under the header (`headerPx`, T-0037).
 */
function useSheet(onSheet?: (share: number) => void, headerPx = 0) {
  const [isSheet, setIsSheet] = useState(false)
  const [height, setHeight] = useState<number | null>(null)
  const drag = useRef<{ y: number; h: number; id: number; moved: boolean } | null>(null)
  const panel = useRef<HTMLElement>(null)
  /** the clamped height was saved when the panel opened (upright phone only, T-0037) */
  const remembered = useRef(false)

  useEffect(() => {
    const mq = window.matchMedia(SHEET_QUERY)
    const update = () => setIsSheet(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!isSheet) {
      setHeight(null)
      onSheet?.(0)
      return
    }
    // on opening, turning the phone or a header that changes height: the height she last saw,
    // under the cap. On an upright opening the clamped share becomes the preference, so nothing
    // jumps between books; a sideways open or a mid-rotation size is only shown, not saved
    // (T-0037, T-0044 F8). Only a drag by Hanna saves a new share otherwise (below).
    const fit = () => {
      const screen = window.innerHeight
      const saved = savedSheetShare()
      const h = openingSheetPx(saved, screen, sheetCap(headerShareOf(headerPx, screen)))
      const upright = window.innerWidth < screen
      if (!remembered.current && upright && h / screen < saved - 0.001) saveSheetShare(h / screen)
      remembered.current = true
      setHeight(h)
      onSheet?.(h / screen)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [isSheet, onSheet, headerPx])

  const clampHeight = (h: number) =>
    clampSheetPx(h, window.innerHeight, sheetCap(headerShareOf(headerPx, window.innerHeight)))

  const handlers = isSheet
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
          const h = panel.current?.getBoundingClientRect().height ?? height ?? 0
          drag.current = { y: e.clientY, h, id: e.pointerId, moved: false }
        },
        onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          const dy = e.clientY - d.y
          if (!d.moved) {
            if (Math.abs(dy) < 6) return
            // only now take the pointer, so taps on the × still work
            d.moved = true
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              /* the pointer is already gone */
            }
          }
          const h = clampHeight(d.h - dy)
          setHeight(h)
          onSheet?.(h / window.innerHeight)
        },
        onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
          const d = drag.current
          drag.current = null
          if (!d?.moved) return
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId)
          }
          saveSheetShare(clampHeight(d.h - (e.clientY - d.y)) / window.innerHeight)
        },
        onPointerCancel: () => {
          drag.current = null
        },
      }
    : {}

  return { isSheet, height, handlers, panel }
}

/** A title's words with the pencil on the line of the last one (a very long last word may still break). */
function TitleEnd({ title, children }: { title: string; children: React.ReactNode }) {
  const at = title.trimEnd().lastIndexOf(' ') + 1
  const last = title.slice(at)
  return last.length > 16 ? (
    <>
      {title}
      {children}
    </>
  ) : (
    <>
      {title.slice(0, at)}
      <span className="title-end">
        {last}
        {children}
      </span>
    </>
  )
}

/** The one big number beside the cover, and the small line under it (T-0275): panelNumber.ts says which. */
function PanelBig({ book }: { book: Book }) {
  const n = panelNumber(book)
  const shown = useCountUp(n.value ?? 0)
  const big = n.value !== undefined || n.text || n.stars
  if (!big && !n.under) return null
  return (
    <p className="panel-number">
      {big && (
        <span className={`panel-number-big${n.soft ? ' soft' : ''}`}>
          {n.value !== undefined ? `${shown.toLocaleString('en-GB')}${n.after ?? ''}` : (n.text ?? n.stars)}
          {n.stars && (
            <span className="panel-star" aria-label="stars" role="img">
              {' '}
              ★
            </span>
          )}
        </span>
      )}
      {n.under && <span className="panel-number-under">{n.under}</span>}
    </p>
  )
}

export function BookPanel({
  accountId = null,
  book,
  onFace,
  onStatus,
  onProgress,
  onUpdate,
  detectedSeries,
  drawnPose = null,
  genreOptions,
  onChangeCover,
  shelf,
  sleepSeries,
  onSleepSeries,
  sleepAgain,
  seriesChoices,
  onSeriesAnswer,
  onMerge,
  onRemove,
  onBought,
  treatBooks = 0,
  onClose,
  onAuthor,
  onSheet,
  headerPx = 0,
  focusStart = false,
  next,
  upNext,
  slowHint,
  someday,
}: Props) {
  // only for a book she hasn't started; the shelf's own series groups are reused (they are the slow part)
  const slowGroups = book.status === 'want' && !book.wish ? slowHint?.groups : undefined
  const slowText = useMemo(() => (slowGroups ? slowHintText(book, shelf, sleepReadIds(shelf, slowGroups)) : null), [book, shelf, slowGroups])
  /** Not now / OK on the next-book offer: only closes it, nothing is remembered */
  const [nextClosed, setNextClosed] = useState(false)
  const sheet = useSheet(onSheet, headerPx)
  useSidePanel(sheet.panel, { onClose, fieldsKeepEscape: true })
  const [ask, question] = useAsk()
  const statusRef = useRef<HTMLSelectElement>(null)
  /** setting book 1 to Reading here earned a series egg (T-0136 Design §2): shown while the panel stays on it */
  const newEgg = useNewSeriesEgg(book, shelf)
  const sliderRef = useRef<HTMLInputElement>(null)
  // once, when the panel opens: a frame later, so the sheet has its height and the scroll is right
  useEffect(() => {
    if (!focusStart) return
    const id = requestAnimationFrame(() => {
      const el = sliderRef.current ?? statusRef.current
      if (!el) return
      el.scrollIntoView?.({ block: 'nearest' })
      el.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const progress = book.progress ?? 0
  const pct = Math.round(progress * 100)
  const reads = timesRead(book)
  const [seriesName, setSeriesName] = useState(book.series ?? '')
  /** the field she's typing in, for its suggestions */
  const [typing, setTyping] = useState<'series' | 'genre' | null>(null)
  // every series name on the shelf, for the suggestions under Series
  const seriesNames = useMemo(() => {
    const names = new Set<string>()
    for (const g of seriesGroups(shelf).values()) if (g.key) names.add(g.name)
    return [...names].sort((a, b) => a.localeCompare(b))
  }, [shelf])
  const [blurb, setBlurb] = useState(backText(book))
  const [seriesNo, setSeriesNo] = useState(book.seriesIndex?.toString() ?? '')
  const [pagesDraft, setPagesDraft] = useState(book.pages?.toString() ?? '')
  /** the page count as typed: a whole number of pages, or empty to clear it */
  const savePages = () => {
    const n = Number(pagesDraft)
    if (!pagesDraft.trim()) {
      if (book.pages !== undefined) setLength({ pages: undefined })
    } else if (Number.isInteger(n) && n > 0 && n <= 20000) {
      if (n !== book.pages) setLength({ pages: n })
    } else {
      setPagesDraft(book.pages?.toString() ?? '')
    }
  }
  const [minutesDraft, setMinutesDraft] = useState(book.minutes ? formatDuration(book.minutes) : '')
  const [minutesProblem, setMinutesProblem] = useState(false)
  /** the listening time as typed (#48), or empty to clear it */
  const saveMinutes = () => {
    if (!minutesDraft.trim()) {
      setMinutesProblem(false)
      if (book.minutes !== undefined) setLength({ minutes: undefined })
      return
    }
    const minutes = parseDuration(minutesDraft)
    setMinutesProblem(!minutes)
    if (!minutes) return
    setMinutesDraft(formatDuration(minutes))
    if (minutes !== book.minutes) setLength({ minutes })
  }
  /** pages or minutes; for a book she only listens to, the other follows (#51) */
  function setLength(change: { pages?: number } | { minutes?: number }) {
    const patch = lengthPatch(book, change)
    onUpdate(patch)
    if ('pages' in patch) setPagesDraft(patch.pages?.toString() ?? '')
    if ('minutes' in patch) setMinutesDraft(patch.minutes ? formatDuration(patch.minutes) : '')
  }
  const audio = hasAudio(book)
  /** only listened to: the length sets the thickness and the progress is in time */
  const byTime = listenOnly(book) && !!book.minutes
  const [isbnDraft, setIsbnDraft] = useState(book.isbn ?? '')
  const [isbnProblem, setIsbnProblem] = useState(false)
  /** the ISBN as typed (#43): a valid ISBN-10 or -13, or empty to clear it */
  const saveIsbn = () => {
    if (!isbnDraft.trim()) {
      setIsbnProblem(false)
      if (book.isbn !== undefined) onUpdate({ isbn: undefined })
      return
    }
    const isbn = normalizeIsbn(isbnDraft)
    setIsbnProblem(!isbn)
    if (!isbn) return
    setIsbnDraft(isbn)
    if (isbn !== book.isbn) onUpdate({ isbn })
  }
  const [publishedDraft, setPublishedDraft] = useState(book.published ? formatPublished(book.published) : '')
  const [publishedProblem, setPublishedProblem] = useState(false)
  /** the publication date as typed (#44); the year follows it */
  const savePublished = () => {
    if (!publishedDraft.trim()) {
      setPublishedProblem(false)
      if (book.published !== undefined) onUpdate({ published: undefined })
      return
    }
    const published = parsePublished(publishedDraft)
    setPublishedProblem(!published)
    if (!published) return
    setPublishedDraft(formatPublished(published))
    if (published !== book.published) onUpdate({ published, year: publishedYear(published) })
  }
  /** the title being edited, or null */
  const [titleDraft, setTitleDraft] = useState<string | null>(null)
  const cancelTitle = useRef(false)
  const [lentTo, setLentTo] = useState(book.lent?.to ?? '')
  // opens the Storytel app on a phone (#65)
  const storytel = storytelLink(book)
  const finished = book.finished ?? []
  const setFinished = (days: string[]) => onUpdate({ finished: days.length ? [...days].sort() : undefined })
  const started = book.started ?? []
  const setStarted = (days: string[]) => onUpdate({ started: days.length ? [...days].sort() : undefined })
  const [genreDraft, setGenreDraft] = useState('')
  const tidy = tidyTitle(book.title)
  const formats = formatsOf(book)
  const toggleFormat = (f: BookFormat) => {
    const patch = withFormats(formats.includes(f) ? formats.filter((x) => x !== f) : [...formats, f])
    const link = linkOnFormatChange(book, { ...book, ...patch })
    onUpdate({ ...patch, ...link })
    if (link.pages) setPagesDraft(String(link.pages))
    if (link.minutes) setMinutesDraft(formatDuration(link.minutes))
  }
  const languages =
    book.language && !LANGUAGE_CHOICES.includes(book.language)
      ? [...LANGUAGE_CHOICES, book.language]
      : LANGUAGE_CHOICES

  const rename = (title: string) => {
    const original = book.originalTitle ?? book.title
    // back to the original: nothing to remember any more
    onUpdate({ title, originalTitle: title === original ? undefined : original })
  }

  const addGenre = (value = genreDraft) => {
    const typed = value.trim().replace(/\s+/g, ' ')
    setGenreDraft('')
    if (!typed) return
    // use the existing spelling when there is one, so "fantasy" and "Fantasy" stay one genre
    const name =
      genreOptions.find((g) => g.toLowerCase() === typed.toLowerCase()) ??
      typed.charAt(0).toUpperCase() + typed.slice(1)
    const current = book.genres ?? []
    if (!current.some((g) => g.toLowerCase() === name.toLowerCase())) onUpdate({ genres: [...current, name] })
  }

  // what the text fields would save: only the parts that differ from the book
  const pendingPatch = (): Partial<Book> => {
    const patch: Partial<Book> = {}
    const title = titleDraft?.trim()
    if (title && title !== book.title && !cancelTitle.current) {
      const original = book.originalTitle ?? book.title
      patch.title = title
      patch.originalTitle = title === original ? undefined : original
    }
    if (book.lent && lentTo.trim() !== book.lent.to) patch.lent = { ...book.lent, to: lentTo.trim() }
    const n = Number(seriesNo)
    const index = seriesNo.trim() && Number.isFinite(n) ? n : undefined
    // a number on its own belongs to the series found from the title
    const name = seriesName.trim() || (index !== undefined ? detectedSeries?.name : undefined)
    const series = name || undefined
    const seriesIndex = name ? index : undefined
    if (series !== book.series || seriesIndex !== book.seriesIndex) {
      patch.series = series
      patch.seriesIndex = seriesIndex
    }
    const text = blurb.trim()
    // leaving it empty (or untouched) keeps the placeholder text
    const description = text && text !== backText({ ...book, description: undefined }) ? text : undefined
    if (description !== book.description) patch.description = description
    return patch
  }
  const save = () => {
    const patch = pendingPatch()
    if (Object.keys(patch).length) onUpdate(patch)
  }
  // closing the panel straight from a field (on a phone, without the field
  // losing focus first) must not lose what was typed
  const saveOnClose = useRef(save)
  saveOnClose.current = save
  useEffect(() => () => saveOnClose.current(), [])

  /**
   * The three tabs (D-0041, to-do item 7). The panel opens on Reading for every book (unless Missing details
   * asked for another tab, T-0129) and never remembers the last tab: the state starts at 'reading' on every mount, and a
   * different book resets it.
   */
  // the wanted tab (T-0129) is read on mount and taken once per opened book (T-0147): reading
  // it in the initializer without taking it survives StrictMode's double call, and the
  // effect only takes it again when another book is shown in the same panel
  const [tab, setTab] = useState<TabId>(() => peekWantedTab() ?? 'reading')
  const tabFor = useRef<string | null>(null)
  useEffect(() => {
    if (tabFor.current === book.id) return
    const first = tabFor.current === null
    tabFor.current = book.id
    const wanted = takeWantedTab()
    if (!first) setTab(wanted ?? 'reading')
  }, [book.id])
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})
  const openTab = (next: TabId) => {
    // switching tab unmounts the fields, so what she typed is saved first
    save()
    setTab(next)
    sheet.panel.current?.scrollTo?.({ top: 0 })
  }
  const onTabKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex(([id]) => id === tab)
    const to =
      e.key === 'ArrowRight' ? (i + 1) % TABS.length
      : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? TABS.length - 1
      : -1
    if (to < 0) return
    e.preventDefault()
    const id = TABS[to][0]
    openTab(id)
    tabRefs.current[id]?.focus()
  }

  const close = (
    <button className={ROUND} onClick={onClose} aria-label="Put back on the shelf">
      ×
    </button>
  )

  return (
    <aside
      ref={sheet.panel}
      className={sheet.isSheet ? 'panel sheet' : 'panel'}
      aria-label={`Details for ${book.title}`}
      style={sheet.height ? { height: sheet.height } : undefined}
    >
      {/* on a phone the handle and × stay on top, and the cover block scrolls away under them */}
      {sheet.isSheet && (
        <div className="sheet-grab" {...sheet.handlers}>
          <div className="sheet-handle" aria-hidden />
          {close}
        </div>
      )}
      <div className="panel-book">
        <Cover book={book} titled />
        <div className="panel-title">
          {titleDraft === null ? (
            // focusable so closing a dialog opened from the panel ("I bought it ›") can come
            // back here: the row it was pressed on is gone, the book is on the shelf (D-0074 §5)
            <h2 id="book-panel-title" tabIndex={-1} data-frame-title>
              <TitleEnd title={book.title}>
                <button
                  className="icon-btn rename"
                  onClick={() => {
                    cancelTitle.current = false
                    setTitleDraft(book.title)
                  }}
                  aria-label="Rename"
                  title="Rename"
                >
                  ✎
                </button>
              </TitleEnd>
            </h2>
          ) : (
            <input
              className="input title-input"
              autoFocus
              aria-label="Title"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  cancelTitle.current = true
                  e.currentTarget.blur()
                }
              }}
              onBlur={() => {
                save()
                setTitleDraft(null)
              }}
            />
          )}
          {titleDraft === null && tidy && (
            <button className="link-btn" onClick={() => rename(tidy)}>
              Shorten to “{tidy}”
            </button>
          )}
          {titleDraft === null && book.originalTitle && (
            <p className="muted renamed">
              Was “{book.originalTitle}” ·{' '}
              <button className="link-btn" onClick={() => rename(book.originalTitle!)}>
                Restore
              </button>
            </p>
          )}
          <p className="byline">
            {book.authors.length === 0 || !onAuthor
              ? book.authors.join(', ') || 'Unknown author'
              : book.authors.map((name, i) => (
                  <Fragment key={`${i}-${name}`}>
                    {i > 0 && ', '}
                    <button type="button" className="link-btn byline-author" onClick={() => onAuthor(name)} aria-label={`All your books by ${name}`}>
                      {name}
                    </button>
                  </Fragment>
                ))}
            {book.signed && (
              <span className="signed-pen" role="img" aria-label="Signed copy" title="Signed copy">
                {' '}
                ✒️
              </span>
            )}
          </p>
          {/* another book or another status shows its number at once; only a change of the number counts */}
          <PanelBig key={`${book.id} ${book.status}`} book={book} />
        </div>
        {!sheet.isSheet && close}
        {(book.published || book.year || book.isbn) && (
          <p className="muted small-text panel-facts">
            {[book.published ? formatPublished(book.published) : book.year, book.isbn && `ISBN ${book.isbn}`].filter(Boolean).join(' · ')}
          </p>
        )}
        {(storytel || ebookHref(book.ebookUrl)) && (
          <div className="panel-book-links">
            {storytel && (
              <a className="btn small storytel-link" href={storytel} target="_blank" rel="noopener noreferrer">
                <span aria-hidden>▶</span> Open in Storytel
              </a>
            )}
            <EbookButton link={book.ebookUrl} />
          </div>
        )}
      </div>

      <div className="tabs panel-tabs" role="tablist" aria-label="Book details">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el
            }}
            id={`book-tab-${id}-tab`}
            role="tab"
            type="button"
            aria-selected={tab === id}
            aria-controls={`book-tab-${id}`}
            tabIndex={tab === id ? 0 : -1}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => openTab(id)}
            onKeyDown={onTabKey}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'reading' && (
      <div className="tab-panel panel-tab" role="tabpanel" id="book-tab-reading" aria-labelledby="book-tab-reading-tab" tabIndex={0}>
      <label className="field">
        <span>Status</span>
        <select
          ref={statusRef}
          className="input"
          value={book.status}
          onChange={(e) => onStatus(e.target.value as ReadingStatus)}
        >
          {Object.entries(STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {slowText && slowHint && (
        <div className="slow-hint">
          <span aria-hidden>🫖</span>
          <p>
            <strong>One to take slowly</strong>
          </p>
          <p className="small-text">{slowText}</p>
          <button type="button" className="link-btn small-text" onClick={slowHint.onAbout}>
            See About me
          </button>
        </div>
      )}
      {newEgg && <p className="small-text new-series-egg">🥚 New series egg!</p>}
      {upNext && book.status === 'want' && !book.wish && !someday?.on && (
        <button type="button" className={`btn small up-next-toggle${upNext.on ? ' active' : ''}`} aria-pressed={upNext.on} onClick={upNext.onToggle}>
          {upNext.on ? '🎀 In Up next · remove' : '🎀 Add to Up next'}
        </button>
      )}
      {someday && book.status === 'want' && !book.wish && <SomedayMove book={book} onSomeday={someday.on} full={someday.full} onMove={someday.onMove} onSleep={someday.onSleep} />}

      {(book.status === 'reading' || book.status === 'paused') && (
        <div className="field" role="group" aria-labelledby="progress-label">
          <span id="progress-label">Progress</span>
          <input
            ref={sliderRef}
            className="range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            style={{ '--share': `${pct}%` } as React.CSSProperties}
            aria-label="Progress"
            onChange={(e) => onProgress(Number(e.target.value) / 100)}
          />
          {/* or type it: a percentage, a page, or a listening time */}
          <div className="progress-inputs">
            <ProgressField
              label="Percentage"
              value={percentText(progress)}
              after="%"
              inputMode="decimal"
              width="3.6rem"
              parse={progressFromPercent}
              onProgress={onProgress}
            />
            {book.pages && !byTime ? (
              <ProgressField
                label="Page"
                before="page"
                value={pageText(progress, book.pages)}
                after={`of ${book.pages}`}
                inputMode="numeric"
                width="4rem"
                parse={(t) => progressFromPage(t, book.pages!)}
                onProgress={onProgress}
              />
            ) : null}
            {audio && book.minutes ? (
              <ProgressField
                label="Listening time"
                value={timeText(progress, book.minutes)}
                after={`of ${formatDuration(book.minutes)} (${listenPages(book.minutes)})`}
                width="6.5rem"
                parse={(t) => progressFromTime(t, book.minutes!)}
                onProgress={onProgress}
              />
            ) : null}
          </div>
          {/* darts (T-0150 Design §7): the bookmark's checkout, for keyboard and screen reader too */}
          <PanelCheckout book={book} progress={progress} />
        </div>
      )}

      {(book.status === 'read' || reads > 0) && (
        <div className="field" data-rating-for={book.id}>
          <span>Rating</span>
          <div className="rating-field">
            <StarRating value={book.rating} onChange={(rating) => onUpdate({ rating })} size="large" />
            <span className="muted small-text">{ratingText(book.rating)}</span>
          </div>
        </div>
      )}

      {(book.status === 'read' || reads > 0) && (
        <div className="field">
          <span>Spice</span>
          <div className="rating-field">
            <StarRating kind="spice" value={book.spice} onChange={(spice) => onUpdate({ spice })} size="large" />
            <button
              type="button"
              className="format-chip no-spice"
              aria-pressed={book.spice === NO_SPICE}
              onClick={() => onUpdate({ spice: book.spice === NO_SPICE ? undefined : NO_SPICE })}
            >
              No spice
            </button>
            <span className="muted small-text">{spiceText(book.spice)}</span>
          </div>
        </div>
      )}

      {(book.status === 'read' || reads > 0) && (
        <div className="field">
          <span>Stickers</span>
          <ReactionStickers book={book} onUpdate={onUpdate} />
          <AwardNominate book={book} accountId={accountId} />
        </div>
      )}

      {/* the next book of the series, once she has marked this one Read here (T-0134 Design §5) */}
      {next && book.status === 'read' && !nextClosed && (
        <div className="field next-field" role="group" aria-labelledby="next-label">
          <span id="next-label">Next</span>
          <NextOfferView offer={next.offer} onStart={next.onStart} onAddWish={next.onAddWish} onClose={() => setNextClosed(true)} />
        </div>
      )}

      {(book.status === 'read' || reads > 0) && (
        <div className="field">
          <span>Times read</span>
          <div className="stepper" role="group" aria-label="Times read">
            <button
              className="btn"
              aria-label="One fewer"
              disabled={reads <= (book.status === 'read' ? 1 : 0)}
              onClick={() => onUpdate({ readCount: reads - 1 })}
            >
              −
            </button>
            <output aria-live="polite">{reads}</output>
            <button className="btn" aria-label="One more" onClick={() => onUpdate({ readCount: reads + 1 })}>
              +
            </button>
          </div>
        </div>
      )}

      {(book.status === 'read' || reads > 0) && (
        <div className="field finished-days" role="group" aria-labelledby="finished-label">
          <span id="finished-label">Finished on</span>
          {finished.map((day, i) => (
            <div className="finished-day" key={`${i}-${day}`}>
              <input
                className="input"
                type="date"
                defaultValue={day}
                max={localDay()}
                aria-label={`Finished on, time ${i + 1}`}
                onBlur={(e) => {
                  const v = e.target.value
                  if (v && v !== day) setFinished(finished.map((d, j) => (j === i ? v : d)))
                }}
              />
              <button
                className="btn icon small"
                aria-label="Remove this date"
                onClick={() => setFinished(finished.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
          {/* one date per time read */}
          {finished.length < reads && (
            <button className="btn small" onClick={() => setFinished([...finished, localDay()])}>
              + Add a date
            </button>
          )}
        </div>
      )}

      {(book.status !== 'want' || started.length > 0) && (
        <div className="field finished-days" role="group" aria-labelledby="started-label">
          <span id="started-label">Started on</span>
          {started.map((day, i) => (
            <div className="finished-day" key={`${i}-${day}`}>
              <input
                className="input"
                type="date"
                defaultValue={day}
                max={localDay()}
                aria-label={`Started on, time ${i + 1}`}
                onBlur={(e) => {
                  const v = e.target.value
                  if (v && v !== day) setStarted(started.map((d, j) => (j === i ? v : d)))
                }}
              />
              <button
                className="btn icon small"
                aria-label="Remove this date"
                onClick={() => setStarted(started.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
          {/* one date per time started: the times read, and the time she's reading it now */}
          {started.length < reads + (book.status === 'read' ? 0 : 1) && (
            <button className="btn small" onClick={() => setStarted([...started, localDay()])}>
              + Add a date
            </button>
          )}
        </div>
      )}

      {/* sleep reads on Reading (to-do item 7): she ticks them, and restarts a sleep series, here */}
      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            checked={!!book.sleepRead || !!sleepSeries?.on}
            disabled={!!sleepSeries?.on}
            onChange={(e) => onUpdate({ sleepRead: e.target.checked || undefined })}
          />
          <span>🌙 Sleep read</span>
        </label>
        {sleepSeries && onSleepSeries && (
          <label className="check">
            <input type="checkbox" checked={sleepSeries.on} onChange={(e) => onSleepSeries(e.target.checked)} />
            <span>🌙 The whole series: {sleepSeries.name}</span>
          </label>
        )}
        {sleepAgain && (
          <p className="sleep-again">
            <button type="button" className="btn small" aria-label={`Again from book 1: start ${sleepAgain.title}`} onClick={sleepAgain.onAgain}>
              🌙 Again from book 1
            </button>
            <span className="muted small-text"> A re-read.</span>
          </p>
        )}
      </div>
      </div>
      )}

      {tab === 'notes' && (
      <div className="tab-panel panel-tab" role="tabpanel" id="book-tab-notes" aria-labelledby="book-tab-notes-tab" tabIndex={0}>
      {notesOf(book).length > 0 && (
        <div className="field">
          <span>Journal</span>
          <ul className="journal-list">
            {notesOf(book).map(({ day, note }) => (
              <li key={day}>
                <span className="muted small-text">{formatPublished(day)}</span>
                <p>{note}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <TropesField book={book} shelf={shelf} onUpdate={onUpdate} />

      <CharactersField book={book} onUpdate={onUpdate} />

      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            checked={!!book.lent}
            onChange={(e) => onUpdate({ lent: e.target.checked ? { to: lentTo.trim(), since: today() } : undefined })}
          />
          <span>Lent to a friend</span>
        </label>
        {book.lent && (
          <div className="field-row">
            <label className="field">
              <span>To</span>
              <input
                className="input"
                value={lentTo}
                placeholder="Name"
                autoFocus={!book.lent.to}
                onChange={(e) => setLentTo(e.target.value)}
                onBlur={save}
              />
            </label>
            <label className="field">
              <span>Since</span>
              <input
                className="input"
                type="date"
                value={book.lent.since ?? ''}
                onChange={(e) =>
                  onUpdate({ lent: { ...book.lent!, to: lentTo.trim(), since: e.target.value || undefined } })
                }
              />
            </label>
          </div>
        )}
      </div>

      </div>
      )}

      {/* More (to-do item 7): what used to be the Details and Looks tabs, one under the other,
          with merging last; she opens it far less than Reading and Notes */}
      {tab === 'more' && (
      <div className="tab-panel panel-tab" role="tabpanel" id="book-tab-more" aria-labelledby="book-tab-more-tab" tabIndex={0}>
      <h3 className="panel-section-title">Details</h3>
      {/* a book on her wishlist: what the Wishlist block used to offer (D-0074 §5) */}
      {book.wish && onBought && <WishRow book={book} onBought={onBought} onRemove={onRemove} treatBooks={treatBooks} />}
      <div className="field" role="group" aria-labelledby="formats-label">
        <span id="formats-label">How I have it</span>
        <div className="chips format-chips">
          {(Object.entries(FORMAT_LABELS) as Array<[BookFormat, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className="format-chip"
              aria-pressed={formats.includes(k)}
              onClick={() => toggleFormat(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* what she paid, only while she owns a copy; a price on another format is kept but hidden (T-0016) */}
      {ownsCopy(formats) && <PanelPriceField price={book.price} onChange={(price) => onUpdate({ price })} />}

      <EbookLinkField link={book.ebookUrl} onChange={(ebookUrl) => onUpdate({ ebookUrl })} />

      <div className="field">
        <span>Series</span>
        <div className="series-row">
          <input
            className="input"
            value={seriesName}
            placeholder={detectedSeries && !book.series ? detectedSeries.name : 'Not in a series'}
            aria-label="Series name"
            onFocus={() => setTyping('series')}
            onChange={(e) => setSeriesName(e.target.value)}
            onBlur={() => {
              setTyping(null)
              save()
            }}
          />
          <input
            className="input series-no"
            value={seriesNo}
            inputMode="decimal"
            placeholder={detectedSeries?.index && !book.series ? `#${detectedSeries.index}` : '#'}
            aria-label="Number in series"
            onChange={(e) => setSeriesNo(e.target.value.replace(/[^\d.]/g, ''))}
            onBlur={save}
          />
        </div>
        {/* the series already on the shelf, so one series isn't split by a typo */}
        {typing === 'series' && (
          <Suggestions
            names={suggest(seriesNames, seriesName)}
            onPick={(name) => {
              setSeriesName(name)
              onUpdate({ series: name })
            }}
          />
        )}
        {seriesChoices && onSeriesAnswer && seriesChoices.length > 0 && (
          <div className="series-suggest">
            <small className="muted">Part of a series?</small>
            <div className="chips">
              {seriesChoices.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className="btn small"
                  onClick={() => {
                    setSeriesName(c.name)
                    onSeriesAnswer(c)
                  }}
                >
                  {c.sleep && '🌙 '}
                  {c.name}
                </button>
              ))}
              <button type="button" className="btn small" onClick={() => onSeriesAnswer(null)}>
                Not in a series
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={audio ? 'field-row facts-row' : undefined}>
      <label className="field pages-field">
        <span>Pages</span>
        <input
          className="input"
          inputMode="numeric"
          value={pagesDraft}
          placeholder="Unknown"
          onChange={(e) => setPagesDraft(e.target.value.replace(/\D/g, ''))}
          onBlur={savePages}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
      </label>
      {audio && (
        <label className="field">
          <span>Length</span>
          <input
            className="input"
            value={minutesDraft}
            placeholder="e.g. 10:25"
            aria-invalid={minutesProblem}
            aria-describedby={minutesProblem ? 'minutes-hint' : undefined}
            onChange={(e) => {
              setMinutesDraft(e.target.value)
              setMinutesProblem(false)
            }}
            onBlur={saveMinutes}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          {/* only when what she typed can't be read */}
          {minutesProblem && (
            <small id="minutes-hint" className="error">
              Try 10:25 or 10 h 25 min.
            </small>
          )}
        </label>
      )}
      </div>

      <div className="field-row facts-row">
        <label className="field">
          <span>ISBN</span>
          <input
            className="input"
            inputMode="numeric"
            value={isbnDraft}
            placeholder="Unknown"
            aria-invalid={isbnProblem}
            aria-describedby="isbn-hint"
            onChange={(e) => {
              setIsbnDraft(e.target.value.replace(/[^\dXx\s-]/g, ''))
              setIsbnProblem(false)
            }}
            onBlur={saveIsbn}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          <small id="isbn-hint" className={isbnProblem ? 'error' : 'muted'}>
            {isbnProblem ? 'Not a valid ISBN: check the digits.' : 'On the back or the copyright page.'}
          </small>
        </label>
        <label className="field">
          <span>Published</span>
          <input
            className="input"
            value={publishedDraft}
            placeholder={book.year ? String(book.year) : 'e.g. 12.03.2008'}
            aria-invalid={publishedProblem}
            aria-describedby="published-hint"
            onChange={(e) => {
              setPublishedDraft(e.target.value)
              setPublishedProblem(false)
            }}
            onBlur={savePublished}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          <small id="published-hint" className={publishedProblem ? 'error' : 'muted'}>
            {publishedProblem ? 'Try 2008, 03.2008 or 12.03.2008.' : 'A year, month or full date.'}
          </small>
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Language</span>
          <select
            className="input"
            value={book.language ?? ''}
            onChange={(e) => onUpdate({ language: e.target.value || undefined })}
          >
            <option value="">Not set</option>
            {languages.map((code) => (
              <option key={code} value={code}>
                {languageName(code)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="field">
        <span>Genres</span>
        <div className="chips">
          {(book.genres ?? []).map((g) => (
            <span className="chip" key={g}>
              {g}
              <button aria-label={`Remove ${g}`} onClick={() => onUpdate({ genres: book.genres!.filter((x) => x !== g) })}>
                ×
              </button>
            </span>
          ))}
          <input
            className="input chip-input"
            aria-label="Add a genre"
            onFocus={() => setTyping('genre')}
            placeholder={book.genres?.length ? 'Add…' : book.genres ? 'Add a genre…' : 'Looking up…'}
            value={genreDraft}
            onChange={(e) => setGenreDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addGenre()
              }
            }}
            onBlur={() => {
              setTyping(null)
              addGenre()
            }}
          />
        </div>
        {typing === 'genre' && (
          <Suggestions
            names={suggest(
              genreOptions.filter((g) => !book.genres?.includes(g)),
              genreDraft,
            )}
            onPick={(g) => addGenre(g)}
          />
        )}
      </div>

      {/* the seasons she says the book is for (#272, D-0072): under Genres, because it is
          the same kind of thing — what this book is — and it steps in front of the guess
          the seasonal challenge makes from the genres just above it */}
      <SeasonField book={book} onUpdate={onUpdate} />

      <SetInField book={book} shelf={shelf} onUpdate={onUpdate} />
      {/* 🛂 the book's passport stamp, for a book finished in 2027 or later (T-0255) */}
      <PassportStampRow book={book} onUpdate={onUpdate} />

      <label className="field">
        <span>Back cover</span>
        <textarea
          className="input back-text"
          rows={5}
          value={blurb}
          onFocus={() => onFace('back')}
          onChange={(e) => setBlurb(e.target.value)}
          onBlur={() => {
            save()
            if (!blurb.trim()) setBlurb(backText({ ...book, description: undefined }))
          }}
        />
      </label>
      {!book.description && (
        <FindBackText
          book={book}
          onFound={(description) => {
            setBlurb(description)
            onUpdate({ description })
          }}
        />
      )}

      <h3 className="panel-section-title">Looks</h3>
      {/* how the book stands on the shelf (D-0044): first on Looks, above the side picker */}
      <div className="room-row" role="group" aria-label="How it stands">
        <span className="muted small-text">How it stands</span>
        <div className="segmented pose-pick">
          {POSES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={poseOf(book) === id ? 'active' : undefined}
              aria-pressed={poseOf(book) === id}
              onClick={() => poseOf(book) !== id && onUpdate(posePatch(id))}
            >
              {label}
            </button>
          ))}
        </div>
        {/* no shelf of this bookcase has room for the pose she picked, so the shelf is drawing
            the book standing (D-0073 §3). Said here rather than nowhere, because #271 was her
            asking us why the button did nothing on her phone. */}
        {poseOf(book) !== 'standing' && drawnPose === 'standing' && (
          <p className="muted small-text">
            {poseLabel(poseOf(book))} doesn't fit this bookcase on this screen — it stands here and comes back on a
            wider screen.
          </p>
        )}
      </div>

      <div className="side-pick" role="group" aria-label="Show side">
        <button onClick={() => onFace('front')}>Front</button>
        <button onClick={() => onFace('spine')}>Spine</button>
        <button onClick={() => onFace('back')}>Back</button>
      </div>
      <button className="btn change-cover" onClick={onChangeCover}>
        Change cover…
      </button>

      <SpineColourField book={book} onChange={(color) => onUpdate({ color })} onFace={onFace} />

      <EdgesField book={book} onChange={(edges) => onUpdate({ edges })} />

      {/* a signed copy (BOOKS A): a gold sticker on the cover; unticked leaves no trace (D-0002) */}
      <label className="room-toggle signed-toggle">
        <input type="checkbox" checked={!!book.signed} onChange={(e) => onUpdate({ signed: e.target.checked ? true : undefined })} />
        <span>✒️ Signed copy</span>
      </label>

      <MergeSection
        book={book}
        shelf={shelf}
        onMerge={onMerge}
        onNotDuplicate={(id) => onUpdate({ notDuplicates: [...(book.notDuplicates ?? []), id] })}
      />
      </div>
      )}


      <div className="panel-actions">
        <button className="btn" onClick={onClose}>
          Put back
        </button>
        <button
          className="btn danger"
          onClick={() => ask({ title: `Remove “${book.title}” from the shelf?`, yes: 'Remove', onYes: onRemove })}
        >
          Remove
        </button>
      </div>
      {question}
    </aside>
  )
}

/** Today as yyyy-mm-dd in local time, the format of a date input. */
function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * One way to type the progress: shows where the book is, and saves what was
 * typed on Enter or when leaving the field. Escape, or something that isn't a
 * number, puts it back.
 */
function ProgressField({
  label,
  value,
  before,
  after,
  inputMode,
  width,
  parse,
  onProgress,
}: {
  label: string
  value: string
  before?: string
  after?: string
  inputMode?: 'numeric' | 'decimal'
  width: string
  parse: (text: string) => number | null
  onProgress: (progress: number) => void
}) {
  /** what's being typed, or null while the field shows the book's progress */
  const [draft, setDraft] = useState<string | null>(null)
  const cancel = useRef(false)
  const commit = () => {
    const p = draft === null || cancel.current ? null : parse(draft)
    if (p !== null) onProgress(p)
    cancel.current = false
    setDraft(null)
  }
  return (
    <label className="progress-input">
      {before && <span>{before}</span>}
      <input
        className="input"
        style={{ width }}
        inputMode={inputMode}
        aria-label={label}
        value={draft ?? value}
        onFocus={(e) => {
          setDraft(value)
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            e.stopPropagation()
            cancel.current = true
            e.currentTarget.blur()
          }
        }}
      />
      {after && <span>{after}</span>}
    </label>
  )
}

/** For a book without back text: look it up on Open Library. */
function FindBackText({ book, onFound }: { book: Book; onFound: (description: string) => void }) {
  const [state, setState] = useState<'idle' | 'busy' | 'none'>('idle')
  const find = async () => {
    setState('busy')
    const found = await findBackText(book).catch(() => undefined)
    if (found) onFound(found)
    else setState('none')
  }
  return (
    <div className="find-back-text">
      <button className="btn small" onClick={find} disabled={state === 'busy'}>
        {state === 'busy' ? 'Looking…' : 'Find back text'}
      </button>
      {state === 'none' && <small className="muted">No back text found for this book. You can type it in above.</small>}
    </div>
  )
}


/**
 * Whether this book, set to Reading while the panel was on it, just earned a series egg: it is
 * book 1 of a series whose egg was earned today. Not saved; gone when the panel moves on.
 */
function useNewSeriesEgg(book: Book, shelf: Book[]): boolean {
  const [shown, setShown] = useState<string | null>(null)
  const was = useRef({ id: book.id, status: book.status })
  useEffect(() => {
    const before = was.current
    was.current = { id: book.id, status: book.status }
    if (before.id !== book.id) {
      setShown(null)
      return
    }
    if (before.status === 'reading' || book.status !== 'reading') return
    const today = localDay()
    const all = shelf.some((b) => b.id === book.id) ? shelf.map((b) => (b.id === book.id ? book : b)) : [...shelf, book]
    const name = seriesGroups(all).get(book.id)?.name
    const earned = !!name && seriesEggs(all, today).some((e) => e.label === name && e.day === today && e.read === 0)
    if (earned) setShown(book.id)
  }, [book, shelf])
  return shown === book.id
}

/** "Checkout: D16" under the progress of a book she's reading with 170 or fewer pages left (T-0150). */
function PanelCheckout({ book, progress }: { book: Book; progress: number }) {
  const checkout = bookCheckout({ ...book, progress })
  return checkout ? <p className="muted small-text darts-panel-checkout">Checkout: {checkout}</p> : null
}
