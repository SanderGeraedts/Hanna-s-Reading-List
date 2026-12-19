import { useEffect, useMemo, useRef, useState } from 'react'
import { activeTop, flagOf, shortName } from '#/lib/darts/predict'
import { top32Seed } from '#/lib/darts/top32'
import {
  againstLine,
  avgLine,
  bestLine,
  claudeLine,
  coLine,
  extrasLine,
  forLine,
  hasFormStats,
  hcLine,
  matchParts,
  playerRecord,
  surnameOf,
  tLine,
  wonLostText,
} from '#/lib/darts/playerSums'
import type { PlayedMatch } from '#/lib/darts/playerSums'
import { usePredict } from './predict/usePredict'
import { FlagsContext, NameFlag } from './predict/Flag'
import { PlayerLink } from './PlayerLink'
import { dayText } from './Tonight'

/**
 * A darts player's page (T-0246 Design, *The player page*): in place of the Darts page's tabs, under
 * the Tonight card. "← Back" first, then the name; Form, Your picks, In your brackets and Matches,
 * all from her brackets (stats only from the ones still on: past brackets keep only who won).
 */

/** Matches shown before "Show all N". */
export const MATCHES_SHOWN = 10

export function PlayerPage({ name, onBack }: { name: string; onBack: () => void }) {
  const [p] = usePredict()
  const top = activeTop(p)
  const r = useMemo(() => playerRecord(p, name, top), [p, name, top])
  const heading = useRef<HTMLHeadingElement>(null)
  const [all, setAll] = useState(false)
  useEffect(() => {
    setAll(false)
    // the Darts page scrolls "← Back" into view; the focus goes to the name without moving it
    heading.current?.focus({ preventScroll: true })
  }, [name])

  const shown = r?.name ?? name.trim()
  const sur = surnameOf(shown)
  const back = (
    <button type="button" className="btn small player-back" onClick={onBack}>
      ← Back
    </button>
  )
  // a top 32 player never in her brackets: the name, flag and place, and a line saying so
  const seed = top32Seed(shown, top)
  if (!r)
    return (
      <FlagsContext.Provider value={(n) => flagOf(p, n)}>
      <div className="player-page">
        <header className="dash-card player-head">
        {back}
        <h2 ref={heading} tabIndex={-1} className="player-name">
          <NameFlag name={shown} />
          {shown}
        </h2>
        {seed && <p className="small-text muted">{`No. ${seed} in the Order of Merit`}</p>}
        <p>{`${shown} isn't in your brackets yet.`}</p>
        </header>
      </div>
      </FlagsContext.Provider>
    )

  const f = r.form
  const matches = all ? r.matches : r.matches.slice(0, MATCHES_SHOWN)
  return (
    <FlagsContext.Provider value={(n) => flagOf(p, n)}>
      <div className="player-page">
        <header className="dash-card player-head">
          {back}
          <h2 ref={heading} tabIndex={-1} className="player-name">
            <NameFlag name={r.name} />
            {r.name}
          </h2>
          {r.nick && <p className="player-nick">{`“${r.nick}”`}</p>}
          {r.seed && <p className="small-text muted">{`No. ${r.seed} in the Order of Merit`}</p>}
        </header>
        <div className="player-cards">
          <div className="player-col">
            <section className="dash-card" aria-labelledby="player-form-title">
              <h3 id="player-form-title">Form</h3>
              {f.won + f.lost > 0 && <p className="player-big">{wonLostText(f)}</p>}
              {hasFormStats(f) ? (
                <dl className="player-stats">
                  {f.avg && (
                    <div>
                      <dt>Average</dt>
                      <dd>
                        {avgLine(f.avg)}
                        <span className="small-text muted">{`, ${bestLine(f.avg.best)}`}</span>
                      </dd>
                    </div>
                  )}
                  {f.co && (
                    <div>
                      <dt>Checkout %</dt>
                      <dd>{coLine(f.co)}</dd>
                    </div>
                  )}
                  {f.hc && (
                    <div>
                      <dt>Highest checkout</dt>
                      <dd>{hcLine(f.hc)}</dd>
                    </div>
                  )}
                  {f.t && (
                    <div>
                      <dt>180s</dt>
                      <dd>{tLine(f.t)}</dd>
                    </div>
                  )}
                  {f.nine.length > 0 && (
                    <div>
                      <dt>9-darters</dt>
                      <dd>{extrasLine(f.nine, 'nine-darter', 'nine-darters')}</dd>
                    </div>
                  )}
                  {f.fish.length > 0 && (
                    <div>
                      <dt>Big fishes</dt>
                      <dd>{extrasLine(f.fish, 'big fish', 'big fishes')}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="small-text muted">{`No match stats for ${sur} yet. They come with the results (from the last 32 on in the UK Open and the Grand Slam).`}</p>
              )}
              <p className="small-text muted player-note">Stats from the brackets still on; past brackets keep only who won.</p>
            </section>
            <section className="dash-card" aria-labelledby="player-picks-title">
              <h3 id="player-picks-title">{`Your picks for ${sur}`}</h3>
              {r.her.for + r.her.against === 0 ? (
                <p>{`You haven't picked ${sur} in a match yet.`}</p>
              ) : (
                <>
                  <p>{r.her.for ? forLine(r.her, sur) : `You haven't picked ${sur} to win yet.`}</p>
                  {r.her.against > 0 && <p>{againstLine(r.her, sur)}</p>}
                </>
              )}
              {r.claude && <p className="small-text muted">{claudeLine(r.claude, sur)}</p>}
            </section>
          </div>
          <div className="player-col">
            <section className="dash-card" aria-labelledby="player-brackets-title">
              <h3 id="player-brackets-title">In your brackets</h3>
              {r.brackets.length ? (
                <ul className="player-list">
                  {r.brackets.map((l) => (
                    <li key={l.id}>
                      {l.text}
                      {l.won && (
                        <span role="img" aria-label="won the tournament">
                          {' 🏆'}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small-text muted">{`${sur} isn't in a bracket that still has its names.`}</p>
              )}
            </section>
            <section className="dash-card" aria-labelledby="player-matches-title">
              <h3 id="player-matches-title">Matches</h3>
              {r.matches.length ? (
                <>
                  <ul className="player-list">
                    {matches.map((m) => (
                      <MatchLine key={`${m.id}:${m.m}`} m={m} playerKey={r.key} />
                    ))}
                  </ul>
                  {r.matches.length > MATCHES_SHOWN && (
                    <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
                      {all ? 'Show fewer' : `Show all ${r.matches.length}`}
                    </button>
                  )}
                </>
              ) : (
                <p className="small-text muted">{`No matches for ${sur} yet: they show once both players of a match are known.`}</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </FlagsContext.Provider>
  )
}

function MatchLine({ m, playerKey }: { m: PlayedMatch; playerKey: string }) {
  const x = matchParts(m, playerKey)
  return (
    <li>
      {m.win === null && m.day ? `${dayText(m.day)} · ` : ''}
      {x.verb === 'v' ? `${x.lead} v ` : `${x.lead} · ${x.verb} `}
      <PlayerLink name={x.opp}>{shortName(x.opp)}</PlayerLink>
      {x.tail}
      {x.mine && (
        <>
          {' · you '}
          <span aria-hidden>{x.mine === 'right' ? '✓' : '✗'}</span>
          <span className="visually-hidden">{x.mine}</span>
        </>
      )}
    </li>
  )
}
