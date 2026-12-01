import { useState } from 'react'
import { shortTable } from '#/lib/darts/orderOfMerit'
import { PC_WIN, seasonName } from '#/lib/darts/playersChampionship'
import type { PlayersChampionship } from '#/lib/darts/playersChampionship'
import { creatureName } from '#/lib/darts/players'
import { RivalName } from './Rivals'

/**
 * The Players Championship on the Darts tab (Hanna, 29 November): a table over the whole darts
 * season, every darts night outside the other tournaments one round of it. It starts fresh the
 * day after the Worlds. Built like the Order of Merit card: the short table, "Show all".
 */
export function PlayersChampionshipCard({ pc, nick, today }: { pc: PlayersChampionship; nick: string; today: string }) {
  const [all, setAll] = useState(false)
  const rows = all ? pc.table : shortTable(pc.table)
  const name = (p: number) => (p === -1 ? nick : creatureName(p))
  const last = pc.her.filter((g) => g.won !== undefined).at(-1)
  const tonight = pc.her.find((g) => g.night === today)
  return (
    <section className="dash-card" aria-labelledby="darts-pc-title">
      <h2 id="darts-pc-title">Players Championship {seasonName(pc.span, today)}</h2>
      {pc.nights.length === 0 ? (
        <p className="small-text">Every darts night outside the big tournaments is a Players Championship night. The first one is still to come.</p>
      ) : (
        <>
          <p className="darts-merit-place">
            <span className="darts-big">#{pc.me.place}</span> <span className="muted">of {pc.table.length}</span>
          </p>
          <p className="small-text">
            {pc.me.won} of {pc.me.played} won · {pc.me.points} {pc.me.points === 1 ? 'point' : 'points'}
          </p>
          {tonight && (
            <p className="small-text">
              Tonight vs {name(tonight.opponent)} · You {tonight.her} – {tonight.theirs}
            </p>
          )}
          {last && !tonight && (
            <p className="muted small-text">
              Last night: {last.won ? 'won' : 'lost'} {last.her}–{last.theirs} vs {name(last.opponent)}
            </p>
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
            {all ? 'Show less' : `Show all ${pc.table.length}`}
          </button>
        </>
      )}
      <details className="small-text">
        <summary>How it works</summary>
        <p>
          One match a darts night against a drawn rival: your darts pages that night against theirs. A win is {PC_WIN} points. The table starts
          again after the Worlds. The Players Championship Finals is a knock-out of its own.
        </p>
      </details>
    </section>
  )
}
