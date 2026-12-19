import { useEffect, useRef, useState } from 'react'
import { avgText, windowLabel } from '#/lib/darts/predict'
import type { BracketWindow } from '#/lib/darts/predict'
import { ET, PC, QUALIFY, RACE_SHOWN, SERIES_NAME, eventFromBracket, eventLine, eventsOf, fillEvent, parseRace, played, seasonTotals } from '#/lib/darts/tour'
import type { SeriesCode, TourEvent } from '#/lib/darts/tour'
import { usePredict } from './usePredict'
import { DashboardFrame } from '../DartsFrame'

/** "12 Sep" */
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** "12 March" */
const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const money = (n: number) => n.toLocaleString('en-GB')

/** The season's events with an open bracket's numbers filled in where the short line is still empty. */
function useSeason(code: SeriesCode, today: string) {
  const [p] = usePredict()
  const s = p.tour?.[code]
  const year = s?.y ?? Number(today.slice(0, 4))
  const events = eventsOf(s).map((e) => {
    const b = p.open.find((x) => x.code === code && x.start === e.start)
    return b ? fillEvent(e, eventFromBracket(b)) : e
  })
  return { year, events, race: parseRace(s) }
}

/** "European Tour 2026 →": opens the series' year view (T-0218). */
export function YearLink({ code, onOpen, today }: { code: SeriesCode; onOpen: () => void; today?: string }) {
  const [p] = usePredict()
  const year = p.tour?.[code]?.y ?? Number((today ?? new Date().toISOString()).slice(0, 4))
  return (
    <button type="button" className="btn small tour-year-link" onClick={onOpen}>
      {`${SERIES_NAME[code]} ${year} →`}
    </button>
  )
}

/** "Also on: PC 17 →" under the heading, when another bracket window is on today (T-0218). */
export function AlsoOn({ others, onSwitch }: { others: BracketWindow[]; onSwitch?: (id: string) => void }) {
  if (!others.length || !onSwitch) return null
  return (
    <p className="small-text tour-also-on">
      Also on:{' '}
      {others.map((w) => (
        <button key={w.id} type="button" className="btn small" onClick={() => onSwitch(w.id)}>
          {`${windowLabel(w).replace(/^📊 /, '')} →`}
        </button>
      ))}
    </p>
  )
}

/**
 * On the darts page, above "🔮 Past brackets" (T-0218): "European Tour 2026 →" and "Players
 * Championships 2026 →"; before a season's first event a muted line with its day instead.
 */
export function TourLinks({ today, onOpen }: { today: string; onOpen: (code: SeriesCode) => void }) {
  const [p] = usePredict()
  if (!p.tour?.x && !p.tour?.y) return null
  return (
    <section className="dash-card darts-wide" aria-labelledby="tour-links-title">
      <h2 id="tour-links-title">The tour this year</h2>
      <ul className="tour-links">
        {([ET, PC] as const).map((code) => {
          const s = p.tour?.[code]
          if (!s) return null
          const first = eventsOf(s).sort((a, b) => a.start.localeCompare(b.start))[0]
          return (
            <li key={code}>
              {first && first.start > today ? (
                <span className="small-text muted">{`${SERIES_NAME[code]} ${s.y} · first event ${long(first.start)}`}</span>
              ) : (
                <YearLink code={code} onOpen={() => onOpen(code)} />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The race (T-0218): a real table, the dashed qualifying line as a row of its own, "qualifies" read on each row above it. */
function RaceTable({ code, year, rows }: { code: SeriesCode; year: number; rows: { name: string; money: number; titles: number }[] }) {
  const [all, setAll] = useState(false)
  const line = QUALIFY[code]
  const shown = all ? rows : rows.slice(0, RACE_SHOWN[code])
  const sentence = code === ET ? 'Top 32 go to the European Championship' : 'Top 64 go to the Players Championship Finals'
  return (
    <>
      <table className="tour-race">
        <caption>{`Prize money race, ${SERIES_NAME[code]} ${year}`}</caption>
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col">Player</th>
            <th scope="col">Prize money (£)</th>
            <th scope="col" className="tour-race-titles">
              Titles
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.flatMap((r, i) => {
            const row = (
              <tr key={r.name} className={i < line ? undefined : 'muted'}>
                <td>{i + 1}</td>
                <th scope="row">{r.name}</th>
                <td>{money(r.money)}</td>
                <td className="tour-race-titles">
                  {r.titles}
                  {i < line && <span className="visually-hidden"> qualifies</span>}
                </td>
              </tr>
            )
            return i === line - 1
              ? [
                  row,
                  <tr key="line" className="tour-race-line">
                    <td colSpan={4}>{sentence}</td>
                  </tr>,
                ]
              : [row]
          })}
        </tbody>
      </table>
      {shown.length < line && rows.length > 0 && <p className="small-text muted tour-race-line-note">{sentence}</p>}
      {rows.length > RACE_SHOWN[code] && (
        <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show less' : 'Show all'}
        </button>
      )}
    </>
  )
}

/**
 * A series' year view (T-0218): the totals, the events (newest first, then those still to come) and
 * the prize-money race with its qualifying line. Two columns on a computer, one on a phone.
 */
export function TourYearPage({ code, today, onBack }: { code: SeriesCode; today: string; onBack: () => void }) {
  const { year, events, race } = useSeason(code, today)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const done = events.filter(played).sort((a, b) => b.start.localeCompare(a.start))
  const coming = events.filter((e) => !played(e)).sort((a, b) => a.start.localeCompare(b.start))
  const next = coming.find((e) => e.start >= today) ?? coming[0]
  const tot = seasonTotals(events)
  const first = [...events].sort((a, b) => a.start.localeCompare(b.start))[0]
  const empty = !done.length && !race.length && !events.some((e) => e.start <= today)
  const who = (x: [number, string] | null, show: (n: number) => string) =>
    x ? (
      <>
        <span className="tour-total-num">{show(x[0])}</span> {x[1]}
      </>
    ) : (
      <span className="muted">not yet</span>
    )
  const eventItem = (e: TourEvent, muted: boolean) => {
    const on = e.start <= today && today <= e.end
    return (
      <li key={e.n} className={muted ? 'small-text muted' : 'small-text'}>
        {eventLine(code, e, short)}
        {on && <strong>{' · on now'}</strong>}
      </li>
    )
  }
  return (
    <DashboardFrame>
      <div className="bracket-page tour-year">
        <p>
          <button type="button" className="btn small" onClick={onBack}>
            ← Back
          </button>
        </p>
        <header className="challenges-head">
          <h1 ref={heading} tabIndex={-1}>{`${SERIES_NAME[code]} ${year}`}</h1>
        </header>
        <p className="small-text muted bracket-when">
          {`${done.length} of ${events.length} events played`}
          {next && ` · next: ${next.name}, ${short(next.start)}`}
        </p>
        {empty ? (
          <section className="dash-card darts-wide">
            <p>{first ? `The first event is on ${long(first.start)}.` : 'The events come in once Claude has the season.'}</p>
          </section>
        ) : (
          <div className="bracket-flow darts-wide">
            <div className="bracket-flow-col">
              <section className="dash-card" aria-labelledby="tour-totals-title">
                <h2 id="tour-totals-title">Totals</h2>
                <ul className="tour-totals">
                  <li>
                    180s: <span className="tour-total-num">{tot.t}</span>
                  </li>
                  <li>
                    9-darters: <span className="tour-total-num">{tot.nine.length}</span>
                    {tot.nine.length > 0 && <span className="small-text">{` ${[...new Set(tot.nine)].join(', ')}`}</span>}
                  </li>
                  <li>Highest checkout: {who(tot.hc, String)}</li>
                  <li>Best match average: {who(tot.avg, avgText)}</li>
                  <li>
                    Most titles:{' '}
                    {tot.titles ? (
                      <>
                        <span className="tour-total-num">{tot.titles[0]}</span> {tot.titles[1].join(', ')}
                      </>
                    ) : (
                      <span className="muted">not yet</span>
                    )}
                  </li>
                </ul>
              </section>
              <section className="dash-card" aria-labelledby="tour-events-title">
                <h2 id="tour-events-title">Events</h2>
                <ul className="tour-events">
                  {done.map((e) => eventItem(e, false))}
                  {coming.map((e) => eventItem(e, true))}
                </ul>
              </section>
            </div>
            <div className="bracket-flow-col">
              <section className="dash-card" aria-labelledby="tour-race-title">
                <h2 id="tour-race-title">Prize money race</h2>
                {race.length ? <RaceTable code={code} year={year} rows={race} /> : <p className="small-text muted">The race comes in after the first event.</p>}
              </section>
            </div>
          </div>
        )}
      </div>
    </DashboardFrame>
  )
}

