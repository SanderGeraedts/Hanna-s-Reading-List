import { useState } from 'react'
import type { Bracket } from '#/lib/darts/predict'
import { FIRST9_LEGS_MIN, QUICK_DARTS, TRIES_MIN, leaderboard } from '#/lib/darts/predictStats'
import type { LeaderRow, LeaderTab } from '#/lib/darts/predictStats'
import { NameFlag } from './Flag'
import { PlayerLink } from '../PlayerLink'
import { ScopeSwitch } from './BracketStats'

/**
 * The Leaderboards block (T-0212, Hanna, 13 Dec 2026): four tabs, Average · 180s · Checkout ·
 * Quickest, each with the top 5 and "Show all"; knocked-out players stay, greyed with a small ✕.
 * From the per-match stats Claude fills through the bracket MCP server.
 */

const TABS: { tab: LeaderTab; label: string; head: string }[] = [
  { tab: 'avg', label: 'Average', head: 'Average' },
  { tab: 't', label: '180s', head: '180s' },
  { tab: 'co', label: 'Checkout', head: 'Checkout' },
  { tab: 'q', label: 'Quickest', head: 'Quickest leg' },
  // the first-9 average (T-0216, Hanna, 13 Dec 2026)
  { tab: 'f9', label: 'First 9', head: 'First-9 average' },
]
const TOP = 5

const valueText = (tab: LeaderTab, r: LeaderRow) =>
  tab === 'avg' || tab === 'f9' ? r.value.toFixed(2) : tab === 't' ? String(r.value) : tab === 'co' ? `${(r.value * 100).toFixed(1)}%` : `${r.value} darts`
const subText = (tab: LeaderTab, r: LeaderRow) => (tab === 'co' ? `${r.hit}/${r.tries}` : tab === 'q' ? `${r.count} in ≤${QUICK_DARTS}` : tab === 'f9' ? `${r.count} legs` : '')

export function LeaderboardsCard({ bracket: b, labels }: { bracket: Bracket; labels: string[] }) {
  const [tab, setTab] = useState<LeaderTab>('avg')
  const [all, setAll] = useState(false)
  // the whole tournament by default; ‹ › one round (Hanna, 13 Dec 2026)
  const [round, setRound] = useState<number | null>(null)
  const anyAtAll = TABS.some((t) => leaderboard(b, t.tab).length > 0)
  const boards = TABS.map((t) => leaderboard(b, t.tab, round))
  const rows = boards[TABS.findIndex((t) => t.tab === tab)]
  const shown = all ? rows : rows.slice(0, TOP)
  const head = TABS.find((t) => t.tab === tab)!
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-leaders-title">
      <h2 id="bracket-leaders-title">Leaderboards</h2>
      {!anyAtAll ? (
        <p className="small-text muted">No leaderboard yet</p>
      ) : (
        <>
          <div className="bracket-leader-tabs" role="tablist" aria-label="Leaderboard">
            {TABS.map((t) => (
              <button
                key={t.tab}
                type="button"
                role="tab"
                id={`bracket-leader-tab-${t.tab}`}
                aria-selected={t.tab === tab}
                aria-controls="bracket-leader-panel"
                className={t.tab === tab ? 'darts-week-day on' : 'darts-week-day'}
                onClick={() => {
                  setTab(t.tab)
                  setAll(false)
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <ScopeSwitch labels={labels} round={round} onRound={(r) => {
            setRound(r)
            setAll(false)
          }} />
          <div id="bracket-leader-panel" role="tabpanel" aria-labelledby={`bracket-leader-tab-${tab}`}>
            {rows.length === 0 ? (
              <p className="small-text muted">{tab === 'co' ? `No player with ${TRIES_MIN} checkout tries yet` : tab === 'f9' ? `No player with ${FIRST9_LEGS_MIN} legs yet` : 'Nothing here yet'}</p>
            ) : (
              <table className="bracket-leaders">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Player</th>
                    <th scope="col" className="bracket-leaders-num">
                      {head.head}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r, i) => (
                    <tr key={r.slot} className={r.out ? 'out' : undefined}>
                      <td>{i + 1}</td>
                      <th scope="row">
                        <NameFlag name={b.names[r.slot]} /> <PlayerLink name={b.names[r.slot]} />
                        {r.out && (
                          <span className="bracket-leaders-out" title="knocked out" aria-label="knocked out">
                            {' '}
                            ✕
                          </span>
                        )}
                      </th>
                      <td className="bracket-leaders-num">
                        {valueText(tab, r)}
                        {subText(tab, r) && <span className="small-text muted bracket-totals-sub">{subText(tab, r)}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {rows.length > TOP && (
              <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
                {all ? 'Show top 5' : `Show all (${rows.length})`}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
