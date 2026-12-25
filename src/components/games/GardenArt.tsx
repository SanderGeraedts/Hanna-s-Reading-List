import type { ReactElement, ReactNode } from 'react'
import type { Code } from '#/lib/walledGarden'
import { THREAD, THREAD_DARK, stitch } from '../PlushFelt'

/**
 * The walled garden's things (Hanna, 5 December 2026), as little felt toys (T-0230 round 2,
 * Hanna 24 Dec 2026): each drawn around 0,0 in about 40 × 40, in muted felt with a running stitch
 * on the bigger pieces. The felt is the page's one `PlushFelt` filter, named by `felt`; the bead
 * eyes sit on top of it, crisp. Without `felt` the drawing is plain (tests, nothing else).
 * Our own drawings.
 */

const STEM = '#7f9c78'
const LEAF = '#a7bb9c'
const PETAL = '#d9aaa6'
const PETAL2 = '#b8a9c9'
const BUTTER = '#d8b96a'
const HEART = '#ead39a'
const STONE = '#c9c2b7'
const STONE_D = '#a39b90'
const WATER = '#9fb1c4'
const TRUNK = '#9c7457'
const CROWN = '#8fae86'
const APPLE = '#c96a6a'
const CREAM = '#f1e9d8'
const CREAM_D = '#d8c7a8'
const BEAK = '#d99a6c'
const BEAD = '#3a2e2a'

/** The lawn's main felt, where the empty-garden line sits (colours test). */
export const LAWN = '#bad4a8'

function Flower({ x = 0, y = 0, s = 1, c = PETAL }: { x?: number; y?: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5} fill={c} transform={`rotate(${a})`} />
      ))}
      <circle r={3} fill={HEART} />
      <circle r={1.9} {...stitch(THREAD_DARK, 0.5, '0.9 0.8', 0.7)} />
    </g>
  )
}

function Tree({ x = 0, y = 0, s = 1, apples = false }: { x?: number; y?: number; s?: number; apples?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2.5} y={2} width={5} height={14} rx={2} fill={TRUNK} />
      <circle cx={0} cy={-4} r={12} fill={CROWN} />
      <circle cx={-7} cy={0} r={7} fill={CROWN} />
      <circle cx={7} cy={0} r={7} fill={CROWN} />
      <path d="M-9 -6 A10 10 0 0 1 9 -9" {...stitch()} />
      {apples && [[-5, -6], [5, -2], [0, 2], [6, -9], [-7, 1]].map(([ax, ay]) => <circle key={`${ax}${ay}`} cx={ax} cy={ay} r={2.1} fill={APPLE} />)}
    </g>
  )
}

/** A bead eye: dark, with a speck of light. */
function Bead({ x, y, r = 1.1 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={BEAD} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#ffffff" opacity={0.85} />
    </g>
  )
}

/** The felt of a thing: everything but its eyes. */
function body(code: Code): ReactNode {
  switch (code) {
    case 'f0':
      return (
        <g transform="rotate(25)">
          <ellipse rx={5} ry={7} fill="#a88466" />
          <ellipse rx={3} ry={4.8} {...stitch(THREAD, 0.6, '1.2 1')} />
        </g>
      )
    case 'f1':
      return (
        <g>
          <path d="M0 14 V-2" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={-6} cy={-4} rx={6} ry={3.5} fill={LEAF} transform="rotate(-25 -6 -4)" />
          <ellipse cx={6} cy={-6} rx={6} ry={3.5} fill={LEAF} transform="rotate(25 6 -6)" />
          <path d="M-10 -2.5 L-2 -5.5 M10 -4.5 L2 -7.5" {...stitch(THREAD, 0.6, '1.2 1')} />
        </g>
      )
    case 'f2':
      return (
        <g>
          <path d="M0 16 V-2" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={-5} cy={6} rx={5} ry={2.6} fill={LEAF} transform="rotate(-25 -5 6)" />
          <path d="M-6 -2 Q0 -18 6 -2 Q0 2 -6 -2 Z" fill={PETAL} />
          <path d="M-3.6 -2.4 Q0 -12 3.6 -2.4" {...stitch(THREAD, 0.6, '1.2 1')} />
        </g>
      )
    case 'f3':
      return (
        <g>
          <path d="M0 18 V0" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={5} cy={9} rx={5} ry={2.6} fill={LEAF} transform="rotate(25 5 9)" />
          <Flower y={-4} s={1.3} />
        </g>
      )
    case 'f4':
      return (
        <g>
          <path d="M-8 18 L0 2 L8 18 Z" fill={LEAF} />
          <path d="M-5 10 H5" stroke={PETAL2} strokeWidth={4} />
          <path d="M-5.5 16 L0 5.5 L5.5 16" {...stitch(THREAD, 0.6, '1.2 1')} />
          <Flower x={-7} y={-4} s={0.9} />
          <Flower x={7} y={-4} s={0.9} c={PETAL2} />
          <Flower x={0} y={-10} s={1} c={BUTTER} />
        </g>
      )
    case 'f5':
      return (
        <g>
          <path d="M-16 20 V-2 A16 16 0 0 1 16 -2 V20" fill="none" stroke={STEM} strokeWidth={4} />
          {[[-16, 8], [-16, -4], [-11, -14], [0, -18], [11, -14], [16, -4], [16, 8]].map(([fx, fy], i) => (
            <Flower key={i} x={fx} y={fy} s={0.6} c={i % 2 ? PETAL2 : PETAL} />
          ))}
        </g>
      )
    case 's0':
      return (
        <g>
          <ellipse rx={9} ry={6} fill={STONE} stroke={STONE_D} strokeWidth={1} />
          <ellipse rx={6.4} ry={3.8} {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
        </g>
      )
    case 's1':
      return (
        <g>
          <ellipse rx={14} ry={7} fill={STONE} stroke={STONE_D} strokeWidth={1.5} />
          <ellipse rx={11} ry={4.6} {...stitch(THREAD_DARK, 0.6, '1.4 1.1', 0.6)} />
        </g>
      )
    case 's2':
      return (
        <g>
          {[[-9, 8], [2, 0], [11, -9]].map(([sx, sy]) => (
            <g key={sx}>
              <ellipse cx={sx} cy={sy} rx={8} ry={4} fill={STONE} stroke={STONE_D} />
              <ellipse cx={sx} cy={sy} rx={5.6} ry={2.2} {...stitch(THREAD_DARK, 0.5, '1.1 0.9', 0.6)} />
            </g>
          ))}
        </g>
      )
    case 's3':
      return (
        <g>
          <rect x={-3.5} y={-2} width={7} height={16} fill={STONE} />
          <rect x={-8} y={13} width={16} height={4} rx={2} fill={STONE_D} />
          <path d="M-15 -6 H15 Q12 4 0 4 Q-12 4 -15 -6 Z" fill={STONE} stroke={STONE_D} />
          <path d="M-11 -2.5 Q0 3 11 -2.5" {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
          <ellipse cx={0} cy={-6} rx={13} ry={2.6} fill={WATER} />
        </g>
      )
    case 's4':
      return (
        <g>
          <path d="M-18 8 H18 Q16 18 0 18 Q-16 18 -18 8 Z" fill={STONE} stroke={STONE_D} />
          <path d="M-14 12 Q0 17 14 12" {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
          <ellipse cx={0} cy={8} rx={17} ry={3} fill={WATER} />
          <rect x={-2.5} y={-8} width={5} height={16} fill={STONE} />
          <path d="M-9 -10 H9 Q7 -4 0 -4 Q-7 -4 -9 -10 Z" fill={STONE} stroke={STONE_D} />
          <path d="M0 -12 Q-6 -20 -10 -10 M0 -12 Q6 -20 10 -10" fill="none" stroke={WATER} strokeWidth={2} strokeLinecap="round" />
        </g>
      )
    case 't0':
      return (
        <g>
          <ellipse cy={3} rx={6} ry={7} fill="#c49a72" />
          <path d="M-7 -2 Q0 -10 7 -2 Z" fill="#86664c" />
          <path d="M0 -6 V-10" stroke="#86664c" strokeWidth={2} />
          <path d="M-5.5 -2.6 Q0 -0.6 5.5 -2.6" {...stitch(THREAD, 0.6, '1.2 1')} />
        </g>
      )
    case 't1':
      return (
        <g>
          <path d="M0 16 V-6" stroke={TRUNK} strokeWidth={2.5} strokeLinecap="round" />
          <ellipse cx={-6} cy={-6} rx={6} ry={3.5} fill={CROWN} transform="rotate(-30 -6 -6)" />
          <ellipse cx={6} cy={-9} rx={6} ry={3.5} fill={CROWN} transform="rotate(30 6 -9)" />
          <ellipse cx={0} cy={-13} rx={3.5} ry={6} fill={CROWN} />
          <path d="M0 -8 V-17" {...stitch(THREAD, 0.6, '1.2 1')} />
        </g>
      )
    case 't2':
      return <Tree s={0.85} />
    case 't3':
      return <Tree apples />
    case 't4':
      return (
        <g>
          <Tree x={-9} y={-2} s={0.8} apples />
          <Tree x={10} y={2} s={0.8} apples />
          <path d="M-20 17 H20 M-17 12 V20 M-5 12 V20 M7 12 V20 M19 12 V20" stroke="#cdb08e" strokeWidth={2} />
        </g>
      )
    case 'e0':
      return (
        <g>
          <ellipse rx={7} ry={9} fill={CREAM} stroke={CREAM_D} strokeWidth={1.2} />
          <ellipse rx={4.6} ry={6.4} {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.55)} />
        </g>
      )
    case 'e1':
      return (
        <g>
          <circle cy={3} r={9} fill={BUTTER} />
          <circle cy={-7} r={6} fill={BUTTER} />
          <path d="M5 -7 L9 -6 L5 -5 Z" fill={BEAK} />
          <path d="M-6 3 A6.4 6.4 0 0 0 6 3" {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
        </g>
      )
    case 'e2':
      return (
        <g>
          <path d="M-12 0 Q-18 -6 -14 -10" stroke={CREAM_D} strokeWidth={3} fill="none" />
          <path d="M-3 13 V18 M3 13 V18" stroke={BEAK} strokeWidth={2} />
          <ellipse cy={4} rx={13} ry={10} fill={CREAM} stroke={CREAM_D} />
          <circle cx={9} cy={-6} r={6} fill={CREAM} stroke={CREAM_D} />
          <path d="M7 -12 Q9 -16 11 -12 Q13 -15 13 -10 Z" fill={APPLE} />
          <path d="M15 -6 L19 -5 L15 -4 Z" fill={BEAK} />
          <path d="M-9 2 Q-2 10 8 4" {...stitch(THREAD_DARK, 0.6, '1.2 1', 0.6)} />
        </g>
      )
    case 'b0':
      return (
        <g>
          <ellipse cx={-3} cy={-7} rx={5} ry={4} fill="#e4eef2" opacity={0.95} />
          <ellipse cx={4} cy={-7} rx={5} ry={4} fill="#e4eef2" opacity={0.95} />
          <ellipse rx={9} ry={6} fill={BUTTER} />
          <path d="M-3 -6 V6 M3 -6 V6" stroke="#5a4a42" strokeWidth={2.2} />
        </g>
      )
    case 'b1':
      return (
        <g>
          <path d="M-14 16 H14 V8 Q14 -16 0 -16 Q-14 -16 -14 8 Z" fill="#dcb874" />
          <path d="M-14 8 H14 M-13 0 H13 M-10 -8 H10" {...stitch(THREAD_DARK, 1, '1.6 1.2', 0.7)} />
          <path d="M-4 16 V10 A4 4 0 0 1 4 10 V16 Z" fill="#76583d" />
        </g>
      )
    default:
      return null
  }
}

/** The bead eyes of the animals, on top of the felt. */
function eyes(code: Code): ReactNode {
  if (code === 'e1') return <Bead x={2} y={-8} />
  if (code === 'e2') return <Bead x={10} y={-7} />
  if (code === 'b0') return <Bead x={6.4} y={-1} r={0.9} />
  return null
}

export function GardenThing({ code, felt }: { code: Code; felt?: string }) {
  const b = body(code)
  if (b === null) return null
  return (
    <g>
      <g filter={felt ? `url(#${felt})` : undefined}>{b}</g>
      {eyes(code)}
    </g>
  )
}

/**
 * The garden picture's backdrop: a brick wall all round, a lawn, a little gate. viewBox 0 0 400
 * 260. Stitched felt (T-0230 round 2): the wall and lawn are big flat felt with fibres (a pattern,
 * no filter, like the Night page's hill), the mortar and the lawn's edge running stitches, grass
 * little "V" stitches; only the small gate and the ivy go under the felt filter `felt`.
 */
export function WalledBackdrop({ felt }: { felt?: string }) {
  const bricks: ReactElement[] = []
  for (let y = 10; y < 260; y += 10) bricks.push(<path key={`h${y}`} d={`M0 ${y} H400`} />)
  for (let y = 0; y < 260; y += 10) {
    const off = (y / 10) % 2 ? 10 : 0
    for (let x = off; x < 400; x += 20) if (x > 0) bricks.push(<path key={`v${y}-${x}`} d={`M${x} ${y + 1.5} V${y + 8.5}`} />)
  }
  const fibre = felt ? `${felt}-fibre` : 'wg-fibre'
  return (
    <g>
      <defs>
        <pattern id={fibre} width={7} height={7} patternUnits="userSpaceOnUse">
          <path d="M1 2 l1.2 -0.7" stroke="#fbf5ea" strokeOpacity={0.22} strokeWidth={0.6} strokeLinecap="round" />
          <path d="M4 5.6 l1.3 0.5" stroke="#3a2a22" strokeOpacity={0.12} strokeWidth={0.6} strokeLinecap="round" />
        </pattern>
      </defs>
      <rect width={400} height={260} fill="#d4a296" />
      <g {...stitch(THREAD, 0.8, '2.2 1.8', 0.5)}>{bricks}</g>
      <rect x={18} y={18} width={364} height={224} rx={12} fill="#9fb98f" />
      <rect x={22} y={22} width={356} height={216} rx={10} fill="#c6dcb6" />
      <path d="M22 70 Q120 54 210 72 T378 66 V238 H22 Z" fill={LAWN} />
      <rect width={400} height={260} fill={`url(#${fibre})`} />
      <rect x={27} y={27} width={346} height={206} rx={7} {...stitch(THREAD, 0.9, '3 2.4', 0.6)} />
      <path d="M22 76 Q120 60 210 78 T378 72" {...stitch('#eef3e4', 0.8, '2.6 2', 0.5)} />
      <g stroke="#7f9c78" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} fill="none">
        {[[60, 100], [96, 196], [150, 130], [236, 210], [282, 118], [330, 180], [352, 96], [120, 226], [196, 104], [262, 160]].map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y} l-1.5 -3.2 M${x} ${y} l1.5 -3.2`} />
        ))}
      </g>
      <g filter={felt ? `url(#${felt})` : undefined}>
        <rect x={180} y={232} width={40} height={28} rx={2} fill="#bf9f7c" />
        <path d="M180 240 H220 M180 250 H220" stroke="#9c7c5a" strokeWidth={1.6} />
        <path d="M190 233 V260 M200 233 V260 M210 233 V260" {...stitch(THREAD, 0.8, '1.8 1.4', 0.75)} />
      </g>
      {/* ivy on the wall */}
      <g filter={felt ? `url(#${felt})` : undefined} fill={LEAF}>
        {[40, 120, 300, 350].map((x) => (
          <g key={x}>
            <circle cx={x} cy={14} r={5} />
            <circle cx={x + 7} cy={18} r={4} />
            <circle cx={x - 6} cy={20} r={4} />
          </g>
        ))}
      </g>
    </g>
  )
}

/** Where a placed thing sits on the picture: x, y in % of the lawn. */
export const lawnPoint = (x: number, y: number) => ({ px: 40 + x * 3.2, py: 50 + y * 1.7 })
export const fromLawn = (px: number, py: number) => ({ x: (px - 40) / 3.2, y: (py - 50) / 1.7 })
