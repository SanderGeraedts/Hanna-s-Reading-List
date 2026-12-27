import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { finishedIn, monthEntries } from '#/lib/readingLog'
import type { DayEntry } from '#/lib/readingLog'
import { monthWeeks } from '#/lib/stats'
import { sleepReadIds } from '#/lib/sleepSeries'
import {
  amountsText,
  dayAmounts,
  dayMark,
  dayPanelLines,
  levelWords,
  marksShown,
  monthCard,
  monthLevels,
  monthReleases,
  readCalendarMode,
  shiftDay,
  weekDays,
  weekLabel,
  weekReleases,
  writeCalendarMode,
  yearLevels,
} from '#/lib/calendarPage'
import type { CalendarMode, DayFlags, MonthCard } from '#/lib/calendarPage'
import { completedSeriesDays } from '#/lib/aquarium'
import { formatDuration } from '#/lib/listening'
import { dayEntries } from '#/lib/readingLog'
import { useKeptDays } from './KeptDaysContext'
import { useRepairedDays } from './StreakContext'
import { usePractice } from './PracticeContext'
import { Cover, WEEKDAYS, dayPile, mark, monthName } from './common'
import { WrapUpCard } from './WrapUpCard'
import { dayStory } from './DashboardExtras'
import { JournalNote } from './JournalNote'
import { hasNote } from '#/lib/journal'
import { factForDay } from '#/lib/facts'
import { puzzleDayLine, readLog } from '#/lib/darts/puzzleStats'
import { AddBookForDay, ChangeButton, DayChangeEditor } from './DayEditor'
import { useOwnChallenges } from './OwnChallenges'
import { dartsDays as dartsDaysOf } from '#/lib/darts/store'
import { calendarMarks, dayCelebrations, marksKey } from '#/lib/calendarCelebrations'
import type { DayCelebration } from '#/lib/calendarCelebrations'
import { concertDayEntries, concertMarks, withConcertMarks } from '#/lib/concerts'
import type { Concert } from '#/lib/concerts'
import { christmasDays } from '#/lib/christmas'
import { birthdayAge, bookBirthdaysOn, longDay, monthRange, withBookBirthdays } from '#/lib/bookBirthdays'
import type { BookBirthday } from '#/lib/bookBirthdays'
import { ratingText } from '#/lib/ratings'
import { useCelebrationSettings } from './useCelebrations'
import { decodeWindows, tournamentOf } from '#/lib/darts/tournaments'
import type { Window } from '#/lib/darts/tournaments'
import { inHoliday, planChoices, plannedDay } from '#/lib/plannedDays'
import type { Holiday } from '#/lib/holidayStore'

interface Props {
  books: Book[]
  onShowBook: (id: string) => void
  /** for the reading journal: a note is kept on the book */
  onUpdate: (id: string, patch: Partial<Book>) => void
  /** the month to open on (yyyy-mm), from "Open ›" on the dashboard */
  startMonth?: string
  /** the day to open on, picked (yyyy-mm-dd): a gold stone in the garden opens it (T-0135) */
  startDay?: string
  /** signed in: her darts days and tournaments come from her settings (T-0152) */
  accountId?: string | null
  /** how far along her facts are (D-0079), so a day shows the same fact as the dashboard */
  factMark?: number
  /** planning a book on a day also puts it in Up next (asks which to swap out when full) */
  onAddUpNext?: (book: Book) => void
}

/**
 * The Calendar page: a big month of what Hanna read, started and finished
 * each day and what comes out, with a summary line; or the whole year as
 * reading-day dots with each month's finished covers. Only for looking:
 * dates are changed in the book panel.
 */
export function CalendarPage({ books, onShowBook, onUpdate, startMonth, startDay, accountId = null, onAddUpNext, factMark = 0 }: Props) {
  // darts days (✓) and tournament days (a lilac band) on the month (T-0152 Design §3)
  const [, , , extras] = useOwnChallenges(accountId)
  const dartsDays = useMemo(() => dartsDaysOf(extras.darts), [extras.darts])
  const windows = useMemo(() => decodeWindows(extras.darts?.t, dartsDays), [extras.darts, dartsDays])
  // the fact a reading day gave her, counted exactly like the dashboard: darts days and her mark too
  const factOf = useMemo(() => {
    const dartsDay = dartsDays.size ? (d: string) => dartsDays.has(d) : undefined
    return (day: string) => factForDay(books, day, new Date(), undefined, undefined, dartsDay, factMark)
  }, [books, dartsDays, factMark])
  const now = new Date()
  const today = localDay(now)
  const [mode, setModeState] = useState<CalendarMode>('month')
  const start = startDay?.slice(0, 7) ?? startMonth
  const [year, setYear] = useState(() => (start ? Number(start.slice(0, 4)) : now.getFullYear()))
  const [month, setMonth] = useState(() => (start ? Number(start.slice(5, 7)) : now.getMonth() + 1))
  const [picked, setPicked] = useState<number | null>(() => (startDay ? Number(startDay.slice(8, 10)) : null))
  // the week view (Hanna, 3 December 2026): any day of the week shown, and the day she tapped
  const [weekOf, setWeekOf] = useState(today)
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const week = useMemo(() => weekDays(weekOf), [weekOf])
  // the view she last picked on this device; opened on a month or a day from elsewhere, the month
  useEffect(() => {
    if (!start) setModeState(readCalendarMode())
    // only when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const setMode = (m: CalendarMode) => {
    if (m === mode) return
    if (m === 'week') {
      // the week of the day she picked, of today in this month, or of the month's first day
      const key = `${year}-${String(month).padStart(2, '0')}`
      setWeekOf(picked !== null ? `${key}-${String(picked).padStart(2, '0')}` : today.startsWith(key) ? today : `${key}-01`)
      setPickedDay(null)
    } else if (mode === 'week' && m === 'month') {
      show(Number(weekOf.slice(0, 4)), Number(weekOf.slice(5, 7)))
    }
    setModeState(m)
    writeCalendarMode(m)
  }
  const [wrapping, setWrapping] = useState(false)
  /** which book is on top of each day's pile; new each time the page opens */
  const [shuffle] = useState(() => Math.floor(Math.random() * 1000))
  const sleep = useMemo(() => sleepReadIds(books), [books])

  const show = (y: number, m: number) => {
    setYear(y)
    setMonth(m)
    setPicked(null)
  }
  const step = (by: number) => {
    if (mode === 'year') return show(year + by, month)
    if (mode === 'week') {
      setWeekOf(shiftDay(weekOf, by * 7))
      return setPickedDay(null)
    }
    const d = new Date(year, month - 1 + by, 1)
    show(d.getFullYear(), d.getMonth() + 1)
  }

  return (
    <div className="dashboard">
      <div className="calendar-page">
        <header className="challenges-head">
          <h1>Calendar</h1>
          <div className="segmented" role="group" aria-label="Month, week or year">
            {(['month', 'week', 'year'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={mode === m ? 'active' : undefined}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {m === 'month' ? 'Month' : m === 'week' ? 'Week' : 'Year'}
              </button>
            ))}
          </div>
        </header>
        <div className="calendar-nav">
          <button className="btn icon small" aria-label={`Previous ${mode}`} onClick={() => step(-1)}>
            ‹
          </button>
          <h2>{mode === 'year' ? year : mode === 'week' ? weekLabel(week) : `${monthName(month)} ${year}`}</h2>
          <button className="btn icon small" aria-label={`Next ${mode}`} onClick={() => step(1)}>
            ›
          </button>
          <button
            className="btn small"
            onClick={() => {
              show(now.getFullYear(), now.getMonth() + 1)
              setWeekOf(today)
              setPickedDay(null)
            }}
          >
            Today
          </button>
          {/* the month's wrap-up, for this month and the ones before it */}
          {mode === 'month' && (year < now.getFullYear() || (year === now.getFullYear() && month <= now.getMonth() + 1)) && (
            <button className="btn small" onClick={() => setWrapping(true)}>
              ✨ Wrap-up
            </button>
          )}
        </div>
        {wrapping && <WrapUpCard books={books} year={year} month={month} onShowBook={onShowBook} onClose={() => setWrapping(false)} />}
        {mode === 'month' ? (
          <MonthView
            books={books}
            year={year}
            month={month}
            today={today}
            sleep={sleep}
            shuffle={shuffle}
            picked={picked}
            onPick={setPicked}
            onShowBook={onShowBook}
            onUpdate={onUpdate}
            dartsDays={dartsDays}
            factOf={factOf}
            windows={windows}
            holiday={extras.holiday}
            concerts={extras.concerts}
            onAddUpNext={onAddUpNext}
          />
        ) : mode === 'week' ? (
          <WeekView
            books={books}
            days={week}
            today={today}
            sleep={sleep}
            picked={pickedDay}
            onPick={setPickedDay}
            onShowBook={onShowBook}
            onUpdate={onUpdate}
            dartsDays={dartsDays}
            factOf={factOf}
            windows={windows}
            holiday={extras.holiday}
            concerts={extras.concerts}
            onAddUpNext={onAddUpNext}
          />
        ) : (
          <YearView
            books={books}
            year={year}
            today={today}
            onOpenMonth={(m) => {
              show(year, m)
              setMode('month')
            }}
          />
        )}
      </div>
    </div>
  )
}

function MonthView({
  books,
  year,
  month,
  today,
  sleep,
  shuffle,
  picked,
  onPick,
  onShowBook,
  onUpdate,
  dartsDays,
  factOf,
  windows,
  holiday,
  concerts,
  onAddUpNext,
}: {
  holiday?: Holiday
  /** her concerts: a 🎼 on the day (Hanna, 5 December 2026) */
  concerts?: Concert[]
  onAddUpNext?: (book: Book) => void
  dartsDays: Set<string>
  /** the fact a reading day gave her, counted like the dashboard (factForDay) */
  factOf: (day: string) => string | null
  windows: Window[]
  books: Book[]
  year: number
  month: number
  today: string
  sleep: Set<string>
  shuffle: number
  picked: number | null
  onPick: (day: number | null) => void
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book>) => void
}) {
  const byDay = useMemo(() => monthEntries(books, year, month), [books, year, month])
  const releases = useMemo(() => monthReleases(books, year, month, today), [books, year, month, today])
  const kept = useKeptDays()
  const repaired = useRepairedDays()
  // music practice (T-0156 Design A3): a 🎵 on practised days only
  const practice = usePractice().days
  // the celebration days (Hanna, 29 November 2026): a small mark on the day, no calendar of their own
  const celebrationSettings = useCelebrationSettings()
  // and Christmas Day (Hanna, 2 December 2026), with a key of this month's icons under the calendar
  // and her concerts (Hanna, 5 December 2026): a 🎼 on the day, in the key too
  // and her book birthdays (T-0256): a 🧁 1 and 6 months after a finish, a 🎂 every year
  const celebrationMarks = useMemo(
    () => withBookBirthdays(calendarMarks(year, month, celebrationSettings), books, ...monthRange(year, month)),
    [year, month, celebrationSettings, books],
  )
  const marks = useMemo(
    () => withConcertMarks(celebrationMarks, concerts, String(year) + '-' + String(month).padStart(2, '0') + '-'),
    [year, month, celebrationMarks, concerts],
  )
  const readingDays = useMemo(() => christmasDays(books, kept), [books, kept])
  const weeks = monthWeeks(year, month)
  const name = monthName(month)
  const dayKey = (d: number) => `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`

  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  // the knitted month (T-0244): each day's wool shade, one mark a day, a card at the top
  const levels = useMemo(() => monthLevels(books, year, month, kept), [books, year, month, kept])
  const concertsByDay = useMemo(() => concertMarks(concerts, prefix), [concerts, prefix])
  const completed = useMemo(() => completedSeriesDays(books), [books])
  const card = useMemo(() => monthCard(books, year, month, today, kept, completed), [books, year, month, today, kept, completed])
  // planned books (Hanna, 29 November 2026) and her holiday dates, as small marks with a key
  const plannedByDay = useMemo(() => {
    const m = new Map<string, Book[]>()
    for (const b of books) {
      const d = plannedDay(b)
      if (d?.startsWith(prefix)) m.set(d, [...(m.get(d) ?? []), b])
    }
    return m
  }, [books, prefix])
  /** everything on a day of the month: what the cell shows, says and the panel lists */
  const dayInfo = (d: number) => {
    const key = dayKey(d)
    const all = byDay.get(d) ?? []
    // a kept day (T-0143, D-0110): read in a book she removed, so no book
    const keptOnly = all.length === 0 && kept.has(key)
    const tour = windows.find((w) => w.start <= key && key <= w.end)
    const flags: DayFlags = {
      celebrations: celebrationMarks.get(key),
      concerts: concertsByDay.get(key),
      out: (releases.byDay.get(d) ?? []).length > 0,
      planned: (plannedByDay.get(key) ?? []).length > 0,
      holiday: inHoliday(holiday, key),
      // a repaired day (skip days): no book, no pages
      repaired: all.length === 0 && !keptOnly && repaired.has(key),
      darts: dartsDays.has(key),
      tournament: tour && tournamentOf(tour.code)!.short,
      practised: practice.has(key),
      note: hasNote(all.map((e) => e.book), key),
      sleep: all.some((e) => sleep.has(e.book.id)),
    }
    return { all, keptOnly, flags, mark: dayMark(flags), level: levels.get(key) ?? 0 }
  }
  const monthDays = weeks.flat().filter((d): d is number => !!d)
  const shown = marksShown(monthDays.map((d) => dayInfo(d).mark))
  const pickedEntries = picked ? (byDay.get(picked) ?? []) : []
  const pickedReleases = picked ? (releases.byDay.get(picked) ?? []) : []
  const pickedInfo = picked ? dayInfo(picked) : null

  return (
    <>
      {card && <MonthCardView card={card} title={`${name} ${year}`} onPick={onPick} onShowBook={onShowBook} />}
      {releases.vague.length > 0 && (
        <ul className="calendar-coming" aria-label="Coming, day not known yet">
          {releases.vague.map(({ book, text }) => (
            <li key={book.id}>
              <button className="cover-btn" title={`${book.title}, ${text}`} aria-label={`${book.title}, ${text}`} onClick={() => onShowBook(book.id)}>
                <Cover book={book} small />
              </button>
              <span className="small-text">
                <strong>{book.title}</strong> <span className="muted">· {text}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="calendar-month">
        <div className="calendar-month-main">
        <table className="calendar calendar-big">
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
                  if (!d) return <td key={j} className="outside" />
                  const { all, keptOnly, flags, mark: one, level } = dayInfo(d)
                  // sleep reads stay out of the covers, so real reads stay in front
                  const entries = all.filter((e) => !sleep.has(e.book.id))
                  const coming = releases.byDay.get(d) ?? []
                  const party = marks.get(dayKey(d)) ?? []
                  const planned = plannedByDay.get(dayKey(d)) ?? []
                  const story = [
                    ...(level > 0 ? [levelWords(level)] : []),
                    ...(flags.repaired ? ['repaired with a skip day'] : []),
                    ...all.map((e) => `${e.book.title}, you ${dayStory(e)}`),
                    ...coming.map((b) => `${b.title} comes out`),
                    ...(flags.darts ? ['darts day'] : []),
                    ...party.map((c) => c.name),
                    ...planned.map((b) => `you planned to start ${b.title}`),
                    ...(flags.holiday ? ['holiday'] : []),
                    ...(flags.tournament ? [flags.tournament] : []),
                  ].join('; ')
                  return (
                    <td
                      key={j}
                      className={[dayKey(d) === today && 'today', d === picked && 'picked', `level-${level}`, keptOnly && 'kept'].filter(Boolean).join(' ')}
                    >
                      <button
                        className="day-cell"
                        aria-pressed={d === picked}
                        aria-label={`${d} ${name}${story ? `: ${story}` : ''}${flags.practised ? ', practised' : ''}`}
                        onClick={() => onPick(d === picked ? null : d)}
                      >
                        <span className="day-chip day-chip-number" aria-hidden>
                          {d}
                        </span>
                        {one && (
                          <span className={`day-chip day-chip-mark${one.kind === 'darts' || one.kind === 'out' ? ' day-chip-text' : ''}`} aria-hidden>
                            {one.symbol}
                          </span>
                        )}
                        <DayCovers entries={entries} day={d} shuffle={shuffle} />
                        {entries.length === 0 && coming.length > 0 && (
                          <span className="day-cover release">
                            <Cover book={coming[0]} small />
                          </span>
                        )}
                        {entries.length === 0 && coming.length === 0 && planned.length > 0 && (
                          <span className="day-cover planned">
                            <Cover book={planned[0]} small />
                          </span>
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {/* one key line (T-0244): the wool shades, then only the marks that show this month */}
        <p className="small-text calendar-legend calendar-key">
          <span className="calendar-key-wool">
            Less
            <span className="calendar-key-swatches" aria-hidden>
              {[0, 1, 2, 3, 4].map((l) => (
                <span key={l} className={`calendar-swatch level-${l}`} />
              ))}
            </span>
            More<span className="visually-hidden"> wool: how much you read</span>
          </span>
          {shown.length > 0 && ' · '}
          {shown.length > 0 && (
            <span className="calendar-key-marks" aria-label="Marks this month">
              {shown.map((m, i) => (
                <span key={`${m.kind}:${m.label}`}>
                  {i > 0 && ' · '}
                  <span aria-hidden className={m.kind === 'darts' || m.kind === 'out' ? 'calendar-key-text' : undefined}>
                    {m.symbol}
                  </span>{' '}
                  {m.label}
                </span>
              ))}
            </span>
          )}
        </p>
        </div>
        <CalendarDayAside
          factOf={factOf}
          celebrations={picked === null ? [] : [...dayCelebrations(dayKey(picked), celebrationSettings, readingDays, today), ...concertDayEntries(concerts, dayKey(picked), today)]}
          birthdays={picked === null ? [] : bookBirthdaysOn(books, dayKey(picked))}
          books={books}
          picked={picked}
          name={name}
          dayKey={dayKey}
          pickedEntries={pickedEntries}
          pickedReleases={pickedReleases}
          sleep={sleep}
          lines={pickedInfo ? dayPanelLines({ ...pickedInfo.flags, kept: pickedInfo.keptOnly }) : []}
          planned={picked === null ? [] : (plannedByDay.get(dayKey(picked)) ?? [])}
          canPlan={picked !== null && dayKey(picked) >= today}
          onAddUpNext={onAddUpNext}
          onShowBook={onShowBook}
          onUpdate={onUpdate}
          isFuture={(d) => new Date(year, month - 1, d) > new Date()}
        />
      </div>
    </>
  )
}

/**
 * The week (Hanna, 3 December 2026, TODO LIST part 3 item 11): the seven days from Monday, each a
 * big row with every book's cover, the pages and minutes read, the darts tick and the marks the
 * month shows. Tapping a day opens the same day panel as the month.
 */
function WeekView({
  books,
  days,
  today,
  sleep,
  picked,
  onPick,
  onShowBook,
  onUpdate,
  dartsDays,
  factOf,
  windows,
  holiday,
  concerts,
  onAddUpNext,
}: {
  /** her concerts: a 🎼 on the day (Hanna, 5 December 2026) */
  concerts?: Concert[]
  books: Book[]
  /** Monday to Sunday, yyyy-mm-dd */
  days: string[]
  today: string
  sleep: Set<string>
  picked: string | null
  onPick: (day: string | null) => void
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book>) => void
  dartsDays: Set<string>
  /** the fact a reading day gave her, counted like the dashboard (factForDay) */
  factOf: (day: string) => string | null
  windows: Window[]
  holiday?: Holiday
  onAddUpNext?: (book: Book) => void
}) {
  const first = days[0]
  const last = days[days.length - 1]
  const byDay = useMemo(() => dayEntries(books, (d) => d >= first && d <= last), [books, first, last])
  const releases = useMemo(() => weekReleases(books, days, today), [books, days, today])
  const kept = useKeptDays()
  const repaired = useRepairedDays()
  const practice = usePractice().days
  const celebrationSettings = useCelebrationSettings()
  // the celebration marks of the one or two months the week falls in
  const marks = useMemo(() => {
    const out = new Map<string, Array<{ emoji: string; name: string }>>()
    for (const key of new Set(days.map((d) => d.slice(0, 7)))) {
      for (const [d, list] of calendarMarks(Number(key.slice(0, 4)), Number(key.slice(5, 7)), celebrationSettings)) out.set(d, list)
    }
    return withConcertMarks(withBookBirthdays(out, books, first, last), concerts)
  }, [days, celebrationSettings, concerts, books, first, last])
  const readingDays = useMemo(() => christmasDays(books, kept), [books, kept])
  const plannedByDay = useMemo(() => {
    const m = new Map<string, Book[]>()
    for (const b of books) {
      const d = plannedDay(b)
      if (d && d >= first && d <= last) m.set(d, [...(m.get(d) ?? []), b])
    }
    return m
  }, [books, first, last])
  const weekDarts = days.some((d) => dartsDays.has(d))
  const weekTour = windows.some((w) => w.start <= last && w.end >= first)
  const weekHoliday = days.some((d) => inHoliday(holiday, d))
  const weekKey = marksKey(new Map(days.filter((d) => marks.has(d)).map((d) => [d, marks.get(d)!])))

  // the day panel works on a day number in a month; the picked day's own month
  const pickedMonth = picked ? Number(picked.slice(5, 7)) : 1
  const pickedNumber = picked ? Number(picked.slice(8, 10)) : null
  const pickedDayKey = (d: number) => `${picked!.slice(0, 8)}${String(d).padStart(2, '0')}`

  return (
    <div className="calendar-month calendar-week-wrap">
      <div className="calendar-month-main">
        <ol className="calendar calendar-week"aria-label="This week, day by day">
          {days.map((day, i) => {
            const all = byDay.get(day) ?? []
            const entries = all.filter((e) => !sleep.has(e.book.id))
            const moon = all.length > entries.length
            const noted = hasNote(all.map((e) => e.book), day)
            const coming = releases.get(day) ?? []
            const keptOnly = all.length === 0 && kept.has(day)
            const shield = all.length === 0 && !keptOnly && repaired.has(day)
            const practisedDay = practice.has(day)
            const darts = dartsDays.has(day)
            const party = marks.get(day) ?? []
            const planned = plannedByDay.get(day) ?? []
            const away = inHoliday(holiday, day)
            const tour = windows.find((w) => w.start <= day && day <= w.end)
            const tourName = tour && tournamentOf(tour.code)!.short
            const amounts = amountsText(dayAmounts(books, day, sleep))
            const dayNumber = Number(day.slice(8, 10))
            const label = `${WEEKDAYS[i]} ${dayNumber} ${monthName(Number(day.slice(5, 7)))}`
            const story = [
              ...(keptOnly ? ['you read'] : []),
              ...(shield ? ['repaired with a skip day'] : []),
              ...all.map((e) => `${e.book.title}, you ${dayStory(e)}`),
              ...(amounts ? [amounts] : []),
              ...coming.map((b) => `${b.title} comes out`),
              ...(darts ? ['darts day'] : []),
              ...party.map((c) => c.name),
              ...planned.map((b) => `you planned to start ${b.title}`),
              ...(away ? ['holiday'] : []),
              ...(tourName ? [tourName] : []),
              ...(practisedDay ? ['practised'] : []),
            ].join('; ')
            return (
              <li
                key={day}
                className={['calendar-week-day', day === today && 'today', day === picked && 'picked', tour && 'tournament-day']
                  .filter(Boolean)
                  .join(' ')}
              >
                <button
                  type="button"
                  className="week-day-cell"
                  aria-pressed={day === picked}
                  aria-label={`${label}${story ? `: ${story}` : ''}`}
                  onClick={() => onPick(day === picked ? null : day)}
                >
                  <span className="week-day-head" aria-hidden>
                    <span className="week-day-name">{WEEKDAYS[i]}</span>
                    <span className="week-day-number">{dayNumber}</span>
                    <span className="day-marks">
                      {party.map((c) => c.emoji).join('')}
                      {away && '🧳'}
                      {planned.length > 0 && '📅'}
                      {keptOnly && '✓'}
                      {shield && '🛡️'}
                      {noted && '✎'}
                      {moon && '🌙'}
                      {practisedDay && '🎵'}
                    </span>
                    {darts && <span className="week-darts">✓ darts</span>}
                  </span>
                  <span className="week-day-covers" aria-hidden>
                    {entries.map((e) => (
                      <span key={e.book.id} className={`day-cover${mark(e)}`}>
                        <Cover book={e.book} small />
                      </span>
                    ))}
                    {coming.map((b) => (
                      <span key={`out-${b.id}`} className="day-cover release">
                        <Cover book={b} small />
                      </span>
                    ))}
                    {entries.length === 0 &&
                      planned.map((b) => (
                        <span key={`plan-${b.id}`} className="day-cover planned">
                          <Cover book={b} small />
                        </span>
                      ))}
                  </span>
                  <span className="week-day-foot small-text" aria-hidden>
                    {amounts && <span className="week-amounts">{amounts}</span>}
                    {coming.length > 0 && <span className="day-out">out</span>}
                    {tourName && <span className="week-tournament">{tourName}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        {(weekHoliday || plannedByDay.size > 0 || weekDarts || weekTour) && (
          <p className="small-text calendar-legend">
            {[
              plannedByDay.size > 0 && <span key="p"><span aria-hidden>📅</span> planned to start</span>,
              weekHoliday && <span key="h"><span aria-hidden>🧳</span> holiday</span>,
              weekDarts && <span key="d"><span className="legend-tick" aria-hidden>✓</span> darts day</span>,
              weekTour && <span key="t"><span className="legend-band" aria-hidden />tournament</span>,
            ]
              .filter(Boolean)
              .flatMap((el, j) => (j > 0 ? [' · ', el] : [el]))}
          </p>
        )}
        {weekKey.length > 0 && (
          <p className="small-text calendar-legend calendar-celebration-key" aria-label="Celebration days this week">
            {weekKey.map((c, i) => (
              <span key={c.name}>
                {i > 0 && ' · '}
                <span aria-hidden>{c.emoji}</span> {c.name}
              </span>
            ))}
          </p>
        )}
      </div>
      <CalendarDayAside
        factOf={factOf}
        celebrations={picked === null ? [] : [...dayCelebrations(picked, celebrationSettings, readingDays, today), ...concertDayEntries(concerts, picked, today)]}
        birthdays={picked === null ? [] : bookBirthdaysOn(books, picked)}
        books={books}
        picked={pickedNumber}
        name={monthName(pickedMonth)}
        dayKey={pickedDayKey}
        pickedEntries={picked ? (byDay.get(picked) ?? []) : []}
        pickedReleases={picked ? (releases.get(picked) ?? []) : []}
        sleep={sleep}
        lines={
          picked === null
            ? []
            : dayPanelLines({
                holiday: inHoliday(holiday, picked),
                repaired: (byDay.get(picked) ?? []).length === 0 && !kept.has(picked) && repaired.has(picked),
                darts: dartsDays.has(picked),
                tournament: (() => {
                  const t = windows.find((w) => w.start <= picked && picked <= w.end)
                  return t && tournamentOf(t.code)!.short
                })(),
                practised: practice.has(picked),
                note: hasNote((byDay.get(picked) ?? []).map((e) => e.book), picked),
                kept: (byDay.get(picked) ?? []).length === 0 && kept.has(picked),
              })
        }
        planned={picked === null ? [] : (plannedByDay.get(picked) ?? [])}
        canPlan={picked !== null && picked >= today}
        onAddUpNext={onAddUpNext}
        onShowBook={onShowBook}
        onUpdate={onUpdate}
        isFuture={() => picked !== null && picked > today}
      />
    </div>
  )
}

function CalendarDayAside({
  factOf,
  books,
  picked,
  name,
  dayKey,
  pickedEntries,
  pickedReleases,
  sleep,
  lines = [],
  celebrations = [],
  birthdays = [],
  onShowBook,
  onUpdate,
  isFuture,
  planned = [],
  canPlan = false,
  onAddUpNext,
}: {
  factOf: (day: string) => string | null
  /** pile books she planned to start that day */
  planned?: Book[]
  /** today or a day to come: she can plan a book on it */
  canPlan?: boolean
  onAddUpNext?: (book: Book) => void
  /** the celebration days on the picked day, with their keepsake line (Hanna, 2 December 2026) */
  celebrations?: DayCelebration[]
  /** her book birthdays that day (T-0256): the cover, "remember this?", when she finished it, her stars */
  birthdays?: BookBirthday[]
  books: Book[]
  picked: number | null
  name: string
  dayKey: (d: number) => string
  pickedEntries: DayEntry[]
  pickedReleases: Book[]
  sleep: Set<string>
  /** the day's other marks, one line each (dayPanelLines, T-0244): holiday … practised (T-0156) … a note, a kept day */
  lines?: string[]
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book>) => void
  isFuture: (d: number) => boolean
}) {
  const [editing, setEditing] = useState<string | null>(null)
  // close any open editor when the day changes
  useEffect(() => {
    setEditing(null)
  }, [picked])
  const future = picked !== null && isFuture(picked)
  if (picked === null) {
    return (
      <aside className="calendar-day" aria-live="polite">
        <p className="muted small-text">Tap a day to see what happened.</p>
      </aside>
    )
  }
  const day = dayKey(picked)
  const dayFact = factOf(day)
  const puzzleLine = puzzleDayLine(readLog(), day)
  return (
    <aside className="calendar-day" aria-live="polite">
      <h3 className="waiting-subtitle">
        {picked} {name}
      </h3>
      {celebrations.map((c) => (
        <p key={c.name} className="small-text calendar-celebration">
          <span aria-hidden>{c.emoji}</span> <strong>{c.name}</strong>
          {c.keepsake && <span className="muted"> · {c.keepsake}</span>}
        </p>
      ))}
      {birthdays.length > 0 && (
        <ul className="waiting-list calendar-birthdays" aria-label="Book birthdays">
          {birthdays.map((b) => (
            <li key={`bday-${b.book.id}-${b.finished}`}>
              <button className="cover-btn" aria-label={`Open ${b.book.title}`} onClick={() => onShowBook(b.book.id)}>
                <Cover book={b.book} small />
              </button>
              <div className="waiting-info">
                <p className="waiting-title">
                  <span aria-hidden>{b.kind === 'big' ? '🎂' : '🧁'}</span> <strong>{b.book.title}</strong>
                </p>
                <p className="small-text">Remember this?</p>
                <p className="muted small-text">
                  You finished it on {longDay(b.finished)}, {birthdayAge(b)}
                  {b.book.rating ? ` · ${ratingText(b.book.rating)}` : ''}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pickedReleases.length > 0 && (
        <ul className="waiting-list">
          {pickedReleases.map((b) => (
            <li key={`out-${b.id}`}>
              <button className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
                <Cover book={b} small />
              </button>
              <div className="waiting-info">
                <p className="waiting-title">
                  <strong>{b.title}</strong>
                </p>
                <p className="muted small-text">Comes out</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {planned.length > 0 && (
        <ul className="waiting-list calendar-planned">
          {planned.map((b) => (
            <li key={`plan-${b.id}`}>
              <button className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
                <Cover book={b} small />
              </button>
              <div className="waiting-info">
                <p className="waiting-title">
                  <strong>{b.title}</strong>
                </p>
                <p className="muted small-text">📅 You planned to start it</p>
                <button type="button" className="link-btn small-text" onClick={() => onUpdate(b.id, { planned: undefined })}>
                  Not this day
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {lines.map((l) => (
        <p key={l} className="small-text calendar-mark-line">
          {l}
        </p>
      ))}
      {canPlan && <PlanABook books={books} day={day} onUpdate={onUpdate} onAddUpNext={onAddUpNext} />}
      {pickedEntries.length === 0 && pickedReleases.length === 0 && planned.length === 0 && birthdays.length === 0 && !future && lines.length === 0 && (
        <p className="muted small-text">Nothing on {picked} {name} yet.</p>
      )}
      {pickedEntries.length > 0 && (
        <ul className="waiting-list">
          {pickedEntries.map((e) => (
            <li key={e.book.id}>
              <button className="cover-btn" aria-label={`Open ${e.book.title}`} onClick={() => onShowBook(e.book.id)}>
                <Cover book={e.book} small />
              </button>
              <div className="waiting-info">
                <p className="waiting-title">
                  <strong>{e.book.title}</strong>
                  {sleep.has(e.book.id) && <span aria-label="sleep read"> 🌙</span>}
                </p>
                {editing === e.book.id ? (
                  <DayChangeEditor
                    book={e.book}
                    day={day}
                    entry={e}
                    onUpdate={onUpdate}
                    onClose={() => setEditing(null)}
                  />
                ) : (
                  <>
                    <p className="muted small-text">You {dayStory(e)}</p>
                    {!future && <ChangeButton book={e.book} open={false} onOpen={() => setEditing(e.book.id)} />}
                  </>
                )}
                <JournalNote book={e.book} day={day} onUpdate={onUpdate} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {/* the fact this reading day gave her (D-0079): a day she didn't read on has none */}
      {dayFact && (
        <p className="calendar-fact small-text">
          <span aria-hidden>💡</span> <span className="muted">Your fact that day:</span> {dayFact}
        </p>
      )}
      {/* the checkout puzzle that day (Hanna, 29 November): only a day she played it, on this device */}
      {puzzleLine && (
        <p className="calendar-checkout small-text">
          <span aria-hidden>🎯</span> {puzzleLine}
        </p>
      )}
      {!future && (
        editing === '__add' ? (
          <AddBookForDay
            books={books}
            day={day}
            entries={pickedEntries}
            onUpdate={onUpdate}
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
    </aside>
  )
}

/**
 * The month card (T-0244): books finished, pages, best day (it opens that day), reading days, and
 * one highlight. A month with nothing read says so in one line.
 */
function MonthCardView({ card, title, onPick, onShowBook }: { card: MonthCard; title: string; onPick: (day: number) => void; onShowBook: (id: string) => void }) {
  return (
    <section className="dash-card calendar-month-card" aria-label={`${title} in numbers`}>
      <h3 className="calendar-month-card-title">{title}</h3>
      {card.kind === 'empty' ? (
        <p className="muted small-text calendar-month-card-empty">{card.text}</p>
      ) : (
        <>
          <ul className="calendar-month-facts">
            <li>
              <strong>{card.finished}</strong>
              <span className="muted small-text">{card.finished === 1 ? 'book finished' : 'books finished'}</span>
            </li>
            <li>
              <strong>{card.pages.toLocaleString('en-GB')}</strong>
              <span className="muted small-text">{card.pages === 1 ? 'page' : 'pages'}</span>
              {card.minutes > 0 && <span className="muted small-text">{formatDuration(card.minutes)} listened</span>}
            </li>
            {card.best && (
              <li>
                <button type="button" className="link-btn calendar-best-day" onClick={() => onPick(card.best!.day)}>
                  {card.best.weekday} {card.best.day}
                </button>
                <span className="muted small-text">best day · {card.best.pages.toLocaleString('en-GB')} pages</span>
              </li>
            )}
            <li>
              <strong>{card.days}</strong>
              <span className="muted small-text">{card.days === 1 ? 'reading day' : 'reading days'}</span>
            </li>
          </ul>
          {card.highlight && (
            <p className="small-text calendar-highlight">
              <span aria-hidden>✨</span> {card.highlight.before}
              {card.highlight.book && (
                <button type="button" className="link-btn" onClick={() => onShowBook(card.highlight!.book!.id)}>
                  {card.highlight.book.title}
                </button>
              )}
              {card.highlight.after}
            </p>
          )}
        </>
      )}
    </section>
  )
}

/** One cover, or a pile when several books were read that day (as on the dashboard). */
function DayCovers({ entries, day, shuffle }: { entries: DayEntry[]; day: number; shuffle: number }) {
  if (entries.length === 0) return null
  if (entries.length === 1) {
    return (
      <span className={`day-cover${mark(entries[0])}`}>
        <Cover book={entries[0].book} small />
      </span>
    )
  }
  const pile = dayPile(entries, day, shuffle)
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
      {entries.length > 1 && <span className="pile-more">+{entries.length - 1}</span>}
    </span>
  )
}

function YearView({
  books,
  year,
  today,
  onOpenMonth,
}: {
  books: Book[]
  year: number
  today: string
  onOpenMonth: (month: number) => void
}) {
  const kept = useKeptDays()
  const levels = useMemo(() => yearLevels(books, year, kept), [books, year, kept])
  return (
    <ol className="calendar-year">
      {Array.from({ length: 12 }, (_, i) => {
        const m = i + 1
        const finished = finishedIn(books, year, m)
        const key = `${year}-${String(m).padStart(2, '0')}`
        return (
          <li key={m}>
            <button className="calendar-mini" onClick={() => onOpenMonth(m)} aria-label={`Open ${monthName(m)} ${year}`}>
              <span className="calendar-mini-name">{monthName(m)}</span>
              <span className="calendar-dots" aria-hidden>
                {monthWeeks(year, m)
                  .flat()
                  .map((d, j) =>
                    d ? (
                      <span
                        key={j}
                        className={`calendar-dot level-${levels.get(`${key}-${String(d).padStart(2, '0')}`) ?? 0}${
                          `${key}-${String(d).padStart(2, '0')}` === today ? ' today' : ''
                        }`}
                      />
                    ) : (
                      <span key={j} />
                    ),
                  )}
              </span>
            </button>
            {finished.length > 0 && (
              <span className="calendar-mini-covers" aria-label={`${finished.length} finished in ${monthName(m)}`}>
                {finished.slice(0, 8).map((f) => (
                  <Cover key={`${f.book.id}-${f.day}`} book={f.book} small />
                ))}
                {finished.length > 8 && <span className="muted small-text">+{finished.length - 8}</span>}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * Plan ahead (Hanna, 29 November 2026): put any pile book on today or a day to come. Planning it
 * also puts it in Up next (asks which to swap out when that is full).
 */
function PlanABook({
  books,
  day,
  onUpdate,
  onAddUpNext,
}: {
  books: Book[]
  day: string
  onUpdate: (id: string, patch: Partial<Book>) => void
  onAddUpNext?: (book: Book) => void
}) {
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState('')
  const choices = useMemo(() => planChoices(books).filter((b) => b.planned !== day), [books, day])
  useEffect(() => {
    setOpen(false)
    setPick('')
  }, [day])
  if (choices.length === 0) return null
  if (!open) {
    return (
      <button type="button" className="btn small day-plan-btn" onClick={() => setOpen(true)}>
        📅 Plan a book
      </button>
    )
  }
  const plan = () => {
    const b = choices.find((c) => c.id === pick)
    if (!b) return
    onUpdate(b.id, { planned: day })
    onAddUpNext?.({ ...b, planned: day })
    setOpen(false)
    setPick('')
  }
  return (
    <div className="day-plan">
      <label className="small-text">
        Start this day:{' '}
        <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Pick a book from your pile">
          <option value="">Pick a book from your pile…</option>
          {choices.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
              {b.planned ? ` (planned ${b.planned.slice(8, 10)}-${b.planned.slice(5, 7)})` : ''}
            </option>
          ))}
        </select>
      </label>
      <div className="chips">
        <button type="button" className="btn small primary" disabled={!pick} onClick={plan}>
          Plan it
        </button>
        <button type="button" className="btn small" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      <p className="muted small-text">It also goes in Up next.</p>
    </div>
  )
}
