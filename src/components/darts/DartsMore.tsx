import { AlbumLink } from '../albums/openAlbum'
import { useMemo } from 'react'
import type { Book } from '#/lib/library'
import { banterLine, callerOfTheDay } from '#/lib/darts/caller'
import { sleepReadIds } from '#/lib/sleepSeries'
import { dartsStats } from '#/lib/darts/stats'
import { dartsPagesByDay, withSleepAndPodcast } from '#/lib/darts/pages'
import { luckyDart } from '#/lib/darts/lucky'
import { season } from '#/lib/darts/season'
import { bestNight, checkoutRate, matchHistory, monthlyAverages, tournamentRecord } from '#/lib/darts/history'
import { useEntries } from './useEntries'
import { useRepairedDays } from '../StreakContext'
import type { DartsState } from './useDarts'
import type { DartsSlotProps } from './slots'
import { BoardSlot } from './BoardSlot'
import { TournamentsSlot } from './TournamentsSlot'
import { Kickoff } from './Kickoff'
import { LuckyDart, Scoreboard, Stats, ThisMatch } from './Sections'
import { SettingsLink } from './SettingsLink'

/**
 * Darts › ⋯ More (T-0245): everything of the old Bookworm page in its order (T-0150 Design §3):
 * scoreboard, this match (legs), lucky dart, stats, trophies, the board, tournaments / Order of
 * Merit / ranking, then the way to the settings (⚙️ Settings, T-0274). Before her first Bookworm game: the
 * kick-off, the same link below it.
 */
export function DartsMore({ books, state, nick, worm, onShowBook }: { books: Book[]; state: DartsState; nick: string; worm: string; onShowBook?: (id: string) => void }) {
  const slot: DartsSlotProps = { books, state, nick, worm, onShowBook }
  const { game, byDay } = state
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

  if (!game || !stats)
    return (
      <div className="darts-cards">
        <Kickoff today={state.today} onGameOn={state.save} />
        {/* the darts settings are on ⚙️ Settings since T-0274 */}
        <SettingsLink />
      </div>
    )
  return (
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
      <SettingsLink />
    </div>
  )
}
