import type { ReactNode } from 'react'
import type { Season } from '#/lib/garden/seasons'
import type { SceneKind } from '#/lib/popupBook'

/**
 * The Pop-up book's cut paper (T-0237): every layer and piece is cut from muted, grainy paper,
 * with a slightly uneven edge and a soft shadow on the layer behind it. One defs block per book
 * holds the shared filters (`cut` for flat layers, `lift` for pieces that stand up, `grain` for
 * the paper's fibre), as in ValleyArt; nothing has a filter of its own.
 */

export interface Palette {
  sky: string
  far: string
  near: string
  ground: string
  accent: string
  warm: string
  roof: string
  stone: string
  stone2: string
  boards: string
  touch: string
  orb: string
  tree: string
}

/** Muted, cosy paper per season. */
export const PALETTE: Record<Season, Palette> = {
  winter: { sky: '#d3dde3', far: '#9fb2c2', near: '#ece6da', ground: '#f4efe6', accent: '#7d93a6', warm: '#e2b273', roof: '#8a6f72', stone: '#e5ddd0', stone2: '#cbc2b4', boards: '#4f6375', touch: '#fbf8f2', orb: '#f3ecd8', tree: '#6f8a7c' },
  spring: { sky: '#e9edd8', far: '#b9caa3', near: '#9fb48a', ground: '#c8d5ad', accent: '#d9a6a2', warm: '#ecd389', roof: '#c58985', stone: '#f0e6d4', stone2: '#ddd0b9', boards: '#7a9370', touch: '#f2c9c4', orb: '#f6e7b4', tree: '#8faa76' },
  summer: { sky: '#d4e5e1', far: '#8fb4b0', near: '#e4d0a6', ground: '#ecdbb8', accent: '#e2a07a', warm: '#f2c986', roof: '#cf8a6a', stone: '#f4ead8', stone2: '#e3d3b8', boards: '#5d8c89', touch: '#f6e2a6', orb: '#f3c98c', tree: '#7aa189' },
  autumn: { sky: '#eedfc8', far: '#c79462', near: '#8f9b6b', ground: '#b9a276', accent: '#b4623f', warm: '#d9a443', roof: '#a5573c', stone: '#efe3cf', stone2: '#d8c6a7', boards: '#784935', touch: '#c9733f', orb: '#efc27a', tree: '#b97a3e' },
}

const INK = '#4b3f36'
const CREAM = '#f7f0e2'

/** The one defs block: three shared filters and the fold's shadow. */
export function PopupDefs({ id }: { id: string }) {
  return (
    <defs>
      <filter id={`${id}-cut`} x="-4%" y="-6%" width="108%" height="116%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={2} seed={11} result="wob" />
        <feDisplacementMap in="SourceGraphic" in2="wob" scale={3.2} xChannelSelector="R" yChannelSelector="G" result="edge" />
        <feGaussianBlur in="edge" stdDeviation={2.6} result="blur" />
        <feOffset in="blur" dx={0.8} dy={3} result="off" />
        <feColorMatrix in="off" type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0.34 0" result="shadow" />
        {/* a light rim along the cut, where the paper's white core shows */}
        <feMorphology in="edge" operator="erode" radius={1} result="inner" />
        <feComposite in="edge" in2="inner" operator="out" result="rim" />
        <feColorMatrix in="rim" type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.94  0 0 0 0.45 0" result="rimLight" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="edge" />
          <feMergeNode in="rimLight" />
        </feMerge>
      </filter>
      <filter id={`${id}-lift`} x="-12%" y="-10%" width="124%" height="125%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={5} result="wob" />
        <feDisplacementMap in="SourceGraphic" in2="wob" scale={2.4} xChannelSelector="R" yChannelSelector="G" result="edge" />
        <feGaussianBlur in="edge" stdDeviation={4.5} result="blur" />
        <feOffset in="blur" dx={5} dy={7} result="off" />
        <feColorMatrix in="off" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.08  0 0 0 0.38 0" result="shadow" />
        <feGaussianBlur in="edge" stdDeviation={1.2} result="near" />
        <feOffset in="near" dx={1.2} dy={1.6} result="nearOff" />
        <feColorMatrix in="nearOff" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.08  0 0 0 0.3 0" result="contact" />
        <feMorphology in="edge" operator="erode" radius={0.8} result="inner" />
        <feComposite in="edge" in2="inner" operator="out" result="rim" />
        <feColorMatrix in="rim" type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.94  0 0 0 0.5 0" result="rimLight" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="contact" />
          <feMergeNode in="edge" />
          <feMergeNode in="rimLight" />
        </feMerge>
      </filter>
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={2} result="fine" />
        <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0 0.2  0.5 0 0 0 -0.16" result="specks" />
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves={2} seed={9} result="cloud" />
        <feColorMatrix in="cloud" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.25  0 0.22 0 0 -0.06" result="mottle" />
        <feMerge>
          <feMergeNode in="mottle" />
          <feMergeNode in="specks" />
        </feMerge>
      </filter>
      {/* the shadow into the fold, on the left page (its right edge) and the right page (its left edge) */}
      <linearGradient id={`${id}-foldR`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#5a4632" stopOpacity="0" />
        <stop offset="0.75" stopColor="#5a4632" stopOpacity="0.1" />
        <stop offset="1" stopColor="#3d2e20" stopOpacity="0.36" />
      </linearGradient>
      <linearGradient id={`${id}-foldL`} x1="1" x2="0" y1="0" y2="0">
        <stop offset="0" stopColor="#5a4632" stopOpacity="0" />
        <stop offset="0.75" stopColor="#5a4632" stopOpacity="0.1" />
        <stop offset="1" stopColor="#3d2e20" stopOpacity="0.36" />
      </linearGradient>
      {/* a night piece's soft glow (T-0226) */}
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#ffd77e" stopOpacity="0.85" />
        <stop offset="0.45" stopColor="#ffc95e" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffc95e" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-hinge`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#3d2e20" stopOpacity="0.3" />
        <stop offset="1" stopColor="#3d2e20" stopOpacity="0" />
      </linearGradient>
    </defs>
  )
}

/** A group through one of the shared filters. */
export function Paper({ f, children }: { f: string; children: ReactNode }) {
  return <g filter={`url(#${f})`}>{children}</g>
}

/* ---- the season's backdrop: sky panel, far hills with trees, near hills ----------------------- */

/** A hill line from x0 to x1 around height y, bumpy by `amp`, closed to `bottom`. */
function hills(x0: number, x1: number, y: number, amp: number, bumps: number, bottom: number, phase = 0): string {
  const step = (x1 - x0) / bumps
  let d = `M${x0} ${bottom} L${x0} ${y + Math.sin(phase) * amp}`
  for (let i = 0; i < bumps; i++) {
    const xa = x0 + step * (i + 0.5)
    const xb = x0 + step * (i + 1)
    d += ` Q${xa} ${y - amp * (1 + 0.6 * Math.sin(phase + i * 1.7))} ${xb} ${y + amp * 0.3 * Math.cos(phase + i)}`
  }
  return `${d} L${x1} ${bottom} Z`
}

/** A little tree on the far hills, as the season wears it. */
function FarTree({ x, y, s, season, P }: { x: number; y: number; s: number; season: Season; P: Palette }) {
  const t = `translate(${x} ${y}) scale(${s})`
  if (season === 'winter')
    return (
      <g transform={t}>
        <path d="M0 -46 L13 -18 L7 -18 L16 0 L-16 0 L-7 -18 L-13 -18 Z" fill={P.tree} />
        <path d="M0 -46 L7 -32 L-7 -32 Z M-8 -18 L8 -18 L4 -13 L-4 -13 Z" fill={CREAM} opacity={0.9} />
        <rect x={-2} y={0} width={4} height={6} fill={INK} opacity={0.5} />
      </g>
    )
  const crown = season === 'spring' ? P.accent : season === 'autumn' ? P.tree : P.tree
  return (
    <g transform={t}>
      <rect x={-2} y={-16} width={4} height={22} fill="#8a7058" />
      <circle cx={0} cy={-28} r={15} fill={crown} />
      <circle cx={-9} cy={-20} r={9} fill={crown} />
      <circle cx={9} cy={-21} r={10} fill={crown} />
      {season === 'spring' && <circle cx={4} cy={-32} r={5} fill={CREAM} opacity={0.7} />}
    </g>
  )
}

/*
 * A page is 500 × 600 paper units. What stands up is cut as separate layers (sky, far hills,
 * near hills, then the scenes and books), each drawn from its own fold line at the bottom
 * (y = its height); the page itself is printed flat (`PagePrint`).
 */

/** The sky panel that stands at the back of a page, w × h: sky, clouds, the touches and the sun or moon. */
export function SkyPanel({ w, h, season, P, f, seed, orb, risen, children }: { w: number; h: number; season: Season; P: Palette; f: string; seed: number; orb: boolean; risen: boolean; children?: ReactNode }) {
  const moon = season === 'winter' || season === 'autumn'
  return (
    <g>
      <Paper f={`${f}-cut`}>
        <path d={`M0 ${h} V14 Q0 0 14 0 H${w - 14} Q${w} 0 ${w} 14 V${h} Z`} fill={P.sky} />
      </Paper>
      {orb && (
        <g className={`popup-orb${risen ? ' is-risen' : ''}`}>
          <Paper f={`${f}-cut`}>
            <circle cx={w * 0.74} cy={h - 66} r={32} fill={P.orb} />
            {moon ? <circle cx={w * 0.74 + 13} cy={h - 74} r={27} fill={P.sky} /> : null}
            {!moon && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d={`M${w * 0.74 - 3} ${h - 66 - 40} L${w * 0.74} ${h - 66 - 50} L${w * 0.74 + 3} ${h - 66 - 40} Z`} fill={P.orb} transform={`rotate(${a} ${w * 0.74} ${h - 66})`} />)}
          </Paper>
        </g>
      )}
      <Paper f={`${f}-cut`}>
        {[0.26, 0.62].map((k, i) => {
          const cx = w * k
          const cy = 70 + i * 46 + (seed % 3) * 8
          return (
            <path key={k} d={`M${cx - 58} ${cy} Q${cx - 50} ${cy - 22} ${cx - 26} ${cy - 18} Q${cx - 12} ${cy - 40} ${cx + 12} ${cy - 28} Q${cx + 36} ${cy - 36} ${cx + 44} ${cy - 12} Q${cx + 62} ${cy - 8} ${cx + 58} ${cy} Z`} fill="#fbf8f1" opacity={0.9} />
          )
        })}
      </Paper>
      {children}
    </g>
  )
}

/** The far hills with their little trees, a layer w × h. */
export function FarHills({ w, h, season, P, f, seed }: { w: number; h: number; season: Season; P: Palette; f: string; seed: number }) {
  const trees = [0.1, 0.3, 0.52, 0.74, 0.9].map((k, i) => ({ x: w * k, s: 0.75 + ((seed + i * 3) % 4) * 0.12 }))
  return (
    <Paper f={`${f}-cut`}>
      <path d={hills(0, w, 62, 24, 3, h, seed)} fill={P.far} />
      {trees.map((t, i) => (
        <FarTree key={i} x={t.x} y={58 + Math.sin(seed + i * 2.1) * 14} s={t.s} season={season} P={P} />
      ))}
    </Paper>
  )
}

/** The near hills, a layer w × h. */
export function NearHills({ w, h, P, f, seed }: { w: number; h: number; P: Palette; f: string; seed: number }) {
  return (
    <Paper f={`${f}-cut`}>
      <path d={hills(0, w, 34, 16, 2, h, seed + 2)} fill={P.near} stroke={P.far} strokeOpacity={0.55} strokeWidth={2} />
    </Paper>
  )
}

/**
 * The flat page, 500 × 600, printed: paper with an uneven edge, the meadow the pieces stand on,
 * a shadow toward the fold (`fold`: which side the spine is on), and the grain. `children` are
 * printed on it too (ground patches and name ribbons).
 */
export function PagePrint({ P, f, fold, children }: { P: Palette; f: string; fold: 'left' | 'right'; children?: ReactNode }) {
  const edge = 'M2 8 Q130 0 250 6 Q370 0 498 8 L498 592 Q370 584 250 594 Q130 584 2 592 Z'
  return (
    <svg className="popup-print" viewBox="0 0 500 600" preserveAspectRatio="none" aria-hidden="true">
      <path d={edge} fill="#f6efe1" />
      <path d="M0 270 Q120 250 250 262 Q380 250 500 268 V600 H0 Z" fill={P.ground} opacity={0.75} />
      <path d="M0 270 Q120 250 250 262 Q380 250 500 268" fill="none" stroke={P.near} strokeWidth={3} opacity={0.35} />
      {/* a winding printed path through the meadow */}
      <path d="M180 600 Q220 520 300 470 Q360 430 320 380 Q300 350 330 300" fill="none" stroke="#fbf6ea" strokeWidth={14} strokeLinecap="round" opacity={0.5} />
      {children}
      <rect x={0} y={0} width={500} height={600} filter={`url(#${f}-grain)`} className="popup-grain" />
      <rect x={fold === 'right' ? 380 : 0} y={0} width={120} height={600} fill={`url(#${f}-${fold === 'right' ? 'foldR' : 'foldL'})`} />
    </svg>
  )
}

/* ---- reading-day touches --------------------------------------------------------------------- */

/** A touch's spot on a sky panel w wide: an even scatter over its upper part (y 18 to 190). */
export function touchSpot(i: number, w: number): { x: number; y: number; r: number; s: number } {
  const fx = (0.5 + i * 0.7548776662) % 1
  const fy = (0.5 + i * 0.569840291) % 1
  return { x: 16 + fx * (w - 32), y: 18 + fy * 172, r: (i * 47) % 360, s: 0.7 + ((i * 13) % 7) * 0.08 }
}

/** One paper touch: a snowflake, a blossom, a star or a leaf. */
export function Touch({ season, P, x, y, r, s }: { season: Season; P: Palette; x: number; y: number; r: number; s: number }) {
  const t = `translate(${x} ${y}) rotate(${r}) scale(${s})`
  if (season === 'winter')
    return (
      <g transform={t}>
        <path d="M0 -10 L2 -3 L8.7 -5 L3.5 0 L8.7 5 L2 3 L0 10 L-2 3 L-8.7 5 L-3.5 0 L-8.7 -5 L-2 -3 Z" fill={P.touch} />
      </g>
    )
  if (season === 'spring')
    return (
      <g transform={t}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5.4} fill={P.touch} transform={`rotate(${a})`} />
        ))}
        <circle r={2.4} fill={P.warm} />
      </g>
    )
  if (season === 'summer')
    return (
      <g transform={t}>
        <path d="M0 -9 L2.4 -3 L8.6 -2.8 L3.8 1.2 L5.4 7.4 L0 3.8 L-5.4 7.4 L-3.8 1.2 L-8.6 -2.8 L-2.4 -3 Z" fill={P.touch} />
      </g>
    )
  return (
    <g transform={t}>
      <path d="M0 -10 Q8 -2 0 10 Q-8 -2 0 -10 Z" fill={P.touch} />
      <path d="M0 -8 L0 9" stroke={INK} strokeWidth={0.8} opacity={0.35} />
    </g>
  )
}

/* ---- the scenes: a piece per finished book, drawn back to front ------------------------------- */

type Draw = (P: Palette, season: Season, open: boolean) => ReactNode

/** A door that a pull-tab swings open (17 Dec 2026): warm light behind it, the door folding back to its hinge. */
const door = (d: string, fill: string, open: boolean, P: Palette) => (
  <g>
    <path d={d} fill={P.warm} />
    <path d={d} fill={INK} opacity={0.18} />
    <path d={d} fill={fill} className={`popup-door${open ? ' is-open' : ''}`} />
  </g>
)

const crenels = (x0: number, x1: number, y: number, fill: string, w = 9, gap = 6, h = 10) => {
  const out: ReactNode[] = []
  for (let x = x0; x + w <= x1 + 0.5; x += w + gap) out.push(<rect key={x} x={x} y={y - h} width={w} height={h} fill={fill} />)
  return out
}
const win = (x: number, y: number, w: number, h: number, fill: string) => (
  <g>
    <path d={`M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z`} fill={fill} />
    <path d={`M${x + w / 2} ${y + 2} V${y + h}`} stroke={INK} strokeWidth={1} opacity={0.35} />
  </g>
)
const roof = (x0: number, x1: number, y: number, top: number, fill: string) => <path d={`M${x0} ${y} L${(x0 + x1) / 2} ${top} L${x1} ${y} Z`} fill={fill} />

const CASTLE: Record<number, Draw> = {
  8: (P) => (
    <g>
      <rect x={-12} y={-215} width={24} height={215} fill={P.stone2} />
      {roof(-18, 18, -213, -258, P.roof)}
      {win(-5, -190, 10, 16, P.warm)}
    </g>
  ),
  2: (P) => (
    <g>
      <rect x={-94} y={-165} width={36} height={165} fill={P.stone2} />
      {roof(-100, -52, -163, -212, P.roof)}
      {win(-81, -140, 10, 18, P.warm)}
      {win(-81, -96, 10, 18, INK)}
    </g>
  ),
  5: (P) => (
    <g>
      <rect x={58} y={-150} width={36} height={150} fill={P.stone2} />
      {roof(52, 100, -148, -194, P.roof)}
      {win(71, -124, 10, 18, P.warm)}
    </g>
  ),
  1: (P, _s, open) => (
    <g>
      <rect x={-48} y={-125} width={96} height={125} fill={P.stone} />
      {crenels(-48, 48, -124, P.stone)}
      {win(-30, -100, 14, 24, P.warm)}
      {win(16, -100, 14, 24, P.warm)}
      {door('M-15 0 V-30 A15 15 0 0 1 15 -30 V0 Z', '#7a5c44', open, P)}
    </g>
  ),
  7: (P) => (
    <g>
      <rect x={18} y={-178} width={22} height={56} fill={P.stone} />
      {roof(14, 44, -176, -210, P.accent)}
      {win(25, -164, 8, 12, P.warm)}
    </g>
  ),
  4: (P) => (
    <g>
      <rect x={-112} y={-46} width={224} height={46} fill={P.stone2} />
      {crenels(-112, 112, -45, P.stone2, 10, 7, 9)}
      <path d="M-112 -20 H112" stroke={INK} strokeWidth={0.8} opacity={0.15} />
    </g>
  ),
  3: (P) => (
    <g>
      <rect x={-28} y={-72} width={56} height={72} fill={P.stone} />
      {crenels(-28, 28, -71, P.stone, 8, 4, 9)}
      <path d="M-17 0 V-34 A17 17 0 0 1 17 -34 V0 Z" fill={INK} opacity={0.8} />
      {[-10, -3, 4, 11].map((x) => (
        <path key={x} d={`M${x} -46 V0`} stroke={P.warm} strokeWidth={1.6} opacity={0.8} />
      ))}
      <path d="M-17 -24 H17 M-17 -12 H17" stroke={P.warm} strokeWidth={1.4} opacity={0.8} />
    </g>
  ),
  6: (P) => (
    <g transform="translate(0 -17)">
      <ellipse cx={0} cy={10} rx={96} ry={9} fill={P.accent} opacity={0.85} />
      <path d="M-74 10 Q0 -20 74 10 L74 16 Q0 -10 -74 16 Z" fill={P.stone2} />
      <path d="M-60 5 V13 M-30 -3 V7 M0 -6 V4 M30 -3 V7 M60 5 V13" stroke={INK} strokeWidth={1} opacity={0.25} />
    </g>
  ),
}

const TOWN: Record<number, Draw> = {
  6: (P) => (
    <g>
      <rect x={-15} y={-200} width={30} height={200} fill={P.stone2} />
      {roof(-21, 21, -198, -238, P.roof)}
      <circle cx={0} cy={-170} r={10} fill={CREAM} />
      <path d="M0 -170 V-177 M0 -170 H5" stroke={INK} strokeWidth={1.4} />
    </g>
  ),
  7: (P) => (
    <g>
      <rect x={-118} y={-58} width={42} height={58} fill={P.stone} />
      {roof(-124, -70, -56, -86, P.accent)}
      {win(-104, -42, 12, 16, P.warm)}
    </g>
  ),
  8: (P, season) => (
    <g>
      <rect x={96} y={-50} width={6} height={50} fill="#8a7058" />
      {season === 'winter' ? (
        <g>
          <path d="M99 -140 L124 -82 L112 -82 L128 -44 L70 -44 L86 -82 L74 -82 Z" fill={P.tree} />
          <path d="M99 -140 L111 -112 L87 -112 Z" fill={CREAM} opacity={0.9} />
        </g>
      ) : (
        <g fill={P.tree}>
          <circle cx={99} cy={-86} r={26} />
          <circle cx={82} cy={-66} r={17} />
          <circle cx={116} cy={-66} r={18} />
        </g>
      )}
    </g>
  ),
  2: (P) => (
    <g>
      <rect x={-90} y={-96} width={52} height={96} fill={P.stone} />
      {roof(-96, -32, -94, -128, P.roof)}
      <path d="M-92 -44 H-36 L-40 -32 H-88 Z" fill={P.accent} />
      <path d="M-81 -44 L-79 -32 M-70 -44 L-69 -32 M-59 -44 L-59 -32 M-48 -44 L-49 -32" stroke={CREAM} strokeWidth={3} />
      <rect x={-80} y={-28} width={30} height={28} fill={INK} opacity={0.7} />
      {win(-80, -82, 12, 18, P.warm)}
      {win(-60, -82, 12, 18, P.warm)}
    </g>
  ),
  4: (P) => (
    <g>
      <rect x={38} y={-142} width={46} height={142} fill={P.stone2} />
      {roof(34, 88, -140, -186, P.roof)}
      {[-120, -88, -56].map((y) => (
        <g key={y}>
          {win(46, y, 10, 16, P.warm)}
          {win(64, y, 10, 16, P.warm)}
        </g>
      ))}
      <rect x={54} y={-24} width={14} height={24} fill={INK} opacity={0.7} />
    </g>
  ),
  1: (P, _s, open) => (
    <g>
      <rect x={14} y={-150} width={10} height={30} fill={P.roof} />
      <rect x={-36} y={-110} width={72} height={110} fill={P.stone} />
      {roof(-44, 44, -108, -152, P.roof)}
      {win(-24, -88, 14, 20, P.warm)}
      {win(10, -88, 14, 20, P.warm)}
      {door('M-9 0 V-26 A9 9 0 0 1 9 -26 V0 Z', P.accent, open, P)}
      <circle cx={5} cy={-14} r={1.4} fill={INK} />
    </g>
  ),
  5: (P) => (
    <g transform="translate(0 -17)">
      <ellipse cx={-62} cy={12} rx={44} ry={7} fill={P.accent} opacity={0.75} />
      <path d="M-98 12 Q-62 -14 -26 12 L-26 17 Q-62 -6 -98 17 Z" fill={P.stone2} />
    </g>
  ),
  3: (P) => (
    <g>
      <rect x={58} y={-78} width={4} height={78} fill={INK} opacity={0.75} />
      <circle cx={60} cy={-84} r={13} fill={P.warm} opacity={0.35} />
      <path d="M52 -78 H68 L64 -92 H56 Z" fill={INK} opacity={0.75} />
      <rect x={56} y={-90} width={8} height={10} fill={P.warm} />
    </g>
  ),
}

const SHIP: Record<number, Draw> = {
  5: (P) => (
    <g>
      <circle cx={-82} cy={-196} r={22} fill={P.orb} />
      <circle cx={-88} cy={-202} r={4} fill={P.stone2} />
      <circle cx={-76} cy={-188} r={3} fill={P.stone2} />
    </g>
  ),
  6: (P) => (
    <g>
      <circle cx={86} cy={-176} r={24} fill={P.accent} />
      <ellipse cx={86} cy={-176} rx={40} ry={8} fill="none" stroke={P.warm} strokeWidth={4} transform="rotate(-14 86 -176)" />
    </g>
  ),
  8: (P) => (
    <g>
      <path d="M-120 -96 Q-90 -110 -64 -126 Q-86 -104 -118 -88 Z" fill={P.warm} opacity={0.85} />
      <circle cx={-64} cy={-126} r={7} fill={P.orb} />
    </g>
  ),
  7: (P) => (
    <g transform="translate(92 -96) rotate(-20)">
      <rect x={-6} y={-6} width={12} height={12} fill={P.stone2} />
      <rect x={-26} y={-4} width={16} height={8} fill={P.accent} />
      <rect x={10} y={-4} width={16} height={8} fill={P.accent} />
    </g>
  ),
  1: (P) => (
    <g>
      <path d="M-26 0 L-20 -18 M26 0 L20 -18" stroke={INK} strokeWidth={3} opacity={0.6} />
      <path d="M0 -222 C26 -190 32 -120 28 -44 L-28 -44 C-32 -120 -26 -190 0 -222 Z" fill={P.stone} />
      <path d="M0 -222 C13 -206 19 -192 21 -180 L-21 -180 C-19 -192 -13 -206 0 -222 Z" fill={P.roof} />
      <rect x={-22} y={-50} width={44} height={8} fill={P.stone2} />
    </g>
  ),
  2: (P) => (
    <g fill={P.accent}>
      <path d="M-28 -96 L-56 -40 L-56 -26 L-28 -44 Z" />
      <path d="M28 -96 L56 -40 L56 -26 L28 -44 Z" />
      <path d="M-3 -80 L3 -80 L4 -40 L-4 -40 Z" opacity={0.7} />
    </g>
  ),
  3: (P) =>
    [-150, -120, -90].map((y) => (
      <g key={y}>
        <circle cx={0} cy={y} r={9} fill={INK} opacity={0.55} />
        <circle cx={0} cy={y} r={6.5} fill={P.warm} />
      </g>
    )),
  4: (P) => (
    <g>
      <path d="M-16 -44 Q-12 -14 0 -2 Q12 -14 16 -44 Z" fill={P.warm} />
      <path d="M-8 -44 Q-5 -24 0 -14 Q5 -24 8 -44 Z" fill={CREAM} />
    </g>
  ),
}

const GARDEN: Record<number, Draw> = {
  4: (P, season) => (
    <g>
      <rect x={78} y={-96} width={9} height={96} fill="#8a7058" />
      <path d="M82 -70 L58 -92" stroke="#8a7058" strokeWidth={5} />
      <g fill={season === 'winter' ? P.far : P.tree}>
        <circle cx={82} cy={-140} r={36} />
        <circle cx={56} cy={-112} r={24} />
        <circle cx={108} cy={-112} r={26} />
      </g>
      {season !== 'winter' && [[70, -150], [96, -126], [60, -116], [90, -156]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} fill={season === 'autumn' ? P.warm : P.accent} />)}
    </g>
  ),
  8: (P) => (
    <g>
      <path d="M50 -90 V-34 M70 -90 V-34" stroke={INK} strokeWidth={1.2} opacity={0.6} />
      <rect x={45} y={-36} width={30} height={6} rx={2} fill={P.accent} />
    </g>
  ),
  6: (P) => (
    <g>
      <rect x={-118} y={-34} width={36} height={34} fill={P.stone2} />
      <path d="M-114 -34 V-70 M-86 -34 V-70" stroke="#8a7058" strokeWidth={3} />
      {roof(-124, -76, -66, -88, P.roof)}
      <ellipse cx={-100} cy={-34} rx={18} ry={4} fill={INK} opacity={0.4} />
    </g>
  ),
  1: (P, _s, open) => (
    <g>
      <rect x={-22} y={-132} width={10} height={26} fill={P.stone2} />
      <rect x={-72} y={-80} width={84} height={80} fill={P.stone} />
      <path d="M-82 -76 Q-30 -142 22 -76 Z" fill={P.warm} />
      <path d="M-70 -84 Q-30 -128 10 -84" fill="none" stroke="#8a7058" strokeWidth={1.2} opacity={0.4} />
      {win(-60, -60, 16, 20, P.warm)}
      {door('M-20 0 V-34 A10 10 0 0 1 0 -34 V0 Z', P.accent, open, P)}
    </g>
  ),
  2: (P) => (
    <g>
      <path d="M22 0 V-70 A22 22 0 0 1 66 -70 V0" fill="none" stroke="#8a7058" strokeWidth={5} />
      {[[22, -40], [22, -64], [30, -88], [44, -94], [58, -88], [66, -64], [66, -40], [22, -16], [66, -16]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={6} fill={P.tree} />
          <circle cx={x + 2} cy={y - 1} r={3.6} fill={P.accent} />
        </g>
      ))}
    </g>
  ),
  5: (P) => (
    <g fill={CREAM}>
      <rect x={-120} y={-20} width={240} height={4} opacity={0.9} />
      <rect x={-120} y={-10} width={240} height={4} opacity={0.9} />
      {Array.from({ length: 17 }, (_, i) => -118 + i * 14.6).map((x) => (
        <path key={x} d={`M${x} 0 V-24 L${x + 3.5} -30 L${x + 7} -24 V0 Z`} stroke={P.stone2} strokeWidth={0.6} />
      ))}
    </g>
  ),
  3: (P) => (
    <g>
      <rect x={-46} y={-26} width={44} height={6} fill={P.roof} />
      <rect x={-46} y={-40} width={44} height={5} fill={P.roof} />
      <path d="M-42 -20 V0 M-6 -20 V0 M-42 -40 V-26 M-6 -40 V-26" stroke={INK} strokeWidth={2.4} opacity={0.65} />
    </g>
  ),
  7: (P) => (
    <g>
      <path d="M50 2 Q80 -26 110 2 Z" fill="#8a7058" opacity={0.85} />
      {[[60, -6], [70, -14], [80, -18], [90, -14], [100, -6], [75, -6], [88, -6]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4.4} fill={[P.accent, P.warm, CREAM][i % 3]} />
      ))}
    </g>
  ),
}

/** Back to front: what stands behind is drawn first. */
const ORDER: Record<SceneKind, readonly number[]> = {
  castle: [8, 2, 5, 1, 7, 4, 3, 6],
  town: [6, 7, 8, 2, 4, 1, 5, 3],
  ship: [5, 6, 8, 7, 1, 2, 3, 4],
  garden: [4, 8, 6, 1, 2, 5, 3, 7],
}
const DRAW: Record<SceneKind, Record<number, Draw>> = { castle: CASTLE, town: TOWN, ship: SHIP, garden: GARDEN }

/** The order a scene's pieces are drawn in (piece numbers, back to front). */
export const drawOrder = (kind: SceneKind) => ORDER[kind]

/** Piece n of a scene of this kind; `open`: its door is pulled open. */
export function ScenePiece({ kind, n, P, season, open = false }: { kind: SceneKind; n: number; P: Palette; season: Season; open?: boolean }) {
  return <>{DRAW[kind][n]?.(P, season, open)}</>
}

/**
 * Which standing layer a piece is cut on, back (0) to front (2): a pop-up scene stands in three
 * rows, each folding up from its own line on the page (17 Dec 2026). A piece that sits on
 * another (the castle's turret on its keep) is on the same row.
 */
const ROWS: Record<SceneKind, Record<number, 0 | 1 | 2>> = {
  castle: { 8: 0, 2: 0, 5: 0, 1: 1, 7: 1, 4: 2, 3: 2, 6: 2 },
  town: { 6: 0, 7: 0, 8: 0, 2: 1, 4: 1, 1: 2, 5: 2, 3: 2 },
  ship: { 5: 0, 6: 0, 8: 0, 7: 0, 1: 1, 2: 1, 3: 1, 4: 1 },
  garden: { 4: 0, 8: 0, 6: 1, 1: 1, 2: 1, 5: 2, 3: 2, 7: 2 },
}
export const pieceRow = (kind: SceneKind, n: number): 0 | 1 | 2 => ROWS[kind][n] ?? 1

/** Where a finished series' pennant flies, from its highest piece. */
export function pennantSpot(kind: SceneKind, pieces: number): { x: number; y: number; n: number } {
  const tops: Record<SceneKind, Array<[number, number, number]>> = {
    castle: [[8, 0, -258], [2, -76, -212], [1, 0, -136]],
    town: [[6, 0, -238], [4, 61, -186], [1, 0, -152]],
    ship: [[1, 0, -222]],
    garden: [[1, -17, -132]],
  }
  const t = tops[kind].find(([n]) => n <= pieces) ?? tops[kind].at(-1)!
  return { x: t[1], y: t[2], n: t[0] }
}

export function Pennant({ x, y, P }: { x: number; y: number; P: Palette }) {
  return (
    <g>
      <path d={`M${x} ${y} V${y - 34}`} stroke={INK} strokeWidth={1.6} />
      <path d={`M${x} ${y - 34} L${x + 30} ${y - 27} L${x} ${y - 19} Z`} fill={P.accent} />
      <path d={`M${x + 4} ${y - 30} L${x + 18} ${y - 27} L${x + 4} ${y - 24} Z`} fill={CREAM} opacity={0.7} />
    </g>
  )
}

/** A paper burst behind a series finished this season. */
export function Burst({ x, y, P }: { x: number; y: number; P: Palette }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M-5 -34 L0 -62 L5 -34 Z" fill={i % 2 ? P.warm : P.accent} transform={`rotate(${i * 30})`} opacity={0.9} />
      ))}
      <circle r={9} fill={P.orb} />
    </g>
  )
}

/** A little open paper book in its cover colour, on a paper tab. */
export function OpenBook({ cover, P }: { cover: string; P: Palette }) {
  return (
    <g>
      <path d="M-30 0 L-26 -12 L26 -12 L30 0 Z" fill={P.stone2} />
      <path d="M-56 -10 L-54 -66 Q-27 -76 0 -64 Q27 -76 54 -66 L56 -10 Q27 -20 0 -8 Q-27 -20 -56 -10 Z" fill={cover} />
      <path d="M-50 -14 L-49 -64 Q-24 -72 0 -60 L0 -12 Q-24 -22 -50 -14 Z" fill={CREAM} />
      <path d="M50 -14 L49 -64 Q24 -72 0 -60 L0 -12 Q24 -22 50 -14 Z" fill="#f1e8d6" />
      <path d="M-46 -18 L-45 -62 Q-23 -69 -2 -58" fill="none" stroke="#e6dcc6" strokeWidth={1.2} />
      {[0, 1, 2, 3].map((k) => (
        <g key={k} opacity={0.3} stroke={INK} strokeWidth={1}>
          <path d={`M-40 ${-50 + k * 8} Q-24 ${-55 + k * 8} -8 ${-49 + k * 8}`} fill="none" />
          <path d={`M8 ${-49 + k * 8} Q24 ${-55 + k * 8} 40 ${-50 + k * 8}`} fill="none" />
        </g>
      ))}
      <path d="M2 -60 V-30 L6 -36 L10 -30 V-62" fill={P.accent} />
    </g>
  )
}

/** A paper ribbon with a name, under a scene. */
export function Ribbon({ x, y, text, P }: { x: number; y: number; text: string; P: Palette }) {
  const label = text.length > 24 ? `${text.slice(0, 23)}…` : text
  const w = Math.max(90, label.length * 8.4 + 34)
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <path d={`M${-w / 2 - 14} 2 L${-w / 2} -12 L${-w / 2} 16 Z M${w / 2 + 14} 2 L${w / 2} -12 L${w / 2} 16 Z`} fill={P.stone2} />
      <rect x={-w / 2} y={-12} width={w} height={26} rx={3} fill={CREAM} />
      <text x={0} y={6} textAnchor="middle" fontSize={15} fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fill={INK}>
        {label}
      </text>
    </g>
  )
}

/* ---- night pieces (T-0226, Hanna 17 December 2026) ------------------------------------------- */

/** The warm light of a night piece: its lit paper and its post. */
export const NIGHT_LIGHT = { lit: '#ffe39c', post: '#6b5a4c' }

/** The soft glow behind a lit part: a halo outside the cut filter, in the defs' `glow` gradient. */
function NightGlow({ x, y, r, f }: { x: number; y: number; r: number; f: string }) {
  return <circle className="popup-night-glow" cx={x} cy={y} r={r} fill={`url(#${f}-glow)`} />
}

const starPath = (x: number, y: number, s: number) =>
  `M${x} ${y - 8 * s} L${x + 2.3 * s} ${y - 2.6 * s} L${x + 7.8 * s} ${y - 2.4 * s} L${x + 3.4 * s} ${y + 1.2 * s} L${x + 4.9 * s} ${y + 6.8 * s} L${x} ${y + 3.5 * s} L${x - 4.9 * s} ${y + 6.8 * s} L${x - 3.4 * s} ${y + 1.2 * s} L${x - 7.8 * s} ${y - 2.4 * s} L${x - 2.3 * s} ${y - 2.6 * s} Z`

/** Where a night piece's light sits, above its fold line (y 0); moons and stars stand on sticks `tall` (0..1) higher. */
export function nightLightAt(kind: 'window' | 'lantern' | 'moon' | 'stars', tall: number): Array<{ x: number; y: number; r: number }> {
  if (kind === 'window') return [{ x: 0, y: -16, r: 24 }]
  if (kind === 'lantern') return [{ x: 0, y: -53, r: 24 }]
  const top = -58 - tall * 26
  if (kind === 'moon') return [{ x: 0, y: top, r: 24 }]
  return [
    { x: -6, y: top, r: 18 },
    { x: 8, y: top + 18, r: 15 },
  ]
}

/** The halos of a night piece, drawn behind the paper. */
export function NightPieceGlow({ kind, tall, f }: { kind: 'window' | 'lantern' | 'moon' | 'stars'; tall: number; f: string }) {
  return (
    <>
      {nightLightAt(kind, tall).map((l, i) => (
        <NightGlow key={i} {...l} f={f} />
      ))}
    </>
  )
}

/**
 * One night piece standing on the night row's fold line (y 0), cut from paper like the rest: a
 * little house with a lit window, a lantern on a post, or a little moon or two stars on paper
 * sticks. `tall` (0..1) lifts the moon and the stars, so a row of them doesn't stand in a line.
 */
export function NightPieceArt({ kind, P, tall }: { kind: 'window' | 'lantern' | 'moon' | 'stars'; P: Palette; tall: number }) {
  const L = NIGHT_LIGHT
  if (kind === 'window')
    return (
      <g>
        <path d="M-16 0 V-26 L0 -40 L16 -26 V0 Z" fill={P.stone2} />
        <path d="M-19 -24 L0 -42 L19 -24 L16 -22 L0 -37 L-16 -22 Z" fill={P.roof} />
        <rect x={-6} y={-22} width={12} height={12} rx={1} fill={L.lit} />
        <path d="M0 -22 V-10 M-6 -16 H6" stroke={P.stone2} strokeWidth={1.6} />
      </g>
    )
  if (kind === 'lantern')
    return (
      <g>
        <rect x={-2} y={-46} width={4} height={46} fill={L.post} />
        <path d="M-8 0 H8 L5 -5 H-5 Z" fill={L.post} />
        <path d="M-7 -60 L7 -60 L6 -46 L-6 -46 Z" fill={L.lit} />
        <path d="M-9 -60 L0 -68 L9 -60 Z M-7 -47 H7 V-44 H-7 Z" fill={L.post} />
      </g>
    )
  const top = -58 - tall * 26
  if (kind === 'moon')
    return (
      <g>
        <path d={`M-0.8 0 V${top + 10} H0.8 V0 Z`} fill={P.stone2} />
        <path d={`M3 ${top - 12} A12 12 0 0 0 3 ${top + 12} A6 12 0 0 1 3 ${top - 12} Z`} fill={L.lit} />
      </g>
    )
  return (
    <g>
      <path d={`M-6.6 0 V${top + 6} H-5.4 V0 Z M7.4 0 V${top + 22} H8.6 V0 Z`} fill={P.stone2} />
      <path d={`${starPath(-6, top, 1.3)} ${starPath(8, top + 18, 0.95)}`} fill={L.lit} />
    </g>
  )
}
