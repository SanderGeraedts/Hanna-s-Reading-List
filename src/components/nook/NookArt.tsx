import type { ReactNode } from 'react'
import type { Season } from '#/lib/garden/seasons'
import { PIECES, PIECES_PER_SPOT, SPOTS, spotOf } from '#/lib/nook'
import type { Corner, NookLook } from '#/lib/nook'
import { THREAD, THREAD_DARK, stitch } from '../PlushFelt'

/**
 * The Reading nook's felt corner (T-0254): one SVG (viewBox 400 × 300) with a back wall, a wooden
 * floor, a window on the left and 12 fixed spots, each drawn in its own small box so the same
 * piece can also be drawn alone on a card. The felt filter is the page's one (PlushFelt), on one
 * group holding the furniture and every piece, so a phone runs it once per picture.
 */

type Box = readonly [number, number, number, number]

interface SpotArt {
  /** where the piece's (0, 0) sits in the corner */
  at: readonly [number, number]
  /** the piece's own box around (0, 0), for a card */
  box: Box
  /** the faint dashed outline while the spot is empty */
  outline: ReactNode
  /** the hit area for a tap, in the piece's own coordinates */
  hit: ReactNode
  draw: (variant: number, evening: boolean) => ReactNode
}

const C = {
  rose: '#d98c8c',
  blush: '#f0b9b0',
  sage: '#9cb58f',
  moss: '#6f9a6a',
  mustard: '#e0b44c',
  teal: '#5f9ea0',
  plum: '#8e6c9e',
  lilac: '#b9a3cf',
  cream: '#f3e6cf',
  wood: '#9a6a45',
  dark: '#6b4a33',
  navy: '#3f5277',
  coral: '#e58f6b',
  grey: '#8d8b96',
  sky: '#a9cde3',
  gold: '#d4a64a',
}

const dash = { fill: 'none', stroke: '#7d6450', strokeWidth: 1.2, strokeDasharray: '3 3', opacity: 0.45 } as const
const hitRect = (x: number, y: number, w: number, h: number) => <rect className="nook-hit-shape" x={x} y={y} width={w} height={h} rx={6} />

const legs = (w: number, y: number, h: number, colour = C.dark) => (
  <>
    <rect x={-w} y={y} width={5} height={h} rx={2} fill={colour} />
    <rect x={w - 5} y={y} width={5} height={h} rx={2} fill={colour} />
  </>
)

const heart = (s: number) => `M0,${s * 0.9} C${-s * 1.6},${-s * 0.1} ${-s * 0.7},${-s * 1.2} 0,${-s * 0.35} C${s * 0.7},${-s * 1.2} ${s * 1.6},${-s * 0.1} 0,${s * 0.9} Z`
const star = (r: number, cx = 0, cy = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`
  }).join(' ')

export const SPOT_ART: readonly SpotArt[] = [
  // 1 Chair
  {
    at: [250, 250],
    box: [-64, -126, 128, 132],
    outline: (
      <g {...dash}>
        <rect x={-44} y={-105} width={88} height={66} rx={16} />
        <rect x={-50} y={-44} width={100} height={28} rx={8} />
      </g>
    ),
    hit: hitRect(-58, -112, 116, 112),
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            <path d="M-54,-4 Q0,10 54,-4" fill="none" stroke={C.dark} strokeWidth={5} strokeLinecap="round" />
            {legs(40, -36, 32)}
            <rect x={-38} y={-108} width={76} height={64} rx={10} fill={C.wood} />
            <rect x={-30} y={-100} width={60} height={50} rx={8} fill={C.blush} />
            <rect x={-30} y={-100} width={60} height={50} rx={8} {...stitch(THREAD_DARK)} />
            <rect x={-46} y={-52} width={92} height={18} rx={6} fill={C.rose} />
          </g>
        )
      if (v === 1)
        return (
          <g>
            {legs(38, -22, 20)}
            <rect x={-46} y={-112} width={92} height={80} rx={24} fill={C.teal} />
            <rect x={-58} y={-82} width={22} height={58} rx={9} fill="#4f8b8d" />
            <rect x={36} y={-82} width={22} height={58} rx={9} fill="#4f8b8d" />
            <rect x={-40} y={-46} width={80} height={26} rx={8} fill="#77b4b6" />
            <path d="M-32,-100 Q0,-110 32,-100" {...stitch()} />
          </g>
        )
      if (v === 2)
        return (
          <g>
            <path d="M-56,0 C-62,-42 -30,-78 0,-78 C30,-78 62,-42 56,0 Z" fill={C.mustard} />
            <ellipse cx={0} cy={-34} rx={30} ry={11} fill="#c99a35" opacity={0.55} />
            <path d="M-44,-8 C-46,-38 -22,-66 0,-68" {...stitch()} />
          </g>
        )
      if (v === 3)
        return (
          <g>
            {legs(46, -18, 16)}
            <rect x={-58} y={-90} width={116} height={52} rx={16} fill={C.plum} />
            <rect x={-64} y={-62} width={20} height={46} rx={8} fill="#7a5a8a" />
            <rect x={44} y={-62} width={20} height={46} rx={8} fill="#7a5a8a" />
            <rect x={-46} y={-44} width={92} height={24} rx={7} fill={C.lilac} />
            <line x1={0} y1={-44} x2={0} y2={-20} stroke="#7a5a8a" strokeWidth={1.2} />
          </g>
        )
      return (
        <g>
          <line x1={0} y1={-250} x2={0} y2={-124} stroke="#6b5a4a" strokeWidth={2} strokeDasharray="3 2" />
          <ellipse cx={0} cy={-66} rx={50} ry={60} fill="#c9a36b" />
          <ellipse cx={0} cy={-60} rx={38} ry={46} fill={C.cream} />
          <path d="M-46,-90 Q0,-70 46,-90 M-50,-60 Q0,-40 50,-60 M-46,-30 Q0,-12 46,-30" fill="none" stroke="#a9834e" strokeWidth={1.2} opacity={0.7} />
        </g>
      )
    },
  },
  // 2 Cushion
  {
    at: [250, 198],
    box: [-28, -32, 56, 38],
    outline: <rect x={-22} y={-26} width={44} height={28} rx={9} {...dash} />,
    hit: hitRect(-24, -28, 48, 32),
    draw: (v) => {
      if (v === 0)
        return (
          <g transform="translate(0,-12)">
            <path d={heart(17)} fill="#e07a8a" />
            <path d={heart(13)} {...stitch()} />
          </g>
        )
      if (v === 1)
        return (
          <g>
            <rect x={-22} y={-26} width={44} height={28} rx={9} fill={C.sage} />
            {[-12, 0, 12].map((x) => (
              <rect key={x} x={x - 2.5} y={-26} width={5} height={28} fill={C.cream} opacity={0.85} />
            ))}
          </g>
        )
      if (v === 2)
        return (
          <g>
            <path d="M-20,2 L-20,-22 L-14,-30 L-8,-24 L8,-24 L14,-30 L20,-22 L20,2 Z" fill={C.grey} />
            <circle cx={-7} cy={-13} r={2} fill="#2f2a2a" />
            <circle cx={7} cy={-13} r={2} fill="#2f2a2a" />
            <path d="M-3,-7 L0,-4 L3,-7" fill="none" stroke={C.blush} strokeWidth={1.4} />
          </g>
        )
      if (v === 3)
        return (
          <g>
            <rect x={-22} y={-26} width={44} height={28} rx={9} fill={C.coral} />
            <path d="M-8,-24 l4,5 l-4,5 l4,5 l-4,5 M8,-24 l-4,5 l4,5 l-4,5 l4,5" fill="none" stroke="#f6c3a6" strokeWidth={1.6} />
          </g>
        )
      return (
        <g transform="translate(0,-13)">
          <polygon points={star(17)} fill={C.mustard} />
          <polygon points={star(12)} {...stitch(THREAD_DARK)} />
        </g>
      )
    },
  },
  // 3 Blanket (over the chair's right arm)
  {
    at: [294, 206],
    box: [-24, -32, 48, 68],
    outline: <path d="M-16,-26 L16,-26 L19,30 L-13,32 Z" {...dash} />,
    hit: hitRect(-20, -30, 40, 64),
    draw: (v) => {
      const shape = 'M-16,-26 L16,-26 L19,24 Q14,32 8,26 Q2,34 -4,27 Q-9,34 -13,30 Z'
      const clip = `nook-blanket-${v}`
      const fills: Record<number, ReactNode> = {
        0: (
          <>
            <rect x={-20} y={-30} width={20} height={32} fill={C.rose} />
            <rect x={0} y={-30} width={22} height={32} fill={C.sage} />
            <rect x={-20} y={2} width={20} height={34} fill={C.mustard} />
            <rect x={0} y={2} width={22} height={34} fill={C.sky} />
          </>
        ),
        1: (
          <>
            <rect x={-20} y={-30} width={42} height={66} fill={C.cream} />
            {[-18, -6, 6, 18].map((y) => (
              <path key={y} d={`M-14,${y} q4,-5 8,0 q4,-5 8,0 q4,-5 8,0 q4,-5 8,0`} fill="none" stroke="#d9c7a6" strokeWidth={1.6} />
            ))}
          </>
        ),
        2: (
          <>
            <rect x={-20} y={-30} width={42} height={66} fill="#c0504d" />
            {[-8, 4].map((x) => (
              <rect key={x} x={x} y={-30} width={4} height={66} fill="#2f4f3f" opacity={0.7} />
            ))}
            {[-14, 6].map((y) => (
              <rect key={y} x={-20} y={y} width={42} height={4} fill="#2f4f3f" opacity={0.7} />
            ))}
          </>
        ),
        3: <rect x={-20} y={-30} width={42} height={66} fill={C.lilac} />,
        4: (
          <>
            <rect x={-20} y={-30} width={42} height={66} fill={C.navy} />
            {[
              [-8, -16],
              [6, -8],
              [-4, 6],
              [10, 14],
              [-10, 22],
            ].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} fill={C.mustard} />
            ))}
          </>
        ),
      }
      return (
        <g>
          <clipPath id={clip}>
            <path d={shape} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>{fills[v]}</g>
          <path d="M-12,-22 L12,-22" {...stitch()} />
        </g>
      )
    },
  },
  // 4 Rug
  {
    at: [250, 268],
    box: [-100, -28, 200, 56],
    outline: <ellipse cx={0} cy={0} rx={90} ry={21} {...dash} />,
    hit: <ellipse className="nook-hit-shape" cx={0} cy={4} rx={96} ry={24} />,
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            <ellipse rx={92} ry={22} fill={C.rose} />
            <ellipse rx={68} ry={15} fill={C.blush} />
            <ellipse rx={42} ry={9} fill={C.sage} />
            <ellipse rx={80} ry={18} {...stitch()} />
          </g>
        )
      if (v === 1)
        return (
          <path
            d="M-80,0 q-10,-10 0,-16 q8,-10 24,-8 q14,-8 30,-4 q16,-6 30,-2 q16,-6 30,0 q20,0 20,14 q8,10 -4,16 q-6,10 -24,8 q-14,8 -30,4 q-16,6 -30,2 q-16,6 -28,-2 q-20,2 -18,-12 Z"
            fill="#f7f0e3"
          />
        )
      if (v === 2)
        return (
          <g>
            <rect x={-92} y={-16} width={184} height={32} rx={4} fill={C.teal} />
            {[-8, 0, 8].map((y) => (
              <rect key={y} x={-92} y={y - 1.5} width={184} height={3} fill={C.cream} opacity={0.8} />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <line key={i} x1={-96} y1={-14 + i * 3.5} x2={-92} y2={-14 + i * 3.5} stroke={C.cream} strokeWidth={1} />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <line key={`r${i}`} x1={92} y1={-14 + i * 3.5} x2={96} y2={-14 + i * 3.5} stroke={C.cream} strokeWidth={1} />
            ))}
          </g>
        )
      if (v === 3)
        return (
          <g>
            <ellipse rx={92} ry={22} fill={C.sage} />
            {[-50, -15, 22, 56].map((x, i) => (
              <g key={x} transform={`translate(${x},${i % 2 ? 5 : -5})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx={0} cy={-4} rx={3} ry={4.5} fill={i % 2 ? C.blush : C.mustard} transform={`rotate(${a})`} />
                ))}
                <circle r={2.4} fill={C.cream} />
              </g>
            ))}
          </g>
        )
      return (
        <g>
          <ellipse rx={92} ry={22} fill="#b9895a" />
          {[80, 64, 48, 32, 16].map((r, i) => (
            <ellipse key={r} rx={r} ry={r * 0.24} fill="none" stroke={i % 2 ? C.mustard : '#8a5f3a'} strokeWidth={3} />
          ))}
        </g>
      )
    },
  },
  // 5 Lamp
  {
    at: [160, 252],
    box: [-34, -150, 68, 156],
    outline: (
      <g {...dash}>
        <path d="M-18,-110 L18,-110 L12,-138 L-12,-138 Z" />
        <line x1={0} y1={-110} x2={0} y2={0} />
      </g>
    ),
    hit: hitRect(-26, -146, 52, 150),
    draw: (v, evening) => {
      const lit = evening ? '#ffe7a8' : undefined
      if (v === 0)
        return (
          <g>
            <ellipse cx={0} cy={-2} rx={14} ry={4} fill="#5a4636" />
            <rect x={-1.5} y={-112} width={3} height={110} fill="#5a4636" />
            <path d="M-19,-110 L19,-110 L12,-140 L-12,-140 Z" fill={lit ?? '#f3d9a4'} />
            <path d="M-16,-114 L16,-114" {...stitch(THREAD_DARK)} />
          </g>
        )
      if (v === 1)
        return (
          <g>
            <rect x={-6} y={-46} width={12} height={46} rx={5} fill={C.cream} />
            <path d="M-28,-44 Q-28,-76 0,-76 Q28,-76 28,-44 Z" fill={lit ?? '#d1534e'} />
            {[
              [-14, -56],
              [4, -66],
              [14, -52],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={3.5} fill={THREAD} />
            ))}
          </g>
        )
      if (v === 2)
        return (
          <g>
            <ellipse cx={-10} cy={-2} rx={14} ry={4} fill="#8a6a2a" />
            <path d="M-10,-2 L-10,-110 Q-10,-138 18,-134" fill="none" stroke={C.gold} strokeWidth={3} />
            <path d="M6,-124 Q18,-146 32,-124 Z" fill={lit ?? C.gold} />
          </g>
        )
      if (v === 3)
        return (
          <g>
            <rect x={-1.5} y={-96} width={3} height={96} fill="#5a4636" />
            <ellipse cx={0} cy={-2} rx={12} ry={3.5} fill="#5a4636" />
            <ellipse cx={0} cy={-114} rx={22} ry={20} fill={lit ?? '#f7efe0'} />
            {[-12, 0, 12].map((y) => (
              <path key={y} d={`M-20,${-114 + y} Q0,${-110 + y} 20,${-114 + y}`} fill="none" stroke="#d9c7a6" strokeWidth={1} />
            ))}
          </g>
        )
      return (
        <g>
          <ellipse cx={0} cy={-2} rx={14} ry={4} fill="#3e5a46" />
          <rect x={-2} y={-100} width={4} height={98} fill="#3e5a46" />
          <path d="M-26,-100 Q0,-140 26,-100 Z" fill={lit ?? C.teal} />
          <path d="M-26,-100 Q-8,-124 -4,-132 L4,-132 Q8,-124 26,-100" fill="none" stroke="#3e5a46" strokeWidth={1.2} />
          <path d="M-14,-104 L-8,-120 M14,-104 L8,-120" stroke={C.mustard} strokeWidth={4} opacity={evening ? 0.4 : 0.9} />
        </g>
      )
    },
  },
  // 6 Side table: what stands on it (the table itself is part of the room)
  {
    at: [345, 205],
    box: [-20, -30, 40, 32],
    outline: <path d="M-9,0 L-9,-16 L9,-16 L9,0 Z" {...dash} />,
    hit: hitRect(-22, -32, 44, 34),
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            <ellipse cx={0} cy={-1} rx={14} ry={2.5} fill={C.cream} />
            <path d="M-9,-2 L-9,-14 L9,-14 L9,-2 Z" fill={C.sky} />
            <path d="M9,-11 q6,0 6,4 q0,4 -6,4" fill="none" stroke={C.sky} strokeWidth={2} />
            <path d="M-3,-17 q-3,-4 0,-8 M3,-17 q3,-4 0,-8" fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.8} />
          </g>
        )
      if (v === 1)
        return (
          <g>
            <rect x={-9} y={-18} width={18} height={18} rx={3} fill={C.rose} />
            <path d="M9,-14 q7,0 7,5 q0,5 -7,5" fill="none" stroke={C.rose} strokeWidth={2.2} />
            <circle cx={-4} cy={-19} r={3} fill="#fff" />
            <circle cx={3} cy={-20} r={3} fill="#fbe3ec" />
          </g>
        )
      if (v === 2)
        return (
          <g>
            <ellipse cx={0} cy={-10} rx={12} ry={10} fill={C.sage} />
            <path d="M11,-12 Q20,-16 20,-22" fill="none" stroke={C.sage} strokeWidth={3} />
            <path d="M-11,-12 q-6,2 -4,8" fill="none" stroke={C.sage} strokeWidth={2.2} />
            <rect x={-5} y={-22} width={10} height={4} rx={2} fill="#7fa071" />
            <circle cx={0} cy={-24} r={2} fill="#7fa071" />
          </g>
        )
      if (v === 3)
        return (
          <g>
            <rect x={-12} y={-16} width={24} height={16} rx={3} fill={C.navy} />
            <rect x={-13} y={-19} width={26} height={5} rx={2} fill="#5a6f99" />
            <circle cx={0} cy={-8} r={4} fill={C.mustard} />
          </g>
        )
      return (
        <g>
          <rect x={-8} y={-16} width={16} height={16} rx={4} fill="#e9d6b8" opacity={0.95} />
          <rect x={-5} y={-12} width={10} height={10} rx={2} fill={C.cream} />
          <path d="M0,-14 q-3,-4 0,-8 q3,4 0,8 Z" fill="#ffb347" />
        </g>
      )
    },
  },
  // 7 Window sill
  {
    at: [80, 150],
    box: [-24, -32, 48, 36],
    outline: <path d="M-10,0 L-12,-14 L12,-14 L10,0 Z" {...dash} />,
    hit: hitRect(-24, -32, 48, 34),
    draw: (v) => {
      const pot = (colour = C.coral) => <path d="M-9,0 L-11,-12 L11,-12 L9,0 Z" fill={colour} />
      if (v === 0)
        return (
          <g>
            <rect x={-6} y={-30} width={12} height={22} rx={6} fill={C.moss} />
            <rect x={-14} y={-24} width={8} height={10} rx={4} fill={C.moss} />
            <rect x={6} y={-27} width={8} height={10} rx={4} fill={C.moss} />
            <circle cx={0} cy={-31} r={2.4} fill="#f29bb4" />
            {pot()}
          </g>
        )
      if (v === 1)
        return (
          <g>
            {pot(C.cream)}
            {[
              [-8, -16],
              [0, -20],
              [8, -16],
              [-12, -4],
              [-14, 6],
              [12, 2],
              [14, 12],
            ].map(([x, y]) => (
              <ellipse key={`${x}${y}`} cx={x} cy={y} rx={4} ry={2.6} fill={C.moss} transform={`rotate(${x * 3} ${x} ${y})`} />
            ))}
          </g>
        )
      if (v === 2)
        return (
          <g>
            <ellipse cx={0} cy={-8} rx={18} ry={9} fill={C.coral} />
            <path d="M8,-14 L11,-22 L14,-14 M14,-14 L18,-21 L20,-11" fill={C.coral} />
            <circle cx={13} cy={-11} r={7} fill={C.coral} />
            <path d="M10,-11 q2,1.5 4,0 M15,-11 q2,1.5 4,0" fill="none" stroke="#6b3b2a" strokeWidth={0.9} />
            <path d="M-18,-6 Q-24,-2 -16,2" fill="none" stroke={C.coral} strokeWidth={4} strokeLinecap="round" />
          </g>
        )
      if (v === 3)
        return (
          <g>
            <rect x={-11} y={-6} width={22} height={6} rx={2} fill={C.wood} />
            <circle cx={0} cy={-17} r={12} fill="#e6f2f8" opacity={0.9} />
            <path d="M0,-24 L-5,-12 L5,-12 Z" fill={C.moss} />
            {[
              [-6, -22],
              [5, -25],
              [7, -15],
              [-7, -13],
            ].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={1} fill="#fff" />
            ))}
          </g>
        )
      return (
        <g>
          <rect x={-9} y={-22} width={18} height={22} rx={4} fill="#dfeef2" opacity={0.85} />
          <rect x={-10} y={-25} width={20} height={4} rx={1.5} fill={C.wood} />
          {[
            [-4, -4, C.rose],
            [3, -5, C.sky],
            [-1, -10, C.mustard],
            [4, -12, C.sage],
            [-4, -15, C.lilac],
          ].map(([x, y, f]) => (
            <circle key={`${x}${y}`} cx={x as number} cy={y as number} r={3} fill={f as string} />
          ))}
        </g>
      )
    },
  },
  // 8 Wall picture
  {
    at: [208, 78],
    box: [-28, -23, 56, 46],
    outline: <rect x={-24} y={-19} width={48} height={38} rx={2} {...dash} />,
    hit: hitRect(-26, -21, 52, 42),
    draw: (v) => {
      const frames = [C.wood, C.gold, C.cream, C.dark, C.sage]
      const art: ReactNode[] = [
        <>
          <rect x={-19} y={-14} width={38} height={28} fill={C.sky} />
          <path d="M-19,4 q5,-4 10,0 q5,-4 10,0 q5,-4 10,0 q5,-4 9,0 L19,14 L-19,14 Z" fill={C.teal} />
          <circle cx={10} cy={-6} r={4} fill={C.mustard} />
        </>,
        <>
          <rect x={-19} y={-14} width={38} height={28} fill="#efe1c0" />
          <path d="M-12,8 Q-4,-6 4,2 T14,-8" fill="none" stroke={C.rose} strokeWidth={1.2} strokeDasharray="2 2" />
          <path d="M11,-11 l6,6 M17,-11 l-6,6" stroke={C.dark} strokeWidth={1.4} />
        </>,
        <>
          <rect x={-19} y={-14} width={38} height={28} fill={C.blush} />
          <path d="M-9,10 L-9,-4 L-6,-11 L-2,-6 L2,-6 L6,-11 L9,-4 L9,10 Z" fill={C.grey} />
          <circle cx={-3.5} cy={-1} r={1.3} fill="#2f2a2a" />
          <circle cx={3.5} cy={-1} r={1.3} fill="#2f2a2a" />
        </>,
        <>
          <rect x={-19} y={-14} width={38} height={28} fill="#dbe9f1" />
          <path d="M-19,14 L-6,-6 L2,6 L9,-2 L19,14 Z" fill={C.navy} />
          <path d="M-6,-6 L-9,-1 L-3,-1 Z" fill="#fff" />
        </>,
        <>
          <rect x={-19} y={-14} width={38} height={28} fill={C.cream} />
          <path d="M0,12 L0,-2" stroke={C.moss} strokeWidth={1.4} />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-7} rx={2.6} ry={4} fill={C.rose} transform={`rotate(${a} 0 -3)`} />
          ))}
          <ellipse cx={-4} cy={6} rx={3.5} ry={1.6} fill={C.moss} transform="rotate(-30 -4 6)" />
        </>,
      ]
      return (
        <g>
          <rect x={-24} y={-19} width={48} height={38} rx={2} fill={frames[v]} />
          {art[v]}
        </g>
      )
    },
  },
  // 9 Wall hanging
  {
    at: [150, 62],
    box: [-34, -26, 68, 52],
    outline: <circle r={17} {...dash} />,
    hit: hitRect(-30, -24, 60, 48),
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            <path d="M-16,-6 L0,-22 L16,-6 L13,-6 L13,14 L-13,14 L-13,-6 Z" fill={C.wood} />
            <circle cx={0} cy={2} r={7.5} fill={C.cream} />
            <path d="M0,2 L0,-3 M0,2 L4,4" stroke={C.dark} strokeWidth={1.2} />
            <line x1={0} y1={14} x2={0} y2={24} stroke={C.gold} strokeWidth={1.2} />
            <circle cx={0} cy={25} r={2.6} fill={C.gold} />
          </g>
        )
      if (v === 1)
        return (
          <g>
            <path d="M-32,-12 Q0,6 32,-12" fill="none" stroke={C.dark} strokeWidth={1} />
            {[-24, -12, 0, 12, 24].map((x, i) => {
              const y = -12 + 18 * (1 - ((x / 32) * (x / 32))) * 0.5
              return <path key={x} d={`M${x - 5},${y} L${x + 5},${y} L${x},${y + 11} Z`} fill={[C.rose, C.mustard, C.sage, C.sky, C.lilac][i]} />
            })}
          </g>
        )
      if (v === 2)
        return (
          <g>
            <line x1={-18} y1={-16} x2={18} y2={-16} stroke={C.wood} strokeWidth={3} strokeLinecap="round" />
            <path d="M-14,-15 L14,-15 L14,6 L0,16 L-14,6 Z" fill={C.cream} />
            <path d="M-14,-6 L14,-6 M-14,0 L14,0" stroke={C.coral} strokeWidth={2} />
            {[-10, -5, 0, 5, 10].map((x) => (
              <line key={x} x1={x} y1={8 - Math.abs(x) * 0.6} x2={x} y2={22 - Math.abs(x) * 0.6} stroke={C.cream} strokeWidth={1.4} />
            ))}
          </g>
        )
      if (v === 3)
        return (
          <g>
            <circle r={17} fill={C.gold} />
            <circle r={13} fill="#cfe3ec" />
            <path d="M-7,-5 L-2,-10 M-5,0 L3,-8" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )
      return (
        <g>
          {[-8, -3, 2, 7].map((x) => (
            <line key={x} x1={x * 0.4} y1={10} x2={x} y2={-14} stroke={C.moss} strokeWidth={1.2} />
          ))}
          {[
            [-8, -16, C.lilac],
            [-3, -20, C.mustard],
            [2, -18, C.rose],
            [7, -15, C.cream],
          ].map(([x, y, f]) => (
            <circle key={`${x}`} cx={x as number} cy={y as number} r={3.4} fill={f as string} />
          ))}
          <path d="M-4,8 L4,8 L6,13 L0,10 L-6,13 Z" fill={C.blush} />
        </g>
      )
    },
  },
  // 10 Wall shelf: what stands on it (the board is part of the room)
  {
    at: [322, 100],
    box: [-48, -32, 96, 34],
    outline: <rect x={-38} y={-20} width={76} height={20} rx={3} {...dash} />,
    hit: hitRect(-46, -30, 92, 34),
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            {[C.rose, C.teal, C.mustard, C.plum, C.sage, C.coral, C.navy].map((f, i) => (
              <rect key={f} x={-36 + i * 9} y={-(18 + ((i * 5) % 9))} width={8} height={18 + ((i * 5) % 9)} rx={1} fill={f} />
            ))}
            <rect x={28} y={-16} width={6} height={18} rx={1} fill={C.lilac} transform="rotate(-18 28 2)" />
          </g>
        )
      if (v === 1)
        return (
          <g>
            {[-22, 18].map((x) => (
              <g key={x} transform={`translate(${x},0)`}>
                <path d="M-8,0 L-9,-10 L9,-10 L8,0 Z" fill={C.coral} />
                <ellipse cx={-5} cy={-15} rx={5} ry={3} fill={C.moss} transform="rotate(-30 -5 -15)" />
                <ellipse cx={5} cy={-16} rx={5} ry={3} fill={C.moss} transform="rotate(30 5 -16)" />
                <ellipse cx={0} cy={-20} rx={3} ry={5} fill={C.moss} />
              </g>
            ))}
          </g>
        )
      if (v === 2)
        return (
          <g>
            {[-24, 0, 24].map((x, i) => (
              <g key={x} transform={`translate(${x},0)`}>
                <ellipse cx={0} cy={-1} rx={9} ry={2} fill={C.cream} />
                <path d="M-6,-2 L-7,-11 L7,-11 L6,-2 Z" fill={[C.rose, C.sky, C.mustard][i]} />
                <path d="M7,-9 q4,0 4,3 q0,3 -4,3" fill="none" stroke={[C.rose, C.sky, C.mustard][i]} strokeWidth={1.6} />
              </g>
            ))}
          </g>
        )
      if (v === 3)
        return (
          <g>
            {[
              [-20, 18],
              [0, 24],
              [20, 14],
            ].map(([x, h]) => (
              <g key={x}>
                <rect x={x - 4} y={-h} width={8} height={h} rx={2} fill={C.cream} />
                <path d={`M${x},${-h - 2} q-2.5,-3.5 0,-7 q2.5,3.5 0,7 Z`} fill="#ffb347" />
              </g>
            ))}
          </g>
        )
      return (
        <g>
          <rect x={-30} y={-24} width={22} height={24} rx={1} fill={C.gold} />
          <rect x={-27} y={-21} width={16} height={18} fill={C.sky} />
          <circle cx={-19} cy={-14} r={3.5} fill={C.blush} />
          <rect x={4} y={-18} width={26} height={18} rx={1} fill={C.wood} />
          <rect x={7} y={-15} width={20} height={12} fill={C.sage} />
          <path d="M7,-3 L14,-10 L20,-5 L27,-11 L27,-3 Z" fill={C.moss} />
        </g>
      )
    },
  },
  // 11 Floor by the chair
  {
    at: [186, 284],
    box: [-28, -32, 56, 36],
    outline: <rect x={-16} y={-18} width={32} height={18} rx={4} {...dash} />,
    hit: hitRect(-26, -30, 52, 32),
    draw: (v) => {
      if (v === 0)
        return (
          <g>
            {[C.teal, C.rose, C.mustard, C.plum].map((f, i) => (
              <rect key={f} x={-16 + (i % 2) * 3} y={-6 - i * 6} width={30 - i * 2} height={6} rx={1.5} fill={f} />
            ))}
          </g>
        )
      if (v === 1)
        return (
          <g>
            {[-9, 9].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={-5} rx={7} ry={12} fill={C.blush} transform={`rotate(${x > 0 ? 8 : -8} ${x} -5)`} />
                <ellipse cx={x} cy={-12} rx={7} ry={5} fill="#fff" />
              </g>
            ))}
          </g>
        )
      if (v === 2)
        return (
          <g>
            <ellipse cx={-2} cy={-9} rx={22} ry={10} fill="#b7865b" />
            <circle cx={16} cy={-12} r={8} fill="#b7865b" />
            <ellipse cx={20} cy={-8} rx={4} ry={8} fill="#7d5636" transform="rotate(-20 20 -8)" />
            <path d="M12,-13 q2,1.5 4,0" fill="none" stroke="#3b2a1e" strokeWidth={1} />
            <path d="M-22,-6 Q-30,-14 -24,-18" fill="none" stroke="#b7865b" strokeWidth={4} strokeLinecap="round" />
          </g>
        )
      if (v === 3)
        return (
          <g>
            <circle cx={-6} cy={-16} r={7} fill={C.lilac} />
            <circle cx={6} cy={-17} r={6} fill={C.coral} />
            <path d="M-16,-12 L16,-12 L13,0 L-13,0 Z" fill="#c9a36b" />
            <path d="M-14,-7 L14,-7" stroke="#a9834e" strokeWidth={1} />
            <path d="M4,-22 Q12,-30 14,-20" fill="none" stroke={C.dark} strokeWidth={0.9} />
          </g>
        )
      return (
        <g>
          <ellipse cx={0} cy={-6} rx={24} ry={8} fill={C.teal} />
          <ellipse cx={0} cy={-8} rx={22} ry={6} fill="#77b4b6" />
          <circle cx={0} cy={-8} r={2} fill={C.cream} />
        </g>
      )
    },
  },
  // 12 Ceiling
  {
    at: [322, 0],
    box: [-64, -2, 128, 52],
    outline: <path d="M-56,4 Q0,26 56,4" {...dash} />,
    hit: hitRect(-60, 0, 120, 46),
    draw: (v, evening) => {
      if (v === 0) {
        const bulbs = [C.rose, C.mustard, C.sky, C.sage, C.lilac, C.coral, C.mustard]
        return (
          <g>
            <path d="M-60,4 Q0,30 60,4" fill="none" stroke={C.dark} strokeWidth={0.9} />
            {bulbs.map((f, i) => {
              const x = -48 + i * 16
              const y = 4 + 26 * (1 - ((x / 60) * (x / 60))) * 0.5 + 3
              return <ellipse key={i} cx={x} cy={y} rx={2.6} ry={3.6} fill={evening ? '#fff3b8' : f} />
            })}
          </g>
        )
      }
      if (v === 1)
        return (
          <g>
            <line x1={0} y1={0} x2={0} y2={18} stroke={C.dark} strokeWidth={0.8} />
            <polygon points={star(14, 0, 31)} fill={evening ? '#ffe7a8' : C.cream} />
            <polygon points={star(9, 0, 31)} {...stitch(THREAD_DARK, 0.6)} />
          </g>
        )
      if (v === 2)
        return (
          <g>
            <path d="M0,0 L-10,24 M0,0 L10,24" stroke={C.dark} strokeWidth={0.8} />
            <path d="M-11,24 L11,24 L8,34 L-8,34 Z" fill={C.cream} />
            {[
              [-12, 36],
              [-14, 42],
              [12, 37],
              [14, 44],
              [-4, 38],
            ].map(([x, y]) => (
              <ellipse key={`${x}${y}`} cx={x} cy={y} rx={3} ry={4.5} fill={C.moss} />
            ))}
          </g>
        )
      if (v === 3)
        return (
          <g>
            {[-30, 0, 30].map((x, i) => (
              <g key={x}>
                <line x1={x} y1={0} x2={x} y2={14 + i * 8} stroke={C.dark} strokeWidth={0.7} />
                <path d={`M${x - 9},${20 + i * 8} L${x},${14 + i * 8} L${x + 9},${20 + i * 8} L${x},${24 + i * 8} Z`} fill={[C.rose, C.sky, C.mustard][i]} />
              </g>
            ))}
          </g>
        )
      return (
        <g>
          <line x1={-26} y1={12} x2={26} y2={12} stroke={C.wood} strokeWidth={1.6} />
          <line x1={0} y1={0} x2={0} y2={12} stroke={C.dark} strokeWidth={0.8} />
          <path d="M-26,12 L-26,22 M26,12 L26,24 M0,12 L0,26" stroke={C.dark} strokeWidth={0.6} />
          <path d="M-4,26 a10,10 0 1,0 10,12 a8,8 0 1,1 -10,-12 Z" fill={evening ? '#ffe7a8' : C.mustard} />
          <polygon points={star(5, -26, 26)} fill={C.mustard} />
          <polygon points={star(5, 26, 28)} fill={C.mustard} />
        </g>
      )
    },
  },
]

/** Where the lamp throws its glow (its shade), per lamp piece, in the corner. */
const LAMP_GLOW: readonly (readonly [number, number])[] = [
  [160, 124],
  [160, 196],
  [179, 132],
  [160, 138],
  [160, 116],
]

/** One piece on its own (for a card or a sheet), in its spot's own box. */
export function PieceArt({ piece, felt, evening = false }: { piece: number; felt?: string; evening?: boolean }) {
  const art = SPOT_ART[spotOf(piece)]
  const [x, y, w, h] = art.box
  return (
    <svg className="nook-piece-art" viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false">
      <g filter={felt ? `url(#${felt})` : undefined}>{art.draw(piece % PIECES_PER_SPOT, evening)}</g>
    </svg>
  )
}

const SKY: Record<Season, string> = { spring: '#cfe6f2', summer: '#b9dcf3', autumn: '#d9e2e6', winter: '#e4ebf1' }

/** The view out of the window: the season's tree and its small touch, by day or by night. */
function WindowView({ season, evening }: { season: Season; evening: boolean }) {
  const canopy = season === 'spring' ? C.sage : season === 'summer' ? C.moss : season === 'autumn' ? '#d98a3d' : null
  const ground = season === 'winter' ? '#f4f6f8' : season === 'autumn' ? '#b9a26a' : '#9cc58a'
  return (
    <g>
      <rect x={36} y={56} width={88} height={88} fill={evening ? '#1f2a4d' : SKY[season]} />
      {evening ? (
        <g>
          <path d="M106,72 a9,9 0 1,0 8,12 a7,7 0 1,1 -8,-12 Z" fill="#f6efd0" />
          {[
            [48, 66],
            [70, 74],
            [58, 92],
            [92, 64],
            [84, 96],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={0.9} fill="#fff" />
          ))}
        </g>
      ) : (
        season === 'summer' && <circle cx={108} cy={70} r={8} fill="#ffe28a" />
      )}
      <rect x={36} y={130} width={88} height={14} fill={ground} opacity={evening ? 0.35 : 1} />
      <g opacity={evening ? 0.45 : 1}>
        <rect x={60} y={98} width={6} height={34} fill="#7a5a40" />
        {canopy ? (
          <g fill={canopy}>
            <circle cx={63} cy={92} r={16} />
            <circle cx={50} cy={100} r={10} />
            <circle cx={76} cy={100} r={11} />
          </g>
        ) : (
          <path d="M63,100 L50,84 M63,104 L78,86 M63,96 L62,78 M56,92 L48,92 M70,94 L80,96" stroke="#7a5a40" strokeWidth={1.6} />
        )}
        {season === 'spring' &&
          [
            [56, 86],
            [68, 84],
            [74, 98],
            [50, 100],
            [62, 96],
            [80, 104],
          ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={2.4} fill="#f5b8c8" />)}
        {season === 'autumn' &&
          [
            [92, 108],
            [100, 122],
            [84, 124],
          ].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={2.8} ry={1.6} fill="#c4632f" transform={`rotate(30 ${x} ${y})`} />)}
        {season === 'winter' &&
          [
            [44, 70],
            [90, 80],
            [104, 110],
            [52, 116],
            [76, 66],
            [114, 92],
            [66, 122],
          ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} fill="#fff" />)}
        {/* spring: a bird on the sill outside; summer: a butterfly */}
        {season === 'spring' && (
          <g>
            <ellipse cx={104} cy={138} rx={6} ry={4.5} fill="#8a6a50" />
            <circle cx={109} cy={134} r={3.2} fill="#8a6a50" />
            <path d="M112,134 L115,135 L112,136 Z" fill={C.mustard} />
            <ellipse cx={103} cy={139} rx={4} ry={2} fill="#e9a07a" />
          </g>
        )}
        {season === 'summer' && (
          <g transform="translate(100,108)">
            <ellipse cx={-3} cy={-2} rx={3.4} ry={4.4} fill={C.coral} transform="rotate(-25 -3 -2)" />
            <ellipse cx={3} cy={-2} rx={3.4} ry={4.4} fill={C.coral} transform="rotate(25 3 -2)" />
            <line x1={0} y1={-5} x2={0} y2={3} stroke="#4a3a2a" strokeWidth={1} />
          </g>
        )}
      </g>
      {season === 'winter' && (
        <g fill="#fff" opacity={0.75}>
          <path d="M36,56 h16 q-10,4 -16,16 Z" />
          <path d="M124,56 h-16 q10,4 16,16 Z" />
          <path d="M36,144 h14 q-8,-4 -14,-14 Z" />
          <path d="M124,144 h-14 q8,-4 14,-14 Z" />
        </g>
      )}
    </g>
  )
}

/** The room itself: window frame and sill, the side table and the shelf board (always there). */
function Furniture() {
  return (
    <g>
      {/* window frame around the glass, with its cross */}
      <path d="M28,48 H132 V152 H28 Z M36,56 V144 H124 V56 Z" fillRule="evenodd" fill="#f6eedf" />
      <rect x={78} y={56} width={4} height={88} fill="#f6eedf" />
      <rect x={36} y={98} width={88} height={4} fill="#f6eedf" />
      <rect x={20} y={150} width={120} height={9} rx={2} fill="#e8d9bf" />
      {/* the shelf board and its brackets */}
      <rect x={270} y={100} width={104} height={6} rx={1.5} fill={C.wood} />
      <path d="M282,106 l0,10 l8,-10 Z M354,106 l0,10 l8,-10 Z" fill={C.dark} />
      {/* the side table */}
      <rect x={324} y={205} width={42} height={6} rx={2} fill={C.wood} />
      <rect x={329} y={211} width={4} height={40} fill={C.dark} />
      <rect x={357} y={211} width={4} height={40} fill={C.dark} />
      <rect x={329} y={232} width={32} height={3} fill={C.dark} />
    </g>
  )
}

/** The spots in drawing order (back to front); the tap order is the spots' own (1–12). */
const DRAW_ORDER = [11, 7, 8, 9, 6, 3, 4, 0, 2, 1, 5, 10]

interface SceneProps {
  corner: Corner
  look: NookLook
  /** the page's felt filter id; none for a small picture */
  felt?: string
  /** the 12 spots as buttons ("Chair: rocking chair") */
  onSpot?: (spot: number) => void
  /** a spot whose piece has just gone in (a small pop) */
  popped?: number | null
  /** a spot that pulses (a Basket piece for it was tapped) */
  pulse?: number | null
  /** the felt curtain before 1 January 2027 */
  curtain?: boolean
  /** show the empty spots' outlines */
  outlines?: boolean
  label: string
  className?: string
}

export function NookScene({ corner, look, felt, onSpot, popped = null, pulse = null, curtain = false, outlines = true, label, className }: SceneProps) {
  const { evening, season } = look
  const lampPiece = corner.spots[4]
  const glow = lampPiece !== null ? LAMP_GLOW[lampPiece % PIECES_PER_SPOT] : null
  const ids = `nook-${label.replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg
      className={`nook-scene${evening ? ' evening' : ''}${className ? ` ${className}` : ''}`}
      viewBox="0 0 400 300"
      {...(onSpot ? { role: 'group', 'aria-label': label } : { role: 'img', 'aria-label': label })}
    >
      <defs>
        <radialGradient id={`${ids}-glow`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* back wall, a soft stripe, the skirting and the floorboards */}
      <rect width={400} height={216} fill="#ecdcc7" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 40 + 18} y={0} width={4} height={208} fill="#e3cfb6" opacity={0.6} />
      ))}
      <rect y={208} width={400} height={8} fill="#d9c2a3" />
      <rect y={216} width={400} height={84} fill="#b9875e" />
      {[236, 258, 280].map((y) => (
        <line key={y} x1={0} y1={y} x2={400} y2={y} stroke="#a5754f" strokeWidth={1} />
      ))}
      <WindowView season={season} evening={evening} />

      <g filter={felt ? `url(#${felt})` : undefined}>
        <Furniture />
        {DRAW_ORDER.map((s) => {
          const p = corner.spots[s]
          if (p === null || curtain) return null
          const art = SPOT_ART[s]
          return (
            <g key={s} transform={`translate(${art.at[0]},${art.at[1]})`}>
              <g className={popped === s ? 'nook-pop' : undefined}>{art.draw(p % PIECES_PER_SPOT, evening)}</g>
            </g>
          )
        })}
        {/* without a lamp, a small candle on the sill lights the evening */}
        {evening && glow === null && !curtain && (
          <g transform="translate(122,150)">
            <rect x={-3} y={-10} width={6} height={10} rx={1} fill={C.cream} />
            <path className="nook-flame" d="M0,-12 q-2.5,-3.5 0,-7 q2.5,3.5 0,7 Z" fill="#ffb347" />
          </g>
        )}
      </g>

      {outlines &&
        !curtain &&
        SPOTS.map((_, s) =>
          corner.spots[s] === null ? (
            <g key={s} transform={`translate(${SPOT_ART[s].at[0]},${SPOT_ART[s].at[1]})`}>
              {SPOT_ART[s].outline}
            </g>
          ) : null,
        )}

      {/* daylight: a sun patch on the rug; evening: the room dims and the lamp (or candle) glows */}
      {!evening && <polygon points="120,228 200,228 300,296 172,296" fill="#fff4cf" opacity={0.22} pointerEvents="none" />}
      {evening && (
        <g pointerEvents="none">
          <rect width={400} height={300} fill="#151b38" opacity={0.36} />
          {glow ? <circle cx={glow[0]} cy={glow[1]} r={90} fill={`url(#${ids}-glow)`} /> : !curtain && <circle className="nook-candle-glow" cx={122} cy={140} r={46} fill={`url(#${ids}-glow)`} />}
        </g>
      )}

      {curtain && (
        <g filter={felt ? `url(#${felt})` : undefined}>
          <path d="M0,0 H206 Q190,150 210,300 H0 Z" fill="#a8455a" />
          <path d="M400,0 H194 Q210,150 190,300 H400 Z" fill="#b24f63" />
          {[40, 90, 140, 260, 310, 360].map((x) => (
            <line key={x} x1={x} y1={0} x2={x + (x < 200 ? 6 : -6)} y2={300} stroke="#8c3447" strokeWidth={3} opacity={0.5} />
          ))}
          <rect width={400} height={14} fill="#7a2d3e" />
        </g>
      )}

      {onSpot &&
        !curtain &&
        SPOTS.map((spot, s) => {
          const p = corner.spots[s]
          const art = SPOT_ART[s]
          return (
            <g
              key={spot.id}
              className={`nook-hit${pulse === s ? ' nook-pulse' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${spot.name}: ${p === null ? 'empty' : pieceLower(p)}`}
              transform={`translate(${art.at[0]},${art.at[1]})`}
              onClick={() => onSpot(s)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSpot(s)
                }
              }}
            >
              {art.hit}
            </g>
          )
        })}
    </svg>
  )
}

export const pieceLower = (p: number) => PIECES[p].toLowerCase()
