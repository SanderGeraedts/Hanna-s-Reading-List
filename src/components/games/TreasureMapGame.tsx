import { useMemo } from 'react'
import { STEPS_TO_CHEST, STOP_DAYS, mapLine, mapState, pastMaps } from '#/lib/treasureMap'
import type { MapState } from '#/lib/treasureMap'

const W = 640
const H = 380

/** The dotted path: 21 points (start + 20 steps) winding across the map. */
function pathPoints(): Array<[number, number]> {
  const pts: Array<[number, number]> = []
  for (let i = 0; i <= STEPS_TO_CHEST; i++) {
    const t = i / STEPS_TO_CHEST
    const x = 60 + t * (W - 140)
    const y = H / 2 + Math.sin(t * Math.PI * 2.4) * 105 + Math.sin(t * 9) * 12
    pts.push([Math.round(x), Math.round(y)])
  }
  return pts
}
const PTS = pathPoints()

function MapArt({ s }: { s: MapState }) {
  const { theme } = s
  const at = PTS[Math.min(s.steps, STEPS_TO_CHEST)]
  const [cx, cy] = PTS[STEPS_TO_CHEST]
  return (
    <svg className="tm-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${theme.name}: ${mapLine(s)}`}>
      {/* old paper, the sea round the land, and the land */}
      <rect width={W} height={H} rx="18" fill="#f3e6c8" />
      <rect x="10" y="10" width={W - 20} height={H - 20} rx="14" fill={theme.water} />
      <path d={`M40 70 Q120 20 240 50 T430 40 Q560 30 600 110 Q630 200 590 280 Q540 360 400 340 T200 350 Q70 360 40 270 Q20 170 40 70 Z`} fill={theme.land} stroke="#b89a6a" strokeWidth="2" />
      {/* the path: walked part solid, the rest dotted */}
      <polyline points={PTS.map((p) => p.join(',')).join(' ')} fill="none" stroke="#8a6a4a" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      <polyline points={PTS.slice(0, Math.min(s.steps, STEPS_TO_CHEST) + 1).map((p) => p.join(',')).join(' ')} fill="none" stroke={theme.accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {s.sparkle > 0 &&
        PTS.slice(1, 1 + Math.min(s.sparkle * 2, STEPS_TO_CHEST)).map(([x, y], i) => (
          <text key={i} x={x + 6} y={y - 8} className="tm-sparkle" aria-hidden>
            ✦
          </text>
        ))}
      {/* the four stops */}
      {STOP_DAYS.map((d, i) => {
        const [x, y] = PTS[d]
        const reached = s.steps >= d
        return (
          <g key={d} transform={`translate(${x} ${y})`}>
            <circle r="15" fill={reached ? '#fffaf0' : '#efe4cc'} stroke="#8a6a4a" strokeWidth="1.5" />
            <text textAnchor="middle" y="6" className="tm-icon">
              {reached ? theme.stops[i].icon : '?'}
            </text>
          </g>
        )
      })}
      {/* the X and the chest */}
      <g transform={`translate(${cx} ${cy})`}>
        {s.chest ? (
          <>
            <rect x="-18" y="-10" width="36" height="22" rx="4" fill="#b8793e" stroke="#6b4423" strokeWidth="1.5" />
            <path d="M-18 -10 Q0 -26 18 -10 Z" fill="#c98c4c" stroke="#6b4423" strokeWidth="1.5" />
            <rect x="-4" y="-4" width="8" height="8" fill="#e8c35a" />
          </>
        ) : (
          <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#c0392b" strokeWidth="5" strokeLinecap="round" />
        )}
      </g>
      {/* where she is now */}
      {!s.chest && (
        <g transform={`translate(${at[0]} ${at[1]})`}>
          <circle r="9" fill={theme.accent} stroke="#fffaf0" strokeWidth="3" />
        </g>
      )}
      <text x="30" y={H - 26} className="tm-title">
        {theme.name}
      </text>
    </svg>
  )
}

/**
 * The treasure map month on the Games page (Hanna, 9 December 2026, T-0180): this month's map,
 * the finds so far, and her treasure chest of past months. Nothing is saved.
 */
export function TreasureMapGame({ days, today }: { days: ReadonlySet<string>; today: string }) {
  const month = today.slice(0, 7)
  const s = useMemo(() => mapState(days, month), [days, month])
  const past = useMemo(() => pastMaps(days, month), [days, month])
  const found = s.theme.stops.slice(0, s.stops)

  return (
    <div className="tm">
      <MapArt s={s} />
      <p className="tm-line">{mapLine(s)}</p>
      {(found.length > 0 || s.chest) && (
        <p className="tm-finds small-text">
          Found this month:{' '}
          {found.map((f) => (
            <span key={f.find} className="tm-find">
              <span aria-hidden>{f.icon}</span> {f.find} at {f.landmark}
            </span>
          ))}
          {s.chest && (
            <span className="tm-find tm-trinket">
              <span aria-hidden>{s.theme.trinket.icon}</span> {s.theme.trinket.name} in the chest
            </span>
          )}
        </p>
      )}
      <section className="tm-chest" aria-labelledby="tm-chest-title">
        <h3 id="tm-chest-title">Your treasure chest</h3>
        {past.length === 0 ? (
          <p className="small-text">Finished maps and their finds will be kept here.</p>
        ) : (
          <ul className="tm-past">
            {past.map((p) => (
              <li key={p.month}>
                <strong>{new Date(`${p.month}-15`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</strong> · {p.theme.name}:{' '}
                {p.chest ? (
                  <span>
                    <span aria-hidden>{p.theme.trinket.icon}</span> {p.theme.trinket.name}
                  </span>
                ) : (
                  <span>
                    {p.stops} of 4 finds, {p.steps} of {STEPS_TO_CHEST} steps
                  </span>
                )}
                {p.stops > 0 && (
                  <span aria-hidden>
                    {' '}
                    {p.theme.stops
                      .slice(0, p.stops)
                      .map((f) => f.icon)
                      .join(' ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
