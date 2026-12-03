import type { SheepKind } from '#/lib/garden/sheep'
import { SHEEP_LOOK } from '#/lib/garden/sheep'

/**
 * Counting sheep on a phone (TODO LIST part 11): the flat garden's small hill in its top right
 * corner, over the back hedge, drawn in SVG: the grazing flock, the fence, and the newest sheep
 * jumping it once (a CSS animation; with reduce motion it is on the far side already). Laid over
 * the flat garden, so the garden's own drawing is unchanged. Also the album's little sheep.
 */

/** One sheep, about 20 wide and 14 tall, its feet on y = 0, facing right. */
export function SheepIcon({ kind, grazing = false }: { kind: SheepKind; grazing?: boolean }) {
  const look = SHEEP_LOOK[kind]
  return (
    <g data-sheep={kind}>
      <rect x={-5} y={-4} width={2} height={4} fill={look.face} />
      <rect x={3} y={-4} width={2} height={4} fill={look.face} />
      {kind === 'pyjamas' ? (
        <>
          <ellipse cx={0} cy={-8} rx={8} ry={5} fill={look.wool} />
          {[-4, 0, 4].map((x) => (
            <rect key={x} x={x - 0.6} y={-12.6} width={1.2} height={9.2} fill="#ffffff" opacity={0.7} />
          ))}
        </>
      ) : (
        <ellipse cx={0} cy={-8} rx={8} ry={5} fill={look.wool} />
      )}
      {kind === 'starry' && (
        <text x={-1} y={-6} fontSize={6} textAnchor="middle" fill={look.extra}>
          ★
        </text>
      )}
      <ellipse cx={grazing ? 8 : 8.5} cy={grazing ? -3 : -10} rx={3.2} ry={2.6} fill={look.face} />
      {kind === 'pyjamas' && <path d={grazing ? 'M6 -5 L11 -5 L9 -9 Z' : 'M6 -12 L11 -12 L8 -17 Z'} fill={look.extra} />}
    </g>
  )
}

const W = 120
const H = 52

export function SheepHillFlat({ kinds, jumper, more, reduce }: { kinds: readonly SheepKind[]; jumper: SheepKind | null; more: number; reduce?: boolean }) {
  return (
    <svg className="garden-sheep-flat" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <ellipse cx={W / 2} cy={H + 6} rx={W / 2 - 2} ry={H - 12} fill="#7fae6a" />
      <ellipse cx={W / 2 - 10} cy={H - 8} rx={W / 3} ry={10} fill="#8dbb76" opacity={0.6} />
      {/* the fence */}
      <g fill="#8a6a4a">
        <rect x={W / 2 - 9} y={H - 22} width={2} height={12} />
        <rect x={W / 2 + 7} y={H - 22} width={2} height={12} />
        <rect x={W / 2 - 10} y={H - 19} width={20} height={1.6} fill="#a7835e" />
        <rect x={W / 2 - 10} y={H - 15} width={20} height={1.6} fill="#a7835e" />
      </g>
      {kinds.map((k, i) => {
        // spread over the hill, the back ones higher and smaller, none on the fence
        const row = i % 2
        const x = 14 + ((i * 37) % (W - 28))
        const nearFence = Math.abs(x - W / 2) < 14
        const y = row ? H - 26 - ((i * 5) % 6) : H - 6 - ((i * 3) % 5)
        return (
          <g key={i} transform={`translate(${nearFence ? x + (x < W / 2 ? -16 : 16) : x} ${y}) scale(${row ? 0.7 : 0.85}) scale(${i % 3 === 1 ? -1 : 1} 1)`}>
            <SheepIcon kind={k} grazing={i % 3 !== 2} />
          </g>
        )
      })}
      {jumper && (
        <g className={reduce ? 'garden-sheep-jumper still' : 'garden-sheep-jumper'}>
          <g transform="scale(0.85)">
            <SheepIcon kind={jumper} />
          </g>
        </g>
      )}
      {more > 0 && (
        <text x={W - 4} y={11} fontSize={9} textAnchor="end" fill="#fff7d6" stroke="#3d4b2e" strokeWidth={0.4} className="garden-sheep-more">
          +{more}
        </text>
      )}
    </svg>
  )
}
