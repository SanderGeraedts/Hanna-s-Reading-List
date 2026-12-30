import type { ReactNode } from 'react'
import { step } from '#/lib/blanket/yarnColours'
import type { SheepKind } from '#/lib/garden/sheep'
import type { Quilt, QuiltSquare } from '#/lib/night/quilt'
import { quiltRows, squareMonth } from '#/lib/night/quilt'
import { CREAM, PATCH, PLAIN_SHADE, PLAIN_WIDE, QUILT_COLS, RARE_WIDE, SHEEP_YARN, STRIP_SHADE, sheepSpots } from '#/lib/night/quiltYarn'
import { THREAD, THREAD_DARK } from '../PlushFelt'

/**
 * The sheep quilt (Night page, Hanna, 4 December 2026) as a plain drawing, flat from above: four squares
 * wide, a square per finished month in its colour with its picture, and one sheep per sleep-read night,
 * a rare one in its own colour with an edge. It is there at once, until its yarn is (T-0302,
 * lib/night/paintQuilt.ts), and it stays when the yarn can't come. So it holds few elements: the sheep
 * of one kind in a square are one path.
 */

const GREEN = '#5e7f58'
const GOLD = '#e0b04a'
const STEM = '#6b4a2a'

const dash = (colour: string, w: number, opacity = 0.9) => ({
  fill: 'none',
  stroke: colour,
  strokeWidth: w,
  strokeDasharray: '1 0.8',
  strokeLinecap: 'round' as const,
  opacity,
})

/** The same line again and again, turned round the middle of the 10 × 10 box, as one path. */
const turned = (angles: readonly number[], line: readonly (readonly [number, number])[]) =>
  angles
    .map((a) => {
      const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
      return line.map(([x, y], i) => `${i ? 'L' : 'M'}${(5 + (x - 5) * c - (y - 5) * s).toFixed(2)} ${(5 + (x - 5) * s + (y - 5) * c).toFixed(2)}`).join('')
    })
    .join('')
const PETAL = Array.from({ length: 17 }, (_, i) => [5 + 1.2 * Math.sin((i / 8) * Math.PI), 2.6 - 2 * Math.cos((i / 8) * Math.PI)] as const)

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
    <g stroke={THREAD} strokeLinecap="round" fill="none">
      <path d={turned([0, 60, 120], [[5, 1], [5, 9]])} strokeWidth={0.8} />
      <path d={turned([0, 60, 120, 180, 240, 300], [[3.9, 1.9], [5, 3], [6.1, 1.9]])} strokeWidth={0.6} />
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
      <path d={turned([0, 60, 120, 180, 240, 300], PETAL)} fill={THREAD} stroke={THREAD_DARK} strokeWidth={0.35} />
      <circle cx={5} cy={5} r={1.5} fill={GOLD} />
    </g>
  ),
  // June: a sun with short rays
  () => (
    <g>
      <path d={turned([0, 45, 90, 135, 180, 225, 270, 315], [[5, 1.1], [5, 2.2]])} stroke={GOLD} strokeWidth={0.9} strokeLinecap="round" />
      <circle cx={5} cy={5} r={2.5} fill={GOLD} />
    </g>
  ),
  // July: a strawberry with cream seeds
  () => (
    <g>
      <path d="M1.8 3.6 Q5 2.6 8.2 3.6 Q8.2 7 5 9.4 Q1.8 7 1.8 3.6 Z" fill="#d0566e" />
      <path d="M2.4 3.5 L3.8 1.6 L5 3 L6.2 1.6 L7.6 3.5 Z" fill={GREEN} />
      <path d="M3.6 5h0M6.4 5h0M5 6.3h0M4 7.4h0M6 7.4h0" stroke={THREAD} strokeWidth={0.64} strokeLinecap="round" />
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

/** The outline of the first `n` squares of side 1 with `b` round them; without any, of January's strip. */
export function quiltOutline(n: number, b: number): string {
  const full = Math.floor((n || QUILT_COLS) / QUILT_COLS)
  const rest = (n || QUILT_COLS) % QUILT_COLS
  if (!full) return `M${-b} ${-b}H${rest + b}V${1 + b}H${-b}Z`
  return `M${-b} ${-b}H${QUILT_COLS + b}V${full + b}${rest ? `H${rest + b}V${full + 1 + b}` : ''}H${-b}Z`
}

/** One path with a sheep at each of `spots`, `w` wide. */
const flockPath = (spots: readonly { x: number; y: number }[], w: number) => spots.map(({ x, y }) => `M${(x - w / 2).toFixed(3)} ${y.toFixed(3)}a${w / 2} ${(w * 0.37).toFixed(3)} 0 1 0 ${w} 0a${w / 2} ${(w * 0.37).toFixed(3)} 0 1 0 ${-w} 0Z`).join('')

/** How thick a rare sheep's edge is, all of it outside its wool. */
const EDGE = 0.02

function PlainSquare({ sq, x, y }: { sq: QuiltSquare; x: number; y: number }) {
  const m = squareMonth(sq) - 1
  const Motif = MOTIFS[m] ?? MOTIFS[0]
  const spots = sheepSpots(sq.sheep.length)
  const kinds = [...new Set(sq.sheep.map((s) => s.kind))]
  return (
    <g data-month={sq.month} data-patch={PATCH[m]} transform={`translate(${x} ${y})`}>
      <rect x={0.05} y={0.05} width={0.9} height={0.9} rx={0.03} fill={PATCH[m] ?? PATCH[0]} />
      <g className="night-quilt-motif" transform="translate(0.11 0.11) scale(0.026)">
        <Motif />
      </g>
      {kinds.map((kind: SheepKind) => {
        const { wool, edge } = SHEEP_YARN[kind]
        const w = edge ? RARE_WIDE - EDGE : PLAIN_WIDE
        return <path key={kind} data-flock={kind} d={flockPath(spots.filter((_, i) => sq.sheep[i].kind === kind), w)} fill={wool} {...(edge && { stroke: edge, strokeWidth: EDGE })} />
      })}
    </g>
  )
}

/** The insides of the first `n` squares, without the cream round them, as one path. */
const insides = (n: number) => Array.from({ length: n }, (_, i) => `M${(i % QUILT_COLS) + 0.08} ${Math.floor(i / QUILT_COLS) + 0.05}h0.84a0.03 0.03 0 0 1 0.03 0.03v0.84a0.03 0.03 0 0 1 -0.03 0.03h-0.84a0.03 0.03 0 0 1 -0.03 -0.03v-0.84a0.03 0.03 0 0 1 0.03 -0.03Z`).join('')

/** The plain quilt with squares of side 1, its first one at (0, 0). */
export function PlainQuilt({ quilt }: { quilt: Pick<Quilt, 'squares'> }) {
  return (
    <g className="night-quilt-plain">
      <path d={quiltOutline(quilt.squares.length, 0.04)} fill={CREAM} />
      {/* January, before the first square: a strip of cream crochet */}
      {!quilt.squares.length && <path d={insides(QUILT_COLS)} fill={step(CREAM, 0, -0.06)} />}
      {quilt.squares.map((sq, i) => (
        <PlainSquare key={sq.month} sq={sq} x={i % QUILT_COLS} y={Math.floor(i / QUILT_COLS)} />
      ))}
      {/* as dark as the yarn that comes over it, pictures and sheep too */}
      <path className="night-quilt-shade" d={insides(quilt.squares.length || QUILT_COLS)} fill="#000" opacity={quilt.squares.length ? PLAIN_SHADE : STRIP_SHADE} />
    </g>
  )
}

/** Where the scene's own grass stands up in front of the lower hem, in squares from the quilt's top left. */
export function tuftSpots(n: number): { x: number; y: number }[] {
  const rows = Math.max(1, quiltRows(n))
  const last = (n || QUILT_COLS) % QUILT_COLS || QUILT_COLS
  const hem = [0.1, 0.4, 0.87].map((u) => ({ x: u * last, y: rows + 0.06 }))
  // beside a last row that isn't full the row above has a hem of its own
  const above = last < QUILT_COLS && rows > 1 ? [{ x: (last + QUILT_COLS) / 2, y: rows - 0.94 }] : []
  return [...hem, ...above, { x: (rows > 1 ? QUILT_COLS : last) + 0.03, y: Math.min(rows, 2) * 0.62 }]
}
