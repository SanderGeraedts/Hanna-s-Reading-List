import { useMemo, useState } from 'react'
import { activeTop, shortName } from '#/lib/darts/predict'
import { CLAUDE, STAGE_NAMES, percent, seasonTable, seasonYears, upsetLine } from '#/lib/darts/bracketSeason'
import type { SeasonRow, Tally, Upset } from '#/lib/darts/bracketSeason'
import { PlayerLink } from './PlayerLink'
import { usePredict } from './predict/usePredict'
import { PastBrackets } from './predict/PastBrackets'
import { TourLinks } from './predict/TourYear'
import type { SeriesCode } from '#/lib/darts/tour'

/**
 * Darts › 📊 Season (T-0245 Design, *Season*): the season's chips, then "Hanna v Claude", "Every
 * bracket", "Right per round" and "Best upsets you called"; below them Past brackets and The tour
 * this year, moved from the old Bookworm page.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "11 Dec" */
const dayMonth = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`
/** "9 of 16"; nothing to count reads "—" (T-0245 review) */
const of = (t: Tally) => (t.of ? `${t.ok} of ${t.of}` : '—')
const withPercent = (t: Tally) => (t.of ? `${percent(t)} · ${of(t)}` : '—')

interface Props {
  nick: string
  today: string
  /** a running bracket's row: open it in the Bracket tab */
  onOpenBracket: (id: string) => void
  onTourYear: (code: SeriesCode) => void
}

export function SeasonTab({ nick, today, onOpenBracket, onTourYear }: Props) {
  const [p] = usePredict()
  const years = useMemo(() => seasonYears(p), [p])
  const [chosen, setChosen] = useState<string | null>(null)
  const year = chosen && years.includes(chosen) ? chosen : (years[0] ?? today.slice(0, 4))
  const t = useMemo(() => seasonTable(p, nick, year, activeTop(p)), [p, nick, year])
  // a past bracket's row opens its last 16 in Past brackets below
  const [past, setPast] = useState<{ id: string; n: number } | null>(null)
  const lead = t.hanna.ok - t.claude.ok
  const anyResult = t.hanna.of > 0 || t.claude.of > 0
  // Claude played none of the season's brackets: his side reads "—", no lead and no Brackets won
  const noClaude = t.rows.length > 0 && t.noClaude === t.rows.length

  const openRow = (r: SeasonRow) => {
    if (r.on) onOpenBracket(r.id)
    else setPast({ id: r.id, n: (past?.n ?? 0) + 1 })
  }

  return (
    <div className="darts-cards">
      {years.length > 1 && (
        <div className="bracket-chips darts-wide" role="group" aria-label="Season">
          {years.map((y) => (
            <button key={y} type="button" className={y === year ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={y === year} onClick={() => setChosen(y)}>
              {y}
            </button>
          ))}
        </div>
      )}
      {!t.rows.length ? (
        <section className="dash-card darts-wide" aria-labelledby="season-empty-title">
          <h2 id="season-empty-title">{`Season ${year}`}</h2>
          <p>{`No brackets in ${year} yet. When a tournament's bracket starts, your picks and Claude's add up here.`}</p>
        </section>
      ) : (
        <div className="bracket-flow darts-wide">
          <div className="bracket-flow-col">
            <section className="dash-card season-vs" aria-labelledby="season-vs-title">
              <h2 id="season-vs-title">{`${nick} v ${CLAUDE}`}</h2>
              <div className="season-vs-numbers">
                {[
                  { n: nick, x: t.hanna },
                  { n: CLAUDE, x: t.claude },
                ].map(({ n, x }) => {
                  const none = n === CLAUDE ? noClaude : x.of === 0
                  return (
                    <div key={n} className="season-vs-side">
                      <span className="season-vs-big">{none ? '—' : x.ok}</span>
                      <span>{n}</span>
                      {!none && <span className="small-text muted">{`of ${x.of} · ${percent(x)}`}</span>}
                    </div>
                  )
                })}
              </div>
              <p className="visually-hidden">{noClaude ? `${nick} ${t.hanna.ok} right picks` : `${nick} ${t.hanna.ok} · ${CLAUDE} ${t.claude.ok} right picks`}</p>
              {noClaude ? (
                <p>{`${CLAUDE} hasn't played a bracket in ${year} yet.`}</p>
              ) : anyResult ? (
                <p>{lead > 0 ? `${nick} leads by ${lead}` : lead < 0 ? `${CLAUDE} leads by ${-lead}` : 'Level'}</p>
              ) : (
                <p className="small-text muted">The first results count here.</p>
              )}
              {!noClaude && <p className="small-text">{`Brackets won: ${nick} ${t.won.hanna} · ${CLAUDE} ${t.won.claude} · level ${t.won.level}`}</p>}
            </section>
            <section className="dash-card" aria-labelledby="season-upsets-title">
              <h2 id="season-upsets-title">Best upsets you called</h2>
              {t.upsets.length ? (
                <ol className="season-upsets">
                  {t.upsets.map((u, i) => (
                    <li key={i}>
                      <UpsetLine u={u} />
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="small-text muted">No upsets called yet this season: pick an unseeded or lower-seeded player, and when they win it shows here.</p>
              )}
            </section>
          </div>
          <div className="bracket-flow-col">
            <section className="dash-card" aria-labelledby="season-every-title">
              <h2 id="season-every-title">Every bracket</h2>
              <table className="bracket-score season-table" aria-labelledby="season-every-title">
                <thead>
                  <tr>
                    <th scope="col">Tournament</th>
                    <th scope="col">{nick}</th>
                    <th scope="col">{CLAUDE}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r) => (
                    <tr key={r.id}>
                      <th scope="row">
                        <button type="button" className="link-btn" onClick={() => openRow(r)}>
                          {`${r.name} · from ${dayMonth(r.start)}`}
                          {r.on && ' (on)'}
                        </button>
                      </th>
                      <td>
                        {of(r.hanna)}
                        {r.winner === 'hanna' && <span aria-label=": won the bracket"> 🏆</span>}
                      </td>
                      <td>
                        {r.claude ? of(r.claude) : '—'}
                        {r.winner === 'claude' && <span aria-label=": won the bracket"> 🏆</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {t.noClaude > 0 && <p className="small-text muted">{`Claude didn't play in ${t.noClaude} ${t.noClaude === 1 ? 'bracket' : 'brackets'}.`}</p>}
            </section>
            <section className="dash-card" aria-labelledby="season-round-title">
              <h2 id="season-round-title">Right per round</h2>
              {t.perRound.length ? (
                <>
                  <table className="bracket-score season-table" aria-labelledby="season-round-title">
                    <thead>
                      <tr>
                        <th scope="col">Round</th>
                        <th scope="col">{nick}</th>
                        <th scope="col">{CLAUDE}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.perRound.map((x) => (
                        <tr key={x.stage}>
                          <th scope="row">{STAGE_NAMES[x.stage]}</th>
                          <td>{withPercent(x.hanna)}</td>
                          <td>{withPercent(x.claude)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="small-text muted">Past brackets keep their last 16 only, so earlier rounds count the brackets still on.</p>
                </>
              ) : (
                <p className="small-text muted">The first results count here.</p>
              )}
            </section>
          </div>
        </div>
      )}
      <PastBrackets want={past} />
      <TourLinks today={today} onOpen={onTourYear} />
    </div>
  )
}

/** An upset's line with both names opening their pages (T-0246): "K. Huybrechts beat 24 R. Cross · UK Open, Round 4 · Claude had Cross". */
function UpsetLine({ u }: { u: Upset }) {
  const line = upsetLine(u)
  const name = (seed: number | null, n: string) => (
    <>
      {seed ? `${seed} ` : ''}
      <PlayerLink name={n}>{shortName(n)}</PlayerLink>
    </>
  )
  const lead = `${u.winnerSeed ? `${u.winnerSeed} ` : ''}${shortName(u.winner)} beat ${u.loserSeed ? `${u.loserSeed} ` : ''}${shortName(u.loser)}`
  return (
    <>
      {name(u.winnerSeed, u.winner)}
      {' beat '}
      {name(u.loserSeed, u.loser)}
      {line.startsWith(lead) ? line.slice(lead.length) : ` · ${u.where}`}
    </>
  )
}
