import { createContext, useContext, useState } from 'react'
import { ChristmasHat, useChristmasDarts } from './ChristmasHat'
import { HER, countdownText, playerName, resultText, roundShort } from '#/lib/darts/tournaments'
import type { Game, Knockout, PremierLeague, TournamentResult, Window } from '#/lib/darts/tournaments'
import { RivalName } from './Rivals'
import { KM_POINTS } from '#/lib/darts/worldCup'
import { scoreboard } from '#/lib/darts/scoreboard'
import type { Book } from '#/lib/library'
import type { DartsPages } from '#/lib/darts/pages'
import { knockoutRecap, knockoutTarget, leagueRecap, leagueTarget, targetLine, toWinLine } from '#/lib/darts/roundTarget'
import type { RoundRecap, RoundTarget } from '#/lib/darts/roundTarget'
import { Cover } from '../common'

/**
 * Tournaments on the Darts tab (T-0152 Design §5): the countdown, a running knock-out (her path,
 * then the whole bracket: sideways on a computer, one round at a time on a phone) or the Premier
 * League table, and after a window ends one line of what she reached.
 */

/** the Christmas hats are on (20–26 December, T-0203) */
const HatsOn = createContext(false)

/** A creature player's Christmas hat next to their name, while the hats are on. */
function Hat({ p }: { p: number }) {
  const on = useContext(HatsOn)
  return on && p !== HER ? <ChristmasHat className="by-name" /> : null
}

const weekday = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })

function Score({ g, nick, partner }: { g: Game; nick: string; partner?: string }) {
  const herA = g.a === HER
  const her = herA ? g.sa : g.sb
  const theirs = herA ? g.sb : g.sa
  const opp = herA ? g.b : g.a
  return (
    <>
      {partner ? `You & ${partner}` : 'You'} {her} – {theirs} <RivalName p={opp} nick={nick} />
      <Hat p={opp} />
      {g.winner === HER && ' ✓'}
    </>
  )
}

/** Her match today as a TV-style scoreboard (Hanna, 11 December 2026, T-0197): both scores big, the round's day and her lead. */
function LiveScore({ g, days, today, nick, label, partner, note = 'Scores are pages read in this round' }: { g: Game; days: readonly string[]; today: string; nick: string; label: string; partner?: string; note?: string }) {
  const s = scoreboard(g, days, today)
  const where = s.days > 1 ? `${label} · day ${s.day} of ${s.days}${s.lastDay ? ` · ends ${weekday(s.lastDay)}` : ''}` : `${label} · tonight`
  return (
    <div className="darts-live" role="group" aria-label={`Live score: you ${s.her}, ${playerName(s.opponent, nick)} ${s.theirs}`}>
      <p className="darts-live-where small-text">
        <span className="darts-live-dot" aria-hidden="true" /> LIVE · {where}
      </p>
      <div className="darts-live-board">
        <div className={s.lead >= 0 ? 'darts-live-side her ahead' : 'darts-live-side her'}>
          <span className="darts-live-name">{partner ? `You & ${partner}` : 'You'}</span>
          <span className="darts-live-score">{s.her}</span>
        </div>
        <span className="darts-live-dash" aria-hidden="true">–</span>
        <div className={s.lead < 0 ? 'darts-live-side ahead' : 'darts-live-side'}>
          <span className="darts-live-name">
            <RivalName p={s.opponent} nick={nick} />
            <Hat p={s.opponent} />
          </span>
          <span className="darts-live-score">{s.theirs}</span>
        </div>
      </div>
      <p className="darts-live-status">{s.status}</p>
      <p className="muted small-text">{note}</p>
    </div>
  )
}

/** The round's target (T-0201): "Beat 186 by Sunday: about 47 a day" and, while it runs, the pages still to win. */
function TargetLines({ t, today, preview, nick }: { t: RoundTarget; today: string; preview: boolean; nick: string }) {
  const toWin = toWinLine(t)
  return (
    <div className="darts-target small-text">
      {preview && (
        <p>
          Next: {t.label} vs <RivalName p={t.opponent} nick={nick} />
          <Hat p={t.opponent} />
        </p>
      )}
      <p className="darts-target-line">🎯 {targetLine(t, today)}</p>
      {toWin && <p className={t.toWin === 0 ? 'darts-target-win done' : 'darts-target-win'}>{toWin}</p>}
    </div>
  )
}

/** The recap of her last round (T-0201): both scores, the days played and her top book of it. */
function RecapCard({ r, nick, partner }: { r: RoundRecap; nick: string; partner?: string }) {
  return (
    <div className="darts-recap" role="group" aria-label={`${r.label} recap`}>
      <p className="darts-recap-head small-text">
        {r.label} recap · {r.won ? 'won ✓' : 'lost'}
      </p>
      <p>
        {partner ? `You & ${partner}` : 'You'} {r.her} – {r.theirs} <RivalName p={r.opponent} nick={nick} />
        <Hat p={r.opponent} />
      </p>
      <p className="muted small-text">
        {r.days.length} {r.days.length === 1 ? 'day' : 'days'} played
      </p>
      {r.book && (
        <div className="darts-recap-book small-text">
          <Cover book={r.book} small />
          <span>
            Top book: <strong>{r.book.title}</strong>
          </span>
        </div>
      )}
    </div>
  )
}

function MatchBox({ g, nick, seeds, partner }: { g: Game; nick: string; seeds?: readonly number[]; partner?: string }) {
  const seed = (p: number) => (seeds ? seeds.indexOf(p) + 1 : 0)
  const row = (p: number, s: number) => (
    <li className={p === HER ? 'darts-bracket-player her' : 'darts-bracket-player'}>
      <span>
        <RivalName p={p} nick={nick} />
        <Hat p={p} />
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

function KnockoutView({ ko, nick, year, today, byDay, books }: { ko: Knockout; nick: string; year: string; today: string; byDay?: DartsPages; books?: readonly Book[] }) {
  const [whole, setWhole] = useState(false)
  const [round, setRound] = useState(ko.current ?? ko.reached)
  const rd = ko.current ?? ko.reached
  const ends = ko.roundDays[rd]?.at(-1)
  const herSeed = ko.seeds ? ko.seeds.indexOf(HER) + 1 : 0
  const live = ko.current !== null ? ko.path.find((p) => p.round === ko.current) : undefined
  const target = knockoutTarget(ko, today)
  const recap = byDay && books ? knockoutRecap(ko, byDay, books) : null
  return (
    <>
      {live && <LiveScore g={live.game} days={ko.roundDays[live.round]} today={today} nick={nick} label={ko.names[live.round]} partner={ko.pair?.name} />}
      {/* the scoreboard names the round while she plays one */}
      {!live && (
        <p className="small-text">
          {ko.names[rd]}
          {ends && ` · ends ${weekday(ends)}`}
        </p>
      )}
      {target && <TargetLines t={target} today={today} preview={!target.started} nick={nick} />}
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
      {recap && <RecapCard r={recap} nick={nick} partner={ko.pair?.name} />}
    </>
  )
}

function LeagueView({ pl, nick, today, byDay, books }: { pl: PremierLeague; nick: string; today: string; byDay?: DartsPages; books?: readonly Book[] }) {
  const last = pl.her.filter((h) => h.game.winner !== undefined).at(-1)
  const finalOn = pl.final && pl.finalNight
  const tonight = !finalOn ? pl.her.find((h) => h.night === today && h.game.winner === undefined) : undefined
  const target = !finalOn ? leagueTarget(pl, today) : null
  const recap = byDay && books && !pl.final ? leagueRecap(pl, byDay, books) : null
  return (
    <>
      {tonight && <LiveScore g={tonight.game} days={[today]} today={today} nick={nick} label="League night" note="Scores are your pages of the last 7 days" />}
      {pl.next && !finalOn && (
        <p className="small-text">
          Next night: {weekday(pl.next.night)} · vs {playerName(pl.next.opponent, nick)}
        </p>
      )}
      {target && <TargetLines t={target} today={today} preview={false} nick={nick} />}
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
                <Hat p={r.player} />
              </td>
              <td>{r.won}</td>
              <td>{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {last && !recap && (
        <p className="muted small-text">
          Last night: <Score g={last.game} nick={nick} />
        </p>
      )}
      {recap && <RecapCard r={recap} nick={nick} />}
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
  byDay,
  books,
}: {
  /** her darts pages by day and her books: the round recap's top book (T-0201) */
  byDay?: DartsPages
  books?: readonly Book[]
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
  // Christmas in darts (T-0203): hats on the creature players, and on 24–26 December only a sign
  const xmas = useChristmasDarts(today)
  if (running.length)
    return (
      <HatsOn.Provider value={xmas.hats}>
        {running.map((now) => {
          const id = `darts-tournament-${now.window.code}`
          return (
            <section key={id} className="dash-card darts-wide darts-tournament" aria-labelledby={id}>
              <h2 id={id}>{`${now.tournament.full} ${year(now)}${now.ko?.pair ? ` · with ${now.ko.pair.name}` : ''}`}</h2>
              {xmas.breakSign && <p className="darts-xmas-break">Christmas break 🎄</p>}
              {now.ko && <KnockoutView ko={now.ko} nick={nick} year={year(now)} today={today} byDay={byDay} books={books} />}
              {now.pl && <LeagueView pl={now.pl} nick={nick} today={today} byDay={byDay} books={books} />}
            </section>
          )
        })}
      </HatsOn.Provider>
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
