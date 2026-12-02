import type { ReactNode } from 'react'
import type { Instrument } from '#/lib/music/instruments'

/**
 * The concert view's instruments (Hanna, 2 December 2026): each drawn big and as itself, standing
 * on the floor (y = 0) in units of 100 = a woodwind's height, with a soft dark outline, and a satin
 * ribbon in its musician's colour tied on (`ribbonAt`). Plain SVG, no figures.
 */

const INK = '#2a1d24'
const LINE = { stroke: INK, strokeWidth: 1.3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const WOOD = '#a8602c'
const WOOD_LIGHT = '#c98345'
const DARK_WOOD = '#3a2620'
const BLACKWOOD = '#2b2328'
const BLACK_SHINE = '#4c4250'
const BASSOON_WOOD = '#8a3f28'
const SILVER = '#d4dae2'
const SILVER_DARK = '#8b95a3'
const BRASS = '#e8b33a'
const BRASS_LIGHT = '#f7da7e'
const BRASS_DARK = '#a8761a'
const COPPER = '#c77a3a'
const STRING = '#f6ead0'
const HEAD = '#f7efe0'
const STAND = '#55505e'

/** A little three-legged stand, its top at `top`. */
function Stand({ top, spread = 13 }: { top: number; spread?: number }) {
  return (
    <g {...LINE} fill="none" strokeWidth={2.2} stroke={STAND}>
      <path d={`M0 ${top} V-7 M0 -7 L${-spread} 0 M0 -7 L${spread} 0 M0 -7 V0`} />
    </g>
  )
}

/** The body of a violin, cello or bass, from `t` (top) to `b` (bottom): upper bout `a`, waist `c`, lower bout `d` (half widths). */
function fiddleBody(t: number, b: number, a: number, c: number, d: number): string {
  const L = b - t
  const y = (k: number) => t + k * L
  return [
    `M0 ${t}`,
    `C${0.55 * a} ${t} ${a} ${y(0.08)} ${a} ${y(0.25)}`,
    `C${a} ${y(0.38)} ${c} ${y(0.38)} ${c} ${y(0.5)}`,
    `C${c} ${y(0.62)} ${d} ${y(0.6)} ${d} ${y(0.76)}`,
    `C${d} ${y(0.95)} ${0.5 * d} ${b} 0 ${b}`,
    `C${-0.5 * d} ${b} ${-d} ${y(0.95)} ${-d} ${y(0.76)}`,
    `C${-d} ${y(0.6)} ${-c} ${y(0.62)} ${-c} ${y(0.5)}`,
    `C${-c} ${y(0.38)} ${-a} ${y(0.38)} ${-a} ${y(0.25)}`,
    `C${-a} ${y(0.08)} ${-0.55 * a} ${t} 0 ${t}Z`,
  ].join(' ')
}

/** A violin, cello or double bass: body with f-holes, bridge, fingerboard, four strings and a scroll. */
function Fiddle({ t, b, a, c, d, top, endpin }: { t: number; b: number; a: number; c: number; d: number; top: number; endpin: boolean }) {
  const L = b - t
  const fy1 = t + 0.45 * L
  const fy2 = t + 0.7 * L
  const fx = d * 0.42
  const neck = Math.max(2.4, a * 0.2)
  const bridge = t + 0.66 * L
  return (
    <g>
      {endpin && <path d={`M0 ${b} V0`} stroke={SILVER_DARK} strokeWidth={1.8} strokeLinecap="round" />}
      {/* the neck and the scroll */}
      <rect x={-neck} y={top + 6} width={neck * 2} height={t - top} rx={1} fill={WOOD} {...LINE} />
      <circle cx={0} cy={top + 3.5} r={neck + 1.6} fill={WOOD} {...LINE} />
      <path d={`M0 ${top + 3.5} m-1.6 0 a1.6 1.6 0 1 1 1.6 1.6`} fill="none" stroke={INK} strokeWidth={0.9} />
      <path d={`M${-neck - 3} ${top + 9} h${neck * 2 + 6} M${-neck - 3} ${top + 13} h${neck * 2 + 6}`} stroke={DARK_WOOD} strokeWidth={1.8} strokeLinecap="round" />
      <path d={fiddleBody(t, b, a, c, d)} fill={WOOD} {...LINE} />
      <path d={fiddleBody(t + L * 0.05, b - L * 0.05, a * 0.82, c * 0.8, d * 0.84)} fill={WOOD_LIGHT} opacity={0.45} />
      {/* fingerboard over the body */}
      <path d={`M${-neck} ${top + 6} L${neck} ${top + 6} L${neck * 1.3} ${t + 0.55 * L} L${-neck * 1.3} ${t + 0.55 * L} Z`} fill={DARK_WOOD} />
      {/* f-holes */}
      {[-1, 1].map((s) => (
        <g key={s} fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round">
          <path d={`M${s * fx + 1.2} ${fy1} C${s * fx - 2} ${fy1 + L * 0.08} ${s * fx + 2} ${fy2 - L * 0.08} ${s * fx - 1.2} ${fy2}`} />
          <circle cx={s * fx + 1.2} cy={fy1} r={0.9} fill={INK} />
          <circle cx={s * fx - 1.2} cy={fy2} r={0.9} fill={INK} />
        </g>
      ))}
      <rect x={-d * 0.32} y={bridge - 1.5} width={d * 0.64} height={3} rx={1} fill={HEAD} stroke={INK} strokeWidth={0.6} />
      <path d={`M${-d * 0.18} ${b - L * 0.2} L${d * 0.18} ${b - L * 0.2} L${d * 0.1} ${b - 1.5} L${-d * 0.1} ${b - 1.5} Z`} fill={DARK_WOOD} />
      {/* four strings */}
      {[-1.5, -0.5, 0.5, 1.5].map((k) => (
        <path key={k} d={`M${k * neck * 0.55} ${top + 8} L${k * d * 0.09} ${b - L * 0.18}`} stroke={STRING} strokeWidth={0.6} />
      ))}
    </g>
  )
}

/** A bow: stick with its hair, the frog at the bottom. */
function Bow({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }) {
  return (
    <g strokeLinecap="round">
      <path d={`M${x0 + 2.2} ${y0} L${x1 + 1.2} ${y1 + 3}`} stroke={STRING} strokeWidth={1} />
      <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={INK} strokeWidth={3} />
      <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={DARK_WOOD} strokeWidth={1.7} />
      <rect x={x0 - 1} y={y0 - 7} width={4} height={7} rx={1} fill={BLACKWOOD} stroke={INK} strokeWidth={0.6} />
      <path d={`M${x1} ${y1} l2.4 3`} stroke={INK} strokeWidth={2.4} />
    </g>
  )
}

/** Silver keys up a woodwind: a row of round pads with a rod beside them. */
function Keys({ x, from, to, n, r = 1.7 }: { x: number; from: number; to: number; n: number; r?: number }) {
  const step = (to - from) / (n - 1)
  return (
    <g>
      <path d={`M${x + r + 0.8} ${from} V${to}`} stroke={SILVER} strokeWidth={1} />
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={x} cy={from + i * step} r={r} fill={SILVER} stroke={SILVER_DARK} strokeWidth={0.6} />
      ))}
    </g>
  )
}

/** A clarinet or an oboe upright on its peg stand, bell down. */
function Reed({ oboe }: { oboe: boolean }) {
  const w = oboe ? 4.4 : 5.4
  const bellW = oboe ? 9 : 12.5
  return (
    <g>
      <Stand top={-14} spread={11} />
      {/* the bell */}
      <path d={`M${-w} -32 C${-w} -22 ${-bellW} -18 ${-bellW} -12 L${bellW} -12 C${bellW} -18 ${w} -22 ${w} -32 Z`} fill={BLACKWOOD} {...LINE} />
      <ellipse cx={0} cy={-12} rx={bellW} ry={2} fill={BLACK_SHINE} stroke={INK} strokeWidth={1} />
      {/* the body, in joints with silver rings */}
      <rect x={-w} y={oboe ? -88 : -84} width={w * 2} height={oboe ? 57 : 53} rx={1.5} fill={BLACKWOOD} {...LINE} />
      <rect x={-w + 1.2} y={oboe ? -86 : -82} width={1.4} height={oboe ? 52 : 48} fill={BLACK_SHINE} />
      {(oboe ? [-60, -33] : [-84, -58, -33]).map((y) => (
        <rect key={y} x={-w - 0.6} y={y - 1.2} width={w * 2 + 1.2} height={2.4} rx={0.6} fill={SILVER} stroke={SILVER_DARK} strokeWidth={0.5} />
      ))}
      <Keys x={0} from={oboe ? -82 : -78} to={-40} n={oboe ? 7 : 6} r={oboe ? 1.5 : 1.8} />
      {oboe ? (
        <>
          {/* the reed: cork, thread and the double blade */}
          <rect x={-1.8} y={-93} width={3.6} height={5.5} fill="#c7a27a" stroke={INK} strokeWidth={0.6} />
          <rect x={-1.4} y={-95.5} width={2.8} height={2.6} fill="#d06a7a" />
          <path d="M-1.2 -95.5 L-1.6 -100 L1.6 -100 L1.2 -95.5 Z" fill="#e8cf96" stroke={INK} strokeWidth={0.6} />
        </>
      ) : (
        <>
          {/* barrel and mouthpiece with its silver ligature */}
          <rect x={-w - 0.6} y={-92} width={w * 2 + 1.2} height={8} rx={2} fill={BLACKWOOD} {...LINE} />
          <path d={`M${-w + 0.4} -92 L${-2} -100 L2 -100 L${w - 0.4} -92 Z`} fill={BLACKWOOD} {...LINE} />
          <rect x={-w + 0.2} y={-95} width={w * 2 - 0.4} height={2} fill={SILVER} />
        </>
      )}
    </g>
  )
}

/** The instrument, drawn on the floor (y = 0), 100 = a woodwind's height. */
export function ConcertInstrument({ instrument }: { instrument: Instrument }): ReactNode {
  switch (instrument) {
    case 'oboe':
      return <Reed oboe />
    case 'clarinet':
      return <Reed oboe={false} />
    case 'flute':
      return (
        <g>
          <Stand top={-27} spread={14} />
          <path d="M-5 -26 Q0 -21 5 -26" fill="none" stroke={STAND} strokeWidth={2} strokeLinecap="round" />
          {/* the long silver tube: head joint with its lip plate, body with keys, foot */}
          <rect x={-46} y={-31} width={92} height={6} rx={3} fill={SILVER} {...LINE} />
          <rect x={-44} y={-30.2} width={88} height={1.4} rx={0.7} fill="#fff" opacity={0.7} />
          <rect x={-48} y={-31.5} width={4} height={7} rx={1.5} fill={SILVER_DARK} stroke={INK} strokeWidth={0.8} />
          <ellipse cx={-36} cy={-31.5} rx={3.2} ry={1.6} fill={SILVER} stroke={INK} strokeWidth={0.8} />
          <ellipse cx={-36} cy={-31.6} rx={1.2} ry={0.6} fill={INK} />
          {[-25, -14].map((x) => (
            <rect key={x} x={x - 0.9} y={-31.5} width={1.8} height={7} fill={SILVER_DARK} />
          ))}
          {[-8, -2, 4, 10, 16, 22, 28, 34].map((x) => (
            <circle key={x} cx={x} cy={-31.5} r={2.1} fill={SILVER} stroke={SILVER_DARK} strokeWidth={0.7} />
          ))}
          <path d="M-8 -34.5 H40" stroke={SILVER_DARK} strokeWidth={0.8} />
        </g>
      )
    case 'bassoon':
      return (
        <g>
          <Stand top={-12} spread={13} />
          {/* the boot, the two joints side by side and the bell with its pale ring */}
          <rect x={-9} y={-24} width={18} height={14} rx={5} fill={BASSOON_WOOD} {...LINE} />
          <rect x={-9} y={-96} width={8.5} height={76} rx={1.5} fill={BASSOON_WOOD} {...LINE} />
          <rect x={0} y={-108} width={9} height={88} rx={1.5} fill={BASSOON_WOOD} {...LINE} />
          <rect x={-0.5} y={-114} width={10} height={7} rx={1.5} fill={HEAD} {...LINE} />
          <rect x={1.6} y={-105} width={1.6} height={80} fill="#b0583a" opacity={0.7} />
          {/* the bocal, a thin silver crook with the reed */}
          <path d="M-5 -96 C-5 -106 -14 -106 -20 -102" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d="M-5 -96 C-5 -106 -14 -106 -20 -102" fill="none" stroke={SILVER} strokeWidth={1.6} strokeLinecap="round" />
          <path d="M-20 -102 L-25 -100 L-24.4 -98 L-19.6 -100.6 Z" fill="#e8cf96" stroke={INK} strokeWidth={0.6} />
          <Keys x={-4.8} from={-84} to={-40} n={5} r={1.6} />
          <Keys x={4.5} from={-70} to={-32} n={4} r={1.6} />
        </g>
      )
    case 'violin':
      return (
        <g>
          {/* standing on a small stand, the bow upright beside it */}
          <path d="M-8 -10 L-12 0 M8 -10 L12 0" stroke={STAND} strokeWidth={2.2} strokeLinecap="round" />
          <Fiddle t={-66} b={-10} a={13} c={8.5} d={15.5} top={-100} endpin={false} />
          <Bow x0={20} y0={-2} x1={25} y1={-98} />
        </g>
      )
    case 'cello':
      return <Fiddle t={-74} b={-12} a={15} c={10.5} d={19} top={-106} endpin />
    case 'doubleBass':
      return <Fiddle t={-76} b={-12} a={16} c={13} d={24} top={-118} endpin />
    case 'harp': {
      // the neck curve: x runs evenly from the pillar (-22) to the soundbox (24)
      const neckY = (x: number) => {
        const t = (x + 22) / 46
        return (1 - t) ** 2 * -100 + 2 * t * (1 - t) * -98 + t * t * -64
      }
      const boxY = (x: number) => -8 + ((x + 16) / 40) * -54
      const strings = Array.from({ length: 10 }, (_, i) => -14 + i * 3.8)
      return (
        <g>
          {strings.map((x, i) => (
            <path key={x} d={`M${x} ${neckY(x) + 2} V${boxY(x)}`} stroke={i % 7 === 2 ? '#d0505a' : i % 7 === 5 ? '#4a6fb0' : STRING} strokeWidth={0.9} />
          ))}
          {/* the soundbox, slanting from the base up to the neck */}
          <path d="M-18 -6 L-12 -10 L26 -64 L20 -66 Z" fill={WOOD} {...LINE} strokeWidth={1.2} />
          <path d="M-20 -4 L-12 -8 L28 -62 L26 -66" fill="none" stroke={INK} strokeWidth={1.3} />
          <path d="M-14 -12 L-10 -14 L22 -60 L20 -62 Z" fill={WOOD_LIGHT} />
          {/* the curved neck */}
          <path d="M-24 -100 Q1 -100 26 -63" fill="none" stroke={INK} strokeWidth={7.6} strokeLinecap="round" />
          <path d="M-24 -100 Q1 -100 26 -63" fill="none" stroke={WOOD} strokeWidth={5.4} strokeLinecap="round" />
          {/* the pillar with its crown and base */}
          <rect x={-27} y={-102} width={6} height={98} rx={2} fill={WOOD} {...LINE} />
          <path d="M-29 -102 L-19 -102 L-21 -106 L-27 -106 Z" fill={BRASS} {...LINE} />
          <rect x={-31} y={-6} width={36} height={6} rx={2} fill={DARK_WOOD} {...LINE} />
        </g>
      )
    }
    case 'trumpet':
      return (
        <g>
          <Stand top={-36} spread={13} />
          {/* the lower loop of tubing */}
          <path d="M-16 -50 C-28 -50 -28 -38 -16 -38 H20 C27 -38 27 -50 20 -50" fill="none" stroke={INK} strokeWidth={5.6} />
          <path d="M-16 -50 C-28 -50 -28 -38 -16 -38 H20 C27 -38 27 -50 20 -50" fill="none" stroke={BRASS} strokeWidth={3.6} />
          {/* the lead pipe to the bell */}
          <path d="M-36 -56 H22" stroke={INK} strokeWidth={5.6} strokeLinecap="round" />
          <path d="M-36 -56 H22" stroke={BRASS} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M-36 -57 H20" stroke={BRASS_LIGHT} strokeWidth={1} />
          <path d="M20 -58 C30 -58 34 -64 42 -68 L42 -44 C34 -48 30 -54 20 -54 Z" fill={BRASS} {...LINE} />
          <ellipse cx={42} cy={-56} rx={3} ry={12} fill={BRASS_DARK} stroke={INK} strokeWidth={1.2} />
          {/* the mouthpiece */}
          <path d="M-36 -56 L-41 -58 L-43 -58 L-43 -54 L-41 -54 Z" fill={SILVER} stroke={INK} strokeWidth={0.8} />
          {/* three valves with their finger buttons */}
          {[-8, 0, 8].map((x) => (
            <g key={x}>
              <rect x={x - 2.6} y={-62} width={5.2} height={26} rx={1.2} fill={BRASS} {...LINE} />
              <rect x={x - 0.8} y={-66} width={1.6} height={4} fill={SILVER} />
              <ellipse cx={x} cy={-66.5} rx={2.8} ry={1.2} fill={HEAD} stroke={INK} strokeWidth={0.8} />
            </g>
          ))}
        </g>
      )
    case 'frenchHorn':
      return (
        <g>
          <Stand top={-20} spread={14} />
          {/* the coil */}
          <circle cx={-4} cy={-46} r={22} fill="none" stroke={INK} strokeWidth={7.4} />
          <circle cx={-4} cy={-46} r={22} fill="none" stroke={BRASS} strokeWidth={5.2} />
          <circle cx={-4} cy={-46} r={14} fill="none" stroke={INK} strokeWidth={4.6} />
          <circle cx={-4} cy={-46} r={14} fill="none" stroke={BRASS_DARK} strokeWidth={2.8} />
          <path d="M-25 -58 A22 22 0 0 1 -14 -66" fill="none" stroke={BRASS_LIGHT} strokeWidth={1.2} />
          {/* the big flared bell, out to the right */}
          <path d="M10 -32 C18 -28 24 -22 26 -10 L40 -18 C30 -22 22 -30 14 -38 Z" fill={BRASS} {...LINE} />
          <ellipse cx={33} cy={-14} rx={8} ry={4} transform="rotate(-30 33 -14)" fill={BRASS_DARK} stroke={INK} strokeWidth={1.2} />
          {/* rotary valves and the mouthpipe */}
          {[-10, -3, 4].map((x) => (
            <circle key={x} cx={x} cy={-46} r={3} fill={BRASS_LIGHT} stroke={INK} strokeWidth={0.9} />
          ))}
          <path d="M-26 -46 L-36 -60" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M-26 -46 L-36 -60" stroke={BRASS} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M-36 -60 l-2 -3 l2.6 -1.6 l1.4 3.4 Z" fill={SILVER} stroke={INK} strokeWidth={0.7} />
        </g>
      )
    case 'tuba':
      return (
        <g>
          {/* the big bell up top, the body down to the bottom bow */}
          <path d="M-9 -78 C-12 -88 -20 -94 -24 -98 L24 -98 C20 -94 12 -88 9 -78 L11 -30 L-11 -30 Z" fill={BRASS} {...LINE} />
          <ellipse cx={0} cy={-98} rx={24} ry={4} fill={BRASS_DARK} stroke={INK} strokeWidth={1.3} />
          <path d="M-6 -76 L-7 -34" stroke={BRASS_LIGHT} strokeWidth={2} strokeLinecap="round" />
          <path d="M-11 -32 C-14 -4 14 -4 11 -32 Z" fill={BRASS} {...LINE} />
          <path d="M-14 -30 C-22 -2 22 -2 14 -30" fill="none" stroke={INK} strokeWidth={1.3} />
          {/* four valves on the front */}
          {[-58, -51, -44, -37].map((y) => (
            <g key={y}>
              <rect x={11} y={y - 2.6} width={12} height={5.2} rx={1.4} fill={BRASS} {...LINE} />
              <rect x={23} y={y - 0.8} width={3} height={1.6} fill={SILVER} />
              <ellipse cx={26.8} cy={y} rx={1.2} ry={2.4} fill={HEAD} stroke={INK} strokeWidth={0.6} />
            </g>
          ))}
          {/* the mouthpipe out to the left */}
          <path d="M-9 -60 C-18 -60 -22 -66 -26 -72" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M-9 -60 C-18 -60 -22 -66 -26 -72" fill="none" stroke={BRASS} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M-26 -72 l-1.5 -3 l3 -1.2 l0.6 3.4 Z" fill={SILVER} stroke={INK} strokeWidth={0.7} />
          <ellipse cx={0} cy={-2} rx={16} ry={2} fill="#000" opacity={0.2} />
        </g>
      )
    case 'glockenspiel': {
      const bars = ['#e88aa4', '#f0a070', '#efc94c', '#8fd08a', '#5fbf94', '#5fa4dc', '#8a8ae0', '#b08ad8']
      return (
        <g>
          {/* the X-legged stand */}
          <path d="M-26 -38 L22 0 M26 -38 L-22 0" stroke={STAND} strokeWidth={2.4} strokeLinecap="round" />
          {/* the case, tilted toward us, and the bars getting shorter */}
          <path d="M-38 -40 L38 -40 L32 -66 L-32 -66 Z" fill={DARK_WOOD} {...LINE} />
          {bars.map((c, i) => {
            const x = -31 + i * 7.9
            const len = 22 - i * 1.6
            const mid = -53
            return (
              <g key={c}>
                <rect x={x} y={mid - len / 2} width={6.2} height={len} rx={1.2} fill={c} stroke={INK} strokeWidth={0.8} />
                <circle cx={x + 3.1} cy={mid - len / 2 + 2.6} r={0.8} fill={INK} opacity={0.6} />
                <circle cx={x + 3.1} cy={mid + len / 2 - 2.6} r={0.8} fill={INK} opacity={0.6} />
              </g>
            )
          })}
          {/* two mallets */}
          {[
            [-20, -30, 8, -60],
            [22, -30, -2, -62],
          ].map(([x0, y0, x1, y1]) => (
            <g key={x0}>
              <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
              <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={WOOD_LIGHT} strokeWidth={1.4} strokeLinecap="round" />
              <circle cx={x1} cy={y1} r={3.4} fill="#f2e6d0" stroke={INK} strokeWidth={1} />
            </g>
          ))}
        </g>
      )
    }
    case 'timpani':
      return (
        <g>
          {/* three legs with little wheels, and the pedal */}
          <path d="M-20 -30 L-26 -4 M20 -30 L26 -4 M0 -24 V-4" stroke={STAND} strokeWidth={2.4} strokeLinecap="round" />
          {[-26, 0, 26].map((x) => (
            <circle key={x} cx={x} cy={-2.4} r={2.4} fill={INK} />
          ))}
          <path d="M-6 -4 L8 -4 L10 -8 L-4 -8 Z" fill={STAND} stroke={INK} strokeWidth={0.8} />
          {/* the copper kettle */}
          <path d="M-34 -60 C-34 -30 -16 -22 0 -22 C16 -22 34 -30 34 -60 Z" fill={COPPER} {...LINE} />
          <path d="M-24 -54 C-22 -38 -12 -30 -4 -28" fill="none" stroke="#e8a36a" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          {/* tension rods round the rim */}
          {[-28, -16, 0, 16, 28].map((x) => (
            <path key={x} d={`M${x} -60 V${x === 0 ? -48 : -50}`} stroke={SILVER_DARK} strokeWidth={1.4} />
          ))}
          {/* the head and its rim */}
          <ellipse cx={0} cy={-61} rx={35} ry={8} fill={HEAD} {...LINE} />
          <ellipse cx={0} cy={-61} rx={35} ry={8} fill="none" stroke={SILVER_DARK} strokeWidth={2} />
          {/* two felt mallets resting on it */}
          {[
            [-18, -62, -36, -74],
            [12, -63, 34, -72],
          ].map(([x0, y0, x1, y1]) => (
            <g key={x0}>
              <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
              <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={WOOD_LIGHT} strokeWidth={1.2} strokeLinecap="round" />
              <circle cx={x0} cy={y0} r={3.6} fill="#f2e6d0" stroke={INK} strokeWidth={1} />
            </g>
          ))}
        </g>
      )
  }
}

/** Where its ribbon is tied, in the instrument's own units. */
export const ribbonAt: Record<Instrument, [number, number]> = {
  oboe: [0, -66],
  clarinet: [0, -68],
  bassoon: [0, -64],
  flute: [-30, -28],
  violin: [0, -86],
  cello: [0, -90],
  doubleBass: [0, -100],
  harp: [-24, -80],
  trumpet: [0, -36],
  frenchHorn: [-4, -24],
  tuba: [0, -66],
  glockenspiel: [0, -40],
  timpani: [0, -38],
}

/** A small satin bow: two loops, a knot and two tails with a V cut, in the musician's colour. */
export function Ribbon({ colour, size = 1 }: { colour: string; size?: number }) {
  return (
    <g transform={`scale(${size})`} className="concert-ribbon">
      <path d="M-1.2 1 L-6 12 L-4 10.4 L-3.2 13 L0.2 2 Z M1.2 1 L6 12 L4 10.4 L3.2 13 L-0.2 2 Z" fill={colour} stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M0 0 C-5 -7 -13 -6 -12 0 C-13 6 -5 7 0 0 Z M0 0 C5 -7 13 -6 12 0 C13 6 5 7 0 0 Z" fill={colour} stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
      {/* the satin sheen */}
      <path d="M-3 -2 C-6 -4.5 -9.5 -4 -10 -1.5 M3 -2 C6 -4.5 9.5 -4 10 -1.5" fill="none" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
      <ellipse cx={0} cy={0} rx={2.4} ry={2.8} fill={colour} stroke={INK} strokeWidth={0.7} />
    </g>
  )
}
