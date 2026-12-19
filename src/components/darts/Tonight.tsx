import { useEffect, useMemo, useState } from 'react'
import {
  NONE,
  activeTop,
  bracketOf,
  bracketRoundLabels,
  bracketsOn,
  closesAt,
  flagOf,
  isKnockout,
  matchCount,
  matchDay,
  pickClosed,
  picksForTomorrow,
  playersOf,
  roundOf,
  seedOf,
  sessionOf,
  setPick,
  shortName,
  todaysGames,
  toFill,
  winnersToEnter,
  withBracket,
} from '#/lib/darts/predict'
import type { Bracket, Predict } from '#/lib/darts/predict'
import { SLAM, clockToday, drawable, groupLabel, isRounds, roundDrawn } from '#/lib/darts/rounds'
import { decodeWindows, tournamentOf } from '#/lib/darts/tournaments'
import type { Window } from '#/lib/darts/tournaments'
import { PC } from '#/lib/darts/tour'
import { inPlayingOrder, matchTime, matchTimeShort } from '#/lib/darts/orderOfPlay'
import { PERSON_COLOURS } from './predict/colours'
import { usePredict } from './predict/usePredict'
import { FlagsContext, NameFlag, SeedsContext, SlotSeed } from './predict/Flag'
import type { Mode } from './predict/BracketPage'
import { PlayerPageButton } from './PlayerLink'

/**
 * The Tonight card on top of Darts (T-0245 Design, *Tonight*): today's games of every open bracket,
 * one group per tournament in playing order, her pick a tap away until it closes; played games
 * folded away at the bottom; a line for yesterday's winners to enter and tomorrow's games to pick.
 * On a day without games: when the next ones are, or the next tournament on the calendar.
 */

/** Where "📺 Tonight's matches" goes: a free darts schedule site with tonight's real matches and times. */
export const REAL_DARTS_SCHEDULE = 'https://www.flashscore.com/darts/'

/** Open games shown before "Show all N games". */
export const TONIGHT_SHOWN = 8

/** "Sat 19 Dec" */
export const dayText = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'

/** The brackets on today, set up (the draw is in), never a Players Championship page. */
export function openBrackets(p: Predict, windows: readonly Window[], today: string): Bracket[] {
  return bracketsOn(p, windows, today)
    .filter((w) => w.code !== PC)
    .flatMap((w) => {
      const b = bracketOf(p, w)
      return b && b.go ? [b] : []
    })
}

/** The next knock-out on the darts calendar after today: "Grand Slam, from Sat 14 Nov"; null when none. */
export function nextTournament(windows: readonly Window[], today: string): string | null {
  const next = windows.filter((w) => isKnockout(w.code) && w.start > today).sort((a, b) => a.start.localeCompare(b.start))[0]
  return next ? `${tournamentOf(next.code)?.short ?? 'Darts'}, from ${dayText(next.start)}` : null
}

/** A game's round as Tonight names it: "Round 4 · last 64", "Group A · game 2". */
export function gameLabel(b: Bracket, m: number): string {
  if (isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0) return `${groupLabel(Math.floor(m / 3))} · game ${(m % 3) + 1}`
  return bracketRoundLabels(b)[roundOf(b, m).r]
}

const short = (b: Bracket) => tournamentOf(b.code)?.short ?? 'Darts'

/** The next day with games after today: the day, and per bracket its games then. */
function nextDay(brackets: readonly Bracket[], today: string): { day: string; parts: string[]; open: boolean } | null {
  let day: string | null = null
  for (const b of brackets)
    for (let m = 0; m < matchCount(b); m++) {
      const d = matchDay(b, m)
      if (d && d > today && b.res[m] < 0 && (!day || d < day)) day = d
    }
  if (!day) return null
  const parts = brackets.flatMap((b) => {
    const games = todaysGames(b, day!).filter((m) => b.res[m] < 0)
    if (!games.length) return []
    const rounds = [...new Set(games.map((m) => (isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0 ? 'Groups' : bracketRoundLabels(b)[roundOf(b, m).r])))]
    return [`${short(b)}, ${rounds.join(' & ')} · ${games.length} ${games.length === 1 ? 'game' : 'games'}`]
  })
  return { day, parts, open: brackets.some((b) => toFill(b, 0, today) > 0) }
}

/** A UK Open round still to draw (no next match day yet): its name. */
function undrawnRound(brackets: readonly Bracket[]): string | null {
  for (const b of brackets) {
    if (!isRounds(b)) continue
    const labels = bracketRoundLabels(b)
    for (let r = 1; r < labels.length; r++) if (drawable(b, r) && !roundDrawn(b, r)) return `${short(b)}, ${labels[r]}`
  }
  return null
}

interface Props {
  nick: string
  today: string
  /** the darts calendar (`darts.t`) */
  calendar: Record<string, string> | undefined
  onBracket: (mode?: Mode) => void
}

export function Tonight({ nick, today, calendar, onBracket }: Props) {
  const [p, setP] = usePredict()
  const windows = useMemo(() => decodeWindows(calendar), [calendar])
  const brackets = useMemo(() => openBrackets(p, windows, today), [p, windows, today])
  const [all, setAll] = useState(false)
  // once a minute, so picks close at 11:59 / 17:59 on an open page too (T-0219)
  const [, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60_000)
    return () => clearInterval(t)
  }, [])
  const clock = clockToday(today)
  const groups = brackets.map((b) => ({ b, games: inPlayingOrder(b, todaysGames(b, today)) })).filter((g) => g.games.length)
  const open = groups.flatMap(({ b, games }) => games.filter((m) => b.res[m] < 0).map((m) => ({ b, m })))
  const played = groups.flatMap(({ b, games }) => games.filter((m) => b.res[m] >= 0).map((m) => ({ b, m })))
  const shown = new Set((all ? open : open.slice(0, TONIGHT_SHOWN)).map(({ b, m }) => `${b.code}:${b.start}:${m}`))
  const enter = brackets.reduce(
    (a, b) => {
      const w = winnersToEnter(b, today)
      return { n: a.n + w.n, older: a.older || (w.n > 0 && !w.yesterday) }
    },
    { n: 0, older: false },
  )
  const tomorrow = brackets.reduce((a, b) => a + picksForTomorrow(b, today), 0)
  const save = (b: Bracket) => setP(withBracket(p, b))

  const game = (b: Bracket, m: number) => {
    const people = [nick, ...b.people]
    const win = b.res[m]
    const closed = win < 0 && pickClosed(b, m, today, clock)
    const mine = b.picks[0]?.[m] ?? NONE
    const time = matchTime(b, m)
    const when = time ? matchTimeShort(time) : sessionOf(b, m) === 'e' ? 'Evening' : 'Afternoon'
    const close = closesAt(b, m)?.slice(11)
    const label = gameLabel(b, m)
    return (
      <li key={`${b.code}:${b.start}:${m}`} className={win >= 0 ? 'tonight-game played' : 'tonight-game'}>
        <span className="small-text muted">
          {when}
          {win < 0 && (closed ? ' · picks closed' : close ? ` · picks close at ${close}` : '')}
          {isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0 ? ` · ${label}` : ''}
        </span>
        <div className="tonight-pair">
          {playersOf(b, m).map((s, j) => {
            const name = s >= 0 ? b.names[s] : ''
            const by = people.map((n, x) => ({ n, x })).filter(({ x }) => x > 0 && s >= 0 && b.picks[x]?.[m] === s)
            const won = win >= 0 && win === s
            const cls = ['tonight-player', mine === s && s >= 0 ? 'mine' : '', won ? 'won' : '', win >= 0 && !won ? 'lost' : ''].filter(Boolean).join(' ')
            return (
              <div key={j} className="tonight-side">
                <div className="bracket-side">
                <button
                  type="button"
                  className={cls}
                  style={{ ['--who' as string]: PERSON_COLOURS[0] }}
                  disabled={s < 0 || win >= 0 || closed}
                  aria-pressed={mine === s && s >= 0}
                  aria-label={
                    s < 0
                      ? 'Not known yet'
                      : `${name}: ${nick}'s pick in ${short(b)} ${label}${win >= 0 ? (won ? ', won' : ', lost') : closed ? ', picks closed' : ''}`
                  }
                  onClick={() => save(setPick(b, 0, m, s, today, clockToday(today)))}
                >
                  <SlotSeed slot={s} />
                  <NameFlag name={name || undefined} />
                  <span className="tonight-name">{s >= 0 ? shortName(name) : 'Not known yet'}</span>
                  {won && <span aria-hidden> 🏆</span>}
                  {win >= 0 && mine === s && <span className="tonight-mark" aria-hidden>{won ? ' ✓' : ' ✗'}</span>}
                </button>
                {/* the player's page (T-0246): the name itself is her pick */}
                <PlayerPageButton name={name || undefined} />
                </div>
                {by.length > 0 && (
                  <span className="tonight-others">
                    {by.map(({ n, x }) => (
                      <span key={x} className="bracket-badge small" style={{ ['--who' as string]: PERSON_COLOURS[x] }} title={`${n}'s pick`} aria-label={`${n}'s pick`}>
                        {initial(n)}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </li>
    )
  }

  const titleOf = (b: Bracket, games: number[]) => {
    const rounds = [...new Set(games.map((m) => (isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0 ? 'Groups' : bracketRoundLabels(b)[roundOf(b, m).r])))]
    return `${short(b)} · ${rounds.join(' & ')}`
  }

  const withContext = (b: Bracket, body: React.ReactNode) => (
    <FlagsContext.Provider value={(n) => flagOf(p, n)}>
      <SeedsContext.Provider value={(slot) => seedOf(b, slot, activeTop(p))}>{body}</SeedsContext.Provider>
    </FlagsContext.Provider>
  )

  let empty: React.ReactNode = null
  if (!groups.length) {
    if (!brackets.length) {
      const next = nextTournament(windows, today)
      empty = <p>{next ? `No darts tonight. Next tournament: ${next}.` : 'No darts on the calendar yet.'}</p>
    } else {
      const next = nextDay(brackets, today)
      const undrawn = undrawnRound(brackets)
      const anyDays = brackets.some((b) => Array.from({ length: matchCount(b) }, (_, m) => matchDay(b, m)).some(Boolean))
      if (next)
        empty = (
          <>
            <p>{`No games tonight. Next: ${dayText(next.day)} · ${next.parts.join(' · ')}.`}</p>
            {next.open && (
              <button type="button" className="btn small" onClick={() => onBracket()}>
                Pick them now
              </button>
            )}
          </>
        )
      else if (undrawn)
        empty = (
          <p>
            {`Next: ${undrawn}, once its draw is in. Type it on `}
            <button type="button" className="link-btn" onClick={() => onBracket('results')}>
              🏁 Results
            </button>
            .
          </p>
        )
      else if (!anyDays) empty = <p>No match days typed yet. Add them in Edit the draw, and tonight's games show here.</p>
      else empty = <p>No games tonight.</p>
    }
  }

  return (
    <section className="dash-card darts-tonight" aria-labelledby="darts-tonight-title">
      <h2 id="darts-tonight-title">{`🎯 Tonight · ${dayText(today)}`}</h2>
      {empty}
      {groups.map(({ b, games }) => {
        const list = games.filter((m) => b.res[m] < 0 && shown.has(`${b.code}:${b.start}:${m}`))
        if (!list.length) return null
        return (
          <div key={`${b.code}:${b.start}`} className="tonight-group">
            <h3 className="tonight-title">{titleOf(b, games)}</h3>
            {withContext(b, <ul className="tonight-games">{list.map((m) => game(b, m))}</ul>)}
          </div>
        )
      })}
      {open.length > TONIGHT_SHOWN && (
        <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${open.length} games`}
        </button>
      )}
      {played.length > 0 && (
        <details className="tonight-played">
          <summary>{`${played.length} played today`}</summary>
          {groups.map(({ b, games }) => {
            const list = games.filter((m) => b.res[m] >= 0)
            if (!list.length) return null
            return (
              <div key={`${b.code}:${b.start}`} className="tonight-group">
                <h3 className="tonight-title">{titleOf(b, games)}</h3>
                {withContext(b, <ul className="tonight-games">{list.map((m) => game(b, m))}</ul>)}
              </div>
            )
          })}
        </details>
      )}
      {(enter.n > 0 || tomorrow > 0) && (
        <ul className="tonight-todo">
          {enter.n > 0 && (
            <li>
              <button type="button" className="link-btn" onClick={() => onBracket('results')}>
                {`${enter.n} ${enter.n === 1 ? 'winner' : 'winners'} ${enter.older ? 'still' : 'from yesterday'} to enter › Results`}
              </button>
            </li>
          )}
          {tomorrow > 0 && (
            <li>
              <button type="button" className="link-btn" onClick={() => onBracket()}>
                {`${tomorrow} ${tomorrow === 1 ? 'game' : 'games'} tomorrow still to pick › Bracket`}
              </button>
            </li>
          )}
        </ul>
      )}
      {/* real darts tonight (Hanna, 30 November): just a link out, nothing fetched */}
      <a className="btn small darts-tonight-link" href={REAL_DARTS_SCHEDULE} target="_blank" rel="noopener noreferrer">
        📺 Tonight's matches
      </a>
    </section>
  )
}


