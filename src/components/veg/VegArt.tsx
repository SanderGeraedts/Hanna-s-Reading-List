import type { ReactNode } from 'react'
import type { Season } from '#/lib/garden/seasons'
import type { Recipe, VegKind } from '#/lib/veg/catalogue'
import { KINDS } from '#/lib/veg/catalogue'
import { dishOf, holderOf } from '#/lib/veg/look'
import type { Stage } from '#/lib/veg/patch'
import { mute } from '../ValleyArt'
import { THREAD, THREAD_DARK, stitch } from '../PlushFelt'

/**
 * The 🥕 Veg patch's drawings (T-0189), redrawn as felt toys (T-0223, Hanna 14 December 2026):
 * every piece is cut from muted felt, sewn with a running stitch a little inside its edge and
 * lightly stuffed by the page's one `PlushFelt` filter (fibres, a soft light from the top left and
 * a soft shadow). Vegetables are drawn in a 40 × 40 box from a handful of shapes coloured per
 * vegetable; a bed is a wooden frame of felt soil (100 × 70) with the season's touch on it; the
 * pantry keeps picked vegetables in crates and jars; a recipe card shows its dish.
 */

const INK = '#4a3a55'
/** the stitched seam along a felt edge */
const STITCH = stitch(THREAD, 0.8, '1.6 1.3', 0.9)
/** the catalogue's bright pastels, pulled toward oat felt */
const felt = (hex: string) => mute(hex, 0.22)
/** the wooden frame's felt: planks, posts and the inside */
const WOOD = { plank: '#c39a6e', plank2: '#b78c62', post: '#a57c55', inside: '#8c6a4c', nail: '#6f5644' }
const SOIL = { soil: '#6e5243', lump: '#7f6150', dark: '#5c4336' }
const LEAF = { stem: '#7f9e6c', leaf: '#93b07a', light: '#a9c290' }

const Leaves = ({ c, y = 10 }: { c: string; y?: number }) => (
  <>
    <path d={`M20 ${y} C 14 ${y - 4}, 12 ${y - 8}, 13 ${y - 9} C 17 ${y - 8}, 19 ${y - 5}, 20 ${y} C 20 ${y - 6}, 21 ${y - 9}, 23 ${y - 10} C 25 ${y - 7}, 23 ${y - 3}, 20 ${y} C 24 ${y - 4}, 27 ${y - 6}, 29 ${y - 5} C 28 ${y - 2}, 24 ${y}, 20 ${y} Z`} fill={c} />
    <path d={`M20 ${y} L15 ${y - 7} M20 ${y} L22.5 ${y - 8} M20 ${y} L27 ${y - 4.5}`} {...stitch(THREAD, 0.55, '1 1', 0.7)} />
  </>
)

function shapeOf(kind: VegKind): ReactNode {
  const c = felt(kind.color)
  const t = felt(kind.top)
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
          <path d="M20 15 v14 M14 19 l6 5 l6 -5" {...stitch(THREAD, 0.9, '1.4 1.1', 0.8)} />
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
    case 'lavender':
      // three felt stems, each with a spike of little buds and a stitched tie round the bunch (T-0225)
      return (
        <>
          <path d="M20 38 L14 10 M20 38 L20 6 M20 38 L26 10" stroke={t} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {[
            [14, 10],
            [20, 6],
            [26, 10],
          ].map(([x, y]) =>
            [0, 4, 8, 12].map((d) => <ellipse key={`${x}-${d}`} cx={x + (x - 20) * 0.04 * d} cy={y + d} rx={d === 0 ? 1.9 : 2.5} ry="2.6" fill={c} />),
          )}
          <path d="M14 10 V22 M20 6 V18 M26 10 V22" {...stitch(THREAD, 0.5, '0.9 0.9', 0.6)} />
          <path d="M16.5 30 Q20 32 23.5 30" stroke="#d9b8c4" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      )
    case 'daisy':
      // two chamomile flowers: white felt petals round a domed yellow middle (T-0225)
      return (
        <>
          <path d="M14 38 Q15 28 13 20 M24 38 Q25 30 27 24" stroke={LEAF.stem} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M14 31 q-5 -2 -6 -6 q4 0 6 3 M25 33 q5 -2 6 -5 q-4 0 -6 3" fill={LEAF.leaf} />
          {(
            [
              [13, 15, 7.5],
              [27, 20, 6],
            ] as const
          ).map(([x, y, r]) => (
            <g key={`${x}-${y}`}>
              {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => (
                <ellipse key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.62} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.62} rx={r * 0.36} ry={r * 0.2} fill={c} transform={`rotate(${a} ${x + Math.cos((a * Math.PI) / 180) * r * 0.62} ${y + Math.sin((a * Math.PI) / 180) * r * 0.62})`} />
              ))}
              <circle cx={x} cy={y} r={r * 0.36} fill={t} />
              <circle cx={x} cy={y} r={r * 0.22} {...stitch(THREAD_DARK, 0.45, '0.8 0.7', 0.6)} />
            </g>
          ))}
        </>
      )
  }
}

const filterOf = (f?: string) => (f ? `url(#${f})` : undefined)

/** One felt vegetable, as it is picked. `felt`: the id of the page's felt filter. */
export function VegIcon({ kind, felt: f, size = 40 }: { kind: VegKind; felt?: string; size?: number }) {
  return (
    <svg className="veg-icon" viewBox="-2 -2 44 44" width={size} height={size} aria-hidden="true" focusable="false">
      <g filter={filterOf(f)}>{shapeOf(kind)}</g>
    </svg>
  )
}

/* ---- the beds ------------------------------------------------------------------------------- */

/** A five-petal felt blossom with a french knot in the middle. */
const Blossom = ({ x, y, r = 3.1, c = '#e6b4be' }: { x: number; y: number; r?: number; c?: string }) => (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r} cy={y + Math.sin((a * Math.PI) / 180) * r} r={r * 0.85} fill={c} />
    ))}
    <circle cx={x} cy={y} r={r * 0.55} fill="#eccf7c" />
  </g>
)

/** A felt leaf with a stitched midrib, pointing at `a` degrees. */
const FallLeaf = ({ x, y, a, c }: { x: number; y: number; a: number; c: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <path d="M-5 0 C -3 -3.4, 3 -3.4, 5 0 C 3 3.4, -3 3.4, -5 0 Z" fill={c} />
    <path d="M-4.5 0 H 4.2" {...stitch(THREAD, 0.5, '1 0.9', 0.8)} />
    <path d="M5 0 l1.6 0.6" stroke={c} strokeWidth="0.9" strokeLinecap="round" />
  </g>
)

/** A scalloped cap of frost along the top of a plank from `x0` to `x1`. */
function frostCap(x0: number, x1: number, y: number): string {
  const step = 4
  let d = `M${x0} ${y + 1} Q ${x0} ${y - 2.2}, ${x0 + 2} ${y - 2.2}`
  for (let x = x0 + 2; x < x1 - 2; x += step) d += ` Q ${x + step / 2} ${y - 3.2}, ${x + step} ${y - 2.2}`
  d += ` Q ${x1} ${y - 2.2}, ${x1} ${y + 1}`
  for (let x = x1; x > x0; x -= step) d += ` Q ${x - step / 2} ${y + (x % 8 === 0 ? 4.2 : 2.6)}, ${x - step} ${y + 1}`
  return `${d} Z`
}

/** The season's touch on a bed (by the garden's seasons): frost, blossom, sun or leaves. */
function SeasonTouch({ season }: { season: Season }) {
  switch (season) {
    case 'winter':
      return (
        <g data-touch="frost">
          <path d={frostCap(3, 97, 54)} fill="#f3f5f6" />
          <ellipse cx="6" cy="50" rx="4.6" ry="2" fill="#f3f5f6" />
          <ellipse cx="94" cy="50" rx="4.6" ry="2" fill="#f3f5f6" />
          {[
            [10, 12],
            [88, 18],
            [74, 8],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x - 2.6} ${y} h5.2 M${x} ${y - 2.6} v5.2 M${x - 1.8} ${y - 1.8} l3.6 3.6 M${x + 1.8} ${y - 1.8} l-3.6 3.6`} stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0.95" />
          ))}
        </g>
      )
    case 'spring':
      return (
        <g data-touch="blossom">
          <path d="M3 52 q4 -5 10 -3" stroke={LEAF.stem} strokeWidth="1" fill="none" />
          <Blossom x={8} y={52} />
          <Blossom x={15} y={49.5} r={2.4} c="#f0ccd3" />
          <Blossom x={91} y={53} />
          <Blossom x={60} y={61} r={2.5} c="#f0ccd3" />
        </g>
      )
    case 'summer':
      return (
        <g data-touch="sun">
          <circle cx="88" cy="11" r="6.2" fill="#ecc66d" />
          <circle cx="88" cy="11" r="4.4" {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const r = (a * Math.PI) / 180
            return <path key={a} d={`M${88 + Math.cos(r) * 8.2} ${11 + Math.sin(r) * 8.2} L${88 + Math.cos(r) * 10.6} ${11 + Math.sin(r) * 10.6}`} stroke="#e0b452" strokeWidth="1.5" strokeLinecap="round" />
          })}
        </g>
      )
    case 'autumn':
      return (
        <g data-touch="leaves">
          <FallLeaf x={12} y={55} a={-20} c="#d0895a" />
          <FallLeaf x={84} y={58} a={30} c="#b8694c" />
          <FallLeaf x={50} y={64} a={-6} c="#cfa155" />
          <FallLeaf x={30} y={47} a={12} c="#c27a52" />
        </g>
      )
  }
}

/** A small felt seedling: a stem and two leaves with a stitched vein. */
const Sprout = ({ x, s = 1, c = LEAF.leaf }: { x: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} 49) scale(${s})`}>
    <path d="M0 0 V-9" stroke={LEAF.stem} strokeWidth="2" strokeLinecap="round" />
    <path d="M0 -9 C -3 -14, -9 -13, -10 -10 C -7 -8, -3 -8, 0 -9 Z" fill={c} />
    <path d="M0 -9 C 3 -14, 9 -13, 10 -10 C 7 -8, 3 -8, 0 -9 Z" fill={c} />
    <path d="M-1 -9.5 L-7.5 -11 M1 -9.5 L7.5 -11" {...stitch(THREAD, 0.5, '1 0.8', 0.75)} />
  </g>
)

/** A bed of felt soil in its wooden frame, with what grows in it at its stage and the season's touch. */
export function BedArt({ kind, stage, felt: f, season, moon = false }: { kind: VegKind; stage: Stage; felt?: string; season?: Season; moon?: boolean }) {
  return (
    <svg className="veg-bed-svg" viewBox="0 0 100 70" aria-hidden="true" focusable="false">
      {moon && <MoonSky felt={f} />}
      <g filter={filterOf(f)}>
        {/* the back plank and the soil, with lumps and furrows stitched in */}
        <rect x="6" y="40" width="88" height="9" rx="3" fill={WOOD.inside} />
        <path d="M7 46 C 28 41, 72 41, 93 46 L93 59 L7 59 Z" fill={SOIL.soil} />
        {[
          [16, 47, 2.2],
          [27, 51, 1.8],
          [41, 46.5, 2],
          [58, 50, 2.3],
          [72, 47, 1.9],
          [84, 51, 2.1],
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={SOIL.lump} />
        ))}
        <path d="M14 50 Q50 46 86 50 M18 55 Q50 51.5 82 55" {...stitch('#a8876c', 0.8, '2 1.8', 0.8)} />
        {stage === 'bare' && <ellipse cx="50" cy="48.5" rx="3.2" ry="1.9" fill={SOIL.dark} />}
        {stage === 'sprout' && <Sprout x={50} c={LEAF.light} />}
        {stage === 'growing' && [30, 50, 70].map((x, i) => <Sprout key={x} x={x} s={1.35 - (i % 2) * 0.15} c={felt(kind.top)} />)}
        {/* the front plank, with grain stitches, and the corner posts with their nails */}
        <rect x="4" y="54" width="92" height="13" rx="3.5" fill={WOOD.plank} />
        <rect x="4" y="60.5" width="92" height="6.5" rx="3" fill={WOOD.plank2} />
        <path d="M9 57.6 H 91 M12 63.6 H 88" {...stitch(THREAD_DARK, 0.7, '3 2.4', 0.55)} />
        <rect x="1.5" y="49" width="8" height="20" rx="3" fill={WOOD.post} />
        <rect x="90.5" y="49" width="8" height="20" rx="3" fill={WOOD.post} />
        <rect x="3" y="51" width="5" height="16" rx="2" {...stitch(THREAD, 0.6, '1.4 1.2', 0.7)} />
        <rect x="92" y="51" width="5" height="16" rx="2" {...stitch(THREAD, 0.6, '1.4 1.2', 0.7)} />
        <circle cx="5.5" cy="58" r="1.1" fill={WOOD.nail} />
        <circle cx="94.5" cy="58" r="1.1" fill={WOOD.nail} />
      </g>
      {stage === 'ripe' && moon && (
        <g className="veg-moon-glow" aria-hidden="true">
          <ellipse cx="33" cy="30" rx="17" ry="15" fill="#f6efc4" opacity="0.1" />
          <ellipse cx="66" cy="28" rx="17" ry="15" fill="#f6efc4" opacity="0.1" />
        </g>
      )}
      {stage === 'ripe' && (
        <g filter={filterOf(f)}>
          <g transform="translate(14 9) scale(0.95)">{shapeOf(kind)}</g>
          <g transform="translate(47 7) scale(1.02)">{shapeOf(kind)}</g>
        </g>
      )}
      {season && !moon && <g filter={filterOf(f)}>{<SeasonTouch season={season} />}</g>}
    </svg>
  )
}

/**
 * The moonlit bed's sky (T-0225): a felt night panel behind the bed with a stitched crescent moon
 * and a few french-knot stars that twinkle softly (still with reduced motion, in the CSS).
 */
function MoonSky({ felt: f }: { felt?: string }) {
  return (
    <g className="veg-moon-sky">
      <g filter={filterOf(f)}>
        <rect x="2" y="0" width="96" height="58" rx="9" fill="#3f4473" />
        <path d="M2 30 Q50 20 98 30 V50 H2 Z" fill="#4a4f80" opacity="0.7" />
        <path d="M84 6 a10 10 0 1 0 6 17 a8 8 0 1 1 -6 -17 Z" fill="#f3e6b0" />
        <path d="M84.5 8.2 a8 8 0 1 0 4.5 13" {...stitch('#fffaf0', 0.6, '1.1 1', 0.8)} />
      </g>
      {[
        [12, 9, 1.3],
        [27, 17, 1],
        [44, 7, 1.2],
        [60, 15, 0.9],
        [70, 5, 1.1],
      ].map(([x, y, r], i) => (
        <circle key={`${x}-${y}`} className={`veg-star veg-star-${i % 3}`} cx={x} cy={y} r={r} fill="#fff6d6" />
      ))}
    </g>
  )
}

/* ---- the pantry shelf --------------------------------------------------------------------------- */

/** Where the vegetables sit in a crate (peeking over its top) and in a jar (inside the glass). */
const IN_CRATE = [
  [3, 9, 0.62],
  [31, 10, 0.6],
  [16, 4, 0.66],
] as const
const IN_JAR = [
  [14, 34, 0.42],
  [29, 35, 0.4],
  [21, 24, 0.44],
] as const

/**
 * Picked vegetables kept on the pantry shelf (60 × 64): small things in a glass jar with a gingham
 * felt lid, the rest heaped in a wooden crate. `n` how many (one, two or three show).
 */
export function PantryArt({ kind, n, felt: f }: { kind: VegKind; n: number; felt?: string }) {
  const shown = Math.max(1, Math.min(3, n))
  const veg = (spots: ReadonlyArray<readonly [number, number, number]>) =>
    spots.slice(0, shown).map(([x, y, s]) => (
      <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
        {shapeOf(kind)}
      </g>
    ))
  if (holderOf(kind) === 'jar') {
    return (
      <svg className="veg-pantry-svg" viewBox="0 0 60 64" aria-hidden="true" focusable="false">
        <g filter={filterOf(f)}>
          {/* the glass: a pale tint behind, the vegetables, then a shine in front */}
          <path d="M14 20 h32 q4 0 4 5 v28 q0 7 -7 7 h-26 q-7 0 -7 -7 v-28 q0 -5 4 -5 Z" fill="#dde9e6" />
          {veg(IN_JAR)}
          <path d="M14 20 h32 q4 0 4 5 v28 q0 7 -7 7 h-26 q-7 0 -7 -7 v-28 q0 -5 4 -5 Z" fill="#ffffff" opacity="0.18" />
          <path d="M15 27 v22 q0 4 3 5" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.75" />
          {/* the gingham felt lid, tied with twine */}
          <path d="M10 13 q20 -5 40 0 v6 q-3 3 -6 1 q-3 3 -6 1 q-3 3 -6 1 q-3 3 -6 1 q-3 3 -6 1 q-3 3 -6 1 q-2 2 -4 -1 Z" fill="#c9806f" />
          <path d="M16 11 v10 M23 10 v11 M30 10 v11 M37 10 v11 M44 11 v10 M11 15 h38" {...stitch(THREAD, 0.7, '1.3 1.1', 0.75)} />
          <path d="M12 20 q18 3 36 0" stroke="#d8bd8c" strokeWidth="1.2" fill="none" />
          {kind.rare && <path d="M44 30 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1 -2.4 l-2.4 -1 l2.4 -1 Z" fill="#fff6d8" />}
        </g>
      </svg>
    )
  }
  return (
    <svg className="veg-pantry-svg" viewBox="0 0 60 64" aria-hidden="true" focusable="false">
      <g filter={filterOf(f)}>
        <rect x="6" y="26" width="48" height="5" rx="1.5" fill={WOOD.inside} />
        {veg(IN_CRATE)}
        {/* three front slats with grain stitches, the corner posts and their nails */}
        {[30, 39.5, 49].map((y, i) => (
          <g key={y}>
            <rect x="5" y={y} width="50" height="8.5" rx="1.8" fill={i % 2 ? WOOD.plank2 : WOOD.plank} />
            <path d={`M10 ${y + 4.2} H 50`} {...stitch(THREAD_DARK, 0.6, '2.4 2', 0.5)} />
          </g>
        ))}
        <rect x="3.5" y="27" width="6.5" height="31.5" rx="2" fill={WOOD.post} />
        <rect x="50" y="27" width="6.5" height="31.5" rx="2" fill={WOOD.post} />
        <circle cx="6.8" cy="33" r="0.9" fill={WOOD.nail} />
        <circle cx="6.8" cy="53" r="0.9" fill={WOOD.nail} />
        <circle cx="53.2" cy="33" r="0.9" fill={WOOD.nail} />
        <circle cx="53.2" cy="53" r="0.9" fill={WOOD.nail} />
        {kind.rare && <path d="M48 16 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1 -2.4 l-2.4 -1 l2.4 -1 Z" fill="#fff6d8" />}
      </g>
    </svg>
  )
}

/* ---- the recipe cards' dishes --------------------------------------------------------------------- */

/** A dish's colours: its vessel's felt and, for soups, drinks and jam, what is in it. */
const CROCKERY = { bowl: '#e7dccb', band: '#9fb2c4', plate: '#efe8dc', rim: '#c9b9a2', crust: '#d6a46a', crustDark: '#bf8a52', glass: '#dfe9e7' }

/** The recipe's dish drawn in felt (80 × 56): its vegetables in a bowl, on a plate, in a pie, a jar or a glass. */
export function DishArt({ recipe, felt: f }: { recipe: Recipe; felt?: string }) {
  const kinds = recipe.needs.map(([k]) => KINDS[k]).filter(Boolean)
  const main = kinds[0]
  const fill = main ? felt(main.color) : '#e9b9a1'
  const bit = (k: VegKind, x: number, y: number, s: number) => (
    <g key={`${k.id}-${x}`} transform={`translate(${x} ${y}) scale(${s})`}>
      {shapeOf(k)}
    </g>
  )
  const steam = <path d="M30 13 q-3 -4 0 -7 q3 -3 0 -6 M40 12 q-3 -4 0 -7 q3 -3 0 -6 M50 13 q-3 -4 0 -7 q3 -3 0 -6" {...stitch('#ffffff', 0.9, '1.6 1.4', 0.85)} />
  let art: ReactNode
  switch (dishOf(recipe)) {
    case 'bowl':
      art = (
        <>
          {steam}
          <ellipse cx="40" cy="25" rx="30" ry="7" fill={CROCKERY.rim} />
          <ellipse cx="40" cy="25.5" rx="27" ry="5.5" fill={fill} />
          {kinds.slice(0, 3).map((k, i) => bit(k, 22 + i * 13, 17 + (i % 2) * 2, 0.26))}
          <path d="M10 25 Q12 50 40 50 Q68 50 70 25 Q55 31 40 31 Q25 31 10 25 Z" fill={CROCKERY.bowl} />
          <path d="M14 35 Q40 42 66 35" stroke={CROCKERY.band} strokeWidth="3" fill="none" />
          <path d="M14.5 30 Q40 37 65.5 30" {...stitch(THREAD_DARK, 0.6, '1.4 1.2', 0.55)} />
          <ellipse cx="40" cy="51" rx="12" ry="2.6" fill={CROCKERY.rim} />
        </>
      )
      break
    case 'pie':
      art = (
        <>
          <path d="M8 30 L14 48 Q40 53 66 48 L72 30 Z" fill={CROCKERY.crustDark} />
          <ellipse cx="40" cy="30" rx="32" ry="9" fill={CROCKERY.crust} />
          <ellipse cx="40" cy="30" rx="26" ry="6.6" fill={fill} />
          <path d="M22 25 L30 36 M34 23.5 L44 37 M48 23.5 L57 35.5 M20 33 L32 23.4 M32 36.5 L48 23.4 M46 37 L60 26" stroke={CROCKERY.crust} strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="40" cy="30" rx="29.5" ry="8" {...stitch(THREAD_DARK, 0.7, '1.6 1.4', 0.55)} />
          <path d="M12 40 Q40 46 68 40" {...stitch(THREAD, 0.7, '1.6 1.4', 0.6)} />
          {main && bit(main, 52, 6, 0.32)}
        </>
      )
      break
    case 'jar':
      art = (
        <>
          <path d="M24 16 h32 q4 0 4 5 v24 q0 6 -6 6 h-28 q-6 0 -6 -6 v-24 q0 -5 4 -5 Z" fill={fill} />
          <path d="M26 22 v20 q0 3 3 4" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
          <rect x="30" y="28" width="20" height="11" rx="2" fill="#f6efe1" />
          <rect x="31.5" y="29.5" width="17" height="8" rx="1.5" {...stitch(THREAD_DARK, 0.5, '1.1 1', 0.6)} />
          <path d="M20 9 q20 -4 40 0 v6 q-20 4 -40 0 Z" fill="#c9806f" />
          <path d="M26 8 v8 M33 7.5 v9 M40 7.5 v9 M47 7.5 v9 M54 8 v8" {...stitch(THREAD, 0.6, '1.2 1', 0.75)} />
          {main && bit(main, 4, 30, 0.42)}
        </>
      )
      break
    case 'glass':
      art = (
        <>
          <path d="M52 2 L46 40" stroke="#e6a9b5" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 10 h28 l-3 40 q0 3 -3 3 h-16 q-3 0 -3 -3 Z" fill={CROCKERY.glass} />
          <path d="M27.5 18 h25 l-2.3 30 q0 2 -2 2 h-16 q-2 0 -2 -2 Z" fill={fill} opacity="0.9" />
          {[
            [34, 26],
            [44, 32],
            [38, 41],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#ffffff" opacity="0.7" />
          ))}
          <path d="M29 14 v30" stroke="#ffffff" strokeWidth="1.4" opacity="0.7" strokeLinecap="round" />
          {kinds[1] && bit(kinds[1], 46, 2, 0.32)}
          {main && bit(main, 12, 30, 0.42)}
        </>
      )
      break
    case 'coupe':
      art = (
        <>
          <circle cx="32" cy="20" r="8" fill={fill} />
          <circle cx="46" cy="20" r="8" fill={fill} />
          <circle cx="39" cy="13" r="8" fill={fill} />
          <path d="M33 13 q4 -4 8 -1 M28 20 q3 -3 7 -1" {...stitch(THREAD, 0.6, '1.2 1', 0.8)} />
          <path d="M20 22 h40 q-3 12 -20 12 q-17 0 -20 -12 Z" fill={CROCKERY.glass} />
          <path d="M40 34 v12 M30 50 q10 -6 20 0 Z" stroke={CROCKERY.glass} strokeWidth="3" fill={CROCKERY.glass} />
          {kinds[1] && bit(kinds[1], 48, 2, 0.3)}
        </>
      )
      break
    case 'mug':
      // a bedtime drink (T-0225): a felt mug with a stitched heart, steam and its flower beside it
      art = (
        <>
          {steam}
          <path d="M58 26 q10 0 10 9 q0 9 -10 9" stroke={CROCKERY.band} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M24 18 h36 v26 q0 8 -8 8 h-20 q-8 0 -8 -8 Z" fill={CROCKERY.band} />
          <ellipse cx="42" cy="18.5" rx="18" ry="3.6" fill={recipe.id === 'warmmilk' ? '#fbf5e8' : '#ecd58f'} />
          <path d="M26 22 v20 q0 6 6 7 h20 q6 -1 6 -7 v-20" {...stitch(THREAD, 0.7, '1.5 1.3', 0.75)} />
          <path d="M42 39 c-5 -3 -6 -7 -3 -8 c2 -0.6 3 1 3 2 c0 -1 1 -2.6 3 -2 c3 1 2 5 -3 8 Z" fill="#f2c4cf" />
          {main && bit(main, 2, 22, 0.5)}
        </>
      )
      break
    default:
      art = (
        <>
          <ellipse cx="40" cy="40" rx="35" ry="11" fill={CROCKERY.rim} />
          <ellipse cx="40" cy="39" rx="33" ry="9.6" fill={CROCKERY.plate} />
          <ellipse cx="40" cy="39" rx="29" ry="7.6" {...stitch(THREAD_DARK, 0.6, '1.5 1.3', 0.5)} />
          {kinds.slice(0, 3).flatMap((k, i) => [bit(k, 10 + i * 18, 14 + (i % 2) * 3, 0.55)])}
        </>
      )
  }
  return (
    <svg className="veg-dish-svg" viewBox="0 0 80 56" aria-hidden="true" focusable="false">
      <g filter={filterOf(f)}>{art}</g>
    </svg>
  )
}
