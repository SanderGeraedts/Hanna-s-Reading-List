import { useState } from 'react'
import { flagOf, matchAt, matchCount, matchesIn, playersOf, roundLabels, shortName, statsOf } from '#/lib/darts/predict'
import type { Bracket, BracketWindow } from '#/lib/darts/predict'
import { statsSummary } from '#/lib/darts/predictStats'
import { PC, eventLine, eventOf, eventToday } from '#/lib/darts/tour'
import type { TourEvent } from '#/lib/darts/tour'
import { usePredict } from './usePredict'
import { DashboardFrame } from '../DartsFrame'
import { FlagsContext, NameFlag } from './Flag'
import { AveragesCard, CheckoutCard, HighestCheckoutsCard, StatsSection, TotalsCard } from './BracketStats'
import { LegsCard } from './BracketDoubles'
import { LeaderboardsCard } from './BracketLeaders'
import { BracketTree } from './BracketTree'
import { AlsoOn, TourYearPage, YearLink } from './TourYear'

const CHIPS = ['128', '64', '32', '16', 'QF', 'SF', 'Final']
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/**
 * The "📊 PC" tab (T-0218): a Players Championship, stats only. Hanna reads, Claude fills: no picks,
 * score or edit button. A pair on back-to-back days has two chips, today's chosen.
 */
export function TourPcPage({ window: w, today, others = [], onSwitch }: { window: BracketWindow; today: string; others?: BracketWindow[]; onSwitch?: (id: string) => void }) {
  const [p] = usePredict()
  const events = w.tour?.events ?? []
  const [chosen, setChosen] = useState(() => eventToday(events, today)?.n ?? 0)
  const [year, setYear] = useState(false)
  if (year) return <TourYearPage code={PC} today={today} onBack={() => setYear(false)} />
  const ev = events.find((e) => e.n === chosen) ?? events[0]
  if (!ev) return null
  const line = eventOf(p.tour, { code: PC, start: ev.start }) ?? ev
  const b = p.open.find((x) => x.code === PC && x.start === ev.start)
  return (
    <DashboardFrame>
      <FlagsContext.Provider value={(n) => flagOf(p, n)}>
        <div className="bracket-page bracket-tv">
          <header className="challenges-head">
            <h1 tabIndex={-1}>{`📊 Players Championship ${ev.n}`}</h1>
          </header>
          <p className="small-text muted bracket-when">{`128 players · ${dayName(ev.start)}`}</p>
          <AlsoOn others={others} onSwitch={onSwitch} />
          <div className="darts-cards">
            {events.length > 1 && (
              <div className="bracket-chips darts-wide" role="group" aria-label="Players Championships">
                {events.map((e) => (
                  <button key={e.n} type="button" className={e.n === ev.n ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={e.n === ev.n} onClick={() => setChosen(e.n)}>
                    {`PC ${e.n}`}
                  </button>
                ))}
              </div>
            )}
            {b ? (
              <PcEvent bracket={b} />
            ) : line.winner ? (
              <section className="dash-card darts-wide">
                <p>{eventLine(PC, line as TourEvent, short)}</p>
              </section>
            ) : (
              <section className="dash-card darts-wide">
                <p>The draw comes in on the day. Claude fills in the results as the matches finish.</p>
              </section>
            )}
            <section className="dash-card darts-wide">
              <YearLink code={PC} onOpen={() => setYear(true)} today={today} />
            </section>
          </div>
        </div>
      </FlagsContext.Provider>
    </DashboardFrame>
  )
}

/** One PC's results, stats and tree, read-only. */
function PcEvent({ bracket: b }: { bracket: Bracket }) {
  const labels = roundLabels(b.size)
  const [round, setRound] = useState(() => {
    for (let r = labels.length - 1; r >= 0; r--) for (let i = 0; i < matchesIn(b.size, r); i++) if (b.res[matchAt(b.size, r, i)] >= 0) return r
    return 0
  })
  const playedCount = b.res.filter((x) => x >= 0).length
  const total = matchCount(b.size)
  const summary = playedCount < total ? `after ${playedCount} of ${total} matches · ${statsSummary(b).split(' · ')[1]}` : statsSummary(b)
  return (
    <>
      <section className="dash-card darts-wide" aria-labelledby="pc-results-title">
        <h2 id="pc-results-title">{`Results: ${labels[round]}`}</h2>
        <div className="bracket-chips" role="group" aria-label="Rounds">
          {CHIPS.map((c, r) => (
            <button key={c} type="button" className={r === round ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={r === round} onClick={() => setRound(r)}>
              {c}
            </button>
          ))}
        </div>
        <ul className="tour-results">
          {Array.from({ length: matchesIn(b.size, round) }, (_, i) => {
            const m = matchAt(b.size, round, i)
            const [x, y] = playersOf(b, m)
            const win = b.res[m]
            const ch = statsOf(b, m).ch
            const name = (s: number) => (s >= 0 ? shortName(b.names[s]) : '…')
            if (win < 0)
              return (
                <li key={m} className="small-text muted">
                  {`${name(x)} v ${name(y)}`}
                </li>
              )
            const score = ch[0] !== null && ch[1] !== null ? ` ${ch[0]}–${ch[1]} ` : ' v '
            return (
              <li key={m} className="small-text">
                <NameFlag name={b.names[x]} /> {win === x ? <strong>{name(x)}</strong> : name(x)}
                {score}
                {win === y ? <strong>{name(y)}</strong> : name(y)} <NameFlag name={b.names[y]} />
              </li>
            )
          })}
        </ul>
      </section>
      <StatsSection summary={summary}>
        <AveragesCard bracket={b} labels={labels} />
        <CheckoutCard bracket={b} labels={labels} />
        <HighestCheckoutsCard bracket={b} labels={labels} />
        <TotalsCard bracket={b} records={{}} plain />
        <LegsCard bracket={b} labels={labels} />
        <LeaderboardsCard bracket={b} labels={labels} />
      </StatsSection>
      <section className="dash-card darts-wide" aria-labelledby="pc-tree-title">
        <h2 id="pc-tree-title">From the last 16</h2>
        <BracketTree data={{ size: b.size, names: b.names, res: b.res, code: b.code }} label="The tree from the last 16" fromLeft={16} />
      </section>
    </>
  )
}
