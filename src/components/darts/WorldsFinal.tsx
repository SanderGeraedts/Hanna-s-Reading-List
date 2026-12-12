import { useEffect, useRef } from 'react'
import type { Book } from '#/lib/library'
import { HER, playerName } from '#/lib/darts/tournaments'
import type { WorldsFinal } from '#/lib/darts/worldsFinal'
import { emojiOf, nicknameOf } from '#/lib/darts/rivals'
import { FLIGHTS } from '#/lib/darts/rewards'
import { Flights } from './Flights'
import { HattedFace, useChristmasDarts } from './ChristmasHat'

/**
 * The Worlds final's big night (Hanna, 29 November 2026; built 3 December): a bigger, festive
 * walk-on on her final night (with her walk-on book, like the normal walk-on), the World
 * Champion's celebration with the Worlds trophy and the gold flight, and after the final the new
 * champion's walk-on to replay. Overlays show and go like the walk-on: a tap, a key or 6 s.
 */
export const BIG_WALK_ON_MS = 6000

const GOLD = FLIGHTS.find((f) => f.id === 'worlds-gold')!.colours

function useShowAndGo(onDone: () => void, ms = BIG_WALK_ON_MS) {
  const box = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    box.current?.focus()
    const t = setTimeout(() => done.current(), ms)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        done.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [ms])
  return { box, close: () => done.current() }
}

/** A player as the walk-on calls them: her nickname, or a rival's darts nickname with their name. */
function Caller({ p, nick }: { p: number; nick: string }) {
  const { hats } = useChristmasDarts()
  if (p === HER) return <span className="darts-walkon-name">{nick}</span>
  return (
    <span className="darts-walkon-name">
      <span aria-hidden>
        <HattedFace face={emojiOf(p)} hat={hats} />{' '}
      </span>
      {nicknameOf(p)}
    </span>
  )
}

/**
 * The big walk-on: on her final night (`walker` her, `opponent` her opponent), or the replay of the
 * new champion's walk-on (`replay`). Her walk-on book walks on with her.
 */
export function WorldsWalkOn({
  walker,
  opponent,
  nick,
  book,
  year,
  replay = false,
  onDone,
}: {
  walker: number
  opponent: number | null
  nick: string
  book: Book | null
  year: string
  replay?: boolean
  onDone: () => void
}) {
  const { box, close } = useShowAndGo(onDone)
  const who = playerName(walker, nick)
  const vs = opponent !== null ? playerName(opponent, nick) : null
  const heading = replay ? `World Champion ${year}` : `World Championship ${year} · Final`
  const label = `${heading}. ${who}${vs ? ` versus ${vs}` : ''}${walker === HER && book ? `. Walking on to ${book.title}` : ''}`
  return (
    <div className="darts-walkon darts-worlds" ref={box} tabIndex={-1} role="status" onClick={close} aria-label={label}>
      <div className="darts-worlds-lights" aria-hidden />
      <div className="darts-walkon-inner" aria-hidden>
        <p className="darts-worlds-kicker">{replay ? 'The new champion’s walk-on, once more' : 'Final night'}</p>
        <p className="darts-worlds-title">{heading}</p>
        <p className="darts-walkon-nick">
          <Caller p={walker} nick={nick} />
          {walker === HER && <Flights size={44} />}
        </p>
        {walker !== HER && <p className="small-text">{who}</p>}
        {walker === HER && book && <p className="darts-worlds-book">📖 Walking on to “{book.title}”</p>}
        {vs && <p className="darts-walkon-vs">vs {vs}</p>}
        <p className="darts-worlds-crowd">Game on! The crowd is on its feet.</p>
        <p className="small-text darts-walkon-skip">Tap to skip</p>
      </div>
    </div>
  )
}

/** The World Champion's celebration: the Worlds trophy and the gold flight earned. */
export function WorldsCelebration({ year, nick, score, onDone }: { year: string; nick: string; score: string | null; onDone: () => void }) {
  const { box, close } = useShowAndGo(onDone, 8000)
  return (
    <div
      className="darts-walkon darts-worlds darts-worlds-win"
      ref={box}
      tabIndex={-1}
      role="status"
      onClick={close}
      aria-label={`${nick}, World Champion ${year}! ${score ?? ''} You won the Worlds trophy and the Worlds gold flight.`}
    >
      <div className="darts-worlds-lights" aria-hidden />
      <div className="darts-walkon-inner" aria-hidden>
        <p className="darts-worlds-trophy">🏆</p>
        <p className="darts-worlds-title">World Champion {year}!</p>
        <p className="darts-walkon-name">{nick}</p>
        {score && <p className="darts-walkon-line">{score}</p>}
        <p className="darts-walkon-nick">
          <Flights size={44} colours={GOLD} />
          <span>Worlds gold flight earned</span>
        </p>
        <p className="small-text darts-walkon-skip">Tap to close</p>
      </div>
    </div>
  )
}

/** After the final: who won, and a button to watch the new champion's walk-on again. */
export function WorldsReplayCard({ wf, nick, onReplay }: { wf: WorldsFinal; nick: string; onReplay: () => void }) {
  if (!wf.result) return null
  const { champion, runnerUp, champ, runner } = wf.result
  const herWin = champion === HER
  return (
    <section className="dash-card darts-wide darts-worlds-card" aria-labelledby="darts-worlds-replay-title">
      <h2 id="darts-worlds-replay-title">World Champion {wf.year}</h2>
      <p className="darts-big-line">
        {herWin ? `🏆 ${nick}!` : `${emojiOf(champion)} ${playerName(champion, nick)}`}
      </p>
      <p className="small-text">
        Final: {playerName(champion, nick)} {champ} – {runner} {playerName(runnerUp, nick)}
      </p>
      {herWin && (
        <p className="small-text darts-walkon-nick">
          <Flights size={28} colours={GOLD} /> Worlds gold flight earned: choose it in Darts settings
        </p>
      )}
      <button type="button" className="btn small" onClick={onReplay}>
        ▶ Watch the champion’s walk-on
      </button>
    </section>
  )
}
