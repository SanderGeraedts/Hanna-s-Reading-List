import { useId } from 'react'
import type { ReactNode } from 'react'
import { SHEEP_LOOK } from '#/lib/garden/sheep'
import type { Quilt, QuiltSquare } from '#/lib/night/quilt'
import { QUILT_COLS, quiltRows, squareMonth, stitchSpots } from '#/lib/night/quilt'
import { PlushFelt, THREAD, THREAD_DARK } from '../PlushFelt'

/**
 * The patchwork quilt (Night page, Hanna, 4 December 2026), drawn flat from above: four squares
 * wide, each with one little stitched sheep per sleep-read night of its month (cream wool in rows;
 * a rare sheep keeps its colour). The scene lays it on the grass in perspective; the album and its
 * card show it as it is.
 *
 * Felt (T-0229): each month's square is a felt patch in its own colour with a small sewn-on motif
 * in its top-left corner, cream cross-stitches on the seams and a lavender binding round it all.
 * The binding and the patches (motifs included) sit under the big felt filter; the cross-stitches,
 * the stitched sheep and the labels on top, crisp.
 */

const BINDING = '#8e7cc3'
const GREEN = '#5e7f58'
const GOLD = '#e0b04a'
const STEM = '#6b4a2a'

/** Each month's patch colour (no two neighbours alike in the four-wide layout), January first. */
export const PATCH = ['#9fb1c4', '#e8b4c4', '#a7bb9c', '#b9a6dc', '#e2d5bd', '#a8c3e0', '#e8b4c4', '#a7bb9c', '#e8b4c4', '#d8b96a', '#b9a6dc', '#9fb1c4']

const dash = (colour: string, w: number, opacity = 0.9) => ({
  fill: 'none',
  stroke: colour,
  strokeWidth: w,
  strokeDasharray: '1 0.8',
  strokeLinecap: 'round' as const,
  opacity,
})

/** A five-pointed star of radius `r` round (cx, cy). */
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.45 : r
    return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * d).toFixed(2)} ${(cy + Math.sin(a) * d).toFixed(2)}`
  }).join(' ') + ' Z'

/** Each month's sewn-on felt motif, drawn in a 10 × 10 box (January first). */
const MOTIFS: ReadonlyArray<() => ReactNode> = [
  // January: a snowflake, three crossing stitched lines with little V ends
  () => (
    <g stroke={THREAD} strokeWidth={0.8} strokeLinecap="round" fill="none">
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 5 5)`}>
          <line x1={5} y1={1} x2={5} y2={9} />
          <path d="M3.9 1.9 L5 3 L6.1 1.9 M3.9 8.1 L5 7 L6.1 8.1" strokeWidth={0.6} />
        </g>
      ))}
    </g>
  ),
  // February: a heart, a cream stitch inside its edge
  () => {
    const d = 'M5 8.8 C1 6.2 0.4 3 2.5 1.9 C3.9 1.3 5 2.2 5 3.3 C5 2.2 6.1 1.3 7.5 1.9 C9.6 3 9 6.2 5 8.8 Z'
    return (
      <g>
        <path d={d} fill="#c25b7e" />
        <path d={d} transform="translate(5 5) scale(0.7) translate(-5 -5)" {...dash(THREAD, 0.5)} />
      </g>
    )
  },
  // March: a tulip
  () => (
    <g>
      <path d="M5 9.6 V5" stroke={GREEN} strokeWidth={0.9} strokeLinecap="round" />
      <ellipse cx={6.6} cy={7.6} rx={1.6} ry={0.7} transform="rotate(-35 6.6 7.6)" fill={GREEN} />
      <path d="M2.6 2.2 L3.9 3.9 L5 1.8 L6.1 3.9 L7.4 2.2 L7.2 5 Q5 7.2 2.8 5 Z" fill="#e48aa6" />
    </g>
  ),
  // April: a raindrop with a cream glint
  () => (
    <g>
      <path d="M5 0.8 Q8.6 5 8.1 6.6 A3.2 3.2 0 0 1 1.9 6.6 Q1.4 5 5 0.8 Z" fill="#5f78b0" />
      <ellipse cx={3.7} cy={6.3} rx={0.6} ry={1.1} fill={THREAD} opacity={0.85} />
    </g>
  ),
  // May: a daisy
  () => (
    <g>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx={5} cy={2.6} rx={1.2} ry={2} transform={`rotate(${a} 5 5)`} fill={THREAD} stroke={THREAD_DARK} strokeWidth={0.35} />
      ))}
      <circle cx={5} cy={5} r={1.5} fill={GOLD} />
    </g>
  ),
  // June: a sun with short rays
  () => (
    <g>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1={5} y1={1.1} x2={5} y2={2.2} transform={`rotate(${a} 5 5)`} stroke={GOLD} strokeWidth={0.9} strokeLinecap="round" />
      ))}
      <circle cx={5} cy={5} r={2.5} fill={GOLD} />
    </g>
  ),
  // July: a strawberry with cream seeds
  () => (
    <g>
      <path d="M1.8 3.6 Q5 2.6 8.2 3.6 Q8.2 7 5 9.4 Q1.8 7 1.8 3.6 Z" fill="#d0566e" />
      <path d="M2.4 3.5 L3.8 1.6 L5 3 L6.2 1.6 L7.6 3.5 Z" fill={GREEN} />
      {[
        [3.6, 5],
        [6.4, 5],
        [5, 6.3],
        [4, 7.4],
        [6, 7.4],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={0.32} fill={THREAD} />
      ))}
    </g>
  ),
  // August: a seashell, its ribs stitched
  () => (
    <g>
      <path d="M5 8.8 L1 4.6 Q5 -0.4 9 4.6 Z" fill="#f2b694" />
      <path d="M5 8.4 L2.6 3.4 M5 8.4 L5 2.3 M5 8.4 L7.4 3.4" {...dash(THREAD_DARK, 0.4)} />
    </g>
  ),
  // September: an apple with a leaf, a cream stitch round its edge
  () => {
    const d = 'M5 3.4 C7.5 2 9.3 3.6 8.8 6 C8.4 8.3 6.4 9.4 5 8.6 C3.6 9.4 1.6 8.3 1.2 6 C0.7 3.6 2.5 2 5 3.4 Z'
    return (
      <g>
        <path d={d} fill="#c9584f" />
        <path d={d} transform="translate(5 6) scale(0.72) translate(-5 -6)" {...dash(THREAD, 0.45)} />
        <ellipse cx={6.4} cy={1.9} rx={1.4} ry={0.65} transform="rotate(-30 6.4 1.9)" fill={GREEN} />
      </g>
    )
  },
  // October: a pumpkin, its ribs stitched, a brown stem
  () => (
    <g>
      <rect x={4.4} y={1.4} width={1.2} height={1.9} rx={0.4} fill={STEM} />
      <ellipse cx={5} cy={6} rx={4.1} ry={3.2} fill="#d9783a" />
      <path d="M5 3 Q2.6 6 5 9 M5 3 Q7.4 6 5 9" {...dash('#8a4a22', 0.45)} />
    </g>
  ),
  // November: an oak leaf with a cream midrib stitch
  () => (
    <g>
      <path
        d="M5 9.6 L5 8 C3 8 2 7 2.6 6 C1.4 5.6 1.4 4.2 2.8 4 C2 3 2.8 1.6 4 2.2 C4.2 1 5.8 1 6 2.2 C7.2 1.6 8 3 7.2 4 C8.6 4.2 8.6 5.6 7.4 6 C8 7 7 8 5 8 Z"
        fill="#b86b3c"
      />
      <path d="M5 8.6 V2.4" {...dash(THREAD, 0.45)} />
    </g>
  ),
  // December: a fir tree with a tiny star on top
  () => (
    <g>
      <rect x={4.4} y={8.2} width={1.2} height={1.4} fill={STEM} />
      <path d="M5 2 L8.2 5.4 L6.6 5.4 L8.8 8.4 L1.2 8.4 L3.4 5.4 L1.8 5.4 Z" fill="#4f7a5c" />
      <path d={star(5, 1.7, 1.3)} fill={GOLD} />
    </g>
  ),
]

/** One stitched sheep, about 1 wide, its middle at (0, 0). */
function StitchedSheep({ kind, s }: { kind: QuiltSquare['sheep'][number]['kind']; s: number }) {
  const wool = kind === 'white' ? '#fbf4e4' : SHEEP_LOOK[kind].wool
  const face = SHEEP_LOOK[kind].face
  return (
    <g>
      <ellipse cx={0} cy={0} rx={s * 0.42} ry={s * 0.3} fill={wool} stroke="#8a7a66" strokeWidth={s * 0.05} strokeDasharray={`${s * 0.08} ${s * 0.06}`} />
      <ellipse cx={s * 0.42} cy={-s * 0.06} rx={s * 0.14} ry={s * 0.12} fill={face} />
      <line x1={-s * 0.2} y1={s * 0.28} x2={-s * 0.2} y2={s * 0.42} stroke={face} strokeWidth={s * 0.07} />
      <line x1={s * 0.2} y1={s * 0.28} x2={s * 0.2} y2={s * 0.42} stroke={face} strokeWidth={s * 0.07} />
    </g>
  )
}

/** One felt patch: its month's colour, a running stitch inside the edge, the motif in the corner. */
function Patch({ sq, size }: { sq: QuiltSquare; size: number }) {
  const m = squareMonth(sq) - 1
  const Motif = MOTIFS[m] ?? MOTIFS[0]
  return (
    <g data-month={sq.month} data-patch={PATCH[m]}>
      <rect width={size} height={size} rx={size * 0.06} fill={PATCH[m] ?? PATCH[0]} />
      <rect
        x={size * 0.05}
        y={size * 0.05}
        width={size * 0.9}
        height={size * 0.9}
        rx={size * 0.04}
        fill="none"
        stroke={THREAD_DARK}
        strokeOpacity={0.7}
        strokeWidth={size * 0.02}
        strokeDasharray={`${size * 0.05} ${size * 0.035}`}
      />
      <g className="night-quilt-motif" transform={`translate(${size * 0.08} ${size * 0.08}) scale(${size * 0.03})`}>
        <Motif />
      </g>
    </g>
  )
}

/** The square's stitched sheep and its label, on top of the felt. */
function SquareTop({ sq, size, label }: { sq: QuiltSquare; size: number; label?: boolean }) {
  const per = (size * 0.8) / 6
  return (
    <g>
      {stitchSpots(sq.sheep.length, size).map((p, k) => (
        <g key={sq.sheep[k].day} transform={`translate(${p.x} ${p.y})`}>
          <StitchedSheep kind={sq.sheep[k].kind} s={per} />
        </g>
      ))}
      {label && (
        <text x={size / 2} y={size * 0.97} fontSize={size * 0.13} textAnchor="middle" fill="#2d2038" fontWeight={700}>
          {sq.label} · {sq.sheep.length}
        </text>
      )}
    </g>
  )
}

/** The blocks the quilt's binding goes round: the full rows, and a shorter last row. */
function blocks(n: number, size: number) {
  const full = Math.floor(n / QUILT_COLS)
  const rest = n % QUILT_COLS
  const out: Array<{ x: number; y: number; w: number; h: number }> = []
  if (full) out.push({ x: 0, y: 0, w: QUILT_COLS * size, h: full * size })
  if (rest) out.push({ x: 0, y: full * size, w: rest * size, h: size })
  return out
}

/** Where the cream cross-stitches go: where four squares meet, and halfway along every seam. */
function crossSpots(n: number, size: number) {
  const has = (c: number, r: number) => c >= 0 && r >= 0 && c < QUILT_COLS && r * QUILT_COLS + c < n
  const spots: Array<{ x: number; y: number }> = []
  for (let r = 0; r <= quiltRows(n); r++)
    for (let c = 0; c <= QUILT_COLS; c++) {
      if (has(c - 1, r - 1) && has(c, r - 1) && has(c - 1, r) && has(c, r)) spots.push({ x: c * size, y: r * size })
      if (has(c - 1, r) && has(c, r)) spots.push({ x: c * size, y: (r + 0.5) * size })
      if (has(c, r - 1) && has(c, r)) spots.push({ x: (c + 0.5) * size, y: r * size })
    }
  return spots
}

/** A lavender band round the quilt with a cream running stitch along it. */
function Binding({ n, size, fill = BINDING, opacity = 1 }: { n: number; size: number; fill?: string; opacity?: number }) {
  const b = size * 0.08
  const all = n ? blocks(n, size) : [{ x: 0, y: 0, w: QUILT_COLS * size, h: size }]
  return (
    <g className="night-quilt-binding" opacity={opacity}>
      {all.map((k) => (
        <rect key={`${k.x},${k.y}`} x={k.x - b} y={k.y - b} width={k.w + 2 * b} height={k.h + 2 * b} rx={size * 0.12} fill={fill} />
      ))}
      {all.map((k) => (
        <rect
          key={`s${k.x},${k.y}`}
          x={k.x - b / 2}
          y={k.y - b / 2}
          width={k.w + b}
          height={k.h + b}
          rx={size * 0.09}
          fill="none"
          stroke={THREAD}
          strokeWidth={size * 0.015}
          strokeDasharray={`${size * 0.05} ${size * 0.035}`}
          opacity={0.85}
        />
      ))}
    </g>
  )
}

/**
 * The quilt flat at (0, 0): `size` per square; `labels` puts the month and sheep count in each
 * square; `felt` is the id of the big felt filter in the drawing's defs. An empty (January) quilt
 * is a lavender felt blanket edge.
 */
export function QuiltSquares({ quilt, size, labels = false, felt }: { quilt: Quilt; size: number; labels?: boolean; felt?: string }) {
  const n = quilt.squares.length
  const at = (i: number) => `translate(${(i % QUILT_COLS) * size} ${Math.floor(i / QUILT_COLS) * size})`
  // each arm of the "x" is 0.12 × size long
  const cross = size * 0.0425
  return (
    <g className="night-quilt">
      <g filter={felt ? `url(#${felt})` : undefined}>
        {n === 0 ? (
          <>
            <Binding n={0} size={size} fill="#b9a6dc" opacity={0.45} />
            <rect width={QUILT_COLS * size} height={size} rx={size * 0.1} fill="none" stroke={THREAD} strokeOpacity={0.6} strokeDasharray="3 3" />
          </>
        ) : (
          <>
            <Binding n={n} size={size} />
            {quilt.squares.map((sq, i) => (
              <g key={sq.month} transform={at(i)}>
                <Patch sq={sq} size={size} />
              </g>
            ))}
          </>
        )}
      </g>
      <g className="night-quilt-cross" stroke={THREAD} strokeWidth={size * 0.025} strokeLinecap="round" opacity={0.9}>
        {crossSpots(n, size).map(({ x, y }) => (
          <path key={`${x},${y}`} d={`M${x - cross} ${y - cross} L${x + cross} ${y + cross} M${x + cross} ${y - cross} L${x - cross} ${y + cross}`} />
        ))}
      </g>
      {quilt.squares.map((sq, i) => (
        <g key={sq.month} transform={at(i)}>
          <SquareTop sq={sq} size={size} label={labels} />
        </g>
      ))}
    </g>
  )
}

/** The size of a quilt drawn with `size` squares (at least one row, for the empty January blanket). */
export const quiltBox = (quilt: Quilt, size: number) => ({ w: QUILT_COLS * size, h: Math.max(1, quiltRows(quilt.squares.length)) * size })

/** A quilt as a picture of its own (the album and its card), flat from above, with its own felt. */
export function QuiltPicture({ quilt, size, labels = false, label }: { quilt: Quilt; size: number; labels?: boolean; label: string }) {
  const felt = `quilt-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const box = quiltBox(quilt, size)
  const m = size * 0.16
  return (
    <svg className="night-quilt-picture" viewBox={`${-m} ${-m} ${box.w + 2 * m} ${box.h + 2 * m}`} role="img" aria-label={label}>
      <defs>
        <PlushFelt id={felt} shadow={0.3} />
      </defs>
      <QuiltSquares quilt={quilt} size={size} labels={labels} felt={felt} />
    </svg>
  )
}
