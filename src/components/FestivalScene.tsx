import type { FestivalId, FestivalWeek, KeepsakeTier, Stall, Stage } from '#/lib/festivals'
import { festivalLine } from '#/lib/festivals'

const W = 600
const H = 150
const BUNTING = ['#f2a7b8', '#f6d58a', '#a8d8c8', '#b9a7e8', '#f4b483']

function Centrepiece({ id }: { id: FestivalId }) {
  if (id === 'spring')
    return (
      <g transform="translate(300 40)">
        <rect x="-3" y="0" width="6" height="96" fill="#c9a27a" />
        <circle cy="-4" r="7" fill="#f6d58a" />
        {BUNTING.map((c, i) => (
          <path key={i} d={`M0 0 Q${-60 + i * 30} 40 ${-70 + i * 35} 92`} stroke={c} strokeWidth="3" fill="none" />
        ))}
      </g>
    )
  if (id === 'summer')
    return (
      <g transform="translate(300 116)">
        <path d="M-26 20 L0 -6 L26 20 Z" fill="#8a6a4a" />
        <path className="fs-flame" d="M-16 14 Q-12 -22 0 -38 Q12 -22 16 14 Z" fill="#f4a04a" />
        <path className="fs-flame" d="M-8 14 Q-4 -10 0 -22 Q4 -10 8 14 Z" fill="#f6d58a" />
      </g>
    )
  if (id === 'harvest')
    return (
      <g transform="translate(300 100)">
        <rect x="-40" y="0" width="80" height="22" rx="4" fill="#b07d4f" stroke="#6b4423" />
        <circle cx="-26" cy="30" r="9" fill="#6b4423" />
        <circle cx="26" cy="30" r="9" fill="#6b4423" />
        {[-28, -10, 8, 26, -18, 0, 18].map((x, i) => (
          <ellipse key={i} cx={x} cy={i < 4 ? -4 : -16} rx="10" ry="8" fill={i % 2 ? '#e8913a' : '#f2a65a'} stroke="#b0641e" />
        ))}
      </g>
    )
  return (
    <g transform="translate(300 30)">
      <path d="M0 0 L-30 40 L-14 40 L-40 76 L-20 76 L-48 110 L48 110 L20 76 L40 76 L14 40 L30 40 Z" fill="#4f8a5b" />
      <rect x="-6" y="110" width="12" height="10" fill="#8a6a4a" />
      <path d="M0 -10 L3 -2 L11 -2 L5 3 L7 11 L0 6 L-7 11 L-5 3 L-11 -2 L-3 -2 Z" fill="#f6d58a" />
      {[[-18, 50], [16, 62], [-26, 92], [22, 96], [0, 80], [-6, 30]].map(([x, y], i) => (
        <circle key={i} className="fs-light" cx={x} cy={y} r="3.5" fill={BUNTING[i % BUNTING.length]} />
      ))}
    </g>
  )
}

/** The festival in the village, drawn up to the stages she has reached. */
export function FestivalArt({ id, stages }: { id: FestivalId; stages: readonly Stage[] }) {
  const has = (s: Stage) => stages.includes(s)
  return (
    <svg className="fs-art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <rect x="0" y={H - 16} width={W} height="16" rx="8" fill="rgba(255,255,255,0.35)" />
      {has('bunting') && (
        <g>
          <path d={`M10 14 Q${W / 2} 44 ${W - 10} 14`} stroke="#8a6a4a" strokeWidth="1.5" fill="none" />
          {Array.from({ length: 19 }, (_, i) => {
            const t = (i + 0.5) / 19
            const x = 10 + t * (W - 20)
            const y = 14 + 30 * 4 * t * (1 - t) * 0.5
            return <path key={i} d={`M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 16} Z`} fill={BUNTING[i % BUNTING.length]} />
          })}
        </g>
      )}
      {has('stalls') &&
        [70, 170, 430, 530].map((x, i) => (
          <g key={x} transform={`translate(${x} 86)`}>
            <rect x="-34" y="10" width="68" height="40" fill="#fff6e6" stroke="#b89a6a" />
            <path d="M-40 10 L40 10 L34 -6 L-34 -6 Z" fill={BUNTING[(i * 2) % BUNTING.length]} />
            {[-30, -14, 2, 18].map((sx) => (
              <path key={sx} d={`M${sx} -6 L${sx + 8} -6 L${sx + 10} 10 L${sx + 2} 10 Z`} fill="#ffffff" opacity="0.7" />
            ))}
            <rect x="-34" y="24" width="68" height="6" fill="#c9a27a" />
          </g>
        ))}
      {has('lanterns') &&
        [120, 230, 370, 480].map((x, i) => (
          <g key={x}>
            <line x1={x} y1="30" x2={x} y2="50" stroke="#8a6a4a" />
            <ellipse className="fs-light" cx={x} cy="58" rx="8" ry="10" fill={i % 2 ? '#f6d58a' : '#f4b483'} />
          </g>
        ))}
      {has('band') && (
        <g transform="translate(230 112)">
          <circle r="11" fill="#c94f4f" stroke="#6b2323" />
          <ellipse rx="11" ry="4" cy="-8" fill="#f3e6c8" />
          <text x="22" y="-14" className="fs-note">
            ♪
          </text>
          <text x="40" y="-26" className="fs-note">
            ♫
          </text>
        </g>
      )}
      {has('centrepiece') && <Centrepiece id={id} />}
      {stages.length === 0 && (
        <g transform={`translate(${W / 2} 92)`}>
          <rect x="-3" y="0" width="6" height="42" fill="#8a6a4a" />
          <rect x="-92" y="-34" width="184" height="40" rx="6" fill="#f3e6c8" stroke="#8a6a4a" strokeWidth="2" />
          <text textAnchor="middle" y="-9" className="fs-sign">
            Festival this week!
          </text>
        </g>
      )}
    </svg>
  )
}

/** The festival's panel on the village page: the drawing, how it goes, and the stalls. */
export function FestivalPanel({ week, read, day, stages, stalls }: { week: FestivalWeek; read: number; day: string; stages: readonly Stage[]; stalls: readonly Stall[] }) {
  return (
    <section className={`dash-card fs-panel fs-${week.info.id}`} aria-labelledby="fs-title">
      <h2 id="fs-title">
        <span aria-hidden>{week.info.icon} </span>
        {week.info.name}
      </h2>
      <FestivalArt id={week.info.id} stages={stages} />
      <p className="small-text fs-line">{festivalLine(week, read, day)}</p>
      {stages.includes('stalls') && (
        <ul className="fs-stalls small-text" aria-label="The stalls">
          {stalls.map((s) => (
            <li key={`${s.keeper}-${s.goods}`}>
              <strong>{s.keeper}</strong>: {s.goods}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** A festival keepsake's little drawing: a rosette, plainer or fancier by the days she read. */
export function FestivalKeepsakeArt({ id, tier }: { id: FestivalId; tier: KeepsakeTier }) {
  const colour = { spring: '#f2a7b8', summer: '#f6d58a', harvest: '#f4b483', winter: '#a8c8e8' }[id]
  const rim = tier === 'golden' || tier === 'starry' ? '#d9a85b' : '#b89a6a'
  return (
    <svg className="fs-keepsake" viewBox="0 0 40 48" aria-hidden="true">
      {tier !== 'simple' && (
        <>
          <path d="M14 26 L8 46 L16 40 L20 46 L20 28 Z" fill={colour} stroke={rim} />
          <path d="M26 26 L32 46 L24 40 L20 46 L20 28 Z" fill={colour} stroke={rim} />
        </>
      )}
      <circle cx="20" cy="18" r="15" fill={colour} stroke={rim} strokeWidth={tier === 'simple' ? 1.5 : 3} />
      <circle cx="20" cy="18" r="8" fill="#fffaf0" stroke={rim} />
      {tier === 'starry' && <path d="M20 12 L21.8 16 L26 16.3 L22.8 19 L23.8 23 L20 20.8 L16.2 23 L17.2 19 L14 16.3 L18.2 16 Z" fill="#d9a85b" />}
    </svg>
  )
}
