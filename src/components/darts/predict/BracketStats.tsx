import { useEffect, useState } from 'react'
import { confetti } from '../../Confetti'
import { RECORD_MAX, bracketRoundLabels, statMax, avgTenths, avgText, isEdition, playersOf, shortName, statsOf } from '#/lib/darts/predict'
import type { Bracket, RecordKind, StatKind, TourRecords } from '#/lib/darts/predict'
import { BOARD_SIZE, aheadOfPace, averageBoard, averagesRound, checkoutBoard, checkoutRound, comebackLine, comebacks, highestCheckouts, leaderboard, nineWatch, progressText, tournamentTotal } from '#/lib/darts/predictStats'
import type { AverageLine, Total } from '#/lib/darts/predictStats'
import { NameFlag } from './Flag'
import { PlayerLink } from '../PlayerLink'

/**
 * The bracket's stats (T-0209, Hanna, 13 Dec 2026): a round's best and lowest averages, the
 * tournament's 180s and big fishes against the record, and the fields to type or fix a match's
 * stats on 🏁 Results. Claude fills empty ones through the bracket MCP server.
 */

/**
 * ‹ Whole tournament › and the rounds (Hanna, 13 Dec 2026): one switch for every stats block. null is
 * the whole tournament, before round 1.
 */
export function ScopeSwitch({ labels, round, onRound }: { labels: string[]; round: number | null; onRound: (r: number | null) => void }) {
  const last = labels.length - 1
  return (
    <div className="bracket-stats-round" role="group" aria-label="Whole tournament or a round">
      <button type="button" className="btn small" aria-label="Back" disabled={round === null} onClick={() => onRound(round === 0 || round === null ? null : round - 1)}>
        ‹
      </button>
      <span className="small-text">{round === null ? 'Whole tournament' : labels[round]}</span>
      <button type="button" className="btn small" aria-label="Next" disabled={round === last} onClick={() => onRound(round === null ? 0 : round + 1)}>
        ›
      </button>
    </div>
  )
}

/** undefined: the block's own opening round; null: the whole tournament */
type Scope = number | null | undefined
const scopeName = (labels: string[], r: number | null) => (r === null ? 'whole tournament' : labels[r])

/** Top 5 and lowest 5 averages of a round, ‹ › to switch rounds. */
export function AveragesCard({ bracket: b, labels }: { bracket: Bracket; labels: string[] }) {
  const [round, setRound] = useState<Scope>(undefined)
  const r = round === undefined ? averagesRound(b) : round
  const { top, low } = averageBoard(b, r)
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-averages-title">
      <h2 id="bracket-averages-title">Averages</h2>
      <ScopeSwitch labels={labels} round={r} onRound={setRound} />
      {top.length === 0 ? (
        <p className="small-text muted">No averages yet.</p>
      ) : (
        <>
          <h3 className="small-text">Top {top.length}</h3>
          <AverageList bracket={b} lines={top} label={`Best averages, ${scopeName(labels, r)}`} roundOf={r === null ? labels : undefined} />
          {low.length > 0 && (
            <>
              <h3 className="small-text">Lowest {low.length}</h3>
              <AverageList bracket={b} lines={low} label={`Lowest averages, ${scopeName(labels, r)}`} roundOf={r === null ? labels : undefined} />
            </>
          )}
        </>
      )}
    </section>
  )
}

/** The round's best 5 checkout percentages (Hanna, 13 Dec 2026), only with at least 3 checkouts hit in the match. */
export function CheckoutCard({ bracket: b, labels }: { bracket: Bracket; labels: string[] }) {
  const [round, setRound] = useState<Scope>(undefined)
  const r = round === undefined ? checkoutRound(b) : round
  const top = checkoutBoard(b, r)
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-checkout-title">
      <h2 id="bracket-checkout-title">Best checkout %</h2>
      <ScopeSwitch labels={labels} round={r} onRound={setRound} />
      {top.length === 0 ? (
        <p className="small-text muted">No checkout stats yet</p>
      ) : (
        <AverageList bracket={b} lines={top} label={`Best checkout percentages, ${scopeName(labels, r)}`} unit="%" roundOf={r === null ? labels : undefined} />
      )}
    </section>
  )
}

/** The 5 highest checkouts (T-0216, Hanna, 13 Dec 2026): "170 · Chris Dobey vs Cor Dekker · Round 1"; a tie: the earlier match first. */
export function HighestCheckoutsCard({ bracket: b, labels }: { bracket: Bracket; labels: string[] }) {
  const [round, setRound] = useState<number | null>(null)
  const top = highestCheckouts(b, round).slice(0, BOARD_SIZE)
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-high-checkouts-title">
      <h2 id="bracket-high-checkouts-title">Highest checkouts</h2>
      <ScopeSwitch labels={labels} round={round} onRound={setRound} />
      {top.length === 0 ? (
        <p className="small-text muted">No checkouts yet</p>
      ) : (
        <ol className="bracket-averages" aria-label={`Highest checkouts, ${scopeName(labels, round)}`}>
          {top.map((l) => (
            <li key={`${l.match}-${l.slot}`}>
              <span className="bracket-avg-num">{l.value}</span>
              <span className="bracket-avg-who">
                <NameFlag name={b.names[l.slot]} />
                <PlayerLink name={b.names[l.slot]} />
                <span className="small-text muted">{` vs ${shortName(b.names[l.opp])} · ${labels[l.round]}`}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** `roundOf`: on the whole tournament, each line says its round */
function AverageList({ bracket: b, lines, label, unit = '', roundOf }: { bracket: Bracket; lines: AverageLine[]; label: string; unit?: string; roundOf?: string[] }) {
  return (
    <ol className="bracket-averages" aria-label={label}>
      {lines.map((l) => (
        <li key={`${l.match}-${l.slot}`}>
          <span className={l.won ? 'bracket-avg-mark won' : 'bracket-avg-mark'} aria-label={l.won ? 'won' : 'lost'} title={l.won ? 'won' : 'lost'} />
          <span className="bracket-avg-who">
            <NameFlag name={b.names[l.slot]} />
            <PlayerLink name={b.names[l.slot]} />
            <span className="small-text muted">{` · ${l.won ? 'beat' : 'lost to'} ${l.opp >= 0 ? shortName(b.names[l.opp]) : '…'}${roundOf ? ` · ${roundOf[l.round]}` : ''}`}</span>
          </span>
          <span className="bracket-avg-num">{avgText(l.avg)}{unit}</span>
        </li>
      ))}
    </ol>
  )
}

/**
 * 180s, big fishes and 9-darters so far against the record (T-0209, T-0211): each with a progress bar
 * and a marker where the record's pace is by now (T-0214); tapping a total shows who threw them; then
 * the comebacks (T-0216).
 */
/** `plain` (the European Tour and the PCs, T-0218): the counts and who, no record bars or record fields, comebacks in legs. */
export function TotalsCard({ bracket: b, records, onRecord, plain = false }: { bracket: Bracket; records: TourRecords; onRecord?: (kind: RecordKind, value: [number, string] | null) => void; plain?: boolean }) {
  const t = tournamentTotal(b, 't', records)
  const f = tournamentTotal(b, 'f', records)
  const n = nineWatch(b, records)
  const labels = bracketRoundLabels(b)
  const top180 = leaderboard(b, 't').filter((r) => r.value > 0).slice(0, BOARD_SIZE)
  const throws = (list: number[][] | undefined, what: string) =>
    list?.length ? (
      <ul className="bracket-progress-list" aria-label={what}>
        {list.map(([p, o, r]) => (
          <li key={`${p}-${o}-${r}`}>
            <NameFlag name={b.names[p]} /> <PlayerLink name={b.names[p]} />
            <span className="small-text muted">{` · ${what === 'Big fishes' ? '170 · ' : ''}vs ${shortName(b.names[o])} · ${labels[r]}`}</span>
          </li>
        ))}
      </ul>
    ) : null
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-totals-title">
      <h2 id="bracket-totals-title">180s and big fishes</h2>
      <ul className="bracket-progress-rows">
        <ProgressRow label="180s" total={t} empty="No 180s yet" plain={plain}>
          {top180.length > 0 && (
            <ol className="bracket-progress-list" aria-label="Most 180s">
              {top180.map((r) => (
                <li key={r.slot}>
                  <NameFlag name={b.names[r.slot]} /> <PlayerLink name={b.names[r.slot]} />
                  <span className="small-text muted">{` · ${r.value}`}</span>
                </li>
              ))}
            </ol>
          )}
        </ProgressRow>
        <ProgressRow label="Big fishes" total={f} empty="No big fishes yet" plain={plain}>
          {throws(b.fish, 'Big fishes')}
        </ProgressRow>
        <ProgressRow label="9-darters" total={n} empty="No 9-darters yet" plain={plain}>
          {throws(b.nine, '9-darters')}
        </ProgressRow>
      </ul>
      <NineWatch bracket={b} records={records} plain={plain} />
      <Comebacks bracket={b} legsOnly={plain} />
      {!plain && onRecord && (
      <details className="bracket-records-edit">
        <summary className="small-text">Edit the records</summary>
        <RecordFields label="Most 180s" value={records.t} onChange={(v) => onRecord('t', v)} />
        <RecordFields label="Most big fishes" value={records.f} onChange={(v) => onRecord('f', v)} />
        <RecordFields label="Most 9-darters" value={records.n} onChange={(v) => onRecord('n', v)} />
      </details>
      )}
    </section>
  )
}

/**
 * One record row (T-0214): the total as a button that opens who threw them, a bar toward the record
 * with a marker at the record's pace by now (green at or past it, grey behind), and the numbers as text.
 */
function ProgressRow({ label, total: x, empty, children, plain = false }: { label: string; total: Total; empty: string; children: React.ReactNode; plain?: boolean }) {
  const [open, setOpen] = useState(false)
  const ahead = aheadOfPace(x)
  const text = plain ? `${x.total} in ${x.matches} ${x.matches === 1 ? 'match' : 'matches'}` : progressText(x)
  const of = x.record && !plain ? Math.max(x.record[0], x.total, 1) : null
  const id = `bracket-progress-${label.replace(/\W/g, '')}`
  return (
    <li className="bracket-progress-row">
      <button type="button" className="bracket-progress-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span>{label}</span>
        <span className="bracket-totals-num">{x.total}</span>
        <span aria-hidden>{open ? '▾' : '▸'}</span>
      </button>
      {of !== null && (
        <div className={ahead ? 'bracket-progress on' : 'bracket-progress'} role="img" aria-label={`${label}: ${text}${x.pace !== null ? (ahead ? ', on track' : ', behind') : ''}`}>
          <span className="bracket-progress-fill" style={{ width: `${Math.min(100, (x.total / of) * 100)}%` }} />
          {x.pace !== null && <span className="bracket-progress-mark" style={{ left: `${Math.min(100, (x.pace / of) * 100)}%` }} />}
        </div>
      )}
      <span className="small-text muted bracket-totals-sub">{text}</span>
      {open && (
        <div id={id} className="bracket-progress-more">
          {children || <p className="small-text muted">{empty}</p>}
        </div>
      )}
    </li>
  )
}

/** Matches won from behind (T-0216): biggest first, top 5 and "Show all". */
function Comebacks({ bracket: b, legsOnly = false }: { bracket: Bracket; legsOnly?: boolean }) {
  const [all, setAll] = useState(false)
  const list = comebacks(b, legsOnly)
  const shown = all ? list : list.slice(0, BOARD_SIZE)
  return (
    <div className="bracket-comebacks">
      <h3 className="small-text">Comebacks</h3>
      {list.length === 0 ? (
        <p className="small-text muted">No comebacks yet</p>
      ) : (
        <ol aria-label="Comebacks">
          {shown.map((x) => (
            <li key={x.match} className="small-text">
              {comebackLine(b, x)}
            </li>
          ))}
        </ol>
      )}
      {list.length > BOARD_SIZE && (
        <button type="button" className="btn small" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show top 5' : `Show all (${list.length})`}
        </button>
      )}
    </div>
  )
}

/** The 9-darters seen on this device (T-0211): the confetti bursts once per new one. */
export const NINE_SEEN_KEY = 'hrl-nine-darters-seen'
export const nineId = (b: Pick<Bracket, 'code' | 'start'>, [p, o, r]: number[]) => `${b.code}:${b.start}:${p}:${o}:${r}`

/**
 * The 9-darter watch (Hanna, 13 Dec 2026): before any, "No 9-darter yet" with the record and whether
 * this edition is on track by the matches played; after one, a gold card naming each, and a short
 * confetti burst once per new one on this device (none with reduced motion).
 */
function NineWatch({ bracket: b, records, plain = false }: { bracket: Bracket; records: TourRecords; plain?: boolean }) {
  const w = nineWatch(b, records)
  const nine = b.nine ?? []
  const labels = bracketRoundLabels(b)
  const ids = nine.map((x) => nineId(b, x)).join('|')
  useEffect(() => {
    if (!ids) return
    try {
      const seen: string[] = JSON.parse(localStorage.getItem(NINE_SEEN_KEY) ?? '[]')
      const fresh = ids.split('|').filter((id) => !seen.includes(id))
      if (!fresh.length) return
      localStorage.setItem(NINE_SEEN_KEY, JSON.stringify([...seen, ...fresh].slice(-50)))
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) confetti({ gold: true })
    } catch {
      // storage closed: no confetti, nothing else changes
    }
  }, [ids])
  // the same words as the bar above (Hanna, 13 Dec 2026): at or past the record's pace is on track
  const sub = (
    <span className="small-text muted bracket-totals-sub">
      {progressText(w)}
      {w.pace !== null && (aheadOfPace(w) ? ' · on track 🔥' : ' · behind')}
    </span>
  )
  if (!nine.length) return null
  return (
    <div className="bracket-nine gold">
      <h3 className="small-text">{nine.length === 1 ? '✨ A 9-darter!' : `✨ ${nine.length} 9-darters!`}</h3>
      <ul aria-label="9-darters">
        {nine.map(([p, o, r]) => (
          <li key={`${p}-${o}-${r}`}>
            <NameFlag name={b.names[p]} /> <PlayerLink name={b.names[p]} strong /> vs {b.names[o]} · {labels[r]}
          </li>
        ))}
      </ul>
      {!plain && sub}
    </div>
  )
}

function RecordFields({ label, value, onChange }: { label: string; value?: [number, string]; onChange: (v: [number, string] | null) => void }) {
  const [count, setCount] = useState(value ? String(value[0]) : '')
  const [edition, setEdition] = useState(value?.[1] ?? '')
  useEffect(() => {
    setCount(value ? String(value[0]) : '')
    setEdition(value?.[1] ?? '')
  }, [value])
  const commit = () => {
    if (!count && !edition) return onChange(null)
    const n = Number(count)
    if (count && Number.isInteger(n) && n <= RECORD_MAX && isEdition(edition.trim())) onChange([n, edition.trim()])
  }
  return (
    <fieldset className="bracket-record-fields">
      <legend className="small-text">{label}</legend>
      <input className="input" type="text" inputMode="numeric" maxLength={4} placeholder="Count" aria-label={`${label}: count`} value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ''))} onBlur={commit} />
      <input className="input" type="text" maxLength={7} placeholder="2024/25" aria-label={`${label}: edition`} value={edition} onChange={(e) => setEdition(e.target.value)} onBlur={commit} />
    </fieldset>
  )
}

const KINDS: { kind: StatKind; label: string }[] = [
  { kind: 'avg', label: 'Average' },
  { kind: 't', label: '180s' },
  { kind: 'f', label: 'Big fishes' },
  { kind: 'co', label: 'Checkout %' },
  { kind: 'ch', label: 'Checkouts' },
]

/** On 🏁 Results, under a played match: both players' average, 180s and big fishes, typed or fixed. */
export function MatchStatsEditor({ bracket: b, m, no, onChange }: { bracket: Bracket; m: number; no: number; onChange: (kind: StatKind, side: 0 | 1, value: number | null) => void }) {
  const players = playersOf(b, m)
  const st = statsOf(b, m)
  return (
    <details className="bracket-stats-edit">
      <summary className="small-text">📊 Stats</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Player</span>
            </th>
            {KINDS.map((k) => (
              <th key={k.kind} scope="col" className="small-text">
                {k.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((s, side) => (
            <tr key={side}>
              <th scope="row" className="small-text">
                {s >= 0 ? shortName(b.names[s]) : ''}
              </th>
              {KINDS.map((k) => (
                <td key={k.kind}>
                  <StatField
                    kind={k.kind}
                    value={st[k.kind][side]}
                    label={`${k.label} of ${s >= 0 ? b.names[s] : 'player'} in match ${no}`}
                    onChange={(v) => onChange(k.kind, side as 0 | 1, v)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function StatField({ kind, value, label, onChange }: { kind: StatKind; value: number | null; label: string; onChange: (v: number | null) => void }) {
  // averages and checkout percentages are typed with one decimal
  const tenths = kind === 'avg' || kind === 'co'
  const shown = value === null ? '' : tenths ? avgText(value) : String(value)
  const [text, setText] = useState(shown)
  useEffect(() => setText(shown), [shown])
  return (
    <input
      className="input bracket-stat-field"
      type="text"
      inputMode={tenths ? 'decimal' : 'numeric'}
      maxLength={tenths ? 5 : 2}
      aria-label={label}
      value={text}
      onChange={(e) => setText(e.target.value.replace(tenths ? /[^\d.,]/g : /\D/g, ''))}
      onBlur={() => {
        if (text.trim() === '') return value === null ? undefined : onChange(null)
        const v = tenths ? avgTenths(text, statMax(kind)) : Number(text)
        if (v === null || !Number.isInteger(v) || v > statMax(kind)) return setText(shown)
        if (v !== value) onChange(v)
      }}
    />
  )
}

/** The Stats section's open or closed choice on this device (T-0214). */
export const STATS_OPEN_KEY = 'hrl-bracket-stats-open'
/** narrower than this is a phone: the section starts closed there when nothing is saved */
export const PHONE_WIDTH = 600

export function statsOpenAtStart(): boolean {
  try {
    const saved = localStorage.getItem(STATS_OPEN_KEY)
    if (saved === '1' || saved === '0') return saved === '1'
  } catch {
    // storage closed: the default below
  }
  return typeof window === 'undefined' || !window.matchMedia ? true : !window.matchMedia(`(max-width: ${PHONE_WIDTH - 1}px)`).matches
}

/**
 * One collapsible "Stats" section around every stat block (T-0214, Hanna, 13 Dec 2026): a real button
 * with aria-expanded; the choice remembered per device; closed, a one-line summary.
 */
export function StatsSection({ summary, children }: { summary: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(statsOpenAtStart)
  const toggle = () => {
    const next = !open
    setOpen(next)
    try {
      localStorage.setItem(STATS_OPEN_KEY, next ? '1' : '0')
    } catch {
      // storage closed: it is only for this visit
    }
  }
  return (
    <section className="bracket-stats-section darts-wide" aria-labelledby="bracket-stats-title">
      <h2 id="bracket-stats-title" className="bracket-stats-section-head">
        <button type="button" aria-expanded={open} aria-controls="bracket-stats-body" onClick={toggle}>
          <span aria-hidden>{open ? '▾' : '▸'}</span> Stats
        </button>
        {!open && <span className="small-text muted">{summary}</span>}
      </h2>
      {open && (
        <div id="bracket-stats-body" className="bracket-stats-grid">
          {children}
        </div>
      )}
    </section>
  )
}
