import { BOARD_ORDER } from '#/lib/darts/board'
import { clockLabel } from '#/lib/darts/aroundTheClock'
import type { Clock } from '#/lib/darts/aroundTheClock'
import { CheckoutPuzzle, CheckoutStats } from './CheckoutPuzzle'
import type { PackChallenge } from '#/lib/darts/pack'
import { FLIGHTS, isEarned, nextFlights, earnedBarrels, chosenFlight, bestBarrel } from '#/lib/darts/rewards'
import type { DartsRecord, Flight } from '#/lib/darts/rewards'

/** Around the clock and the Checkout of the day (T-0151 *Design* §1; Shanghai left, Hanna 29 Nov), and the pack and flights pieces (§3, §4). */

export function AroundTheClockCard({ clock, today }: { clock: Clock; today: string }) {
  const r = 34
  return (
    <section className="dash-card dart-clock-card" aria-labelledby="dart-clock-title">
      <div className="dash-card-head">
        <h2 id="dart-clock-title">Around the clock</h2>
      </div>
      <div className="dart-clock-row">
        <svg viewBox="-44 -44 88 88" className="dart-clock" role="img" aria-label={clockLabel(clock)}>
          {BOARD_ORDER.map((n, i) => {
            const a = (i * 18 * Math.PI) / 180
            const hit = n <= clock.hit
            const next = n === clock.next
            return (
              <g key={n} className={next ? 'dart-clock-next' : undefined}>
                <circle cx={r * Math.sin(a)} cy={-r * Math.cos(a)} r="6" className={hit ? 'hit' : next ? 'next' : 'open'} />
                <text x={r * Math.sin(a)} y={-r * Math.cos(a)} textAnchor="middle" dominantBaseline="central" className="dart-clock-n">
                  {n}
                </text>
              </g>
            )
          })}
          <circle r="8" className={clock.next === 25 ? 'next dart-clock-next' : 'open'} />
        </svg>
        <div>
          {clock.completedOn === today && clock.hit === 0 && <p className="dart-clock-done">{`Round the clock! Round ${clock.round} begins.`}</p>}
          <p className="dart-clock-line">{clock.next === 25 ? 'Next: Bull · a series book' : `Next: ${clock.next} · Round ${clock.round}`}</p>
          <p className="muted small-text">Each book moves you one. 400+ pages: two. The bull needs a series book.</p>
        </div>
      </div>
    </section>
  )
}

/** The Checkout of the day (Hanna, 29 November, in place of Shanghai): a puzzle to solve, with its record and badges (darts only, no coins). */
export function CheckoutCard({ today }: { today: string }) {
  return (
    <section className="dash-card dart-checkout-card" aria-labelledby="dart-checkout-title">
      <div className="dash-card-head">
        <h2 id="dart-checkout-title">Checkout of the day</h2>
      </div>
      <CheckoutPuzzle today={today} />
      <CheckoutStats today={today} />
    </section>
  )
}

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The Challenges page's "🎯 Darts" card: no coins, not in the page's totals. */
export function DartsPackCard({ pack }: { pack: PackChallenge[] }) {
  const done = pack.filter((c) => c.on).length
  return (
    <section className="dash-card dart-pack-card" aria-labelledby="dart-pack-title">
      <div className="dash-card-head">
        <h2 id="dart-pack-title">
          <span aria-hidden>🎯 </span>Darts
        </h2>
      </div>
      <p className="muted small-text">{`${done} of ${pack.length} this year`}</p>
      <ul className="dart-pack">
        {pack.map((c) => (
          <li key={c.id} className={c.on ? 'done' : ''} aria-label={c.on ? `${c.name}, done ${longDay(c.on)}` : `${c.name}, not yet`}>
            <span className="dart-pack-text" aria-hidden>
              <strong>{c.name}</strong>
              <span>{c.rule}</span>
            </span>
            <span className="dart-pack-mark" aria-hidden>
              {c.on ? `✓ ${shortDay(c.on)}` : '○'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FlightSwatch({ f, size = 44 }: { f: Flight; size?: number }) {
  const [a, b, c] = f.colours
  return (
    <svg viewBox="-22 -22 44 44" width={size} height={size} aria-hidden className="dart-flight-swatch">
      <path d="M 0 -18 L 16 0 L 0 18 L -16 0 Z" fill={a} stroke="#8f7bb0" strokeWidth="1" />
      {f.pattern === 'plain' ? (
        <>
          <path d="M 0 -18 L 16 0 L 0 0 Z" fill={b} />
          <path d="M 0 0 L 0 18 L -16 0 Z" fill={c} />
        </>
      ) : (
        <circle r="6" fill={b} stroke={c} strokeWidth="3" />
      )}
    </svg>
  )
}

/** Flights and barrels rows for part 1's Darts settings corner. */
export function FlightsPicker({ record, chosen, onChoose, seen }: { record: DartsRecord; chosen: string | undefined; onChoose: (id: string) => void; seen?: ReadonlySet<string> }) {
  const earned = FLIGHTS.filter((f) => isEarned(f, record))
  const next = nextFlights(record)
  const pick = chosenFlight(chosen, record)
  const barrel = bestBarrel(record)
  return (
    <div className="dart-flights">
      <div className="dart-preview" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="dart-preview-dart" style={{ ['--barrel' as string]: barrel.colour, ['--flight' as string]: pick.pattern === 'plain' ? pick.colours[i] : pick.colours[0] }} />
        ))}
      </div>
      <fieldset className="dart-flight-row">
        <legend>Flights</legend>
        <div role="radiogroup" aria-label="Flights" className="dart-flight-list">
          {earned.map((f) => (
            <button
              key={f.id}
              role="radio"
              aria-checked={f.id === pick.id}
              aria-label={f.id === pick.id ? `${f.name}, chosen` : f.name}
              className={`dart-flight ${f.id === pick.id ? 'chosen' : ''}`}
              onClick={() => onChoose(f.id)}
            >
              <FlightSwatch f={f} />
              {seen && !seen.has(f.id) && f.id !== FLIGHTS[0].id && <span className="dart-new-dot">New</span>}
            </button>
          ))}
          {next.map(({ flight, hint }) => (
            <span key={flight.id} className="dart-flight faint" role="img" aria-label={`Not earned yet: ${hint}`}>
              <FlightSwatch f={flight} />
              <span className="small-text muted">{hint}</span>
            </span>
          ))}
        </div>
      </fieldset>
      <div className="dart-barrel-row">
        <span className="dart-row-name">Barrels</span>
        <ul>
          {earnedBarrels(record).map((b) => (
            <li key={b.id}>
              <span className="dart-barrel" style={{ background: b.colour }} aria-hidden />
              {b.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
