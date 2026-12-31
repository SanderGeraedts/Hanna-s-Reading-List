import { useEffect, useMemo, useRef, useState } from 'react'
import { Cover, PILE, WEEKDAYS, dayPile, mark, monthName, useNarrow } from './common'
import type { Book, NewBook } from '#/lib/library'
import { localDay, statusPatch } from '#/lib/library'
import { nextInSeries } from '#/lib/nextInSeries'
import { askedPatch } from '#/lib/ratingAsk'
import {
  BookLine,
  CurrentlyReadingCard,
  LentCard,
  FactCard,
  OnThisDayCard,
  PileCard,
  SeriesCard,
  dayStory,
} from './DashboardExtras'
import { AuthorsCard, PaceCard, SpiceCard, WrappedCard } from './DashboardMore'
import { MyYearCard } from './MyYearCard'
import { YearStory } from './YearStory'
import { nextChances, pickReadNextSmart, readNextChoices } from '#/lib/readNext'
import { finishCards, laterPatch, notLater, readLater, writeLater } from '#/lib/finishCard'
import { answerSleepAsk, seriesQuestions, sleepAsks, sleepReadIds } from '#/lib/sleepSeries'
import { WaitingCard } from './WaitingCard'
import { useSomedayWaiting } from './Someday'
import { FreshStartCard } from './FreshStartCard'
import { usePredictWaiting } from './PredictYear'
import { useSleepMonthWaiting } from './night/SleepMonth'
import { freshStartYear } from '#/lib/freshStart'
import { NightDashCard, useSleepLoopWaiting } from './SleepNight'
import { useStarWaiting } from './StarSky'
import { useCalendarWaiting } from './CalendarWaiting'
import { birthdayLines, wishOfTheDay } from '#/lib/creatures/personality'
import { CreatureWish } from './CreatureWish'
import { seasonSkyCardShows } from '#/lib/seasonStory'
import { shoeAskLine } from '#/lib/sinterklaasShoe'
import { AwardNightCard, AwardNominate, hasAwardNight } from './Awards'
import { awardNightYear } from '#/lib/awards'
import { DEFAULT_VOLUME } from '#/lib/sounds'
import { useMusicWaiting } from './music/MusicWaiting'
import { useSeasonStoryWaiting } from './SeasonStory'
import { AdventCard } from './AdventCard'
import { CelebrationCard } from './CelebrationCard'
import { useCelebrationSettings } from './useCelebrations'
import { celebrationOf, celebrationsOn, isOn } from '#/lib/celebrations'
import { birthdayBook, keepsakeAskLine } from '#/lib/celebrationExtras'
import { BATCH_TIME_LINE, adventSeason, batchLine } from '#/lib/christmas'
import type { OfferRow } from './WaitingCard'
import { BooksWorldMapCard } from './PictureBlocks'
import { WrapUpCard } from './WrapUpCard'
import { WRAP_SEEN, wrapKey, wrapUpDue } from '#/lib/wrapup'
import { UpNextCard } from './UpNext'
import { PodcastsCard } from './podcasts/PodcastsCard'
import { TreehouseCard } from './podcasts/TreehouseCard'
import { VillageCard } from './VillageCard'
import { noteSuggestion } from '#/lib/villagers'
import { atticFullLines, gamesWaitingLine } from './games/GamesWaiting'
import { vegAllCookedLine } from './veg/VegWaiting'
import { FinishBonus } from './tree/ChoiceOffer'
import { pickBranch } from '#/lib/tree/choiceTree'
import { withPodcasts } from '#/lib/podcasts/sheet'
import { MonthGoalCard } from './MoreGoals'
import { marksOf, newRecords, personalRecords } from '#/lib/personalRecords'
import type { RecordMarks } from '#/lib/personalRecords'
import { cleanDustOff, dustOffDismiss, dustOffPick, dustOffSeen, waitedText, weekOf } from '#/lib/pile'
import type { DustOffState } from '#/lib/pile'
import { AgainCard } from './AgainCard'
import { ChallengeRingCard } from './ChallengeRingCard'
import { BLOCK_TINT } from '#/lib/paperLook'
import { creatureStill } from './creatures/stillPaths'
import { NewForYouCard } from './NewForYouCard'
import { storytelLink } from '#/lib/storytelLink'
import { OpenLink } from './OpenLink'
import type { ChallengeSection } from './ChallengesPage'
import { topRated } from '#/lib/ratings'
import { StarRating } from './StarRating'
import { monthWeeks, readingYears } from '#/lib/stats'
import { amountText, amountUnit, finishedIn, monthEntries, startedIn } from '#/lib/readingLog'
import type { DayEntry } from '#/lib/readingLog'
import { percentText } from '#/lib/progress'
import { AddBookForDay, ChangeButton, DayChangeEditor } from './DayEditor'
import {
  BLOCKS,
  SECTIONS,
  SECTION_IDS,
  hideBlock,
  moveBlock,
  placeOf,
  resetLayout,
  showBlock,
  singleColumn,
  toggleFold,
  toggleFavourite,
  favouriteColumns,
  favouritePlace,
  moveFavouriteTo,
  stepFavourite,
} from '#/lib/dashboardLayout'
import type { ArrowKey, BlockId, Columns, SectionId } from '#/lib/dashboardLayout'
import { ReadingTodayCard } from './ReadingTodayCard'
import { slowOn } from '#/lib/slowBooksStore'
import { DayStrip, useDayPart } from './DayStrip'
import { foldedAway, loadUses, noteShown, noteUsed, saveUses } from '#/lib/blockFold'
import { useDartsFrom } from './darts/useDarts'
import { TodaysGamesCard, useTodaysGames } from './darts/predict/TodaysGames'
import { useDartsCalendar } from './darts/useDartsCalendar'
import { DartsWeekCard, answeredNone } from './darts/DartsWeekCard'
import { dartsDays as dartsDaysOf } from '#/lib/darts/store'
import { showWeekCard, weekOf as dartsWeekOf } from '#/lib/darts/nights'
import { askWindow, windowKey } from '#/lib/darts/entries'
import { savedWindows } from '#/lib/darts/tournamentRewards'
import { useEntries } from './darts/useEntries'
import { FieldSize } from './darts/FieldSizeCard'
import { ThisMonthChallenges } from './ChallengeCard'
import { useOwnChallenges } from './OwnChallenges'
import { useTreatsWaiting } from './useTreatsWaiting'
import { useAllGoals } from './useYearGoal'
import { isMonthly } from '#/lib/ownChallenges'
import { BookshopHost, requestBookshop } from './bookshop/BookshopCard'
import { longLent } from '#/lib/todayDashboard'
import { onThisDay } from '#/lib/insights'
import { useDashboardLayout } from './useDashboardLayout'
import { useArrangeBarHeight } from './useArrangeBarHeight'
import { BadgesCard, CoverWallCard, useBirthday } from './NewBlocks'
import { TropesCard, tropesBlock } from './TropesCard'
import { badges, newBadges } from '#/lib/badges'
import { useChallengeExtras } from './useChallengeExtras'
import { CreaturesCard } from './CreaturesCard'
import { useCreatures } from './creatures/CreaturesContext'
import { useGarden } from './garden/useGarden'
import { GardenCard } from './GardenCard'
import { BookshopCard } from './bookshop/BookshopCard'
import { freshSeriesEgg, useSeriesEggSeen } from './seriesEggSeen'
import type { TroubleKind } from '#/lib/trouble'
import { useSeen } from './garden/useSeen'
import { waitingLine } from '#/lib/garden/seen'
import { YourWeekCard } from './YourWeekCard'
import { WelcomeCard } from './WelcomeCard'
import { useBookshop } from './bookshop/useBookshop'
import { tradeSince } from '#/lib/bookshop/shop'
import { WELCOME_LINE, welcomeBook, welcomeKind } from '#/lib/welcomeBack'
import { denLine, goalLine, hasWeek, hatchedThisWeek, isYourWeekDay, lastGoalMet, mondayOf, shopLine, weekGoal, yourWeek } from '#/lib/yourWeek'

const BADGES_SEEN = 'hannas-reading-list:badges-seen'
/** the personal records this device last showed (1 Dec 2026), to spot a new one */
// "-2": records restarted on 2 December 2026 (RECORDS_FROM), so this device takes a fresh baseline
const RECORDS_SEEN = 'hannas-reading-list:records-seen-2'
function readRecordsSeen(): RecordMarks | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECORDS_SEEN) ?? 'null')
    return v && typeof v === 'object' ? (v as RecordMarks) : null
  } catch {
    return null
  }
}
function writeRecordsSeen(marks: RecordMarks) {
  try {
    localStorage.setItem(RECORDS_SEEN, JSON.stringify(marks))
  } catch {
    // private window: the moment simply shows again next time
  }
}
/** the missed day whose repair she put away with Not now (skip days), on this device */
const REPAIR_NOT_NOW = 'hannas-reading-list:repair-not-now'
/** the year the November batch line was put away with Not now, on this device (T-0146) */
const XMAS_BATCH_SEEN = 'hannas-reading-list:xmas-batch-seen'
/** the celebration whose "ask for new keepsakes" line she put away, and its year (this device only) */
const KEEPSAKE_ASK_SEEN = 'hannas-reading-list:keepsake-ask-seen'
/** the dust-off's week, its pick and the books she said Not now to (T-0014) */
const DUST_OFF = 'hannas-reading-list:dust-off'
import type { Period } from '#/lib/stats'
import { useKeptDays } from './KeptDaysContext'
import { guestId } from '#/lib/somedayMonth'
import { useHoliday, useRepairedDays } from './StreakContext'
import { readingDays } from '#/lib/keptDays'
import { REPAIR_NOTE, addRepaired, repairLine, repairOffer } from '#/lib/repair'
import { HOLIDAY_GENTLE, holidayProgressLine, holidayReads, withBeachWon } from '#/lib/holiday'

/**
 * The dashboard (#59): how many books Hanna read, what to read next, and a
 * calendar of what she read each day (#76). The extras (#66) are in
 * DashboardExtras. She arranges the blocks herself (#85): see dashboardLayout.ts.
 */

export interface Props {
  books: Book[]
  /** open a book on the shelf */
  onShowBook: (id: string) => void
}

interface DashboardProps extends Props {
  /** the signed-in account, or null when the shelf lives in this browser only */
  accountId: string | null
  /** change a book: book bingo remembers a full card on the book that filled it (#119) */
  onUpdate: (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void
  /** "Open ›" on a challenge block: the Challenges page, at that challenge */
  onOpenChallenges?: (section: ChallengeSection) => void
  /** "Open ›" on the calendar block: the Calendar page at that month (yyyy-mm) */
  onOpenCalendar?: (month: string) => void
  /** put a suggested book on the shelf ("New for you") */
  onAdd?: (book: NewBook) => void
  /**
   * the Creatures tab; `choose`: straight to choosing the first creature, `hatch`: hatching the
   * oldest egg, `duplicate`: the choice for a duplicate (a Hatch or Choose button)
   */
  onOpenCreatures?: (step?: 'choose' | 'hatch' | 'duplicate') => void
  /** opens the creatures page at the shop's outfits (the Advent calendar's door 24, T-0146) */
  onDressUp?: () => void
  /** the room's Seasonal decorations switch (the Advent calendar's note, T-0146) */
  seasonal?: boolean
  /** "Open ›" on the Garden block: the Garden tab (T-0065) */
  onOpenGarden?: () => void
  /** the darts line in Reading today: the Darts tab (T-0150) */
  onOpenDarts?: () => void
  /** the 🔮 bracket line under the darts line (T-0170): opens the bracket tab */
  onOpenBracket?: () => void
  /** the 🎻 lines (Hanna, 3 Dec 2026): the Orchestra page */
  onOpenOrchestra?: () => void
  /** her calm-sounds volume, for ▶ Listen on a new piece of the orchestra (Hanna, 5 Dec 2026) */
  soundVolume?: number
  /** 'Night →' on the goodnight line after 22:00 (4 Dec 2026): the 🌙 Night page */
  onOpenNight?: () => void
  /** opens 🎲 Games ("Something is waiting in Games", Hanna 5 Dec 2026) */
  onOpenGames?: () => void
  /** packets opened in the walled garden with areas (useWalledGarden's openedIn) */
  packetsOpened?: number | null
  /** opens the 🥕 Veg patch (its "you cooked every recipe" line, T-0189) */
  onOpenVeg?: () => void
  /** "Visit the village →" on the Village strip and the Treehouse block's line: the 🏡 Village page (T-0173) */
  onOpenVillage?: () => void
  /** "Open ›" on My year: the Stats page (T-0080) */
  onOpenStats?: () => void
  /** the 📍 line: Stats, at the map (T-0128) */
  onOpenMap?: () => void
  /** how far along her facts are (D-0079), so one can never come round twice */
  factMark?: number
  /** a wish she already has on her shelf, to offer in Waiting for you (D-0086) */
  wishDone?: { text: string; title: string; onRemove: () => void; onKeep: () => void }
  /** something has gone wrong and is still wrong (D-0088): one line in Waiting for you */
  trouble?: { kind: TroubleKind; onRetry?: () => void; busy?: boolean }
  /** her wishlist: the next book of a series may be on it (T-0134) */
  wishes?: Book[]
  /** Add to wishlist on a next-book offer: the search opens filled in; `done` once a wish is added */
  onAddWish?: (query: string, done: () => void) => void
  /** false while the shelf is still loading: no welcome yet, so nothing flashes up and away (T-0137) */
  loaded?: boolean
  /** switches the shelf to the Wishlist bookcase, for a wishlist book earned (T-0139) */
  onOpenWishlist?: () => void
  /** Add to Up next (asks which to swap out when full), for the release reminders */
  onAddUpNext?: (book: Book) => void
  /** the shelf filtered on a genre: a creature's wish for a kind of book with none on her pile (5 Dec 2026) */
  onOpenGenre?: (genre: string) => void
  /** the shelf on the Someday bookcase: "☁️ This week's dream" in the pile block (T-0192) */
  onOpenSomeday?: () => void
}

export interface PeriodPick {
  kind: Period['kind']
  year: number
  month: number
}

export const toPeriod = ({ kind, year, month }: PeriodPick): Period =>
  kind === 'all' ? { kind } : kind === 'year' ? { kind, year } : { kind, year, month }

export const periodLabel = ({ kind, year, month }: PeriodPick) =>
  kind === 'all' ? 'all time' : kind === 'year' ? `in ${year}` : `in ${monthName(month)} ${year}`



/** Where a dragged block would land, and which block (or column end) shows the drop line. */
interface Drop {
  section: SectionId
  column: 0 | 1
  index: number
  /** the block it goes before, or `end:<section>:<n>` for the end of visual column n */
  marker: string
}

/** Where a block dragged within Favourites would land (T-0020): a list place, and where the drop line shows. */
interface FavDrop {
  /** list place among the other favourites (past the end: the end) */
  index: number
  /** the favourite it goes before, or `fav-end:<n>` for the end of visual column n */
  marker: string
}

/** A drag knows where it started: in a section, or in Favourites (the same block's other copy stays put). */
type Drag = { id: BlockId; dx: number; dy: number } & (
  | { place: 'section'; drop: Drop | null }
  | { place: 'favourites'; drop: FavDrop | null }
)

export function Dashboard({
  books,
  onShowBook,
  accountId,
  onUpdate,
  onOpenChallenges,
  onOpenCalendar,
  onAdd,
  onOpenCreatures,
  onDressUp,
  seasonal = true,
  onOpenGarden,
  onOpenDarts,
  onOpenBracket,
  onOpenOrchestra,
  soundVolume = DEFAULT_VOLUME,
  onOpenNight,
  onOpenGames,
  packetsOpened,
  onOpenVeg,
  onOpenVillage,
  onOpenStats,
  onOpenMap,
  factMark = 0,
  wishDone,
  trouble,
  wishes = [],
  onAddWish,
  loaded = true,
  onOpenWishlist,
  onAddUpNext,
  onOpenGenre,
  onOpenSomeday,
}: DashboardProps) {
  const open = (section: ChallengeSection) => (onOpenChallenges ? () => onOpenChallenges(section) : undefined)
  // the year wrap-up story she opened with ▶ Play (T-0081); null: no story open
  const [storyYear, setStoryYear] = useState<number | null>(null)
  const [layout, setLayout] = useDashboardLayout(accountId)
  const [arranging, setArranging] = useState(false)
  // daily blocks untapped for two weeks fold into Fun & extras (Hanna, 3 Dec 2026; T-0272)
  const [uses, setUses] = useState(loadUses)
  // where blocks go is settled when the dashboard opens: a tap doesn't move a block away under her finger (T-0272)
  const [usesAtOpen] = useState(() => uses)
  const arrangeBar = useArrangeBarHeight()
  // the monthly challenge's editor is open (#144)
  const [drag, setDrag] = useState<Drag | null>(null)
  const narrow = useNarrow()
  const root = useRef<HTMLDivElement>(null)
  const start = useRef({ x: 0, y: 0, scroll: 0 })

  // one finish card per finished book (stars, stickers, spice), and new books that might be in a series, instead of pop-ups
  const [later, setLater] = useState(readLater)
  const laterDay = localDay()
  const toRate = useMemo(() => notLater(finishCards(books), later, laterDay), [books, later, laterDay])
  const putOffCard = (b: Book) => {
    const next = laterPatch(later, b.id, laterDay)
    setLater(next)
    writeLater(next)
  }
  // after Done or Skip, a series book's row turns into its next book (T-0134); never saved
  const [offers, setOffers] = useState<OfferRow[]>([])
  const dropOffer = (row: OfferRow) => setOffers((list) => list.filter((r) => r.book.id !== row.book.id))
  const answered = (b: Book, patch: Partial<Book> = {}) => {
    const offer = nextInSeries(b, books, wishes)
    if (offer) setOffers((list) => [...list.filter((r) => r.book.id !== b.id), { book: b, offer }])
    onUpdate(b.id, { ...patch, ...askedPatch(b) })
  }
  const questions = useMemo(() => seriesQuestions(books), [books])
  // sleep reads: their finish card asks only for stars; a book finished 3 times is offered as one, once
  const sleepIds = useMemo(() => sleepReadIds(books), [books])
  const firstSleepAsk = useMemo(() => sleepAsks(books)[0], [books])
  const sleepAsk = firstSleepAsk && {
    ask: firstSleepAsk,
    onAnswer: (yes: boolean) => {
      for (const [id, patch] of answerSleepAsk(books, firstSleepAsk, yes)) onUpdate(id, patch)
    },
  }
  // a new badge waits until "Nice!" (remembered on this device), or for a week
  const [seenBadges, setSeenBadges] = useState<string[]>(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(BADGES_SEEN) ?? '[]')
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  // this device's birthday counts here too (D-0039), so the Birthday book can wait for you
  const birthday = useBirthday()
  const kept = useKeptDays()
  // her own challenges, bingo swaps and goals: the challenges-N medals count them (D-0064 §6)
  const badgeExtras = useChallengeExtras(accountId)
  const freshBadges = useMemo(
    () => newBadges(badges(books, undefined, { birthday, ...badgeExtras, kept })).filter((b) => !seenBadges.includes(b.id)),
    [books, seenBadges, birthday, badgeExtras, kept],
  )
  const seeBadge = (id: string) => {
    const next = [...seenBadges, id]
    setSeenBadges(next)
    try {
      localStorage.setItem(BADGES_SEEN, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  // last month's wrap-up waits for the first week of a new month, until opened or put away (on this device)
  const due = wrapUpDue()
  const [wrapSeen, setWrapSeen] = useState<string | null>(() => {
    try {
      return localStorage.getItem(WRAP_SEEN)
    } catch {
      return null
    }
  })
  const [wrapOpen, setWrapOpen] = useState<{ year: number; month: number } | null>(null)
  const seeWrap = () => {
    if (!due) return
    setWrapSeen(wrapKey(due.year, due.month))
    try {
      localStorage.setItem(WRAP_SEEN, wrapKey(due.year, due.month))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  const wrapUp =
    due && wrapSeen !== wrapKey(due.year, due.month)
      ? {
          label: `Your ${monthName(due.month)} wrap-up is ready`,
          onOpen: () => {
            setWrapOpen(due)
            seeWrap()
          },
          onDismiss: seeWrap,
        }
      : undefined
  // from 1 November of a later year on the old Christmas batch (T-0146): until Not now, then next November;
  // in December the line moves into the Advent calendar card
  const [xmasSeen, setXmasSeen] = useState<string | null>(() => {
    try {
      return localStorage.getItem(XMAS_BATCH_SEEN)
    } catch {
      return null
    }
  })
  const xmasToday = localDay()
  // the celebration days (Hanna, 29 November 2026): settings on this device only
  const celebrationSettings = useCelebrationSettings()
  const [askSeen, setAskSeen] = useState<string | null>(() => {
    try {
      return localStorage.getItem(KEEPSAKE_ASK_SEEN)
    } catch {
      return null
    }
  })
  // the shoe surprises are a yearly batch too (Hanna, 5 December 2026): asked for with the keepsakes' line
  const shoeAsk = isOn('sinterklaas', celebrationSettings) ? shoeAskLine(xmasToday) : null
  const ask = keepsakeAskLine(xmasToday, celebrationSettings) ?? (shoeAsk && { id: 'sinterklaas' as const, year: shoeAsk.year, line: shoeAsk.line, shoe: true })
  const askKey = ask ? `${ask.id}:${ask.year}${'shoe' in ask ? ':shoe' : ''}` : null
  const celebrationBatch =
    ask && askSeen !== askKey
      ? {
          emoji: celebrationOf(ask.id).emoji,
          line: ask.line,
          onDismiss: () => {
            setAskSeen(askKey)
            try {
              localStorage.setItem(KEEPSAKE_ASK_SEEN, askKey!)
            } catch {
              /* storage blocked: it still holds for this visit */
            }
          },
        }
      : undefined
  const celebrationQuiet =
    celebrationsOn(xmasToday, celebrationSettings).length === 0 &&
    !birthdayBook(books, xmasToday, isOn('birthday', celebrationSettings) ? celebrationSettings.birthday : undefined)
  const christmasBatch =
    !adventSeason(xmasToday) && batchLine(xmasToday, 0) === BATCH_TIME_LINE && xmasSeen !== xmasToday.slice(0, 4)
      ? {
          line: BATCH_TIME_LINE,
          onDismiss: () => {
            setXmasSeen(xmasToday.slice(0, 4))
            try {
              localStorage.setItem(XMAS_BATCH_SEEN, xmasToday.slice(0, 4))
            } catch {
              /* storage blocked: it still holds for this visit */
            }
          },
        }
      : undefined
  // once a week, the want-to-read book that has waited longest, until Not now (on this device; T-0014)
  const [dustState, setDustState] = useState<DustOffState>(() => {
    try {
      return cleanDustOff(JSON.parse(localStorage.getItem(DUST_OFF) ?? 'null'))
    } catch {
      return { dismissed: [] }
    }
  })
  const today = localDay()
  // the Someday shelf (D-0133): "Still want it?" and "Still on your pile?"
  const somedayOnly = useSomedayWaiting(books, onUpdate, onShowBook, today).node
  // planned books and release reminders from the Calendar (Hanna, 29 November 2026)
  const calendarWaiting = useCalendarWaiting(books, onUpdate, onShowBook, onAddUpNext, today).node
  const dustBook = useMemo(() => dustOffPick(books, dustState, today), [books, dustState, today])
  const keepDust = (next: DustOffState) => {
    setDustState(next)
    try {
      localStorage.setItem(DUST_OFF, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  // remember the week's pick, so it stays the same all week
  useEffect(() => {
    if (dustBook && (dustState.week !== weekOf(today) || dustState.pick !== dustBook.id)) keepDust(dustOffSeen(dustState, dustBook, today))
  }, [dustBook, dustState, today])
  const dustOff = dustBook
    ? { book: dustBook, waited: waitedText(dustBook, today), onDismiss: () => keepDust(dustOffDismiss(dustState, dustBook, today)) }
    : undefined
  // her creature (T-0029): the welcome egg and the newest level-up wait here too, never in a pop-up
  const creatures = useCreatures(books)
  // her creatures' birthdays and the day's wish (Hanna, 3 December 2026): small lines, never sad
  const creatureLines = useMemo(() => birthdayLines(creatures.c.pets, today), [creatures.c.pets, today])
  // the wish opens the books she could use for it (Hanna, 5 December 2026)
  const creatureWish = useMemo(() => wishOfTheDay(creatures.c.pets, books, today), [creatures.c.pets, books, today])
  // the sleep series loop (Hanna, 3 December 2026): "Next sleep series: X — start book 1?"
  const sleepLoop = useSleepLoopWaiting(books, onUpdate, onShowBook).node
  // her star sky (TODO LIST parts 13–14): "You finished Cassiopeia!" the morning after, and
  // "Your autumn sky" on the first day of a new season
  // the first of a season shows only the season story, not "Your <season> sky" as well (Hanna, 5 December 2026)
  const stars = useStarWaiting(books, onShowBook, today, { seasonSky: seasonSkyCardShows(today) }).node
  const somedayWaiting =
    calendarWaiting || somedayOnly || sleepLoop || stars || creatureLines.length || creatureWish ? (
      <>
        {calendarWaiting}
        {stars}
        {sleepLoop}
        {(creatureLines.length > 0 || creatureWish) && (
          <ul className="waiting-list creature-lines">
            {creatureLines.map((l) => (
              <li key={l}>
                <p className="small-text">{l}</p>
              </li>
            ))}
            {creatureWish && (
              <li>
                <CreatureWish wish={creatureWish} books={books} onShowBook={onShowBook} onOpenGenre={onOpenGenre} />
              </li>
            )}
          </ul>
        )}
        {somedayOnly}
      </>
    ) : null
  // her garden (T-0065): the block shows this year's, and keeps out of the way before the first plant
  const garden = useGarden(books)
  const hatchEgg = onOpenCreatures ? () => onOpenCreatures('choose') : undefined
  const creatureEgg = creatures.c.egg && hatchEgg ? { onHatch: hatchEgg } : undefined
  // milestone eggs and duplicates waiting for her choice (T-0030), only once she has her first pet
  const hatchMilestone = onOpenCreatures ? () => onOpenCreatures('hatch') : undefined
  const creatureEggs = creatures.c.pet && creatures.c.eggs.length && hatchMilestone ? { eggs: creatures.c.eggs, onHatch: hatchMilestone } : undefined
  // a series egg earned in the last 3 days (T-0136 review): a row until she puts it away
  const [seriesEggsSeen, seeSeriesEgg] = useSeriesEggSeen()
  const newSeriesEgg = freshSeriesEgg(creatures.c.seriesEggs, today, seriesEggsSeen)
  const seriesEgg = newSeriesEgg
    ? {
        label: newSeriesEgg.label,
        onVisit: onOpenCreatures
          ? () => {
              seeSeriesEgg(newSeriesEgg.id)
              onOpenCreatures()
            }
          : undefined,
        onDismiss: () => seeSeriesEgg(newSeriesEgg.id),
      }
    : undefined
  const waitingDup = creatures.c.pet ? creatures.c.waiting[0] : undefined
  const creatureDuplicate =
    waitingDup && onOpenCreatures ? { species: waitingDup.species, onChoose: () => onOpenCreatures('duplicate') } : undefined
  const levelUp = creatures.levelUp
  const creatureLevelUp = levelUp
    ? {
        text: levelUp.text,
        onNice: () => creatures.api.see(levelUp.pet.id, levelUp.pet.level),
        onVisit: () => {
          creatures.api.see(levelUp.pet.id, levelUp.pet.level)
          onOpenCreatures?.()
        },
      }
    : undefined
  // the garden's news, without clearing it: only opening the Garden tab counts as looking
  const gardenSeen = useSeen(garden.garden, false)
  const gardenLine = waitingLine(gardenSeen.plants, gardenSeen.unlocked, gardenSeen.scenery)
  const gardenWaiting = gardenLine && onOpenGarden ? { line: gardenLine, onVisit: onOpenGarden } : undefined
  // her challenges without the extras entry; the extras feed Treat yourself's lines (T-0139)
  const [ownChallenges, , extrasNotSent, treatExtras, saveTreatExtras, , , updateExtras, extrasHeard, extrasKnown] = useOwnChallenges(accountId)
  // a new personal record (1 Dec 2026): a gold line in Waiting for you until she says Nice; what
  // this device last showed is kept on this device only
  const records = useMemo(() => marksOf(personalRecords(books, new Date(), kept)), [books, kept])
  const [recordsSeen, setRecordsSeen] = useState<RecordMarks | null>(() => readRecordsSeen())
  useEffect(() => {
    // the first time on this device, everything she had before is just her records
    if (loaded && recordsSeen === null && books.length > 0) {
      writeRecordsSeen(records)
      setRecordsSeen(records)
    }
  }, [loaded, recordsSeen, books.length, records])
  const recordLines = useMemo(() => newRecords(personalRecords(books, new Date(), kept), recordsSeen), [books, kept, recordsSeen])
  const newRecord = recordLines.length
    ? {
        lines: recordLines,
        onNice: () => {
          writeRecordsSeen(records)
          setRecordsSeen(records)
        },
      }
    : undefined
  // the one darts line in Reading today (T-0150), from the same extras
  const darts = useDartsFrom({ accountId, signedIn: !!accountId, notSent: extrasNotSent, extras: treatExtras, saveExtras: saveTreatExtras }, books)
  // Today's games hides on days without matches in her running bracket (Hanna, 6 Dec 2026)
  const gamesToday = useTodaysGames(darts).games.length
  // her darts calendar (T-0152): darts days, and Monday's ticks in a week it leaves empty
  const dartsCal = useDartsCalendar(darts)
  const dartsDays = useMemo(() => dartsDaysOf(darts.darts), [darts.darts])
  const [weekNone, setWeekNone] = useState(() => answeredNone(dartsWeekOf(darts.today)[0]))
  const calDays = useMemo(() => new Set(dartsCal.answer?.days ?? []), [dartsCal.answer])
  // the card stays while she ticks this visit, and leaves Waiting for you next time
  const [weekAsked, setWeekAsked] = useState<boolean | null>(null)
  const weekNow = !!darts.darts.k && showWeekCard(darts.today, calDays, dartsDays, weekNone)
  useEffect(() => {
    if (weekAsked === null && darts.darts.k) setWeekAsked(weekNow)
  }, [weekAsked, weekNow, darts.darts.k])
  const dartsWeek = !weekNone && (weekAsked ?? weekNow)
  // "How many players?" a week before a knock-out, until she answers; it stays for this visit once asked
  const [dartsEntries, setDartsEntries] = useEntries()
  const sizeWindow = useMemo(() => (darts.darts.k ? askWindow(savedWindows(darts.darts), darts.today) : null), [darts.darts, darts.today])
  const [sizeAsked, setSizeAsked] = useState<string | null>(null)
  const sizeOpen = !!sizeWindow && !(windowKey(sizeWindow) in dartsEntries)
  useEffect(() => {
    if (sizeWindow && sizeOpen && sizeAsked === null) setSizeAsked(windowKey(sizeWindow))
  }, [sizeWindow, sizeOpen, sizeAsked])
  const dartsSize = sizeWindow && (sizeOpen || sizeAsked === windowKey(sizeWindow)) ? sizeWindow : null
  // skip days (30 November 2026): a missed day she can repair on the 3 days after it; Not now
  // hides it on this device for that missed day, and after 3 days the chance quietly goes
  const repairedDays = useRepairedDays()
  const [repairHidden, setRepairHidden] = useState<string | null>(() => {
    try {
      return localStorage.getItem(REPAIR_NOT_NOW)
    } catch {
      return null
    }
  })
  const offer = useMemo(
    () => (loaded ? repairOffer(readingDays(books, kept), repairedDays, today) : null),
    [loaded, books, kept, repairedDays, today],
  )
  const repair =
    offer && repairHidden !== offer.day
      ? {
          line: repairLine(offer),
          note: REPAIR_NOTE,
          onRepair: () => updateExtras((now) => ({ ...now, repaired: addRepaired(now.repaired, offer.day) })),
          onNotNow: () => {
            setRepairHidden(offer.day)
            try {
              localStorage.setItem(REPAIR_NOT_NOW, offer.day)
            } catch {
              /* storage blocked: it still holds for this visit */
            }
          },
        }
      : undefined
  // holiday mode (30 November 2026): while it is on, her goal and her holiday reads wait here
  const { holiday: holidaySet, on: holidayIsOn } = useHoliday()
  const holiday =
    holidayIsOn && holidaySet ? { line: holidayProgressLine(holidaySet, books, today), note: HOLIDAY_GENTLE, reads: holidayReads(holidaySet, books) } : undefined
  // reaching the holiday goal keeps its beach badge in her extras, so a later holiday never loses it
  const beachWon = loaded && holidaySet ? withBeachWon(holidaySet, books, today) : null
  useEffect(() => {
    if (beachWon) updateExtras((now) => (now.holiday ? { ...now, holiday: withBeachWon(now.holiday, books, today) ?? now.holiday } : now))
  }, [beachWon?.w?.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const allGoals = useAllGoals(accountId)
  const treatLines = useTreatsWaiting({
    accountId,
    books,
    challenges: ownChallenges,
    extras: treatExtras,
    onExtras: saveTreatExtras,
    goals: allGoals,
    onOpenWishlist,
  })
  const musicWaiting = useMusicWaiting(books, today, soundVolume)
  // something waiting in 🎲 Games (Hanna, 5 December 2026): one quiet line. Bookbinding's and Book
  // post's dashboard lines went with those games (24 Dec 2026)
  const tidyLine = gamesWaitingLine(books, readingDays(books, kept), { garden: treatExtras.garden, pack: treatExtras.pack, opened: packetsOpened }, today, onOpenGames)
  // Packing's attic is full (Hanna, 5 Dec 2026): a line until she taps Got it
  // the New Year goal card (T-0174): from 1 January, once her saved goals have been read
  const freshYear = extrasHeard ? freshStartYear(treatExtras.goals, today) : null
  const freshStart =
    freshYear !== null ? (
      <FreshStartCard books={books} goals={treatExtras.goals} year={freshYear} accountId={accountId} today={today} onGoals={(f) => updateExtras((now) => ({ ...now, goals: f(now.goals) }))} />
    ) : null
  // 🔮 Predict your year (T-0253): the January guesses, or the 1 July sneak peek
  const predict = usePredictWaiting(books, accountId, today, extrasHeard)
  // 🌙 Sleep read of the month (T-0258): last month's sleep reads, until she picks the cosiest
  const sleepMonth = useSleepMonthWaiting(books, accountId, today, extrasHeard)
  // every Veg patch recipe cooked (T-0189): a line until the cookbook grows
  const vegLine = vegAllCookedLine(treatExtras.veg, onOpenVeg)
  const atticLine = atticFullLines(treatExtras.pack, treatExtras.attic === 1, () => updateExtras((now) => ({ ...now, attic: 1 })))
  // the season story (Hanna, 5 December 2026): the season just ended, from the new season's first day until seen
  const seasonWaiting = useSeasonStoryWaiting(books, today, { onShowBook, darts: darts.darts, dog: treatExtras.dog, garden: garden.garden, sint: treatExtras.sint, podcast: darts.podcast })
  const nothingWaiting =
    !musicWaiting &&
    !seasonWaiting &&
    toRate.length === 0 &&
    offers.length === 0 &&
    questions.length === 0 &&
    !sleepAsk &&
    freshBadges.length === 0 &&
    !wrapUp &&
    !christmasBatch &&
    !celebrationBatch &&
    !dustOff &&
    !creatureEgg &&
    !creatureEggs &&
    !seriesEgg &&
    !creatureDuplicate &&
    !creatureLevelUp &&
    !gardenWaiting &&
    !trouble &&
    treatLines.length === 0 &&
    !repair &&
    !holiday &&
    !somedayWaiting &&
    !freshStart &&
    !predict &&
    !sleepMonth &&
    !tidyLine &&
    !atticLine &&
    !vegLine &&
    !dartsWeek

  // nothing noted anywhere yet: the Tropes & characters block keeps out of the way
  const noTropes = tropesBlock(books).empty

  // welcome back after days without reading (T-0137, D-0105 §6–10); nothing while loading
  const welcome = loaded ? welcomeKind(books, today, kept) : 'none'
  const welcomeWay = useMemo(() => (welcome === 'full' ? welcomeBook(books, today) : null), [welcome, books, today])
  // the page's one toy: her shelf pet, or else her current pet, still, on the greeting card (T-0275)
  const pet = creatures.c.pets.find((p) => p.id === creatures.c.shelfPetId) ?? creatures.c.pet
  const [toyFailed, setToyFailed] = useState<string | null>(null)
  const toySrc = pet && creatureStill(pet.species, pet.stage, pet.shiny)
  const toy = toySrc && toySrc !== toyFailed ? { src: toySrc, onFail: () => setToyFailed(toySrc) } : null
  const shelfPet = !!creatures.c.shelfPetId && creatures.c.pets.some((p) => p.id === creatures.c.shelfPetId)
  // Your week on a Sunday (D-0105 §1–5), and this week's goal in Reading today the other days
  const sunday = isYourWeekDay(today)
  const week = useMemo(() => (sunday ? yourWeek(books, today, kept) : null), [sunday, books, today, kept])
  const { shop } = useBookshop(books, creatures.api.choices.log, accountId)
  const weekShown = !!week && hasWeek(week)
  const weekTrade = weekShown && shop.open ? tradeSince(shop, mondayOf(today)) : null
  const thisGoal = useMemo(() => (welcome === 'none' ? goalLine(books, today, kept) : null), [welcome, books, today, kept])

  const calendarNow = onOpenCalendar && (() => onOpenCalendar(localDay().slice(0, 7)))
  const blocks: Record<BlockId, React.ReactNode> = {
    monthgoal: <MonthGoalCard books={books} goals={treatExtras.goals} onOpen={open('goal')} />,
    upnext: <UpNextCard books={books} onShowBook={onShowBook} onUpdate={onUpdate} />,
    podcasts: <PodcastsCard podcasts={treatExtras.podcasts} onChange={(f, earn) => updateExtras((now) => withPodcasts(now, f, earn))} />,
    treehouse: <TreehouseCard treehouse={treatExtras.treehouse} hasPodcasts={!!treatExtras.podcasts?.length} onOpenVillage={onOpenVillage} />,
    night: <NightDashCard books={books} onOpenStats={onOpenStats} />,
    todaysgames: <TodaysGamesCard state={darts} onOpen={onOpenBracket} />,
    waiting: (
      <WaitingCard
        toRate={toRate}
        onAnswered={answered}
        onLater={putOffCard}
        offers={offers}
        onOfferStart={(row) => {
          if (row.offer.kind === 'start') onUpdate(row.offer.book.id, statusPatch(row.offer.book, 'reading'))
          dropOffer(row)
        }}
        onOfferWish={(row) => row.offer.kind === 'wish' && onAddWish?.(row.offer.query, () => dropOffer(row))}
        onOfferClose={dropOffer}
        questions={questions}
        sleepIds={sleepIds}
        sleepAsk={sleepAsk || undefined}
        onUpdate={onUpdate}
        onShowBook={onShowBook}
        newBadges={freshBadges}
        onSeenBadge={seeBadge}
        wrapUp={wrapUp}
        christmasBatch={christmasBatch}
        celebrationBatch={celebrationBatch}
        dustOff={dustOff}
        newRecord={newRecord}
        creatureEgg={creatureEgg}
        creatureEggs={creatureEggs}
        seriesEgg={seriesEgg}
        creatureDuplicate={creatureDuplicate}
        creatureLevelUp={creatureLevelUp}
        garden={gardenWaiting}
        wishDone={wishDone}
        trouble={trouble}
        treats={treatLines}
        repair={repair}
        holiday={holiday}
        someday={
          freshStart || predict || sleepMonth || somedayWaiting || tidyLine || atticLine || vegLine ? (
            <>
              {freshStart}
              {predict}
              {sleepMonth}
              {somedayWaiting}
              {tidyLine}
              {atticLine}
              {vegLine}
            </>
          ) : undefined
        }
        music={musicWaiting}
        season={seasonWaiting}
        awardNight={(() => {
          const y = awardNightYear(today)
          return hasAwardNight(books, y) ? <AwardNightCard books={books} year={y} accountId={accountId} onShowBook={onShowBook} /> : undefined
        })()}
        nominate={(b) => <AwardNominate book={b} accountId={accountId} prompt />}
        bonus={(b) => (
          // 🌳 Choice tree (T-0190): this finish's choice, while it waits
          <FinishBonus
            tree={treatExtras.tree}
            books={books}
            book={b}
            today={today}
            canSave={extrasHeard}
            onPick={(year, branch) => updateExtras((now) => ({ ...now, tree: pickBranch(now.tree, books, year, branch, today) }))}
          />
        )}
        dartsWeek={
          dartsWeek || dartsSize ? (
            <>
              {dartsWeek && <DartsWeekCard state={darts} onNone={() => setWeekNone(true)} />}
              {dartsSize && (
                <div className="darts-week-card">
                  <FieldSize window={dartsSize} today={darts.today} entries={dartsEntries} onChange={setDartsEntries} heading="h3" />
                </div>
              )}
            </>
          ) : undefined
        }
      />
    ),
    creatures: (
      <CreaturesCard
        c={creatures.c}
        onFeed={creatures.feed}
        onOpen={onOpenCreatures ? () => onOpenCreatures() : undefined}
        onHatch={hatchEgg}
        onHatchMilestone={hatchMilestone}
      />
    ),
    garden: <GardenCard garden={garden.garden} onOpen={onOpenGarden} />,
    readingtoday: (
      <ReadingTodayCard
        books={books}
        onShowBook={onShowBook}
        onUpdate={onUpdate}
        onOpenCalendar={calendarNow}
        onOpenMap={onOpenMap ?? onOpenStats}
        welcomeLine={welcome === 'short' && !shelfPet ? WELCOME_LINE : null}
        goalLine={thisGoal}
        darts={darts}
        onOpenDarts={onOpenDarts}
        onOpenBracket={onOpenBracket}
        onOpenOrchestra={onOpenOrchestra}
        // "Still in the mood for this one?" (T-0294), once her switches are known
        askStill={loaded && extrasKnown !== 'waiting' && slowOn(treatExtras.slow, 'q')}
      />
    ),
    yourweek: (
      <YourWeekCard
        week={weekShown ? week : null}
        goalMet={weekShown && lastGoalMet(books, today, kept)}
        goal={weekShown ? weekGoal(books, today, kept) : null}
        den={weekShown && (creatures.c.pet || creatures.c.pets.length > 0) ? denLine(hatchedThisWeek(creatures.c.pets, today), creatures.c.week.total) : null}
        shop={weekTrade ? shopLine(weekTrade.copies, weekTrade.coins) : null}
        onShowBook={onShowBook}
        onOpenCalendar={onOpenCalendar && (() => onOpenCalendar(localDay().slice(0, 7)))}
        onOpenCreatures={onOpenCreatures && (() => onOpenCreatures())}
        onOpenOrchestra={onOpenOrchestra}
        onOpenShop={requestBookshop}
      />
    ),
    // Today in your world, Pick of the day and Added today left the dashboard (T-0141, D-0109)
    yourworld: null,
    pick: null,
    recent: null,
    // December only (T-0146): the doors her reading opens
    advent: <AdventCard books={books} seasonal={seasonal} onDressUp={onDressUp} />,
    // celebration days only (Hanna, 29 November 2026)
    celebration: <CelebrationCard books={books} settings={celebrationSettings} loaded={loaded} onShowBook={onShowBook} />,
    // the shop that trades while she is away (D-0084); "Open ›" opens it over the dashboard
    bookshop: (
      <BookshopCard
        books={books}
        log={creatures.api.choices.log}
        record={creatures.api.choices.record}
        accountId={accountId}
        onShowBook={onShowBook}
        pet={creatures.c.pets.find((p) => p.id === creatures.c.shelfPetId) ?? creatures.c.pet}
      />
    ),
    badges: <BadgesCard books={books} extras={badgeExtras} />,
    tropes: <TropesCard books={books} onShowBook={onShowBook} />,
    covers: <CoverWallCard books={books} onShowBook={onShowBook} />,
    world: <BooksWorldMapCard books={books} onShowBook={onShowBook} />,
    // one row per monthly challenge (T-0126, D-0094)
    challenge: (
      <ThisMonthChallenges
        books={books}
        own={ownChallenges.filter((c) => isMonthly(c) && c.year === new Date().getFullYear())}
        onShowBook={onShowBook}
        onOpen={open('monthly')}
        sd={treatExtras.sdMonth}
      />
    ),
    // the one block about her reading left on the dashboard (D-0060); the charts are on the Stats page
    myyear: <MyYearCard books={books} accountId={accountId} onOpen={onOpenStats} onShowBook={onShowBook} />,
    next: <ReadNextCard books={books} onShowBook={onShowBook} />,
    newforyou: <NewForYouCard books={books} accountId={accountId} onAdd={onAdd ?? (() => {})} />,
    reading: <CurrentlyReadingCard books={books} onShowBook={onShowBook} />,
    series: <SeriesCard books={books} onShowBook={onShowBook} />,
    calendar: <Calendar books={books} onShowBook={onShowBook} onOpen={onOpenCalendar} onUpdate={onUpdate} />,
    pile: <PileCard books={books} onShowBook={onShowBook} onOpenSomeday={onOpenSomeday} pets={creatures.c.pets} guest={guestId(treatExtras.sdMonth, books)} />,
    village: (
      <VillageCard
        books={books}
        onOpenVillage={onOpenVillage}
        onShowBook={onShowBook}
        onAddUpNext={onAddUpNext}
        record={treatExtras.village}
        onNote={(s) => updateExtras((now) => ({ ...now, village: noteSuggestion(now.village, s, books) }))}
        canNote={extrasHeard}
        tree={treatExtras.tree}
      />
    ),
    onthisday: <OnThisDayCard books={books} onShowBook={onShowBook} />,
    // only the books away a month or more (T-0124)
    lent: <LentCard books={longLent(books)} onShowBook={onShowBook} />,
    again: <AgainCard books={books} onShowBook={onShowBook} onUpdate={onUpdate} />,
    // Top 5 and the spice meter in one block, with a switch
    top: <RatingsCard books={books} onShowBook={onShowBook} />,
    fact: <FactCard books={books} seen={factMark} dartsDays={dartsDays} />,
    pace: <PaceCard books={books} onShowBook={onShowBook} />,
    authors: <AuthorsCard books={books} />,
    wrapped: <WrappedCard books={books} onShowBook={onShowBook} onPlay={setStoryYear} />,
    bingo: <ChallengeRingCard id="bingo" books={books} swaps={badgeExtras.swaps} onOpen={onOpenChallenges} />,
    alphabet: <ChallengeRingCard id="alphabet" books={books} onOpen={onOpenChallenges} />,
  }

  /** a block with nothing to say today (T-0124): it simply hides, and nothing names it (D-0109) */
  const quiet = (id: BlockId) =>
    (id === 'waiting' && nothingWaiting) ||
    // a set month goal stands on the greeting card (T-0275)
    (id === 'monthgoal' && !!treatExtras.goals?.m) ||
    (id === 'yourweek' && !weekShown) ||
    (id === 'onthisday' && onThisDay(books).length === 0) ||
    (id === 'lent' && longLent(books).length === 0) ||
    (id === 'tropes' && noTropes) ||
    (id === 'advent' && !adventSeason(localDay())) ||
    (id === 'celebration' && celebrationQuiet) ||
    (id === 'todaysgames' && gamesToday === 0)
  /** shown: always while arranging, else unless quiet */
  const showing = (id: BlockId) => arranging || !quiet(id)
  // folding away by itself (Hanna, 3 Dec 2026): the blocks with something to say today are noted
  // as shown; only daily blocks fold (into Fun & extras, T-0272), never in Arrange, never her favourites
  const onDash = SECTION_IDS.flatMap((s) => layout.sections[s].flat()).filter((id) => !quiet(id))
  const onDashKey = onDash.join(' ')
  useEffect(() => {
    setUses((u) => {
      const next = noteShown(u, onDash, today)
      if (next !== u) saveUses(next)
      return next
    })
    // onDash is a new list every render: its key says when it really changed
  }, [onDashKey, today])
  const foldedIds = arranging
    ? []
    : foldedAway(usesAtOpen, layout.sections.today.flat().filter((id) => !quiet(id)), today, layout.favourites)
  /** shown in this section: a daily block folded away shows in Fun & extras instead of Today */
  const visibleIn = (section: SectionId) => (id: BlockId) => showing(id) && (section === 'fun' || !foldedIds.includes(id))
  /** she tapped a block: its two weeks start again (it comes back to Today the next time the dashboard opens) */
  const used = (id: BlockId) =>
    setUses((u) => {
      const next = noteUsed(u, id, today)
      if (next !== u) saveUses(next)
      return next
    })
  // morning or evening (Hanna, 29 Nov 2026): the day strip's words; the blocks keep their order (T-0272)
  const part = useDayPart()
  /** the daily blocks folded away, each in the column it has in Today: shown after the fun blocks */
  const foldedCols = layout.sections.today.map((col) => col.filter((id) => foldedIds.includes(id))) as Columns
  const columnsOf = (section: SectionId): BlockId[][] => {
    const cols = layout.sections[section]
    if (section === 'today') return narrow ? [singleColumn(cols)] : cols
    return narrow ? [[...singleColumn(cols), ...singleColumn(foldedCols)]] : [[...cols[0], ...foldedCols[0]], [...cols[1], ...foldedCols[1]]]
  }
  /** what Fun & extras holds today: its blocks with something to say, and the daily blocks folded into it */
  const funCount = layout.sections.fun.flat().filter(showing).length + foldedIds.length
  const scroller = () => root.current

  /** The drop place under the pointer: the section it is over, then before the first block whose middle is below it. */
  const dropAt = (x: number, y: number, id: BlockId): Drop | null => {
    const grids = [...(root.current?.querySelectorAll<HTMLElement>('.dash-section-grid') ?? [])]
    if (!grids.length) return null
    const vdist = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      return y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
    }
    const grid = grids.reduce((best, el) => (vdist(el) < vdist(best) ? el : best), grids[0])
    const section = grid.dataset.section as SectionId
    const cols = [...grid.querySelectorAll<HTMLElement>(':scope > .dash-column')]
    if (!cols.length) return null
    const dist = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      return x < r.left ? r.left - x : x > r.right ? x - r.right : 0
    }
    const visual = cols.reduce((best, el, i) => (dist(el) < dist(cols[best]) ? i : best), 0)
    const others = [...cols[visual].querySelectorAll<HTMLElement>(':scope > .dash-block')].filter(
      (el) => el.dataset.block !== id,
    )
    const rest = hideBlock(layout, id)
    const before = others.find((el) => {
      const r = el.getBoundingClientRect()
      return y < r.top + r.height / 2
    })
    if (before) {
      const place = placeOf(rest, before.dataset.block as BlockId)
      return place && { ...place, marker: before.dataset.block! }
    }
    const last = others.at(-1)
    const end = `end:${section}:${visual}`
    if (last) {
      const place = placeOf(rest, last.dataset.block as BlockId)
      return place && { section, column: place.column, index: place.index + 1, marker: end }
    }
    return { section, column: visual as 0 | 1, index: 0, marker: end }
  }

  const favColumns = narrow ? 1 : 2

  /**
   * The drop place in Favourites (T-0020): only the Favourites grid counts, so a
   * drag over a section keeps its line at the nearest Favourites place. Column
   * c, before the block at row r (counted without the dragged one), is list
   * place 2r + c of the others (r with one column); past the end it is the end,
   * and the line shows at the end of the column where the end is.
   */
  const favDropAt = (x: number, y: number, id: BlockId): FavDrop | null => {
    const grid = root.current?.querySelector<HTMLElement>('.dash-favourites-grid')
    const cols = [...(grid?.querySelectorAll<HTMLElement>(':scope > .dash-column') ?? [])]
    if (!cols.length) return null
    const dist = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      return x < r.left ? r.left - x : x > r.right ? x - r.right : 0
    }
    const visual = cols.reduce((best, el, i) => (dist(el) < dist(cols[best]) ? i : best), 0)
    const others = [...cols[visual].querySelectorAll<HTMLElement>(':scope > .dash-block')].filter(
      (el) => el.dataset.favourite !== id,
    )
    const row = others.findIndex((el) => {
      const r = el.getBoundingClientRect()
      return y < r.top + r.height / 2
    })
    const count = layout.favourites.length - 1
    const r = row < 0 ? others.length : row
    const index = favColumns === 2 ? 2 * r + visual : r
    if (index >= count) return { index: count, marker: `fav-end:${favColumns === 2 ? count % 2 : 0}` }
    return { index, marker: row < 0 ? `fav-end:${visual}` : others[row].dataset.favourite! }
  }

  // the screen-reader line in Favourites, and the handle to focus again after a key move
  const [favSay, setFavSay] = useState('')
  const refocus = useRef<BlockId | null>(null)
  /** A Hidden chip was restored (Enter): after re-render, focus moves to the next chip or to the block's handle (T-0044, F7). */
  const restoreFocus = useRef<{ nextId: BlockId | null; blockId: BlockId } | null>(null)
  useEffect(() => {
    const id = refocus.current
    if (!id) return
    refocus.current = null
    root.current?.querySelector<HTMLElement>(`.dash-favourites-grid [data-favourite="${id}"] .block-handle`)?.focus()
  }, [layout])
  useEffect(() => {
    const r = restoreFocus.current
    if (!r) return
    restoreFocus.current = null
    const chip = r.nextId
      ? root.current?.querySelector<HTMLElement>(`.dash-hidden [data-hidden="${r.nextId}"]`)
      : null
    if (chip) return chip.focus()
    root.current
      ?.querySelector<HTMLElement>(`.dashboard-grid [data-block="${r.blockId}"] .block-handle`)
      ?.focus()
  }, [layout])
  const say = (text: string) => {
    if (text !== favSay) return setFavSay(text)
    // the same words again: clear first, so they are read again
    setFavSay('')
    setTimeout(() => setFavSay(text), 50)
  }
  /** Puts a new Favourites order in place and says where the block went; nothing when nothing moved. */
  const moveInFavourites = (id: BlockId, next: typeof layout) => {
    if (next.favourites.every((x, i) => x === layout.favourites[i])) return false
    setLayout(next)
    const place = favouritePlace(next, id, favColumns)!
    say(
      favColumns === 2
        ? `${BLOCKS[id]}: ${place.column === 0 ? 'left' : 'right'} column, row ${place.row + 1} of the favourites.`
        : `${BLOCKS[id]}: place ${place.index + 1} of ${next.favourites.length} in the favourites.`,
    )
    return true
  }

  const handleProps = (id: BlockId, from: Drag['place'] = 'section') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current = { x: e.clientX, y: e.clientY, scroll: scroller()?.scrollTop ?? 0 }
      setDrag({ id, dx: 0, dy: 0, place: from, drop: null } as Drag)
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (drag?.id !== id || drag.place !== from) return
      // scroll along near the top and bottom edges
      const el = scroller()
      if (el) {
        if (e.clientY < 80) el.scrollTop -= 14
        else if (e.clientY > window.innerHeight - 60) el.scrollTop += 14
      }
      const scrolled = (el?.scrollTop ?? 0) - start.current.scroll
      const moved = { id, dx: e.clientX - start.current.x, dy: e.clientY - start.current.y + scrolled }
      setDrag(
        from === 'favourites'
          ? { ...moved, place: from, drop: favDropAt(e.clientX, e.clientY, id) }
          : { ...moved, place: from, drop: dropAt(e.clientX, e.clientY, id) },
      )
    },
    onPointerUp: () => {
      if (drag?.id === id && drag.place === from && drag.drop) {
        if (drag.place === 'favourites') moveInFavourites(id, moveFavouriteTo(layout, id, drag.drop.index))
        else setLayout(moveBlock(layout, id, drag.drop.section, drag.drop.column, drag.drop.index))
      }
      setDrag(null)
    },
    onPointerCancel: () => setDrag(null),
    // without a pointer: arrow keys move the block; with Shift, up and down go to the next section
    onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (from === 'favourites') {
        // within Favourites: by row and column; Shift does nothing (there is no other section)
        if (e.shiftKey || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        if (moveInFavourites(id, stepFavourite(layout, id, e.key as ArrowKey, favColumns))) {
          e.preventDefault()
          refocus.current = id
        }
        return
      }
      const place = placeOf(layout, id)
      if (!place) return
      const s = SECTION_IDS.indexOf(place.section)
      const to =
        e.shiftKey && e.key === 'ArrowUp' && s > 0
          ? { section: SECTION_IDS[s - 1], column: place.column, index: 999 }
          : e.shiftKey && e.key === 'ArrowDown' && s < SECTION_IDS.length - 1
            ? { section: SECTION_IDS[s + 1], column: place.column, index: 0 }
            : e.key === 'ArrowUp' && !e.shiftKey
              ? { ...place, index: place.index - 1 }
              : e.key === 'ArrowDown' && !e.shiftKey
                ? { ...place, index: place.index + 1 }
                : e.key === 'ArrowLeft' && !narrow
                  ? { ...place, column: 0 as const }
                  : e.key === 'ArrowRight' && !narrow
                    ? { ...place, column: 1 as const }
                    : null
      if (!to || to.index < 0) return
      e.preventDefault()
      setLayout(moveBlock(layout, id, to.section, to.column, to.index))
    },
  })

  const shown = SECTION_IDS.some((s) => layout.sections[s].flat().some(showing))
  const favFolded = layout.folded.includes('favourites') && !arranging
  /** the section she just opened: its blocks fade in, only then (T-0275) */
  const [justOpened, setJustOpened] = useState<'fun' | 'favourites' | null>(null)
  const fold = (id: 'fun' | 'favourites') => {
    setJustOpened(layout.folded.includes(id) ? id : null)
    setLayout(toggleFold(layout, id))
  }
  /** ☆ / ★ in the block tools while arranging: a favourite also shows on top */
  const star = (id: BlockId) => {
    const on = layout.favourites.includes(id)
    return (
      <button
        className={`btn icon small block-star${on ? ' on' : ''}`}
        aria-pressed={on}
        aria-label={on ? `Take ${BLOCKS[id]} out of the favourites` : `Add ${BLOCKS[id]} to the favourites`}
        title={on ? 'Favourite' : 'Make a favourite'}
        onClick={() => setLayout(toggleFavourite(layout, id))}
      >
        {on ? '★' : '☆'}
      </button>
    )
  }
  return (
    <div className="dashboard" ref={root}>
      {wrapOpen && (
        <WrapUpCard books={books} year={wrapOpen.year} month={wrapOpen.month} onShowBook={onShowBook} onClose={() => setWrapOpen(null)} />
      )}
      {storyYear !== null && (
        <YearStory books={books} year={storyYear} onShowBook={onShowBook} onClose={() => setStoryYear(null)} accountId={accountId} darts={darts.darts} dog={treatExtras.dog} podcast={darts.podcast} awards={treatExtras.awards} />
      )}
      {/* the shop over the dashboard, for More › Bookshop and the bookshop line (T-0124) */}
      <BookshopHost books={books} log={creatures.api.choices.log} record={creatures.api.choices.record} accountId={accountId} />
      {/* the full welcome back, above everything: not a block, so not in arrange mode (T-0137) */}
      {welcome === 'full' && !arranging && <WelcomeCard way={welcomeWay} onShowBook={onShowBook} />}
      <div className={`dashboard-bar${arranging ? ' arranging' : toy ? ' with-toy' : ''}`} ref={arrangeBar}>
        {arranging ? (
          <>
            <div className="dashboard-bar-actions">
              <button className="btn small" onClick={() => setLayout(resetLayout(layout))}>
                Reset
              </button>
              <button
                className="btn small primary"
                onClick={() => {
                  setArranging(false)
                  setFavSay('')
                }}
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <button className="btn small" onClick={() => setArranging(true)}>
            <span aria-hidden>⠿</span> Arrange
          </button>
        )}
      </div>
      {/* the top: this part of the day and the challenge rings; not a block, so not in Arrange */}
      {!arranging && (
        <DayStrip
          part={part}
          books={books}
          own={ownChallenges}
          swaps={badgeExtras.swaps}
          goal={treatExtras.goals?.m}
          toy={toy}
          loaded={loaded}
          onShowBook={onShowBook}
          onOpenCalendar={calendarNow}
          onOpenChallenges={onOpenChallenges}
          dogName={treatExtras.dog?.n}
          onOpenNight={onOpenNight}
          dartsDays={dartsDays}
          concerts={treatExtras.concerts}
        />
      )}
      {!shown && <p className="muted dashboard-empty">Every block is hidden. Press Arrange to add some back.</p>}
      {(layout.favourites.length > 0 || arranging) && (
        <section className="dash-section dash-favourites" aria-labelledby="section-favourites">
          <button
            type="button"
            className="dash-section-head"
            aria-expanded={!favFolded}
            onClick={() => fold('favourites')}
            disabled={arranging}
          >
            <h2 id="section-favourites">★ Favourites</h2>
            <span className={`dash-section-fold${favFolded ? '' : ' open'}`} aria-hidden>
              ▸
            </span>
          </button>
          {!favFolded &&
            (layout.favourites.length === 0 ? (
              <p className="muted small-text dash-favourites-empty">Star blocks with ☆ to see them here, on top.</p>
            ) : (
              // the favourites also stay in their own section; these copies move only within Favourites (T-0020)
              <div className={`dashboard-grid dash-favourites-grid${arranging ? ' arranging' : ''}${justOpened === 'favourites' ? ' dash-just-opened' : ''}`}>
                {(narrow ? [singleColumn(favouriteColumns(layout))] : favouriteColumns(layout)).map((col, visual) => (
                  <div className="dash-column" key={visual}>
                    {col.filter(showing).map((id) => {
                      const moving = drag?.place === 'favourites' && drag.id === id
                      const marked = drag?.place === 'favourites' && drag.drop?.marker === id
                      return (
                        <div
                          key={id}
                          data-favourite={id}
                          data-tint={BLOCK_TINT[id]}
                          className={`dash-block${moving ? ' moving' : ''}${marked ? ' drop-before' : ''}`}
                          style={moving ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
                          onClickCapture={arranging ? undefined : () => used(id)}
                        >
                          {arranging && (
                            <div className="block-tools">
                              <button
                                className="btn icon small block-handle"
                                aria-label={`Move ${BLOCKS[id]} within the favourites: drag it, or use the arrow keys`}
                                title="Drag to move"
                                {...handleProps(id, 'favourites')}
                              >
                                <span aria-hidden>⠿</span>
                              </button>
                              {star(id)}
                            </div>
                          )}
                          {blocks[id]}
                        </div>
                      )
                    })}
                    {drag?.place === 'favourites' && drag.drop?.marker === `fav-end:${visual}` && (
                      <div className="drop-end" aria-hidden />
                    )}
                  </div>
                ))}
              </div>
            ))}
          {arranging && (
            <p className="visually-hidden" role="status" aria-live="polite">
              {favSay}
            </p>
          )}
        </section>
      )}
      {SECTION_IDS.map((section) => {
        const visible = visibleIn(section)
        const ids = columnsOf(section).flat().filter(visible)
        // outside Arrange an empty section stays out of the way; while arranging both stay open to drop blocks into
        if (ids.length === 0 && !arranging) return null
        // the daily blocks need no heading: the whole dashboard is about today (T-0122)
        if (section === 'today' && !arranging)
          return (
            <section key={section} className="dash-section" aria-label={SECTIONS[section]}>
              <div className={`dashboard-grid dash-section-grid${drag ? ' dragging' : ''}`} data-section={section}>
                {columnsOf(section).map((col, visual) => (
                  <div className="dash-column" key={visual}>
                    {col.filter(visible).map((id) => (
                      <div key={id} data-block={id} data-tint={BLOCK_TINT[id]} className="dash-block" onClickCapture={() => used(id)}>
                        {blocks[id]}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )
        // Fun & extras starts folded and remembers (T-0272); while arranging every section is open
        const folded = section === 'fun' && layout.folded.includes('fun') && !arranging
        return (
          <section key={section} className="dash-section" aria-labelledby={`section-${section}`}>
            <button
              type="button"
              className={`dash-section-head${section === 'fun' ? ' dash-fun-head' : ''}`}
              aria-expanded={!folded}
              onClick={() => section === 'fun' && fold('fun')}
              disabled={arranging}
            >
              <h2 id={`section-${section}`}>
                {/* the count shows folded and open, so the pill keeps its width; no count while arranging.
                    A screen reader hears "Fun & extras, 8 blocks" */}
                {arranging ? (
                  SECTIONS[section]
                ) : (
                  <>
                    <span className="visually-hidden">{`${SECTIONS[section]}, ${funCount} ${funCount === 1 ? 'block' : 'blocks'}`}</span>
                    <span aria-hidden>{`${SECTIONS[section]} (${funCount})`}</span>
                  </>
                )}
              </h2>
              <span className={`dash-section-fold${folded ? '' : ' open'}`} aria-hidden>
                ▸
              </span>
            </button>
            {!folded && (
              <div
                className={`dashboard-grid dash-section-grid${arranging ? ' arranging' : ''}${drag ? ' dragging' : ''}${justOpened === section ? ' dash-just-opened' : ''}`}
                data-section={section}
              >
                {columnsOf(section).map((col, visual) => (
                  <div className="dash-column" key={visual}>
                    {col.filter(visible).map((id) => {
                      const moving = drag?.place === 'section' && drag.id === id
                      const marked = drag?.place === 'section' && drag.drop?.marker === id
                      return (
                        <div
                          key={id}
                          data-block={id}
                          data-tint={BLOCK_TINT[id]}
                          className={`dash-block${moving ? ' moving' : ''}${marked ? ' drop-before' : ''}`}
                          style={moving ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
                          onClickCapture={arranging ? undefined : () => used(id)}
                        >
                          {arranging && (
                            <div className="block-tools">
                              <button
                                className="btn icon small block-handle"
                                aria-label={`Move ${BLOCKS[id]}: drag it, or use the arrow keys (Shift for another section)`}
                                title="Drag to move"
                                {...handleProps(id)}
                              >
                                <span aria-hidden>⠿</span>
                              </button>
                              {star(id)}
                              <button
                                className="btn icon small"
                                aria-label={`Hide ${BLOCKS[id]}`}
                                title="Hide"
                                onClick={() => setLayout(hideBlock(layout, id))}
                              >
                                <EyeOff />
                              </button>
                            </div>
                          )}
                          {blocks[id]}
                        </div>
                      )
                    })}
                    {drag?.place === 'section' && drag.drop?.marker === `end:${section}:${visual}` && (
                      <div className="drop-end" aria-hidden />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
      {/* hidden by her in Arrange: listed at the bottom, each with Show to bring it back (Hanna, 3 Dec 2026) */}
      {arranging && layout.hidden.length > 0 && (
        <section className="dash-hidden" aria-labelledby="dash-hidden-head">
          <h2 id="dash-hidden-head" className="muted small-text">
            Hidden:
          </h2>
          <ul className="dash-hidden-list">
            {layout.hidden.map((id, i) => (
              <li key={id}>
                <span>{BLOCKS[id]}</span>
                <button
                  data-hidden={id}
                  className="btn small"
                  aria-label={`Show ${BLOCKS[id]}`}
                  onClick={() => {
                    restoreFocus.current = { nextId: layout.hidden[i + 1] ?? null, blockId: id }
                    setLayout(showBlock(layout, id))
                  }}
                >
                  Show
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** An eye with a line through it: the Hide button in Arrange. */
function EyeOff() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      <line x1="3" y1="3" x2="21" y2="21" />
    </svg>
  )
}

/** Top 5 and the spice meter in one block, with a Stars | Spice switch. */
export function RatingsCard({ books, onShowBook }: Props) {
  const [kind, setKind] = useState<'stars' | 'spice'>('stars')
  const switcher = (
    <div className="segmented" role="group" aria-label="Stars or spice">
      {(['stars', 'spice'] as const).map((k) => (
        <button
          key={k}
          type="button"
          className={kind === k ? 'active' : undefined}
          aria-pressed={kind === k}
          onClick={() => setKind(k)}
        >
          {k === 'stars' ? '★ Stars' : '🌶️ Spice'}
        </button>
      ))}
    </div>
  )
  return kind === 'stars' ? (
    <TopRatedCard books={books} onShowBook={onShowBook} switcher={switcher} />
  ) : (
    <SpiceCard books={books} onShowBook={onShowBook} switcher={switcher} />
  )
}

// ---------------------------------------------------------------------------

/** All time / Year / Month, for the blocks that look at a period. */
export function PeriodTabs({ pick, onPick }: { pick: PeriodPick; onPick: (pick: PeriodPick) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Period">
      {(['month', 'year', 'all'] as const).map((k) => (
        <button
          key={k}
          className={pick.kind === k ? 'active' : ''}
          aria-pressed={pick.kind === k}
          onClick={() => onPick({ ...pick, kind: k })}
        >
          {k === 'all' ? 'All time' : k === 'year' ? 'Year' : 'Month'}
        </button>
      ))}
    </div>
  )
}

/** Which year, or which month, of the period picked. */
export function PeriodSelect({
  books,
  pick,
  onPick,
}: {
  books: Book[]
  pick: PeriodPick
  onPick: (pick: PeriodPick) => void
}) {
  const { kind, year, month } = pick
  const setYear = (y: number) => onPick({ ...pick, year: y })
  const setMonth = (m: number) => onPick({ ...pick, month: m })
  const years = useMemo(() => readingYears(books), [books])
  const step = (by: number) => {
    const d = new Date(year, month - 1 + by, 1)
    onPick({ ...pick, year: d.getFullYear(), month: d.getMonth() + 1 })
  }
  if (kind === 'all') return null
  return (
    <div className="period-pick">
      {kind === 'month' && (
        <button className="btn icon small" aria-label="Previous month" onClick={() => step(-1)}>
          ‹
        </button>
      )}
      {kind === 'month' && (
        <select
          className="input"
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          aria-label="Month"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {monthName(i + 1)}
            </option>
          ))}
        </select>
      )}
      <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
        {(years.includes(year) ? years : [...years, year].sort((a, b) => b - a)).map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      {kind === 'month' && (
        <button className="btn icon small" aria-label="Next month" onClick={() => step(1)}>
          ›
        </button>
      )}
    </div>
  )
}

/** Her five favourites (#100): the best-rated books she finished, of all time, a year or a month. */
function TopRatedCard({ books, onShowBook, switcher }: Props & { switcher?: React.ReactNode }) {
  const now = new Date()
  const [pick, setPick] = useState<PeriodPick>({ kind: 'all', year: now.getFullYear(), month: now.getMonth() + 1 })
  const top = useMemo(() => topRated(books, toPeriod(pick)), [books, pick])
  return (
    <section className="dash-card top-card" aria-labelledby="top-title">
      <div className="dash-card-head">
        <h2 id="top-title">{switcher ? 'My ratings' : 'Top 5'}</h2>
        {switcher}
        <PeriodTabs pick={pick} onPick={setPick} />
      </div>
      <PeriodSelect books={books} pick={pick} onPick={setPick} />
      {top.length === 0 ? (
        <p className="muted small-text">
          No rated books {periodLabel(pick) === 'all time' ? 'yet' : periodLabel(pick)}.
        </p>
      ) : (
        <ol className="top-list">
          {top.map((b, i) => (
            <li key={b.id}>
              <span className="top-place">{i + 1}</span>
              <button className="cover-btn" aria-label={b.title} onClick={() => onShowBook(b.id)}>
                <Cover book={b} small />
              </button>
              <span className="top-info">
                <button className="link-btn" onClick={() => onShowBook(b.id)}>
                  {b.title}
                </button>
                <span className="top-ratings">
                  <StarRating value={b.rating} size="small" />
                  {b.spice ? <StarRating kind="spice" value={b.spice} size="small" /> : null}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------

function ReadNextCard({ books, onShowBook }: Props) {
  const choices = useMemo(() => readNextChoices(books), [books])
  // the smarter 🎲 (Hanna, 27 Dec 2026): a bigger chance for the books that fit her, and a line why
  const chances = useMemo(() => nextChances(books, choices), [books, choices])
  const [pickedId, setPickedId] = useState<string | null>(null)
  const picked = choices.find((b) => b.id === pickedId)
  const why = picked && chances.get(picked.id)?.why
  // on a phone this opens the Storytel app (#65)
  const storytel = picked && storytelLink(picked)
  const pick = () => setPickedId(pickReadNextSmart(choices, chances, pickedId)?.id ?? null)

  return (
    <section className="dash-card next-card" aria-labelledby="next-title">
      <div className="dash-card-head">
        <h2 id="next-title">What next?</h2>
      </div>
      {picked ? (
        <div className="next-book">
          <button type="button" className="cover-btn" aria-label={`Open ${picked.title}`} onClick={() => onShowBook(picked.id)}>
            <Cover book={picked} />
          </button>
          <div>
            <p className="next-title">
              <button type="button" className="link-btn" onClick={() => onShowBook(picked.id)}>
                {picked.title}
              </button>
            </p>
            {picked.authors.length > 0 && <p className="muted">{picked.authors.join(', ')}</p>}
            {why && <p className="small-text next-why">{why}</p>}
            <div className="next-actions">
              <button className="btn primary" onClick={() => onShowBook(picked.id)}>
                Show on the shelf
              </button>
              {storytel && (
                <a className="btn storytel-link" href={storytel} target="_blank" rel="noopener noreferrer">
                  <span aria-hidden>▶</span> Open in Storytel
                </a>
              )}
              {choices.length > 1 && (
                <button className="btn" onClick={pick}>
                  🎲 Another
                </button>
              )}
            </div>
          </div>
        </div>
      ) : choices.length ? (
        <>
          <p className="muted">
            {choices.length} {choices.length === 1 ? 'book is' : 'books are'} waiting.
          </p>
          <button className="btn primary" onClick={pick}>
            🎲 Pick my next book
          </button>
        </>
      ) : (
        <p className="muted">No unread books waiting on the shelf.</p>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------

/**
 * The calendar (#59, #76, #82, #89, #92): what Hanna read, started and
 * finished on each day of a month. Tapping a day (anywhere in it) shows that
 * day; below are the books started and finished that month.
 */
/** class for a book finished, started or read on (continued) on a calendar day */
function Calendar({
  books,
  onShowBook,
  onOpen,
  onUpdate,
}: Props & {
  onOpen?: (month: string) => void
  onUpdate?: (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void
}) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  /** which book is on top of each day's pile; new each time the dashboard opens */
  const [shuffle] = useState(() => Math.floor(Math.random() * 1000))
  /** the day picked, in the month shown */
  const [picked, setPicked] = useState<number | null>(null)
  const byDay = useMemo(() => monthEntries(books, year, month), [books, year, month])
  const kept = useKeptDays()
  const repaired = useRepairedDays()
  const started = useMemo(() => startedIn(books, year, month), [books, year, month])
  const finished = useMemo(() => finishedIn(books, year, month), [books, year, month])
  // the dashboard is about today (T-0121): this week only; the month is one tap away on the Calendar page
  const weeks = monthWeeks(year, month).filter((w) => w.includes(now.getDate()))
  const isToday = (d: number) => year === now.getFullYear() && month === now.getMonth() + 1 && d === now.getDate()
  const isFuture = (d: number) => new Date(year, month - 1, d) > now
  const name = monthName(month)

  return (
    <section className="dash-card calendar-card" aria-labelledby="calendar-title">
      <div className="dash-card-head">
        <h2 id="calendar-title">This week</h2>
        <OpenLink onOpen={onOpen && (() => onOpen(`${year}-${String(month).padStart(2, '0')}`))} label="Calendar" />
      </div>
      <table className="calendar">
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, i) => (
            <tr key={i}>
              {week.map((d, j) => {
                const entries = d ? (byDay.get(d) ?? []) : []
                // a kept day (T-0143, D-0110): read in a book she removed, a quiet mark with no book
                const keptOnly = !!d && entries.length === 0 && kept.has(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
                // a repaired day (skip days): a quiet 🛡️, no book, no pages
                const shield = !!d && entries.length === 0 && !keptOnly && repaired.has(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
                const story = keptOnly ? 'you read' : shield ? 'repaired with a skip day' : entries.map((e) => `${e.book.title}, you ${dayStory(e)}`).join('; ')
                return (
                  <td
                    key={j}
                    className={[
                      !d && 'outside',
                      d && isToday(d) && 'today',
                      entries.length && 'has-books',
                      d && d === picked && 'picked',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {d && (
                      // the whole day is the button; the covers don't lead to the shelf (#82, #89)
                      <button
                        className="day-cell"
                        disabled={isFuture(d)}
                        aria-pressed={d === picked}
                        aria-label={`${d} ${name}${story ? `: ${story}` : ''}`}
                        onClick={() => setPicked(d === picked ? null : d)}
                      >
                        <span className="day-number">
                          {d}
                          {keptOnly && (
                            <span className="day-marks" aria-hidden>
                              ✓
                            </span>
                          )}
                          {shield && (
                            <span className="day-marks" aria-hidden>
                              🛡️
                            </span>
                          )}
                        </span>
                        {/* one book shows its cover; more lie in a pile that grows with each
                            book, so a day keeps the same size however much was read (#102) */}
                        {entries.length === 1 ? (
                          <span className={`day-cover${mark(entries[0])}`}>
                            <Cover book={entries[0].book} small />
                          </span>
                        ) : entries.length > 1 ? (
                          (() => {
                            const pile = dayPile(entries, d, shuffle)
                            const top = pile[pile.length - 1]
                            return (
                              <span className={`day-cover day-pile${mark(top)}`} aria-hidden>
                                {pile.map((e, i) => (
                                  <span
                                    key={e.book.id}
                                    className={i === pile.length - 1 ? 'pile-sheet pile-top' : 'pile-sheet'}
                                    style={{ '--layer': pile.length - 1 - i } as React.CSSProperties}
                                  >
                                    <Cover book={e.book} small />
                                  </span>
                                ))}
                                {entries.length > PILE && <span className="pile-more">+{entries.length - PILE}</span>}
                              </span>
                            )
                          })()
                        ) : null}
                      </button>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {picked !== null ? (
        <DayDetails
          books={books}
          day={`${year}-${String(month).padStart(2, '0')}-${String(picked).padStart(2, '0')}`}
          entries={byDay.get(picked) ?? []}
          label={`${picked} ${name}`}
          onShowBook={onShowBook}
          onUpdate={onUpdate}
          onClose={() => setPicked(null)}
        />
      ) : (
        <p className="muted hint">
          {byDay.size === 0 ? `Nothing read in ${name} ${year}.` : 'Tap a day to see what you read.'}
        </p>
      )}
      <MonthList
        title={`Started in ${name}`}
        empty={`No books started in ${name} ${year}.`}
        items={started}
        month={month}
        onShowBook={onShowBook}
      />
      <MonthList
        title={`Finished in ${name}`}
        empty={`No books finished in ${name} ${year}.`}
        items={finished}
        month={month}
        onShowBook={onShowBook}
      />
    </section>
  )
}

function MonthList({
  title,
  empty,
  items,
  month,
  onShowBook,
}: {
  title: string
  empty: string
  items: Array<{ book: Book; day: string }>
  month: number
  onShowBook: (id: string) => void
}) {
  return (
    <div className="month-list">
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className="muted small-text">{empty}</p>
      ) : (
        <ul className="book-list">
          {items.map(({ book, day }) => (
            <BookLine key={`${book.id}-${day}`} book={book} onShowBook={onShowBook}>
              <span className="muted small-text">
                {Number(day.slice(8, 10))} {monthName(month)}
              </span>
            </BookLine>
          ))}
        </ul>
      )}
    </div>
  )
}

/** What happened on one day (#89): how much she read of each book, and what she started or finished. */
function DayDetails({
  books,
  day,
  entries,
  label,
  onShowBook,
  onUpdate,
  onClose,
}: {
  books: Book[]
  day: string
  entries: DayEntry[]
  label: string
  onShowBook: (id: string) => void
  onUpdate?: (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void
  onClose: () => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const canEdit = !!onUpdate
  const update = onUpdate ?? (() => {})
  return (
    <div className="day-log" role="group" aria-labelledby="day-log-title">
      <div className="dash-card-head">
        <h3 id="day-log-title">{label}</h3>
        <button className="btn icon small" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="muted small-text">Nothing read on this day.</p>
      ) : (
        <ul className="book-list">
          {entries.map((e) => (
            <BookLine key={e.book.id} book={e.book} onShowBook={onShowBook}>
              {editing === e.book.id ? (
                <DayChangeEditor
                  book={e.book}
                  day={day}
                  entry={e}
                  onUpdate={update}
                  onClose={() => setEditing(null)}
                />
              ) : (
                <>
                  <span className="day-facts small-text">
                    {e.started && <span className="day-tag">Started on this day</span>}
                    {e.finished && <span className="day-tag">Finished on this day</span>}
                    {e.amount !== undefined && (
                      <span>
                        Read {amountText(e.book, e.amount)}
                        {amountUnit(e.book) !== 'percent' && (
                          <span className="muted"> · {percentText(e.amount)}% of the book</span>
                        )}
                      </span>
                    )}
                  </span>
                  {canEdit && <ChangeButton book={e.book} open={false} onOpen={() => setEditing(e.book.id)} />}
                </>
              )}
            </BookLine>
          ))}
        </ul>
      )}
      {canEdit && (
        editing === '__add' ? (
          <AddBookForDay
            books={books}
            day={day}
            entries={entries}
            onUpdate={update}
            onClose={() => setEditing(null)}
          />
        ) : (
          <button
            type="button"
            className="btn small day-add-btn"
            onClick={() => setEditing('__add')}
            aria-expanded={false}
          >
            + Add a book
          </button>
        )
      )}
    </div>
  )
}
