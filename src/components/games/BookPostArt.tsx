import type { ReactNode } from 'react'
import { BUILDINGS } from '#/lib/surprise'
import type { VillagerInfo } from '#/lib/surprise'
import { RIBBONS, SEALS, STAMPS, paperAt } from '#/lib/bookPost/catalog'
import type { Home } from '#/lib/bookPost/catalog'
import type { Sender, Wrapping } from '#/lib/bookPost/wishes'
import { VillagerFigure } from '../VillagerArt'

/**
 * Book post's drawings (Hanna, 5 December 2026, T-0168): our own flat pastel art, like Packing
 * and the felt villagers. The village post office, the parcels with their papers, ribbons, stamps
 * and wax seals, the 16 post friends and the postcard fronts. Every drawing is decoration
 * (aria-hidden): what it shows is always said in words next to it.
 */

const EYE = '#4a3b52'
const PINK = '#f4b8c6'

/* ---- papers ---------------------------------------------------------------------------------- */

const star = (x: number, y: number, r: number) => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
}
const heart = (x: number, y: number, s: number) => `M${x} ${y + s * 0.9} C${x - s * 1.4} ${y} ${x - s * 0.6} ${y - s} ${x} ${y - s * 0.25} C${x + s * 0.6} ${y - s} ${x + s * 1.4} ${y} ${x} ${y + s * 0.9}Z`
const flower = (x: number, y: number, r: number, petal: string, middle: string) => (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx={x + r * Math.cos((a * Math.PI) / 180)} cy={y + r * Math.sin((a * Math.PI) / 180)} r={r * 0.75} fill={petal} />
    ))}
    <circle cx={x} cy={y} r={r * 0.6} fill={middle} />
  </g>
)

/** The pattern of paper `i` as an SVG <pattern> with this id. */
export function PaperPattern({ id, paper }: { id: string; paper: number }) {
  const p = paperAt(paper)
  const S = 24
  let tile: ReactNode = null
  switch (p.name) {
    case 'kraft':
      tile = (
        <>
          <path d="M0 7H24M0 19H24" stroke={p.fg} strokeWidth={0.8} opacity={0.6} />
          <circle cx={6} cy={13} r={0.8} fill={p.fg} />
          <circle cx={18} cy={3} r={0.6} fill={p.fg2} />
        </>
      )
      break
    case 'flowers':
    case 'blossom':
      tile = (
        <>
          {flower(7, 7, 2.6, p.fg, p.fg2)}
          {flower(19, 18, 2, p.fg, p.fg2)}
        </>
      )
      break
    case 'polka dots':
      tile = (
        <>
          <circle cx={6} cy={6} r={3.2} fill={p.fg} />
          <circle cx={18} cy={18} r={3.2} fill={p.fg} />
        </>
      )
      break
    case 'stars':
      tile = (
        <>
          <path d={star(7, 7, 4)} fill={p.fg} />
          <path d={star(19, 18, 2.4)} fill={p.fg2} />
        </>
      )
      break
    case 'stripes':
      tile = (
        <>
          <rect x={0} y={0} width={7} height={S} fill={p.fg} />
          <rect x={13} y={0} width={3} height={S} fill={p.fg2} />
        </>
      )
      break
    case 'gingham':
      tile = (
        <>
          <rect x={0} y={0} width={12} height={S} fill={p.fg} opacity={0.5} />
          <rect x={0} y={0} width={S} height={12} fill={p.fg} opacity={0.5} />
        </>
      )
      break
    case 'botanical':
      tile = (
        <>
          <path d="M4 20 Q12 12 20 4" stroke={p.fg} strokeWidth={1.2} fill="none" />
          <ellipse cx={9} cy={13} rx={3.2} ry={1.6} fill={p.fg} transform="rotate(-60 9 13)" />
          <ellipse cx={14} cy={10} rx={3.2} ry={1.6} fill={p.fg2} transform="rotate(20 14 10)" />
          <ellipse cx={17} cy={5} rx={2.6} ry={1.4} fill={p.fg} transform="rotate(-60 17 5)" />
        </>
      )
      break
    case 'marbled':
      tile = (
        <>
          <path d="M0 6 Q6 2 12 6 T24 6" stroke={p.fg} strokeWidth={2.4} fill="none" />
          <path d="M0 15 Q6 11 12 15 T24 15" stroke={p.fg2} strokeWidth={3.2} fill="none" />
          <path d="M0 21 Q6 18 12 21 T24 21" stroke={p.fg} strokeWidth={1} fill="none" />
        </>
      )
      break
    case 'maps':
      tile = (
        <>
          <path d="M3 5 q4 -3 7 0 q2 4 -3 5 q-5 0 -4 -5Z" fill={p.fg} />
          <path d="M14 15 q5 -3 8 1 q0 5 -5 5 q-4 -1 -3 -6Z" fill={p.fg} />
          <path d="M8 10 Q12 14 15 14" stroke={p.fg2} strokeWidth={0.9} strokeDasharray="1.6 1.4" fill="none" />
        </>
      )
      break
    case 'hearts':
      tile = (
        <>
          <path d={heart(7, 7, 3.4)} fill={p.fg} />
          <path d={heart(19, 18, 2.4)} fill={p.fg2} />
        </>
      )
      break
    case 'snowflakes and holly':
      tile = (
        <>
          <path d="M7 2V12M2.7 4.5L11.3 9.5M2.7 9.5L11.3 4.5" stroke={p.fg} strokeWidth={1.2} strokeLinecap="round" />
          <ellipse cx={17} cy={18} rx={3.4} ry={1.6} fill="#7fae7a" transform="rotate(-30 17 18)" />
          <ellipse cx={21} cy={18} rx={3.4} ry={1.6} fill="#7fae7a" transform="rotate(30 21 18)" />
          <circle cx={19} cy={16.4} r={1.4} fill={p.fg2} />
        </>
      )
      break
    case 'lemons':
      tile = (
        <>
          <ellipse cx={8} cy={9} rx={4.6} ry={3.4} fill={p.fg} />
          <ellipse cx={13} cy={6} rx={2.4} ry={1.1} fill={p.fg2} transform="rotate(-30 13 6)" />
          <ellipse cx={19} cy={19} rx={3} ry={2.2} fill={p.fg} />
        </>
      )
      break
    case 'autumn leaves':
      tile = (
        <>
          <path d="M7 3 Q12 7 7 13 Q2 7 7 3Z" fill={p.fg} />
          <path d="M18 13 Q23 17 18 23 Q13 17 18 13Z" fill={p.fg2} />
        </>
      )
      break
    case 'Sinterklaas':
      tile = (
        <>
          <path d="M3 12 L7 3 L11 12Z" fill={p.fg} />
          <path d="M7 5V11M5 8H9" stroke={p.fg2} strokeWidth={1} />
          <circle cx={17} cy={17} r={1.6} fill="#b5835a" />
          <circle cx={21} cy={21} r={1.3} fill="#b5835a" />
          <circle cx={15} cy={22} r={1.2} fill="#b5835a" />
        </>
      )
      break
    case 'Christmas':
      tile = (
        <>
          <path d="M7 2 L12 11 H2Z" fill={p.fg} />
          <rect x={6} y={11} width={2} height={2} fill="#a8774f" />
          <circle cx={18} cy={18} r={2.6} fill={p.fg2} />
          <rect x={17.2} y={14.4} width={1.6} height={1.4} fill="#c9a13b" />
        </>
      )
      break
  }
  return (
    <pattern id={id} width={S} height={S} patternUnits="userSpaceOnUse" patternTransform={p.name === 'stripes' ? 'rotate(45)' : undefined}>
      <rect width={S} height={S} fill={p.bg} />
      {tile}
    </pattern>
  )
}

/** A little square of paper, for the paper choices. */
export function PaperSwatch({ paper, uid }: { paper: number; uid: string }) {
  const id = `bp-paper-${uid}`
  return (
    <svg className="bp-swatch-art" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <PaperPattern id={id} paper={paper} />
      </defs>
      <rect x={2} y={2} width={44} height={44} rx={8} fill={`url(#${id})`} stroke="rgba(74,53,40,0.25)" />
    </svg>
  )
}

/* ---- stamps and seals ------------------------------------------------------------------------ */

function StampMotif({ motif, ink }: { motif: string; ink: string }) {
  switch (motif) {
    case 'rose':
      return (
        <g>
          <path d="M24 30 V44" stroke="#7fae7a" strokeWidth={2} />
          <ellipse cx={19} cy={38} rx={4} ry={2} fill="#7fae7a" transform="rotate(-30 19 38)" />
          <circle cx={24} cy={24} r={8} fill={ink} />
          <circle cx={24} cy={24} r={5} fill="#f2a7bb" />
          <path d="M21 24 q3 -4 6 0 q-3 3 -6 0" fill={ink} />
        </g>
      )
    case 'tulip':
      return (
        <g>
          <path d="M24 30 V44" stroke="#7fae7a" strokeWidth={2} />
          <path d="M16 18 L20 23 L24 16 L28 23 L32 18 Q32 32 24 32 Q16 32 16 18Z" fill={ink} />
        </g>
      )
    case 'daisy':
      return (
        <g>
          <path d="M24 32 V44" stroke="#7fae7a" strokeWidth={2} />
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse key={i} cx={24} cy={17} rx={2.2} ry={6} fill="#ffffff" transform={`rotate(${i * 36} 24 24)`} />
          ))}
          <circle cx={24} cy={24} r={4} fill={ink} />
        </g>
      )
    case 'forget':
      return (
        <g>
          {flower(17, 20, 3.4, ink, '#f7d774')}
          {flower(30, 26, 3, ink, '#f7d774')}
          {flower(21, 34, 2.6, ink, '#f7d774')}
        </g>
      )
    case 'sunflower':
      return (
        <g>
          <path d="M24 32 V44" stroke="#7fae7a" strokeWidth={2} />
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} cx={24} cy={15} rx={2.4} ry={5} fill={ink} transform={`rotate(${i * 30} 24 24)`} />
          ))}
          <circle cx={24} cy={24} r={5} fill="#8a5a3c" />
        </g>
      )
    case 'robin':
    case 'bluetit':
    case 'goldfinch':
    case 'owl': {
      const body = motif === 'robin' ? '#b88b6a' : motif === 'bluetit' ? ink : motif === 'goldfinch' ? '#f2d24c' : ink
      const belly = motif === 'robin' ? ink : motif === 'bluetit' ? '#f7dc6f' : motif === 'goldfinch' ? '#fff3c4' : '#f3e3c8'
      return (
        <g>
          <path d="M14 40 H34" stroke="#a8854c" strokeWidth={2} strokeLinecap="round" />
          <ellipse cx={24} cy={28} rx={10} ry={11} fill={body} />
          <ellipse cx={25} cy={31} rx={6} ry={7} fill={belly} />
          {motif === 'owl' ? (
            <>
              <circle cx={20} cy={24} r={3.4} fill="#fffaf0" />
              <circle cx={28} cy={24} r={3.4} fill="#fffaf0" />
              <circle cx={20} cy={24} r={1.4} fill={EYE} />
              <circle cx={28} cy={24} r={1.4} fill={EYE} />
              <path d="M23 27 h2 l-1 2Z" fill="#f2b45f" />
            </>
          ) : (
            <>
              <circle cx={28} cy={23} r={1.3} fill={EYE} />
              <path d="M33 25 l4 1 l-4 1Z" fill="#e8a33c" />
              {motif === 'goldfinch' && <path d="M27 18 q4 -1 6 4 q-4 1 -6 -4" fill="#d9534f" />}
              <path d="M15 28 q4 6 10 6" stroke={motif === 'goldfinch' ? '#3d3a40' : 'rgba(0,0,0,0.2)'} strokeWidth={2} fill="none" />
            </>
          )}
        </g>
      )
    }
    case 'swallow':
      return (
        <g>
          <path d="M8 22 Q18 20 24 28 Q30 20 40 22 Q32 26 28 32 L24 40 L20 32 Q16 26 8 22Z" fill={ink} />
          <ellipse cx={24} cy={30} rx={3} ry={4} fill="#f6e7d3" />
          <circle cx={24} cy={26} r={2.4} fill="#d9775a" />
        </g>
      )
    case 'open':
      return (
        <g>
          <path d="M8 18 Q16 14 24 18 V40 Q16 36 8 40Z" fill="#fffaf0" stroke={ink} strokeWidth={1.4} />
          <path d="M40 18 Q32 14 24 18 V40 Q32 36 40 40Z" fill="#fffaf0" stroke={ink} strokeWidth={1.4} />
          <path d="M12 23 H20M12 27 H20M28 23 H36M28 27 H36M12 31 H18" stroke={ink} strokeWidth={1} opacity={0.6} />
        </g>
      )
    case 'stack':
      return (
        <g>
          <rect x={12} y={34} width={24} height={6} rx={1} fill={ink} />
          <rect x={14} y={27} width={21} height={6} rx={1} fill="#9fc3b4" />
          <rect x={11} y={20} width={22} height={6} rx={1} fill="#f2a7bb" />
          <rect x={15} y={13} width={18} height={6} rx={1} fill="#c8b1ee" />
        </g>
      )
    case 'mug':
      return (
        <g>
          <rect x={10} y={34} width={20} height={6} rx={1} fill="#c8b1ee" />
          <rect x={24} y={22} width={12} height={12} rx={2} fill={ink} />
          <path d="M36 25 q5 0 5 3.5 t-5 3.5" stroke={ink} strokeWidth={2} fill="none" />
          <path d="M28 19 q-2 -3 0 -6 M32 19 q-2 -3 0 -6" stroke="rgba(120,100,110,0.6)" strokeWidth={1.2} fill="none" />
        </g>
      )
    case 'quill':
      return (
        <g>
          <path d="M34 8 Q20 16 16 36 Q26 26 34 8Z" fill="#fffaf0" stroke={ink} strokeWidth={1.2} />
          <path d="M34 8 L17 35" stroke={ink} strokeWidth={1} />
          <rect x={14} y={34} width={12} height={8} rx={2} fill={ink} />
        </g>
      )
    case 'shelf':
      return (
        <g>
          <rect x={8} y={38} width={32} height={3} fill={ink} />
          {['#f2a7bb', '#9fc3b4', '#c8b1ee', '#f7d774', '#8fb8e0'].map((c, i) => (
            <rect key={i} x={10 + i * 6} y={i % 2 ? 22 : 18} width={5} height={i % 2 ? 16 : 20} rx={1} fill={c} />
          ))}
        </g>
      )
    case 'blossom':
      return (
        <g>
          <path d="M8 40 Q20 30 40 12" stroke="#8a6a52" strokeWidth={2} fill="none" />
          {flower(18, 30, 3, ink, '#fff3c4')}
          {flower(30, 20, 3, ink, '#fff3c4')}
          {flower(36, 30, 2.4, '#f9d0de', '#fff3c4')}
        </g>
      )
    case 'sun':
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={23} y={8} width={2.4} height={7} rx={1.2} fill={ink} transform={`rotate(${i * 45} 24 26)`} />
          ))}
          <circle cx={24} cy={26} r={9} fill={ink} />
        </g>
      )
    case 'leaf':
      return (
        <g>
          <path d="M24 8 Q38 20 24 42 Q10 20 24 8Z" fill={ink} />
          <path d="M24 12 V44 M24 22 L18 18 M24 28 L30 23 M24 33 L18 29" stroke="#fbecd9" strokeWidth={1.2} fill="none" />
        </g>
      )
    case 'snow':
      return (
        <g stroke={ink} strokeWidth={2} strokeLinecap="round">
          <path d="M24 10 V40 M11 17.5 L37 32.5 M11 32.5 L37 17.5" />
          <path d="M20 12 L24 16 L28 12 M20 38 L24 34 L28 38" fill="none" />
        </g>
      )
    case 'cottage':
      return (
        <g>
          <rect x={12} y={24} width={24} height={18} fill="#fffaf0" />
          <path d="M8 26 L24 12 L40 26Z" fill={ink} />
          <rect x={21} y={32} width={6} height={10} fill="#a97f5a" />
          <rect x={14} y={28} width={5} height={5} fill="#a9c9dd" />
          <rect x={29} y={28} width={5} height={5} fill="#a9c9dd" />
        </g>
      )
    case 'windmill':
      return (
        <g>
          <path d="M19 42 L21 22 H27 L29 42Z" fill="#fffaf0" stroke={ink} strokeWidth={1} />
          <g transform="rotate(20 24 20)" fill={ink}>
            <rect x={23} y={6} width={2} height={28} />
            <rect x={10} y={19} width={28} height={2} />
            <rect x={25} y={7} width={5} height={11} opacity={0.6} />
            <rect x={18} y={22} width={5} height={11} opacity={0.6} />
          </g>
          <circle cx={24} cy={20} r={2} fill={EYE} />
        </g>
      )
    case 'lighthouse':
      return (
        <g>
          <path d="M18 42 L20 16 H28 L30 42Z" fill="#fffaf0" />
          <path d="M19.4 24 H28.6 L29 30 H19Z M18.6 36 H29.4 L29.8 42 H18.2Z" fill={ink} />
          <rect x={19} y={10} width={10} height={6} fill="#f7d774" />
          <path d="M18 10 L24 5 L30 10Z" fill={ink} />
        </g>
      )
    case 'bakery':
      return (
        <g>
          <rect x={10} y={22} width={28} height={20} fill="#fffaf0" />
          <path d="M8 16 H40 V22 H8Z" fill={ink} />
          <path d="M8 22 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0" fill={ink} />
          <ellipse cx={24} cy={34} rx={8} ry={4} fill="#d9a873" />
          <path d="M19 33 l2 2 M23 32 l2 2 M27 33 l2 2" stroke="#b5835a" strokeWidth={1} />
        </g>
      )
    case 'postbox':
      return (
        <g>
          <path d="M16 42 V18 Q16 10 24 10 Q32 10 32 18 V42Z" fill={ink} />
          <rect x={19} y={20} width={10} height={2.4} rx={1} fill="#4a3b52" />
          <rect x={20} y={27} width={8} height={6} rx={1} fill="#fffaf0" />
          <rect x={14} y={40} width={20} height={3} fill="#963229" />
        </g>
      )
  }
  return null
}

/** A stamp with its perforated edge. `uid` keeps its mask apart from other stamps on the page. */
export function StampArt({ stamp, uid, size = 44 }: { stamp: number; uid: string; size?: number }) {
  const s = STAMPS[stamp] ?? STAMPS[0]
  const mask = `bp-perf-${uid}`
  const holes: ReactNode[] = []
  for (let x = 4; x <= 44; x += 5) holes.push(<circle key={`t${x}`} cx={x} cy={0} r={1.6} />, <circle key={`b${x}`} cx={x} cy={56} r={1.6} />)
  for (let y = 4; y <= 52; y += 5) holes.push(<circle key={`l${y}`} cx={0} cy={y} r={1.6} />, <circle key={`r${y}`} cx={48} cy={y} r={1.6} />)
  return (
    <svg className="bp-stamp-art" viewBox="0 0 48 56" width={size} height={(size * 56) / 48} aria-hidden="true">
      <defs>
        <mask id={mask}>
          <rect width={48} height={56} fill="#fff" />
          <g fill="#000">{holes}</g>
        </mask>
      </defs>
      <g mask={`url(#${mask})`}>
        <rect width={48} height={56} fill="#fffdf8" />
        <rect x={4} y={4} width={40} height={48} fill={s.bg} />
        <g transform="translate(0 2)">
          <StampMotif motif={s.motif} ink={s.ink} />
        </g>
      </g>
    </svg>
  )
}

/** A wax seal's drawing in a 40 × 40 box, as a group (for parcels and postcards). */
export function SealShape({ seal, x = 0, y = 0, r = 20 }: { seal: number; x?: number; y?: number; r?: number }) {
  const c = SEALS[seal] ?? SEALS[0]
  const blob = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI / 6) * i
    const rr = r * (i % 2 ? 0.92 : 1)
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return (
    <g>
      <polygon points={blob} fill={c.colour} />
      <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={c.dark} strokeWidth={r * 0.1} />
      <path d={heart(x, y + r * 0.05, r * 0.28)} fill={c.dark} />
    </g>
  )
}

export function SealArt({ seal, size = 40 }: { seal: number; size?: number }) {
  return (
    <svg className="bp-seal-art" viewBox="-22 -22 44 44" width={size} height={size} aria-hidden="true">
      <SealShape seal={seal} />
    </svg>
  )
}

export function RibbonSwatch({ ribbon }: { ribbon: number }) {
  const r = RIBBONS[ribbon] ?? RIBBONS[0]
  return (
    <svg className="bp-swatch-art" viewBox="0 0 48 48" aria-hidden="true">
      <rect x={2} y={2} width={44} height={44} rx={8} fill="#fffaf0" stroke="rgba(74,53,40,0.2)" />
      <Bow x={24} y={26} r={r.colour} edge={r.edge} lace={r.name === 'lace'} twine={r.name === 'twine'} size={1.2} />
    </svg>
  )
}

function Bow({ x, y, r, edge, lace, twine, size = 1 }: { x: number; y: number; r: string; edge: string; lace?: boolean; twine?: boolean; size?: number }) {
  const s = size
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 L-4 12 L-1 11 Z M0 0 L4 12 L1 11 Z" fill={r} stroke={edge} strokeWidth={0.8} />
      <path d="M0 0 C-6 -10 -16 -6 -14 0 C-12 6 -5 4 0 0Z" fill={r} stroke={edge} strokeWidth={twine ? 1.2 : 0.8} strokeDasharray={lace ? '1.4 1' : undefined} />
      <path d="M0 0 C6 -10 16 -6 14 0 C12 6 5 4 0 0Z" fill={r} stroke={edge} strokeWidth={twine ? 1.2 : 0.8} strokeDasharray={lace ? '1.4 1' : undefined} />
      <circle r={2.6} fill={edge} />
    </g>
  )
}

/* ---- the parcel ------------------------------------------------------------------------------ */

/**
 * The parcel as a group in a w × h box (top-left at 0, 0): plain cardboard until a paper is chosen,
 * then the ribbon with a bow, the stamp top right and the wax seal bottom left.
 */
export function ParcelShape({ wrap, uid, w = 120, h = 84 }: { wrap: Partial<Wrapping>; uid: string; w?: number; h?: number }) {
  const paperId = `bp-pp-${uid}`
  const rb = wrap.ribbon === undefined ? null : RIBBONS[wrap.ribbon]
  const rw = Math.max(5, w * 0.07)
  return (
    <g>
      <defs>{wrap.paper !== undefined && <PaperPattern id={paperId} paper={wrap.paper} />}</defs>
      <rect x={0} y={h * 0.08} width={w} height={h * 0.92} rx={5} fill="rgba(74,53,40,0.12)" transform="translate(3 3)" />
      <rect x={0} y={0} width={w} height={h} rx={5} fill={wrap.paper !== undefined ? `url(#${paperId})` : '#d9a873'} stroke="rgba(74,53,40,0.35)" strokeWidth={1.4} />
      {wrap.paper === undefined && <path d={`M${w / 2} 0 V${h * 0.4}`} stroke="#c28f5a" strokeWidth={4} />}
      {rb && (
        <g>
          <rect x={w * 0.42} y={0} width={rw} height={h} fill={rb.colour} stroke={rb.edge} strokeWidth={0.8} strokeDasharray={rb.name === 'lace' ? '2 1.4' : undefined} />
          <rect x={0} y={h * 0.5 - rw / 2} width={w} height={rw} fill={rb.colour} stroke={rb.edge} strokeWidth={0.8} strokeDasharray={rb.name === 'lace' ? '2 1.4' : undefined} />
          <Bow x={w * 0.42 + rw / 2} y={h * 0.5} r={rb.colour} edge={rb.edge} lace={rb.name === 'lace'} twine={rb.name === 'twine'} size={w / 100} />
        </g>
      )}
      {wrap.stamp !== undefined && (
        <g transform={`translate(${w - w * 0.26} ${h * 0.07})`}>
          <svg width={w * 0.2} height={w * 0.2 * (56 / 48)} viewBox="0 0 48 56" overflow="visible">
            <StampInline stamp={wrap.stamp} uid={`${uid}-st`} />
          </svg>
        </g>
      )}
      {wrap.seal !== undefined && <SealShape seal={wrap.seal} x={w * 0.18} y={h * 0.76} r={w * 0.075} />}
    </g>
  )
}

/** A stamp drawn inside another SVG. */
function StampInline({ stamp, uid }: { stamp: number; uid: string }) {
  const s = STAMPS[stamp] ?? STAMPS[0]
  return (
    <g>
      <rect width={48} height={56} fill="#fffdf8" stroke="rgba(74,53,40,0.25)" strokeWidth={1.4} strokeDasharray="2.4 2" />
      <rect x={4} y={4} width={40} height={48} fill={s.bg} />
      <g transform="translate(0 2)" data-uid={uid}>
        <StampMotif motif={s.motif} ink={s.ink} />
      </g>
    </g>
  )
}

/* ---- the 16 post friends --------------------------------------------------------------------- */

const COLOURS: Record<string, { main: string; belly: string; dark: string }> = {
  fox: { main: '#f2a66b', belly: '#fff3e4', dark: '#c9784a' },
  duck: { main: '#f8e39a', belly: '#fff7d6', dark: '#e2bf5a' },
  bear: { main: '#c79a74', belly: '#f1dcc4', dark: '#9c7252' },
  cat: { main: '#c9bfd9', belly: '#f2eef8', dark: '#9a8fb0' },
  squirrel: { main: '#d89a6a', belly: '#f8e6d2', dark: '#b07448' },
  deer: { main: '#d9b38c', belly: '#f6e9d8', dark: '#a8835e' },
  raccoon: { main: '#b3afb8', belly: '#ecebee', dark: '#5f5966' },
  frog: { main: '#a9d6a0', belly: '#e8f5e2', dark: '#78ad6f' },
  puffin: { main: '#5b6175', belly: '#fbfaf7', dark: '#3e4354' },
  otter: { main: '#b88f6e', belly: '#ecd9c6', dark: '#8a6648' },
  crab: { main: '#f2a093', belly: '#fbd9d2', dark: '#d9776a' },
  turtle: { main: '#b5dcae', belly: '#e9f5e4', dark: '#7fae7a' },
  sheep: { main: '#fbf7f0', belly: '#ffffff', dark: '#6d6170' },
  pig: { main: '#f6c1cc', belly: '#fde3e8', dark: '#e3949f' },
  goat: { main: '#eee6d6', belly: '#faf6ee', dark: '#a8997e' },
  hen: { main: '#fbf6ee', belly: '#ffffff', dark: '#e8c98a' },
}

function Face({ y = 41, dx = 8, nose, colour }: { y?: number; dx?: number; nose?: string; colour?: string }) {
  return (
    <g>
      <circle cx={50 - dx} cy={y} r={2.9} fill={EYE} />
      <circle cx={50 + dx} cy={y} r={2.9} fill={EYE} />
      <circle cx={51 - dx} cy={y - 1} r={0.9} fill="#ffffff" />
      <circle cx={51 + dx} cy={y - 1} r={0.9} fill="#ffffff" />
      <circle cx={50 - dx - 7} cy={y + 9} r={3.4} fill={PINK} opacity={0.65} />
      <circle cx={50 + dx + 7} cy={y + 9} r={3.4} fill={PINK} opacity={0.65} />
      {nose !== 'none' && <ellipse cx={50} cy={y + 6.5} rx={2.4} ry={1.8} fill={nose ?? EYE} />}
      {nose !== 'none' && <path d={`M47 ${y + 10} q3 2.5 6 0`} fill="none" stroke={colour ?? EYE} strokeWidth={1} strokeLinecap="round" />}
    </g>
  )
}

const Whiskers = ({ y = 49, c }: { y?: number; c: string }) => <path d={`M40 ${y} H28 M40 ${y + 2.5} L29 ${y + 5} M60 ${y} H72 M60 ${y + 2.5} L71 ${y + 5}`} stroke={c} strokeWidth={0.7} strokeLinecap="round" />

/** A post friend in a 100 × 100 box, feet at the bottom. */
export function FriendFigure({ animal }: { animal: string }) {
  const c = COLOURS[animal] ?? COLOURS.bear
  const body = <ellipse cx={50} cy={74} rx={24} ry={23} fill={c.main} />
  const belly = <ellipse cx={50} cy={80} rx={14} ry={15} fill={c.belly} />
  const head = <circle cx={50} cy={42} r={20} fill={c.main} />
  const feet = (
    <>
      <ellipse cx={40} cy={97} rx={8} ry={3.5} fill={c.dark} />
      <ellipse cx={60} cy={97} rx={8} ry={3.5} fill={c.dark} />
    </>
  )
  switch (animal) {
    case 'fox':
      return (
        <g>
          <path d="M70 88 Q98 80 90 56 Q84 72 66 76Z" fill={c.main} />
          <path d="M90 56 Q92 64 86 68 Q86 60 90 56Z" fill={c.belly} />
          <path d="M32 32 L30 12 L46 25Z" fill={c.main} />
          <path d="M68 32 L70 12 L54 25Z" fill={c.main} />
          <path d="M34 28 L33 18 L42 25Z" fill={c.dark} />
          <path d="M66 28 L67 18 L58 25Z" fill={c.dark} />
          {body}
          {belly}
          {head}
          <path d="M32 46 Q50 66 68 46 Q60 54 50 54 Q40 54 32 46Z" fill={c.belly} />
          {feet}
          <Face />
        </g>
      )
    case 'duck':
      return (
        <g>
          {body}
          {belly}
          <ellipse cx={30} cy={74} rx={7} ry={13} fill={c.dark} transform="rotate(12 30 74)" />
          {head}
          <path d="M48 22 q2 -6 6 -4 q-4 1 -3 5" fill={c.dark} />
          <ellipse cx={40} cy={97} rx={8} ry={3.5} fill="#f2a35e" />
          <ellipse cx={60} cy={97} rx={8} ry={3.5} fill="#f2a35e" />
          <Face nose="none" />
          <ellipse cx={50} cy={49} rx={8} ry={3.6} fill="#f2a35e" />
          <path d="M43 49 H57" stroke="#d9874a" strokeWidth={0.8} />
        </g>
      )
    case 'bear':
      return (
        <g>
          <circle cx={33} cy={26} r={8} fill={c.main} />
          <circle cx={67} cy={26} r={8} fill={c.main} />
          <circle cx={33} cy={26} r={4} fill={c.belly} />
          <circle cx={67} cy={26} r={4} fill={c.belly} />
          {body}
          {belly}
          {head}
          <ellipse cx={50} cy={49} rx={8} ry={6} fill={c.belly} />
          {feet}
          <Face />
        </g>
      )
    case 'cat':
      return (
        <g>
          <path d="M72 92 Q92 92 88 72 Q86 64 92 60" fill="none" stroke={c.main} strokeWidth={5} strokeLinecap="round" />
          <path d="M33 30 L32 14 L45 25Z" fill={c.main} />
          <path d="M67 30 L68 14 L55 25Z" fill={c.main} />
          <path d="M35 27 L35 19 L41 25Z" fill={PINK} />
          <path d="M65 27 L65 19 L59 25Z" fill={PINK} />
          {body}
          {belly}
          {head}
          {feet}
          <Face nose="#e68ea6" />
          <Whiskers c={c.dark} />
        </g>
      )
    case 'squirrel':
      return (
        <g>
          <path d="M66 94 Q100 92 96 60 Q94 34 74 40 Q88 46 84 62 Q80 78 66 76Z" fill={c.dark} />
          <path d="M80 50 Q90 56 86 70" stroke={c.main} strokeWidth={3} fill="none" opacity={0.6} />
          <path d="M34 30 L32 14 L44 24Z" fill={c.main} />
          <path d="M66 30 L68 14 L56 24Z" fill={c.main} />
          <path d="M32 14 l-2 -4 l4 2Z M68 14 l2 -4 l-4 2Z" fill={c.dark} />
          {body}
          {belly}
          {head}
          {feet}
          <Face />
        </g>
      )
    case 'deer':
      return (
        <g>
          <path d="M38 24 L34 10 M34 14 L28 10 M62 24 L66 10 M66 14 L72 10" stroke="#a8835e" strokeWidth={2.4} strokeLinecap="round" />
          <ellipse cx={28} cy={32} rx={9} ry={4.5} fill={c.main} transform="rotate(-25 28 32)" />
          <ellipse cx={72} cy={32} rx={9} ry={4.5} fill={c.main} transform="rotate(25 72 32)" />
          <ellipse cx={28} cy={32} rx={5} ry={2.2} fill={PINK} transform="rotate(-25 28 32)" />
          <ellipse cx={72} cy={32} rx={5} ry={2.2} fill={PINK} transform="rotate(25 72 32)" />
          {body}
          {belly}
          <circle cx={36} cy={66} r={2} fill={c.belly} />
          <circle cx={64} cy={64} r={2} fill={c.belly} />
          <circle cx={62} cy={74} r={1.6} fill={c.belly} />
          {head}
          {feet}
          <Face />
        </g>
      )
    case 'raccoon':
      return (
        <g>
          <path d="M70 90 Q96 86 92 62" stroke={c.main} strokeWidth={10} fill="none" strokeLinecap="round" />
          <path d="M84 84 l4 -6 M90 74 l4 -4 M92 66 l4 -2" stroke={c.dark} strokeWidth={4} strokeLinecap="round" />
          <circle cx={33} cy={26} r={7} fill={c.main} />
          <circle cx={67} cy={26} r={7} fill={c.main} />
          <circle cx={33} cy={26} r={3.4} fill={c.dark} />
          <circle cx={67} cy={26} r={3.4} fill={c.dark} />
          {body}
          {belly}
          {head}
          <path d="M30 40 Q40 32 50 40 Q60 32 70 40 Q66 48 58 46 Q50 42 42 46 Q34 48 30 40Z" fill={c.dark} />
          <ellipse cx={50} cy={50} rx={7} ry={5} fill={c.belly} />
          {feet}
          <Face />
        </g>
      )
    case 'frog':
      return (
        <g>
          <ellipse cx={50} cy={76} rx={26} ry={21} fill={c.main} />
          <ellipse cx={50} cy={82} rx={15} ry={13} fill={c.belly} />
          <ellipse cx={50} cy={46} rx={24} ry={17} fill={c.main} />
          <circle cx={38} cy={32} r={8} fill={c.main} />
          <circle cx={62} cy={32} r={8} fill={c.main} />
          <ellipse cx={34} cy={97} rx={10} ry={3.5} fill={c.dark} />
          <ellipse cx={66} cy={97} rx={10} ry={3.5} fill={c.dark} />
          <circle cx={38} cy={32} r={3.4} fill={EYE} />
          <circle cx={62} cy={32} r={3.4} fill={EYE} />
          <circle cx={39} cy={31} r={1} fill="#fff" />
          <circle cx={63} cy={31} r={1} fill="#fff" />
          <circle cx={32} cy={50} r={3.4} fill={PINK} opacity={0.65} />
          <circle cx={68} cy={50} r={3.4} fill={PINK} opacity={0.65} />
          <path d="M38 50 Q50 58 62 50" fill="none" stroke={EYE} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'puffin':
      return (
        <g>
          {body}
          <ellipse cx={50} cy={80} rx={16} ry={16} fill={c.belly} />
          <ellipse cx={28} cy={74} rx={7} ry={14} fill={c.dark} transform="rotate(12 28 74)" />
          <ellipse cx={72} cy={74} rx={7} ry={14} fill={c.dark} transform="rotate(-12 72 74)" />
          {head}
          <ellipse cx={50} cy={44} rx={14} ry={11} fill={c.belly} />
          <ellipse cx={40} cy={97} rx={8} ry={3.5} fill="#f2945e" />
          <ellipse cx={60} cy={97} rx={8} ry={3.5} fill="#f2945e" />
          <Face nose="none" y={40} dx={7} />
          <path d="M44 46 Q50 42 56 46 L50 58Z" fill="#f2945e" />
          <path d="M45.6 49 Q50 46.6 54.4 49" stroke="#f7d774" strokeWidth={1.6} fill="none" />
        </g>
      )
    case 'otter':
      return (
        <g>
          <path d="M70 92 Q94 92 92 76" stroke={c.main} strokeWidth={7} fill="none" strokeLinecap="round" />
          <circle cx={33} cy={30} r={5} fill={c.main} />
          <circle cx={67} cy={30} r={5} fill={c.main} />
          {body}
          {belly}
          {head}
          <ellipse cx={50} cy={49} rx={11} ry={8} fill={c.belly} />
          {feet}
          <Face />
          <Whiskers c={c.dark} />
        </g>
      )
    case 'crab':
      return (
        <g>
          <path d="M28 82 L14 90 M30 88 L18 98 M72 82 L86 90 M70 88 L82 98" stroke={c.dark} strokeWidth={3} strokeLinecap="round" />
          <path d="M30 66 L16 46 M70 66 L84 46" stroke={c.main} strokeWidth={5} strokeLinecap="round" />
          <path d="M8 40 q6 -14 16 -4 l-6 6 l6 4 q-10 8 -16 -6Z" fill={c.main} />
          <path d="M92 40 q-6 -14 -16 -4 l6 6 l-6 4 q10 8 16 -6Z" fill={c.main} />
          <ellipse cx={50} cy={76} rx={30} ry={18} fill={c.main} />
          <ellipse cx={50} cy={80} rx={18} ry={10} fill={c.belly} />
          <path d="M42 60 V46 M58 60 V46" stroke={c.dark} strokeWidth={2.4} />
          <circle cx={42} cy={44} r={5} fill="#fffaf0" />
          <circle cx={58} cy={44} r={5} fill="#fffaf0" />
          <circle cx={42} cy={44} r={2.6} fill={EYE} />
          <circle cx={58} cy={44} r={2.6} fill={EYE} />
          <circle cx={34} cy={72} r={3.4} fill={PINK} opacity={0.7} />
          <circle cx={66} cy={72} r={3.4} fill={PINK} opacity={0.7} />
          <path d="M44 72 Q50 77 56 72" fill="none" stroke={EYE} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      )
    case 'turtle':
      return (
        <g>
          <ellipse cx={30} cy={94} rx={9} ry={5} fill={c.main} />
          <ellipse cx={70} cy={94} rx={9} ry={5} fill={c.main} />
          <circle cx={50} cy={44} r={18} fill={c.main} />
          <path d="M18 92 Q18 54 50 54 Q82 54 82 92Z" fill="#8fbf86" />
          <path d="M50 58 L60 68 L56 82 H44 L40 68Z M30 72 L40 68 M70 72 L60 68 M28 88 L44 82 M72 88 L56 82" stroke="#6f9f68" strokeWidth={2} fill="none" />
          <rect x={18} y={88} width={64} height={5} rx={2.5} fill="#e8d9a8" />
          <Face y={40} dx={7} />
        </g>
      )
    case 'sheep':
      return (
        <g>
          <path d="M40 90 V99 M60 90 V99" stroke={c.dark} strokeWidth={5} strokeLinecap="round" />
          {[
            [32, 64, 12],
            [50, 58, 13],
            [68, 64, 12],
            [30, 80, 12],
            [50, 84, 14],
            [70, 80, 12],
            [50, 70, 16],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={c.main} stroke="rgba(109,97,112,0.18)" />
          ))}
          <ellipse cx={30} cy={40} rx={8} ry={4} fill={c.dark} transform="rotate(-20 30 40)" />
          <ellipse cx={70} cy={40} rx={8} ry={4} fill={c.dark} transform="rotate(20 70 40)" />
          <ellipse cx={50} cy={44} rx={15} ry={18} fill={c.dark} />
          {[38, 46, 54, 62].map((x, i) => (
            <circle key={i} cx={x} cy={27 + (i % 2) * 2} r={6} fill={c.main} />
          ))}
          <circle cx={44} cy={42} r={2.6} fill="#fffaf0" />
          <circle cx={56} cy={42} r={2.6} fill="#fffaf0" />
          <circle cx={44} cy={42} r={1.4} fill={EYE} />
          <circle cx={56} cy={42} r={1.4} fill={EYE} />
          <circle cx={40} cy={51} r={3} fill={PINK} opacity={0.7} />
          <circle cx={60} cy={51} r={3} fill={PINK} opacity={0.7} />
          <path d="M47 54 q3 2 6 0" fill="none" stroke="#fffaf0" strokeWidth={1.1} strokeLinecap="round" />
        </g>
      )
    case 'pig':
      return (
        <g>
          <path d="M74 80 q10 -4 6 -10 q-4 -4 -2 -8" stroke={c.dark} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <path d="M32 30 L30 16 L44 25Z" fill={c.dark} />
          <path d="M68 30 L70 16 L56 25Z" fill={c.dark} />
          {body}
          {belly}
          {head}
          {feet}
          <Face nose="none" />
          <ellipse cx={50} cy={50} rx={8} ry={5.6} fill={c.dark} />
          <ellipse cx={47} cy={50} rx={1.4} ry={2} fill="#b86f7b" />
          <ellipse cx={53} cy={50} rx={1.4} ry={2} fill="#b86f7b" />
        </g>
      )
    case 'goat':
      return (
        <g>
          <path d="M40 26 Q34 10 22 14 M60 26 Q66 10 78 14" stroke="#a8997e" strokeWidth={4} fill="none" strokeLinecap="round" />
          <ellipse cx={27} cy={38} rx={9} ry={4} fill={c.main} transform="rotate(-15 27 38)" />
          <ellipse cx={73} cy={38} rx={9} ry={4} fill={c.main} transform="rotate(15 73 38)" />
          {body}
          {belly}
          {head}
          <path d="M46 58 L50 70 L54 58Z" fill={c.dark} />
          {feet}
          <Face />
        </g>
      )
    case 'hen':
      return (
        <g>
          <path d="M70 66 Q90 52 84 76 Q80 84 70 84Z" fill={c.main} stroke={c.dark} strokeWidth={1} />
          {body}
          {belly}
          <ellipse cx={30} cy={74} rx={7} ry={13} fill={c.dark} transform="rotate(12 30 74)" />
          {head}
          <circle cx={44} cy={22} r={4.5} fill="#e06a63" />
          <circle cx={50} cy={20} r={5} fill="#e06a63" />
          <circle cx={56} cy={22} r={4.5} fill="#e06a63" />
          <path d="M40 97 h-6 M40 97 l-4 3 M60 97 h6 M60 97 l4 3" stroke="#e8a33c" strokeWidth={2.4} strokeLinecap="round" />
          <Face nose="none" />
          <path d="M46 47 L54 47 L50 53Z" fill="#f2b45f" />
          <ellipse cx={50} cy={56} rx={2.6} ry={3.6} fill="#e06a63" />
        </g>
      )
  }
  return (
    <g>
      {body}
      {head}
      <Face />
    </g>
  )
}

/** Whoever sent it: a post friend or a felt villager. */
export function SenderFigure({ sender, filter }: { sender: Pick<Sender, 'animal' | 'villager'>; filter?: string }) {
  if (sender.villager) return <VillagerFigure villager={sender.villager} filter={filter} />
  return <FriendFigure animal={sender.animal} />
}

export function SenderArt({ sender, size = 56 }: { sender: Pick<Sender, 'animal' | 'villager'>; size?: number }) {
  return (
    <svg className="bp-sender-art" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <SenderFigure sender={sender} />
    </svg>
  )
}

/* ---- the post office ------------------------------------------------------------------------- */

export const SCENE = { w: 360, h: 240, counterY: 150, box: { x: 300, y: 112, w: 46, h: 124 }, parcel: { x: 92, y: 66, w: 120, h: 84 } }

interface SceneProps {
  /** her post office villager, behind the counter when the building is done */
  postmaster?: VillagerInfo
  /** the parcel on the counter while wrapping */
  parcel?: ReactNode
}

/** The village post office: pigeonholes, a clock, a scale, the counter and the red postbox. */
export function PostOfficeScene({ postmaster, parcel }: SceneProps) {
  const { w, h, counterY, box } = SCENE
  return (
    <>
      <rect width={w} height={h} fill="#f7efe3" />
      <rect y={118} width={w} height={h - 118} fill="#ead7c0" />
      <path d={`M0 118 H${w}`} stroke="#d9bf9a" strokeWidth={3} />
      {/* pigeonholes */}
      <rect x={16} y={18} width={104} height={64} rx={4} fill="#c9a274" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 20 + (i % 4) * 25
        const y = 22 + Math.floor(i / 4) * 20
        return (
          <g key={i}>
            <rect x={x} y={y} width={22} height={16} rx={2} fill="#e9d3b3" />
            {i % 3 !== 1 && <rect x={x + 4} y={y + 5} width={14} height={9} rx={1} fill={['#fffaf0', '#fbe3ec', '#dfeefa', '#fff3d6'][i % 4]} />}
          </g>
        )
      })}
      {/* sign and clock */}
      <rect x={140} y={16} width={96} height={26} rx={6} fill="#fffaf0" stroke="#d9bf9a" strokeWidth={2} />
      <text x={188} y={34} textAnchor="middle" className="bp-scene-sign">
        POST
      </text>
      <circle cx={292} cy={36} r={18} fill="#fffaf0" stroke="#c9a274" strokeWidth={3} />
      <path d="M292 36 V24 M292 36 L300 40" stroke="#4a3b52" strokeWidth={2} strokeLinecap="round" />
      {/* bunting */}
      <path d="M126 58 Q188 72 252 58" stroke="#c9a274" strokeWidth={1.2} fill="none" />
      {['#f2a7bb', '#bfe3cf', '#fbe3a1', '#c8b1ee', '#a9c9dd'].map((c, i) => (
        <path key={i} d={`M${138 + i * 24} ${62 + (i === 2 ? 3 : i % 2 ? 2 : 0)} l10 0 l-5 9Z`} fill={c} />
      ))}
      {/* the postmaster behind the counter */}
      {postmaster && (
        <g transform="translate(206 66) scale(0.92)">
          <VillagerFigure villager={postmaster} />
        </g>
      )}
      {/* the counter */}
      <rect x={0} y={counterY} width={290} height={h - counterY} fill="#d9a873" />
      <rect x={-4} y={counterY - 6} width={298} height={10} rx={3} fill="#c28f5a" />
      <path d={`M20 ${counterY + 20} H270 M20 ${counterY + 50} H270`} stroke="#c9975f" strokeWidth={2} opacity={0.6} />
      {/* the scale */}
      <rect x={20} y={counterY - 18} width={44} height={12} rx={3} fill="#a9c9dd" />
      <rect x={14} y={counterY - 24} width={56} height={6} rx={3} fill="#c8d8e4" />
      <circle cx={42} cy={counterY - 12} r={3} fill="#fffaf0" />
      {/* the red postbox */}
      <g className="bp-postbox">
        <path d={`M${box.x} ${box.y + box.h} V${box.y + 20} Q${box.x} ${box.y} ${box.x + box.w / 2} ${box.y} Q${box.x + box.w} ${box.y} ${box.x + box.w} ${box.y + 20} V${box.y + box.h}Z`} fill="#e06a63" />
        <rect x={box.x - 3} y={box.y + 16} width={box.w + 6} height={6} rx={2} fill="#c9534c" />
        <rect x={box.x + 9} y={box.y + 32} width={box.w - 18} height={5} rx={2} fill="#4a3b52" />
        <rect x={box.x + 10} y={box.y + 50} width={box.w - 20} height={14} rx={2} fill="#fffaf0" />
        <rect x={box.x - 4} y={box.y + box.h - 8} width={box.w + 8} height={8} rx={2} fill="#c9534c" />
      </g>
      {parcel}
    </>
  )
}

/* ---- postcard fronts ------------------------------------------------------------------------- */

function HomeBackground({ home, villager }: { home: Home | 'village'; villager?: VillagerInfo }) {
  switch (home) {
    case 'cottage':
      return (
        <g>
          <rect width={160} height={110} fill="#fbefe0" />
          <rect x={98} y={14} width={44} height={36} rx={3} fill="#cfe6f2" stroke="#fffaf0" strokeWidth={3} />
          <path d="M120 14 V50 M98 32 H142" stroke="#fffaf0" strokeWidth={2} />
          <path d="M94 12 q6 22 0 42 h8 q-4 -20 0 -42Z M146 12 q-6 22 0 42 h-8 q4 -20 0 -42Z" fill="#f2a7bb" />
          <rect x={16} y={20} width={22} height={18} rx={2} fill="#fffaf0" stroke="#d9a873" strokeWidth={2} />
          <circle cx={27} cy={29} r={4} fill="#bfe3cf" />
          <rect y={84} width={160} height={26} fill="#e8d5c0" />
          <ellipse cx={80} cy={98} rx={52} ry={8} fill="#c8b1ee" opacity={0.6} />
        </g>
      )
    case 'woods':
      return (
        <g>
          <rect width={160} height={110} fill="#e4f1f6" />
          {[12, 40, 118, 146].map((x, i) => (
            <g key={x}>
              <rect x={x - 3} y={60} width={6} height={20} fill="#a8835e" />
              <path d={`M${x - 16} ${66 - (i % 2) * 6} L${x} ${20 - (i % 2) * 8} L${x + 16} ${66 - (i % 2) * 6}Z`} fill={i % 2 ? '#9fc79a' : '#b5d8ae'} />
            </g>
          ))}
          <rect y={78} width={160} height={32} fill="#cfe7c4" />
          <circle cx={130} cy={92} r={3} fill="#f2a7bb" />
          <circle cx={24} cy={96} r={3} fill="#fbe3a1" />
        </g>
      )
    case 'sea':
      return (
        <g>
          <rect width={160} height={110} fill="#e3f0f8" />
          <circle cx={132} cy={22} r={10} fill="#fbe3a1" />
          <rect y={52} width={160} height={24} fill="#a9d3e8" />
          <path d="M0 56 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fffaf0" strokeWidth={1.6} fill="none" />
          <rect y={74} width={160} height={36} fill="#f3e3c3" />
          <path d="M18 96 l6 -4 l6 4Z" fill="#f2a7bb" />
        </g>
      )
    case 'farm':
      return (
        <g>
          <rect width={160} height={110} fill="#eaf3f8" />
          <path d="M110 70 V40 L128 26 L146 40 V70Z" fill="#e59a8f" />
          <rect x={121} y={50} width={14} height={20} fill="#fffaf0" />
          <path d="M121 50 L135 70 M135 50 L121 70" stroke="#e59a8f" strokeWidth={1.6} />
          <rect y={70} width={160} height={40} fill="#d5eac8" />
          <path d="M0 78 H100 M6 72 V86 M26 72 V86 M46 72 V86 M66 72 V86 M86 72 V86" stroke="#fffaf0" strokeWidth={3} />
        </g>
      )
    case 'village': {
      const kind = villager?.kind ?? 'postoffice'
      const sign = BUILDINGS[kind]?.sign ?? 'POST'
      return (
        <g>
          <rect width={160} height={110} fill="#eef3fb" />
          <rect x={92} y={30} width={56} height={50} fill="#fbeec0" />
          <path d="M86 32 L120 10 L154 32Z" fill="#e3a3a0" />
          <rect x={100} y={38} width={40} height={10} rx={2} fill="#fffaf0" />
          <text x={120} y={46} textAnchor="middle" className="bp-card-sign">
            {sign}
          </text>
          <rect x={112} y={58} width={16} height={22} rx={2} fill="#c9a274" />
          <rect y={80} width={160} height={30} fill="#d5eac8" />
          <path d="M0 92 Q60 84 160 96" stroke="#f3e3c3" strokeWidth={8} fill="none" />
        </g>
      )
    }
  }
}

/** The front of a thank-you postcard: the animal at home with the parcel. */
export function PostcardFront({ sender, wrap, uid }: { sender: Pick<Sender, 'animal' | 'villager' | 'home'>; wrap: Wrapping; uid: string }) {
  return (
    <svg className="bp-postcard-art" viewBox="0 0 160 110" aria-hidden="true">
      <HomeBackground home={sender.home} villager={sender.villager} />
      <g transform="translate(30 18) scale(0.9)">
        <SenderFigure sender={sender} />
      </g>
      <g transform="translate(58 76)">
        <ParcelShape wrap={wrap} uid={uid} w={44} h={30} />
      </g>
    </svg>
  )
}
