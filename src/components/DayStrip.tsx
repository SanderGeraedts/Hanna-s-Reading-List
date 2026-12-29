import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingStreak } from '#/lib/insights'
import { bigNumber, numberSentence, streakWords } from '#/lib/bigNumber'
import type { BigNumber } from '#/lib/bigNumber'
import { challengeRings } from '#/lib/challengeRings'
import type { MoreGoals } from '#/lib/moreGoals'
import { monthProgress } from '#/lib/moreGoals'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { SEASON_TINT } from '#/lib/paperLook'
import { lookSeason } from '#/lib/seasonLook'
import { NO_STREAK_LINE } from '#/lib/todayDashboard'
import { dayPart, eveningLine, goodnightLines, morningLines, nudgeLine, readToday, textPart } from '#/lib/dayPart'
import type { DayPart } from '#/lib/dayPart'
import type { Concert } from '#/lib/concerts'
import { ChallengeRings } from './ChallengeRings'
import type { ChallengeSection } from './ChallengesPage'
import { BarFill, Cover, monthName } from './common'
import { useHoliday, useStreakDays } from './StreakContext'
import { useCountUp } from './useCountUp'

/**
 * The greeting card at the top of the dashboard (Hanna, 29 November 2026; T-0275, 28 December):
 * the greeting, one very big number (the pages she read today, or the last day that had one), her
 * streak, that day's books, the month goal, a short line for this part of the day and the monthly
 * challenge's ring. Not a block, so it is not in Arrange.
 */

/** The one ring on the card: bingo and A–Z are blocks in Fun & extras (Hanna, 28 Dec 2026). */
const TOP_RINGS = ['monthly']

/** At most this many covers beside the number; more show as "+1". */
const DAY_COVERS = 3

/** Morning or evening, checked once a minute so the dashboard turns at 17:00 by itself. */
export function useDayPart(): DayPart {
  const [part, setPart] = useState<DayPart>(() => dayPart())
  useEffect(() => {
    const t = setInterval(() => setPart(dayPart()), 60_000)
    return () => clearInterval(t)
  }, [])
  return part
}

/** From 22:00 the strip says goodnight (only its words; the dashboard stays the evening's). */
function useNight(): boolean {
  const [night, setNight] = useState(() => textPart() === 'night')
  useEffect(() => {
    const t = setInterval(() => setNight(textPart() === 'night'), 60_000)
    return () => clearInterval(t)
  }, [])
  return night
}

export function DayStrip({
  part,
  books,
  own = [],
  swaps,
  goal,
  toy,
  loaded = true,
  onShowBook,
  onOpenCalendar,
  onOpenChallenges,
  dogName,
  dartsDays,
  onOpenNight,
  concerts,
}: {
  /** her concerts: the countdown, "Good luck tonight!" and "How did it go?" in the morning (Hanna, 5 Dec 2026) */
  concerts?: readonly Concert[]
  part: DayPart
  books: Book[]
  own?: OwnChallenge[]
  swaps?: ReadonlyMap<string, string>
  /** her monthly goal, shown here instead of in its own block (T-0275) */
  goal?: MoreGoals['m']
  /** the page's one toy: her creature's still picture, and what to do when it can't be loaded */
  toy?: { src: string; onFail: () => void } | null
  /** false while the shelf is still loading: the number then never counts up by itself */
  loaded?: boolean
  onShowBook?: (id: string) => void
  /** the streak: one tap to the calendar (Hanna, 3 Dec 2026) */
  onOpenCalendar?: () => void
  onOpenChallenges?: (section: ChallengeSection) => void
  /** her dog's name, from her own saved data: asleep in the basket in the goodnight lines */
  dogName?: string
  /** her darts days: the darts night nudge in the morning, "Tomorrow: darts night" in the goodnight lines */
  dartsDays?: ReadonlySet<string>
  /** after 22:00 the goodnight line gets a 'Night →' link to the 🌙 Night page (Hanna, 4 Dec 2026) */
  onOpenNight?: () => void
}) {
  const night = useNight() && part === 'evening'
  const today = localDay()
  const year = Number(today.slice(0, 4))
  const streakDays = useStreakDays()
  const { holiday } = useHoliday()
  const rings = useMemo(
    () =>
      challengeRings({ books, year, goal: null, own, swaps, today })
        .filter((r) => TOP_RINGS.includes(r.id)),
    [books, year, own, swaps, today],
  )
  const number = useMemo(() => bigNumber(books, today), [books, today])
  const streak = useMemo(() => streakWords(readingStreak(books, undefined, streakDays, holiday)), [books, streakDays, holiday, today])
  const lines = useMemo(() => {
    if (night) return goodnightLines({ books, today, dogName, dartsDays })
    const r = readToday(books, today)
    // today's own line only when the number can't say it: a sleep read, or a book without pages or minutes
    const said = [eveningLine(r)]
    if (part === 'morning') said.push(...morningLines(books, today, dartsDays, concerts))
    else said.push(nudgeLine(r, streak ? 1 : 0))
    return said.filter((x): x is string => !!x)
  }, [part, night, books, today, streak, dogName, dartsDays, concerts])
  // no streak: the invitation, unless the evening nudge says it already
  const start = !streak && books.length > 0 && !lines.some((l) => l.includes('starts a streak'))
  const streakLine = streak ? `🔥 ${streak}` : start ? NO_STREAK_LINE : null
  const streakEl =
    streakLine &&
    (onOpenCalendar ? (
      <button type="button" className="link-btn day-streak" onClick={onOpenCalendar}>
        {streakLine}
      </button>
    ) : (
      <span className="day-streak">{streakLine}</span>
    ))
  const besideNumber = !!number && !!streak

  return (
    <section className={`day-strip ${part}`} data-tint={SEASON_TINT[lookSeason(today)]} aria-label={part === 'morning' ? 'This morning' : 'This evening'}>
      {toy && <img className="day-toy" src={toy.src} alt="" width={76} height={76} loading="lazy" decoding="async" draggable={false} onError={toy.onFail} />}
      <p className="day-strip-hello">
        {part === 'morning' ? 'Good morning ☀️' : night ? 'Goodnight 🌙' : 'Good evening 🌙'}
        {night && onOpenNight && (
          <>
            {' '}
            <button type="button" className="link-btn day-strip-night" onClick={onOpenNight}>
              Night →
            </button>
          </>
        )}
      </p>
      {number && <DayFigure number={number} streak={streak} still={!loaded} streakEl={besideNumber ? streakEl : null} />}
      {number && number.books.length > 0 && (
        <div className="day-covers">
          {number.books.slice(0, DAY_COVERS).map((b) => (
            <button key={b.id} type="button" className="cover-btn" title={b.title} aria-label={`Open ${b.title}`} onClick={() => onShowBook?.(b.id)}>
              <Cover book={b} small />
            </button>
          ))}
          {number.books.length > DAY_COVERS && <span className="small-text">+{number.books.length - DAY_COVERS}</span>}
        </div>
      )}
      {rings.length > 0 && <ChallengeRings rings={rings} year={year} onGo={(id) => onOpenChallenges?.(id as ChallengeSection)} />}
      {goal && <MonthLine books={books} goal={goal} today={today} onOpen={() => onOpenChallenges?.('goal')} />}
      {(lines.length > 0 || (streakEl && !besideNumber)) && (
        <div className="day-strip-lines">
          {streakEl && !besideNumber && <p className="small-text">{streakEl}</p>}
          {lines.map((l) => (
            <p key={l} className="small-text">
              {l}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

/** The big number with its day above it and its unit and the streak beside it. */
function DayFigure({ number, streak, streakEl, still }: { number: BigNumber; streak: string | null; streakEl: React.ReactNode; still: boolean }) {
  // an earlier day's number changes at once; today's counts up, from 0 when it is the day's first
  const shown = useCountUp(number.value, number.today ? number.day : 'earlier', still || !number.today)
  return (
    <div className="day-figure">
      {/* the digits that count are hidden from a screen reader: it hears the sentence, once more after logging */}
      <p className="visually-hidden" role="status" aria-live="polite">
        {numberSentence(number, streak)}
      </p>
      <p className="day-number-label" aria-hidden>
        {number.label}:
      </p>
      <div className="day-number-row">
        <span className={`day-number${number.today ? '' : ' soft'}`} aria-hidden>
          {shown.toLocaleString('en-GB')}
        </span>
        <div className="day-number-side">
          <strong aria-hidden>{number.unit}</strong>
          {number.extra && (
            <span className="small-text" aria-hidden>
              {number.extra}
            </span>
          )}
          {streakEl}
        </div>
      </div>
    </div>
  )
}

/** "612 of 1,000 pages in December" over its bar; reached: "Goal reached! 🎉" and gold. */
function MonthLine({ books, goal, today, onOpen }: { books: Book[]; goal: NonNullable<MoreGoals['m']>; today: string; onOpen: () => void }) {
  const p = useMemo(() => monthProgress(books, goal, today), [books, goal, today])
  const fmt = (n: number) => n.toLocaleString('en-GB')
  const month = monthName(Number(today.slice(5, 7)))
  const said = `${fmt(p.done)} of ${fmt(p.goal)} ${goal.k === 'b' ? 'books' : 'pages'} in ${month}`
  const reached = p.done >= p.goal
  return (
    <button type="button" className="day-strip-goal" data-tint="mint" onClick={onOpen} aria-label={`${reached ? 'Goal reached! ' : ''}${said}. Open your goals`}>
      <span>{reached ? 'Goal reached! 🎉' : said}</span>
      <span className="progress-bar">
        <BarFill pct={reached ? 100 : Math.min(99, Math.round(p.share * 100))} />
      </span>
    </button>
  )
}
