import { useMemo } from 'react'
import { NONE, activeTop, flagOf, seedOf, bracketOf, bracketOn, playersOf, bracketRoundLabels, roundOf, todaysGames, nicknameOf } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { decodeWindows, tournamentOf } from '#/lib/darts/tournaments'
import { nickOf } from '#/lib/darts/store'
import type { DartsState } from '../useDarts'
import { usePredict } from './usePredict'
import { PERSON_COLOURS } from './colours'
import { inPlayingOrder, matchTime, matchTimeShort } from '#/lib/darts/orderOfPlay'
import { FlagsContext, NameFlag, SeedsContext, SlotSeed } from './Flag'

const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'

/** The running bracket and today's games in it, for the dashboard block (Hanna, 6 Dec 2026). */
export function useTodaysGames(state: DartsState): { flagFor: (n?: string) => string | null; seedFor: (slot: number) => number | null; bracket: Bracket | null; games: number[]; people: string[]; title: string } {
  const [p] = usePredict()
  const windows = useMemo(() => decodeWindows(state.darts.t), [state.darts.t])
  const w = bracketOn(p, windows, state.today)
  const b = w ? (bracketOf(p, w) ?? null) : null
  const games = b?.go ? todaysGames(b, state.today) : []
  return { flagFor: (n?: string) => flagOf(p, n), seedFor: (slot: number) => (b ? seedOf(b, slot, activeTop(p)) : null), bracket: b, games, people: b ? [nickOf(state.darts), ...b.people] : [], title: w ? (tournamentOf(w.code)?.short ?? 'Darts') : '' }
}

/** The list itself: "Littler v Cross", everyone's pick as coloured initials, the winner once it's in. */
export function TodaysGamesList({ bracket: b, games, people }: { bracket: Bracket; games: number[]; people: string[] }) {
  const labels = bracketRoundLabels(b)
  return (
    <ul className="bracket-today">
      {/* in playing order on a Worlds day (Hanna, 11 Dec 2026, T-0194) */}
      {inPlayingOrder(b, games).map((m) => {
        const [x, y] = playersOf(b, m)
        const win = b.res[m]
        const time = matchTime(b, m)
        return (
          <li key={m}>
            <span className="small-text muted">{labels[roundOf(b.size, m).r]}{time ? ` · ${matchTimeShort(time)}` : ''}</span>
            <span className="bracket-today-match">
              {[x, y].map((s, j) => {
                const by = people.map((n, i) => ({ n, i })).filter(({ i }) => s >= 0 && b.picks[i]?.[m] === s)
                return (
                  <span key={j} className="bracket-today-side">
                    {j === 1 && <span className="muted"> v </span>}
                    <span className={win >= 0 && win === s ? 'bracket-today-name won' : 'bracket-today-name'}>
                      <SlotSeed slot={s} />
                      <NameFlag name={s >= 0 ? b.names[s] : undefined} />
                      {s >= 0 ? b.names[s] : 'Not known yet'}
                      {/* the darts nickname, where known (T-0220) */}
                      {s >= 0 && nicknameOf(b, s) && <span className="bracket-nick">{nicknameOf(b, s)}</span>}
                    </span>
                    {by.map(({ n, i }) => (
                      <span key={i} className="bracket-badge" style={{ ['--who' as string]: PERSON_COLOURS[i] }} title={`${n}'s pick`} aria-label={`${n}'s pick`}>
                        {initial(n)}
                      </span>
                    ))}
                  </span>
                )
              })}
              {win === NONE ? null : <span className="small-text"> · 🏆 played</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** The dashboard block: only on a day with games in the running bracket; a tap opens the bracket. */
export function TodaysGamesCard({ state, onOpen }: { state: DartsState; onOpen?: () => void }) {
  const { bracket, games, people, title, flagFor, seedFor } = useTodaysGames(state)
  if (!bracket || games.length === 0) return null
  return (
    <section className="dash-card bracket-today-card" aria-labelledby="todays-games-title">
      <h2 id="todays-games-title">{`🔮 Today's games · ${title}`}</h2>
      <FlagsContext.Provider value={flagFor}>
        <SeedsContext.Provider value={seedFor}>
          <TodaysGamesList bracket={bracket} games={games} people={people} />
        </SeedsContext.Provider>
      </FlagsContext.Provider>
      {onOpen && (
        <button type="button" className="btn small" onClick={onOpen}>
          Open the bracket
        </button>
      )}
    </section>
  )
}
