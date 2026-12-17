import { useId } from 'react'
import { BROWN, CREAM, Felt, Knot, Stitch, ValleyFelt, mute } from '../ValleyArt'
import { COLOURS, SKINS, piecesOf } from '#/lib/battles'
import type { Battles, FoeStats } from '#/lib/battles'

/**
 * ⚔️ Bookish Battles' felt (T-0228): the hero and the wild creatures cut from muted felt with the
 * Valley's one shared filter (ValleyArt's `ValleyFelt`), a dashed stitch inside each piece. What she
 * buys in the skill tree shows on the hero: the bookmark sword grows and gets a tassel, gilding and a
 * glow; the hardcover shield gets corners, an emblem and a title; the quill grows; the teapot waits
 * at her feet; the knitted cloak, reading-glasses helmet, slipper boots and the bosses' pieces.
 */

const INK = '#4b3f36'
const HAIR = '#6b4f3a'

type Look = Pick<Battles, 'h' | 'lv' | 'o' | 'n'>

export function HeroFelt({ b, f, asleep = false, pieces = 0 }: { b: Look; f: string; asleep?: boolean; pieces?: number }) {
  const [hair, skinI, colourI] = b.h
  const [atk, def, mag, heal] = b.lv
  const skin = SKINS[skinI]
  const tunic = mute(COLOURS[colourI], 0.15)
  const cloak = !!(b.o & 1)
  const glasses = !!(b.o & 2)
  const slippers = !!(b.o & 4)
  const headY = -92
  return (
    <g>
      {/* behind: the moth-wing cape (2nd boss), the knitted cloak, long hair */}
      {pieces >= 2 && (
        <Felt f={f}>
          <path d="M-26 -66 Q-58 -40 -46 -6 L-20 -14 Z M26 -66 Q58 -40 46 -6 L20 -14 Z" fill="#b9a6c4" />
        </Felt>
      )}
      {cloak && (
        <Felt f={f}>
          <path d="M-22 -70 Q-36 -30 -34 -12 L34 -12 Q36 -30 22 -70 Z" fill="#c9a65e" />
          {[-56, -42, -28].map((y) => (
            <Stitch key={y} d={`M${-28 + (y + 70) * 0.1} ${y} L${28 - (y + 70) * 0.1} ${y}`} colour="#8a6a3a" w={1.6} dash="3 3" />
          ))}
        </Felt>
      )}
      {(hair === 2 || hair === 3) && (
        <Felt f={f}>
          {hair === 2 ? <path d={`M-21 ${headY} Q-26 ${headY + 40} -16 ${headY + 46} L16 ${headY + 46} Q26 ${headY + 40} 21 ${headY} Z`} fill={HAIR} /> : <circle cx={0} cy={headY - 22} r={10} fill={HAIR} />}
        </Felt>
      )}
      {/* legs and feet */}
      <Felt f={f}>
        <rect x={-13} y={-30} width={10} height={26} rx={4} fill="#5f6b78" />
        <rect x={3} y={-30} width={10} height={26} rx={4} fill="#5f6b78" />
        {slippers ? (
          <>
            <ellipse cx={-10} cy={-3} rx={12} ry={7} fill="#c98d86" />
            <ellipse cx={10} cy={-3} rx={12} ry={7} fill="#c98d86" />
          </>
        ) : (
          <>
            <ellipse cx={-9} cy={-3} rx={9} ry={5} fill={BROWN} />
            <ellipse cx={9} cy={-3} rx={9} ry={5} fill={BROWN} />
          </>
        )}
      </Felt>
      {slippers && (
        <>
          <Knot x={-14} y={-7} colour={CREAM} r={3.2} />
          <Knot x={14} y={-7} colour={CREAM} r={3.2} />
        </>
      )}
      {/* tunic and arms */}
      <Felt f={f}>
        <path d="M-20 -70 Q-26 -40 -24 -26 Q0 -20 24 -26 Q26 -40 20 -70 Q0 -76 -20 -70 Z" fill={tunic} />
        <ellipse cx={-25} cy={-52} rx={7} ry={15} fill={tunic} transform="rotate(14 -25 -52)" />
        <ellipse cx={25} cy={-52} rx={7} ry={15} fill={tunic} transform="rotate(-24 25 -52)" />
        <circle cx={-29} cy={-38} r={5.5} fill={skin} />
        <circle cx={32} cy={-40} r={5.5} fill={skin} />
      </Felt>
      <Stitch d="M-15 -66 Q-19 -44 -17 -30 M15 -66 Q19 -44 17 -30" colour={CREAM} w={1.2} dash="3 3" opacity={0.7} />
      <Stitch d="M-22 -36 Q0 -31 22 -36" colour={BROWN} w={2} dash="4 3" />
      {/* the bookend scarf (3rd boss) */}
      {pieces >= 3 && (
        <Felt f={f}>
          <path d="M-16 -72 Q0 -64 16 -72 L14 -66 Q0 -58 -14 -66 Z M8 -66 L14 -48 L6 -50 Z" fill="#8fa27c" />
        </Felt>
      )}
      {/* head */}
      <Felt f={f}>
        <circle cx={0} cy={headY} r={21} fill={skin} />
        {hair === 0 && <path d={`M-21 ${headY - 2} Q-20 ${headY - 26} 0 ${headY - 24} Q20 ${headY - 26} 21 ${headY - 2} Q8 ${headY - 14} -21 ${headY - 2} Z`} fill={HAIR} />}
        {hair === 1 && <path d={`M-23 ${headY + 10} Q-26 ${headY - 26} 0 ${headY - 25} Q26 ${headY - 26} 23 ${headY + 10} L17 ${headY + 10} Q14 ${headY - 12} -6 ${headY - 12} Q-16 ${headY - 6} -17 ${headY + 10} Z`} fill={HAIR} />}
        {(hair === 2 || hair === 3) && <path d={`M-21 ${headY - 2} Q-18 ${headY - 26} 0 ${headY - 24} Q18 ${headY - 26} 21 ${headY - 2} Q4 ${headY - 16} -21 ${headY - 2} Z`} fill={HAIR} />}
        {hair === 4 && [-16, -8, 0, 8, 16, -19, 19].map((x, i) => <circle key={i} cx={x} cy={headY - 18 + Math.abs(x) * 0.5} r={7} fill={HAIR} />)}
      </Felt>
      {/* the face */}
      {asleep ? (
        <path d={`M-10 ${headY + 1} q3 3 6 0 M4 ${headY + 1} q3 3 6 0`} stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx={-7} cy={headY} rx={1.8} ry={2.3} fill={INK} />
          <ellipse cx={7} cy={headY} rx={1.8} ry={2.3} fill={INK} />
        </>
      )}
      <circle cx={-12} cy={headY + 6} r={3} fill="#d6a3a0" opacity={0.7} />
      <circle cx={12} cy={headY + 6} r={3} fill="#d6a3a0" opacity={0.7} />
      <path d={`M-3 ${headY + 9} Q0 ${headY + 12} 3 ${headY + 9}`} stroke={INK} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {glasses && (
        <>
          <Felt f={f}>
            <path d={`M-23 ${headY - 6} Q-22 ${headY - 32} 0 ${headY - 32} Q22 ${headY - 32} 23 ${headY - 6} Z`} fill="#6f8f8c" />
          </Felt>
          <Stitch d={`M-20 ${headY - 9} Q0 ${headY - 14} 20 ${headY - 9}`} colour={CREAM} w={1.2} dash="3 3" />
          <circle cx={-7} cy={headY} r={6} fill="none" stroke="#8a6a3a" strokeWidth={1.6} />
          <circle cx={7} cy={headY} r={6} fill="none" stroke="#8a6a3a" strokeWidth={1.6} />
          <path d={`M-1 ${headY} L1 ${headY}`} stroke="#8a6a3a" strokeWidth={1.6} />
        </>
      )}
      {/* the paper crown (1st boss) and the kraken ribbon (4th) */}
      {pieces >= 1 && (
        <Felt f={f}>
          <path d={`M-12 ${headY - (glasses ? 30 : 22)} l0 -14 l6 7 l6 -10 l6 10 l6 -7 l0 14 Z`} fill="#e2c993" />
        </Felt>
      )}
      {pieces >= 4 && <path d={`M16 ${headY - 16} q8 -6 10 2 q-6 2 -10 -2 q4 8 -2 10`} fill="#5f6e80" stroke="#5f6e80" strokeWidth={2} />}
      {/* the hardcover shield on her left arm */}
      {def >= 1 && <Shield level={def} f={f} />}
      {/* the bookmark sword in her right hand */}
      <Sword level={atk} f={f} />
      {/* the quill wand, floating at her shoulder */}
      {mag >= 1 && (
        <g transform="translate(-44 -96) rotate(-20)">
          <Felt f={f}>
            <path d={`M0 0 Q${6 + mag * 2} ${-14 - mag * 4} 0 ${-26 - mag * 5} Q${-6 - mag * 2} ${-14 - mag * 4} 0 0 Z`} fill={mag >= 4 ? '#b9a6c4' : '#e8dcc6'} />
          </Felt>
          <path d={`M0 6 L0 ${-22 - mag * 5}`} stroke={BROWN} strokeWidth={1.2} />
          {mag >= 3 && <Knot x={0} y={-30 - mag * 5} colour="#e2c993" r={2.6} />}
        </g>
      )}
      {/* the teapot at her feet */}
      {heal >= 1 && (
        <g transform="translate(-56 -4)">
          <Felt f={f}>
            <ellipse cx={0} cy={-11} rx={13} ry={11} fill={heal >= 3 ? '#8e9fb5' : '#c98d86'} />
            <path d="M12 -14 Q22 -18 22 -24" stroke={heal >= 3 ? '#8e9fb5' : '#c98d86'} strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d="M-12 -16 Q-21 -12 -12 -6" stroke={heal >= 3 ? '#8e9fb5' : '#c98d86'} strokeWidth={3} fill="none" />
            <ellipse cx={0} cy={-22} rx={6} ry={2.6} fill="#e8dcc6" />
          </Felt>
          <Stitch d="M-9 -10 Q0 -6 9 -10" colour={CREAM} w={1.1} dash="2 2" />
        </g>
      )}
      {asleep && (
        <Felt f={f}>
          <path d="M-40 -46 Q0 -58 40 -46 L44 -4 L-44 -4 Z" fill="#8e9fb5" />
          <Stitch d="M-36 -40 Q0 -50 36 -40" colour={CREAM} w={1.4} dash="4 3" />
        </Felt>
      )}
    </g>
  )
}

const BLADES = ['#efe6d3', '#efe6d3', '#e3c6c4', '#d8c7e6', '#c9d8e8', '#f0e1b0']

function Sword({ level, f }: { level: number; f: string }) {
  const len = 34 + level * 6
  const blade = BLADES[Math.min(level, BLADES.length - 1)]
  return (
    <g transform="translate(33 -40) rotate(40)">
      {level >= 5 && <circle cx={0} cy={-len / 2 - 6} r={len / 2 + 8} fill="#f0e1b0" opacity={0.28} />}
      <Felt f={f}>
        <path d={`M-5 -8 L-5 ${-8 - len} L0 ${-14 - len} L5 ${-8 - len} L5 -8 Z`} fill={blade} stroke={level >= 3 ? '#c9a65e' : 'none'} strokeWidth={2} />
        <rect x={-10} y={-9} width={20} height={5} rx={2} fill={BROWN} />
        <rect x={-3} y={-4} width={6} height={12} rx={2} fill="#6b4f3a" />
      </Felt>
      <Stitch d={`M0 -12 L0 ${-6 - len}`} colour={level >= 3 ? '#c9a65e' : BROWN} w={1} dash="3 3" opacity={0.7} />
      {level >= 1 && <path d="M0 8 Q-6 16 -2 24 M0 8 Q5 16 3 24" stroke="#b97c86" strokeWidth={2.4} fill="none" strokeLinecap="round" />}
      {level >= 4 && [0.3, 0.55, 0.8].map((t) => <Knot key={t} x={0} y={-8 - len * t} colour="#b97c86" r={1.8} />)}
    </g>
  )
}

const COVERS = ['#7d8fa6', '#7d8fa6', '#8fa27c', '#b97c86', '#a28bb8', '#6f8f8c']

function Shield({ level, f }: { level: number; f: string }) {
  const c = COVERS[Math.min(level, COVERS.length - 1)]
  return (
    <g transform="translate(-34 -46)">
      <Felt f={f}>
        <rect x={-16} y={-22} width={30} height={40} rx={3} fill={c} />
        <rect x={-18} y={-22} width={5} height={40} rx={2} fill={mute(c, 0.4)} />
        {level >= 2 && (
          <>
            <path d="M8 -22 L14 -22 L14 -16 Z M8 18 L14 18 L14 12 Z" fill="#e2c993" />
          </>
        )}
      </Felt>
      <Stitch d="M-11 -18 L10 -18 L10 14 L-11 14 Z" colour={CREAM} w={1.1} dash="3 3" opacity={0.7} />
      {level >= 3 && <Knot x={-1} y={-2} colour="#e2c993" r={4} />}
      {level >= 4 && <Stitch d="M-7 8 L5 8 M-5 11 L3 11" colour={CREAM} w={1.2} dash="2 2" />}
      {level >= 5 && <Stitch d="M-6 -9 L4 -9" colour="#e2c993" w={1.6} dash="2 1" />}
    </g>
  )
}

/** A wild creature in felt; friendly once befriended (no frown, a little heart). */
export function FoeFelt({ foe, f, friend = false, cross = false }: { foe: FoeStats; f: string; friend?: boolean; cross?: boolean }) {
  const body = mute(foe.colour, 0.1)
  const dark = darken(foe.colour)
  const belly = mute(foe.colour, 0.55)
  const s = foe.boss ? 1.3 : 1
  const eyeY = foe.shape === 'golem' ? -70 : foe.shape === 'moth' ? -52 : -62
  return (
    <g transform={`scale(${s})`}>
      <Felt f={f}>
        {foe.shape === 'bunny' && (
          <>
            <ellipse cx={-12} cy={-92} rx={7} ry={22} fill={body} transform="rotate(-12 -12 -92)" />
            <ellipse cx={12} cy={-92} rx={7} ry={22} fill={body} transform="rotate(12 12 -92)" />
            <ellipse cx={0} cy={-30} rx={32} ry={30} fill={body} />
            <circle cx={0} cy={-62} r={22} fill={body} />
            <ellipse cx={0} cy={-26} rx={18} ry={17} fill={belly} />
            <circle cx={30} cy={-20} r={8} fill={belly} />
          </>
        )}
        {foe.shape === 'goblin' && (
          <>
            <path d="M-20 -66 L-46 -80 L-22 -54 Z M20 -66 L46 -80 L22 -54 Z" fill={dark} />
            <path d="M-26 -4 Q-34 -44 0 -48 Q34 -44 26 -4 Z" fill={body} />
            <circle cx={0} cy={-62} r={22} fill={body} />
            <ellipse cx={0} cy={-22} rx={14} ry={14} fill={belly} />
            <ellipse cx={-14} cy={-2} rx={9} ry={5} fill={dark} />
            <ellipse cx={14} cy={-2} rx={9} ry={5} fill={dark} />
          </>
        )}
        {foe.shape === 'moth' && (
          <>
            <ellipse cx={-30} cy={-56} rx={28} ry={22} fill={body} transform="rotate(-20 -30 -56)" />
            <ellipse cx={30} cy={-56} rx={28} ry={22} fill={body} transform="rotate(20 30 -56)" />
            <ellipse cx={-24} cy={-24} rx={18} ry={14} fill={dark} transform="rotate(20 -24 -24)" />
            <ellipse cx={24} cy={-24} rx={18} ry={14} fill={dark} transform="rotate(-20 24 -24)" />
            <ellipse cx={0} cy={-36} rx={12} ry={30} fill={belly} />
            <circle cx={0} cy={-56} r={15} fill={belly} />
          </>
        )}
        {foe.shape === 'golem' && (
          <>
            <rect x={-34} y={-58} width={68} height={56} rx={8} fill={body} />
            <rect x={-26} y={-96} width={52} height={44} rx={8} fill={body} />
            <rect x={-44} y={-52} width={14} height={34} rx={5} fill={dark} />
            <rect x={30} y={-52} width={14} height={34} rx={5} fill={dark} />
            <rect x={-20} y={-44} width={40} height={30} rx={4} fill={belly} />
          </>
        )}
        {foe.shape === 'critter' && (
          <>
            {[-24, -8, 8, 24].map((x) => (
              <rect key={x} x={x - 3} y={-14} width={6} height={14} rx={3} fill={dark} />
            ))}
            <ellipse cx={0} cy={-34} rx={38} ry={26} fill={body} />
            <rect x={-14} y={-84} width={6} height={28} rx={3} fill={dark} />
            <rect x={8} y={-84} width={6} height={28} rx={3} fill={dark} />
            <circle cx={-11} cy={-86} r={9} fill={belly} />
            <circle cx={11} cy={-86} r={9} fill={belly} />
            <ellipse cx={0} cy={-28} rx={22} ry={12} fill={belly} />
          </>
        )}
        {foe.boss && <path d={`M-16 ${foe.shape === 'golem' ? -96 : -80} l0 -16 l8 8 l8 -12 l8 12 l8 -8 l0 16 Z`} fill="#e2c993" />}
      </Felt>
      {/* stitches, eyes and the mischievous brows */}
      <Stitch d={foe.shape === 'golem' ? 'M-28 -52 L28 -52 L28 -8 L-28 -8 Z' : 'M-22 -40 Q0 -54 22 -40'} colour={CREAM} w={1.3} dash="4 3" opacity={0.6} />
      {(() => {
        const ex = foe.shape === 'critter' ? 11 : 8
        const ey = foe.shape === 'critter' ? -86 : eyeY
        return (
          <>
            <Knot x={-ex} y={ey} colour={INK} r={3} />
            <Knot x={ex} y={ey} colour={INK} r={3} />
            {friend ? (
              <path d={`M-5 ${ey + 9} Q0 ${ey + 14} 5 ${ey + 9}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
            ) : (
              <>
                <path d={`M${-ex - 6} ${ey - 9} L${-ex + 4} ${ey - 5} M${ex + 6} ${ey - 9} L${ex - 4} ${ey - 5}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
                <path d={`M-5 ${ey + 10} Q0 ${ey + 7} 5 ${ey + 11}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
              </>
            )}
            <circle cx={-ex - 7} cy={ey + 7} r={cross ? 5 : 3} fill="#c98d86" opacity={cross ? 0.85 : 0.55} />
            <circle cx={ex + 7} cy={ey + 7} r={cross ? 5 : 3} fill="#c98d86" opacity={cross ? 0.85 : 0.55} />
            {friend && <path d={`M${ex + 18} ${ey - 20} c-3 -5 -9 -1 -5 3 l5 5 l5 -5 c4 -4 -2 -8 -5 -3 z`} fill="#c98d86" />}
          </>
        )
      })()}
    </g>
  )
}

export function Scene({ b, foe, label, mode, hit, cross = false }: { b: Look; foe: FoeStats | null; label: string; cross?: boolean; mode: 'fight' | 'friend' | 'resting' | 'empty'; hit?: { who: 'hero' | 'foe'; key: number } }) {
  const f = `bb-felt-${useId().replace(/:/g, '')}`
  const pieces = piecesOf(b.n)
  return (
    <svg className="bb-scene" viewBox="0 0 640 300" role="img" aria-label={label}>
      <defs>
        <ValleyFelt id={f} />
      </defs>
      <rect width={640} height={300} fill="#e7dcc6" />
      <Felt f={f}>
        <path d="M0 150 Q120 96 250 132 T470 118 Q580 104 640 140 L640 300 L0 300 Z" fill="#a9b592" />
      </Felt>
      <Stitch d="M10 158 Q120 106 250 140 T470 126 Q580 112 630 146" colour={CREAM} w={1.4} dash="6 5" opacity={0.6} />
      <Felt f={f}>
        <path d="M0 210 Q160 186 320 204 T640 196 L640 300 L0 300 Z" fill="#8a9a74" />
      </Felt>
      <Stitch d="M10 218 Q160 194 320 212 T630 204" colour={CREAM} w={1.4} dash="6 5" opacity={0.5} />
      {[
        [60, 240, '#e2c993'],
        [300, 262, '#d6a3a0'],
        [560, 250, '#e8dcc6'],
        [420, 282, '#e2c993'],
      ].map(([x, y, c], i) => (
        <Knot key={i} x={x as number} y={y as number} colour={c as string} r={3.2} />
      ))}
      {/* the two felt mats they stand on */}
      <Felt f={f}>
        <ellipse cx={170} cy={262} rx={70} ry={14} fill="#c4b6a0" />
        <ellipse cx={470} cy={262} rx={80} ry={15} fill="#c4b6a0" />
      </Felt>
      <g transform="translate(170 262) scale(1.15)">
        <g className={hit?.who === 'hero' ? 'bb-nudge' : undefined} key={hit?.who === 'hero' ? hit.key : 'h'}>
          <HeroFelt b={b} f={f} asleep={mode === 'resting'} pieces={pieces} />
        </g>
      </g>
      {foe && mode !== 'empty' && (
        <g transform="translate(470 262) scale(1.1)">
          <g className={hit?.who === 'foe' ? 'bb-nudge right' : undefined} key={hit?.who === 'foe' ? hit.key : 'f'}>
            <FoeFelt foe={foe} f={f} friend={mode === 'friend'} cross={cross} />
          </g>
        </g>
      )}
    </svg>
  )
}

/** a felt colour a shade darker */
function darken(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return '#' + [16, 8, 0].map((k) => Math.round(((n >> k) & 255) * 0.74).toString(16).padStart(2, '0')).join('')
}
