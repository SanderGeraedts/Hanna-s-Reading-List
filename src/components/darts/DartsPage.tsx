import { AlbumLink } from '../albums/openAlbum'
import { useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { nickOf, opponentOf } from '#/lib/darts/store'
import { banterLine, callerOfTheDay } from '#/lib/darts/caller'
import { sleepReadIds } from '#/lib/sleepSeries'
import { dartsStats } from '#/lib/darts/stats'
import { dartsPagesByDay, withSleepAndPodcast } from '#/lib/darts/pages'
import { luckyDart } from '#/lib/darts/lucky'
import { season } from '#/lib/darts/season'
import { bestNight, checkoutRate, matchHistory, monthlyAverages, tournamentRecord } from '#/lib/darts/history'
import { useEntries } from './useEntries'
import { useRepairedDays } from '../StreakContext'
import { useDarts } from './useDarts'
import type { DartsSlotProps } from './slots'
import { BoardSlot } from './BoardSlot'
import { TournamentsSlot } from './TournamentsSlot'
import { Kickoff } from './Kickoff'
import { LuckyDart, Scoreboard, Stats, ThisMatch } from './Sections'
import { Settings } from './Settings'
import { PastBrackets } from './predict/PastBrackets'
import { TourLinks, TourYearPage } from './predict/TourYear'
import type { SeriesCode } from '#/lib/darts/tour'
import { WalkOn, markWalkOnSeen, walkOnSeen } from './WalkOn'

/**
 * The 🎯 Darts tab (T-0150 Design §3): built like Garden, one card per section in this order:
 * scoreboard, this match (legs), lucky dart, stats, trophies, the board (part 2), tournaments /
 * Order of Merit / ranking (part 3), settings. Before the kick-off: the walk-on setup instead.
 */
interface Props {
  books: Book[]
  accountId: string | null
  onShowBook?: (id: string) => void
  /** today, for tests; the device's day otherwise */
  today?: string
}

/** Where "📺 Tonight's matches" goes: a free darts schedule site with tonight's real matches and times. */
export const REAL_DARTS_SCHEDULE = 'https://www.flashscore.com/darts/'

export function DartsPage({ books, accountId, onShowBook, today }: Props) {
  const state = useDarts(accountId, books, today)
  const nick = nickOf(state.darts)
  const worm = opponentOf(state.darts)
  const slot: DartsSlotProps = { books, state, nick, worm, onShowBook }
  const { game, byDay } = state
  const heading = useRef<HTMLHeadingElement>(null)
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books])
  const lucky = useMemo(() => luckyDart(books, state.today), [books, state.today])
  const sleepIds = useMemo(() => sleepReadIds(books), [books])
  // the averages count sleep reads and podcasts too, as they are (Hanna, 12 December 2026)
  const statsByDay = useMemo(() => withSleepAndPodcast(dartsPagesByDay(books, { sleep: true }), state.podcast), [books, state.podcast])
  const stats = useMemo(() => (game && state.darts.k ? dartsStats(game, statsByDay, state.darts.k, state.today) : null), [game, statsByDay, state.darts.k, state.today])
  // T-0200: best darts night, average per month, tournament record, checkout % and match history
  const [entries] = useEntries()
  const repaired = useRepairedDays()
  const more = useMemo(() => {
    if (!game || !state.darts.k) return undefined
    const s = season(books, state.darts, state.today, [], entries, repaired, state.dog, state.podcast)
    return {
      bestNight: bestNight(s.byDay, s.days, state.today, (id) => byId.get(id)?.title),
      months: monthlyAverages(statsByDay, state.darts.k, state.today),
      records: tournamentRecord(s.tournaments),
      checkout: checkoutRate(game),
      history: matchHistory(game),
      nick,
      worm,
      hasBook: (id: string) => byId.has(id),
      onShowBook,
    }
  }, [game, books, state.darts, state.today, entries, repaired, state.dog, state.podcast, statsByDay, byId, nick, worm, onShowBook])
  // the walk-on once per new leg on this device; `shown` keeps it gone once it went
  const [gone, setGone] = useState<string | null>(null)
  // a series' year view opened from its link above Past brackets (T-0218); Back returns here
  const [tourYear, setTourYear] = useState<SeriesCode | null>(null)
  const leg = game?.current
  const walkOn = !!leg && leg.start <= state.today && gone !== leg.start + leg.number && !walkOnSeen(leg)
  const endWalkOn = () => {
    if (!leg) return
    markWalkOnSeen(leg)
    setGone(leg.start + leg.number)
    requestAnimationFrame(() => heading.current?.focus())
  }

  if (tourYear) return <TourYearPage code={tourYear} today={state.today} onBack={() => setTourYear(null)} />
  return (
    <div className="dashboard">
      <div className="darts-page">
        <header className="challenges-head">
          <h1 ref={heading} tabIndex={-1}>
            🎯 Darts
          </h1>
          {/* real darts tonight (Hanna, 30 November): just a link out, nothing fetched */}
          <a className="btn small darts-tonight-link" href={REAL_DARTS_SCHEDULE} target="_blank" rel="noopener noreferrer">
            📺 Tonight's matches
          </a>
        </header>
        {!game || !stats ? (
          <Kickoff today={state.today} onGameOn={state.save} />
        ) : (
          <div className="darts-cards">
            <Scoreboard
              game={game}
              nick={nick}
              worm={worm}
              caller={callerOfTheDay(game, statsByDay, books, nick, worm, state.today, sleepIds)}
              banter={banterLine(game, byDay, nick, state.today)}
              next={state.next}
            />
            <ThisMatch match={game.matches.at(-1)!} nick={nick} worm={worm} books={byId} today={state.today} onShowBook={onShowBook} level={state.matchLevel} />
            <LuckyDart book={lucky} onShowBook={onShowBook} />
            <Stats stats={stats} more={more} />
            {/* the trophy shelf is in 📚 Albums now (Hanna, 5 Dec 2026) */}
            <section className="dash-card" aria-labelledby="darts-trophies-title">
              <h2 id="darts-trophies-title">Trophies</h2>
              <AlbumLink id="trophies" label={`🏆 Trophies · ${game.matches.filter((m) => m.winner === 'her').length} won`} />
            </section>
            <BoardSlot {...slot} />
            <TournamentsSlot {...slot} />
            <TourLinks today={state.today} onOpen={setTourYear} />
            <PastBrackets />
            <Settings {...slot} />
          </div>
        )}
      </div>
      {walkOn && leg && <WalkOn leg={leg} nick={nick} worm={worm} onDone={endWalkOn} />}
    </div>
  )
}
