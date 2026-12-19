import { useMemo, useState } from 'react'
import { activeTop, flagOf } from '#/lib/darts/predict'
import { everyone, playerKey, rowLine } from '#/lib/darts/playerSums'
import { usePredict } from './predict/usePredict'
import { FlagsContext, NameFlag, TopContext } from './predict/Flag'
import { Top32Card } from './predict/BracketPage'
import { PlayerLink } from './PlayerLink'

/** Names shown before "Show all N". */
export const EVERYONE_SHOWN = 40

/**
 * Darts › 👤 Players (T-0245, T-0246 Design): "Find a player", the Order of Merit's top 32 and
 * everyone in her open and past brackets, A–Z, each name opening the player's page.
 */
export function PlayersTab() {
  const [p] = usePredict()
  const top = activeTop(p)
  const rows = useMemo(() => everyone(p, top), [p, top])
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  const find = playerKey(q)
  const found = find ? rows.filter((r) => r.key.includes(find)) : rows
  const shown = find || all ? found : found.slice(0, EVERYONE_SHOWN)
  return (
    <FlagsContext.Provider value={(n) => flagOf(p, n)}>
      <TopContext.Provider value={top}>
        <div className="darts-cards">
          <section className="dash-card darts-wide" aria-labelledby="darts-find-title">
            <h2 id="darts-find-title" className="visually-hidden">
              Find a player
            </h2>
            <label className="players-find">
              <span>Find a player</span>
              <input type="search" value={q} placeholder="Name" autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            </label>
          </section>
          {/* while searching the results come first (the tester, 19 Dec 2026) */}
          {!find && <Top32Card />}
          <section className="dash-card" aria-labelledby="darts-everyone-title">
            <h2 id="darts-everyone-title">Everyone in your brackets</h2>
            {!rows.length ? (
              <p className="small-text muted">Players show here once a bracket has its draw.</p>
            ) : !found.length ? (
              <p className="small-text muted" role="status">{`No player called "${q.trim()}" in your brackets.`}</p>
            ) : (
              <>
                <ul className="darts-everyone" aria-label="Everyone in your brackets, A to Z">
                  {shown.map((r) => (
                    <li key={r.key}>
                      <span className="darts-everyone-name">
                        <NameFlag name={r.name} />
                        <PlayerLink name={r.name} />
                        {r.seed && <span className="small-text muted">{` · No. ${r.seed}`}</span>}
                      </span>
                      <span className="small-text muted">{rowLine(r)}</span>
                    </li>
                  ))}
                </ul>
                {!find && found.length > EVERYONE_SHOWN && (
                  <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
                    {all ? 'Show fewer' : `Show all ${found.length}`}
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      </TopContext.Provider>
    </FlagsContext.Provider>
  )
}
