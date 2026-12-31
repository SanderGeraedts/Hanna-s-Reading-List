import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClientOnly, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ZOOM_MAX, clampZoom } from '#/lib/sceneMath'
import type { FloorState } from '#/components/BookshelfScene'
const SintCorner = lazy(() => import('#/components/SintCorner').then((m) => ({ default: m.SintCorner })))
import { useCelebrationSettings } from '#/components/useCelebrations'
import { useMinuteClock } from '#/components/creatures/CreaturesContext'
import { sintOffset } from '#/lib/sinterklaasShoe'
import { withPepernoot } from '#/lib/sintStore'
import type { SintRecord } from '#/lib/sintStore'
import type { Concert } from '#/lib/concerts'
// T-0271: the 3D shelf (three.js) comes in a file of its own, so the page around it and the
// dashboard are up before it; until it arrives the stage shows the same "Building the shelf…"
const SafeBookshelf = lazy(() => import('#/components/SafeBookshelf').then((m) => ({ default: m.SafeBookshelf })))
import { useNarrow } from '#/components/common'
import { Dialog } from '#/components/Dialog'
import { PageBackContext } from '#/components/PageBack'
import { accentOf } from '#/lib/look'
import { tidyPopupHistory } from '#/lib/popups'
import { ShelfPanButtons } from '#/components/ShelfPanButtons'
import type { PanDirection, PanEdges } from '#/lib/shelfPan'
import { SHELF_CONTROLS_ATTR } from '#/lib/shelfPan'
const AddBookDialog = lazy(() => import('#/components/AddBookDialog').then((m) => ({ default: m.AddBookDialog })))
const BookPanel = lazy(() => import('#/components/BookPanel').then((m) => ({ default: m.BookPanel })))
import { openNextBookOn } from '#/components/bookPanelTab'
import { useBookFromLink } from '#/components/useBookFromLink'
import { CoverPicker } from '#/components/CoverPicker'
import type { SeriesChoice } from '#/lib/sleepSeries'
import { joinSeries, markSleepSeries, notInSeries, readingDay, seriesQuestions, sleepSeriesKeys } from '#/lib/sleepSeries'
import type { Face } from '#/components/BookPanel'
import { nearestTurn } from '#/lib/sceneMath'
import type { InspectTarget } from '#/components/BookMesh'
import { SORT_LABELS, inStatusOrder, localDay, statusByHand, statusPatch, timesRead, useLibrary } from '#/lib/library'
import { progressPatch } from '#/lib/readingLog'
import type { SortKey, SyncStatus } from '#/lib/library'
import { useSession } from '#/lib/session'
import type { Account } from '#/lib/session'
import { SignIn } from '#/components/SignIn'
import { detectSeries, seriesGroups } from '#/lib/series'
import { readNextChoices, somedayChoices } from '#/lib/readNext'
/**
 * The pages that are not the shelf come in files of their own (D-0080 §1), so
 * opening the app downloads the shelf and not Stats, the challenges, the
 * calendar, the garden and the den as well. The light ones are fetched quietly
 * once the shelf is up (`usePrefetchPages`); the two with their own 3D wait
 * until she taps them.
 */
const Dashboard = lazy(() => import('#/components/Dashboard').then((m) => ({ default: m.Dashboard })))
const BadgeToasts = lazy(() => import('#/components/NewBlocks').then((m) => ({ default: m.BadgeToasts })))
import { QuickUpdate } from '#/components/QuickUpdate'
import { SparkleLayer, puffDust, sparkle } from '#/components/Sparkles'
import { blowDustPatch, dustLevel, openedPatch } from '#/lib/dust'
import { addToUpNext, canUpNext, isUpNext, nextInSeries, upNextNeedsSwap } from '#/lib/upNext'
import { PILE_CAP, fullPileAddPatch, isSomeday, leaveUpNextPatch, pileFill, sleepMoveUpPatch, sleepShelfIds, somedayBooks, toPilePatch, toSomedayPatch } from '#/lib/someday'
import { PileMeter, SomedayToSleep } from '#/components/Someday'
import { usePileJoin } from '#/components/PileSwap'
import { againFromBookOne, startSleepPatch } from '#/lib/sleepNights'
import type { AddResult } from '#/lib/upNext'
import { UpNextSwap, saveOrder } from '#/components/UpNext'
import { ConfettiLayer } from '#/components/Confetti'
import { FinishParty, usePanelFinish } from '#/components/FinishParty'
import { useChallengeExtras } from '#/components/useChallengeExtras'
import { earnedBookends, seriesFinishedCount } from '#/lib/shelfLife'
import { shelfTreasures, treasurePlaces } from '#/lib/shelfTreasures'
import { kindOfKey, loadPlacements, lockedThings, onShelf as thingsOnShelf, ownedPlacements, ownedThings, placeThing, removeThing, savePlacements } from '#/lib/roomThings'
import type { Placements, ThingKind, ThingWhere } from '#/lib/roomThings'
import { deriveCreatures } from '#/lib/creatures/creature'
import { useOwnChallenges } from '#/components/OwnChallenges'
import { KeptDaysContext } from '#/components/KeptDaysContext'
import { HolidayContext, RepairedDaysContext } from '#/components/StreakContext'
import { repairedDaySet, streakDaySet } from '#/lib/repair'
import { streakCandle } from '#/lib/streakCandle'
import { readingStreak } from '#/lib/insights'
import { holidayOn } from '#/lib/holiday'
import { DogContextProvider, useDog, useDogState } from '#/components/dog/DogContext'
const DogSheet = lazy(() => import('#/components/dog/DogSheet').then((m) => ({ default: m.DogSheet })))
import { daysToKeep, keptDaySet } from '#/lib/keptDays'
import { PracticeContext } from '#/components/PracticeContext'
import type { PracticeState } from '#/components/PracticeContext'
import { SeatContext } from '#/components/SeatContext'
import type { SeatState } from '#/components/SeatContext'
import { pickSeat } from '#/lib/music/seat'
import { practiceDays, setPractised } from '#/lib/practice'
import { lemonTree } from '#/lib/lemonTree'
import { CalmSounds } from '#/components/music/CalmSounds'
import { wishlistTreats } from '#/lib/treats'
import { WishCard } from '#/components/WishCard'
import { BlindDateCard } from '#/components/BlindDateCard'
import { acceptPatch } from '#/lib/blindDate'
import { PileTournament } from '#/components/PileTournament'
import { useOpenedSeason, useRoom } from '#/components/useRoom'
import { isHere } from '#/lib/roomSeason'
import { turnsUntold } from '#/lib/roomTurns'
const RoomTurnsNote = lazy(() => import('#/components/RoomTurnsNote').then((m) => ({ default: m.RoomTurnsNote })))
const RoomPanel = lazy(() => import('#/components/RoomPanel').then((m) => ({ default: m.RoomPanel })))
import { useWeather } from '#/components/useWeather'
import { windowView } from '#/lib/weather'
import { ducksQuack, gardenMood } from '#/lib/garden/gardenSounds'
import { seriesPond } from '#/lib/garden/corner'
import { todaysWeather } from '#/lib/garden/gardenDay'
import { isNight as gardenNight, seasonOf as gardenSeason } from '#/lib/garden/seasons'
const NookPage = lazy(() => import('#/components/nook/NookPage').then((m) => ({ default: m.NookPage })))
const SweetShopPage = lazy(() => import('#/components/sweetshop/SweetShopPage').then((m) => ({ default: m.SweetShopPage })))
const MacaronsPage = lazy(() => import('#/components/macarons/MacaronsPage').then((m) => ({ default: m.MacaronsPage })))
const PassportPage = lazy(() => import('#/components/PassportPage').then((m) => ({ default: m.PassportPage })))
const AzPlanPage = lazy(() => import('#/components/AzPlanPage').then((m) => ({ default: m.AzPlanPage })))
const ChallengesPage = lazy(() => import('#/components/ChallengesPage').then((m) => ({ default: m.ChallengesPage })))
const SettingsPage = lazy(() => import('#/components/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
import { useOpenSettingsRequests } from '#/components/settings/openSettings'
import { isSettingsSection } from '#/lib/settingsSections'
import type { SettingsSection } from '#/lib/settingsSections'
import { SYNC_TEXT, SignOutButton, SignedInAs } from '#/components/AccountDetails'
const StatsPage = lazy(() => import('#/components/StatsPage').then((m) => ({ default: m.StatsPage })))
const CalendarPage = lazy(() => import('#/components/CalendarPage').then((m) => ({ default: m.CalendarPage })))
const CreaturesPage = lazy(() => import('#/components/CreaturesPage').then((m) => ({ default: m.CreaturesPage })))
const GardenPage = lazy(() => import('#/components/GardenPage').then((m) => ({ default: m.GardenPage })))
const DartsPage = lazy(() => import('#/components/darts/DartsPage').then((m) => ({ default: m.DartsPage })))
const NightPage = lazy(() => import('#/components/night/NightPage').then((m) => ({ default: m.NightPage })))
const VillagePage = lazy(() => import('#/components/VillagePage').then((m) => ({ default: m.VillagePage })))
const ValleyPage = lazy(() => import('#/components/ValleyPage').then((m) => ({ default: m.ValleyPage })))
const AquariumPage = lazy(() => import('#/components/AquariumPage').then((m) => ({ default: m.AquariumPage })))
const VegPatchPage = lazy(() => import('#/components/veg/VegPatchPage').then((m) => ({ default: m.VegPatchPage })))
const ChoiceTreePage = lazy(() => import('#/components/tree/ChoiceTreePage').then((m) => ({ default: m.ChoiceTreePage })))
const GamesPage = lazy(() => import('#/components/games/GamesPage').then((m) => ({ default: m.GamesPage })))
const PopupBookPage = lazy(() => import('#/components/popup/PopupBookPage').then((m) => ({ default: m.PopupBookPage })))
const LookBackPage = lazy(() => import('#/components/LookBackPage').then((m) => ({ default: m.LookBackPage })))
const AlbumsPage = lazy(() => import('#/components/albums/AlbumsPage').then((m) => ({ default: m.AlbumsPage })))
const OrchestraPage = lazy(() => import('#/components/music/OrchestraPage').then((m) => ({ default: m.OrchestraPage })))
import { CreaturesProvider, useCreaturesValue } from '#/components/creatures/CreaturesContext'
import { useFactMark } from '#/components/useFactMark'
import { PageWhileLoading, ShelfWhileLoading, usePrefetchPages } from '#/components/PageWhileLoading'
import { useCookieMark } from '#/components/useCookieMark'
import { canKeepApp, keepAppOnThisDevice } from '#/lib/offline'
import { troubleFromSync, troubleSentence } from '#/lib/trouble'
import { askText, keepWishEvent, keptWishes, wishToAsk } from '#/lib/wishFulfilled'
import { useShelfPet } from '#/components/creatures/useShelfPet'
import { WorldAnswerContext, useWorldAnswer } from '#/components/useWorldAnswer'
import { BottomBar, HubTabs, PageTabs, openBookshop } from '#/components/PageTabs'
import { openHub, rememberSub } from '#/lib/pageTabs'
import { requestDartsMore } from '#/components/darts/moreRequest'
import { useSwipePages } from '#/components/useSwipePages'
import type { View } from '#/components/PageTabs'
import { shelfLine } from '#/lib/shelfHeader'
import { MissingDetails } from '#/components/MissingDetails'
const SeriesPage = lazy(() => import('#/components/SeriesPage').then((m) => ({ default: m.SeriesPage })))
const AboutMePage = lazy(() => import('#/components/AboutMePage').then((m) => ({ default: m.AboutMePage })))
const AuthorsPage = lazy(() => import('#/components/AuthorsPage').then((m) => ({ default: m.AuthorsPage })))
import { authorNameKey } from '#/lib/authors'
import { setSlow, slowOn } from '#/lib/slowBooksStore'
import { MissingWalk, openForWalk } from '#/components/MissingWalk'
import { isCategory, ownedDecor } from '#/lib/creatures/shop'
import type { ShopCategory } from '#/lib/creatures/shop'
import type { ChallengeSection } from '#/components/ChallengesPage'
import { pagePlanYear } from '#/lib/azPlan'
import { useStorytelSync } from '#/lib/useStorytelSync'
import { lastAutoSync, markAutoSync, shouldAutoSync } from '#/lib/storytelAutoSync'
import type { Tab } from '#/components/AddBookDialog'
import { SearchBox } from '#/components/SearchBox'
import { pickFromSearch } from '#/lib/searchGlide'
import { rememberRecent } from '#/lib/recentBooks'
import { genreSuggestions } from '#/lib/genres'
import { useBookDetails } from '#/lib/useBookDetails'
import type { Book } from '#/lib/library'
import { NO_GENRE, reorderShown } from '#/lib/genreFilter'
import { START_VIEW, applyView, byLastListened, cleanFilters, digitalView, filterOptions, passesFilters, viewSummary } from '#/lib/shelfFilter'
import { partLabel, partMove, partSign, splitToRead, tournamentKinds } from '#/lib/toRead'
import type { ToReadPart } from '#/lib/toRead'
import type { ToReadShelf } from '#/components/BookshelfScene'
import { ensureSdMonth, guestId } from '#/lib/somedayMonth'
import type { ShelfView } from '#/lib/shelfFilter'
import { PILE_ORDERS, isPileOrder, sortPile } from '#/lib/pileOrder'
import { usePileOrder } from '#/components/usePileOrder'
import { SOMEDAY_ORDERS, isSomedayOrder, sortSomeday } from '#/lib/somedayDreams'
import { SomedayCorner, useSomedayOrder } from '#/components/SomedayDreams'
import { ShelfBar } from '#/components/ShelfBar'
import { boughtPatch, boughtText, boughtThisMonth, shelfBooks, wishBooks, wishCountText } from '#/lib/wishlist'
import { posePatch } from '#/lib/pose'
import type { BookPose } from '#/lib/pose'
import { FollowUpDialog } from '#/components/FollowUpDialog'
import { useDartsFrom } from '#/components/darts/useDarts'
import { useEntries } from '#/components/darts/useEntries'
import { DartsLookOn } from '#/components/darts/lookContext'
import { TrophyCard } from '#/components/darts/TrophyCard'
import { useOpenAlbumRequests } from '#/components/albums/openAlbum'
import { isValleyPart, keptYear } from '#/lib/valley'
import { isAlbumId } from '#/lib/albums'
import { isGameId } from '#/lib/games'
import { noteSuggestion } from '#/lib/villagers'
import { treeGifts, vegBonus } from '#/lib/tree/choiceTree'
import type { GameId, GamesState } from '#/lib/games'
import { readingDays } from '#/lib/keptDays'
import type { AlbumId } from '#/lib/albums'
import { dartsLookOn, lookNote } from '#/lib/darts/look'
import { dartsDays, nickOf, opponentOf } from '#/lib/darts/store'
import { dartboard } from '#/lib/darts/board'
import { cabinetTrophies, perfectBoardTrophies, dartsRecord, nookTrophyNames, shelfInfo } from '#/lib/darts/part2'
import { solvedCount } from '#/lib/darts/puzzleStats'
import { setCheckoutSink, showCheckout } from '#/lib/darts/checkoutLive'
import { season } from '#/lib/darts/season'
import { dartsNightRoom } from '#/lib/darts/nights'
import { dartsDayRoomOn, dartsDaySign } from '#/lib/darts/dartsDayRoom'
import { CROWD_SIGNS, FINAL_SIGN, cheerSign, worldsFinal } from '#/lib/darts/worldsFinal'
import { worldsPreview } from '#/lib/devPreview'
import { DEFAULT_NICK } from '#/lib/darts/store'
import { tournamentRunning, seasonRecord, tournamentTrophies } from '#/lib/darts/tournamentRewards'
import { bracketOf, bracketsOn, bracketTrophies, picksForTomorrow, tidyPredict, winnersToEnter } from '#/lib/darts/predict'
import { decodeWindows } from '#/lib/darts/tournaments'
import { usePredict, usePredictSync } from '#/components/darts/predict/usePredict'
import { useGamesRoom, useGamesRoomSync } from '#/components/games/useGamesRoom'
import { openedIn, useWalledGarden } from '#/components/games/useWalledGarden'
const BracketPage = lazy(() => import('#/components/darts/predict/BracketPage').then((m) => ({ default: m.BracketPage })))
const TourPcPage = lazy(() => import('#/components/darts/predict/TourPcPage').then((m) => ({ default: m.TourPcPage })))
import { PC } from '#/lib/darts/tour'
import { christmasDays, christmasRoom } from '#/lib/christmas'
import { allShelfTreasures, arrangeShelf, celebrationTreasures } from '#/lib/shelfArrange'
import { clearArrangement, placeTreasure, treasureToCollection } from '#/lib/arrangeStore'
import type { Arrangement } from '#/lib/arrangeStore'
import { ArrangeTreasures } from '#/components/ArrangeTreasures'
import type { CabinetTrophy } from '#/lib/darts/part2'
import { chosenFlight } from '#/lib/darts/rewards'
import { setDartsShelfInfo } from '#/lib/darts/arrange'
import { sleepReadIds } from '#/lib/sleepSeries'
import { deviceStorage } from '#/lib/deviceStorage'
import { PodcastSheet } from '#/components/podcasts/PodcastSheet'
import { NewYearFireworks } from '#/components/NewYearFireworks'
const YearStory = lazy(() => import('#/components/YearStory').then((m) => ({ default: m.YearStory })))
const ShelfReplayDialog = lazy(() => import('#/components/ShelfReplay').then((m) => ({ default: m.ShelfReplayDialog })))
import { FIRST_REPLAY_YEAR, yearStarted } from '#/lib/replay'
import { withPodcasts } from '#/lib/podcasts/sheet'
import type { PodcastsChange } from '#/lib/podcasts/sheet'
import { hasNew } from '#/lib/podcasts/store'
import { episodesOf, useFeeds } from '#/lib/podcasts/useFeeds'

/** Her dog's sheet (T-0155), its file fetched only once the panel opens (T-0271). */
function DogSheetWhenOpen() {
  const dog = useDog()
  if (!dog?.panel) return null
  return (
    <Suspense fallback={null}>
      <DogSheet />
    </Suspense>
  )
}

export const Route = createFileRoute('/')({
  component: Home,
  // ?view=dashboard opens the dashboard (#59), ?view=challenges the Challenges page, so the
  // back button returns to the shelf; &focus= scrolls to one challenge ("Open ›")
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    view?: 'dashboard' | 'series' | 'stats' | 'challenges' | 'calendar' | 'creatures' | 'garden' | 'village' | 'aquarium' | 'veg' | 'tree' | 'night' | 'darts' | 'albums' | 'games' | 'bracket' | 'popup' | 'lookback' | 'valley' | 'azplan' | 'nook' | 'passport' | 'authors' | 'about' | 'sweets' | 'macarons' | 'settings'
    section?: SettingsSection
    game?: GameId
    year?: number
    focus?: ChallengeSection
    album?: AlbumId
    month?: string
    day?: string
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
      search.view === 'garden' ||
      search.view === 'valley' ||
      search.view === 'village' ||
      search.view === 'aquarium' ||
      search.view === 'veg' ||
      search.view === 'tree' ||
      search.view === 'night' ||
      search.view === 'darts' ||
      search.view === 'albums' ||
      search.view === 'games' ||
      // the 🔮 prediction bracket (T-0170), a tab at the top of Darts (T-0235)
      search.view === 'bracket' ||
      // the Pop-up book (T-0237): a page of My year › Look back since T-0273, old links still open it
      search.view === 'popup' ||
      // 🎞️ Look back, a tab of My year (T-0273)
      search.view === 'lookback' ||
      // the title A–Z plan (T-0248), from 📝 Plan on Challenges; &year= is the year it plans
      search.view === 'azplan' ||
      // the 🛋️ Reading nook (T-0254)
      search.view === 'nook' ||
      // 🛂 the reading passport (T-0255)
      search.view === 'passport' ||
      // ✍️ Authors (T-0260)
      search.view === 'authors' ||
      // 🪞 About me (T-0294)
      search.view === 'about' ||
      // 🍭 the Sweet shop (T-0265)
      search.view === 'sweets' ||
      // 🧁 the Macarons page (T-0266)
      search.view === 'macarons' ||
      // ⚙️ Settings (T-0274); &section=darts opens it at that card
      search.view === 'settings'
        ? search.view
        : // ?view=orchestra (its own page, folded into Night on 17 Dec 2026, T-0234) opens Night
          search.view === 'orchestra'
          ? 'night'
          : // ?view=tidy (Tidy up's own page, taken out on 5 Dec 2026, T-0166) opens the playroom
          search.view === 'tidy'
          ? 'games'
          : undefined
    const game = isGameId(search.game) ? search.game : undefined
    const focus = FOCUS.find((f) => f === search.focus)
    // &month=2026-11 opens the Calendar page at that month
    const month = typeof search.month === 'string' && /^\d{4}-\d{2}$/.test(search.month) ? search.month : undefined
    // &day=2026-03-03 opens the Calendar page on that day, picked (a gold stone in the garden, T-0135)
    const day = typeof search.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(search.day) ? search.day : undefined
    // &step=choose opens the Creatures tab at "Choose your first creature" (a Hatch button, T-0029);
    // &step=hatch hatches the oldest milestone egg, &step=duplicate opens a duplicate's choice (T-0030)
    const step = search.step === 'choose' || search.step === 'hatch' || search.step === 'duplicate' ? search.step : undefined
    // &shop=outfits opens the Creatures tab's Shop view at that category (T-0031); none: the Den view
    const shop = isCategory(search.shop) ? search.shop : undefined
    // ?book=<id> opens that book on the shelf (the reminder's link, T-0133); taken off once used
    const book = typeof search.book === 'string' && search.book ? search.book : undefined
    const planYear = Number(search.year)
    const planYearOk = Number.isInteger(planYear) && planYear >= 2000 && planYear <= 2100
    return {
      ...(view && { view }),
      ...(!view && book && { book }),
      ...(view === 'challenges' && focus && { focus }),
      ...(view === 'calendar' && month && { month }),
      ...(view === 'calendar' && day && { day }),
      ...(view === 'azplan' && planYearOk && { year: planYear }),
      ...(view === 'creatures' && step && { step }),
      ...(view === 'creatures' && shop && { shop }),
      // &album=stars opens the Albums page at that album (an "In your albums →" link, 5 Dec 2026)
      ...(view === 'albums' && isAlbumId(search.album) && { album: search.album }),
      // &game=garden opens that game of 🎲 Games (Hanna, 5 Dec 2026)
      ...(view === 'games' && game && { game }),
      ...(view === 'settings' && isSettingsSection(search.section) && { section: search.section }),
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
  // on a computer the bookcase switch and Filters sit in the toolbar's own row (Hanna, 1 Dec:
  // a bigger bookcase); on a phone they keep their row under it
  const narrow = useNarrow()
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
  // Little rewards (T-0139): the wishlist books her reading has earned and she hasn't bought yet
  const [, , dartsNotSent, treatExtras, saveExtras, extrasDeviceOnly, keepDays, updateExtras, extrasHeard, extrasKnown] = useOwnChallenges(account?.id ?? null)
  // the Someday book of the month (T-0198): drawn the first time the app runs in a month, once her
  // books and her saved extras are in (so it is the same book on every device); older months fold
  // into their star
  const sdToday = localDay()
  useEffect(() => {
    if (!loaded || !extrasHeard || books.length === 0) return
    if (!ensureSdMonth(treatExtras.sdMonth, books, sdToday)) return
    updateExtras((now) => {
      const next = ensureSdMonth(now.sdMonth, books, sdToday)
      return next ? { ...now, sdMonth: next } : now
    })
    // updateExtras is a new function every render; the rest says when to look again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, extrasHeard, books, treatExtras.sdMonth, sdToday])
  /** the month's book while it is still on Someday: a free guest on the To read bookcase */
  const sdGuest = useMemo(() => guestId(treatExtras.sdMonth, books, sdToday), [treatExtras.sdMonth, books, sdToday])
  // Skip days: days she repaired keep every streak going (never pages, colour or rewards)
  const repairedDays = useMemo(() => repairedDaySet(treatExtras.repaired), [treatExtras.repaired])
  // darts (T-0150, T-0151): the 501 timeline for the room, the darts look and Arrange by darts
  const dartsState = useDartsFrom({ accountId: account?.id ?? null, signedIn: !!account?.id, notSent: dartsNotSent, extras: treatExtras, saveExtras }, books)
  const dartsGame = dartsState.game
  // ?demo=1 on the dev server only (T-0153): fills this browser's signed-out shelf with a demo
  // shelf and reloads. A production build drops this whole branch, and the demo with it.
  useEffect(() => {
    if (import.meta.env.DEV)
      void import('#/lib/devDemoLoader').then(async (m) => {
        const storage = deviceStorage()
        if (!storage) return
        const reload = (q: string) => window.location.replace(window.location.pathname + q)
        if (await m.applyPreviewIfAsked({ dev: import.meta.env.DEV, search: window.location.search, storage, reload })) return
        await m.loadDemoIfAsked({ dev: import.meta.env.DEV, search: window.location.search, storage, today: localDay(), reload })
      })
  }, [])
  // the darts look's clock: December darts days turn it on at 14:00 (D-0119 §3)
  const [dartsNow, setDartsNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setDartsNow(new Date()), 5 * 60_000)
    return () => window.clearInterval(t)
  }, [])
  const dartsDaySet = useMemo(() => dartsDays(dartsState.darts), [dartsState.darts])
  // tournaments from her darts calendar (T-0152): winner flights, cabinet shapes, the look's automatic start
  const [dartsEntries] = useEntries()
  const dartsSeason = useMemo(
    () => (dartsGame ? season(books, dartsState.darts, dartsState.today, [], dartsEntries, repairedDays, dartsState.dog, dartsState.podcast) : null),
    [dartsGame, books, dartsState.darts, dartsState.today, dartsEntries, repairedDays, dartsState.dog, dartsState.podcast],
  )
  // the Worlds final's big night: the crowd's signs in the room while she plays in the final
  const worldsNight = useMemo(() => {
    const worked = dartsSeason ? worldsFinal(dartsSeason.tournaments, dartsState.today) : null
    const wf = import.meta.env.DEV ? worldsPreview(worked, dartsState.today) : worked
    return wf?.bigNight ? [...CROWD_SIGNS.slice(0, 2), cheerSign(dartsState.darts.n || DEFAULT_NICK), ...CROWD_SIGNS.slice(2)] : null
  }, [dartsSeason, dartsState.today, dartsState.darts.n])
  const dartsTournament = tournamentRunning(dartsState.darts, dartsState.today)
  // prediction brackets around real tournaments (T-0170, D-0136): on this device, and on the server once it keeps them
  const [predict, setPredict] = usePredict()
  usePredictSync(account?.id ?? null)
  const dartsWindows = useMemo(() => decodeWindows(dartsState.darts.t), [dartsState.darts.t])
  // one bracket tab at most; when windows overlap the others are reached from "Also on" on its page (T-0218)
  const bracketsToday = useMemo(() => bracketsOn(predict, dartsWindows, dartsState.today), [predict, dartsWindows, dartsState.today])
  const [bracketPick, setBracketPick] = useState<string | null>(null)
  const bracketWindow = bracketsToday.find((w) => w.id === bracketPick) ?? bracketsToday[0] ?? null
  const dartsNick = nickOf(dartsState.darts)
  // a bracket whose window has passed is archived (its last 16 and the score line)
  useEffect(() => {
    const tidy = tidyPredict(predict, dartsWindows, dartsState.today, dartsNick)
    if (tidy !== predict) setPredict(tidy)
  }, [predict, dartsWindows, dartsState.today, dartsNick, setPredict])
  // a cup for each bracket she won or shared; the same list while that doesn't change, so a pick doesn't redraw the room
  const bracketCupsKey = JSON.stringify(bracketTrophies(predict, dartsNick))
  const bracketCups = useMemo(() => JSON.parse(bracketCupsKey) as CabinetTrophy[], [bracketCupsKey])
  // ?bracket=demo on the dev server only: a filled-in example bracket on this browser, until ?bracket=off
  useEffect(() => {
    if (import.meta.env.DEV)
      void import('#/lib/darts/predictDemo').then((m) => {
        const storage = deviceStorage()
        if (storage) m.applyBracketDemo(window.location, storage, localDay())
      })
  }, [])
  const dartsMore = useMemo(() => {
    if (!dartsGame) {
      setDartsShelfInfo(null)
      return null
    }
    const record = { ...dartsRecord(dartsGame), ...(dartsSeason ? seasonRecord(dartsSeason, dartsState.today) : { tournamentWins: [] }), puzzlesSolved: solvedCount() }
    const board = dartboard(books, Number(dartsState.today.slice(0, 4)), dartsState.darts.b, sleepReadIds(books), dartsState.today)
    // a Perfect board cup for each board of the year she filled (Hanna, 29 November)
    // and a cup for each prediction bracket she won or shared (T-0170)
    const trophies = [...perfectBoardTrophies(board), ...tournamentTrophies(dartsSeason?.tournaments ?? []), ...bracketCups, ...cabinetTrophies(dartsGame)]
    // set before the shelf sorts by darts, so the groups are there when it does
    setDartsShelfInfo(shelfInfo(dartsGame, dartsState.byDay, books, dartsState.darts.k))
    return {
      flight: chosenFlight(dartsState.darts.f, record),
      trophies,
      nook: nookTrophyNames(dartsGame),
      board,
    }
  }, [dartsGame, dartsState.byDay, dartsState.darts, dartsState.today, books, dartsSeason, bracketCups])
  // the lit scoreboard in the room every day after the kick-off (Hanna, 3 December); the oche mat on a darts night from 18:00 (T-0152 Design §4)
  const dartsNight = useMemo(
    () => {
      const night = dartsNightRoom(dartsGame, dartsDaySet, dartsNow, { nick: nickOf(dartsState.darts), worm: opponentOf(dartsState.darts) })
      // the genre of the night on the lit scoreboard (Hanna, 29 November)
      const genre = dartsSeason?.genres.get(dartsState.today)
      return night && genre ? { ...night, genre } : night
    },
    [dartsGame, dartsDaySet, dartsNow, dartsState.darts, dartsSeason, dartsState.today],
  )
  const [dartsTrophy, setDartsTrophy] = useState<CabinetTrophy | null | undefined>(undefined)
  const treatBooks = useMemo(() => wishlistTreats(books, treatExtras).waiting, [books, treatExtras])
  // Kept days (T-0143, D-0110): a removed book's reading days keep counting everywhere
  const keptDays = useMemo(() => keptDaySet(treatExtras.keptDays), [treatExtras.keptDays])
  // Holiday mode: on from its first day to its last by itself, unless she ended it early
  const holidayToday = localDay()
  const holidayState = useMemo(() => ({ holiday: treatExtras.holiday, on: holidayOn(treatExtras.holiday, holidayToday) }), [treatExtras.holiday, holidayToday])
  // her dog (T-0154): with Dog as her companion she does the shelf pet's jobs and the pet steps back (D-0121 §6)
  // on her darts days she wears the darts bandana and sits by the oche; she spins for each match win (3 December 2026)
  const dogDartsWins = useMemo(() => (dartsGame ? dartsGame.matches.filter((m) => m.winner === 'her').length : null), [dartsGame])
  const dog = useDogState({
    books,
    extras: treatExtras,
    saveExtras,
    signedIn: !!account?.id,
    ready: loaded,
    kept: keptDays,
    dartsDay: !!dartsState.darts.k && dartsDaySet.has(dartsState.today),
    dartsWins: dogDartsWins,
  })
  // Music practice (T-0156, D-0125): a tick changes only today's bit, on the extras as they are now
  const practiceDaySet = useMemo(() => practiceDays(treatExtras.practice), [treatExtras.practice])
  const updateExtrasRef = useRef(updateExtras)
  updateExtrasRef.current = updateExtras
  const practice = useMemo<PracticeState>(
    () => ({
      days: practiceDaySet,
      tick: (on) => updateExtrasRef.current((now) => ({ ...now, practice: setPractised(now.practice, localDay(), on) })),
      ready: loaded,
    }),
    [practiceDaySet, loaded],
  )
  // Her seat in the orchestra (T-0281, D-0150): a pick changes only this year, on the extras as they are now
  const signedIn = !!account?.id
  const seat = useMemo<SeatState>(
    () => ({
      seat: treatExtras.seat,
      pick: (instrument) =>
        updateExtrasRef.current((now) => {
          const { seat: was, ...rest } = now
          const next = pickSeat(was, Number(localDay().slice(0, 4)), instrument)
          return next ? { ...rest, seat: next } : rest
        }),
      ready: loaded && extrasKnown === 'yes',
      everywhere: signedIn && !extrasDeviceOnly,
    }),
    [treatExtras.seat, loaded, extrasKnown, signedIn, extrasDeviceOnly],
  )
  // The checkout puzzle (3 Dec 2026): its record rides in the extras, so every device shows the same
  useEffect(() => {
    showCheckout(treatExtras.checkout)
  }, [treatExtras.checkout])
  useEffect(() => {
    setCheckoutSink((change) => updateExtrasRef.current((now) => ({ ...now, checkout: change(now.checkout) })))
    return () => setCheckoutSink(null)
  }, [])
  // her Sinterklaas weeks (Hanna, 5 December 2026): shoe evenings, pepernoten and the surprise book
  // ride in the extras too, changed on the extras as they are now, so every device agrees
  // her real concerts (5 Dec 2026): changed on the extras as they are now, so every device agrees
  const concertsChange = useCallback((change: (list: Concert[] | undefined) => Concert[] | undefined) =>
    updateExtrasRef.current((now) => {
      const next = { ...now }
      const list = change(now.concerts)
      if (list?.length) next.concerts = list
      else delete next.concerts
      return next
    }), [])
  // her podcasts (5 Dec 2026): changed on the extras as they are now; the shelf gets a tape each
  const podcastsChange = useCallback<PodcastsChange>((change, earn) => updateExtrasRef.current((now) => withPodcasts(now, change, earn)), [])
  const podcastFeeds = useFeeds(treatExtras.podcasts)
  const podcastGlow = (treatExtras.podcasts ?? []).some((p) => hasNew(p, episodesOf(podcastFeeds, p)))
  const podcastTapes = JSON.stringify((treatExtras.podcasts ?? []).map((p) => ({ id: p.i, name: p.n })))
  const podcastScene = useMemo(() => {
    const tapes = JSON.parse(podcastTapes) as Array<{ id: string; name: string }>
    return tapes.length ? { tapes, glow: podcastGlow } : null
  }, [podcastTapes, podcastGlow])
  // Bookbinding and Book post in the `games` field once the server keeps it (T-0171, D-0136): 30 each,
  // their old copies in the extras moved over; without the field they stay in the extras, 12 each
  const gamesRoom = useGamesRoom(account?.id ?? null)
  const roomRef = useRef(gamesRoom)
  roomRef.current = gamesRoom
  const treatExtrasRef = useRef(treatExtras)
  treatExtrasRef.current = treatExtras
  useGamesRoomSync(account?.id ?? null, treatExtras, updateExtras)
  // the walled garden with areas (T-0301, D-0173), in the same field under a key of its own; the old `garden` is only read
  const walled = useWalledGarden(account?.id ?? null, treatExtras.garden, extrasHeard, extrasKnown !== 'waiting')
  // her games (Hanna, 5 Dec 2026): the walled garden and packed months, saved with her shelf
  const gamesChange = useCallback(
    (change: (now: GamesState) => GamesState) => {
      if (roomRef.current.kept) {
        // Bookbinding and Book post change in the room; the extras only for the garden and Packing
        const ex = treatExtrasRef.current
        let touched = false
        roomRef.current.change((r) => {
          const was: GamesState = { garden: ex.garden, pack: ex.pack, ...r }
          const games = change(was)
          touched = games.garden !== was.garden || games.pack !== was.pack
          // the room's other keys (match levels, Bookish Battles) stay as they are
          return { ...(r.lv && { lv: r.lv }), ...(r.bb && { bb: r.bb }), ...(games.bind && { bind: games.bind }), ...(games.post && { post: games.post }) }
        })
        if (!touched) return
        updateExtrasRef.current((now) => {
          const games = change({ garden: now.garden, pack: now.pack, ...roomRef.current.read() })
          const next = { ...now }
          delete next.garden
          delete next.pack
          return { ...next, ...(games.garden && { garden: games.garden }), ...(games.pack && { pack: games.pack }) }
        })
        return
      }
      updateExtrasRef.current((now) => {
        const was: GamesState = { garden: now.garden, pack: now.pack, bind: now.bind }
        if (now.post) was.post = now.post // Book post (Hanna, T-0168)
        const games = change(was)
        const next = { ...now }
        for (const k of ['garden', 'pack', 'bind', 'post'] as const) delete next[k]
        return { ...next, ...(games.garden && { garden: games.garden }), ...(games.pack && { pack: games.pack }), ...(games.bind && { bind: games.bind }), ...(games.post && { post: games.post }) }
      })
    },
    [],
  )
  const gameBind = gamesRoom.kept ? gamesRoom.bind : treatExtras.bind
  const gamePost = gamesRoom.kept ? gamesRoom.post : treatExtras.post
  const games = useMemo<GamesState>(
    () => ({ garden: treatExtras.garden, pack: treatExtras.pack, bind: gameBind, ...(gamePost && { post: gamePost }) }),
    [treatExtras.garden, treatExtras.pack, gameBind, gamePost],
  )
  const gameDays = useMemo(() => readingDays(books, keptDays), [books, keptDays])
  const sintChange = useCallback((change: (rec: SintRecord | undefined) => SintRecord) => updateExtrasRef.current((now) => ({ ...now, sint: change(now.sint) })), [])
  const sintScene = useMemo(
    () => ({
      rec: treatExtras.sint,
      onCollect: (day: string, i: number) => {
        const o = sintOffset(day)
        if (o !== null) sintChange((r) => withPepernoot(r, Number(day.slice(0, 4)), o, i))
      },
    }),
    [treatExtras.sint, sintChange],
  )
  const sintSettings = useCelebrationSettings()
  const sintClock = useMinuteClock()
  /** removes a book; first its days that no book left on the shelf covers become kept days */
  const removeKeepingDays = (id: string) => {
    const gone = books.find((b) => b.id === id)
    if (gone) keepDays(daysToKeep(gone, books.filter((b) => b.id !== id)))
    removeBook(id)
  }
  /** the wish she just bought, while the follow-up asks how she has it (T-0072) */
  const [bought, setBought] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  /** ✍️ Authors (T-0260): the author whose page shows (their name key), kept in memory only; null is the list */
  const [authorPage, setAuthorPage] = useState<string | null>(null)
  // the 3D shelf: zoomed in (1 is the whole case) and what a search lights up
  const [zoom, setZoom] = useState(1)
  // zoomed in: whether the shelf can move sideways and is at an end; the ‹ › buttons move it (T-0025)
  const [pan, setPan] = useState<PanEdges | null>(null)
  const panControl = useRef<((direction: PanDirection) => void) | null>(null)
  const panStep = useCallback((direction: PanDirection) => panControl.current?.(direction), [])
  // the 🐾 button on an upright phone (T-0154 review): to her basket on the floor and back
  const floorControl = useRef<((to: 'floor' | 'books') => void) | null>(null)
  const [floor, setFloor] = useState<FloorState>({ portrait: false, scrolls: false, atFloor: false })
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
  // Storytel syncs by itself (Hanna, 3 Dec): on opening and when she comes back after 15+ minutes,
  // exactly like pressing the sync button; a few seconds after opening, so the shelf has loaded first
  const refreshRef = useRef(refreshAll)
  refreshRef.current = refreshAll
  const busyRef = useRef(busy)
  busyRef.current = busy
  useEffect(() => {
    if (!storytel.login.saved) return
    const tryNow = () => {
      if (document.hidden) return
      const now = Date.now()
      if (!shouldAutoSync({ saved: true, busy: busyRef.current, last: lastAutoSync(), now, online: navigator.onLine !== false })) return
      markAutoSync(now)
      void refreshRef.current()
    }
    const first = setTimeout(tryNow, 4000)
    document.addEventListener('visibilitychange', tryNow)
    return () => {
      clearTimeout(first)
      document.removeEventListener('visibilitychange', tryNow)
    }
  }, [storytel.login.saved])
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
  // Recent books in the search (to-do item 6): each book whose panel opens, kept on this device
  const selectedReal = selected?.id ?? null
  useEffect(() => {
    if (selectedReal) rememberRecent(selectedReal)
  }, [selectedReal])
  // dust (dust.ts): taking out a dusty book blows the dust off with a puff; opening one that
  // waited a while starts its dust clock again. Once per time she takes it out.
  const dustDone = useRef<string | null>(null)
  useEffect(() => {
    if (!selected) {
      dustDone.current = null
      return
    }
    if (dustDone.current === selected.id) return
    dustDone.current = selected.id
    if (dustLevel(selected) > 0) {
      updateBook(selected.id, blowDustPatch(selected))
      puffDust()
      return
    }
    const opened = openedPatch(selected)
    if (opened) updateBook(selected.id, opened)
  }, [selected, updateBook])
  // Up next (upNext.ts): wherever she finishes a series book (the panel, the dashboard, the quick
  // update), the next one on her pile joins Up next; when it is full she picks which one goes
  const statusWas = useRef<Map<string, string> | null>(null)
  useEffect(() => {
    const before = statusWas.current
    statusWas.current = new Map(books.map((b) => [b.id, b.status]))
    if (!before) return
    for (const b of books) {
      const was = before.get(b.id)
      if (b.status !== 'read' || was === undefined || was === 'read') continue
      const next = nextInSeries(books, b)
      if (!next) continue
      // a sleep series: the next book moves up to the sleep shelf by itself, and
      // stays off the pile and Up next (Hanna, 3 December 2026)
      const sleep = sleepShelfIds(books)
      if (sleep.has(next.id)) {
        const up = sleepMoveUpPatch(next, sleep)
        if (up) updateBook(next.id, up)
        continue
      }
      // the next book of the series on Someday moves to the pile by itself (D-0133); it follows a
      // finish, so it is never asked about the cap (D-0138)
      if (isSomeday(next)) updateBook(next.id, toPilePatch())
      if (isUpNext(next)) continue
      const add = addToUpNext(books, next)
      if (add.over > 0) setUpNextSwap(add)
      else saveOrder(books, add.order, updateBook)
      break
    }
  }, [books, updateBook])
  // Up next (upNext.ts): adding a book, and when the queue is full, she picks which one goes
  const [upNextSwap, setUpNextSwap] = useState<AddResult | null>(null)
  // joining the pile minds the cap of 15: when it is full she picks which book makes room (D-0138)
  const pileJoin = usePileJoin(books, updateBook)
  const addUpNextRef = useRef<(book: Book, top?: boolean) => void>(() => {})
  const addUpNext = useCallback(
    (book: Book, top = false) => {
      const add = addToUpNext(books, book, top)
      // a Someday book joins the pile with it: on a full pile the swap question asks first, then it is added
      const swapFor = upNextNeedsSwap(books, add)
      if (swapFor) return pileJoin.ask(swapFor, () => addUpNextRef.current(book, top))
      if (add.over > 0) setUpNextSwap(add)
      else saveOrder(books, add.order, updateBook)
    },
    [books, updateBook, pileJoin.ask],
  )
  addUpNextRef.current = addUpNext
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
  // "Again from book 1" for a sleep series she has heard all of (Hanna, 3 December 2026)
  const againBook = useMemo(() => (selected ? againFromBookOne(books, selected) : null), [books, selected])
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
  // Someday is a part of To read now (T-0259): a view on Someday opens To read at that part
  const shelfView = useMemo<ShelfView>(
    () => ({ bookcase: rawShelfView.bookcase === 'someday' ? 'want' : rawShelfView.bookcase, filters: cleanFilters(rawShelfView.filters, filterChoices) }),
    [rawShelfView, filterChoices],
  )
  const toReadFocus: ToReadPart | undefined = rawShelfView.bookcase === 'someday' ? 'someday' : undefined
  /**
   * What the shelf draws. The whole library goes in and `inBookcase` narrows it, which is
   * how the Wishlist bookcase gets her wishes and the other four never see one (D-0074 §2-3).
   * Everything that counts, suggests or draws anything else still gets `books`, her shelf.
   */
  // the To read bookcase sorted shortest, longest, waiting longest or in series order (Hanna, 3
  // December 2026): a way of looking kept on this device, the shelf's own order stays as it is
  const [pileOrder, setPileOrder] = usePileOrder()
  // the Someday bookcase has six orders of its own, kept apart from the pile's (T-0192)
  const [somedayOrder, setSomedayOrder] = useSomedayOrder()
  const toReadCase = shelfView.bookcase === 'want'
  // the To read bookcase in three parts (T-0259): the pile, the sleep reads that wait, Someday;
  // each part sorts on its own (the pile's and Someday's orders), the sleep reads last listened first
  const toReadSplit = useMemo(() => {
    if (!toReadCase) return null
    const sleep = sleepShelfIds(books)
    const parts = splitToRead(
      allBooks.filter((b) => passesFilters(b, shelfView.filters)),
      sleep,
      sdGuest,
    )
    return {
      pile: pileOrder ? sortPile(parts.pile, pileOrder, books) : parts.pile,
      sleep: byLastListened(parts.sleep),
      someday: somedayOrder ? sortSomeday(parts.someday, somedayOrder, books) : parts.someday,
    }
  }, [toReadCase, allBooks, shelfView.filters, sdGuest, pileOrder, somedayOrder, books])
  const shown = useMemo(
    () => (toReadSplit ? [...toReadSplit.pile, ...toReadSplit.sleep, ...toReadSplit.someday] : applyView(allBooks, shelfView, sdGuest)),
    [toReadSplit, allBooks, shelfView, sdGuest],
  )
  const summary = useMemo(() => viewSummary(shelfView, filterChoices), [shelfView, filterChoices])
  const sleepCase = shelfView.bookcase === 'sleep'
  // a sorted pile, like the Sleep bookcase, has its own order: a drag there would only jump back
  const ownOrder = sleepCase || (toReadCase && pileOrder !== null && somedayOrder !== null)
  // a rearrange on a narrowed shelf is mapped back onto the whole library, so the books it
  // does not show (another bookcase's, and her wishes) keep the place they had
  const reorderShelf = useCallback(
    (ids: string[]) => reorder(reorderShown(allBooks.map((b) => b.id), ids)),
    [reorder, allBooks],
  )
  const noReorder = useCallback(() => {}, [])
  // a drop on To read (T-0259): a reorder in its own part, or the same move the book panel makes
  const dropOnToRead = useCallback(
    (id: string, from: ToReadPart, to: ToReadPart, order: string[]) => {
      const book = books.find((b) => b.id === id)
      if (!book) return
      const move = partMove(books, book, from, to, sleepShelfIds(books))
      if (move.kind === 'reorder') {
        // a sorted part, like the sleep reads (last listened first), keeps its own order
        const fixed = from === 'sleep' || (from === 'pile' && pileOrder !== null) || (from === 'someday' && somedayOrder !== null)
        if (!fixed) reorderShelf(order)
      } else if (move.kind === 'swap') pileJoin.ask(book)
      else {
        if (move.kind === 'update') for (const [bookId, patch] of move.patches) updateBook(bookId, patch)
        setNotice({ text: move.line, ok: true })
      }
    },
    [books, pileOrder, somedayOrder, reorderShelf, pileJoin, updateBook],
  )
  const toReadShelf = useMemo<ToReadShelf | null>(() => {
    if (!toReadSplit) return null
    const pileCount = pileFill(books).count
    const parts = (['pile', 'sleep', 'someday'] as const)
      // the sleep reads' part only when one waits (no empty moonlit shelf)
      .filter((part) => part !== 'sleep' || toReadSplit.sleep.length > 0)
      .map((part) => ({
        part,
        ids: toReadSplit[part].map((b) => b.id),
        sign: partSign(part, toReadSplit[part].length, pileCount),
        ...(part === 'pile' && pileCount >= PILE_CAP && { full: true }),
      }))
    return { parts, onDrop: dropOnToRead, ...(toReadFocus && { focus: toReadFocus }) }
  }, [toReadSplit, books, dropOnToRead, toReadFocus])
  // Make a wish starts from a picked genre, as it did when genre lived in the header
  const activeGenre = shelfView.filters.genre

  // what she could read next (#58): Make a wish grants from these; a genre picked at the top starts the wish
  const wishChoices = useMemo(() => readNextChoices(books), [books])
  // on the Someday bookcase the tournament plays her Someday books; the winner joins the pile, free (Hanna, 5 Dec 2026, D-0138)
  const somedayTournamentChoices = useMemo(() => somedayChoices(books), [books])
  const pileRoom = useMemo(() => pileFill(books).room, [books])
  // books added since the shelf last rendered: a batch scan adds several before it does, and each counts
  const justAdded = useRef<Book[]>([])
  useEffect(() => {
    justAdded.current = []
  }, [allBooks])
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
        onRemove: () => removeKeepingDays(fulfilled.wish.id),
        onKeep: () => creatures.choices.record(keepWishEvent(fulfilled.wish.id)),
      }
    : undefined
  // decorations she bought in the creature shop join the room on every device (T-0031 §11)
  const owned = useMemo(() => ownedDecor(creatures.choices.log), [creatures.choices.log])
  // the favourite creature on the shelf (T-0033): computed from books + log for its reactions
  const shelfPetShows = useShelfPet(books, creatures)
  const shelfPet = dog.companion === 'dog' ? null : shelfPetShows
  // BOOKS B: the bookends she earned (her dog at Best friend, her first darts title, a trophy per
  // five series finished, a grown-up creature), each only where that feature's data is there
  const dartsTitle = !!dartsSeason?.tournaments.some((t) => t.champion)
  const allPets = useMemo(
    () => deriveCreatures(books, creatures.choices.log, new Date(), { challenges: creatures.challenges, tree: creatures.tree }).pets,
    [books, creatures.choices.log, creatures.challenges, creatures.tree],
  )
  const creatureGrown = useMemo(() => allPets.some((p) => p.stage === 'grown'), [allPets])
  // her concerts' gala audience (Hanna, 5 December 2026): her creatures, grown ones first
  const audience = useMemo(
    () =>
      [...allPets]
        .sort((a, b) => (b.stage === 'grown' ? 1 : 0) - (a.stage === 'grown' ? 1 : 0))
        .map((p) => ({ id: p.id, species: p.species, stage: p.stage, shiny: p.shiny, name: p.name })),
    [allPets],
  )
  const seriesDone = useMemo(() => {
    const groups = seriesGroups(books)
    return seriesFinishedCount(books, (b) => groups.get(b.id)?.key || undefined)
  }, [books])
  const earnedEnds = useMemo(
    () => earnedBookends({ dogPoints: badgeExtras.dogPoints, dartsTitle, seriesFinished: seriesDone, creatureGrown }),
    [badgeExtras.dogPoints, dartsTitle, seriesDone, creatureGrown],
  )
  // her shelf treasures (Hanna, 29 November): earned from her books, the 12 newest on the shelf
  const treasures = useMemo(() => shelfTreasures(books), [books])
  // her holiday keepsakes join the shelf (Hanna, 5 December 2026): from the day she finds one to two
  // weeks after the holiday; and her own arrangement (Arrange treasures), synced in the extras
  const keepsakesFound = useMemo(() => celebrationTreasures(books, christmasDays(books), holidayToday, sintSettings), [books, holidayToday, sintSettings])
  const bookIdSet = useMemo(() => new Set(books.map((b) => b.id)), [books])
  // a few extras at a time, others each season (T-0287)
  const roomSeason = useOpenedSeason()
  const arranged = useMemo(
    () => arrangeShelf(allShelfTreasures(treasures, keepsakesFound), treatExtras.arrange, holidayToday, bookIdSet),
    [treasures, keepsakesFound, treatExtras.arrange, holidayToday, bookIdSet],
  )
  // her own things (T-0227 part 3): a starter set and things unlocked by reading, placed on the
  // bookcase next to books, saved on this device only
  const [placements, setPlacements] = useState<Placements>([])
  useEffect(() => setPlacements(loadPlacements()), [])
  const thingProgress = useMemo(() => {
    const read = books.filter((b) => !b.wish && timesRead(b) > 0)
    return { booksRead: read.length, seriesFinished: seriesDone, reread: read.filter((b) => timesRead(b) >= 2).length }
  }, [books, seriesDone])
  const ownedMine = useMemo(() => ownedThings(thingProgress), [thingProgress])
  const locked = useMemo(() => lockedThings(thingProgress), [thingProgress])
  const myPlacements = useMemo(() => ownedPlacements(placements, ownedMine), [placements, ownedMine])
  const changePlacements = useCallback((change: (p: Placements) => Placements) => {
    setPlacements((now) => {
      const next = change(now)
      savePlacements(next)
      return next
    })
  }, [])
  const thingWhere = useMemo(() => new Map<ThingKind, ThingWhere>(myPlacements), [myPlacements])
  const treasuresOnShelf = useMemo(() => [...treasurePlaces(arranged.shelf), ...thingsOnShelf(myPlacements).filter((t) => bookIdSet.has(t.bookIds[0]))], [arranged, myPlacements, bookIdSet])
  const arrangeChange = useCallback(
    (change: (a: Arrangement | undefined) => Arrangement | undefined) =>
      updateExtrasRef.current((now) => {
        const next = { ...now }
        const a = change(now.arrange)
        if (a) next.arrange = a
        else delete next.arrange
        return next
      }),
    [],
  )
  const [arranging, setArranging] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const pickedRef = useRef(picked)
  pickedRef.current = picked
  const arrangeMode = useMemo(
    () =>
      arranging
        ? {
            picked,
            onPick: setPicked,
            onDrop: (bookId: string) => {
              const key = pickedRef.current
              if (!key) return
              const thing = kindOfKey(key)
              if (thing) changePlacements((p) => placeThing(p, thing, { book: bookId }))
              else arrangeChange((a) => placeTreasure(a, key, bookId))
              setPicked(null)
            },
          }
        : null,
    [arranging, picked, arrangeChange, changePlacements],
  )
  const stopArranging = useCallback(() => {
    setArranging(false)
    setPicked(null)
  }, [])
  // her room: wood, wallpaper and decorations (Make the room yours), on this device
  const [room, setRoom] = useRoom(owned)
  // the darts look (D-0119): the Christmas look (T-0146) is the room's seasonal decorations in its season
  const christmasOn = room.seasonal && christmasRoom(dartsNow)
  const dartsLook =
    !!dartsGame && dartsLookOn({ switchOn: dartsState.darts.l === 1, now: dartsNow, isDartsDay: (d) => dartsDaySet.has(d), christmasOn, tournament: dartsTournament })
  const [roomOpen, setRoomOpen] = useState(false)
  // the room takes turns with the seasons: told once, at the first opening (T-0287)
  const [tellTurns, setTellTurns] = useState(turnsUntold)
  const [atPins, setAtPins] = useState(false)
  /** the 3D room is on the screen: without it there is nothing to tell */
  const [roomDrawn, setRoomDrawn] = useState(false)
  useEffect(() => {
    if (roomOpen) setTellTurns(false)
    else setAtPins(false)
  }, [roomOpen])
  /** 🎨 was opened with "Decorate your room" on ⚙️ Settings: its title gets the focus (T-0274) */
  // the lemon tree in the plant's pot (D-0131): it grows with every month her pile shrank, from
  // all her books (not the filtered shelf); a tap says how far it is
  const lemonDay = localDay()
  const lemon = useMemo(() => lemonTree(books, lemonDay), [books, lemonDay])
  const tapLemon = useCallback(() => setNotice({ text: lemon.label, ok: true }), [lemon.label])
  // the streak candle on the window's sill (T-0195): her streak as the app counts it everywhere
  const candleStreakDays = useMemo(() => streakDaySet(keptDays, repairedDays), [keptDays, repairedDays])
  const candle = useMemo(
    () => streakCandle(readingStreak(books, undefined, candleStreakDays, holidayState.holiday)),
    [books, candleStreakDays, holidayState.holiday, lemonDay], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const tapCandle = useCallback(() => setNotice({ text: candle.label, ok: true }), [candle.label])
  // the weather window's weather in her town (D-0111), and whether the fire's glow shows
  const { weather, failed: weatherFailed } = useWeather(room.weatherTown, room.weatherWindow)
  // her town's sky for the garden (Garden part 2, D-0135): only while fresh; else the garden's own weather
  const townSky = useMemo(() => {
    const v = windowView({ town: room.weatherTown, weather, now: new Date() })
    return v.live ? v.sky : null
  }, [room.weatherTown, weather])
  const [fireGlow, setFireGlow] = useState(0)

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
  // now and then one of her worlds answers a book she finished (T-0295, D-0175): the gold dot, and the scene there
  const worlds = useWorldAnswer({ books, tree: treatExtras.tree, ready: loaded && books.length > 0, accountId: account?.id ?? null, view })
  // a red dot the morning after a match day, until the winners are in (Hanna, 6 Dec 2026)
  const bracketDue = bracketWindow && bracketWindow.code !== PC ? (bracketOf(predict, bracketWindow) ? winnersToEnter(bracketOf(predict, bracketWindow)!, dartsState.today).n + picksForTomorrow(bracketOf(predict, bracketWindow)!, dartsState.today) : 0) : 0
  // Calendar/Challenges (My year) reopen on the tab she used last (T-0232)
  useEffect(() => rememberSub(view), [view])
  const onDashboard = view === 'dashboard'
  const offShelf = view !== 'shelf'
  // the year story opened from New Year's "2027!" card (T-0204)
  const [newYearStory, setNewYearStory] = useState<number | null>(null)
  // the shelf replay (T-0250): ▶ Year so far, from 2027. `?replay-demo=` on the dev server only
  // swaps its books and today for a made-up 2027 year in memory; a production build drops it
  const [replayOpen, setReplayOpen] = useState(false)
  const [replayDemo, setReplayDemo] = useState<{ case: string; books: Book[]; today: string } | null>(null)
  useEffect(() => {
    if (import.meta.env.DEV)
      void import('#/lib/replayDemo').then((m) => {
        const kase = m.replayDemoCase(window.location.search)
        if (!kase) return
        setReplayDemo(m.replayDemo(kase))
        if (kase === 'mid') setReplayOpen(true)
        if (kase === 'year') setNewYearStory(2027)
      })
  }, [])
  const replayBooksFrom = replayDemo?.books ?? allBooks
  const replayToday = replayDemo?.today ?? localDay()
  const replayYear = Number(replayToday.slice(0, 4))
  const replayShown = replayYear >= FIRST_REPLAY_YEAR
  const replayStarted = useMemo(() => replayShown && yearStarted(replayBooksFrom, replayYear, replayToday), [replayShown, replayBooksFrom, replayYear, replayToday])
  // back from the Pop-up book to Look back: the focus goes to its `Open the pop-up book` (T-0273)
  const lastView = useRef<View>(view)
  const [fromPopup, setFromPopup] = useState(false)
  useEffect(() => {
    setFromPopup(view === 'lookback' && lastView.current === 'popup')
    lastView.current = view
  }, [view])
  const navigate = useNavigate({ from: '/' })
  // a reload with a pop-up open leaves its history entry behind, with nothing to close (T-0291)
  useEffect(tidyPopupHistory, [])
  const showView = useCallback(
    (to: View) => {
      if (to === 'settings') setSettingsAsked((n) => n + 1)
      if (to !== 'shelf') select(null)
      // ✍️ Authors from the menu opens on the list
      setAuthorPage(null)
      // a page with tabs at the top opens on one of them (My year: the one used last)
      const target = openHub(to) as Exclude<View, 'year' | 'books' | 'worlds' | 'treats'>
      navigate({ search: target === 'shelf' ? {} : { view: target } })
    },
    [navigate, select],
  )
  // "← Valley" and "← All games", at the top of the page itself (PageBack.tsx)
  const pageBack = useMemo(
    () => (isValleyPart(view) ? { label: 'Valley', onBack: () => showView('valley') } : view === 'veg' ? { label: 'All games', onBack: () => showView('games') } : null),
    [view, showView],
  )
  // "In your albums →" on a page whose album moved to 📚 Albums (Hanna, 5 Dec 2026)
  useOpenAlbumRequests((album) => {
    select(null)
    navigate({ search: album ? { view: 'albums', album } : { view: 'albums' } })
  })
  /** ⚙️ Settings (T-0274), at one card or at the top; `settingsAsked` also counts while it is open already */
  const [settingsAsked, setSettingsAsked] = useState(0)
  const openSettings = useCallback(
    (section?: SettingsSection) => {
      select(null)
      setRoomOpen(false)
      setSettingsAsked((n) => n + 1)
      navigate({ search: section ? { view: 'settings', section } : { view: 'settings' } })
    },
    [navigate, select],
  )
  useOpenSettingsRequests(openSettings)
  /** "Decorate your room" there: the shelf with 🎨 open */
  const decorate = useCallback(() => {
    setRoomOpen(true)
    navigate({ search: {} })
  }, [navigate])
  // "Open Storytel" there: the focus goes back to it when the window closes
  const storytelFrom = useRef<HTMLElement | null>(null)
  const openCalendar = useCallback(
    (month: string) => {
      select(null)
      navigate({ search: { view: 'calendar', month } })
    },
    [navigate, select],
  )
  /** a gold stone in the garden: the Calendar page on that day (Hanna, 29 November 2026) */
  const openCalendarDay = useCallback(
    (day: string) => {
      select(null)
      navigate({ search: { view: 'calendar', month: day.slice(0, 7), day } })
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
  /** the darts line in Reading today (T-0150): the Darts tab, on ⋯ More (the old Bookworm page, T-0245) */
  const openDarts = useCallback(() => {
    requestDartsMore()
    select(null)
    navigate({ search: { view: 'darts' } })
  }, [navigate, select])
  /** the wall dartboard in the room (T-0151): the Darts tab, at the Dartboard card */
  const openDartboard = useCallback(() => {
    openDarts()
    let tries = 0
    const find = () => {
      const h = document.getElementById('dartboard-title')
      if (h) {
        h.scrollIntoView({ block: 'start' })
        h.focus({ preventScroll: true })
      } else if (tries++ < 40) window.setTimeout(find, 100)
    }
    window.setTimeout(find, 50)
  }, [openDarts])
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
  /** "Open the wishlist ›" (T-0139): the shelf, on the Wishlist bookcase */
  const openWishlist = useCallback(() => {
    select(null)
    setShelfView({ ...START_VIEW, bookcase: 'wish' })
    navigate({ search: {} })
  }, [navigate, select])
  /** a creature's wish for a kind of book with none on her pile (5 Dec 2026): the shelf, filtered on that genre */
  const openGenreCase = useCallback(
    (genre: string) => {
      select(null)
      setShelfView({ ...START_VIEW, filters: { ...START_VIEW.filters, genre } })
      navigate({ search: {} })
    },
    [navigate, select],
  )
  /** "☁️ This week's dream" in the dashboard's pile block (T-0192): the shelf, on the Someday bookcase */
  const openSomedayCase = useCallback(() => {
    select(null)
    // To read, at its Someday part (T-0259)
    setShelfView({ ...START_VIEW, bookcase: 'someday' })
    navigate({ search: {} })
  }, [navigate, select])
  /** "🌙 Sleep bookcase ›" on the Night page (4 Dec 2026): the shelf, on the Sleep bookcase */
  const openSleepCase = useCallback(() => {
    select(null)
    setShelfView({ ...START_VIEW, bookcase: 'sleep' })
    navigate({ search: {} })
  }, [navigate, select])
  /** 📝 Plan on the title A–Z card: the A–Z plan page for that year (T-0248) */
  const openAzPlan = useCallback(
    (year: number) => {
      select(null)
      navigate({ search: { view: 'azplan', year } })
    },
    [navigate, select],
  )
  /** Add a book from the A–Z plan: told the book she added, or null when the dialog closes */
  const addForPlan = useRef<((added: Book | null) => void) | null>(null)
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
  // a pick in shelf search (T-0243): the shelf glides to the book, then it comes out; on another
  // page, or a book not on this bookcase, it opens directly
  const searchGlideControl = useRef<((id: string) => boolean) | null>(null)
  const pickSearched = useCallback(
    (id: string) => {
      if (selectedId) select(null)
      pickFromSearch(id, { offShelf, glide: searchGlideControl.current, open: showBook })
    },
    [offShelf, selectedId, select, showBook],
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
  }, [selectedId])

  // the line under the title: the Wishlist bookcase's own words, else only a filter or an empty shelf (D-0109)
  const headerLine =
    shelfView.bookcase === 'wish'
      ? wishes.length
        ? // "3 books · €41.48", and the month's well-done when there is one (D-0086)
          [wishCountText(wishes), boughtText(boughtThisMonth(allBooks)), treatBooks > 0 && `🎁 ${treatBooks} to buy`]
            .filter(Boolean)
            .join(' · ')
        : [boughtText(boughtThisMonth(allBooks)) || 'Nothing on your wishlist yet', treatBooks > 0 && `🎁 ${treatBooks} to buy`]
            .filter(Boolean)
            .join(' · ')
      : shelfLine(books.length, shown.length, summary)

  // make a wish (version 2): she wishes for a length, genre or language, and the star grants three books
  const [wishing, setWishing] = useState(false)
  const pickNext = () => setWishing(true)
  // a blind date with a book (T-0179): one wrapped parcel from the same choices
  const [blindDating, setBlindDating] = useState(false)
  // the pile tournament (Hanna, 29 November): its winner goes to the top of Up next
  const [touring, setTouring] = useState<false | 'pile' | 'someday'>(false)
  const touringSomeday = touring === 'someday'
  // on To read (T-0259): with 4+ books on both her pile and Someday she picks which one plays
  const tourKinds = toReadCase ? tournamentKinds(wishChoices.length, somedayTournamentChoices.length) : []
  const [tourAsking, setTourAsking] = useState(false)
  const startTour = () => {
    if (tourKinds.length === 2) setTourAsking(true)
    else setTouring(tourKinds[0] ?? 'pile')
  }
  const tourReady = toReadCase ? tourKinds.length > 0 : wishChoices.length >= 4
  // several Someday books to the Sleep bookcase at once (Hanna, 5 December 2026)
  const [sleepPicking, setSleepPicking] = useState(false)
  const arrangeOptions = MENU_SORT_KEYS.filter((k) => k !== 'darts' || !!dartsGame).map((k) => (
    <option key={k} value={k}>
      {SORT_LABELS[k]}
    </option>
  ))
  const sortSelect = (done?: () => void) => (
    <select
      className="input"
      // on the To read bookcase the pile order she picked shows in the box
      value={toReadCase && pileOrder !== null ? `pile:${pileOrder}` : toReadCase && somedayOrder !== null ? `someday:${somedayOrder}` : ''}
      disabled={books.length < 2}
      aria-label="Arrange by"
      onChange={(e) => {
        const v = e.target.value
        if (v === 'pile:off') setPileOrder(null)
        else if (v === 'someday:off') setSomedayOrder(null)
        else if (v.startsWith('someday:')) {
          const order = v.slice(8)
          if (isSomedayOrder(order)) setSomedayOrder(order)
        } else if (v.startsWith('pile:')) {
          const order = v.slice(5)
          if (isPileOrder(order)) setPileOrder(order)
        } else if (v) {
          sortBy(v as SortKey)
          // an arrangement picked on the To read or Someday bookcase shows there too
          if (toReadCase) {
            setPileOrder(null)
            setSomedayOrder(null)
          }
        }
        done?.()
      }}
    >
      <option value="">Sort…</option>
      {toReadCase && (
        <optgroup label="Your pile">
          {PILE_ORDERS.map((o) => (
            <option key={o.id} value={`pile:${o.id}`}>
              {o.label}
            </option>
          ))}
          {pileOrder !== null && <option value="pile:off">Shelf order</option>}
        </optgroup>
      )}
      {toReadCase && (
        <optgroup label="Someday">
          {SOMEDAY_ORDERS.map((o) => (
            <option key={o.id} value={`someday:${o.id}`}>
              {o.label}
            </option>
          ))}
          {somedayOrder !== null && <option value="someday:off">Shelf order</option>}
        </optgroup>
      )}
      {toReadCase ? <optgroup label="The whole shelf">{arrangeOptions}</optgroup> : arrangeOptions}
    </select>
  )

  // swiping on a phone between the Dashboard, the Shelf and Darts (Hanna, 3 Dec 2026), not while
  // a book or a sheet is open; it goes through showView like a tab, so Back keeps working
  useSwipePages(view, showView, !selected && adding === null && !wishing && !blindDating && !touring && !missingOpen && !walking && !replayOpen)

  const shownSync: SyncStatus = offline && sync === 'loading' ? 'offline' : sync
  const shelfBar = <ShelfBar view={shelfView} options={filterChoices} onView={setShelfView} empty={shown.length === 0} books={allBooks} />
  return (
    <CreaturesProvider value={creatures}>
    <KeptDaysContext.Provider value={keptDays}>
    <RepairedDaysContext.Provider value={repairedDays}>
    <HolidayContext.Provider value={holidayState}>
    <DogContextProvider value={dog}>
    <PracticeContext.Provider value={practice}>
    <SeatContext.Provider value={seat}>
    <DartsLookOn.Provider value={dartsLook}>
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
                      disabled={wishChoices.length === 0}
                      onClick={() => {
                        close()
                        setBlindDating(true)
                      }}
                    >
                      <span aria-hidden>📦</span> Blind date
                    </button>
                    <button
                      disabled={!tourReady}
                      onClick={() => {
                        close()
                        startTour()
                      }}
                    >
                      <span aria-hidden>🏆</span> Pile tournament
                    </button>
                    <button
                      onClick={() => {
                        close()
                        setMissingOpen(true)
                      }}
                    >
                      <span aria-hidden>🔎</span> Missing details
                    </button>
                    {toReadCase && (
                      <button
                        onClick={() => {
                          close()
                          setSleepPicking(true)
                        }}
                      >
                        <span aria-hidden>🌙</span> Move to Sleep…
                      </button>
                    )}
                    {/* every setting on one page; the reading reminder was here before (T-0274) */}
                    <button
                      onClick={() => {
                        close()
                        openSettings()
                      }}
                    >
                      <span aria-hidden>⚙️</span> Settings
                    </button>
                  </div>
                ))}
              </ViewMenu>
            )}
            <h1>Hanna's Reading List</h1>
          </div>
          {/* the Wishlist bookcase counts in its own words: books and what they would cost (D-0074 §4);
              the shelf says only what a filter shows, or that it is empty (D-0109) */}
          {headerLine && <p className="muted">{headerLine}</p>}
          {/* how full the pile is, on the pile bookcase (D-0138) */}
          {shelfView.bookcase === 'want' && <PileMeter books={books} className="header-pile-meter" />}
          {/* on a phone the brand's children sit in the header's grid: the tabs get a row of their own (#181) */}
          <PageTabs view={view} onView={showView} onBookshop={openBookshop(showView)} dartsDue={bracketDue} worldsDot={worlds.waiting !== null} />
        </div>
        <div className="toolbar">
          <SearchBox
            books={books}
            detectedSeries={seriesMap}
            onPick={pickSearched}
            onMatches={setMatches}
            recentFrom={allBooks}
            openId={selectedId}
          />
          {!offShelf && (
            // on a phone these are in the ☰ menu instead (#88)
            <>
              <label className="sort desktop-only">
                <span className="muted">Arrange by</span>
                {sortSelect()}
              </label>
              <button
                className="btn read-next tool-icon desktop-only"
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
                <span aria-hidden>⭐</span> <span className="tool-word">Make a wish</span>
              </button>
              <button
                className="btn header-pill tool-icon desktop-only"
                aria-label="Blind date"
                disabled={wishChoices.length === 0}
                onClick={() => setBlindDating(true)}
                title={wishChoices.length ? 'Blind date: a wrapped book from your pile, with only its length as a clue' : 'No unread books waiting on the shelf'}
              >
                <span aria-hidden>📦</span> <span className="tool-word">Blind date</span>
              </button>
              <button
                className="btn header-pill tool-icon desktop-only"
                aria-label="Pile tournament"
                disabled={!tourReady}
                onClick={startTour}
                title={
                  !tourReady
                    ? toReadCase
                      ? 'You need at least 4 books on your pile or on Someday'
                      : 'You need at least 4 books on your pile you could read next'
                    : toReadCase && tourKinds.length === 2
                      ? 'Your pile or your Someday books, two at a time'
                      : toReadCase && tourKinds[0] === 'someday'
                        ? 'Your Someday books, two at a time: the winner joins your pile'
                        : 'Two books at a time: pick the one you want more, until one wins'
                }
              >
                <span aria-hidden>🏆</span> <span className="tool-word">Pile tournament</span>
              </button>
              {/* the books missing a back text, genres, tropes, characters or a country (T-0129) */}
              <button
                className="btn header-pill tool-icon desktop-only"
                aria-label="Missing details"
                title="Missing details: books without a back text, genres, tropes, characters or a country"
                onClick={() => setMissingOpen(true)}
              >
                <span aria-hidden>🔎</span> <span className="tool-word">Missing details</span>
              </button>
              {toReadCase && (
                <button className="btn header-pill desktop-only" onClick={() => setSleepPicking(true)} title="Pick Someday books to move to the Sleep bookcase">
                  <span aria-hidden>🌙</span> Move to Sleep…
                </button>
              )}
              {/* ▶ Year so far (T-0250) is a card of My year › Look back now (T-0273) */}
              {!narrow && books.length > 0 && shelfBar}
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
            <AccountMenu account={account} sync={shownSync} onSignOut={onSignOut} onSettings={() => openSettings()} />
          )}
        </div>
        {/* the bookcase switch and the filter row (D-0046): the header's own bottom row, so the
            header's measured height keeps the top shelf clear of the bar */}
        {!offShelf && narrow && books.length > 0 && shelfBar}
      </header>

      <main className="stage" data-accent={accentOf(view, search.game)}>
        {/* To read for a screen reader (T-0259): the three groups with their counts */}
        {toReadShelf && !offShelf && (
          <div className="visually-hidden" role="region" aria-label="To read">
            {toReadShelf.parts.map((p) => (
              <ul key={p.part} aria-label={partLabel(p.part, p.ids.length, pileFill(books).count)}>
                {toReadSplit![p.part].map((b) => (
                  <li key={b.id}>{b.title}</li>
                ))}
              </ul>
            ))}
          </div>
        )}
        <ClientOnly fallback={<div className="stage-loading">Building the shelf…</div>}>
          <Suspense fallback={<ShelfWhileLoading covered={offShelf} />}>
          <SafeBookshelf
            books={shown}
            // bedtime's pillow book (T-0226) comes from her whole shelf, whatever the filter
            shelf={books}
            // the Digital bookcase or a digital-only filter: e-readers and CD cases, else paper books (Hanna, 2 Dec)
            digital={digitalView(shelfView)}
            // To read in three parts (T-0259): the pile, the moonlit sleep reads, the pale cloud Someday
            toRead={toReadShelf}
            // a new filter or bookcase: on a computer the view goes to its first book's shelf (D-0134)
            viewKey={JSON.stringify(shelfView) + (toReadFocus ?? '')}
            selectedId={selectedId}
            inspect={inspect}
            onSelect={select}
            // the Sleep bookcase stands in last-listened order whatever the arrangement (Hanna, 3
            // December 2026): a drag there would only jump back, so it changes nothing
            onReorder={ownOrder ? noReorder : reorderShelf}
            // dropped on a pile: the book lies down too, the one pose the app sets (D-0073 §4-5)
            onLayFlat={(id) => updateBook(id, posePatch('flat'))}
            onPoseDrawn={setDrawnPose}
            // a shelf still arranged by genre or colour from before #41/#45 keeps its order, without those nooks;
            // the Sleep bookcase has no arrangement dividers (its order is last listened)
            arrangement={!ownOrder && arrangement && MENU_SORT_KEYS.includes(arrangement) ? arrangement : null}
            sheet={sheet}
            highlight={highlight}
            zoom={zoom}
            onZoom={setZoom}
            topInset={headerPx}
            paused={offShelf}
            room={room}
            season={roomSeason.season}
            onRoom={setRoom}
            onDrawn={setRoomDrawn}
            onPan={setPan}
            panControl={panControl}
            onFloor={setFloor}
            floorControl={floorControl}
            searchGlideControl={searchGlideControl}
            shelfPet={shelfPet}
            weather={weather}
            bookends={earnedEnds}
            treasures={treasuresOnShelf}
            arrange={!offShelf && !selected ? arrangeMode : null}
            // a book added in the Add or scan dialog drops in once she closes it (BOOKS B)
            holdDrops={adding !== null}
            onFireGlow={setFireGlow}
            darts={
              dartsMore && {
                look: dartsLook ? { flight: dartsMore.flight, trophies: dartsMore.nook } : null,
                room: {
                  board: dartsMore.board,
                  dart: dartsMore.flight.colours[0],
                  trophies: dartsMore.trophies,
                  night: dartsNight,
                  // a darts day: the darts corner takes the fireplace's place, a sign names the tournament (Hanna, 29 November)
                  dayRoom: dartsDayRoomOn(dartsState.darts, dartsNow, christmasOn) || !!worldsNight,
                  // the Worlds final with her in it (Hanna, 29 November 2026): a festive darts hall that night
                  sign: worldsNight ? FINAL_SIGN : dartsDaySign(dartsState.darts, dartsNow),
                  festive: worldsNight,
                },
                onBoard: openDartboard,
                onTrophy: (t) => setDartsTrophy(t ? (dartsMore.trophies.find((x) => x.id === t.id) ?? null) : null),
              }
            }
            lemon={{ stage: lemon.stage, lemons: lemon.lemons, onTap: tapLemon }}
            candle={{ lit: candle.lit, onTap: tapCandle }}
            sint={sintScene}
            podcasts={podcastScene}
          />
          </Suspense>
        </ClientOnly>
        <PodcastSheet podcasts={treatExtras.podcasts} onChange={podcastsChange} />
        {/* New Year's fireworks over the shelf (T-0204): at midnight or the first visit on 1 January, once per device */}
        <NewYearFireworks books={books} shown={!offShelf} onStory={setNewYearStory} />
        {newYearStory !== null && (
          <Suspense fallback={null}>
          <YearStory
            books={books}
            year={newYearStory}
            onShowBook={showBook}
            onClose={() => setNewYearStory(null)}
            accountId={account?.id ?? null}
            darts={dartsState.darts}
            dog={treatExtras.dog}
            podcast={dartsState.podcast}
            awards={treatExtras.awards}
            replay={{ wood: room.wood, arrangement, books: replayDemo?.case === 'year' ? replayDemo.books : undefined, open: replayDemo?.case === 'year' }}
          />
          </Suspense>
        )}
        {replayOpen && replayStarted && (
          <Suspense fallback={null}>
          <ShelfReplayDialog
            props={{ books: replayBooksFrom, year: replayYear, to: replayToday, arrangement, wood: room.wood }}
            onClose={() => setReplayOpen(false)}
          />
          </Suspense>
        )}
        {/* the lit fire's still amber warmth at the lower right of the room: no light, no draw call */}
        {!offShelf && !selected && fireGlow > 0 && <div className="cosy-fire-glow" style={{ opacity: fireGlow }} aria-hidden />}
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
            {floor.portrait && floor.scrolls && dog.ready && (
              <button
                className="btn dog-floor-btn"
                aria-label={floor.atFloor ? 'Back to the books' : dog.met ? `Go to ${dog.name}` : 'Go to the basket'}
                title={floor.atFloor ? 'Back to the books' : dog.met ? `Go to ${dog.name}` : 'Go to the basket'}
                onClick={() => floorControl.current?.(floor.atFloor ? 'books' : 'floor')}
              >
                🐾
                {/* something of hers waits down there: a postcard, a new level, or she misses you */}
                {!floor.atFloor && dog.met && (dog.walk.unseen.length > 0 || !!dog.newLevel || dog.mood === 'longing') && <span className="dog-floor-dot" aria-hidden />}
              </button>
            )}
            <button className="btn" aria-label="Your room" title="Your room: wood, wallpaper, books, room, decorations" aria-expanded={roomOpen} onClick={() => setRoomOpen(!roomOpen)}>
              🎨
            </button>
          </div>
        )}
        {/* Arrange treasures (Hanna, 5 Dec 2026): her treasures and keepsakes where she wants them */}
        {arranging && !offShelf && !selected && (
          <ArrangeTreasures
            arranged={arranged}
            picked={picked}
            onPick={setPicked}
            onToCollection={(key) => {
              arrangeChange((a) => treasureToCollection(a, key))
              setPicked(null)
            }}
            onReset={() => {
              arrangeChange((a) => clearArrangement(a))
              setPicked(null)
            }}
            canReset={!!treatExtras.arrange && (treatExtras.arrange.p.length > 0 || treatExtras.arrange.h.length > 0)}
            onDone={stopArranging}
            mine={{
              owned: ownedMine,
              locked,
              where: thingWhere,
              onRemove: (kind) => {
                changePlacements((p) => removeThing(p, kind))
                setPicked(null)
              },
            }}
          />
        )}
        {/* her Sinterklaas weeks (Hanna, 5 Dec 2026): the shoe, its surprise, the present and the pepernoten */}
        {!offShelf && !selected && loaded && (
          <Suspense fallback={null}>
            <SintCorner books={books} rec={treatExtras.sint} now={sintClock} settings={sintSettings} onChange={sintChange} onShowBook={showBook} onAddUpNext={addUpNext} />
          </Suspense>
        )}
        {/* Someday, round 2 (T-0192): the dream sky, the ☁️ Let go cloud, Tidy Someday and this week's dream */}
        {!offShelf && !selected && loaded && toReadCase && <SomedayCorner books={books} guest={sdGuest} onUpdate={updateBook} onShowBook={showBook} />}
        {/* the album shelf on the wall from the keyboard (Hanna, 5 Dec 2026): seen when it has focus */}
        {!offShelf && !selected && (
          <button type="button" className="room-thing-button" onClick={() => showView('albums')}>
            Album shelf
          </button>
        )}
        {/* the streak candle from the keyboard (T-0195): seen when it has focus */}
        {!offShelf && !selected && room.weatherWindow && (
          <button type="button" className="room-thing-button" onClick={tapCandle}>
            Streak candle
          </button>
        )}
        {/* the lemon tree from the keyboard (D-0131): seen when it has focus */}
        {!offShelf && !selected && isHere(room, 'plant', roomSeason.season) && (
          <button type="button" className="room-thing-button" onClick={tapLemon}>
            Lemon tree
          </button>
        )}
        {/* calm reading sounds (T-0156 Design C2): nothing at all until her switch is on; in the garden
            the mood follows the garden: rain, crickets at night, birds by day (Garden part 2) */}
        <CalmSounds
          on={room.calmSounds}
          mix={room.soundMix}
          volume={room.soundVolume}
          mood={
            view === 'garden'
              ? gardenMood({ weather: todaysWeather(localDay(), townSky), night: gardenNight(new Date().getHours()), season: gardenSeason(localDay()) ?? 'winter' })
              : undefined
          }
          quack={
            view === 'garden' &&
            ducksQuack({
              ducks: seriesPond(books, Number(localDay().slice(0, 4)), gardenSeason(localDay()) ?? 'winter', localDay())?.guests.ducks ?? 0,
              night: gardenNight(new Date().getHours()),
            })
          }
        />
        {tellTurns && roomDrawn && loaded && !offShelf && !selected && !roomOpen && !arranging && (
          <Suspense fallback={null}>
            <RoomTurnsNote
              room={room}
              season={roomSeason.season}
              onPins={() => {
                setAtPins(true)
                setRoomOpen(true)
              }}
              onClose={() => setTellTurns(false)}
            />
          </Suspense>
        )}
        {roomOpen && !offShelf && (
          <Suspense fallback={null}>
          <RoomPanel
            books={books}
            treasures={{
              all: treasures,
              dogPoints: badgeExtras.dogPoints,
              shelf: arranged.shelf,
              onArrange: () => {
                setRoomOpen(false)
                setArranging(true)
              },
            }}
            room={room}
            season={roomSeason.season}
            atPins={atPins}
            onRoom={setRoom}
            onClose={() => setRoomOpen(false)}
            // her own press only (D-0027): every book's colours from its cover, or back again
            onRecolour={(patches) => {
              for (const [id, patch] of patches) updateBook(id, patch)
            }}
            weather={weather}
            weatherFailed={weatherFailed}
            onSettings={() => openSettings()}
          />
          </Suspense>
        )}
        {/* her panel also opens over the dashboard, from the dog line in Reading today (T-0155) */}
        <DogSheetWhenOpen />
        {dartsTrophy !== undefined && (
          <TrophyCard
            trophy={dartsTrophy}
            books={books}
            worm={opponentOf(dartsState.darts)}
            onClose={() => setDartsTrophy(undefined)}
            onOpenDarts={() => {
              setDartsTrophy(undefined)
              openDarts()
            }}
          />
        )}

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
            onDressUp={() => openShop('outfits')}
            seasonal={room.seasonal}
            onOpenGarden={openGarden}
            onOpenDarts={openDarts}
            onOpenBracket={() => showView('bracket')}
            onOpenOrchestra={() => showView('night')}
            soundVolume={room.soundVolume}
            onOpenNight={() => showView('night')}
            onOpenGames={() => showView('games')}
            packetsOpened={openedIn(walled)}
            onOpenVeg={() => showView('veg')}
            onOpenVillage={() => showView('village')}
            onOpenStats={openStats}
            onOpenMap={openMap}
            factMark={factMark}
            wishDone={wishDone}
            wishes={wishes}
            onAddWish={addWishFor}
            loaded={loaded}
            onOpenWishlist={openWishlist}
            onAddUpNext={addUpNext}
            onOpenGenre={openGenreCase}
            onOpenSomeday={openSomedayCase}
            trouble={
              troubleFromSync(sync)
                ? { kind: troubleFromSync(sync)!, onRetry: refreshAll, busy: syncing }
                : undefined
            }
          />
          </PageWhileLoading>
        )}
        <HubTabs view={view} onView={showView} goldAt={worlds.waiting === 'nook' ? 'nook' : worlds.waiting && 'valley'} />
        {/* the valley's parts: "← Valley" goes back to it, in the same year (T-0231, 17 Dec 2026) */}
        <PageBackContext value={pageBack}>
        <WorldAnswerContext value={worlds}>
        {/* one page at a time */}
        {/* the village, the pond, her creatures, the garden and the Choice tree on one felt page (T-0231, 17 Dec 2026) */}
        {view === 'valley' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <ValleyPage
                books={books}
                accountId={account?.id ?? null}
                treehouse={treatExtras.treehouse}
                tree={treatExtras.tree}
                onOpen={showView}
                onVisit={() => openCreatures()}
                onDen={(to) => (to === 'hatch' ? openCreatures('choose') : openCreatures())}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {view === 'series' && (
          <PageWhileLoading>
            <SeriesPage books={books} wishes={wishes} onShowBook={showBook} onAddUpNext={addUpNext} onUpdate={updateBook} />
          </PageWhileLoading>
        )}
        {/* ✍️ every author on her shelf, and a page per author (T-0260); a book opens over the page */}
        {view === 'authors' && (
          <PageWhileLoading>
            <AuthorsPage books={books} author={authorPage} onAuthor={setAuthorPage} onShowBook={select} onAddUpNext={addUpNext} panelOpen={!!selected} />
          </PageWhileLoading>
        )}
        {/* 🪞 which books she takes slowly, and how she is changing (T-0294) */}
        {view === 'about' && (
          <PageWhileLoading>
            <AboutMePage books={books} groups={groups} slow={treatExtras.slow} onShowBook={showBook} onOpenHere={select} onUpdate={updateBook} panelOpen={!!selected} onSettings={() => openSettings('reminders')} />
          </PageWhileLoading>
        )}
        {view === 'stats' && (
          <PageWhileLoading>
          <StatsPage
            books={books}
            accountId={account?.id ?? null}
            onShowBook={showBook}
            onOpenGoal={() => openChallenges('goal')}
            onOpenSeries={() => navigate({ search: { view: 'series' } })}
            focusMap={mapWanted}
            onFocused={() => setMapWanted(false)}
          />
          </PageWhileLoading>
        )}
        {view === 'calendar' && (
          <PageWhileLoading>
            <CalendarPage books={books} factMark={factMark} onShowBook={showBook} onUpdate={updateBook} onAddUpNext={addUpNext} startMonth={search.month} startDay={search.day} accountId={account?.id ?? null} />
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
              <GardenPage books={books} paused={!!selected || adding !== null || wishing} onShowBook={showBook} onOpenDay={openCalendarDay} townSky={townSky} initialYear={keptYear()} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* her nights: the sky, the sheep, the night stage and tonight's sleep read (Hanna, 4 Dec 2026) */}
        {view === 'night' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              {/* the bandstand and her musicians: the evening concert, at the end of Night in the same scroll (T-0234, 17 Dec 2026) */}
              <NightPage
                books={books}
                soundVolume={room.soundVolume}
                paused={!!selected || adding !== null || wishing}
                onShowBook={showBook}
                onOpenSleepCase={openSleepCase}
                accountId={account?.id ?? null}
                after={<OrchestraPage embedded books={books} soundVolume={room.soundVolume} sint={treatExtras.sint} concerts={treatExtras.concerts} onConcertsChange={concertsChange} audience={audience} />}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* Darts (T-0245): Tonight on top, then the tabs Bracket / Season / Players / More; the old
            "bracket" view opens it on 🔮 Bracket */}
        {(view === 'darts' || view === 'bracket') && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <DartsPage
                key={view}
                books={books}
                accountId={account?.id ?? null}
                onShowBook={showBook}
                start={view === 'bracket' ? 'bracket' : undefined}
                due={bracketDue}
                onPickBracket={setBracketPick}
                renderBracket={
                  bracketWindow
                    ? ({ mode }) =>
                        <Suspense fallback={<p className="page-loading">One moment…</p>}>
                        {bracketWindow.code === PC ? (
                          <TourPcPage key={bracketWindow.id} window={bracketWindow} today={dartsState.today} others={bracketsToday.filter((w) => w.id !== bracketWindow.id)} onSwitch={setBracketPick} />
                        ) : (
                          <BracketPage key={bracketWindow.id} window={bracketWindow} nick={dartsNick} today={dartsState.today} others={bracketsToday.filter((w) => w.id !== bracketWindow.id)} onSwitch={setBracketPick} startMode={mode} />
                        )}
                        </Suspense>
                    : undefined
                }
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* the Pop-up book: a paper page per season (T-0237), a page of My year › Look back (T-0273) */}
        {view === 'popup' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <PopupBookPage books={books} onShowBook={showBook} volume={room.calmSounds ? room.soundVolume : 0} onBack={() => showView('lookback')} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* 🎞️ Look back, a tab of My year (T-0273): the year so far, stories, wrap-ups and the Pop-up book */}
        {view === 'lookback' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <LookBackPage
                books={books}
                accountId={account?.id ?? null}
                onShowBook={showBook}
                onOpenPopup={() => showView('popup')}
                focusPopup={fromPopup}
                replay={{ books: replayBooksFrom, today: replayToday, arrangement, wood: room.wood }}
                darts={dartsState.darts}
                dog={treatExtras.dog}
                podcast={dartsState.podcast}
                awards={treatExtras.awards}
                sint={treatExtras.sint}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* her twelve albums on one shelf (Hanna, 5 Dec 2026) */}
        {view === 'albums' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <AlbumsPage
                books={books}
                accountId={account?.id ?? null}
                start={search.album ?? null}
                onShowBook={showBook}
                darts={dartsGame ? { matches: dartsGame.matches, nick: nickOf(dartsState.darts), worm: opponentOf(dartsState.darts) } : null}
                treasures={{ all: treasures, dogPoints: badgeExtras.dogPoints, shelf: arranged.shelf }}
                swaps={badgeExtras.swaps}
                concerts={treatExtras.concerts}
                villageNote={treatExtras.village}
                treehouse={treatExtras.treehouse}
                podcasts={treatExtras.podcasts}
                bind={gameBind}
                bookPost={gamePost}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* her village on a drawn hillside, with the finished treehouses (T-0173, 9 Dec 2026) */}
        {view === 'village' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <VillagePage
                books={books}
                record={treatExtras.village}
                treehouse={treatExtras.treehouse}
                podcasts={treatExtras.podcasts}
                onNote={(s) => updateExtras((now) => ({ ...now, village: noteSuggestion(now.village, s, books) }))}
                canNote={extrasHeard}
                onShowBook={showBook}
                onAddUpNext={addUpNext}
                darts={dartsSeason}
                tree={treatExtras.tree}
                year={keptYear()}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* a felt reading corner that fills up with the year's reading (T-0254, 24 Dec 2026) */}
        {view === 'nook' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <NookPage books={books} accountId={account?.id ?? null} onShowBook={showBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* 🍭 a felt sweet jar for every finished book, one shop per year (T-0265, 25 Dec 2026) */}
        {view === 'sweets' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <SweetShopPage books={books} onShowBook={showBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* 🧁 a crocheted macaron for every finished book on a vintage cake stand, one per year (T-0266, 25 Dec 2026) */}
        {view === 'macarons' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <MacaronsPage books={books} onShowBook={showBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* a fish for every finished book, one tank per reading year (T-0177, 9 Dec 2026) */}
        {view === 'aquarium' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <AquariumPage books={books} accountId={account?.id ?? null} onShowBook={showBook} year={keptYear()} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* pages read grow surprise vegetables she cooks into felt recipe cards (T-0189, 10 Dec 2026) */}
        {view === 'veg' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <VegPatchPage
                books={books}
                veg={treatExtras.veg}
                onChange={(f) => updateExtras((now) => ({ ...now, veg: f(now.veg) }))}
                canSave={extrasHeard}
                bonus={vegBonus(treeGifts(treatExtras.tree, books, localDay()))}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* a bonus to choose after every finished book, growing a yearly tree (T-0190, 10 Dec 2026) */}
        {view === 'tree' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <ChoiceTreePage books={books} tree={treatExtras.tree} onChange={(f) => updateExtras((now) => ({ ...now, tree: f(now.tree) }))} canSave={extrasHeard} onShowBook={showBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* the playroom: the walled garden and Packing (Hanna, 5 Dec 2026) */}
        {view === 'games' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <GamesPage
                books={books}
                days={gameDays}
                games={games}
                onGamesChange={gamesChange}
                walled={walled}
                today={holidayToday}
                game={search.game ?? null}
                onOpen={(game) => navigate({ search: game ? { view: 'games', game } : { view: 'games' } })}
                volume={room.calmSounds ? room.soundVolume : 0}
                onShowBook={showBook}
                holiday={treatExtras.holiday}
                onOpenPage={(page) => (page === 'bookshop' ? openBookshop(showView)() : showView('veg'))}
              />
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
            wishCount={wishes.length}
            onOpenWishlist={openWishlist}
            onOpenPlan={openAzPlan}
          />
          </PageWhileLoading>
        )}
        {/* ⚙️ every setting on one page (T-0274): with the app's own room, darts and dog, never a second copy */}
        {view === 'settings' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <SettingsPage
                books={books}
                room={room}
                onRoom={setRoom}
                darts={dartsState}
                dartsLook={dartsGame ? { note: lookNote(dartsNow, christmasOn) ?? (dartsTournament ? 'On during tournaments' : null) } : null}
                holiday={treatExtras.holiday}
                onHoliday={(change) =>
                  updateExtras((now) => {
                    const next = change(now.holiday)
                    const x = { ...now }
                    if (next) x.holiday = next
                    else delete x.holiday
                    return x
                  })
                }
                companion={
                  dog.ready
                    ? {
                        met: dog.met,
                        name: dog.name,
                        dog: dog.companion === 'dog',
                        onChoose: (on) => dog.setCompanion(on ? 'dog' : 'pet'),
                        onOpen: (from) => dog.openPanel(from),
                      }
                    : undefined
                }
                slow={treatExtras.slow}
                onSlow={(which, on) => updateExtras((now) => ({ ...now, slow: setSlow(now.slow, which, on) }))}
                known={extrasKnown}
                account={account && onSignOut ? { email: account.email, sync: shownSync, onSignOut } : undefined}
                // the router leaves an unknown &section= in place: it is ignored here
                section={isSettingsSection(search.section) ? search.section : undefined}
                asked={settingsAsked}
                onStorytel={(from) => {
                  storytelFrom.current = from
                  setAdding('storytel')
                }}
                onDecorate={decorate}
              />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {/* 🛂 a felt reading passport per year (T-0255) */}
        {view === 'passport' && (
          <ClientOnly fallback={null}>
            <PageWhileLoading>
              <PassportPage books={allBooks} onShowBook={showBook} onUpdate={updateBook} />
            </PageWhileLoading>
          </ClientOnly>
        )}
        {view === 'azplan' && (
          <PageWhileLoading>
            <AzPlanPage
              books={allBooks}
              year={pagePlanYear(search.year, allBooks)}
              onYear={(year) => navigate({ search: { view: 'azplan', year }, replace: true })}
              onBack={() => openChallenges('alphabet')}
              onShowBook={showBook}
              onUpdate={updateBook}
              onAddBook={(done) => {
                addForPlan.current = done
                setAdding('search')
              }}
            />
          </PageWhileLoading>
        )}
        </WorldAnswerContext>
        </PageBackContext>
      </main>

      <Suspense fallback={null}>
        <BadgeToasts books={books} accountId={account?.id ?? null} ready={loaded} extras={badgeExtras} />
      </Suspense>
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
      {blindDating && (
        <BlindDateCard
          choices={wishChoices}
          onAccept={(book) => {
            // the bow first, then Up next as for any book (a full Up next asks which goes)
            updateBook(book.id, acceptPatch())
            addUpNext(book)
            sparkle()
          }}
          onClose={() => setBlindDating(false)}
        />
      )}
      {sleepPicking && (
        <SomedayToSleep
          books={somedayBooks(books)}
          onMove={(ids) => {
            for (const id of ids) updateBook(id, { sleepRead: true })
          }}
          onClose={() => setSleepPicking(false)}
        />
      )}
      {touring && (
        <PileTournament
          key={touringSomeday ? 'someday' : 'pile'}
          choices={touringSomeday ? somedayTournamentChoices : wishChoices}
          someday={touringSomeday ? { room: pileRoom } : undefined}
          onWinner={(winner) => (touringSomeday ? pileJoin.join(winner) : addUpNext(winner, true))}
          onOpen={(id) => {
            setTouring(false)
            select(id)
          }}
          onClose={() => setTouring(false)}
        />
      )}
      {tourAsking && (
        // 🏆 on To read with 4+ books on both (T-0259): which one plays
        <Dialog title="Which tournament?" emoji="🏆" size="small" onClose={() => setTourAsking(false)}>
          <div className="tour-pick">
            <button
              className="btn"
              onClick={() => {
                setTourAsking(false)
                setTouring('pile')
              }}
            >
              Your pile
            </button>
            <button
              className="btn"
              onClick={() => {
                setTourAsking(false)
                setTouring('someday')
              }}
            >
              <span aria-hidden>☁️</span> Someday
            </button>
          </div>
        </Dialog>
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
          onBookshop={openBookshop(showView)}
          dartsDue={bracketDue}
          worldsDot={worlds.waiting !== null}
        />
      )}

      {selected && (
        <Suspense fallback={null}>
        <BookPanel
          key={selected.id}
          accountId={account?.id ?? null}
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
          // a sleep read has no Up next button (Hanna, 3 December 2026): it waits on the Sleep shelf
          upNext={
            canUpNext(selected, books)
              ? {
                  on: isUpNext(selected),
                  onToggle: () => (isUpNext(selected) ? updateBook(selected.id, { upNext: undefined, ...leaveUpNextPatch(selected) }) : addUpNext(selected)),
                }
              : undefined
          }
          {...(selected.status === 'want' &&
            !selected.wish &&
            timesRead(selected) === 0 &&
            // a sleep read waits on the sleep shelf: no pile or Someday move for it (3 December)
            !sleepShelfIds(books).has(selected.id) && {
              someday: {
                on: isSomeday(selected),
                full: !pileRoom,
                onMove: () => (isSomeday(selected) ? pileJoin.join(selected) : updateBook(selected.id, toSomedayPatch())),
                onSleep: () => updateBook(selected.id, { sleepRead: true }),
              },
            })}
          onFace={showFace}
          // finishing a book counts as a read, finishing it again as one more (#53)
          onStatus={(status) => {
            // no pop-up: a finished book waits under "Waiting for you" on the dashboard
            updateBook(selected.id, statusByHand(selected, status, readingDay(selected, books)))
            // a little magic when she finishes it, and the party and the next book (T-0134)
            if (status === 'read' && selected.status !== 'read') {
              sparkle()
              panelFinish.markedRead(selected.id)
            }
          }}
          // what she read today goes in the reading log (#76)
          onProgress={(progress) => updateBook(selected.id, (b) => progressPatch(b, progress, readingDay(b, books)))}
          onUpdate={(patch) => {
            // what she fills in here is no longer asked on its finish card in Waiting for you;
            // with stars, stickers and spice all filled in, the card goes (finishCard.ts)
            updateBook(selected.id, patch)
            // move the book to its new place straight away when the change affects the arrangement
            if (arrangement && RESORT_ON[arrangement]?.some((k) => k in patch)) sortBy(arrangement)
          }}
          detectedSeries={selectedSeries}
          drawnPose={drawnPose}
          genreOptions={genreOptions}
          onChangeCover={() => setPickingCover(true)}
          shelf={books}
          // the hint before a slow kind of book (T-0294), once her switches are known
          {...(extrasKnown !== 'waiting' &&
            slowOn(treatExtras.slow, 'h') && {
              slowHint: {
                groups,
                onAbout: () => {
                  select(null)
                  navigate({ search: { view: 'about' } })
                },
              },
            })}
          {...(selectedGroup?.key && {
            sleepSeries: { name: selectedGroup.name, on: sleepKeys.has(selectedGroup.key) },
            onSleepSeries: (on: boolean) => {
              for (const [id, patch] of markSleepSeries(books, selectedGroup.key, on, groups)) updateBook(id, patch)
            },
          })}
          {...(againBook && { sleepAgain: { title: againBook.title, onAgain: () => updateBook(againBook.id, startSleepPatch(againBook)) } })}
          {...(selectedChoices && {
            seriesChoices: selectedChoices,
            onSeriesAnswer: (choice: SeriesChoice | null) =>
              updateBook(selected.id, choice ? joinSeries(choice) : notInSeries),
          })}
          onMerge={(otherId) => mergeBook(selected.id, otherId)}
          onRemove={() => {
            select(null)
            removeKeepingDays(selected.id)
          }}
          {...(selected.wish && {
            // "I bought it ›" on a wish: onto the shelf today, and the follow-up asks the rest (D-0074 §5)
            treatBooks,
            onBought: () => {
              updateBook(selected.id, boughtPatch())
              setBought(selected.id)
            },
          })}
          onClose={() => select(null)}
          {...(!selected.wish && {
            // an author's name: their page under ✍️ Authors (T-0260); the panel closes
            onAuthor: (name: string) => {
              select(null)
              setAuthorPage(authorNameKey(name))
              if (view !== 'authors') navigate({ search: { view: 'authors' } })
            },
          })}
          onSheet={onSheet}
          headerPx={headerPx}
        />
        </Suspense>
      )}

      {upNextSwap && (
        <UpNextSwap
          add={upNextSwap}
          onCancel={() => setUpNextSwap(null)}
          onPick={(out) => {
            const next = { ...upNextSwap, order: upNextSwap.order.filter((b) => b.id !== out), over: upNextSwap.over - 1 }
            if (next.over > 0) return setUpNextSwap(next)
            saveOrder(books, next.order, updateBook)
            setUpNextSwap(null)
          }}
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
        <Suspense fallback={null}>
        <AddBookDialog
          existing={allBooks}
          onAdd={(b) => {
            const added = addBook(b)
            // the pile is full (D-0138): the new book waits on Someday and she is asked which book makes room
            const shelfNow = [...allBooks, ...justAdded.current]
            justAdded.current.push(added)
            const full = fullPileAddPatch([...shelfNow, added], added)
            if (full) {
              updateBook(added.id, full)
              justAdded.current[justAdded.current.length - 1] = { ...added, ...full }
              pileJoin.ask(added)
            }
            // a wish added from a next-book offer: the offer goes (T-0134)
            if (b.wish && wishAdded.current) {
              wishAdded.current()
              wishAdded.current = null
            }
            // a book added for a letter of the A–Z plan (T-0248)
            addForPlan.current?.(justAdded.current[justAdded.current.length - 1])
            return added
          }}
          onUpdate={updateBook}
          initialQuery={adding === 'wish' ? wishQuery : undefined}
          onClose={() => {
            setAdding(null)
            const from = storytelFrom.current
            storytelFrom.current = null
            if (from) setTimeout(() => document.contains(from) && from.focus(), 0)
            const plan = addForPlan.current
            addForPlan.current = null
            plan?.(null)
            setWishQuery(undefined)
            wishAdded.current = null
          }}
          storytelLogin={storytel.login}
          onStorytelLogin={storytel.setLogin}
          initialTab={adding}
        />
        </Suspense>
      )}

      {/* the swap question when the pile is full (D-0138): its own modal, over the add dialog too */}
      {pileJoin.node}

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
    </DartsLookOn.Provider>
    </SeatContext.Provider>
    </PracticeContext.Provider>
    </DogContextProvider>
    </HolidayContext.Provider>
    </RepairedDaysContext.Provider>
    </KeptDaysContext.Provider>
    </CreaturesProvider>
  )
}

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

/** The ☰ menu: the shelf's tools on a phone (#88) and ⚙️ Settings (T-0274); the pages are tabs now. */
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
      </nav>
    </details>
  )
}

function AccountMenu({
  account,
  sync,
  onSignOut,
  onSettings,
}: {
  account: Account
  sync: SyncStatus
  onSignOut: () => Promise<void>
  onSettings: () => void
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  const name = account.name || account.email
  return (
    <details className="account" ref={menu}>
      <summary className="btn account-btn" aria-label={`Account: ${name}. ${SYNC_TEXT[sync]}`} title={SYNC_TEXT[sync]}>
        <span aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
        <span className={`sync-dot ${sync}`} aria-hidden />
      </summary>
      <div className="account-menu">
        <SignedInAs email={account.email} sync={sync} />
        <button
          type="button"
          className="btn small"
          onClick={() => {
            if (menu.current) menu.current.open = false
            onSettings()
          }}
        >
          <span aria-hidden>⚙️</span> Settings
        </button>
        <SignOutButton onSignOut={onSignOut} />
      </div>
    </details>
  )
}
