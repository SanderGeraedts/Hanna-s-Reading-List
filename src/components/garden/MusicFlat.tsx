import type { MusicPlaces, Seat } from '#/lib/garden/musicView'
import { MUSICIAN_SIZE } from '#/lib/garden/musicView'
import { FAMILY_OF, FAMILY_TINT, HER_TINT } from '#/lib/music/instruments'
import type { Instrument } from '#/lib/music/instruments'

/**
 * The bandstand and the orchestra in the flat garden (T-0156 Design A6, B1, B2): drawn simply, in
 * her pastels, the same places as the 3D view (`musicPlaces`). Silent. Musicians sway gently
 * (still with reduce motion); in a join concert they raise their instruments, notes float up and
 * they bow; with reduce motion they are shown bowing, still.
 */

const BOW_TIE = '#3a3350'
const WOOD = '#a8693a'
const DARK_WOOD = '#3b2a20'
const BRASS = '#d9b24a'
const SILVER = '#d6d9de'

/** The instrument held in front, drawn flat, in a musician's own units (1 = its height). */
export function InstrumentShape({ instrument }: { instrument: Instrument }) {
  switch (instrument) {
    case 'harp':
      return (
        <g>
          <path d="M0.42 0.42 L0.42 -0.4 Q0.62 -0.3 0.66 0.42 Z" fill="none" stroke={WOOD} strokeWidth={0.07} strokeLinejoin="round" />
          <path d="M0.48 -0.25V0.4M0.54 -0.2V0.4M0.6 -0.05V0.4" stroke="#f7efe0" strokeWidth={0.02} />
        </g>
      )
    case 'violin':
      return <ellipse cx={0.28} cy={-0.1} rx={0.09} ry={0.14} fill={WOOD} transform="rotate(-35 0.28 -0.1)" />
    case 'cello':
      return (
        <g>
          <ellipse cx={0.3} cy={0.12} rx={0.14} ry={0.22} fill={WOOD} />
          <path d="M0.3 -0.1V-0.4" stroke={DARK_WOOD} strokeWidth={0.04} />
        </g>
      )
    case 'doubleBass':
      return (
        <g>
          <ellipse cx={0.36} cy={0.08} rx={0.17} ry={0.3} fill={WOOD} />
          <path d="M0.36 -0.2V-0.62" stroke={DARK_WOOD} strokeWidth={0.05} />
        </g>
      )
    case 'flute':
      return <path d="M-0.35 -0.08 L0.45 -0.2" stroke={SILVER} strokeWidth={0.05} strokeLinecap="round" />
    case 'clarinet':
    case 'oboe':
      return (
        <g>
          <path d="M0 -0.05 L0.08 0.42" stroke={DARK_WOOD} strokeWidth={instrument === 'oboe' ? 0.045 : 0.06} strokeLinecap="round" />
          <path d="M0.04 0.4 L0.12 0.4 L0.08 0.47 Z" fill={DARK_WOOD} transform={instrument === 'oboe' ? 'scale(0.9)' : undefined} />
        </g>
      )
    case 'bassoon':
      return <path d="M-0.18 0.4 L0.3 -0.5" stroke={DARK_WOOD} strokeWidth={0.08} strokeLinecap="round" />
    case 'trumpet':
      return (
        <g>
          <path d="M0.05 -0.05 L0.45 -0.12" stroke={BRASS} strokeWidth={0.05} />
          <path d="M0.42 -0.2 L0.55 -0.12 L0.42 -0.04 Z" fill={BRASS} />
        </g>
      )
    case 'frenchHorn':
      return <circle cx={0.34} cy={0.05} r={0.15} fill="none" stroke={BRASS} strokeWidth={0.06} />
    case 'tuba':
      return (
        <g>
          <ellipse cx={0} cy={0.2} rx={0.18} ry={0.22} fill="none" stroke={BRASS} strokeWidth={0.07} />
          <path d="M-0.12 -0.15 L0.12 -0.15 L0.06 0.0 L-0.06 0.0 Z" fill={BRASS} />
        </g>
      )
    case 'glockenspiel':
      return (
        <g>
          {['#f2b8c6', '#f6e3a1', '#a8dcc4', '#a9cdea', '#b9a3d8'].map((c, i) => (
            <rect key={c} x={-0.3 + i * 0.12} y={0.22 - i * 0.015} width={0.1} height={0.18 - i * 0.02} rx={0.02} fill={c} />
          ))}
        </g>
      )
    case 'timpani':
      return (
        <g>
          <ellipse cx={0} cy={0.32} rx={0.3} ry={0.14} fill="#c07a45" />
          <ellipse cx={0} cy={0.26} rx={0.3} ry={0.1} fill="#f7efe0" />
        </g>
      )
  }
}

/** One round plush musician (Design B1), in its own units, standing on y = 0.5 (its feet). */
export function MusicianShape({ seat, tint, cushion }: { seat: Seat; tint: string; cushion?: boolean }) {
  const instrument: Instrument = seat.musician?.instrument ?? 'oboe'
  return (
    <g>
      <ellipse cx={0} cy={0.5} rx={0.36} ry={0.1} fill="#000" opacity={0.16} />
      {cushion && <ellipse cx={0} cy={0.46} rx={0.4} ry={0.12} fill={HER_TINT} stroke="#9d84c6" strokeWidth={0.03} />}
      {/* ears */}
      <circle cx={-0.24} cy={-0.3} r={0.1} fill={tint} />
      <circle cx={0.24} cy={-0.3} r={0.1} fill={tint} />
      {/* the round body */}
      <ellipse cx={0} cy={0.05} rx={0.4} ry={0.43} fill={tint} />
      <ellipse cx={-0.1} cy={-0.12} rx={0.14} ry={0.1} fill="#fff" opacity={0.35} />
      {/* big friendly eyes */}
      <circle cx={-0.13} cy={-0.05} r={0.075} fill="#2e2838" />
      <circle cx={0.13} cy={-0.05} r={0.075} fill="#2e2838" />
      <circle cx={-0.11} cy={-0.08} r={0.025} fill="#fff" />
      <circle cx={0.15} cy={-0.08} r={0.025} fill="#fff" />
      {/* a tiny bow tie */}
      <path d="M0 0.16 L-0.1 0.1 L-0.1 0.22 Z M0 0.16 L0.1 0.1 L0.1 0.22 Z" fill={BOW_TIE} />
      <circle cx={0} cy={0.16} r={0.025} fill={BOW_TIE} />
      <g className="garden-musician-instrument">
        <InstrumentShape instrument={instrument} />
      </g>
    </g>
  )
}

export const seatTint = (s: Seat) => (s.musician ? FAMILY_TINT[FAMILY_OF[s.musician.instrument]] : HER_TINT)

/** The bandstand, flat (Design A6): a round pastel stand, lilac roof, cream posts, mint steps, a gold note on top. */
export function BandstandShape({ r }: { r: number }) {
  const posts = Array.from({ length: 6 }, (_, i) => (Math.PI * (i + 0.5)) / 6 + Math.PI)
  return (
    <g>
      <ellipse cx={0} cy={0.05} rx={r * 1.08} ry={r * 0.72} fill="#a8dcc4" stroke="#7fbfa4" strokeWidth={0.03} />
      <ellipse cx={0} cy={0} rx={r} ry={r * 0.66} fill="#f7efe0" stroke="#e6d9bf" strokeWidth={0.03} />
      {posts.map((a) => (
        <rect key={a} x={Math.cos(a) * r * 0.92 - 0.03} y={Math.sin(a) * r * 0.6 - r * 0.9} width={0.06} height={r * 0.9} rx={0.02} fill="#f7efe0" stroke="#d9c9a8" strokeWidth={0.015} />
      ))}
      {/* the roof over the back, so the orchestra stays in sight */}
      <path d={`M${-r * 1.05} ${-r * 0.95} Q0 ${-r * 1.75} ${r * 1.05} ${-r * 0.95} Q0 ${-r * 1.15} ${-r * 1.05} ${-r * 0.95} Z`} fill="#b9a3d8" stroke="#9d84c6" strokeWidth={0.03} />
      <text x={0} y={-r * 1.45} fontSize={0.22} textAnchor="middle" fill="#e2b53c" stroke="#8a6414" strokeWidth={0.01}>
        ♪
      </text>
    </g>
  )
}

export function MusicFlat({ places, concert, rising, reduce, joined = [] }: { places: MusicPlaces; concert?: boolean; rising?: boolean; reduce?: boolean; joined?: readonly string[] }) {
  const k = MUSICIAN_SIZE
  const still = reduce ? ' still' : ''
  return (
    <g className={`garden-music${concert ? ' concert' : ''}${still}`} aria-hidden="true">
      {places.bandstand && (
        <g transform={`translate(${places.bandstand.x} ${places.bandstand.z})`}>
          {/* the rise animates an inner group, so its CSS transform never replaces the place (UX review) */}
          <g className={`garden-bandstand${rising && !reduce ? ' rising' : ''}`}>
            <BandstandShape r={places.bandstand.r} />
          </g>
        </g>
      )}
      {[...places.seats]
        .sort((a, b) => a.z - b.z)
        .map((s, i) => (
          <g key={s.id} transform={`translate(${s.x} ${s.z - k * 0.5}) scale(${k})`} data-musician={s.id}>
            <g className={`garden-musician${joined.includes(s.id) ? ' joined' : ''}`} style={{ animationDelay: `${(i % 5) * 0.3}s` }}>
              <MusicianShape seat={s} tint={seatTint(s)} cushion={s.id === 'her'} />
            </g>
            {concert && !reduce && (
              <text className="garden-concert-note" x={0.3} y={-0.5} fontSize={0.4} fill={s.id === 'her' ? '#9d84c6' : seatTint(s)} style={{ animationDelay: `${0.8 + (i % 4) * 0.35}s` }}>
                {s.id === 'her' ? 'A' : '♪'}
              </text>
            )}
          </g>
        ))}
    </g>
  )
}
