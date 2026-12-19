import type { SheepKind } from '#/lib/garden/sheep'
import { SHEEP_LOOK } from '#/lib/garden/sheep'
import { THREAD, THREAD_DARK } from '../PlushFelt'

/**
 * A sleepy felt sheep for the 🌙 Night page only (T-0229): wool bumps with a running stitch round
 * them, tiny felt legs and a felt head, all under the scene's small felt filter; the pink cheek and
 * the eyes on top, crisp. Its eyes are half closed; while the lullaby plays the scene's CSS closes
 * them (and tucks the legs away) as it lies down. The closed eyes carry `opacity="0"` as an
 * attribute, so the share picture (no CSS) shows half-closed eyes.
 *
 * Same footprint as `SheepIcon` (about 18 wide, feet at y 0, head to the right); `SheepIcon` stays
 * for the garden and the sheep card. `flip` turns it to face left. The mirror sits inside the
 * filtered group, never on it or above it: under a mirrored felt filter the light falls on the
 * back of the felt and the sheep turns almost black (T-0229 review).
 */

const BUMPS: ReadonlyArray<readonly [number, number]> = [
  [-5.5, -8],
  [-2.5, -11],
  [1.5, -11.5],
  [5, -9.5],
  [5.5, -6.5],
  [1, -5.5],
  [-3.5, -5.2],
]
const LEGS: ReadonlyArray<readonly [number, boolean]> = [
  [-5.5, false],
  [-2.5, true],
  [2.5, false],
  [4.5, true],
]
const EYE = '#f4f0e6'

/** A five-pointed star of radius `r` round (0, 0). */
const starPath = (r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.45 : r
    return `${i ? 'L' : 'M'}${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`
  }).join(' ') + ' Z'

export function NightSheep({ kind, grazing = false, flip = false, felt }: { kind: SheepKind; grazing?: boolean; flip?: boolean; felt?: string }) {
  const look = SHEEP_LOOK[kind]
  const thread = kind === 'black' || kind === 'starry' ? THREAD : THREAD_DARK
  const hx = grazing ? 8.2 : 8.6
  const hy = grazing ? -3.4 : -10
  const head = `translate(${hx} ${hy}) rotate(15)`
  const mirror = flip ? 'scale(-1 1)' : undefined
  return (
    <g data-sheep={kind}>
      <g filter={felt ? `url(#${felt})` : undefined}>
        <g transform={mirror}>
          {LEGS.map(([x, back]) => (
            <rect key={x} className="night-sheep-leg" x={x} y={-4.5} width={2} height={4.5} rx={1} fill={look.face} opacity={back ? 0.7 : undefined} />
          ))}
          {/* the running stitch round the wool, under it, so its outer half shows along the edge */}
          <g fill="none" stroke={thread} strokeWidth={0.8} strokeDasharray="1 0.8" strokeLinecap="round">
            <ellipse cx={0} cy={-8} rx={6} ry={4} />
            {BUMPS.map(([x, y]) => (
              <circle key={`${x},${y}`} cx={x} cy={y} r={3.2} />
            ))}
          </g>
          <g fill={look.wool}>
            <ellipse cx={0} cy={-8} rx={6} ry={4} />
            {BUMPS.map(([x, y]) => (
              <circle key={`${x},${y}`} cx={x} cy={y} r={3.2} />
            ))}
          </g>
          {kind === 'pyjamas' &&
            [-4, 0, 4].map((x) => <rect key={x} x={x - 0.5} y={-13.8} width={1} height={10.6} fill="#ffffff" opacity={0.6} />)}
          {kind === 'starry' && <path d={starPath(2.2)} transform="translate(-1 -8)" fill={look.extra} />}
          <g transform={head}>
            <ellipse cx={-1.8} cy={-2.2} rx={1.6} ry={0.8} transform="rotate(-30 -1.8 -2.2)" fill={look.face} />
            <ellipse cx={0} cy={0} rx={3.3} ry={2.8} fill={look.face} />
            <circle cx={-0.6} cy={-2.6} r={1.3} fill={look.wool} />
            {kind === 'pyjamas' && (
              <>
                <path d="M-2.6 -2 L2.4 -2 L-0.8 -7.4 Z" fill={look.extra} />
                <line x1={-2} y1={-3.6} x2={1.4} y2={-3.6} stroke="#ffffff" strokeWidth={1} opacity={0.6} />
                <circle cx={-0.8} cy={-7.4} r={0.8} fill={THREAD} />
              </>
            )}
          </g>
        </g>
      </g>
      {/* on top, outside the filter: the cheek and the sleepy eyes */}
      <g transform={mirror}>
        <g transform={head}>
          <circle cx={1.7} cy={0.8} r={0.7} fill="#e8a0b4" opacity={0.75} />
          <g transform="translate(0.9 -0.4)">
            <g className="night-sheep-eye-open">
              <path d="M-0.9 0 A0.9 0.9 0 0 0 0.9 0 Z" fill={EYE} />
              <line x1={-1.1} y1={0} x2={1.1} y2={0} stroke={EYE} strokeWidth={0.35} strokeLinecap="round" />
            </g>
            <path className="night-sheep-eye-shut" d="M-1 0 Q0 0.8 1 0" fill="none" stroke={EYE} strokeWidth={0.45} strokeLinecap="round" opacity="0" />
          </g>
        </g>
      </g>
    </g>
  )
}
