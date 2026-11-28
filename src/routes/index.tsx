import { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClientOnly, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ZOOM_MAX, clampZoom } from '#/components/BookshelfScene'
import { SafeBookshelf } from '#/components/SafeBookshelf'
import { ShelfPanButtons } from '#/components/ShelfPanButtons'
import type { PanDirection, PanEdges } from '#/lib/shelfPan'
import { SHELF_CONTROLS_ATTR } from '#/lib/shelfPan'
import { AddBookDialog } from '#/components/AddBookDialog'
import { BookPanel, openNextBookOn } from '#/components/BookPanel'
import { useBookFromLink } from '#/components/useBookFromLink'
import { CoverPicker } from '#/components/CoverPicker'
import { askedPatch } from '#/lib/ratingAsk'
import type { SeriesChoice } from '#/lib/sleepSeries'
import { joinSeries, markSleepSeries, notInSeries, seriesQuestions, sleepSeriesKeys } from '#/lib/sleepSeries'
import type { Face } from '#/components/BookPanel'
import { nearestTurn } from '#/components/BookMesh'
import type { InspectTarget } from '#/components/BookMesh'
import { SORT_LABELS, STATUS_LABELS, inStatusOrder, statusPatch, useLibrary } from '#/lib/library'
import { progressPatch } from '#/lib/readingLog'
import type { SortKey, SyncStatus } from '#/lib/library'
import { useSession } from '#/lib/session'
import type { Account } from '#/lib/session'
import { SignIn } from '#/components/SignIn'
import { detectSeries, seriesGroups } from '#/lib/series'
import { readNextChoices } from '#/lib/readNext'
/**
 * The pages that are not the shelf come in files of their own (D-0080 §1), so
 * opening the app downloads the shelf and not Stats, the challenges, the
 * calendar, the garden and the den as well. The light ones are fetched quietly
 * once the shelf is up (`usePrefetchPages`); the two with their own 3D wait
 * until she taps them.
 */
const Dashboard = lazy(() => import('#/components/Dashboard').then((m) => ({ default: m.Dashboard })))
import { BadgeToasts } from '#/components/NewBlocks'
import { QuickUpdate } from '#/components/QuickUpdate'
import { SparkleLayer, sparkle } from '#/components/Sparkles'
import { ConfettiLayer } from '#/components/Confetti'
import { FinishParty, usePanelFinish } from '#/components/FinishParty'
import { useChallengeExtras } from '#/components/useChallengeExtras'
import { WishCard } from '#/components/WishCard'
import { RoomPanel, useRoom } from '#/components/RoomPanel'
const ChallengesPage = lazy(() => import('#/components/ChallengesPage').then((m) => ({ default: m.ChallengesPage })))
import { ReminderToggle } from '#/components/ReminderToggle'
const StatsPage = lazy(() => import('#/components/StatsPage').then((m) => ({ default: m.StatsPage })))
const CalendarPage = lazy(() => import('#/components/CalendarPage').then((m) => ({ default: m.CalendarPage })))
const CreaturesPage = lazy(() => import('#/components/CreaturesPage').then((m) => ({ default: m.CreaturesPage })))
const GardenPage = lazy(() => import('#/components/GardenPage').then((m) => ({ default: m.GardenPage })))
import { CreaturesProvider, useCreaturesValue } from '#/components/creatures/CreaturesContext'
import { useFactMark } from '#/components/useFactMark'
import { PageWhileLoading, usePrefetchPages } from '#/components/PageWhileLoading'
import { useCookieMark } from '#/components/useCookieMark'
import { canKeepApp, keepAppOnThisDevice } from '#/lib/offline'
import { troubleFromSync, troubleSentence } from '#/lib/trouble'
import { askText, keepWishEvent, keptWishes, wishToAsk } from '#/lib/wishFulfilled'
import { useShelfPet } from '#/components/creatures/useShelfPet'
import { requestBookshop } from '#/components/bookshop/BookshopCard'
import { MissingDetails } from '#/components/MissingDetails'
import { SeriesPage } from '#/components/SeriesPage'
import { MissingWalk, openForWalk } from '#/components/MissingWalk'
import { isCategory, ownedDecor } from '#/lib/creatures/shop'
import type { ShopCategory } from '#/lib/creatures/shop'
import type { ChallengeSection } from '#/components/ChallengesPage'
import { useStorytelSync } from '#/lib/useStorytelSync'
import type { Tab } from '#/components/AddBookDialog'
import { SearchBox } from '#/components/SearchBox'
import { genreSuggestions } from '#/lib/genres'
import { useBookDetails } from '#/lib/useBookDetails'
import type { Book } from '#/lib/library'
import { NO_GENRE, reorderShown } from '#/lib/genreFilter'
import { START_VIEW, applyView, cleanFilters, filterOptions, viewSummary } from '#/lib/shelfFilter'
import type { ShelfView } from '#/lib/shelfFilter'
import { ShelfBar } from '#/components/ShelfBar'
import { boughtPatch, boughtText, boughtThisMonth, shelfBooks, wishBooks, wishCountText } from '#/lib/wishlist'
import { posePatch } from '#/lib/pose'
import type { BookPose } from '#/lib/pose'
import { FollowUpDialog } from '#/components/FollowUpDialog'

export const Route = createFileRoute('/')({
  component: Home,
  // ?view=dashboard opens the dashboard (#59), ?view=challenges the Challenges page, so the
  // back button returns to the shelf; &focus= scrolls to one challenge ("Open ›")
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    view?: 'dashboard' | 'series' | 'stats' | 'challenges' | 'calendar' | 'creatures' | 'garden'
    focus?: ChallengeSection
    month?: string
    step?: 'choose' | 'hatch' | 'duplicate'
    shop?: ShopCategory
    book?: string
  } => {
    const view =
      search.view === 'dashboard' ||
      search.view === 'series' ||
      search.view === 'stats' ||
      search.view === 'challenges' ||
      search.view === 'calendar' ||
      search.view === 'creatures' ||
      search.view === 'garden'
        ? search.view
        : undefined
    const focus = FOCUS.find((f) => f === search.focus)
    // &month=2026-11 opens the Calendar page at that month
    const month = typeof search.month === 'string' && /^\d{4}-\d{2}$/.test(search.month) ? search.month : undefined
    // &step=choose opens the Creatures tab at "Choose your first creature" (a Hatch button, T-0029);
    // &step=hatch hatches the oldest milestone egg, &step=duplicate opens a duplicate's choice (T-0030)
    const step = search.step === 'choose' || search.step === 'hatch' || search.step === 'duplicate' ? search.step : undefined
    // &shop=outfits opens the Creatures tab's Shop view at that category (T-0031); none: the Den view
    const shop = isCategory(search.shop) ? search.shop : undefined
    // ?book=<id> opens that book on the shelf (the reminder's link, T-0133); taken off once used
    const book = typeof search.book === 'string' && search.book ? search.book : undefined
    return {
      ...(view && { view }),
      ...(!view && book && { book }),
      ...(view === 'challenges' && focus && { focus }),
      ...(view === 'calendar' && month && { month }),
      ...(view === 'creatures' && step && { step }),
      ...(view === 'creatures' && shop && { shop }),
    }
  },
})

const FACE_ANGLE: Record<Face, number> = { front: 0, spine: Math.PI / 2, back: Math.PI }

/**
 * the arrangements in the menu: genre is a filter now (#41), colour is gone
 * (#45), and Hanna doesn't use How I have it or Date added
 */
const NOT_IN_MENU: SortKey[] = ['genre', 'color', 'format', 'added']
const MENU_SORT_KEYS: SortKey[] = (Object.keys(SORT_LABELS) as SortKey[]).filter((k) => !NOT_IN_MENU.includes(k))

/** the book fields each arrangement sorts by */
const RESORT_ON: Partial<Record<SortKey, Array<keyof Book>>> = {
  title: ['title'],
  series: ['series', 'seriesIndex', 'title'],
  language: ['language'],
  format: ['format', 'formats'],
  rating: ['rating', 'title'],
  spice: ['spice', 'rating', 'title'],
}

function Home() {
  const session = useSession()
  const { state } = session
  if (state.kind === 'loading') return <div className="stage-loading">Opening the shelf…</div>
  if (state.kind === 'signed-out') return <SignIn onSignIn={session.signIn} onSignUp={session.signUp} />
  if (state.kind === 'error') return <SignIn onSignIn={session.signIn} onSignUp={session.signUp} problem={state.message} onRetry={session.retry} />
  if (state.kind === 'local') return <Shelf />
  return (
    <Shelf
      key={state.account.id}
      account={state.account}
      offline={state.offline}
      onSignOut={session.signOut}
      onExpired={session.expired}
    />
  )
}

interface ShelfProps {
  /** signed in to the account server; none: the shelf lives in this browser only */
  account?: Account
  /** signed in earlier, but the server can't be reached right now */
  offline?: boolean
  onSignOut?: () => Promise<void>
  onExpired?: () => void
}

function Shelf({ account, offline, onSignOut, onExpired }: ShelfProps) {
  const {
    books: allBooks,
    loaded,
    arrangement,
    sync,
    syncNow,
    addBook,
    removeBook,
    updateBook,
    mergeBook,
    reorder,
    sortBy,
  } = useLibrary(
      account?.id ?? null,
      onExpired,
    )
  /**
   * **The one filter** (D-0053). Books not out yet are on the shelf too, as
   * want-to-read; books on her **wishlist** are not. Everything below this line
   * is given `books`, so the shelf, the pile, the statistics, the suggestions,
   * the map, the challenges, the badges, the creatures and the Reading Garden
   * all leave the wishlist out without any code of their own. Only the Wishlist
   * block, the add dialog's duplicate check and the sync hooks see `allBooks`.
   */
  const books = useMemo(() => shelfBooks(allBooks), [allBooks])
  const wishes = useMemo(() => wishBooks(allBooks), [allBooks])
  /** her own challenges, bingo swaps and goals, for the challenges-N medals (D-0064 §6) */
  const badgeExtras = useChallengeExtras(account?.id ?? null)
  /** the wish she just bought, while the follow-up asks how she has it (T-0072) */
  const [bought, setBought] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // the 3D shelf: zoomed in (1 is the whole case) and what a search lights up
  const [zoom, setZoom] = useState(1)
  // zoomed in: whether the shelf can move sideways and is at an end; the ‹ › buttons move it (T-0025)
  const [pan, setPan] = useState<PanEdges | null>(null)
  const panControl = useRef<((direction: PanDirection) => void) | null>(null)
  const panStep = useCallback((direction: PanDirection) => panControl.current?.(direction), [])
  const [matches, setMatches] = useState<string[] | null>(null)
  const highlight = useMemo(() => (matches ? new Set(matches) : null), [matches])
  const [adding, setAdding] = useState<Tab | null>(null)
  const [pickingCover, setPickingCover] = useState(false)
  /** the book just marked as read, to ask for a rating (#100) */
  const inspect = useRef<InspectTarget>({ rotY: 0, rotX: 0 })
  // share of the screen the details sheet covers on phones; the scene keeps the book above it
  const sheet = useRef(0.45)
  // the header's real height: what's below it starts under it (#181)
  const [header, headerPx] = useHeaderHeight()
  const onSheet = useCallback((share: number) => {
    sheet.current = share
  }, [])
  const syncCallbacks = useMemo(() => ({ addBook, updateBook }), [addBook, updateBook])
  const storytel = useStorytelSync(allBooks, syncCallbacks)
  const { state: syncState, dismiss: dismissSync } = storytel

  // the result message fades by itself
  // arranged by reading status: a book that changes status (finished, put aside as DNF, picked up
  // again) moves to its group straight away, from wherever it was changed; DNF books stay last
  useEffect(() => {
    if (arrangement === 'status' && !inStatusOrder(books)) sortBy('status')
  }, [arrangement, books, sortBy])

  useEffect(() => {
    if (syncState.kind !== 'done') return
    const t = setTimeout(dismissSync, 5000)
    return () => clearTimeout(t)
  }, [syncState, dismissSync])

  // the refresh button (#68): sync the shelf with the account server, then refresh from Storytel
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null)
  useEffect(() => {
    if (!notice?.ok) return
    const t = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(t)
  }, [notice])
  const refreshAll = async () => {
    // books changed by hand go back to their place in the chosen arrangement (a shelf
    // arranged by dragging has none, and keeps its order)
    const resort = () => {
      if (arrangement) sortBy(arrangement)
    }
    // no account and no Storytel: nothing to sync with yet
    if (!account && !storytel.login.saved) {
      resort()
      return setAdding('storytel')
    }
    setNotice(null)
    dismissSync()
    setSyncing(true)
    try {
      const { books: shelf, ok } = await syncNow()
      if (storytel.login.saved) {
        // Storytel compares with the shelf just synced, so a book added on another device isn't added twice
        await storytel.refresh(shelf)
        if (!ok) setNotice({ text: troubleSentence('shelf-not-sent'), ok: false })
      } else {
        setNotice(
          ok
            ? { text: 'Shelf synced.', ok: true }
            : { text: troubleSentence('shelf-not-sent'), ok: false },
        )
      }
    } finally {
      // after the sync, so books from other devices and Storytel are put in place too
      resort()
      setSyncing(false)
    }
  }
  const busy = syncing || syncState.kind === 'busy'
  const refreshLabel =
    (account
      ? storytel.login.saved
        ? 'Sync the shelf and refresh from Storytel'
        : 'Sync the shelf'
      : storytel.login.saved
        ? 'Refresh from Storytel'
        : 'Connect Storytel') + (arrangement ? ', and put the books back in order' : '')

  // the whole library, so a wish opened from the Wishlist bookcase gets its panel too (D-0074)
  const selected = allBooks.find((b) => b.id === selectedId) ?? null
  // marking it Read in the panel (T-0134): the next book of the series under Spice, and leaving
  // the panel counts the finish as asked
  const panelFinish = usePanelFinish(selected, books, wishes, updateBook)
  /** Add to wishlist on a next-book offer: the search it opens with, and what to do once a wish is added */
  const [wishQuery, setWishQuery] = useState<string | undefined>()
  const wishAdded = useRef<(() => void) | null>(null)
  const addWishFor = useCallback((query: string, done: () => void) => {
    wishAdded.current = done
    setWishQuery(query)
    setAdding('wish')
  }, [])
  const seriesMap = useMemo(() => detectSeries(books), [books])
  const selectedSeries = selected ? seriesMap.get(selected.id) : undefined
  // the whole series as a sleep read; new books by a series author are asked about once
  const groups = useMemo(() => seriesGroups(books), [books])
  const sleepKeys = useMemo(() => sleepSeriesKeys(books, groups), [books, groups])
  const selectedGroup = selected ? groups.get(selected.id) : undefined
  const allQuestions = useMemo(() => (loaded ? seriesQuestions(books) : []), [books, loaded])
  // "Part of a series?" in the book panel too (#131); the dashboard's "Waiting for you" lists them all
  const selectedChoices = selected ? allQuestions.find((q) => q.book.id === selected.id)?.choices : undefined
  const genreOptions = useMemo(() => genreSuggestions(books.flatMap((b) => b.genres ?? [])), [books])
  useBookDetails(allBooks, loaded, updateBook)

  // the bookcase and the filters above the shelf (D-0046). Never saved: a reload starts at
  // All with nothing set, like the genre filter did before it moved into the bar.
  const [rawShelfView, setShelfView] = useState<ShelfView>(START_VIEW)
  const filterChoices = useMemo(() => filterOptions(books), [books])
  // a filter whose value has left the shelf counts as "any" (D-0046 §9)
  const shelfView = useMemo<ShelfView>(
    () => ({ bookcase: rawShelfView.bookcase, filters: cleanFilters(rawShelfView.filters, filterChoices) }),
    [rawShelfView, filterChoices],
  )
  /**
   * What the shelf draws. The whole library goes in and `inBookcase` narrows it, which is
   * how the Wishlist bookcase gets her wishes and the other four never see one (D-0074 §2-3).
   * Everything that counts, suggests or draws anything else still gets `books`, her shelf.
   */
  const shown = useMemo(() => applyView(allBooks, shelfView), [allBooks, shelfView])
  const summary = useMemo(() => viewSummary(shelfView, filterChoices), [shelfView, filterChoices])
  // a rearrange on a narrowed shelf is mapped back onto the whole library, so the books it
  // does not show (another bookcase's, and her wishes) keep the place they had
  const reorderShelf = useCallback(
    (ids: string[]) => reorder(reorderShown(allBooks.map((b) => b.id), ids)),
    [reorder, allBooks],
  )
  // Make a wish starts from a picked genre, as it did when genre lived in the header
  const activeGenre = shelfView.filters.genre

  // what she could read next (#58): Make a wish grants from these; a genre picked at the top starts the wish
  const wishChoices = useMemo(() => readNextChoices(books), [books])
  // her creature choices once for the whole page: the Creatures tab, the dashboard block and Waiting for you share them
  const creatures = useCreaturesValue(account?.id ?? null)
  // how far along her facts are (D-0079): kept here, not in the block, so a reading day
  // still moves it on when the Fact of the day block is hidden
  const factMark = useFactMark(books, creatures.choices)
  // the light pages come along quietly once the shelf is up and still (D-0080 §1)
  usePrefetchPages(loaded)
  // keep the app on this device, so it opens at once next time and works with no signal
  // (D-0089). After the shelf is up, so it never competes for the connection.
  useEffect(() => {
    if (!loaded || !canKeepApp()) return
    const id = setTimeout(() => void keepAppOnThisDevice(), 3000)
    return () => clearTimeout(id)
  }, [loaded])
  // cookies she has earned are never taken back (D-0081)
  useCookieMark(books, creatures.choices)
  /**
   * A wish she already has on her shelf (D-0086): offered in "Waiting for you", never
   * taken off by itself. Her "Keep it" rides in the choice log, so she is asked once.
   */
  const kept = useMemo(() => keptWishes(creatures.choices.log), [creatures.choices.log])
  const fulfilled = useMemo(() => wishToAsk(allBooks, kept), [allBooks, kept])
  const wishDone = fulfilled
    ? {
        text: askText(fulfilled),
        title: fulfilled.wish.title,
        onRemove: () => removeBook(fulfilled.wish.id),
        onKeep: () => creatures.choices.record(keepWishEvent(fulfilled.wish.id)),
      }
    : undefined
  // decorations she bought in the creature shop join the room on every device (T-0031 §11)
  const owned = useMemo(() => ownedDecor(creatures.choices.log), [creatures.choices.log])
  // the favourite creature on the shelf (T-0033): computed from books + log for its reactions
  const shelfPet = useShelfPet(books, creatures)
  // her room: wood, wallpaper and decorations (Make the room yours), on this device
  const [room, setRoom] = useRoom(owned)
  const [roomOpen, setRoomOpen] = useState(false)

  const select = useCallback((id: string | null) => {
    if (id) inspect.current = { rotY: 0, rotX: 0 }
    setSelectedId(id)
  }, [])
  // the pose the shelf really drew the open book in, so the panel can say when the
  // bookcase has no shelf with room for the one she picked (D-0073 §3)
  const [drawnPose, setDrawnPose] = useState<BookPose | null>(null)

  // the shelf, the dashboard (#59) or the Challenges page
  const search = Route.useSearch()
  const view: View = search.view ?? 'shelf'
  const onDashboard = view === 'dashboard'
  const offShelf = view !== 'shelf'
  const navigate = useNavigate({ from: '/' })
  const showView = useCallback(
    (to: View) => {
      if (to !== 'shelf') select(null)
      navigate({ search: to === 'shelf' ? {} : { view: to } })
    },
    [navigate, select],
  )
  const openCalendar = useCallback(
    (month: string) => {
      select(null)
      navigate({ search: { view: 'calendar', month } })
    },
    [navigate, select],
  )
  const openCreatures = useCallback(
    (step?: 'choose' | 'hatch' | 'duplicate') => {
      select(null)
      navigate({ search: step ? { view: 'creatures', step } : { view: 'creatures' } })
    },
    [navigate, select],
  )
  const openGarden = useCallback(() => {
    select(null)
    navigate({ search: { view: 'garden' } })
  }, [navigate, select])
  /** "Open ›" on My year: the Stats page (T-0080) */
  const openStats = useCallback(() => {
    select(null)
    navigate({ search: { view: 'stats' } })
  }, [navigate, select])
  /** Missing details (T-0129): the list over the shelf */
  const [missingOpen, setMissingOpen] = useState(false)
  /** going through the books one at a time (T-0129) */
  const [walking, setWalking] = useState(false)
  /** the 📍 line in Reading today: the Stats page, scrolled to the map (T-0128) */
  const [mapWanted, setMapWanted] = useState(false)
  const openMap = useCallback(() => {
    setMapWanted(true)
    openStats()
  }, [openStats])
  /** the Shop view (T-0031): switching Den ↔ Shop is a history entry (Back returns), a category change replaces it */
  const openShop = useCallback(
    (shop: ShopCategory | null, opts?: { replace?: boolean }) =>
      navigate({ search: shop ? { view: 'creatures', shop } : { view: 'creatures' }, replace: !!opts?.replace }),
    [navigate],
  )
  /** the choose step is open: drop &step=choose, so a reload or Back doesn't open it again */
  const choseOpened = useCallback(() => navigate({ search: { view: 'creatures' }, replace: true }), [navigate])
  const openChallenges = useCallback(
    (focus: ChallengeSection) => {
      select(null)
      navigate({ search: { view: 'challenges', focus } })
    },
    [navigate, select],
  )
  /** a book picked on the dashboard or in the search: show it on the shelf */
  const showBook = useCallback(
    (id: string | null) => {
      if (id && offShelf) navigate({ search: {} })
      select(id)
    },
    [navigate, offShelf, select],
  )

  /**
   * The reminder's link (T-0133): `/?book=<id>` opens that book on its Reading tab with
   * focus on the Progress slider, then `book` leaves the address (replace, no history step).
   */
  const [fromLink, setFromLink] = useState<string | null>(null)
  const openFromLink = useCallback(
    (id: string) => {
      openNextBookOn('reading')
      setFromLink(id)
      select(id)
    },
    [select],
  )
  const clearLink = useCallback(() => navigate({ search: {}, replace: true }), [navigate])
  useBookFromLink({
    wanted: search.book,
    books: allBooks,
    ready: loaded,
    settled: loaded && sync !== 'loading',
    open: openFromLink,
    clear: clearLink,
  })
  // focusing the slider is for the panel the link opened, not the next book she taps
  useEffect(() => {
    if (fromLink && selectedId !== fromLink) setFromLink(null)
  }, [fromLink, selectedId])

  const showFace = useCallback((face: Face) => {
    const t = inspect.current
    t.rotY = nearestTurn(FACE_ANGLE[face], t.rotY)
    t.rotX = 0
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      // a dialog on top (e.g. the cover picker) handles its own keys
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') select(null)
      // snap to the next quarter turn
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const t = inspect.current
        const q = Math.PI / 2
        t.rotY = (Math.round(t.rotY / q) + (e.key === 'ArrowRight' ? 1 : -1)) * q
        t.rotX = 0
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, select])

  const counts = books.reduce<Record<string, number>>((acc, b) => {
    acc[b.status] = (acc[b.status] ?? 0) + 1
    return acc
  }, {})

  // make a wish (version 2): she wishes for a length, genre or language, and the star grants three books
  const [wishing, setWishing] = useState(false)
  const pickNext = () => setWishing(true)
  const sortSelect = (done?: () => void) => (
    <select
      className="input"
      value=""
      disabled={books.length < 2}
      onChange={(e) => {
        if (e.target.value) sortBy(e.target.value as SortKey)
        done?.()
      }}
    >
      <option value="">Sort…</option>
      {MENU_SORT_KEYS.map((k) => (
        <option key={k} value={k}>
          {SORT_LABELS[k]}
        </option>
      ))}
    </select>
  )

  return (
    <CreaturesProvider value={creatures}>
    <div className="app" style={headerPx ? ({ '--header-h': `${headerPx}px` } as React.CSSProperties) : undefined}>
      <header className={offShelf ? 'topbar on-page' : 'topbar'} ref={header}>
        <div className="brand">
          <div className="brand-title">
            {/* the ☰ menu only holds the shelf's tools on a phone: elsewhere it would be empty */}
            {!offShelf && (
              <ViewMenu>
              {!offShelf &&
                ((close) => (
                  <div className="menu-tools mobile-only">
                    <label className="menu-field">
                      <span className="muted">Arrange by</span>
                      {sortSelect(close)}
                    </label>
                    <button
                      disabled={wishChoices.length === 0}
                      onClick={() => {
                        close()
                        pickNext()
                      }}
                    >
                      <span aria-hidden>⭐</span> Make a wish
                    </button>
                    <button
                      onClick={() => {
                        close()
                        setMissingOpen(true)
                      }}
                    >
                      <span aria-hidden>🔎</span> Missing details
                    </button>
                  </div>
                ))}
              </ViewMenu>
            )}
            <h1>Hanna's Reading List</h1>
          </div>
          <p className="muted">
            {/* the Wishlist bookcase counts in its own words: books and what they would cost (D-0074 §4) */}
            {shelfView.bookcase === 'wish'
              ? wishes.length
                ? // "3 books · €41.48", and the month's well-done when there is one (D-0086)
                  [wishCountText(wishes), boughtText(boughtThisMonth(allBooks))].filter(Boolean).join(' · ')
                : boughtText(boughtThisMonth(allBooks)) || 'Nothing on your wishlist yet'
              : books.length === 0
              ? 'An empty shelf, waiting for stories'
              : summary.length
                ? `${shown.length} of ${books.length} books · ${summary.join(' · ')}`
                : (
                  <>
                    <span className="summary-long">
                      {`${books.length} book${books.length === 1 ? '' : 's'} · ` +
                        (['reading', 'paused', 'want', 'read', 'dnf'] as const)
                          .filter((s) => counts[s])
                          .map((s) => `${counts[s]} ${STATUS_LABELS[s].toLowerCase()}`)
                          .join(' · ')}
                    </span>
                    {/* a phone has room for the three that matter; the long line was cut off mid-word (T-0120) */}
                    <span className="summary-short" aria-hidden="true">
                      {[`${books.length} book${books.length === 1 ? '' : 's'}`, ...(['reading', 'read'] as const).filter((s) => counts[s]).map((s) => `${counts[s]} ${STATUS_LABELS[s].toLowerCase()}`)].join(' · ')}
                    </span>
                  </>
                )}
          </p>
          {/* on a phone the brand's children sit in the header's grid: the tabs get a row of their own (#181) */}
          <PageTabs view={view} onView={showView} />
        </div>
        <div className="toolbar">
          <SearchBox books={books} detectedSeries={seriesMap} onPick={showBook} onMatches={setMatches} />
          {!offShelf && (
            // on a phone these are in the ☰ menu instead (#88)
            <>
              <label className="sort desktop-only">
                <span className="muted">Arrange by</span>
                {sortSelect()}
              </label>
              <button
                className="btn read-next desktop-only"
                aria-label="What to read next"
                disabled={wishChoices.length === 0}
                // pressing again shows another one
                onClick={pickNext}
                title={
                  wishChoices.length
                    ? 'Make a wish: a book to read next from your pile (no re-reads, only the next book of a series)'
                    : 'No wishes left: no unread books waiting on the shelf'
                }
              >
                <span aria-hidden>⭐</span> Make a wish
              </button>
              {/* the books missing a back text, genres, tropes, characters or a country (T-0129) */}
              <button className="btn desktop-only" onClick={() => setMissingOpen(true)}>
                <span aria-hidden>🔎</span> Missing details
              </button>
            </>
          )}
          <button
            className={`btn icon refresh${busy ? ' spinning' : ''}`}
            disabled={busy}
            onClick={refreshAll}
            aria-label={refreshLabel}
            title={refreshLabel}
          >
            <span aria-hidden>↻</span>
          </button>
          <button className="btn primary" onClick={() => setAdding('search')}>
            + Add<span className="hide-mobile"> book</span>
          </button>
          {account && onSignOut && (
            <AccountMenu account={account} sync={offline && sync === 'loading' ? 'offline' : sync} onSignOut={onSignOut} />
          )}
        </div>
        {/* the bookcase switch and the filter row (D-0046): the header's own bottom row, so the
            header's measured height keeps the top shelf clear of the bar */}
        {!offShelf && books.length > 0 && <ShelfBar view={shelfView} options={filterChoices} onView={setShelfView} empty={shown.length === 0} />}
      </header>

      <main className="stage">
        <ClientOnly fallback={<div className="stage-loading">Building the shelf…</div>}>
          <SafeBookshelf
            books={shown}
            selectedId={selectedId}
            inspect={inspect}
            onSelect={select}
            onReorder={reorderShelf}
            // dropped on a pile: the book lies down too, the one pose the app sets (D-0073 §4-5)
            onLayFlat={(id) => updateBook(id, posePatch('flat'))}
            onPoseDrawn={setDrawnPose}
            // a shelf still arranged by genre or colour from before #41/#45 keeps its order, without those nooks
            arrangement={arrangement && MENU_SORT_KEYS.includes(arrangement) ? arrangement : null}
            sheet={sheet}
            highlight={highlight}
            zoom={zoom}
            onZoom={setZoom}
            topInset={headerPx}
            paused={offShelf}
            room={room}
            onRoom={setRoom}
            onPan={setPan}
            panControl={panControl}
            shelfPet={shelfPet}
          />
        </ClientOnly>
        {!offShelf && !selected && books.length > 0 && <ShelfPanButtons pan={pan} onStep={panStep} />}
        {!offShelf && !selected && books.length > 0 && (
          <div className="zoom-controls" role="group" aria-label="Zoom" {...{ [SHELF_CONTROLS_ATTR]: '' }}>
            <button className="btn" aria-label="Zoom in" title="Zoom in (Ctrl + scroll)" disabled={zoom >= ZOOM_MAX} onClick={() => setZoom(clampZoom(zoom * 1.4))}>
              +
            </button>
            <button className="btn" aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(clampZoom(zoom / 1.4))}>
              −
            </button>
            <button className="btn" aria-label="Show the whole bookcase" title="Show the whole bookcase" disabled={zoom <= 1} onClick={() => setZoom(1)}>
              ⤢
            </button>
            <button className="btn" aria-label="Your room" title="Your room: wood, wallpaper, books, room, decorations" aria-expanded={roomOpen} onClick={() => setRoomOpen(!roomOpen)}>
              🎨
            </button>
          </div>
        )}
        {roomOpen && !offShelf && <RoomPanel room={room} onRoom={setRoom} onClose={() => setRoomOpen(false)} />}

        {loaded && books.length === 0 && (
          <div className="empty">
            <p>Add your first book to start filling the shelf.</p>
            <button className="btn primary" onClick={() => setAdding('search')}>
              + Add book
            </button>
          </div>
        )}
        {onDashboard && (
          <PageWhileLoading>
          <Dashboard
            books={books}
            onShowBook={showBook}
            onUpdate={updateBook}
            accountId={account?.id ?? null}
            onOpenChallenges={openChallenges}
            onOpenCalendar={openCalendar}
            onAdd={addBook}
            onOpenCreatures={openCreatures}
            onOpenGarden={openGarden}
            onOpenStats={openStats}
            onOpenMap={openMap}
            factMark={factMark}
            wishDone={wishDone}
            wishes={wishes}
            onAddWish={addWishFor}
            trouble={
              troubleFromSync(sync)
                ? { kind: troubleFromSync(sync)!, onRetry: refreshAll, busy: syncing }
                : undefined
            }
          />
          </PageWhileLoading>
        )}
        {view === 'series' && (
          <PageWhileLoading>
            <SeriesPage books={books} onShowBook={showBook} />
          </PageWhileLoading>
        )}
        {view === 'stats' && (
          <PageWhileLoading>
          <StatsPage
            books={books}
            accountId={account?.id ?? null}
            onShowBook={showBook}
            onOpenGoal={() => openChallenges('goal')}
            focusMap={mapWanted}
            onFocused={() => setMapWanted(false)}
          />
          </PageWhileLoading>
        )}
        {view === 'calendar' && (
          <PageWhileLoading>
            <CalendarPage books={books} onShowBook={showBook} onUpdate={updateBook} startMonth={search.month} />
          </PageWhileLoading>
        )}
        {view === 'creatures' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
            <CreaturesPage
              books={books}
              startChoose={search.step === 'choose'}
              onChooseOpened={choseOpened}
              startStep={search.step === 'hatch' || search.step === 'duplicate' ? search.step : undefined}
              onStepOpened={choseOpened}
              shop={search.shop ?? null}
              onShop={openShop}
              room={room}
              onRoom={setRoom}
              paused={!!selected || adding !== null || wishing}
            />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {view === 'garden' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <GardenPage books={books} paused={!!selected || adding !== null || wishing} onShowBook={showBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {view === 'challenges' && (
          <PageWhileLoading>
          <ChallengesPage
            books={books}
            accountId={account?.id ?? null}
            onShowBook={showBook}
            onUpdate={updateBook}
            focus={search.focus}
          />
          </PageWhileLoading>
        )}
      </main>

      <BadgeToasts books={books} accountId={account?.id ?? null} ready={loaded} extras={badgeExtras} />
      <SparkleLayer />
      <ConfettiLayer />
      {/* the finishing party before the rating question (T-0134, D-0102) */}
      {loaded && (
        <FinishParty
          books={books}
          log={creatures.choices.log}
          challenges={creatures.challenges}
          onDashboard={onDashboard}
          selectedId={selectedId}
          besidePanel={!!selected}
        />
      )}
      {wishing && (
        <WishCard
          books={books}
          choices={wishChoices}
          startGenre={activeGenre && activeGenre !== NO_GENRE ? activeGenre : undefined}
          onPick={(id) => {
            setWishing(false)
            select(id)
            sparkle()
          }}
          onClose={() => setWishing(false)}
        />
      )}
      {missingOpen && (
        <MissingDetails
          books={books}
          onUpdate={updateBook}
          onShowBook={showBook}
          onClose={() => setMissingOpen(false)}
          onWalk={(first) => {
            setWalking(true)
            openForWalk(first, showBook)
          }}
        />
      )}
      {walking && selected && <MissingWalk books={books} currentId={selected.id} onShowBook={showBook} onStop={() => setWalking(false)} />}
      {/* not on the dashboard: Reading today logs there (T-0124) */}
      <QuickUpdate books={books} onUpdate={updateBook} onShowBook={showBook} hidden={!loaded || !!selected || view === 'dashboard'} />
      {/* the phone's page bar; hidden by CSS on a computer, where the tabs at the top do this */}
      {!selected && (
        <BottomBar
          view={view}
          onView={showView}
          onBookshop={() => {
            requestBookshop()
            showView('dashboard')
          }}
        />
      )}

      {selected && (
        <BookPanel
          key={selected.id}
          book={selected}
          focusStart={fromLink === selected.id}
          {...(panelFinish.next && {
            next: {
              offer: panelFinish.next,
              onStart: () => {
                const offer = panelFinish.next
                if (offer?.kind !== 'start') return
                updateBook(offer.book.id, statusPatch(offer.book, 'reading'))
                // the panel switches to that book, on its Reading tab
                select(offer.book.id)
              },
              onAddWish: () => {
                const offer = panelFinish.next
                if (offer?.kind === 'wish') addWishFor(offer.query, () => {})
              },
            },
          })}
          onFace={showFace}
          // finishing a book counts as a read, finishing it again as one more (#53)
          onStatus={(status) => {
            // no pop-up: a finished book waits under "Waiting for you" on the dashboard
            updateBook(selected.id, statusPatch(selected, status))
            // a little magic when she finishes it, and the party and the next book (T-0134)
            if (status === 'read' && selected.status !== 'read') {
              sparkle()
              panelFinish.markedRead(selected.id)
            }
          }}
          // what she read today goes in the reading log (#76)
          onProgress={(progress) => updateBook(selected.id, (b) => progressPatch(b, progress))}
          onUpdate={(patch) => {
            // rating it in the book panel takes it off "Waiting for you"
            updateBook(selected.id, 'rating' in patch || 'spice' in patch ? { ...patch, ...askedPatch(selected) } : patch)
            // move the book to its new place straight away when the change affects the arrangement
            if (arrangement && RESORT_ON[arrangement]?.some((k) => k in patch)) sortBy(arrangement)
          }}
          detectedSeries={selectedSeries}
          drawnPose={drawnPose}
          genreOptions={genreOptions}
          onChangeCover={() => setPickingCover(true)}
          shelf={books}
          {...(selectedGroup?.key && {
            sleepSeries: { name: selectedGroup.name, on: sleepKeys.has(selectedGroup.key) },
            onSleepSeries: (on: boolean) => {
              for (const [id, patch] of markSleepSeries(books, selectedGroup.key, on, groups)) updateBook(id, patch)
            },
          })}
          {...(selectedChoices && {
            seriesChoices: selectedChoices,
            onSeriesAnswer: (choice: SeriesChoice | null) =>
              updateBook(selected.id, choice ? joinSeries(choice) : notInSeries),
          })}
          onMerge={(otherId) => mergeBook(selected.id, otherId)}
          onRemove={() => {
            select(null)
            removeBook(selected.id)
          }}
          {...(selected.wish && {
            // "I bought it ›" on a wish: onto the shelf today, and the follow-up asks the rest (D-0074 §5)
            onBought: () => {
              updateBook(selected.id, boughtPatch())
              setBought(selected.id)
            },
          })}
          onClose={() => select(null)}
          onSheet={onSheet}
          headerPx={headerPx}
        />
      )}

      {selected && pickingCover && (
        <CoverPicker
          book={selected}
          onChange={(patch) => updateBook(selected.id, patch)}
          onClose={() => setPickingCover(false)}
        />
      )}

      {/* a wish she just bought: how she has it and what it cost, in a dialog she opened (D-0013) */}
      {bought && (
        <FollowUpDialog
          key={bought}
          book={allBooks.find((b) => b.id === bought) ?? null}
          onUpdate={updateBook}
          onClose={() => setBought(null)}
          // the wish row it was pressed on is gone, the book is on her shelf: focus goes
          // back to the open book's title (D-0074 §5)
          returnFocusId="book-panel-title"
        />
      )}

      {adding && (
        <AddBookDialog
          existing={allBooks}
          onAdd={(b) => {
            const added = addBook(b)
            // a wish added from a next-book offer: the offer goes (T-0134)
            if (b.wish && wishAdded.current) {
              wishAdded.current()
              wishAdded.current = null
            }
            return added
          }}
          onUpdate={updateBook}
          initialQuery={adding === 'wish' ? wishQuery : undefined}
          onClose={() => {
            setAdding(null)
            setWishQuery(undefined)
            wishAdded.current = null
          }}
          storytelLogin={storytel.login}
          onStorytelLogin={storytel.setLogin}
          initialTab={adding}
        />
      )}

      {notice && syncState.kind === 'idle' && (
        <div className={`toast ${notice.ok ? 'done' : 'error'}`} role="status" aria-live="polite">
          <span>{notice.text}</span>
          <button className="icon-btn" onClick={() => setNotice(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
      {syncState.kind !== 'idle' && (
        <div className={`toast ${syncState.kind}`} role="status" aria-live="polite">
          {syncState.kind === 'busy' ? (
            <span>
              {syncState.total
                ? `Adding new books ${syncState.done} / ${syncState.total}…`
                : 'Checking Storytel…'}
            </span>
          ) : (
            <>
              <span>{syncState.message}</span>
              {syncState.kind === 'error' && !storytel.login.saved && (
                <button
                  className="btn"
                  onClick={() => {
                    dismissSync()
                    setAdding('storytel')
                  }}
                >
                  Sign in
                </button>
              )}
              <button className="icon-btn" onClick={dismissSync} aria-label="Dismiss">
                ×
              </button>
            </>
          )}
        </div>
      )}
    </div>
    </CreaturesProvider>
  )
}

type View = 'shelf' | 'dashboard' | 'series' | 'stats' | 'challenges' | 'calendar' | 'creatures' | 'garden'

const VIEWS = [
  { view: 'shelf', icon: '📚', label: 'Bookshelf' },
  { view: 'dashboard', icon: '📊', label: 'Dashboard' },
  // every series with its covers (T-0132, D-0100); on a phone in More
  { view: 'series', icon: '🗂️', label: 'Series' },
  { view: 'stats', icon: '📈', label: 'Stats' },
  { view: 'challenges', icon: '🏆', label: 'Challenges' },
  { view: 'calendar', icon: '📅', label: 'Calendar' },
  { view: 'creatures', icon: '🐾', label: 'Creatures' },
  { view: 'garden', icon: '🌱', label: 'Garden' },
] as const

const FOCUS: ChallengeSection[] = ['goal', 'monthly', 'bingo', 'alphabet']

/** The header's height in CSS px, kept up to date as it changes (search chip, wrapping, rotating the phone). */
function useHeaderHeight() {
  const [px, setPx] = useState(0)
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!el) return
    const measure = () => setPx(Math.round(el.getBoundingClientRect().height))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [setEl, px] as const
}

/** The pages, always in view as tabs: one tap to switch. On a phone just the icons. */
function PageTabs({ view, onView }: { view: View; onView: (view: View) => void }) {
  return (
    <nav className="page-tabs" aria-label="Pages">
      {VIEWS.map((v) => (
        <button
          key={v.view}
          type="button"
          className={v.view === view ? 'page-tab active' : 'page-tab'}
          aria-current={v.view === view ? 'page' : undefined}
          aria-label={v.label}
          title={v.label}
          onClick={() => onView(v.view)}
        >
          <span aria-hidden>{v.icon}</span>
          <span className="page-tab-label">{v.label}</span>
        </button>
      ))}
    </nav>
  )
}

/**
 * The phone's page bar (T-0121): the four pages she opens every day in reach of her thumb, and
 * More for the rest. On a computer the tabs at the top stay; this bar is only shown on a phone.
 */
const BAR: readonly View[] = ['shelf', 'dashboard', 'calendar', 'challenges']
const MORE: readonly View[] = ['series', 'stats', 'creatures', 'garden']

function BottomBar({ view, onView, onBookshop }: { view: View; onView: (view: View) => void; onBookshop: () => void }) {
  const [more, setMore] = useState(false)
  const inMore = MORE.includes(view)
  useEffect(() => {
    if (!more) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [more])
  const go = (to: View) => {
    setMore(false)
    onView(to)
  }
  return (
    <>
      {more && <div className="bottom-more-backdrop" onClick={() => setMore(false)} />}
      <nav className="bottom-bar" aria-label="Pages">
        {more && (
          <div className="bottom-more" role="menu" aria-label="More pages">
            {VIEWS.filter((v) => MORE.includes(v.view)).map((v) => (
              <button key={v.view} type="button" role="menuitem" aria-current={v.view === view ? 'page' : undefined} onClick={() => go(v.view)}>
                <span aria-hidden>{v.icon}</span> {v.label}
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMore(false)
                onBookshop()
              }}
            >
              <span aria-hidden>🪙</span> Bookshop
            </button>
          </div>
        )}
        {BAR.map((id) => VIEWS.find((v) => v.view === id)!).map((v) => (
          <button
            key={v.view}
            type="button"
            className={v.view === view ? 'bottom-tab active' : 'bottom-tab'}
            aria-current={v.view === view ? 'page' : undefined}
            onClick={() => go(v.view)}
          >
            <span aria-hidden>{v.icon}</span>
            <span className="bottom-tab-label">{v.view === 'shelf' ? 'Shelf' : v.label}</span>
          </button>
        ))}
        <button
          type="button"
          className={inMore || more ? 'bottom-tab active' : 'bottom-tab'}
          aria-expanded={more}
          aria-haspopup="menu"
          onClick={() => setMore((m) => !m)}
        >
          <span aria-hidden>⋯</span>
          <span className="bottom-tab-label">More</span>
        </button>
      </nav>
    </>
  )
}

/** The ☰ menu: the shelf's tools on a phone (#88) and the reading reminder; the pages are tabs now. */
function ViewMenu({
  children,
}: {
  /** more in the menu, e.g. the shelf's tools on a phone (#88); `close` closes the menu */
  children?: false | ((close: () => void) => React.ReactNode)
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  // close when clicking anywhere else
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return (
    <details className="view-menu phone-menu" ref={menu}>
      <summary className="btn icon" aria-label="Menu" title="Menu">
        <span aria-hidden>☰</span>
      </summary>
      <nav className="view-menu-list" aria-label="More">
        {children && children(() => menu.current && (menu.current.open = false))}
        <ReminderToggle />
      </nav>
    </details>
  )
}

const SYNC_TEXT: Record<SyncStatus, string> = {
  local: 'Saved in this browser',
  loading: 'Loading your shelf…',
  saved: 'All changes saved',
  saving: 'Saving…',
  offline: troubleSentence('shelf-not-sent'),
  'too-big': troubleSentence('shelf-too-big'),
}

function AccountMenu({
  account,
  sync,
  onSignOut,
}: {
  account: Account
  sync: SyncStatus
  onSignOut: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const name = account.name || account.email
  return (
    <details className="account">
      <summary className="btn account-btn" aria-label={`Account: ${name}. ${SYNC_TEXT[sync]}`} title={SYNC_TEXT[sync]}>
        <span aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
        <span className={`sync-dot ${sync}`} aria-hidden />
      </summary>
      <div className="account-menu">
        <p>
          Signed in as <strong>{account.email}</strong>
        </p>
        <p className={`muted sync-text ${sync}`} role="status">
          {SYNC_TEXT[sync]}
        </p>
        <button
          className="btn small"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await onSignOut()
            } catch {
              setBusy(false)
            }
          }}
        >
          {busy ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </details>
  )
}
