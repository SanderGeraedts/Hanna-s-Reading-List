import type { ReactNode } from 'react'
import type { FishKind } from '#/lib/aquarium'
import { THREAD, stitch } from './PlushFelt'

/**
 * The aquarium's fish as detailed felt toys (T-0224, Hanna 14 December 2026): real kinds, each
 * body cut from felt and lightly stuffed by the page's one `PlushFelt` filter, with stitched
 * scales and seams, separate fins of thin felt with stitched rays that wave (CSS, not with reduced
 * motion), and shiny bead eyes. Night creatures (sleep reads) glow softly. Drawn facing right in a
 * 60 × 40 box. The fins and eyes stay outside the filter, so a waving fin never re-renders the felt.
 */

const INK = '#2f2733'

/** A colour mixed toward dark plum (by 0–1), for seams, edges and markings. */
export function shade(hex: string, by: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const ink = [0x3b, 0x2b, 0x45]
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (ink[i] - v) * by))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** A shiny bead eye, sewn on with a cream ring; closed (a stitched curve) when the fish rests. */
function Bead({ x, y, r = 2.4, closed = false }: { x: number; y: number; r?: number; closed?: boolean }) {
  if (closed) return <path d={`M${x - r} ${y} q ${r} ${r * 0.9} ${r * 2} 0`} stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
  return (
    <g className="aq-bead">
      <circle cx={x} cy={y} r={r + 0.7} fill="#fbf5ea" />
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x} cy={y} r={r * 0.7} fill="#463b4f" />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.36} fill="#ffffff" />
      <circle cx={x - r * 0.4} cy={y + r * 0.35} r={r * 0.14} fill="#ffffff" opacity="0.8" />
    </g>
  )
}

/** Stitched scales: little U-shaped stitches in rows inside an ellipse. */
function Scales({ cx, cy, rx, ry, colour, from = 0.15, to = 0.75 }: { cx: number; cy: number; rx: number; ry: number; colour: string; from?: number; to?: number }) {
  const out: ReactNode[] = []
  for (let row = -2; row <= 2; row++) {
    for (let col = 0; col < 9; col++) {
      const x = cx - rx + rx * 2 * (from + ((to - from) * (col + (row % 2 ? 0.5 : 0))) / 8)
      const y = cy + row * ry * 0.32
      const inside = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      if (inside > 0.62) continue
      out.push(<path key={`${row}-${col}`} d={`M${x - 1.4} ${y - 0.6} q1.4 2 2.8 0`} />)
    }
  }
  return (
    <g fill="none" stroke={colour} strokeWidth="0.55" strokeLinecap="round" opacity="0.75">
      {out}
    </g>
  )
}

/** A fin of thin felt with stitched rays; `className` makes it wave. */
function Fin({ d, rays, fill, className }: { d: string; rays?: string; fill: string; className: string }) {
  return (
    <g className={`aq-fin ${className}`}>
      <path d={d} fill={fill} />
      {rays && <path d={rays} {...stitch(shade(fill, 0.35), 0.55, '1.2 1', 0.8)} />}
    </g>
  )
}

interface Art {
  /** behind the body: tail, back and belly fins */
  back: ReactNode
  /** the felt body with its markings and stitches (through the felt filter) */
  body: ReactNode
  /** in front: a side fin, the eye, the mouth */
  front: ReactNode
}

function artOf(kind: FishKind, body: string, fin: string, accent: string, resting: boolean): Art {
  const seam = stitch(THREAD, 0.7, '1.5 1.2', 0.85)
  const edge = shade(body, 0.4)
  switch (kind) {
    case 'clownfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M14 20 C 8 12, 3 11, 2 14 C 4 18, 4 22, 2 26 C 3 29, 8 28, 14 20 Z" rays="M13 20 L4 14 M13 20 L3.5 20 M13 20 L4 26" fill={fin} />
            <Fin className="aq-dorsal" d="M22 11 C 25 4, 34 3, 40 11 Z" rays="M26 10 L27 6 M31 10 L32 5 M36 10 L37 7" fill={fin} />
            <Fin className="aq-anal" d="M26 29 C 28 34, 34 34, 36 29 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <ellipse cx="30" cy="20" rx="17" ry="10" fill={body} />
            {[
              [22, 8.6],
              [33, 9.8],
              [43, 7.2],
            ].map(([x, h], i) => (
              <g key={x}>
                <path d={`M${x - 2.4} ${20 - h} q-1.6 ${h} 0 ${h * 2} h${4.8 - i * 0.6} q1.6 ${-h} 0 ${-h * 2} Z`} fill={accent} stroke={INK} strokeWidth="0.7" />
              </g>
            ))}
            <ellipse cx="30" cy="20" rx="14.8" ry="7.9" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M31 22 C 34 26, 31 30, 27 28 C 28 26, 29 24, 31 22 Z" fill={fin} />
            <Bead x={41} y={17.5} r={2.3} closed={resting} />
            <path d="M46 21.5 q-1.4 0.9 -2.6 0.2" stroke={INK} strokeWidth="0.8" fill="none" strokeLinecap="round" />
          </>
        ),
      }
    case 'angelfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M16 20 L6 12 Q8 20 6 28 Z" rays="M15 20 L8 14 M15 20 L7.5 20 M15 20 L8 26" fill={fin} />
            <Fin className="aq-dorsal" d="M24 11 C 24 4, 22 -1, 18 -3 C 26 -1, 36 6, 40 12 Z" rays="M26 10 L21 0 M31 10 L27 2 M36 11 L33 5" fill={fin} />
            <Fin className="aq-anal" d="M24 29 C 24 36, 22 41, 18 43 C 26 41, 36 34, 40 28 Z" rays="M26 30 L21 40 M31 30 L27 38 M36 29 L33 35" fill={fin} />
          </>
        ),
        body: (
          <>
            <path d="M14 20 Q 30 3 50 20 Q 30 37 14 20 Z" fill={body} />
            <path d="M25 9.5 Q 23 20 25 30.5 M33 9.8 Q 31 20 33 30.2 M41 13 Q 40 20 41 27" stroke={accent} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85" />
            <Scales cx={31} cy={20} rx={15} ry={11} colour={edge} from={0.2} to={0.7} />
            <path d="M17.5 20 Q 30 6.5 46.5 20 Q 30 33.5 17.5 20 Z" {...seam} />
          </>
        ),
        front: (
          <>
            <path d="M36 28 C 35 34, 33 39, 30 42 M38 27.5 C 37.5 33, 36 37, 34 40" stroke={fin} strokeWidth="0.9" fill="none" strokeLinecap="round" className="aq-fin aq-pec" />
            <Bead x={42} y={17.5} r={2.2} closed={resting} />
          </>
        ),
      }
    case 'pufferfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M16 20 C 10 15, 6 15, 5 17 C 6 19, 6 21, 5 23 C 6 25, 10 25, 16 20 Z" rays="M15 20 L7 17 M15 20 L7 23" fill={fin} />
            <Fin className="aq-dorsal" d="M26 8 C 27 3, 32 3, 33 8 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <circle cx="30" cy="20" r="13.5" fill={body} />
            <path d="M18.5 24 C 22 33, 38 33, 41.5 24 C 36 28, 24 28, 18.5 24 Z" fill="#fbf4e6" opacity="0.9" />
            {[
              [24, 13],
              [30, 11],
              [21, 19],
              [27, 17],
              [34, 15],
              [24, 23],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill={accent} />
            ))}
            <g stroke={shade(body, 0.3)} strokeWidth="1.2" strokeLinecap="round">
              <path d="M30 6 v-2.4 M22 8.5 l-1.4 -1.8 M38 8.5 l1.4 -1.8 M17.5 15 l-2 -0.8 M17.5 25 l-2 0.8 M30 34 v2.4 M22 31.5 l-1.4 1.8 M38 31.5 l1.4 1.8" />
            </g>
            <circle cx="30" cy="20" r="11.3" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M32 21 C 36 21, 38 25, 35 27 C 34 25, 33 23, 32 21 Z" fill={fin} />
            <Bead x={37} y={15.5} r={2.9} closed={resting} />
            <ellipse cx="43" cy="21.5" rx="1.4" ry="1.1" fill={shade(body, 0.45)} />
          </>
        ),
      }
    case 'betta':
      return {
        back: (
          <>
            <Fin
              className="aq-tail aq-flow"
              d="M22 20 C 14 8, 4 4, -2 6 C 2 12, -1 16, 2 20 C -1 24, 2 28, -2 34 C 4 36, 14 32, 22 20 Z"
              rays="M21 20 L2 9 M21 20 L0 15 M21 20 L-0.5 20 M21 20 L0 25 M21 20 L2 31"
              fill={fin}
            />
            <path d="M6 10 C 10 12, 14 15, 18 19 M6 30 C 10 28, 14 25, 18 21" stroke={accent} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.8" className="aq-fin aq-tail aq-flow" />
            <Fin className="aq-dorsal aq-flow" d="M26 14 C 25 6, 22 2, 16 2 C 22 6, 30 10, 36 14 Z" rays="M28 13 L21 4 M32 13 L27 6" fill={fin} />
            <Fin className="aq-anal aq-flow" d="M24 25 C 22 34, 16 38, 10 38 C 18 34, 30 30, 38 25 Z" rays="M27 26 L16 35 M32 26 L24 32" fill={fin} />
          </>
        ),
        body: (
          <>
            <ellipse cx="34" cy="20" rx="13" ry="7" fill={body} />
            <Scales cx={33} cy={20} rx={12} ry={7.2} colour={shade(body, 0.35)} from={0.1} to={0.7} />
            <ellipse cx="34" cy="20" rx="10.8" ry="5" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M38 22 C 40 26, 37 29, 34 27 C 35 25, 36 24, 38 22 Z" fill={accent} />
            <Bead x={42.5} y={18.5} r={1.9} closed={resting} />
          </>
        ),
      }
    case 'goldfish':
      return {
        back: (
          <>
            <Fin className="aq-tail aq-flow" d="M18 20 C 10 7, 2 5, 0 9 C 4 14, 6 17, 8 20 C 6 23, 4 26, 0 31 C 2 35, 10 33, 18 20 Z" rays="M17 20 L3 9 M17 20 L5 15 M17 20 L5 25 M17 20 L3 31" fill={fin} />
            <Fin className="aq-dorsal" d="M24 10 C 26 3, 36 2, 40 9 Z" rays="M28 9 L29 4 M33 9 L34 4" fill={fin} />
            <Fin className="aq-anal" d="M28 30 C 30 35, 35 36, 37 31 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <ellipse cx="32" cy="20" rx="15" ry="11.5" fill={body} />
            <path d="M24 12 C 30 9, 36 11, 34 16 C 30 18, 26 17, 24 12 Z M30 27 C 34 24, 40 25, 39 29 C 36 31, 32 31, 30 27 Z" fill={accent} opacity="0.85" />
            <Scales cx={31} cy={20} rx={14} ry={11} colour={shade(body, 0.3)} from={0.18} to={0.72} />
            <ellipse cx="32" cy="20" rx="12.8" ry="9.3" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M33 23 C 37 26, 35 30, 31 29 C 32 27, 32 25, 33 23 Z" fill={fin} />
            <Bead x={41} y={17} r={2.7} closed={resting} />
            <path d="M46.5 20.5 q-1.4 1 -2.6 0.3" stroke={INK} strokeWidth="0.8" fill="none" strokeLinecap="round" />
          </>
        ),
      }
    case 'tang':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M15 20 L5 11 Q9 20 5 29 Z" rays="M14 20 L7 13 M14 20 L7 27" fill={accent} />
            <Fin className="aq-dorsal" d="M17 14 C 22 6, 38 5, 46 13 Z" rays="M22 12 L24 8 M29 10 L30 6 M36 10 L37 7" fill={fin} />
            <Fin className="aq-anal" d="M18 26 C 24 33, 36 33, 42 27 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <ellipse cx="31" cy="20" rx="17" ry="10.5" fill={body} />
            <path d="M20 14 C 26 10, 38 11, 42 16 C 36 15, 32 19, 26 20 C 22 21, 20 18, 20 14 Z" fill={shade(body, 0.45)} />
            <path d="M15.5 19 L18.5 21" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="31" cy="20" rx="14.8" ry="8.3" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M33 22 C 37 24, 37 28, 32 28 C 32 26, 33 24, 33 22 Z" fill={accent} />
            <Bead x={41.5} y={17.5} r={2.3} closed={resting} />
          </>
        ),
      }
    case 'lionfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M16 20 C 10 15, 6 14, 5 16 C 6 19, 6 21, 5 24 C 6 26, 10 25, 16 20 Z" rays="M15 20 L7 16 M15 20 L7 24" fill={fin} />
            <g className="aq-fin aq-dorsal" stroke={accent} strokeWidth="1.1" strokeLinecap="round">
              <path d="M22 13 L17 1 M26 12 L23 -1 M30 12 L29 -2 M34 12 L35 -1 M38 13 L41 2" />
            </g>
            <Fin className="aq-dorsal" d="M20 13 C 22 7, 36 6, 40 13 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <ellipse cx="30" cy="20" rx="15" ry="8.5" fill={body} />
            <path d="M19 14 Q18 20 19 26 M23 12.5 Q22 20 23 27.5 M27 12 Q26 20 27 28 M31 12 Q30 20 31 28 M35 12.5 Q34 20 35 27.5 M39 14 Q38.5 20 39 26" stroke={accent} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.85" />
            <ellipse cx="30" cy="20" rx="12.8" ry="6.4" {...seam} />
          </>
        ),
        front: (
          <>
            <g className="aq-fin aq-pec">
              <path d="M30 22 C 26 30, 22 38, 14 40 C 20 36, 24 34, 22 38 C 28 35, 32 32, 34 23 Z" fill={fin} opacity="0.95" />
              <path d="M31 23 L16 39 M32 24 L22 37 M33 24 L28 35" stroke={accent} strokeWidth="0.8" strokeLinecap="round" />
            </g>
            <Bead x={40.5} y={17.5} r={2.1} closed={resting} />
          </>
        ),
      }
    case 'butterflyfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M16 20 L8 14 Q10 20 8 26 Z" fill={fin} />
            <Fin className="aq-dorsal" d="M18 14 C 20 5, 34 3, 42 12 Z" rays="M23 11 L24 6 M29 9 L30 5 M35 9 L36 6" fill={fin} />
            <Fin className="aq-anal" d="M18 26 C 22 35, 34 35, 40 28 Z" fill={fin} />
          </>
        ),
        body: (
          <>
            <path d="M16 20 C 16 9, 38 6, 44 17 L50 19.5 L44 22 C 38 33, 16 31, 16 20 Z" fill={body} />
            <path d="M38 9.5 C 36 16, 36 24, 38 30.5 L42 28 C 40.5 23, 40.5 17, 42 11.5 Z" fill={accent} />
            <path d="M22 13 L34 25 M20 18 L30 28 M26 11 L37 22" stroke={shade(body, 0.25)} strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
            <circle cx="22" cy="24" r="2.2" fill={accent} opacity="0.9" />
            <path d="M18.5 20 C 19 11.5, 37 9, 42 17" {...seam} />
          </>
        ),
        front: (
          <>
            <Fin className="aq-pec" d="M32 22 C 35 24, 35 27, 31 27 C 31 25, 32 24, 32 22 Z" fill={fin} />
            <Bead x={40} y={17.5} r={1.9} closed={resting} />
          </>
        ),
      }
    case 'jellyfish':
      return {
        back: (
          <g className="aq-fin aq-tentacles" stroke={fin} strokeWidth="1.6" fill="none" strokeLinecap="round">
            <path d="M21 24 q-3 5 0 9 q3 4 0 8" />
            <path d="M27 25 q3 5 0 9 q-3 4 0 7" />
            <path d="M33 25 q-3 5 0 9 q3 4 0 7" />
            <path d="M39 24 q3 5 0 9 q-3 4 0 8" />
            <path d="M24 25 q1 6 -1 12 M36 25 q-1 6 1 12" stroke={accent} strokeWidth="1" opacity="0.9" />
          </g>
        ),
        body: (
          <>
            <path d="M14 24 C 14 5, 46 5, 46 24 Q 42 22 38 24 Q 34 22 30 24 Q 26 22 22 24 Q 18 22 14 24 Z" fill={body} />
            <path d="M20 12 C 24 8, 32 7, 38 10" stroke={accent} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85" />
            <path d="M17 21.5 C 17.5 9.5, 42.5 9.5, 43 21.5" {...seam} />
          </>
        ),
        front: (
          <>
            <Bead x={25.5} y={17} r={1.6} closed={resting} />
            <Bead x={34.5} y={17} r={1.6} closed={resting} />
          </>
        ),
      }
    case 'seahorse':
      return {
        back: <Fin className="aq-dorsal" d="M26 14 C 20 16, 19 22, 22 26 C 24 22, 25 18, 28 16 Z" rays="M26 16 L21 19 M25.5 19 L21 23" fill={fin} />,
        body: (
          <>
            <path d="M30 6 C 40 4, 44 12, 38 16 C 34 19, 32 22, 34 27 C 36 33, 30 38, 25 35 C 21 32, 24 28, 27 30 C 29 31, 30 29, 28 26 C 24 20, 24 12, 30 6 Z" fill={body} />
            <path d="M37 9 L48 8 L46 12 L38 12 Z" fill={body} />
            <path d="M30.5 7 l-1.6 -3 M34 5.6 l0 -3 M37.5 6 l1.6 -2.6" stroke={fin} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M31 14 h4 M30 18 h4.4 M30.5 22 h4 M32 26 h3.6" stroke={shade(body, 0.3)} strokeWidth="0.7" strokeLinecap="round" opacity="0.8" />
            <path d="M31 8.5 C 38.5 7, 41 12.5, 36.5 15.5 C 32.5 18.5, 30.5 22, 32 27" {...seam} />
          </>
        ),
        front: <Bead x={37} y={10} r={1.8} closed={resting} />,
      }
    case 'lanternfish':
      return {
        back: (
          <>
            <Fin className="aq-tail" d="M14 20 L4 12 Q7 20 4 28 Z" rays="M13 20 L6 14 M13 20 L6 26" fill={fin} />
            <Fin className="aq-dorsal" d="M24 13 C 26 8, 32 8, 34 13 Z" fill={fin} />
            {/* the tiny glowing light on its stalk */}
            <path d="M42 13 C 44 6, 50 4, 53 6" stroke={fin} strokeWidth="1" fill="none" strokeLinecap="round" className="aq-fin aq-lure" />
          </>
        ),
        body: (
          <>
            <path d="M14 20 C 18 11, 38 9, 48 16 C 50 18, 50 22, 48 24 C 38 31, 18 29, 14 20 Z" fill={body} />
            <path d="M18 20 C 22 15, 38 13, 46 17.5" {...seam} />
          </>
        ),
        front: (
          <>
            {[20, 25, 30, 35, 40].map((x) => (
              <circle key={x} className="aq-photo" cx={x} cy={24 - (x - 20) * 0.05} r="1.1" fill={accent} />
            ))}
            <circle className="aq-lure-light" cx="53.5" cy="6.5" r="2.3" fill={accent} />
            <circle cx="53" cy="6" r="0.8" fill="#ffffff" />
            <Bead x={42} y={17.5} r={2.6} closed={resting} />
          </>
        ),
      }
    case 'ray':
      return {
        back: <path d="M16 21 C 10 22, 4 24, -2 28" stroke={fin} strokeWidth="1.4" fill="none" strokeLinecap="round" className="aq-fin aq-tail" />,
        body: (
          <>
            <g className="aq-wings">
              <path d="M16 21 C 22 8, 30 1, 36 2 C 34 8, 40 14, 50 20 C 40 26, 34 32, 36 38 C 30 39, 22 32, 16 21 Z" fill={body} />
            </g>
            <path d="M22 17 C 28 10, 32 7, 34 6 M22 25 C 28 31, 32 33, 34 34" stroke={accent} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.8" />
            {[
              [29, 15],
              [31, 25],
              [26, 20],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill={accent} />
            ))}
            <path d="M19.5 21 C 25 11, 31 5, 34 5 M19.5 21 C 25 31, 31 35, 34 35" {...seam} />
          </>
        ),
        front: (
          <>
            <Bead x={41} y={18} r={1.5} closed={resting} />
            <Bead x={41} y={22.5} r={1.5} closed={resting} />
          </>
        ),
      }
  }
}

export function FishArt({
  kind,
  body,
  fin,
  accent,
  golden = false,
  resting = false,
  felt,
}: {
  kind: FishKind
  body: string
  fin: string
  accent: string
  golden?: boolean
  /** a day fish resting in the evening: its eyes closed */
  resting?: boolean
  /** the id of the page's felt filter */
  felt?: string
}) {
  const art = artOf(kind, body, fin, accent, resting)
  return (
    <svg className="aq-svg" viewBox="-4 -4 68 48" aria-hidden="true">
      {art.back}
      <g filter={felt ? `url(#${felt})` : undefined}>{art.body}</g>
      {art.front}
      {golden && (
        <g className="aq-glints" fill="#fffbe6">
          <path className="aq-glint" d="M22 9 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 l2.6 -1 Z" />
          <path className="aq-glint aq-glint-2" d="M44 28 l0.8 2 l2 0.8 l-2 0.8 l-0.8 2 l-0.8 -2 l-2 -0.8 l2 -0.8 Z" />
          <path className="aq-glint aq-glint-3" d="M33 4 l0.6 1.6 l1.6 0.6 l-1.6 0.6 l-0.6 1.6 l-0.6 -1.6 l-1.6 -0.6 l1.6 -0.6 Z" />
        </g>
      )}
    </svg>
  )
}

const GLOW_GREENS = ['#9fe3d0', '#b8d9f5', '#d4c4f2', '#a8ecc4']

/** A softly glowing sea plant for a month with a sleep read (T-0224). */
export function NightPlant({ month }: { month: number }) {
  const g = GLOW_GREENS[month % GLOW_GREENS.length]
  const tall = 44 + (month % 3) * 8
  return (
    <svg className="aq-nplant-svg" viewBox={`0 0 26 ${tall}`} style={{ height: `${tall}px` }} aria-hidden="true">
      <path d={`M13 ${tall} C 6 ${tall * 0.72}, 20 ${tall * 0.45}, 11 ${tall * 0.08}`} stroke={g} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d={`M13 ${tall} C 20 ${tall * 0.78}, 8 ${tall * 0.5}, 18 ${tall * 0.22}`} stroke={g} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.85" />
      {[0.15, 0.4, 0.62].map((k) => (
        <circle key={k} cx={k === 0.4 ? 17 : 10} cy={tall * k} r="1.8" fill="#fffbe0" />
      ))}
    </svg>
  )
}
