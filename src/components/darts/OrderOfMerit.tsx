import { useState } from 'react'
import { FIELD, TWO_YEARS_FROM, shortTable } from '#/lib/darts/orderOfMerit'
import type { OrderOfMerit as Merit } from '#/lib/darts/orderOfMerit'
import { RivalName } from './Rivals'

/** The Order of Merit on the Darts tab (T-0152 Design §6, D-0118 §7). */
export function OrderOfMerit({ merit, best, nick, today }: { merit: Merit; best?: number; nick: string; today: string }) {
  const [all, setAll] = useState(false)
  const rows = all ? merit.rows : shortTable(merit.rows)
  return (
    <section className="dash-card" aria-labelledby="darts-merit-title">
      <h2 id="darts-merit-title">Order of Merit</h2>
      <p className="darts-merit-place">
        <span className="darts-big">#{merit.place}</span> <span className="muted">of {FIELD}</span>
      </p>
      <p className="small-text">
        {merit.points} {merit.points === 1 ? 'point' : 'points'}
        {best ? ` · best ever #${Math.min(best, merit.points > 0 ? merit.place : best)}` : ''}
      </p>
      {today >= TWO_YEARS_FROM ? (
        <p className="muted small-text">Points from the last two years of tournaments.</p>
      ) : (
        today.slice(5, 7) === '01' && <p className="muted small-text">New season. Everyone starts at 0.</p>
      )}
      <table className="darts-ptable small-text">
        <tbody>
          {rows.map((r, i) =>
            r ? (
              <tr key={r.player} className={r.player === -1 ? 'her' : undefined}>
                <td>{r.place}</td>
                <td>
                  <RivalName p={r.player} nick={nick} />
                </td>
                <td>{r.points}</td>
              </tr>
            ) : (
              <tr key={`gap-${i}`} aria-hidden>
                <td colSpan={3}>…</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      <button type="button" className="link-btn small-text" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? 'Show less' : `Show all ${FIELD}`}
      </button>
      <details className="small-text">
        <summary>How points work</summary>
        <p>Tournament round 2, 4, 8 … · Tournament win 25</p>
        <p>Points count for two years, then drop off. The creatures bring two years of earlier results with them, which fade away as new tournaments are played.</p>
      </details>
    </section>
  )
}
