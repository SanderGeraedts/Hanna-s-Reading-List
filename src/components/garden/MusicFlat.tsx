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

// richer instrument colours, each drawn with a deep ink outline so it stands out against the
// pastel musician holding it (Hanna, 2 December: "the flute is hardly visible")
const INK = '#2a1a12'
const WOOD = '#9a5528'
const DARK_WOOD = '#2f221a'
const OBOE_WOOD = '#5a3b28'
const BASSOON_WOOD = '#7a3b2a'
const BRASS = '#e2a923'
const SILVER = '#c3cad3'
const SILVER_EDGE = '#3f4752'
const KEY = '#e9edf2'
const STRING = '#f3e2b3'
const COPPER = '#c0702f'
/** the outline: this much wider than the line it edges, in a musician's units (about 1.5 px) */
const EDGE = 0.07

/** A rod of an instrument (a flute, a clarinet, a bow): its colour over a darker outline. */
function Rod({ d, colour, w, edge = INK, cap = 'round' }: { d: string; colour: string; w: number; edge?: string; cap?: 'round' | 'butt' }) {
  return (
    <g fill="none" strokeLinecap={cap} strokeLinejoin="round">
      <path d={d} stroke={edge} strokeWidth={w + EDGE} />
      <path d={d} stroke={colour} strokeWidth={w} />
    </g>
  )
}

/** The outline for a filled part. */
const edged = { stroke: INK, strokeWidth: EDGE / 2, strokeLinejoin: 'round' as const }

/** The instrument held in front, drawn flat, in a musician's own units (1 = its height). */
export function InstrumentShape({ instrument }: { instrument: Instrument }) {
  switch (instrument) {
    case 'harp':
      return (
        <g>
          <path d="M0.48 -0.25V0.4M0.54 -0.2V0.4M0.6 -0.05V0.4" stroke={STRING} strokeWidth={0.025} />
          <Rod d="M0.42 0.42 L0.42 -0.4 Q0.62 -0.3 0.66 0.42 Z" colour={WOOD} w={0.08} />
        </g>
      )
    case 'violin':
      return (
        <g>
          <g transform="rotate(-35 0.28 -0.1)">
            <Rod d="M0.28 -0.22 V-0.42" colour={DARK_WOOD} w={0.045} />
            <ellipse cx={0.28} cy={-0.08} rx={0.11} ry={0.16} fill={WOOD} {...edged} />
            <path d="M0.24 -0.12 v0.08 M0.32 -0.12 v0.08" stroke={INK} strokeWidth={0.018} strokeLinecap="round" />
          </g>
          {/* the bow, across the strings */}
          <Rod d="M0.02 -0.3 L0.56 0.06" colour={STRING} w={0.035} />
        </g>
      )
    case 'cello':
      return (
        <g>
          <Rod d="M0.3 -0.1V-0.42" colour={DARK_WOOD} w={0.05} />
          <ellipse cx={0.3} cy={0.12} rx={0.15} ry={0.23} fill={WOOD} {...edged} />
          <path d="M0.25 0.06 v0.1 M0.35 0.06 v0.1" stroke={INK} strokeWidth={0.02} strokeLinecap="round" />
        </g>
      )
    case 'doubleBass':
      return (
        <g>
          <Rod d="M0.36 -0.2V-0.62" colour={DARK_WOOD} w={0.06} />
          <ellipse cx={0.36} cy={0.08} rx={0.18} ry={0.31} fill={WOOD} {...edged} />
          <path d="M0.3 0.02 v0.12 M0.42 0.02 v0.12" stroke={INK} strokeWidth={0.022} strokeLinecap="round" />
        </g>
      )
    case 'flute':
      // thicker, silver with a dark edge and keys, held below the eyes so the face stays clear
      return (
        <g>
          <Rod d="M-0.44 0.06 L0.52 -0.08" colour={SILVER} w={0.08} edge={SILVER_EDGE} />
          {[-0.2, -0.04, 0.12, 0.28, 0.42].map((x) => (
            <circle key={x} cx={x} cy={0.06 - ((x + 0.44) / 0.96) * 0.14} r={0.022} fill={KEY} stroke={SILVER_EDGE} strokeWidth={0.015} />
          ))}
        </g>
      )
    case 'clarinet':
    case 'oboe': {
      const oboe = instrument === 'oboe'
      const wood = oboe ? OBOE_WOOD : DARK_WOOD
      return (
        <g>
          <Rod d="M0 -0.08 L0.08 0.4" colour={wood} w={oboe ? 0.07 : 0.085} />
          {/* silver keys */}
          {[0.04, 0.14, 0.24].map((y) => (
            <circle key={y} cx={(y + 0.08) / 6} cy={y} r={0.02} fill={KEY} stroke={SILVER_EDGE} strokeWidth={0.012} />
          ))}
          {/* the bell */}
          <path d={oboe ? 'M0.04 0.38 L0.13 0.38 L0.09 0.47 Z' : 'M0.01 0.38 L0.16 0.38 L0.12 0.5 L0.05 0.5 Z'} fill={wood} {...edged} />
        </g>
      )
    }
    case 'bassoon':
      return <Rod d="M-0.18 0.4 L0.3 -0.5" colour={BASSOON_WOOD} w={0.1} />
    case 'trumpet':
      return (
        <g>
          <Rod d="M0.05 -0.05 L0.45 -0.12" colour={BRASS} w={0.06} />
          <path d="M0.42 -0.22 L0.58 -0.12 L0.42 -0.02 Z" fill={BRASS} {...edged} />
          {[0.18, 0.25, 0.32].map((x) => (
            <rect key={x} x={x - 0.018} y={-0.17} width={0.036} height={0.06} rx={0.01} fill={BRASS} {...edged} />
          ))}
        </g>
      )
    case 'frenchHorn':
      return (
        <g>
          <circle cx={0.34} cy={0.05} r={0.15} fill="none" stroke={INK} strokeWidth={0.07 + EDGE} />
          <circle cx={0.34} cy={0.05} r={0.15} fill="none" stroke={BRASS} strokeWidth={0.07} />
          <path d="M0.42 0.16 L0.56 0.3 L0.44 0.32 Z" fill={BRASS} {...edged} />
        </g>
      )
    case 'tuba':
      return (
        <g>
          <ellipse cx={0} cy={0.2} rx={0.18} ry={0.22} fill="none" stroke={INK} strokeWidth={0.08 + EDGE} />
          <ellipse cx={0} cy={0.2} rx={0.18} ry={0.22} fill="none" stroke={BRASS} strokeWidth={0.08} />
          <path d="M-0.13 -0.16 L0.13 -0.16 L0.06 0.0 L-0.06 0.0 Z" fill={BRASS} {...edged} />
        </g>
      )
    case 'glockenspiel':
      return (
        <g>
          {['#e88aa4', '#efc94c', '#5fbf94', '#5fa4dc', '#9a7ad0'].map((c, i) => (
            <rect key={c} x={-0.3 + i * 0.12} y={0.22 - i * 0.015} width={0.1} height={0.18 - i * 0.02} rx={0.02} fill={c} {...edged} />
          ))}
        </g>
      )
    case 'timpani':
      return (
        <g>
          <ellipse cx={0} cy={0.32} rx={0.3} ry={0.14} fill={COPPER} {...edged} />
          <ellipse cx={0} cy={0.26} rx={0.3} ry={0.1} fill="#f7efe0" {...edged} />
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
