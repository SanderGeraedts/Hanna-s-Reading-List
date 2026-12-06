import { useState } from 'react'
import { KNOCKOUTS, idOf, newBracket, withBracket } from '#/lib/darts/predict'
import { addDaysIso } from '#/lib/darts/ical'
import { usePredict } from './usePredict'

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/**
 * "Prediction brackets" in Darts settings (T-0170): a tick per knock-out tournament (none by
 * default, never the Premier League), and a bracket started by hand for one missing from the
 * calendar. A bracket started by hand can be stopped while nothing is typed in it.
 */
export function PredictSettings({ today }: { today: string }) {
  const [p, setP] = usePredict()
  const [code, setCode] = useState(KNOCKOUTS[0].code)
  const [day, setDay] = useState(today)
  const toggle = (c: string, on: boolean) => setP({ ...p, tick: on ? [...p.tick, c] : p.tick.filter((x) => x !== c) })
  const hand = p.open.filter((b) => b.hand)
  const exists = p.open.some((b) => idOf(b) === `${code}:${day}`)
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= addDaysIso(today, -45)
  return (
    <div className="darts-field predict-settings">
      <span className="darts-field-label">Prediction brackets</span>
      <p className="small-text muted">A 🔮 bracket tab from a week before a ticked tournament until 3 days after it. Uses your darts calendar.</p>
      <ul className="predict-ticks">
        {KNOCKOUTS.map((t) => (
          <li key={t.code}>
            <label>
              <input type="checkbox" checked={p.tick.includes(t.code)} onChange={(e) => toggle(t.code, e.target.checked)} /> {t.full}
            </label>
          </li>
        ))}
      </ul>
      <fieldset className="predict-hand">
        <legend className="small-text">Start a bracket by hand</legend>
        <p className="small-text muted">For a tournament that isn't in your darts calendar.</p>
        <div className="predict-hand-row">
          <label className="small-text">
            Tournament{' '}
            <select className="input" value={code} onChange={(e) => setCode(e.target.value)}>
              {KNOCKOUTS.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.full}
                </option>
              ))}
            </select>
          </label>
          <label className="small-text">
            First day <input className="input" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <button type="button" className="btn small" disabled={!validDay || exists} onClick={() => setP(withBracket(p, newBracket(code, day, { hand: true })))}>
            Start
          </button>
        </div>
        {hand.length > 0 && (
          <ul className="predict-hand-list small-text">
            {hand.map((b) => {
              const t = KNOCKOUTS.find((x) => x.code === b.code)
              const empty = !b.names.some(Boolean)
              return (
                <li key={idOf(b)}>
                  {`${t?.full ?? b.code} from ${short(b.start)}`}
                  {empty && (
                    <button type="button" className="link-btn small-text" onClick={() => setP({ ...p, open: p.open.filter((x) => x !== b) })}>
                      Stop
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </fieldset>
    </div>
  )
}
