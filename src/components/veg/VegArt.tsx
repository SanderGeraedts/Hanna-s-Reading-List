import type { ReactNode } from 'react'
import type { VegKind } from '#/lib/veg/catalogue'
import type { Stage } from '#/lib/veg/patch'

/**
 * The 🥕 Veg patch's drawings (T-0189): felt vegetables (soft fuzz from the page's felt filter,
 * white stitched seams), drawn in a 40 × 40 box from a handful of shapes coloured per vegetable,
 * and a bed of soil with what grows in it at its stage.
 */

const INK = '#4a3a55'
/** the stitched seam along a felt edge, as on the fish and the villagers */
const STITCH = { fill: 'none', stroke: 'rgba(255, 255, 255, 0.85)', strokeWidth: 0.8, strokeDasharray: '1.6 1.3', strokeLinecap: 'round' as const }

const Leaves = ({ c, y = 10 }: { c: string; y?: number }) => (
  <path d={`M20 ${y} C 14 ${y - 4}, 12 ${y - 8}, 13 ${y - 9} C 17 ${y - 8}, 19 ${y - 5}, 20 ${y} C 20 ${y - 6}, 21 ${y - 9}, 23 ${y - 10} C 25 ${y - 7}, 23 ${y - 3}, 20 ${y} C 24 ${y - 4}, 27 ${y - 6}, 29 ${y - 5} C 28 ${y - 2}, 24 ${y}, 20 ${y} Z`} fill={c} />
)

function shapeOf(kind: VegKind): ReactNode {
  const { color: c, top: t } = kind
  switch (kind.form) {
    case 'root':
      return (
        <>
          <Leaves c={t} y={12} />
          <path d="M12 13 Q20 9 28 13 Q26 24 21 37 Q20 39 19 37 Q14 24 12 13 Z" fill={c} />
          <path d="M15 19 h4 M17 25 h5 M18 31 h3" stroke="rgba(74, 58, 85, 0.35)" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M14 14.5 Q20 11.5 26 14.5" {...STITCH} />
        </>
      )
    case 'roundroot':
      return (
        <>
          <Leaves c={t} y={13} />
          <path d="M20 34 q-0.6 3 0.6 5" stroke={c} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="23" r="10.5" fill={c} />
          <circle cx="20" cy="23" r="8.4" {...STITCH} />
          {kind.id === 'letterradish' && (
            <text x="20" y="27" textAnchor="middle" fontSize="11" fontWeight="700" fill={INK} fontFamily="serif">
              A
            </text>
          )}
          {kind.id === 'radish' && <path d="M12 26 Q20 33 28 26 Q26 32 20 33.5 Q14 32 12 26 Z" fill="#fffaf3" opacity="0.85" />}
        </>
      )
    case 'leaf':
      return (
        <>
          <circle cx="20" cy="22" r="14" fill={c} />
          <path d="M8 20 Q12 10 20 9 Q28 10 32 20" fill={t} opacity="0.75" />
          <circle cx="20" cy="23" r="8" fill={t} />
          <circle cx="20" cy="22" r="11.6" {...STITCH} />
          <path d="M20 15 v14 M14 19 l6 5 l6 -5" stroke="rgba(255, 255, 255, 0.7)" strokeWidth="0.9" fill="none" strokeDasharray="1.4 1.1" />
        </>
      )
    case 'pod':
      return (
        <>
          <path d="M6 28 C 10 12, 26 6, 35 9 C 32 20, 20 30, 6 28 Z" fill={c} />
          <path d="M9 26.5 C 13 15, 25 9.5, 32.5 11" {...STITCH} />
          {kind.id === 'peas' && [12, 18, 24, 29].map((x, i) => <circle key={x} cx={x} cy={24 - i * 3.6} r="2.6" fill={t} />)}
          <path d="M35 9 q2 -3 1 -6" stroke={t} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      )
    case 'berry':
      return (
        <>
          <path d="M20 37 C 9 30, 7 18, 12 13 C 15 10, 18 12, 20 13 C 22 12, 25 10, 28 13 C 33 18, 31 30, 20 37 Z" fill={c} />
          <path d="M11 12 L15 6 L18 11 L20 4 L22 11 L25 6 L29 12 Z" fill={t} />
          {[
            [15, 18],
            [21, 19],
            [26, 18],
            [17, 25],
            [23, 26],
            [20, 31],
          ].map(([x, y]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="0.8" ry="1.2" fill={kind.rare ? '#ffffff' : '#ffe8a3'} />
          ))}
          {kind.rare && <path d="M14 16 q2 -3 5 -3" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />}
        </>
      )
    case 'herb':
      return (
        <>
          <path d="M20 38 V12 M20 30 L12 20 M20 26 L28 16" stroke={t} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {[
            [20, 9, 0],
            [11, 17, -40],
            [29, 13, 40],
            [14, 26, -30],
            [26, 23, 30],
          ].map(([x, y, r]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4.2" ry="6" fill={c} transform={`rotate(${r} ${x} ${y})`} />
          ))}
          <ellipse cx="20" cy="9" rx="2.6" ry="4.2" {...STITCH} />
        </>
      )
    case 'potato':
      return (
        <>
          <path d="M8 22 C 7 13, 17 9, 25 11 C 33 13, 35 22, 31 28 C 27 34, 12 34, 8 22 Z" fill={c} />
          <path d="M10.5 22 C 10 15, 18 12, 25 13.5 C 31 15, 32 22, 29 26.5" {...STITCH} />
          {[
            [15, 19],
            [24, 17],
            [21, 26],
            [28, 24],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="rgba(74, 58, 85, 0.45)" />
          ))}
        </>
      )
    case 'bulb':
      return (
        <>
          <path d="M20 13 L17 3 M20 13 L23 4" stroke={t} strokeWidth="2" strokeLinecap="round" />
          <path d="M20 12 C 26 16, 33 21, 31 28 C 29 35, 11 35, 9 28 C 7 21, 14 16, 20 12 Z" fill={c} />
          <path d="M20 14 C 16 20, 16 28, 18 34 M20 14 C 24 20, 24 28, 22 34" {...STITCH} />
          <path d="M17 35 l-1 3 M20 35 v3 M23 35 l1 3" stroke="#d8b98a" strokeWidth="0.9" strokeLinecap="round" />
        </>
      )
    case 'ball':
      return (
        <>
          <circle cx="20" cy="23" r="12" fill={c} />
          <circle cx="20" cy="23" r="9.6" {...STITCH} />
          <path d="M20 12 L15 9 L18 13 L13 14 L19 14.5 L20 18 L21 14.5 L27 14 L22 13 L25 9 Z" fill={t} />
          <ellipse cx="15" cy="20" rx="2" ry="3" fill="#fff" opacity="0.45" />
        </>
      )
    case 'long':
      return (
        <>
          <rect x="4" y="15" width="32" height="12" rx="6" fill={c} transform="rotate(-25 20 21)" />
          <rect x="6.5" y="17.5" width="27" height="7" rx="3.5" {...STITCH} transform="rotate(-25 20 21)" />
          <path d="M33 9 q3 -2 4 -5" stroke={t} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          {kind.id === 'cucumber' &&
            [
              [12, 27],
              [18, 23],
              [24, 20],
              [16, 29],
            ].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.8" fill="#e9f6e1" />)}
        </>
      )
    case 'stalk':
      if (kind.id === 'leek')
        return (
          <>
            <path d="M17 4 C 12 8, 9 12, 8 16 M23 4 C 28 8, 31 12, 32 16 M20 3 V16" stroke={t} strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="15" y="14" width="10" height="23" rx="5" fill={c} />
            <rect x="16.8" y="16" width="6.4" height="19" rx="3.2" {...STITCH} stroke="rgba(150, 190, 140, 0.9)" />
          </>
        )
      if (kind.id === 'chives')
        return (
          <>
            <path d="M14 38 L12 10 M18 38 L18 7 M22 38 L23 9 M26 38 L28 12" stroke={c} strokeWidth="2" strokeLinecap="round" />
            <circle cx="18" cy="6" r="3.6" fill={t} />
            <circle cx="28" cy="11" r="3" fill={t} />
          </>
        )
      return (
        <>
          <path d="M8 14 C 8 4, 20 2, 22 10 C 30 4, 36 12, 30 16 C 24 18, 14 19, 8 14 Z" fill={t} />
          <path d="M15 38 L17 14 M21 38 L21 13 M27 38 L25 15" stroke={c} strokeWidth="4" strokeLinecap="round" />
          <path d="M21 36 L21 16" {...STITCH} />
        </>
      )
    case 'cluster':
      return (
        <>
          <path d="M14 10 L20 6 L26 10 L20 12 Z" fill={t} />
          {[
            [16, 15],
            [22, 14],
            [13, 21],
            [19, 20],
            [25, 20],
            [16, 26],
            [22, 26],
            [19, 31],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="3.6" fill={c} />
              <circle cx={x - 1} cy={y - 1} r="1" fill="#fff" opacity="0.55" />
            </g>
          ))}
        </>
      )
    case 'pepper':
      return (
        <>
          <path d="M20 12 v-5 q0 -3 3 -3" stroke={t} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M9 16 C 9 10, 31 10, 31 16 C 32 26, 27 36, 23 34 Q20 37 17 34 C 13 36, 8 26, 9 16 Z" fill={c} />
          <path d="M20 13 V33 M14.5 15 C 13 22, 14 29, 17 33 M25.5 15 C 27 22, 26 29, 23 33" {...STITCH} />
        </>
      )
    case 'cob':
      return (
        <>
          <path d="M20 38 C 10 34, 7 22, 9 12 C 13 22, 16 30, 20 38 Z M20 38 C 30 34, 33 22, 31 12 C 27 22, 24 30, 20 38 Z" fill={t} />
          <ellipse cx="20" cy="18" rx="7" ry="14" fill={c} />
          {[9, 13, 17, 21, 25].map((y) => (
            <path key={y} d={`M14.5 ${y} h11`} stroke="rgba(200, 150, 40, 0.55)" strokeWidth="0.8" strokeDasharray="1.6 1.2" />
          ))}
          <path d="M20 5 V31" stroke="rgba(200, 150, 40, 0.45)" strokeWidth="0.8" strokeDasharray="1.6 1.2" />
        </>
      )
    case 'sprouts':
      return (
        <>
          <path d="M20 38 V6" stroke={t} strokeWidth="3" strokeLinecap="round" />
          {[
            [14, 10],
            [26, 14],
            [14, 19],
            [26, 23],
            [14, 28],
            [26, 32],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="4.4" fill={c} />
              <path d={`M${x - 2.5} ${y} q2.5 -2.6 5 0`} {...STITCH} />
            </g>
          ))}
          <path d="M20 6 C 14 2, 10 4, 9 6 M20 6 C 26 2, 30 4, 31 6" stroke={t} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )
    case 'pumpkin':
      return (
        <>
          <path d="M20 12 q-1 -5 3 -8" stroke="#8a6a4a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {kind.id === 'bookmarkpumpkin' ? <path d="M23 6 h7 v12 l-3.5 -3 l-3.5 3 Z" fill={t} /> : <path d="M23 8 C 27 4, 32 6, 31 10 C 28 11, 25 10, 23 8 Z" fill={t} />}
          <ellipse cx="13" cy="24" rx="8" ry="11" fill={c} />
          <ellipse cx="27" cy="24" rx="8" ry="11" fill={c} />
          <ellipse cx="20" cy="24" rx="8" ry="12" fill={c} />
          <path d="M20 13 V35 M13 15 C 9 20, 9 29, 13 33.5 M27 15 C 31 20, 31 29, 27 33.5" {...STITCH} />
        </>
      )
    case 'melon':
      return (
        <>
          <circle cx="20" cy="21" r="14" fill={c} />
          <circle cx="20" cy="21" r="11.6" {...STITCH} stroke="rgba(150, 140, 210, 0.9)" />
          <path d="M23 12 a7 7 0 1 0 5 11 a5.5 5.5 0 1 1 -5 -11 Z" fill={t} />
          <circle cx="13" cy="25" r="1" fill={t} />
          <circle cx="16" cy="30" r="0.8" fill={t} />
        </>
      )
    case 'star':
      return (
        <>
          <path d="M20 3 L24.5 14 L36 14.5 L27 22 L30.5 34 L20 27.5 L9.5 34 L13 22 L4 14.5 L15.5 14 Z" fill={c} strokeLinejoin="round" />
          <path d="M20 7.5 L23 15.5 L31.5 16 L25 21.5 L27.5 30 L20 25.5 L12.5 30 L15 21.5 L8.5 16 L17 15.5 Z" {...STITCH} />
          <path d="M20 3 q2 -2 5 -1" stroke={t} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      )
    case 'mushroom':
      return (
        <>
          <circle cx="20" cy="18" r="16" fill={c} opacity="0.25" />
          <rect x="16" y="20" width="8" height="16" rx="4" fill={t} />
          <path d="M5 21 C 5 8, 35 8, 35 21 Z" fill={c} />
          <path d="M8 19.5 C 8.5 10, 31.5 10, 32 19.5" {...STITCH} />
          {[
            [13, 15],
            [21, 12],
            [28, 16],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#fffbe6" />
          ))}
        </>
      )
    case 'apple':
      return (
        <>
          <path d="M20 11 q0 -5 2 -7" stroke="#8a6a4a" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M22 7 C 26 3, 31 5, 30 8 C 27 9, 24 9, 22 7 Z" fill={t} />
          <path d="M20 12 C 26 8, 35 12, 33 23 C 31 33, 24 37, 20 34 C 16 37, 9 33, 7 23 C 5 12, 14 8, 20 12 Z" fill={c} />
          <path d="M20 14 C 25 11, 31.5 14, 30.5 23" {...STITCH} />
          {/* the bookworm peeking out, with little reading glasses */}
          <circle cx="26" cy="24" r="4" fill="#b5e08f" />
          <circle cx="25" cy="23.5" r="1.4" fill="none" stroke={INK} strokeWidth="0.6" />
          <circle cx="27.6" cy="23.5" r="1.4" fill="none" stroke={INK} strokeWidth="0.6" />
          <circle cx="25" cy="23.5" r="0.5" fill={INK} />
          <circle cx="27.6" cy="23.5" r="0.5" fill={INK} />
        </>
      )
  }
}

/** One felt vegetable, as it is picked. `felt`: the id of the page's felt filter. */
export function VegIcon({ kind, felt, size = 40 }: { kind: VegKind; felt?: string; size?: number }) {
  return (
    <svg className="veg-icon" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false">
      <g filter={felt ? `url(#${felt})` : undefined}>{shapeOf(kind)}</g>
    </svg>
  )
}

/** A bed of soil with what grows in it, at its stage. */
export function BedArt({ kind, stage, felt }: { kind: VegKind; stage: Stage; felt?: string }) {
  return (
    <svg className="veg-bed-svg" viewBox="0 0 100 70" aria-hidden="true" focusable="false">
      <g filter={felt ? `url(#${felt})` : undefined}>
        {/* the wooden edge and the soil, with furrows stitched in */}
        <rect x="4" y="44" width="92" height="22" rx="8" fill="#c79a6b" />
        <path d="M8 48 C 30 40, 70 40, 92 48 L92 58 C 70 64, 30 64, 8 58 Z" fill="#8a6248" />
        <path d="M16 52 h68 M22 57 h56" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1" strokeDasharray="2 2" strokeLinecap="round" />
        <rect x="6.5" y="61" width="87" height="3" rx="1.5" fill="none" stroke="rgba(255, 255, 255, 0.6)" strokeWidth="0.8" strokeDasharray="1.8 1.5" />
        {stage === 'bare' && <ellipse cx="50" cy="48" rx="3" ry="1.8" fill="#6d4a36" />}
        {stage === 'sprout' && (
          <g>
            <path d="M50 49 V40" stroke="#7fbf78" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="45.5" cy="38.5" rx="5" ry="2.8" fill="#9fd884" transform="rotate(-25 45.5 38.5)" />
            <ellipse cx="54.5" cy="38.5" rx="5" ry="2.8" fill="#9fd884" transform="rotate(25 54.5 38.5)" />
          </g>
        )}
        {stage === 'growing' && (
          <g>
            {[34, 50, 66].map((x) => (
              <g key={x}>
                <path d={`M${x} 49 V30`} stroke="#7fbf78" strokeWidth="2.2" strokeLinecap="round" />
                <ellipse cx={x - 5} cy="32" rx="6.5" ry="3.4" fill={kind.top} transform={`rotate(-30 ${x - 5} 32)`} />
                <ellipse cx={x + 5} cy="28" rx="6.5" ry="3.4" fill={kind.top} transform={`rotate(30 ${x + 5} 28)`} />
              </g>
            ))}
          </g>
        )}
      </g>
      {stage === 'ripe' && (
        <g filter={felt ? `url(#${felt})` : undefined}>
          <g transform="translate(14 8) scale(0.95)">{shapeOf(kind)}</g>
          <g transform="translate(48 6) scale(1.02)">{shapeOf(kind)}</g>
        </g>
      )}
    </svg>
  )
}
