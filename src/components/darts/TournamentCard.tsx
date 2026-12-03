import { useState } from 'react'
import { HER, countdownText, playerName, resultText, roundShort } from '#/lib/darts/tournaments'
import type { Game, Knockout, PremierLeague, TournamentResult, Window } from '#/lib/darts/tournaments'
import { RivalName } from './Rivals'
import { KM_POINTS } from '#/lib/darts/worldCup'

/**
 * Tournaments on the Darts tab (T-0152 Design §5): the countdown, a running knock-out (her path,
 * then the whole bracket: sideways on a computer, one round at a time on a phone) or the Premier
 * League table, and after a window ends one line of what she reached.
 */

const weekday = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })

function Score({ g, nick, partner }: { g: Game; nick: string; partner?: string }) {
  const herA = g.a === HER
  const her = herA ? g.sa : g.sb
  const theirs = herA ? g.sb : g.sa
  const opp = herA ? g.b : g.a
  return (
    <>
      {partner ? `You & ${partner}` : 'You'} {her} – {theirs} <RivalName p={opp} nick={nick} />
      {g.winner === HER && ' ✓'}
    </>
  )
}

function MatchBox({ g, nick, seeds, partner }: { g: Game; nick: string; seeds?: readonly number[]; partner?: string }) {
  const seed = (p: number) => (seeds ? seeds.indexOf(p) + 1 : 0)
  const row = (p: number, s: number) => (
    <li className={p === HER ? 'darts-bracket-player her' : 'darts-bracket-player'}>
      <span>
        <RivalName p={p} nick={nick} />
        {p === HER && partner && <span className="darts-pair"> with {partner}</span>}
        {seed(p) > 0 && <span className="darts-seed muted"> ({seed(p)})</span>}
      </span>
      {g.winner !== undefined && <span className="darts-bracket-score">{s}</span>}
    </li>
  )
  return (
    <ul className="darts-bracket-match">
      {row(g.a, g.sa)}
      {row(g.b, g.sb)}
    </ul>
  )
}

function KnockoutView({ ko, nick, year }: { ko: Knockout; nick: string; year: string }) {
  const [whole, setWhole] = useState(false)
  const [round, setRound] = useState(ko.current ?? ko.reached)
  const rd = ko.current ?? ko.reached
  const ends = ko.roundDays[rd]?.at(-1)
  const herSeed = ko.seeds ? ko.seeds.indexOf(HER) + 1 : 0
  return (
    <>
      <p className="small-text">
        {ko.names[rd]}
        {ends && ` · ends ${weekday(ends)}`}
      </p>
      {ko.open && <p className="muted small-text">Open draw: every round is drawn afresh</p>}
      {ko.pair && (
        <p className="small-text darts-pair-line">
          🐾 Pairs with {ko.pair.name}: your pages plus {ko.pair.name}'s walk ({KM_POINTS} points a km)
          {ko.pair.boost > 1 && `, friendship boost +${Math.round((ko.pair.boost - 1) * 100)}%`}
        </p>
      )}
      {ko.seeds && <p className="muted small-text">{herSeed ? `You're seed ${herSeed} by the Order of Merit` : 'Unseeded this time: climb the Order of Merit for a seed'}</p>}
      <ul className="darts-path small-text">
        {ko.path.map(({ round: r, game }) => (
          <li key={r}>
            {ko.names[r]} · <Score g={game} nick={nick} partner={ko.pair?.name} />
            {ko.pair && ko.pair.points[r] !== undefined && <span className="muted"> ({ko.pair.name}: {ko.pair.points[r]} walk points)</span>}
          </li>
        ))}
      </ul>
      {ko.champion && <p className="darts-big-line">Champion! 🏆</p>}
      {ko.out && <p className="small-text">Out in the {ko.names[ko.reached].toLowerCase()}. Well played!</p>}
      <button type="button" className="btn small" aria-expanded={whole} onClick={() => setWhole(!whole)}>
        Whole bracket
      </button>
      {whole && (
        <div className="darts-bracket-wrap">
          <div className="darts-bracket-tabs" role="group" aria-label="Round">
            {roundShort(ko.size).map((s, r) => (
              <button key={s} type="button" className={r === round ? 'btn small active' : 'btn small'} aria-pressed={r === round} onClick={() => setRound(r)}>
                {s}
              </button>
            ))}
          </div>
          <div className="darts-bracket" aria-label={`Bracket ${year}`}>
            {ko.rounds.map((games, r) =>
              // a field over 64 players shows only the round picked, so a phone never draws hundreds of matches
              ko.size > 64 && r !== round ? null : (
              <div key={r} className={r === round ? 'darts-bracket-round shown' : 'darts-bracket-round'}>
                <h4 className="small-text">{ko.names[r]}</h4>
                {games.length ? games.map((g, i) => <MatchBox key={i} g={g} nick={nick} seeds={ko.seeds} partner={ko.pair?.name} />) : <p className="muted small-text">To come</p>}
              </div>
              ),
            )}
          </div>
        </div>
      )}
    </>
  )
}

function LeagueView({ pl, nick }: { pl: PremierLeague; nick: string }) {
  const last = pl.her.filter((h) => h.game.winner !== undefined).at(-1)
  const finalOn = pl.final && pl.finalNight
  return (
    <>
      {pl.next && !finalOn && (
        <p className="small-text">
          Next night: {weekday(pl.next.night)} · vs {playerName(pl.next.opponent, nick)}
        </p>
      )}
      <table className="darts-ptable small-text">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Player</th>
            <th scope="col">W</th>
            <th scope="col">Pts</th>
          </tr>
        </thead>
        <tbody>
          {pl.table.map((r, i) => (
            <tr key={r.player} className={r.player === HER ? 'her' : undefined}>
              <td>{i + 1}</td>
              <td>
                <RivalName p={r.player} nick={nick} />
              </td>
              <td>{r.won}</td>
              <td>{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {last && (
        <p className="muted small-text">
          Last night: <Score g={last.game} nick={nick} />
        </p>
      )}
      {pl.final && (
        <div>
          <h4 className="small-text">Final night · top 4</h4>
          <div className="darts-bracket">
            {pl.final.map((g, i) => (
              <div key={i} className="darts-bracket-round shown">
                <p className="muted small-text">{i < 2 ? `Semi-final ${i + 1}` : 'Final'}</p>
                <MatchBox g={g} nick={nick} />
              </div>
            ))}
          </div>
          {pl.champion && <p className="darts-big-line">Champion! 🏆</p>}
        </div>
      )}
    </>
  )
}

/** One card per tournament running today (the Premier League and the Worlds can overlap); else the countdown or the last result. */
export function TournamentCard({
  results,
  windows,
  nick,
  today,
  revenge,
  bookOf,
}: {
  /** the Book of the tournament (Hanna, 3 December 2026): the book with the most pages in it */
  bookOf?: (r: TournamentResult) => string | null
  results: TournamentResult[]
  windows: Window[]
  nick: string
  today: string
  /** "The Spiky Hedgehog beat you in the UK Open — revenge at the World Matchplay?" */
  revenge?: string | null
}) {
  const running = results.filter((r) => r.window.start <= today && today <= r.window.end)
  const countdown = countdownText(windows, today)
  const ended = results.filter((r) => r.over).at(-1)
  const year = (r: TournamentResult) => r.window.end.slice(0, 4)
  if (running.length)
    return (
      <>
        {running.map((now) => {
          const id = `darts-tournament-${now.window.code}`
          return (
            <section key={id} className="dash-card darts-wide darts-tournament" aria-labelledby={id}>
              <h2 id={id}>{`${now.tournament.full} ${year(now)}${now.ko?.pair ? ` · with ${now.ko.pair.name}` : ''}`}</h2>
              {now.ko && <KnockoutView ko={now.ko} nick={nick} year={year(now)} />}
              {now.pl && <LeagueView pl={now.pl} nick={nick} />}
            </section>
          )
        })}
      </>
    )
  if (!countdown && !ended) return null
  return (
    <section className="dash-card darts-wide darts-tournament" aria-labelledby="darts-tournament-title">
      <h2 id="darts-tournament-title">Tournaments</h2>
      {countdown && <p className="darts-countdown">{countdown}</p>}
      {ended && <p className="muted">{resultText(ended.tournament, year(ended), ended)}</p>}
      {ended && bookOf?.(ended) && <p className="small-text darts-book-of">📖 Book of the tournament: {bookOf(ended)}</p>}
      {revenge && <p className="darts-revenge small-text">{revenge}</p>}
    </section>
  )
}
