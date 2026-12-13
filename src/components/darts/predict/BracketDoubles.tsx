import { BOARD_ORDER } from '#/lib/darts/board'
import { BOARD_R } from '#/lib/darts/boardDarts'
import { useState } from 'react'
import { DOUBLES, doubleLabel, doublesOf, roundOf } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { BOARD_COLOURS } from '../Board'
import { ScopeSwitch } from './BracketStats'
import { dartsPerLeg, legBars, legsIn, quickestLegs } from '#/lib/darts/predictStats'

/**
 * Doubles used (T-0210, Hanna, 13 Dec 2026): a small dartboard in the real colours where every
 * double the tournament's legs were won on lights up, with its count just outside the board (the
 * bull's on the bull); the doubles not used yet are dimmed. Filled by Claude through the bracket
 * MCP server (`set_doubles`, only ever up).
 */

const R = BOARD_R
/** the count's distance from the centre: just outside the rim */
const COUNT_R = 134
const DIM = 0.45
const rad = (deg: number) => (deg * Math.PI) / 180

function arc(r1: number, r2: number, a1: number, a2: number) {
  const p = (r: number, a: number) => `${(r * Math.sin(rad(a))).toFixed(2)} ${(-r * Math.cos(rad(a))).toFixed(2)}`
  return `M ${p(r1, a1)} L ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`
}

/** "18 of 21 used · 211 legs · from 14 of 15 matches" */
export function doublesLine(b: Pick<Bracket, 'dbl' | 'res' | 'size'>, round: number | null = null): string {
  const d = doublesOf(b, round)
  // the round's played matches, or the whole tournament's
  const played = b.res.filter((x, m) => x >= 0 && (round === null || roundOf(b.size, m).r === round)).length
  return `${d.used.length} of ${DOUBLES} used · ${d.legs} ${d.legs === 1 ? 'leg' : 'legs'} · from ${d.matches} of ${played} ${played === 1 ? 'match' : 'matches'}`
}

/**
 * The Legs block (T-0211, Hanna, 13 Dec 2026): the doubles board (T-0210), then the quickest legs and
 * the darts per leg as a small bar chart, for the whole tournament or ‹ › one round.
 */
export function LegsCard({ bracket: b, labels }: { bracket: Bracket; labels: string[] }) {
  // null: the whole tournament (the default); else a round
  const [round, setRound] = useState<number | null>(null)
  const hasDoubles = doublesOf(b).used.length > 0
  const roundDoubles = doublesOf(b, round).used.length > 0
  const anyLegs = legsIn(b, null).some(Boolean)
  const hist = legsIn(b, round)
  const bars = legBars(hist)
  const quick = quickestLegs(hist)
  const avg = dartsPerLeg(hist)
  const top = Math.max(1, ...bars.map((x) => x.legs))
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
  const darts = (x: { darts: number; more: boolean }) => `${x.darts}${x.more ? '+' : ''} darts`
  return (
    <section className="dash-card bracket-stats-card" aria-labelledby="bracket-legs-title">
      <h2 id="bracket-legs-title">Legs</h2>
      {!hasDoubles && !anyLegs && <p className="small-text muted">No legs yet</p>}
      {/* one switch for the whole block: the board follows it too (Hanna, 13 Dec 2026) */}
      {(hasDoubles || anyLegs) && <ScopeSwitch labels={labels} round={round} onRound={setRound} />}
      {hasDoubles && (
        <>
          <h3 className="small-text">Doubles used</h3>
          {roundDoubles ? <DoublesBoard bracket={b} round={round} /> : <p className="small-text muted">No doubles yet</p>}
        </>
      )}
      {anyLegs && (
        <>
          {bars.length === 0 ? (
            <p className="small-text muted">No legs yet</p>
          ) : (
            <>
              <h3 className="small-text">Quickest legs</h3>
              <p className="small-text bracket-quick">{quick.map((x) => `${darts(x)} ×${x.legs}`).join(' · ')}</p>
              <h3 className="small-text">Darts per leg</h3>
              <div className="bracket-legbars" aria-hidden>
                {bars.map((x, k) => (
                  <div key={x.darts} className={k === 0 ? 'bracket-legbar quickest' : 'bracket-legbar'} title={`${darts(x)}: ${plural(x.legs, 'leg')}`}>
                    <span style={{ height: `${(x.legs / top) * 100}%` }} />
                    <small>{k === 0 || k === bars.length - 1 || x.darts % 5 === 0 ? `${x.darts}${x.more ? '+' : ''}` : ''}</small>
                  </div>
                ))}
              </div>
              <ul className="visually-hidden" aria-label="Legs per number of darts">
                {bars
                  .filter((x) => x.legs > 0)
                  .map((x) => (
                    <li key={x.darts}>{`${darts(x)}: ${plural(x.legs, 'leg')}`}</li>
                  ))}
              </ul>
              {avg !== null && <p className="small-text bracket-doubles-line">{`${avg.toFixed(1)} darts per leg`}</p>}
            </>
          )}
        </>
      )}
    </section>
  )
}

/** The doubles used (T-0210): the board, a list for screen readers and the line under it. */
function DoublesBoard({ bracket: b, round }: { bracket: Bracket; round: number | null }) {
  const d = doublesOf(b, round)
  const bull = d.counts[DOUBLES - 1]
  return (
    <>
      {d.used.length > 0 && (
        <>
          <svg viewBox="-150 -150 300 300" className="bracket-doubles-board" aria-hidden>
            <circle r={R.rim} fill={BOARD_COLOURS.rim} />
            {BOARD_ORDER.map((n, i) => {
              const a1 = i * 18 - 9
              const a2 = i * 18 + 9
              const count = d.counts[n - 1]
              const face = BOARD_COLOURS.face[i % 2]
              const ring = BOARD_COLOURS.ring[i % 2]
              const at = (r: number) => [r * Math.sin(rad(i * 18)), -r * Math.cos(rad(i * 18))]
              const [nx, ny] = at(R.numbers)
              const [cx, cy] = at(COUNT_R)
              return (
                <g key={n}>
                  <path d={arc(R.outer, R.doubleIn, a1, a2)} fill={face} opacity={DIM} />
                  <path d={arc(R.trebleIn, R.trebleOut, a1, a2)} fill={ring} opacity={DIM} />
                  <path
                    className={count ? 'bracket-double on' : 'bracket-double'}
                    d={arc(R.doubleIn, R.doubleOut, a1, a2)}
                    fill={ring}
                    opacity={count ? 1 : DIM}
                    stroke={count ? '#ffe9a6' : BOARD_COLOURS.wire}
                    strokeWidth={count ? 2 : 0.4}
                  />
                  <text x={nx} y={ny} className="dart-board-number" textAnchor="middle" dominantBaseline="central" opacity={count ? 1 : 0.6}>
                    {n}
                  </text>
                  {count > 0 && (
                    <text x={cx} y={cy} className="bracket-double-count" textAnchor="middle" dominantBaseline="central">
                      {count}
                    </text>
                  )}
                </g>
              )
            })}
            <circle r={R.outer} fill={BOARD_COLOURS.outerBull} opacity={DIM} />
            <circle
              r={R.bull}
              className={bull ? 'bracket-double on' : 'bracket-double'}
              fill={BOARD_COLOURS.bull}
              opacity={bull ? 1 : DIM}
              stroke={bull ? '#ffe9a6' : BOARD_COLOURS.wire}
              strokeWidth={bull ? 2 : 0.4}
            />
            {bull > 0 && (
              <text y={-R.outer - 8} className="bracket-double-count" textAnchor="middle" dominantBaseline="central">
                {bull}
              </text>
            )}
          </svg>
          <ul className="visually-hidden" aria-label="Doubles used, legs won on each">
            {d.used.map((i) => (
              <li key={i}>{`${doubleLabel(i)} ×${d.counts[i]}`}</li>
            ))}
          </ul>
          <p className="small-text bracket-doubles-line">{doublesLine(b, round)}</p>
        </>
      )}
    </>
  )
}
