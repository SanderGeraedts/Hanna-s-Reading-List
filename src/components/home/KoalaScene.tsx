import { useMemo } from 'react'
import type { Stage } from '#/lib/home/day'

/**
 * 🐨 Home's scene (T-0247): her koala on a eucalyptus, our own felt drawing (never copied).
 * Round and fluffy, grey fur, big round ears pink inside with white tufts, a big shiny black nose,
 * big dark eyes, rosy cheeks and an open smile, sitting on a low fork with its feet out. One drawn
 * leaf per leaf earned at fixed seeded places (up to 400), then a cream blossom per 25 more (up to
 * 40). Nothing ever disappears, and the face is always the happy one.
 */

export const MAX_DRAWN_LEAVES = 400
export const MAX_BLOSSOMS = 40

const W = 400
const H = 360

/** fixed places for the leaves, so a leaf never jumps */
function leafSpots(): { x: number; y: number; r: number; c: number }[] {
  let s = 1234567
  const rnd = () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
  const out = []
  for (let i = 0; i < MAX_DRAWN_LEAVES + MAX_BLOSSOMS; i++) {
    // a canopy of two soft lobes above the fork, filled from the branches outwards
    const lobe = i % 3 === 0 ? 0 : i % 3 === 1 ? -1 : 1
    const cx = 200 + lobe * 82
    const cy = 112 - (lobe === 0 ? 18 : 0)
    const a = rnd() * Math.PI * 2
    const d = Math.sqrt(rnd()) * (0.35 + 0.65 * Math.min(1, i / 180))
    out.push({ x: cx + Math.cos(a) * 92 * d, y: cy + Math.sin(a) * 62 * d, r: rnd() * 180 - 90, c: rnd() })
  }
  return out
}

interface Props {
  name: string
  stage: Stage
  leaves: number
  /** leaves just earned: they grow in */
  fresh?: number
  /** the koala naps: a rest day, or while loading */
  napping?: boolean
  /** a small happy bounce (a new tick) */
  bounceKey?: number
  felt: string
  label: string
}

export function KoalaScene({ stage, leaves, fresh = 0, napping = false, bounceKey = 0, felt, label }: Props) {
  const spots = useMemo(leafSpots, [])
  const drawn = Math.min(MAX_DRAWN_LEAVES, leaves)
  const blossoms = Math.min(MAX_BLOSSOMS, Math.floor(Math.max(0, leaves - MAX_DRAWN_LEAVES) / 25))
  return (
    <svg className={`home-scene${napping ? ' home-napping' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect width={W} height={H} rx={18} fill="#efe6d4" />
      <ellipse cx={200} cy={352} rx={230} ry={40} fill="#c9d8b4" />
      <Tree felt={felt} />
      <g className="home-leaves">
        {spots.slice(0, drawn).map((p, i) => (
          <ellipse
            key={i}
            className={i >= drawn - fresh ? 'home-leaf home-leaf-new' : 'home-leaf'}
            cx={p.x}
            cy={p.y}
            rx={9}
            ry={2.6}
            transform={`rotate(${p.r} ${p.x} ${p.y})`}
            fill={p.c < 0.5 ? '#7fa89a' : '#9cbfae'}
          />
        ))}
        {spots.slice(MAX_DRAWN_LEAVES, MAX_DRAWN_LEAVES + blossoms).map((p, i) => (
          <g key={`b${i}`} className="home-blossom">
            {/* twice the first size, with a soft gold edge and a pink centre, so it shows on the cream sky */}
            {[
              ['#c9a86a', 3.6],
              ['#fbf3d6', 2],
            ].map(([stroke, width]) =>
              [0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line
                  key={`${stroke}${a}`}
                  x1={p.x}
                  y1={p.y}
                  x2={p.x + Math.cos((a * Math.PI) / 180) * 10}
                  y2={p.y + Math.sin((a * Math.PI) / 180) * 10}
                  stroke={stroke as string}
                  strokeWidth={width as number}
                  strokeLinecap="round"
                />
              )),
            )}
            <circle cx={p.x} cy={p.y} r={4} fill="#f29bb0" />
          </g>
        ))}
      </g>
      <g transform="translate(200 236)">
        <g key={bounceKey} className={bounceKey ? 'home-koala home-bounce' : 'home-koala'}>
          <Koala stage={stage} napping={napping} felt={felt} />
        </g>
      </g>
    </svg>
  )
}

function Tree({ felt }: { felt: string }) {
  return (
    <g filter={`url(#${felt})`}>
      {/* the trunk and its fork, pale grey-brown with peeling bark */}
      <path d="M176 352 C182 300 184 270 186 238 L214 238 C216 270 218 300 226 352 Z" fill="#c9b8a6" />
      <path d="M190 242 C170 214 140 190 112 150 L124 142 C150 176 178 200 200 226 Z" fill="#c4b29f" />
      <path d="M210 242 C230 214 260 190 288 150 L276 142 C250 176 222 200 200 226 Z" fill="#c4b29f" />
      <path d="M188 300 C192 290 200 288 204 296 C200 304 192 306 188 300 Z" fill="#e3d6c6" />
      <path d="M206 270 C210 262 218 262 220 270 C216 276 210 276 206 270 Z" fill="#a8977f" />
      <path d="M150 186 C156 180 162 182 164 188 C158 192 152 192 150 186 Z" fill="#e3d6c6" />
      <path d="M244 176 C250 170 256 172 258 178 C252 182 246 182 244 176 Z" fill="#a8977f" />
    </g>
  )
}

/**
 * The koala, seated at (0, 0) on the fork. Baby: smaller, the head bigger than its body and the
 * eyes 1.3 times bigger; young: about 80 %; grown-up: full size and a little longer.
 */
function Koala({ stage, napping, felt }: { stage: Stage; napping: boolean; felt: string }) {
  const scale = stage === 'baby' ? 0.62 : stage === 'young' ? 0.8 : 1
  const head = stage === 'baby' ? 1.18 : 1
  const eye = stage === 'baby' ? 1.3 : 1
  const body = stage === 'grown' ? 1.1 : 1
  const fur = '#9aa0a6'
  const light = '#d9dcdf'
  return (
    <g transform={`scale(${scale})`}>
      <g filter={`url(#${felt})`}>
        {/* body and tummy */}
        <ellipse cx={0} cy={-34 * body} rx={44} ry={46 * body} fill={fur} />
        <ellipse cx={0} cy={-26 * body} rx={27} ry={31 * body} fill={light} />
        {/* arms round the branch */}
        <ellipse cx={-38} cy={-36 * body} rx={12} ry={24} transform={`rotate(24 -38 ${-36 * body})`} fill={fur} />
        <ellipse cx={38} cy={-36 * body} rx={12} ry={24} transform={`rotate(-24 38 ${-36 * body})`} fill={fur} />
        {/* feet out towards us, round pale pads */}
        <ellipse cx={-24} cy={6} rx={16} ry={12} fill={fur} />
        <ellipse cx={24} cy={6} rx={16} ry={12} fill={fur} />
      </g>
      <ellipse cx={-25} cy={9} rx={9} ry={6.5} fill="#ece6df" />
      <ellipse cx={25} cy={9} rx={9} ry={6.5} fill="#ece6df" />
      <g transform={`translate(0 ${-92 * body}) scale(${head})`}>
        <g filter={`url(#${felt})`}>
          {/* big round ears, pink inside */}
          <circle cx={-40} cy={-24} r={23} fill={fur} />
          <circle cx={40} cy={-24} r={23} fill={fur} />
          <circle cx={-39} cy={-22} r={13} fill="#f4b6c2" />
          <circle cx={39} cy={-22} r={13} fill="#f4b6c2" />
          {/* the head */}
          <ellipse cx={0} cy={0} rx={44} ry={40} fill={fur} />
          <ellipse cx={0} cy={14} rx={26} ry={18} fill={light} />
        </g>
        {/* white tufts along each ear's edge */}
        {[-1, 1].map((side) => (
          <g key={side} fill="#fbfaf8">
            <circle cx={side * 56} cy={-30} r={5} />
            <circle cx={side * 59} cy={-21} r={4.5} />
            <circle cx={side * 55} cy={-12} r={4} />
            <circle cx={side * 50} cy={-40} r={4} />
          </g>
        ))}
        {/* big dark eyes with two glints, or closed in a smile while it naps */}
        {napping ? (
          <g fill="none" stroke="#1f1d22" strokeWidth={2.4} strokeLinecap="round">
            <path d="M-23 -6 Q-17 0 -11 -6" />
            <path d="M11 -6 Q17 0 23 -6" />
          </g>
        ) : (
          [-1, 1].map((side) => (
            <g key={side} transform={`translate(${side * 17} -6) scale(${eye})`}>
              <circle r={6.8} fill="#1f1d22" />
              <circle cx={-2} cy={-2.4} r={2.1} fill="#fff" />
              <circle cx={2.2} cy={1.8} r={1} fill="#fff" />
            </g>
          ))
        )}
        {/* rosy cheeks */}
        <ellipse cx={-28} cy={12} rx={8} ry={5} fill="#f29bb0" opacity={0.55} />
        <ellipse cx={28} cy={12} rx={8} ry={5} fill="#f29bb0" opacity={0.55} />
        {/* a big shiny black nose */}
        <ellipse cx={0} cy={6} rx={12} ry={15} fill="#2b2b30" />
        <path d="M-6 -2 Q-4 -7 2 -7" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
        {/* a happy open smile with a little pink tongue */}
        <path d="M-10 23 Q0 34 10 23 Z" fill="#6b2b35" />
        <ellipse cx={0} cy={28} rx={4.5} ry={2.6} fill="#f08ca0" />
      </g>
    </g>
  )
}
