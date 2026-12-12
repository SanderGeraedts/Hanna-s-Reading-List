import { useState } from 'react'
import type { HistoryMatch, MonthAverage, TournamentRecord } from '#/lib/darts/history'
import { Bookworm } from './Bookworm'

/**
 * The darts Stats' newer parts (T-0200): the average per month as small pastel bars, a record
 * card per tournament and the folded match history. Calm and compact; the history stays closed.
 */

const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthName = (m: string, style: 'short' | 'long') =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: style, ...(style === 'long' && { year: 'numeric' }), timeZone: 'UTC' })

export const bestNightDay = longDay

const BAR_COLOURS = ['lilac', 'pink', 'peach', 'butter', 'mint', 'blue'] as const

export function MonthBars({ months }: { months: MonthAverage[] }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!months.length) return null
  const max = Math.max(1, ...months.map((m) => m.average ?? 0))
  const picked = months.find((m) => m.month === open)
  return (
    <div className="darts-months">
      <h3 className="small-text darts-stats-sub">Average per month</h3>
      <ul className="darts-month-bars" aria-label="Average pages per reading day, per month">
        {months.map((m, i) => {
          const label = `${monthName(m.month, 'long')}: ${m.average === null ? 'no reading days' : `${m.average.toFixed(1)} pages per reading day`}`
          return (
            <li key={m.month}>
              <button
                type="button"
                className={`darts-month-bar ${BAR_COLOURS[i % BAR_COLOURS.length]}${open === m.month ? ' open' : ''}`}
                aria-pressed={open === m.month}
                aria-label={label}
                onClick={() => setOpen(open === m.month ? null : m.month)}
              >
                <span className="darts-month-value small-text" aria-hidden>
                  {m.average === null ? '–' : Math.round(m.average)}
                </span>
                <span className="darts-month-fill" style={{ height: `${Math.max(4, ((m.average ?? 0) / max) * 100)}%` }} aria-hidden />
                <span className="darts-month-name small-text muted" aria-hidden>
                  {m.month.endsWith('-01') || i === 0 ? `${monthName(m.month, 'short')} ’${m.month.slice(2, 4)}` : monthName(m.month, 'short')}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="small-text muted darts-month-line" aria-live="polite">
        {picked
          ? `${monthName(picked.month, 'long')}: ${picked.pages.toLocaleString('en-GB')} pages over ${picked.days} reading ${picked.days === 1 ? 'day' : 'days'}`
          : 'Tap a month for its pages and reading days.'}
      </p>
    </div>
  )
}

export function TournamentRecords({ records }: { records: TournamentRecord[] }) {
  if (!records.length) return null
  return (
    <div className="darts-records">
      <h3 className="small-text darts-stats-sub">Tournament record</h3>
      <ul className="darts-record-cards">
        {records.map((r) => (
          <li key={r.code} className="darts-record-card">
            <h4 className="small-text">{r.name}</h4>
            <ul className="darts-record-lines">
              {r.lines.map((l, i) => (
                <li key={i} className={l.best ? 'darts-record-line best small-text' : 'darts-record-line small-text'}>
                  {l.year} · {l.text}
                  {l.best && <span className="visually-hidden"> (her best)</span>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MatchHistory({
  matches,
  nick,
  worm,
  onShowBook,
  hasBook,
}: {
  matches: HistoryMatch[]
  nick: string
  worm: string
  onShowBook?: (id: string) => void
  hasBook: (id: string) => boolean
}) {
  return (
    <details className="darts-history">
      <summary className="small-text">Match history{matches.length ? ` · ${matches.length}` : ''}</summary>
      {!matches.length ? (
        <p className="muted small-text">No match finished yet.</p>
      ) : (
        <ul className="darts-history-list">
          {matches.map((m) => (
            <li key={m.number}>
              <details className="darts-history-match">
                <summary className="small-text">
                  Match {m.number} · {shortDay(m.start)} – {shortDay(m.end)} · {m.her}–{m.worm}
                  {m.won && <span aria-label=", won"> 🏆</span>}
                  {m.hardWin && <span className="darts-hard-win"> · 💪 Hard win</span>}
                  {m.level === 'e' && <span className="muted"> · easy</span>}
                </summary>
                {m.sets.map((s) => (
                  <div key={s.set} className="darts-history-set">
                    <p className="small-text darts-history-set-title">
                      Set {s.set} · {s.her}–{s.worm}
                    </p>
                    <ul className="darts-history-legs">
                      {s.legs.map((l) => (
                        <li key={l.number} className="small-text">
                          Leg {l.number} ·{' '}
                          {l.winner === 'her' ? (
                            nick
                          ) : (
                            <>
                              <Bookworm head size={14} /> {worm}
                            </>
                          )}
                          {l.checkout && (
                            <>
                              {' '}
                              · {l.checkout.quarter ? `${l.checkout.quarter}% of ` : ''}
                              {hasBook(l.checkout.bookId) && onShowBook ? (
                                <button type="button" className="link-button darts-book-link" onClick={() => onShowBook(l.checkout!.bookId)}>
                                  <em>{l.checkout.title}</em>
                                </button>
                              ) : (
                                <em>{l.checkout.title}</em>
                              )}
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </details>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}
