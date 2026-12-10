import type { ReactNode } from 'react'
import { piecesOf, showsComingSoon } from '#/lib/cottage'
import type { BuilderMood, CottagePalette, PieceId } from '#/lib/cottage'
import type { BuildingKind, VillagerInfo } from '#/lib/surprise'
import { BuildingPieces, ComingSoonSign, Keepsakes } from './BuildingArt'
import { FeltFilter, VillagerFigure } from './VillagerArt'

/**
 * The cottage builder's drawing (Hanna, 4 December 2026): a flat, pastel storybook plot in one
 * SVG (viewBox 240 × 170, the ground at y 140). The cottage stands in the middle with the pieces
 * built so far (src/lib/cottage.ts), the next piece as a faint dashed outline; the stack of
 * building materials (one per pile book) lies on the right with the little builder on top; a
 * finished cottage's resident stands in the open doorway and waves (big enough to see, Hanna
 * 5 Dec 2026). Soft clouds, a few birds and a distant hill keep the sky from looking empty.
 */

export const ART_W = 240
export const ART_H = 170

const STONE = '#ddd2c6'
const BEAM = '#c49a74'
const GLASS = '#fff6d6'
/** a lit window in the evening (the 🏡 Village page) */
export const LIT = '#ffd36e'
const LINE = 'rgba(92, 72, 104, 0.32)'

export interface Resident {
  /** a creature still picture; undefined draws a cute silhouette */
  src?: string
  name: string
}

export interface CottageArtProps {
  uid: string
  palette: CottagePalette
  /** pieces standing: 0 (a fresh plot) to PIECES.length */
  pieces: number
  /** draw the next piece as a dashed outline */
  ghostNext?: boolean
  /** the piece (0-based) that pops in, once */
  popPiece?: number
  /** a finished cottage's resident, in the open doorway */
  resident?: Resident
  wave?: boolean
  /** the building materials on the right: one per pile book (undefined: no stack, no builder) */
  materials?: number
  builder?: BuilderMood
  /** a surprise building (5 Dec 2026): its kind; the first 10 pieces are a cottage's */
  surprise?: { kind: BuildingKind; round: number }
  /** a finished surprise building's villager, in the open doorway */
  villager?: VillagerInfo
  /** keepsakes from its villager, on the window sills */
  keepsakes?: number
  /** evening: the windows light up; night: the lighthouse glows */
  evening?: boolean
  night?: boolean
}

/** The most materials drawn; more shows as a little "+N" sign. */
export const MAX_MATERIALS = 21

export function CottageArt({ uid, palette, pieces, ghostNext, popPiece, resident, wave, materials, builder, surprise, villager, keepsakes, evening, night }: CottageArtProps) {
  const list = piecesOf({ surprise })
  const built = (id: string) => list.findIndex((p) => p.id === id)
  const show = (id: PieceId | (string & {}), node: ReactNode) => {
    const i = built(id)
    // a cottage piece a surprise building doesn't have
    if (i < 0) return null
    if (i < pieces) return (
      <g key={id} className={`ck-piece ck-${id}${i === popPiece ? ' ck-pop' : ''}`}>
        {node}
      </g>
    )
    if (ghostNext && i === pieces) return (
      <g key={id} className={`ck-piece ck-ghost ck-${id}`}>
        {node}
      </g>
    )
    return null
  }
  const p = palette
  const tiles = `ck-tiles-${uid}`
  return (
    <svg
      className={`ck-svg${surprise ? ` ck-building ck-${surprise.kind}` : ''}${surprise && evening ? ' ck-evening' : ''}${surprise && night ? ' ck-night' : ''}`}
      viewBox={`0 0 ${ART_W} ${ART_H}`}
      aria-hidden="true"
    >
      <defs>
        {villager && <FeltFilter id={`felt-${uid}`} />}
        <pattern id={tiles} patternUnits="userSpaceOnUse" width={10} height={8}>
          {p.tiles === 'scallop' ? (
            <path d="M0 8 a5 5 0 0 1 10 0" className="ck-tile-line" />
          ) : (
            <path d="M0 7.5 H10 M5 0 V7.5" className="ck-tile-line" />
          )}
        </pattern>
      </defs>

      {/* sky and the gentle hill */}
      <rect x={0} y={0} width={ART_W} height={ART_H} rx={16} className="ck-sky" />
      <circle cx={30} cy={28} r={11} className="ck-sun" />
      {/* gentle storybook details: a distant hill, two soft clouds and a few birds (Hanna, 5 Dec 2026) */}
      <path d="M0 136 Q46 110 100 128 Q150 112 240 130 V142 H0 Z" className="ck-hill" />
      <g className="ck-clouds">
        <path d="M58 30 a7 7 0 0 1 12 -5 a9 9 0 0 1 16 3 a6 6 0 0 1 2 11 H60 a6 6 0 0 1 -2 -9 Z" />
        <path d="M184 46 a6 6 0 0 1 10 -4 a8 8 0 0 1 14 3 a5 5 0 0 1 1 9 H186 a5 5 0 0 1 -2 -8 Z" />
      </g>
      <g className="ck-birds">
        <path d="M176 18 q3 -3 6 0 q3 -3 6 0" />
        <path d="M192 24 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" />
        <path d="M168 28 q2 -2 4 0 q2 -2 4 0" />
      </g>
      <path d="M0 140 Q120 128 240 140 V154 Q240 170 224 170 H16 Q0 170 0 154 Z" className="ck-ground" />

      {/* the empty plot: four stakes and a string */}
      {pieces === 0 && (
        <g className="ck-stakes">
          <path d="M64 140 H156" className="ck-string" />
          {[64, 156].map((x) => (
            <rect key={x} x={x - 1.5} y={128} width={3} height={14} rx={1} fill={BEAM} />
          ))}
        </g>
      )}

      {show(
        'tree',
        <>
          <rect x={30} y={96} width={6} height={44} rx={2} fill={BEAM} />
          <circle cx={33} cy={86} r={18} className="ck-leaves" />
          <circle cx={21} cy={98} r={11} className="ck-leaves" />
          <circle cx={45} cy={98} r={11} className="ck-leaves" />
          {[
            [26, 80],
            [40, 84],
            [32, 96],
            [20, 96],
            [46, 96],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={2.2} fill={p.flowers[0]} />
          ))}
        </>,
      )}
      {show(
        'chimney',
        <>
          <rect x={132} y={46} width={12} height={26} fill="#e2a495" stroke={LINE} />
          <rect x={130} y={42} width={16} height={5} rx={1.5} fill="#cf8f80" stroke={LINE} />
        </>,
      )}
      {show(
        'smoke',
        <g className="ck-smoke">
          <circle cx={140} cy={34} r={4} />
          <circle cx={146} cy={24} r={5} />
          <circle cx={154} cy={13} r={6} />
        </g>,
      )}
      {show(
        'foundation',
        <>
          <rect x={64} y={130} width={92} height={10} rx={2} fill={STONE} stroke={LINE} />
          <path d="M86 130 V140 M110 130 V140 M134 130 V140" stroke={LINE} />
        </>,
      )}
      {show('wall-low', <rect x={70} y={104} width={80} height={26} fill={p.wall} stroke={LINE} />)}
      {show('wall-high', <rect x={70} y={78} width={80} height={27} fill={p.wall} stroke={LINE} />)}
      {show(
        'roof-beams',
        <path d="M60 80 L110 42 L160 80 Z M110 42 V80 M85 61 V80 M135 61 V80" fill="none" stroke={BEAM} strokeWidth={3} strokeLinejoin="round" />,
      )}
      {show(
        'roof-left',
        <>
          <path d="M54 83 L110 39 V83 Z" fill={p.roof} />
          <path d="M54 83 L110 39 V83 Z" fill={`url(#${tiles})`} stroke={LINE} />
        </>,
      )}
      {show(
        'roof-right',
        <>
          <path d="M110 39 L166 83 H110 Z" fill={p.roof} />
          <path d="M110 39 L166 83 H110 Z" fill={`url(#${tiles})`} stroke={LINE} />
        </>,
      )}
      {show('attic', <circle cx={110} cy={66} r={6} fill={GLASS} stroke={p.trim} strokeWidth={2.5} />)}
      {show('window-left', <Window x={77} trim={p.trim} />)}
      {show('window-right', <Window x={125} trim={p.trim} />)}
      {show(
        'door',
        <>
          <path d="M101 130 V113 a9 9 0 0 1 18 0 V130 Z" fill={p.door} stroke={LINE} />
          <circle cx={115} cy={122} r={1.5} fill={p.trim} />
        </>,
      )}
      {show(
        'wreath',
        <>
          {[77, 125].map((x) => (
            <g key={x} fill={p.flowers[0]} opacity={0.85}>
              <path d={`M${x + 1} 85 h6 l-6 9 Z`} />
              <path d={`M${x + 17} 85 h-6 l6 9 Z`} />
            </g>
          ))}
          <circle cx={110} cy={115} r={4.5} fill="none" stroke="#8cc08a" strokeWidth={2.5} />
          <circle cx={110} cy={119.5} r={1.6} fill={p.flowers[0]} />
        </>,
      )}
      {show(
        'step',
        <>
          <rect x={96} y={138} width={28} height={4} rx={1.5} fill={STONE} stroke={LINE} />
          <path d="M123 108 h4 v3" stroke={BEAM} fill="none" strokeWidth={1.5} />
          <circle cx={127} cy={113} r={2.6} className="ck-lamp" />
        </>,
      )}
      {show(
        'path',
        <>
          <path d="M100 142 H120 L134 170 H86 Z" fill="#efe2cf" />
          {[
            [110, 147, 4],
            [104, 155, 4.5],
            [117, 156, 4.5],
            [110, 164, 5],
          ].map(([x, y, r]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={r} ry={r * 0.55} fill={STONE} />
          ))}
        </>,
      )}
      {resident && pieces > built('door') && (
        <g className={`ck-resident${wave ? ' ck-wave' : ''}`}>
          {/* the door stands open: the warm room behind, the door swung back against the wall */}
          <path d="M101 130 V113 a9 9 0 0 1 18 0 V130 Z" className="ck-room" stroke={LINE} />
          <path d="M119 130 V108 L126 111 V132 Z" fill={p.door} stroke={LINE} />
          {resident.src ? (
            <image href={resident.src} x={82} y={86} width={56} height={56} />
          ) : (
            <g className="ck-silhouette">
              <ellipse cx={110} cy={128} rx={11} ry={11} />
              <ellipse cx={103} cy={115} rx={3.2} ry={5.5} />
              <ellipse cx={117} cy={115} rx={3.2} ry={5.5} />
              <circle cx={106.5} cy={124} r={1.5} className="ck-eye" />
              <circle cx={113.5} cy={124} r={1.5} className="ck-eye" />
            </g>
          )}
          {/* a little paw waving hello */}
          <ellipse cx={88} cy={112} rx={3.6} ry={4.4} className="ck-paw" />
        </g>
      )}
      {villager && pieces > built('door') && (
        <g className="ck-resident ck-villager">
          <path d="M101 130 V113 a9 9 0 0 1 18 0 V130 Z" className="ck-room" stroke={LINE} />
          <path d="M119 130 V108 L126 111 V132 Z" fill={p.door} stroke={LINE} />
          <svg x={86} y={95} width={48} height={48} viewBox="0 0 100 100">
            <VillagerFigure villager={villager} filter={`felt-${uid}`} wave={wave} />
          </svg>
        </g>
      )}
      {show('flowers-left', <Flowers xs={[73, 81, 89]} palette={p} />)}
      {show('flowers-right', <Flowers xs={[131, 139, 147]} palette={p} />)}
      {show(
        'fence',
        <>
          <path d="M6 134 H58 M6 141 H58" stroke={p.trim} strokeWidth={2.5} />
          {[8, 16, 24, 32, 40, 48, 56].map((x) => (
            <path key={x} d={`M${x - 2.5} 147 V131 l2.5 -3 l2.5 3 V147 Z`} fill={p.trim} stroke={LINE} />
          ))}
        </>,
      )}
      {show(
        'mailbox',
        <>
          <rect x={169} y={121} width={3} height={20} fill={BEAM} />
          <rect x={162} y={112} width={17} height={11} rx={5} fill={p.door} stroke={LINE} />
          <path d="M177 113 V106 h5 v3 h-5" fill={p.flowers[0]} stroke={p.flowers[0]} />
        </>,
      )}
      {surprise && <BuildingPieces kind={surprise.kind} show={show} palette={p} />}
      {surprise && keepsakes ? <Keepsakes kind={surprise.kind} count={keepsakes} /> : null}
      {surprise && showsComingSoon({ surprise, pieces, done: pieces >= list.length }) && <ComingSoonSign kind={surprise.kind} />}

      {materials !== undefined && <Materials count={materials} mood={builder ?? 'busy'} />}
    </svg>
  )
}

function Window({ x, trim }: { x: number; trim: string }) {
  return (
    <>
      <rect x={x} y={84} width={18} height={16} rx={2} fill={GLASS} stroke={trim} strokeWidth={2.5} className="ck-glass" />
      <path d={`M${x + 9} 84 V100 M${x} 92 H${x + 18}`} stroke={trim} strokeWidth={1.5} />
      <rect x={x - 2} y={99} width={22} height={3.5} rx={1} fill={trim} stroke={LINE} />
    </>
  )
}

function Flowers({ xs, palette }: { xs: number[]; palette: CottagePalette }) {
  return (
    <>
      {xs.map((x, i) => {
        const c = palette.flowers[i % 2]
        return (
          <g key={x}>
            <path d={`M${x} 152 V144`} stroke="#8cc08a" strokeWidth={1.5} />
            <ellipse cx={x - 2} cy={149} rx={2} ry={1} fill="#8cc08a" />
            {palette.garden === 'tulips' && <path d={`M${x - 3} 140 l1.5 2 l1.5 -2 l1.5 2 l1.5 -2 V143 a3 3 0 0 1 -6 0 Z`} fill={c} />}
            {palette.garden === 'daisies' && (
              <>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx={x} cy={140} rx={1.3} ry={2.6} fill={c} transform={`rotate(${a} ${x} 142.5)`} />
                ))}
                <circle cx={x} cy={142.5} r={1.4} fill="#ffd66b" />
              </>
            )}
            {palette.garden === 'roses' && (
              <>
                <circle cx={x} cy={142} r={3} fill={c} />
                <path d={`M${x - 1.5} 142 a1.5 1.5 0 1 1 1.5 1.5`} stroke="rgba(0,0,0,0.18)" fill="none" />
              </>
            )}
          </g>
        )
      })}
    </>
  )
}

const BRICK = '#eaa99b'
const PLANK = '#e6c48f'

/** The stack of building materials (one per pile book) with the little builder on top. */
function Materials({ count, mood }: { count: number; mood: BuilderMood }) {
  const shown = Math.min(count, MAX_MATERIALS)
  const rows = Math.ceil(shown / 3)
  const top = 140 - rows * 7
  const items = Array.from({ length: shown }, (_, i) => {
    const row = Math.floor(i / 3)
    const col = i % 3
    return { x: 186 + col * 16, y: 140 - (row + 1) * 7, plank: i % 4 === 2 }
  })
  // the builder sits on the middle of the top row (or on the ground beside an empty stack)
  const bx = shown === 0 ? 210 : 186 + Math.min(2, Math.max(0, (shown - 1) % 3)) * 8 + 8
  return (
    <g className="ck-materials">
      {items.map((m, i) => (
        <rect key={i} x={m.x} y={m.y} width={15} height={6.4} rx={1.2} fill={m.plank ? PLANK : BRICK} stroke={LINE} />
      ))}
      {count > MAX_MATERIALS && (
        <g className="ck-sign">
          <rect x={222} y={143} width={3} height={12} fill={BEAM} />
          <rect x={210} y={136} width={27} height={11} rx={2} fill="#f3dcb8" stroke={BEAM} />
          <text x={223.5} y={144.5} textAnchor="middle">
            +{count - MAX_MATERIALS}
          </text>
        </g>
      )}
      <Builder x={bx} y={top} mood={mood} />
    </g>
  )
}

/** The tiny builder: busy with a hammer, drowsy with closed eyes, or napping with a zzz. Never cross. */
function Builder({ x, y, mood }: { x: number; y: number; mood: BuilderMood }) {
  if (mood === 'napping')
    return (
      <g className="ck-builder ck-napping">
        <ellipse cx={x + 2} cy={y - 4} rx={9} ry={4} fill="#8fb8d9" />
        <circle cx={x - 9} cy={y - 6} r={4.5} fill="#f6d2b8" />
        <path d={`M${x - 14} ${y - 7} a5.5 5.5 0 0 1 9 -4 Z`} fill="#ffd66b" />
        <path d={`M${x - 10.5} ${y - 5.5} q1 1 2 0`} className="ck-face" />
        <g className="ck-zzz">
          <text x={x - 6} y={y - 14}>z</text>
          <text x={x} y={y - 21}>z</text>
          <text x={x + 7} y={y - 29}>Z</text>
        </g>
      </g>
    )
  const drowsy = mood === 'drowsy'
  return (
    <g className={`ck-builder ck-${mood}`}>
      <g transform={drowsy ? `rotate(-8 ${x} ${y})` : undefined}>
        <rect x={x - 5} y={y - 3} width={4} height={3} rx={1} fill="#7d8fb0" />
        <rect x={x + 1} y={y - 3} width={4} height={3} rx={1} fill="#7d8fb0" />
        <rect x={x - 5} y={y - 12} width={10} height={10} rx={3.5} fill="#8fb8d9" />
        <circle cx={x} cy={y - 16.5} r={4.8} fill="#f6d2b8" />
        <path d={`M${x - 5.5} ${y - 17} a5.5 5.5 0 0 1 11 0 Z`} fill="#ffd66b" />
        <rect x={x - 6.5} y={y - 17.6} width={13} height={1.8} rx={0.9} fill="#f2c14e" />
        {drowsy ? (
          <path d={`M${x - 3} ${y - 15} q1 1 2 0 M${x + 1} ${y - 15} q1 1 2 0`} className="ck-face" />
        ) : (
          <>
            <circle cx={x - 1.8} cy={y - 15} r={0.8} className="ck-eye" />
            <circle cx={x + 1.8} cy={y - 15} r={0.8} className="ck-eye" />
          </>
        )}
      </g>
      {drowsy ? (
        <text x={x + 6} y={y - 22} className="ck-zzz-one">
          z
        </text>
      ) : (
        <g className="ck-hammer">
          <path d={`M${x + 5} ${y - 8} L${x + 10} ${y - 14}`} stroke={BEAM} strokeWidth={1.6} strokeLinecap="round" />
          <rect x={x + 7.5} y={y - 17} width={6} height={3} rx={0.8} fill="#a9a3b8" transform={`rotate(-40 ${x + 10} ${y - 15})`} />
        </g>
      )}
    </g>
  )
}

/** A tiny cottage for the village row: walls, roof and door in its own palette (on the 🏡 Village page with snow on the roof in winter and lit windows in the evening). */
export function MiniCottage({ palette, size = 26, snow, lit }: { palette: CottagePalette; size?: number; snow?: boolean; lit?: boolean }) {
  return (
    <svg className="ck-mini" viewBox="0 0 26 24" width={size} height={(size * 24) / 26} aria-hidden="true">
      <rect x={5} y={11} width={16} height={12} fill={palette.wall} stroke={LINE} />
      <path d="M2 12 L13 3 L24 12 Z" fill={palette.roof} stroke={LINE} />
      <rect x={11} y={16} width={4} height={7} rx={1.5} fill={palette.door} />
      <rect x={7} y={14} width={3} height={3} fill={lit ? LIT : GLASS} className={lit ? 'ck-mini-lit' : undefined} />
      {snow && <path className="ck-mini-snow" d="M2.6 11.6 L13 3.2 L23.4 11.6 Q21.5 10.2 19.6 11.2 Q17.6 9.6 15.6 10.9 Q13.4 9.4 11.2 10.9 Q9 9.5 7 11.1 Q4.8 10 2.6 11.6 Z" />}
    </svg>
  )
}
