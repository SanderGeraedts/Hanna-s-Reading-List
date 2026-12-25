import { useEffect, useMemo, useRef, useState } from 'react'
import { formatDuration, pagesFromMinutes } from '#/lib/listening'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { breakdown } from '#/lib/insights'
import type { BreakdownKind } from '#/lib/insights'
import { readingYears } from '#/lib/stats'
import { blindDateCount } from '#/lib/blindDate'
import { compareChoices, compareLine, statsPeriod, yearNumbers } from '#/lib/yearCompare'
import type { StatsYear } from '#/lib/yearCompare'
import { CompareNote } from './CompareNote'
import { GoalCard, MonthlyChart, RecordsCard } from './DashboardExtras'
import { HeatmapCard } from './DashboardMore'
import { GenreFlowerCard, PagesPerMonthCard } from './PictureBlocks'
import { RhythmCard } from './NewBlocks'
import { WrappedCard } from './DashboardMore'
import { YearStory } from './YearStory'
import { AuthorsCard } from './DashboardMore'
import { OnThisDayCard, PileCard } from './DashboardExtras'
import { RatingsCard } from './Dashboard'
import { BooksWorldMapCard } from './PictureBlocks'
import { BadgesCard, CoverWallCard } from './NewBlocks'
import { TropesCard, tropesBlock } from './TropesCard'
import { useOwnChallenges } from './OwnChallenges'
import { useChallengeExtras } from './useChallengeExtras'
import { useKeptDays } from './KeptDaysContext'
import { MoreGoalsCard } from './MoreGoals'
import { AllTimeRecordsCard, BookLengthsCard, PaceCard } from './StatsCards'
import { NightCard, SleepMoonsCard } from './SleepNight'
import { hasWeekCompare, weekCompare, weekLine } from '#/lib/weekCompare'
import { minutesByDay as podcastMinutesByDay } from '#/lib/podcasts/listening'

/**
 * The Stats page (T-0080, D-0060): everything about how much Hanna read, for
 * one year at a time, with another year's value beside each number.
 *
 * One year picker and one "compare with" picker at the top drive every block
 * below, so a chart never argues with its neighbour about which year it is
 * showing. The page is not arrangeable: she stars what she wants to keep an
 * eye on over on the dashboard.
 *
 * T-0241: three tabs, This year (the pickers), All years and Records (all time); knitted bars;
 * Book lengths and Pace on the first two. The old per-period Records card is now Highlights.
 */

const BREAKDOWNS: Array<{ kind: BreakdownKind; label: string }> = [
  { kind: 'genre', label: 'Genres' },
  { kind: 'language', label: 'Languages' },
  { kind: 'format', label: 'Formats' },
]

interface Props {
  books: Book[]
  accountId: string | null
  onShowBook: (id: string) => void
  /** "Open ›" on the goal ring: the Challenges page, where the goal is set */
  onOpenGoal?: () => void
  /** a series name in Records: the Series page (T-0241) */
  onOpenSeries?: () => void
  /** opened from the 📍 line on the dashboard: All years, scrolled to the map (T-0128, T-0241) */
  focusMap?: boolean
  onFocused?: () => void
}

type StatsTab = 'year' | 'all' | 'records'
const TABS: Array<{ id: StatsTab; label: string }> = [
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All years' },
  { id: 'records', label: 'Records' },
]

/**
 * Cards in the Design table's order: on a computer two columns, row by row (left, right, left, …);
 * on a phone one column in the table's order (each card's `order` is its place in the table).
 */
function TwoColumns({ cards }: { cards: React.ReactNode[] }) {
  const slots = cards.map((card, i) => (
    <div key={i} className="stats-slot" style={{ order: i }}>
      {card}
    </div>
  ))
  return (
    <div className="stats-grid stats-ordered">
      <div className="dash-column">{slots.filter((_, i) => i % 2 === 0)}</div>
      <div className="dash-column">{slots.filter((_, i) => i % 2 === 1)}</div>
    </div>
  )
}

export function StatsPage({ books, accountId, onShowBook, onOpenGoal, onOpenSeries, focusMap = false, onFocused }: Props) {
  // T-0241: tabs This year / All years / Records; opens on This year, or on All years at the map
  const [tab, setTab] = useState<StatsTab>(focusMap ? 'all' : 'year')
  const [mapPending, setMapPending] = useState(focusMap)
  useEffect(() => {
    if (!focusMap) return
    setTab('all')
    setMapPending(true)
  }, [focusMap])
  useEffect(() => {
    if (!mapPending || tab !== 'all') return
    const el = document.getElementById('world-title')
    el?.scrollIntoView?.({ block: 'start' })
    el?.focus({ preventScroll: true })
    setMapPending(false)
    onFocused?.()
  }, [mapPending, tab, onFocused])
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : step ? (i + step + TABS.length) % TABS.length : -1
    if (to < 0) return
    e.preventDefault()
    setTab(TABS[to].id)
    tabRefs.current[to]?.focus()
  }

  const years = useMemo(() => readingYears(books), [books])
  const [year, setYear] = useState<number>(years[0])
  const [compare, setCompare] = useState<number | null>(null)
  // the wrap-up story she opened with ▶ Play (T-0081); null: no story open
  const [storyYear, setStoryYear] = useState<number | null>(null)
  const others = compareChoices(years, year)
  // a compare year stays what she set it to, even when she then looks at that year itself
  const options = compare !== null && !others.includes(compare) ? [...others, compare].sort((a, b) => b - a) : others
  const span: StatsYear = tab === 'all' ? 'all' : year
  const against = span === 'all' || compare === null ? undefined : compare

  const kept = useKeptDays()
  const numbers = useMemo(() => yearNumbers(books, span, kept), [books, span, kept])
  // the blocks that left the dashboard (T-0121): her books over all the years, one place only
  const badgeExtras = useChallengeExtras(accountId)
  // the year in darts page of the wrap-up (T-0152)
  const [, , , extras] = useOwnChallenges(accountId)
  // podcasts count as minutes listened in This week vs last week (Hanna, 17 Dec 2026)
  const podcastDays = useMemo(() => podcastMinutesByDay(extras.listen), [extras.listen])
  const noTropes = useMemo(() => tropesBlock(books).empty, [books])
  const other = useMemo(() => (against === undefined ? null : yearNumbers(books, against, kept)), [books, against, kept])

  const rows: Array<{ key: string; value: string; label: string; now: number; then: number | undefined }> = [
    { key: 'books', value: numbers.books.toLocaleString('en-GB'), label: numbers.books === 1 ? 'book' : 'books', now: numbers.books, then: other?.books },
    { key: 'pages', value: numbers.pages.toLocaleString('en-GB'), label: 'pages in finished books', now: numbers.pages, then: other?.pages },
    { key: 'hours', value: `~${pagesFromMinutes(numbers.hours * 60).toLocaleString('en-GB')}`, label: `pages listened (${numbers.hours.toLocaleString('en-GB')} h)`, now: numbers.hours, then: other?.hours },
    {
      key: 'days',
      value: numbers.readingDays.toLocaleString('en-GB'),
      label: numbers.readingDays === 1 ? 'reading day' : 'reading days',
      now: numbers.readingDays,
      then: other?.readingDays,
    },
    // finished blind dates (T-0179): shown once there is one
    {
      key: 'blind',
      value: `💝 ${blindDateCount(books, span).toLocaleString('en-GB')}`,
      label: blindDateCount(books, span) === 1 ? 'blind date' : 'blind dates',
      now: blindDateCount(books, span),
      then: against === undefined ? undefined : blindDateCount(books, against),
    },
  ].filter((r) => r.now > 0 || (r.then ?? 0) > 0 || r.key === 'books')

  const numbersCard = (
    <section className="dash-card stats-numbers-card" aria-labelledby="stats-numbers-title">
      <h2 id="stats-numbers-title">{span === 'all' ? 'All time in numbers' : `${span} in numbers`}</h2>
      <div className="stats-numbers" aria-live="polite">
        {numbers.books === 0 && numbers.readingDays === 0 ? (
          <p className="muted">{span === 'all' ? 'Nothing finished yet.' : `Nothing finished in ${span} yet.`}</p>
        ) : (
          rows.map((r) => {
            const line = compareLine(r.now, r.then, against)
            return (
              <p key={r.key} className="stats-number">
                <strong>{r.value}</strong>
                <span className="muted">{r.label}</span>
                {line && <CompareNote line={line} big />}
              </p>
            )
          })
        )}
      </div>
    </section>
  )

  return (
    <div className="dashboard">
      {storyYear !== null && (
        <YearStory books={books} year={storyYear} onShowBook={onShowBook} onClose={() => setStoryYear(null)} accountId={accountId} darts={extras.darts} dog={extras.dog} awards={extras.awards} />
      )}
      <div className="stats-page">
        <header className="challenges-head stats-head">
          <h1>Stats</h1>
          <div className="segmented stats-tabs" role="tablist" aria-label="Stats">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`stats-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`stats-panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                className={tab === t.id ? 'active' : undefined}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tab === 'year' && (
            <div className="stats-pickers">
              <label className="stats-field">
                <span className="muted">Year</span>
                <select className="input" value={String(year)} onChange={(e) => setYear(Number(e.target.value))}>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stats-field">
                <span className="muted">Compare with</span>
                <select
                  className="input"
                  value={compare === null ? '' : String(compare)}
                  disabled={options.length === 0}
                  onChange={(e) => setCompare(e.target.value === '' ? null : Number(e.target.value))}
                >
                  <option value="">—</option>
                  {options.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </header>

        {tab === 'year' && (
          <div className="stats-panel" role="tabpanel" id="stats-panel-year" aria-labelledby="stats-tab-year">
            {numbersCard}
            <WeekCompareCard books={books} podcasts={podcastDays} />
            <TwoColumns
              cards={[
                <GoalCard key="goal" books={books} accountId={accountId} year={year} onOpen={onOpenGoal} readOnly />,
                <MoreGoalsCard key="goals" books={books} goals={extras.goals} year={year} />,
                <HeatmapCard key="heatmap" books={books} year={year} compareDays={other?.readingDays} compareYear={against} />,
                <MonthlyChart key="monthly" books={books} year={year} compare={against} />,
                <PagesPerMonthCard key="pages" books={books} year={year} compare={against} />,
                <GenreFlowerCard key="flower" books={books} year={year} compare={against} />,
                <RhythmCard key="rhythm" books={books} year={year} />,
                <StatsBreakdown key="breakdown" books={books} year={year} compare={against} />,
                <BookLengthsCard key="lengths" books={books} span={year} onShowBook={onShowBook} />,
                <PaceCard key="pace" books={books} span={year} />,
                <RecordsCard key="highlights" books={books} period={statsPeriod(year)} label={`in ${year}`} onShowBook={onShowBook} />,
                <WrappedCard key="wrapped" books={books} onShowBook={onShowBook} year={year} onPlay={setStoryYear} />,
              ]}
            />
          </div>
        )}

        {tab === 'all' && (
          <div className="stats-panel" role="tabpanel" id="stats-panel-all" aria-labelledby="stats-tab-all">
            {numbersCard}
            <TwoColumns
              cards={[
                <HeatmapCard key="heatmap" books={books} />,
                <GenreFlowerCard key="flower" books={books} year="all" />,
                <RhythmCard key="rhythm" books={books} year="all" />,
                <StatsBreakdown key="breakdown" books={books} year="all" />,
                <BookLengthsCard key="lengths" books={books} span="all" onShowBook={onShowBook} />,
                <PaceCard key="pace" books={books} span="all" />,
                <RecordsCard key="highlights" books={books} period={statsPeriod('all')} label="all time" onShowBook={onShowBook} />,
              ]}
            />
            <h2 className="stats-section-title">Your books, all the years</h2>
            <div className="stats-grid">
              <div className="dash-column">
                <RatingsCard books={books} onShowBook={onShowBook} />
                <AuthorsCard books={books} />
                <PileCard books={books} />
                <NightCard books={books} />
                <SleepMoonsCard books={books} />
                {!noTropes && <TropesCard books={books} onShowBook={onShowBook} />}
              </div>
              <div className="dash-column">
                <BadgesCard books={books} extras={badgeExtras} />
                <OnThisDayCard books={books} onShowBook={onShowBook} />
                <CoverWallCard books={books} onShowBook={onShowBook} />
                <BooksWorldMapCard books={books} onShowBook={onShowBook} />
              </div>
            </div>
          </div>
        )}

        {tab === 'records' && (
          <div className="stats-panel" role="tabpanel" id="stats-panel-records" aria-labelledby="stats-tab-records">
            <AllTimeRecordsCard books={books} kept={kept} onShowBook={onShowBook} onOpenSeries={onOpenSeries} />
          </div>
        )}
      </div>
    </div>
  )
}

/** "What I read" with the compare year's count beside each bar. */
function StatsBreakdown({ books, year, compare }: { books: Book[]; year: StatsYear; compare?: number }) {
  const [kind, setKind] = useState<BreakdownKind>('genre')
  const slices = useMemo(() => breakdown(books, statsPeriod(year), kind), [books, year, kind])
  const other = useMemo(
    () => (compare === undefined ? null : new Map(breakdown(books, statsPeriod(compare), kind, 99).map((s) => [s.label, s.count]))),
    [books, compare, kind],
  )
  const max = Math.max(1, ...slices.map((s) => s.count))
  const label = year === 'all' ? 'all time' : `in ${year}`
  return (
    <section className="dash-card" aria-labelledby="breakdown-title">
      <div className="dash-card-head">
        <h2 id="breakdown-title">What I read</h2>
        <div className="segmented" role="group" aria-label="Group by">
          {BREAKDOWNS.map((b) => (
            <button key={b.kind} className={kind === b.kind ? 'active' : ''} aria-pressed={kind === b.kind} onClick={() => setKind(b.kind)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
      <p className="muted small-text">Books read {label}</p>
      {slices.length === 0 ? (
        <p className="muted">Nothing read {label} yet.</p>
      ) : (
        <ul className="hbars">
          {slices.map((s) => {
            const line = other && compare !== undefined ? compareLine(s.count, other.get(s.label) ?? 0, compare) : null
            return (
              <li key={s.label}>
                <span className="hbar-label">{s.label}</span>
                <span className="hbar-track">
                  <span className="hbar" style={{ width: `${(s.count / max) * 100}%` }} />
                </span>
                <span className="hbar-value">{s.count}</span>
                {line && <CompareNote line={line} />}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * This week against last week (Hanna, 3 December 2026, TODO LIST part 2, item 9): pages and
 * minutes so far, against last week up to the same weekday, and last week in full. Always this
 * week, whatever year is picked above; hidden when neither week has any reading.
 */
export function WeekCompareCard({ books, today = localDay(), podcasts }: { books: Book[]; today?: string; podcasts?: Readonly<Record<string, number>> }) {
  const c = useMemo(() => weekCompare(books, today, podcasts), [books, today, podcasts])
  if (!hasWeekCompare(c)) return null
  const rows = [
    { key: 'pages', value: c.now.pages.toLocaleString('en-GB'), label: c.now.pages === 1 ? 'page' : 'pages', line: weekLine(c.now.pages, c.lastSoFar.pages, 'pages') },
    { key: 'minutes', value: formatDuration(c.now.minutes), label: 'listened', line: weekLine(c.now.minutes, c.lastSoFar.minutes, 'minutes') },
  ]
  const full = [
    c.lastFull.pages > 0 && `${c.lastFull.pages.toLocaleString('en-GB')} ${c.lastFull.pages === 1 ? 'page' : 'pages'}`,
    c.lastFull.minutes > 0 && `${formatDuration(c.lastFull.minutes)} listened`,
  ].filter(Boolean)
  return (
    <section className="dash-card stats-numbers-card week-compare-card" aria-labelledby="week-compare-title">
      <h2 id="week-compare-title">This week vs last week</h2>
      <p className="muted small-text">{c.weekday === 'Monday' ? 'Today, against last Monday' : `Monday to ${c.weekday}, against last week by ${c.weekday}`}</p>
      <div className="stats-numbers">
        {rows.map((r) => (
          <p key={r.key} className="stats-number">
            <strong>{r.value}</strong>
            <span className="muted">{r.label}</span>
            <CompareNote line={r.line} big />
          </p>
        ))}
      </div>
      <p className="muted small-text">Last week in full: {full.length ? full.join(' · ') : 'nothing'}</p>
    </section>
  )
}
