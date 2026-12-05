import { SHEEP_LOOK } from '#/lib/garden/sheep'
import type { Quilt, QuiltSquare } from '#/lib/night/quilt'
import { QUILT_COLS, quiltRows, stitchSpots } from '#/lib/night/quilt'

/**
 * The patchwork quilt (Night page, Hanna, 4 December 2026), drawn flat from above: four knitted
 * pastel squares wide, each with one little stitched sheep per sleep-read night of its month
 * (cream wool in rows; a rare sheep keeps its colour), stitches round every square. The scene lays
 * it on the grass in perspective; the album and its card show it as it is.
 */

const PASTELS = ['#c8b1ee', '#f4b6cf', '#a6dfc4', '#a8cbf2', '#f7c09c', '#f2dc8e']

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

/** One knitted square: soft pastel, knit lines, stitches round the edge, the month's sheep in rows. */
function Square({ sq, size, i, label }: { sq: QuiltSquare; size: number; i: number; label?: boolean }) {
  const fill = PASTELS[i % PASTELS.length]
  const per = size * 0.8 / 6
  return (
    <g data-month={sq.month}>
      <rect width={size} height={size} rx={size * 0.06} fill={fill} opacity={0.92} />
      {/* the knit: soft little rows */}
      {Array.from({ length: 5 }, (_, k) => (
        <line key={k} x1={size * 0.06} x2={size * 0.94} y1={size * ((k + 1) / 6)} y2={size * ((k + 1) / 6)} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={size * 0.012} />
      ))}
      <rect x={size * 0.05} y={size * 0.05} width={size * 0.9} height={size * 0.9} rx={size * 0.04} fill="none" stroke="#fffaf0" strokeOpacity={0.85} strokeWidth={size * 0.02} strokeDasharray={`${size * 0.05} ${size * 0.035}`} />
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

/** The quilt flat at (0, 0): `size` per square; `labels` puts the month and sheep count in each square. */
export function QuiltSquares({ quilt, size, labels = false }: { quilt: Quilt; size: number; labels?: boolean }) {
  return (
    <g className="night-quilt">
      {quilt.squares.map((sq, i) => (
        <g key={sq.month} transform={`translate(${(i % QUILT_COLS) * size} ${Math.floor(i / QUILT_COLS) * size})`}>
          <Square sq={sq} size={size} i={i} label={labels} />
        </g>
      ))}
    </g>
  )
}

/** The size of a quilt drawn with `size` squares (at least one row, for the empty January blanket). */
export const quiltBox = (quilt: Quilt, size: number) => ({ w: QUILT_COLS * size, h: Math.max(1, quiltRows(quilt.squares.length)) * size })

/** A quilt as a picture of its own (the album and its card), flat from above. */
export function QuiltPicture({ quilt, size, labels = false, label }: { quilt: Quilt; size: number; labels?: boolean; label: string }) {
  const box = quiltBox(quilt, size)
  return (
    <svg className="night-quilt-picture" viewBox={`-4 -4 ${box.w + 8} ${box.h + 8}`} role="img" aria-label={label}>
      {quilt.squares.length === 0 && <rect width={box.w} height={box.h} rx={size * 0.08} fill="none" stroke="#f3d98a" strokeOpacity={0.5} strokeDasharray="4 4" />}
      <QuiltSquares quilt={quilt} size={size} labels={labels} />
    </svg>
  )
}
