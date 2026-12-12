import { useCallback, useEffect, useMemo, useState } from 'react'
import { pcOf, season } from '#/lib/darts/season'
import { betterBest } from '#/lib/darts/orderOfMerit'
import { BETWEEN_LEGS, betweenLegs, nightBadges, weekFromCalendar } from '#/lib/darts/nights'
import { askWindow } from '#/lib/darts/entries'
import { pileBookFor } from '#/lib/darts/genreNight'
import { headToHeads, revengeLine, rivalProfile, rivalTitles, tournamentGames } from '#/lib/darts/rivals'
import { matchProgramme } from '#/lib/darts/programme'
import { bookOfTournament } from '#/lib/darts/news'
import { career, reviewSpan, seasonReview, seasonsOf } from '#/lib/darts/career'
import type { DartsSlotProps } from './slots'
import { useDartsCalendar } from './useDartsCalendar'
import { useEntries } from './useEntries'
import { DartsWeekDays } from './DartsWeekCard'
import { TournamentCard } from './TournamentCard'
import { FieldSizeCard } from './FieldSizeCard'
import { OrderOfMerit } from './OrderOfMerit'
import { PlayersChampionshipCard } from './PlayersChampionshipCard'
import { BookRanking } from './BookRanking'
import { RivalCard, RivalContext } from './Rivals'
import { CareerCard, MatchProgramme, SeasonReviewCard, usePuzzleLog } from './SeasonCards'
import { useRepairedDays } from '../StreakContext'
import { WORLDS_CHAMPION_SEEN, WORLDS_WALKON_SEEN, markSeenOnDevice, seenOnDevice, worldsFinal } from '#/lib/darts/worldsFinal'
import { worldsPreview } from '#/lib/devPreview'
import { walkOnBook } from '#/lib/darts/programme'
import { HER } from '#/lib/darts/tournaments'
import { WorldsCelebration, WorldsReplayCard, WorldsWalkOn } from './WorldsFinal'

/**
 * Darts part 3's slot on the Darts tab (T-0152 Design §1–§7): a quiet line when her darts calendar
 * can't be reached, the match programme (with the genre of the night) and Between legs on a darts
 * day, the season review after the Worlds, "How many players?"
 * the week before a knock-out, tournaments, this week's darts days, the Order of Merit, the
 * Players Championship table, her career and the ranking of her books. Each a card of its own.
 * A rival's name opens their profile card.
 */
export function TournamentsSlot({ books, state, nick, worm, onShowBook }: DartsSlotProps) {
  const cal = useDartsCalendar(state)
  const [entries, setEntries] = useEntries()
  const { darts, today } = state
  // repaired days (skip days) count as read for a nine-darter and keep the puzzle run
  const repaired = useRepairedDays()
  const s = useMemo(() => season(books, darts, today, [], entries, repaired, state.dog, state.podcast), [books, darts, today, entries, repaired, state.dog, state.podcast])
  const calendarDays = useMemo(() => new Set(cal.answer?.days ?? []), [cal.answer])
  const isDartsDay = s.days.has(today)
  const legs = betweenLegs(s.rawByDay, today)
  const badges = nightBadges(s.rawByDay, s.days, today)
  const genre = s.genres.get(today) ?? null
  const pileBook = useMemo(() => (genre ? pileBookFor(books, genre, today) : null), [books, genre, today])
  const ask = askWindow(s.windows, today)
  const programme = useMemo(() => matchProgramme(s, books, today), [s, books, today])
  const revenge = useMemo(() => revengeLine(s.tournaments, s.windows, today), [s, today])
  const log = usePuzzleLog()
  const kickoff = darts.k && darts.k <= today ? darts.k : null
  const review = useMemo(() => {
    const span = reviewSpan(s.windows, kickoff ?? undefined, today)
    return span ? seasonReview(s, log, span, today) : null
  }, [s, log, kickoff, today])
  const path = useMemo(() => (kickoff ? career(s, log, kickoff, today, darts.m, repaired) : null), [s, log, kickoff, today, darts.m, repaired])

  // recurring rivals: tap a name for the profile; her record counts tournaments and every season's Players Championship
  const [rival, setRival] = useState<number | null>(null)
  const closeRival = useCallback(() => setRival(null), [])
  const profile = useMemo(() => {
    if (rival === null) return null
    const pcGames = kickoff
      ? seasonsOf(s.windows, kickoff, today).flatMap((span) =>
          pcOf(s, span, today)
            .her.filter((g) => g.won !== undefined)
            .map((g) => ({ opponent: g.opponent, won: !!g.won })),
        )
      : []
    return rivalProfile(rival, s.merit, rivalTitles(s.tournaments), headToHeads([...tournamentGames(s.tournaments), ...pcGames]))
  }, [rival, s, kickoff, today])

  // the Worlds final's big night (Hanna, 29 November 2026): the big walk-on once on her final night,
  // the celebration once when she wins, and the new champion's walk-on to replay after the final
  const wf = useMemo(() => {
    const worked = worldsFinal(s.tournaments, today)
    return import.meta.env.DEV ? worldsPreview(worked, today) : worked
  }, [s.tournaments, today])
  const walkBook = useMemo(() => walkOnBook(books), [books])
  const [bigWalkOn, setBigWalkOn] = useState<'final' | 'replay' | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  useEffect(() => {
    if (!wf) return
    if (wf.bigNight && !seenOnDevice(WORLDS_WALKON_SEEN, wf.key)) setBigWalkOn('final')
    else if (wf.celebrate && !seenOnDevice(WORLDS_CHAMPION_SEEN, wf.key)) setCelebrating(true)
  }, [wf])
  const endBigWalkOn = useCallback(() => {
    if (wf && bigWalkOn === 'final') markSeenOnDevice(WORLDS_WALKON_SEEN, wf.key)
    setBigWalkOn(null)
  }, [wf, bigWalkOn])
  const endCelebration = useCallback(() => {
    if (wf) markSeenOnDevice(WORLDS_CHAMPION_SEEN, wf.key)
    setCelebrating(false)
  }, [wf])

  // her best-ever place (D-0117 `m`), saved when it gets better
  const best = betterBest(darts.m, s.merit.place, s.merit.points)
  useEffect(() => {
    if (best !== undefined) state.save({ ...darts, m: best })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [best])

  return (
    <RivalContext.Provider value={setRival}>
      {cal.failed && <p className="muted small-text darts-wide darts-cal-failed">Couldn't reach your darts calendar</p>}
      {wf?.replay && <WorldsReplayCard wf={wf} nick={nick} onReplay={() => setBigWalkOn('replay')} />}
      {wf && bigWalkOn === 'final' && (
        <WorldsWalkOn walker={HER} opponent={wf.opponent} nick={nick} book={walkBook} year={wf.year} onDone={endBigWalkOn} />
      )}
      {wf?.result && bigWalkOn === 'replay' && (
        <WorldsWalkOn
          walker={wf.result.champion}
          opponent={wf.result.runnerUp}
          nick={nick}
          book={wf.result.champion === HER ? walkBook : null}
          year={wf.year}
          replay
          onDone={endBigWalkOn}
        />
      )}
      {wf?.result && celebrating && !bigWalkOn && (
        <WorldsCelebration
          year={wf.year}
          nick={nick}
          score={`Final: ${wf.result.champ} – ${wf.result.runner}`}
          onDone={endCelebration}
        />
      )}
      {programme && <MatchProgramme programme={programme} pileBook={pileBook} nick={nick} today={today} onShowBook={onShowBook} />}
      {review && <SeasonReviewCard review={review} worm={worm} />}
      {isDartsDay && (
        <section className="dash-card darts-wide darts-between" aria-labelledby="darts-legs-title">
          <h2 id="darts-legs-title">Between legs</h2>
          <p className="darts-chip small-text">Darts night · pages ×2</p>
          {/* the genre of the night and its pile book are on the match programme just above */}
          {legs.done ? <p>Night badge earned 🎯</p> : <p className="small-text">Read {BETWEEN_LEGS} pages today</p>}
          <div className="darts-bar" role="progressbar" aria-label="Between legs" aria-valuemin={0} aria-valuemax={BETWEEN_LEGS} aria-valuenow={Math.min(BETWEEN_LEGS, legs.pages)}>
            <span style={{ width: `${Math.min(100, (legs.pages / BETWEEN_LEGS) * 100)}%` }} />
          </div>
          <p className="small-text">
            {Math.min(BETWEEN_LEGS, legs.pages)} / {BETWEEN_LEGS}
          </p>
          <p className="muted small-text">Night badges: {badges}</p>
        </section>
      )}
      {ask && <FieldSizeCard window={ask} today={today} entries={entries} onChange={setEntries} />}
      <TournamentCard
        results={s.tournaments}
        windows={s.windows}
        nick={nick}
        today={today}
        revenge={revenge}
        bookOf={(r) => bookOfTournament(r, s.byDay, books)?.title ?? null}
        byDay={s.byDay}
        books={books}
      />
      {!weekFromCalendar(today, calendarDays) && (
        <section className="dash-card" aria-labelledby="darts-week-title">
          <h2 id="darts-week-title">This week</h2>
          <DartsWeekDays state={state} />
        </section>
      )}
      <OrderOfMerit merit={s.merit} best={best ?? darts.m} nick={nick} today={today} />
      {s.pc && <PlayersChampionshipCard pc={s.pc} nick={nick} today={today} />}
      {path && <CareerCard c={path} worm={worm} />}
      <BookRanking books={books} state={state} onShowBook={onShowBook} />
      {profile && <RivalCard profile={profile} onClose={closeRival} />}
    </RivalContext.Provider>
  )
}
