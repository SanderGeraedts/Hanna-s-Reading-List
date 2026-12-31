import type { CSSProperties, ReactNode } from 'react'
import { shopPalette } from '#/lib/shops'
import type { LaneStop } from '#/lib/villagePage'
import { speciesById } from '#/lib/creatures/species'
import type { wanderSpots } from '#/lib/valley'

/**
 * The 🏞️ Valley's felt pieces (T-0231, redrawn 17 Dec 2026 after Hanna found the first drawing
 * flat and childish): every piece is cut from muted felt (sage, moss, oat, dusty rose, slate blue),
 * stitched with a dashed thread a little inside its edge, and stacked with a soft shadow under it.
 * One shared filter (`ValleyFelt`, the same fuzz-and-fibre technique as the villagers' FeltFilter,
 * with a wobbly cut and a drop shadow) is used by every piece; nothing has a filter of its own.
 */

/** Thread colours: cream on dark felt, warm brown on light felt. */
export const CREAM = '#f6efe1'
export const BROWN = '#8a7058'
const INK = '#4b3f36'

/** A colour pulled toward oat felt, so a bright palette from another page sits in the valley. */
export function mute(hex: string, by = 0.35): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const oat = [0xc4, 0xb6, 0xa0]
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (oat[i] - v) * by))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** One felt filter: a wobbly hand-cut edge, a soft fuzz of fine fibres, a gentle rim and a soft shadow under the piece. */
function FeltFilter({ id, lift }: { id: string; lift: number }) {
  // round 2 (Hanna, 17 Dec 2026): finer, softer fibres with less contrast, so the felt reads smooth on her phone,
  // and a deeper, softer shadow so the layers stand apart; front pieces get a little more lift
  return (
    <filter id={id} x="-8%" y="-10%" width="118%" height="132%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves={2} seed={7} result="wob" />
      <feDisplacementMap in="SourceGraphic" in2="wob" scale={4.5} xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves={1} seed={3} result="fibre" />
      <feDisplacementMap in="cut" in2="fibre" scale={1.3} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
      <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
      <feGaussianBlur in="alpha" stdDeviation={3} result="soft" />
      {/* a soft rim just inside the edge: felt is thicker and rounder than paper */}
      <feComposite in="alpha" in2="soft" operator="arithmetic" k2={0.4} k3={-0.4} result="rim" />
      {/* the shadow it casts on the piece under it: wide and soft */}
      <feGaussianBlur in="alpha" stdDeviation={2.6 + lift * 1.6} result="spread" />
      <feOffset in="spread" dx={1 + lift * 0.6} dy={3.4 + lift * 2.4} result="drop" />
      <feColorMatrix in="drop" type="matrix" values={`0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 ${0.42 + lift * 0.08} 0`} result="shadow" />
      {/* fibres: faint dark and light specks inside the piece */}
      <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.18  0.3 0 0 0 -0.12" result="darkF" />
      <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.93  0 -0.3 0 0 0.13" result="lightF" />
      <feComposite in="darkF" in2="fuzz" operator="in" result="darkIn" />
      <feComposite in="lightF" in2="fuzz" operator="in" result="lightIn" />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="fuzz" />
        <feMergeNode in="rim" />
        <feMergeNode in="darkIn" />
        <feMergeNode in="lightIn" />
      </feMerge>
    </filter>
  )
}

/** The scene's felt filters, in its one defs block: `id` for the landscape, `id-lift` for the pieces in front (houses, den, garden, tree, creatures). */
export function ValleyFelt({ id }: { id: string }) {
  return (
    <>
      <FeltFilter id={id} lift={0} />
      <FeltFilter id={`${id}-lift`} lift={1} />
    </>
  )
}

/** The lifted filter's id, for a piece in front. */
export const lifted = (f: string) => `${f}-lift`

/** A felt piece: its group goes through the shared filter. */
export function Felt({ f, children, className }: { f: string; children: ReactNode; className?: string }) {
  return (
    <g filter={`url(#${f})`} className={className}>
      {children}
    </g>
  )
}

/** A running stitch along a path. */
export function Stitch({ d, colour = CREAM, w = 1.6, dash = '5 4', opacity = 0.85 }: { d: string; colour?: string; w?: number; dash?: string; opacity?: number }) {
  return <path d={d} fill="none" stroke={colour} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" opacity={opacity} />
}

/** A french knot: a tight little bobble of thread. */
export function Knot({ x, y, colour, r = 2.6 }: { x: number; y: number; colour: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={colour} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" opacity={0.35} />
    </g>
  )
}

/** A felt name tag with a stitched edge, for the parts' names. */
export function Tag({ x, y, text, className = 'valley-label', dot = false }: { x: number; y: number; text: string; className?: string; dot?: boolean }) {
  const w = text.length * 7.6 + 22
  return (
    <g className="valley-tag" aria-hidden="true">
      <rect x={x - w / 2} y={y - 15} width={w} height={22} rx={11} fill="#f3ead8" opacity={0.95} />
      <rect x={x - w / 2 + 3} y={y - 12} width={w - 6} height={16} rx={8} fill="none" stroke={BROWN} strokeWidth={1.1} strokeDasharray="3 3" opacity={0.7} />
      <text x={x} y={y} className={className} textAnchor="middle">
        {text}
      </text>
      {dot && <circle className="valley-gold-dot" cx={x + w / 2 - 5} cy={y - 14} r={6} />}
    </g>
  )
}

/* ---- the landscape ---------------------------------------------------------------------------- */

const BACK = 'M0 196 C150 150 300 172 450 158 C600 146 750 128 900 166 L900 600 L0 600 Z'
const FAR = 'M0 236 C110 186 220 198 330 226 C430 252 520 196 640 184 C760 172 840 206 900 220 L900 600 L0 600 Z'
const MID = 'M0 308 C110 258 236 260 346 296 C424 322 500 296 600 282 C704 268 790 280 900 296 L900 600 L0 600 Z'
const MEADOW = 'M0 404 C150 384 300 398 450 388 C600 378 760 394 900 382 L900 600 L0 600 Z'
const FRONT = 'M0 566 C200 548 400 570 600 556 C750 546 850 560 900 552 L900 600 L0 600 Z'

/** Offsets a hill's top edge downward, for the stitch just inside it. */
const inset = (d: string, by: number) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => (Number(y) >= 600 ? `${x} ${y}` : `${x} ${Number(y) + by}`))

/** A felt bush or tree crown: rounded pieces stacked, a darker one behind and lighter ones in front. */
export function Bush({ x, y, s = 1, dark = '#71855e', mid = '#859a6c', light = '#9db083', knots }: { x: number; y: number; s?: number; dark?: string; mid?: string; light?: string; knots?: string[] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-12} cy={-2} r={13} fill={dark} />
      <circle cx={12} cy={-3} r={14} fill={dark} />
      <circle cx={0} cy={-12} r={16} fill={mid} />
      <circle cx={-6} cy={-16} r={9} fill={light} />
      <Stitch d="M-14 -4 A13 13 0 0 1 -4 -22" colour={CREAM} w={1.2} dash="3 3" opacity={0.6} />
      {knots?.map((k, i) => <Knot key={i} x={-10 + i * 9} y={-6 - (i % 2) * 8} colour={k} r={2.2} />)}
    </g>
  )
}

/** A small felt tree on a far hill: a trunk and a rounded crown. */
function Lolly({ x, y, s = 1, colour = '#7f927a' }: { x: number; y: number; s?: number; colour?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2.2} y={-4} width={4.4} height={14} rx={2} fill="#8a6f58" />
      <ellipse cx={0} cy={-14} rx={11} ry={14} fill={colour} />
      <Stitch d="M0 -26 L0 -4" colour={CREAM} w={1} dash="2.5 2.5" opacity={0.55} />
    </g>
  )
}

/** A fluffy felt cloud: a soft cream underlayer and a whiter puff of five rounds on top, lightly stitched. */
function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={2} cy={6} rx={56} ry={13} fill="#ece4d6" />
      <circle cx={-34} cy={0} r={15} fill="#f7f2e8" />
      <circle cx={-14} cy={-12} r={20} fill="#f7f2e8" />
      <circle cx={10} cy={-18} r={23} fill="#faf6ee" />
      <circle cx={32} cy={-6} r={17} fill="#f7f2e8" />
      <circle cx={46} cy={4} r={11} fill="#f7f2e8" />
      <ellipse cx={4} cy={4} rx={50} ry={10} fill="#f7f2e8" />
      <Stitch d="M-40 -2 A15 15 0 0 1 -26 -14 A20 20 0 0 1 -6 -32 A23 23 0 0 1 30 -20" colour={BROWN} w={1} dash="2.6 3.4" opacity={0.28} />
    </g>
  )
}

/** The sun: a big mustard felt button, sewn on with a cross of thread. */
function ButtonSun({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={40} fill="#f1e3bd" opacity={0.5} />
      <circle r={30} fill="#d8b066" />
      <circle r={23} fill="none" stroke="#b98f48" strokeWidth={2.4} opacity={0.8} />
      {[
        [-6.5, -6.5],
        [6.5, -6.5],
        [-6.5, 6.5],
        [6.5, 6.5],
      ].map(([a, b], i) => (
        <circle key={i} cx={a} cy={b} r={3.3} fill="#9d7638" />
      ))}
      <path d="M-6.5 -6.5 L6.5 6.5 M6.5 -6.5 L-6.5 6.5" stroke={CREAM} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  )
}

/** A little felt fence: oat posts with rounded tops, two rails, sewn on with a cross-stitch at each joint. */
export function Fence({ x, y, posts = 5, gap = 24 }: { x: number; y: number; posts?: number; gap?: number }) {
  const w = (posts - 1) * gap
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-4} y={-15} width={w + 8} height={4.5} rx={2.2} fill="#c9b08c" transform={`rotate(-2 ${w / 2} -13)`} />
      <rect x={-4} y={-5} width={w + 8} height={4.5} rx={2.2} fill="#c9b08c" transform={`rotate(1.5 ${w / 2} -3)`} />
      {Array.from({ length: posts }, (_, i) => (
        <g key={i} transform={`translate(${i * gap} 0)`}>
          <path d="M-3.6 6 L-3.6 -20 Q0 -25 3.6 -20 L3.6 6 Z" fill="#b39672" />
          <path d="M-2 -15 L2 -11 M2 -15 L-2 -11 M-2 -5 L2 -1 M2 -5 L-2 -1" stroke={CREAM} strokeWidth={1} opacity={0.75} />
        </g>
      ))}
    </g>
  )
}

/** A stitched meadow flower: a little stem in running stitch, a leaf stitch and a french-knot head. */
export function KnotFlower({ x, y, colour, h = 9 }: { x: number; y: number; colour: string; h?: number }) {
  return (
    <g>
      <path d={`M${x} ${y} Q${x + 1.5} ${y - h / 2} ${x} ${y - h}`} stroke="#6f805a" strokeWidth={1.3} fill="none" strokeDasharray="2.4 1.4" strokeLinecap="round" />
      <path d={`M${x} ${y - h * 0.35} q3 -1.6 4.6 -0.4`} stroke="#7c8e63" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <Knot x={x} y={y - h} colour={colour} r={2.4} />
    </g>
  )
}

/** The backdrop: sky, sun, clouds, three layers of hills (each its own felt piece, so each casts a shadow), the meadow and its little trees. */
export function Landscape({ f, sky }: { f: string; sky: string }) {
  return (
    <>
      <rect width={900} height={600} fill={`url(#${sky})`} />
      <Felt f={f}>
        <ButtonSun x={96} y={84} />
      </Felt>
      <Felt f={f}>
        <Cloud x={330} y={86} s={0.9} />
        <Cloud x={690} y={64} s={0.7} />
        <Cloud x={545} y={134} s={0.5} />
      </Felt>
      <Felt f={f}>
        <path d={BACK} fill="#d6c4c2" />
        <Stitch d={inset(BACK.split(' L900 600')[0], 6)} colour={CREAM} opacity={0.5} />
        <Lolly x={380} y={164} s={0.5} colour="#bba6aa" />
        <Lolly x={820} y={146} s={0.5} colour="#bba6aa" />
      </Felt>
      <Felt f={f}>
        <path d={FAR} fill="#bdb896" />
        <Stitch d={inset(FAR.split(' L900 600')[0], 7)} colour={CREAM} opacity={0.55} />
        <Lolly x={150} y={214} s={0.7} colour="#9fa47f" />
        <Lolly x={172} y={210} s={0.55} colour="#aaac88" />
        <Lolly x={610} y={192} s={0.7} colour="#9fa47f" />
        <Lolly x={740} y={186} s={0.6} colour="#aaac88" />
      </Felt>
      <Felt f={f}>
        <path d={MID} fill="#9aab84" />
        <Stitch d={inset(MID.split(' L900 600')[0], 7)} colour={CREAM} opacity={0.6} />
        {/* a stitched field furrow or two on the hill */}
        <Stitch d="M40 330 C120 300 220 300 300 322" colour="#7f9168" w={1.4} dash="6 5" opacity={0.8} />
        <Stitch d="M640 300 C700 292 760 296 820 306" colour="#7f9168" w={1.4} dash="6 5" opacity={0.8} />
        <Fence x={118} y={318} posts={5} />
        <Bush x={52} y={300} s={0.9} knots={['#d6a3a0', CREAM]} />
        <Bush x={250} y={282} s={0.75} />
        <Bush x={690} y={286} s={0.7} knots={['#e2c993']} />
      </Felt>
      <Felt f={f}>
        <path d={MEADOW} fill="#b2ba8c" />
        <Stitch d={inset(MEADOW.split(' L900 600')[0], 7)} colour={CREAM} opacity={0.65} />
      </Felt>
    </>
  )
}

/** The front strip of meadow, over everything at the bottom, with french-knot flowers in it. */
export function Foreground({ f }: { f: string }) {
  const knots: Array<[number, number, string]> = [
    [24, 584, '#d6a3a0'],
    [36, 578, CREAM],
    [300, 586, '#e2c993'],
    [312, 580, '#d6a3a0'],
    [460, 590, CREAM],
    [472, 584, '#a99bbf'],
    [620, 578, '#d6a3a0'],
    [880, 580, '#e2c993'],
    [868, 588, CREAM],
    [150, 588, '#a99bbf'],
    [162, 582, '#e2c993'],
    [760, 586, '#d6a3a0'],
    [772, 592, CREAM],
  ]
  return (
    <Felt f={f}>
      <path d={FRONT} fill="#8f9c6b" />
      <Stitch d={inset(FRONT.split(' L900 600')[0], 6)} colour={CREAM} opacity={0.6} />
      {knots.map(([x, y, c], i) => (
        <Knot key={i} x={x} y={y} colour={c} />
      ))}
      {[
        [58, 594, '#d6a3a0'],
        [68, 596, CREAM],
        [228, 594, '#e2c993'],
        [384, 596, '#d6a3a0'],
        [540, 594, '#a99bbf'],
        [690, 596, '#e2c993'],
        [700, 592, CREAM],
        [830, 594, '#d6a3a0'],
      ].map(([x, y, c], i) => (
        <KnotFlower key={`f${i}`} x={x as number} y={y as number} colour={c as string} h={12} />
      ))}
    </Felt>
  )
}

/** Little french-knot flowers scattered over the meadow (fixed spots, clear of the pond, den and garden). */
export function MeadowKnots() {
  const knots: Array<[number, number, string]> = [
    [404, 404, '#d6a3a0'],
    [412, 398, CREAM],
    [640, 398, '#e2c993'],
    [30, 420, CREAM],
    [42, 414, '#d6a3a0'],
    [880, 400, '#a99bbf'],
    [470, 520, '#e2c993'],
    [580, 540, CREAM],
    [590, 534, '#d6a3a0'],
    [268, 410, '#a99bbf'],
    [612, 404, CREAM],
    [624, 410, '#a99bbf'],
    [890, 548, '#d6a3a0'],
    [16, 548, '#e2c993'],
    [430, 548, '#a99bbf'],
    [520, 470, CREAM],
  ]
  // stitched flowers in little clumps on the meadow and the hill behind it
  const flowers: Array<[number, number, string]> = [
    [636, 420, '#d6a3a0'],
    [644, 424, CREAM],
    [652, 419, '#e2c993'],
    [24, 440, '#a99bbf'],
    [32, 444, '#d6a3a0'],
    [880, 430, CREAM],
    [888, 436, '#d6a3a0'],
    [450, 540, '#e2c993'],
    [458, 545, '#d6a3a0'],
    [606, 556, '#a99bbf'],
    [614, 552, CREAM],
    [330, 322, '#d6a3a0'],
    [338, 326, '#e2c993'],
    [626, 300, CREAM],
    [634, 304, '#d6a3a0'],
    [190, 296, '#e2c993'],
  ]
  return (
    <g aria-hidden="true">
      {knots.map(([x, y, c], i) => (
        <Knot key={i} x={x} y={y} colour={c} r={2.3} />
      ))}
      {flowers.map(([x, y, c], i) => (
        <KnotFlower key={i} x={x} y={y} colour={c} h={8 + (i % 3) * 2} />
      ))}
    </g>
  )
}

/** The lane: an oat felt ribbon from the den through the village to the garden, stitched along its middle. */
export function Lane({ f }: { f: string }) {
  const d = 'M 290 540 C 400 470, 520 560, 700 500'
  return (
    <Felt f={f}>
      <path d={d} fill="none" stroke="#e3d4b3" strokeWidth={30} strokeLinecap="round" className="valley-lane" />
      <Stitch d={d} colour={BROWN} w={1.5} dash="6 6" opacity={0.6} />
    </Felt>
  )
}

/* ---- the pond --------------------------------------------------------------------------------- */

export const FISH = ['#d39c98', '#dfc28d', '#9fb79a', '#a99bbf', '#93aebd']

/** The pond's felt: a mossy bank, slate-blue water, stitched ripples, lily pads and reeds. */
export function PondFelt({ f, quiet }: { f: string; quiet: boolean }) {
  return (
    <>
      <Felt f={f}>
        <ellipse cx={160} cy={472} rx={134} ry={68} fill="#a79a78" />
        <ellipse cx={160} cy={470} rx={122} ry={58} fill="#7e9aa8" />
        <ellipse cx={154} cy={464} rx={96} ry={40} fill="#97b0bb" />
        <Stitch d="M 46 470 A 114 52 0 0 1 274 470" colour={CREAM} w={1.4} opacity={0.6} />
        {!quiet && (
          <>
            <Stitch d="M 70 494 Q 100 486 130 494" colour={CREAM} w={1.3} dash="4 3" opacity={0.7} />
            <Stitch d="M 190 446 Q 214 440 238 446" colour={CREAM} w={1.3} dash="4 3" opacity={0.7} />
          </>
        )}
      </Felt>
      <Felt f={f}>
        {/* lily pads, one with a dusty-rose flower */}
        <path d="M 236 492 m -15 0 a 15 9 0 1 0 30 0 a 15 9 0 1 0 -30 0 Z M 236 492 L 251 488 L 249 496 Z" fill="#8ea07a" fillRule="evenodd" />
        <path d="M 62 446 m -11 0 a 11 7 0 1 0 22 0 a 11 7 0 1 0 -22 0 Z" fill="#8ea07a" />
        <circle cx={232} cy={488} r={5} fill="#d6a3a0" />
        <circle cx={232} cy={488} r={2} fill="#efd9a8" />
        {/* reeds at the far bank */}
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${272 + i * 7} ${452 - (i % 2) * 6})`}>
            <path d={`M0 22 Q${i - 1} 0 ${(i - 1) * 3} -18`} stroke="#6f805a" strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <ellipse cx={(i - 1) * 2.4} cy={-10} rx={2.8} ry={7} fill="#8a6650" />
          </g>
        ))}
      </Felt>
    </>
  )
}

/** One felt fish. */
export function Fish({ colour }: { colour: string }) {
  return (
    <>
      <path d="M-7 0 L-15 -6 Q-13 0 -15 6 Z" fill={colour} />
      <ellipse rx={10} ry={5.6} fill={colour} />
      <Stitch d="M-4 -3 Q0 0 -4 3" colour={CREAM} w={1} dash="1.6 1.6" opacity={0.8} />
      <circle cx={5} cy={-1} r={1.2} fill={INK} />
    </>
  )
}

/* ---- the village ------------------------------------------------------------------------------ */

const WALLS = ['#ecd9c2', '#dde0d0', '#eddcb6', '#e2d2d8', '#d5dcc8', '#eccfc6', '#d3d9dc']
const ROOFS = ['#b27a6c', '#8a86a2', '#7b9380', '#a0826a', '#7c8f9c']

function indexOf(s: LaneStop): number {
  return s.kind === 'building' ? s.cottage.index : s.kind === 'treehouse' ? s.tree.index : s.kind === 'shop' ? s.shop.index : 0
}

/** Puffs of felt smoke from a chimney: three soft rounds, growing and fading as they rise. */
export function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="valley-smoke" aria-hidden="true">
      <circle cx={0} cy={-4} r={5} fill="#d8cdbd" opacity={0.95} />
      <circle cx={5} cy={-15} r={7} fill="#ddd3c4" opacity={0.85} />
      <circle cx={12} cy={-29} r={9} fill="#e3dacd" opacity={0.7} />
      <Stitch d="M-3 -6 A5 5 0 0 1 4 -8 M0 -18 A7 7 0 0 1 10 -20 M5 -33 A9 9 0 0 1 18 -34" colour={BROWN} w={0.9} dash="2 2.4" opacity={0.45} />
    </g>
  )
}

/** One building of the village street, cut from felt: stitched walls, a shingled roof, a cross-stitched window and a door with a button knob. */
export function House({ stop, x, y, smoke = false }: { stop: LaneStop; x: number; y: number; smoke?: boolean }) {
  const i = indexOf(stop)
  if (stop.kind === 'treehouse')
    return (
      <g transform={`translate(${x} ${y})`} data-kind="treehouse">
        <rect x={-4} y={8} width={8} height={36} rx={3} fill="#8a6f58" />
        <circle cx={-12} cy={8} r={15} fill="#71855e" />
        <circle cx={12} cy={8} r={15} fill="#71855e" />
        <circle cx={0} cy={-4} r={19} fill="#859a6c" />
        <rect x={-10} y={-6} width={20} height={15} rx={2} fill="#e2d0b0" />
        <path d="M-14 -5 L0 -18 L14 -5 Z" fill="#b27a6c" />
        <rect x={-3} y={0} width={6} height={9} rx={2.5} fill="#6d5a4a" />
        <Stitch d="M-8 -4 L8 -4" colour={BROWN} w={1} dash="2 2" />
      </g>
    )
  const shop = stop.kind === 'shop'
  const wall = shop ? mute(shopPalette(i).wall, 0.4) : WALLS[i % WALLS.length]
  const roof = shop ? mute(shopPalette(i).roof, 0.4) : ROOFS[i % ROOFS.length]
  return (
    <g transform={`translate(${x} ${y})`} data-kind={stop.kind}>
      {(!shop || smoke) && <rect x={9} y={-30} width={7} height={14} rx={1.5} fill="#9a7c66" />}
      {smoke && <Smoke x={12.5} y={-33} />}
      <rect x={-21} y={-7} width={42} height={39} rx={3} fill={wall} />
      <rect x={-17.5} y={-3.5} width={35} height={32} rx={2} fill="none" stroke={BROWN} strokeWidth={1.1} strokeDasharray="3 2.6" opacity={0.55} />
      <path d="M-27 -4 L0 -29 L27 -4 Q0 -1 -27 -4 Z" fill={roof} />
      <Stitch d="M-17 -10 Q0 -8 17 -10 M-9 -18 Q0 -16.5 9 -18" colour={CREAM} w={1.1} dash="2.6 2.4" opacity={0.75} />
      {shop ? (
        <>
          <path d={`M-22 3 L22 3 L22 10 ${[...Array(5)].map((_, k) => `Q${17.6 - k * 8.8} 15 ${13.2 - k * 8.8} 10`).join(' ')} L-22 10 Z`} fill={mute(shopPalette(i).awning[0], 0.4)} />
          <rect x={-8} y={3} width={8} height={7} fill={mute(shopPalette(i).awning[1], 0.4)} />
          <rect x={8} y={3} width={8} height={7} fill={mute(shopPalette(i).awning[1], 0.4)} />
        </>
      ) : (
        <g>
          <rect x={-15} y={3} width={10} height={10} rx={1.5} fill="#f3ead8" />
          <path d="M-10 3.5 L-10 12.5 M-14.5 8 L-5.5 8" stroke={BROWN} strokeWidth={1.1} opacity={0.75} />
        </g>
      )}
      <path d={shop ? 'M-5 32 L-5 19 Q0 14 5 19 L5 32 Z' : 'M3 32 L3 17 Q8.5 11.5 14 17 L14 32 Z'} fill="#6f8796" />
      <circle cx={shop ? 2.8 : 11.6} cy={25} r={1.3} fill="#d8b066" />
    </g>
  )
}

/* ---- the creature den and the creatures ------------------------------------------------------- */

/** The den: a mossy felt burrow with a round stitched door (warm when creatures live there), a mushroom and knots. */
export function DenFelt({ empty }: { empty: boolean }) {
  return (
    <>
      <path d="M294 476 Q292 398 342 392 Q394 398 392 476 Z" fill="#8a9a66" />
      <path d="M306 476 Q306 410 342 404 Q380 410 380 476" fill="none" stroke={CREAM} strokeWidth={1.4} strokeDasharray="4 4" opacity={0.6} />
      <circle cx={342} cy={450} r={20} fill="#b39878" />
      <circle cx={342} cy={452} r={15} fill={empty ? '#4f4252' : '#d9b77a'} />
      <circle cx={342} cy={450} r={17.5} fill="none" stroke={CREAM} strokeWidth={1.2} strokeDasharray="2.6 2.6" opacity={0.8} />
      {!empty && <circle cx={342} cy={452} r={7} fill="#e9cf98" opacity={0.7} />}
      <rect x={322} y={469} width={40} height={6} rx={3} fill="#a08766" />
      {/* a mushroom beside the door */}
      <rect x={374} y={458} width={5} height={12} rx={2} fill="#efe3cc" />
      <path d="M366 460 Q376 444 387 460 Z" fill="#c98d86" />
      <circle cx={372} cy={455} r={1.4} fill={CREAM} />
      <circle cx={379} cy={452} r={1.4} fill={CREAM} />
      <Knot x={312} y={420} colour="#e2c993" r={2.3} />
      <Knot x={320} y={412} colour="#d6a3a0" r={2.3} />
      <Knot x={366} y={414} colour={CREAM} r={2.3} />
    </>
  )
}

type Pet = { id: string; name: string; species: Parameters<typeof speciesById>[0]; shiny: boolean }

/** A felt creature of the valley in its species' colours (softened): a round body, a stitched tummy, ears, embroidered eyes and blush. */
export function Creature({ pet, still, spot, i, f }: { pet: Pet; still: boolean; spot: ReturnType<typeof wanderSpots>; i: number; f: string }) {
  const sp = speciesById(pet.species)
  const pal = pet.shiny ? sp.shinyPalette : sp.palette
  const body = mute(pal.body, 0.22)
  const belly = mute(pal.belly, 0.22)
  const accent = mute(pal.accent, 0.22)
  const style = {
    '--dx1': `${spot.dx1}px`,
    '--dy1': `${spot.dy1}px`,
    '--dx2': `${spot.dx2}px`,
    '--dy2': `${spot.dy2}px`,
    animationDelay: `${-i * 9}s`,
  } as CSSProperties
  return (
    <g transform={`translate(${spot.x} ${spot.y})`}>
      <g className={still ? 'valley-pet still' : 'valley-pet'} style={style} data-creature={pet.id}>
        <g filter={`url(#${f})`}>
          <ellipse cx={-7} cy={10} rx={4.5} ry={3} fill={accent} />
          <ellipse cx={7} cy={10} rx={4.5} ry={3} fill={accent} />
          <ellipse cx={0} cy={0} rx={15} ry={12} fill={body} />
          <ellipse cx={0} cy={3} rx={8.5} ry={6.5} fill={belly} />
          <ellipse cx={0} cy={3} rx={6.5} ry={4.6} fill="none" stroke={body} strokeWidth={1} strokeDasharray="2 2" />
          <ellipse cx={-7.5} cy={-21} rx={4} ry={5} fill={accent} />
          <ellipse cx={7.5} cy={-21} rx={4} ry={5} fill={accent} />
          <circle cx={0} cy={-13} r={10} fill={body} />
          <ellipse cx={0} cy={-10} rx={5} ry={3.6} fill={belly} />
        </g>
        <ellipse cx={-3.8} cy={-14.5} rx={1.4} ry={1.8} fill={INK} />
        <ellipse cx={3.8} cy={-14.5} rx={1.4} ry={1.8} fill={INK} />
        <circle cx={-6.6} cy={-10.5} r={1.9} fill="#d6a3a0" opacity={0.7} />
        <circle cx={6.6} cy={-10.5} r={1.9} fill="#d6a3a0" opacity={0.7} />
        <path d="M-1.4 -10.4 Q0 -9 1.4 -10.4" stroke={INK} strokeWidth={0.9} fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}

/* ---- the garden and the Choice tree ----------------------------------------------------------- */

/** The garden plot: a quilted soil patch with stitched rows, and its stepping stones joined by a strand of yarn. */
export function GardenPlot() {
  return (
    <>
      <path d="M 698 410 C 676 432, 668 448, 652 462 S 628 480, 622 496" fill="none" stroke="#c49a6c" strokeWidth={2.4} strokeLinecap="round" />
      {[0, 1, 2, 3].map((k) => (
        <ellipse key={k} cx={650 - k * 10} cy={452 + k * 14} rx={10} ry={5.6} fill="#b8b1a5" className="valley-stone" />
      ))}
      <rect x={670} y={410} width={200} height={120} rx={18} fill="#8f725c" />
      <rect x={677} y={417} width={186} height={106} rx={13} fill="none" stroke="#c7a988" strokeWidth={1.4} strokeDasharray="5 4" opacity={0.8} />
      {[448, 478, 508].map((y) => (
        <Stitch key={y} d={`M686 ${y} Q770 ${y - 4} 854 ${y}`} colour="#6f5644" w={1.6} dash="7 5" opacity={0.7} />
      ))}
    </>
  )
}

/** One felt flower of the garden: a stem, two leaves, five petals round a french-knot middle. */
export function Bloom({ colour }: { colour: string }) {
  return (
    <>
      <path d="M0 2 L0 22" stroke="#6f805a" strokeWidth={2.6} strokeLinecap="round" />
      <ellipse cx={-5} cy={14} rx={5} ry={2.4} fill="#859a6c" transform="rotate(-30 -5 14)" />
      <ellipse cx={5} cy={18} rx={5} ry={2.4} fill="#859a6c" transform="rotate(30 5 18)" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={5 * Math.cos((a * Math.PI) / 180)} cy={5 * Math.sin((a * Math.PI) / 180)} r={4.6} fill={colour} />
      ))}
      <Knot x={0} y={0} colour="#e2c993" r={3} />
    </>
  )
}

/** The Choice tree: a stitched trunk and a crown of stacked felt rounds in three greens, with felt fruit. */
export function ChoiceTreeFelt() {
  return (
    <>
      <path d="M836 304 L838 250 L846 250 L849 304 Q842 308 836 304 Z" fill="#8a6f58" />
      <Stitch d="M842 300 L842 256" colour={CREAM} w={1} dash="3 3" opacity={0.6} />
      <circle cx={816} cy={246} r={24} fill="#6f8360" />
      <circle cx={868} cy={246} r={24} fill="#6f8360" />
      <circle cx={842} cy={232} r={32} fill="#7f9469" />
      <circle cx={842} cy={208} r={22} fill="#93a77b" />
      <circle cx={826} cy={222} r={12} fill="#a3b58b" />
      <Stitch d="M818 236 A 26 26 0 0 1 842 206" colour={CREAM} w={1.2} dash="3 3" opacity={0.6} />
      {[
        [824, 244, '#d6a3a0'],
        [858, 236, '#e2c993'],
        [846, 258, '#d6a3a0'],
        [834, 214, '#e2c993'],
        [866, 214, '#c98d86'],
      ].map(([x, y, c], k) => (
        <g key={k}>
          <circle cx={x as number} cy={y as number} r={5.4} fill={c as string} />
          <path d={`M${x as number} ${(y as number) - 5} q1.5 -3 3.5 -3`} stroke="#6f805a" strokeWidth={1.2} fill="none" />
        </g>
      ))}
    </>
  )
}
