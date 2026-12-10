import type { ReactNode } from 'react'
import { BUILDINGS } from '#/lib/surprise'
import type { BuildingKind } from '#/lib/surprise'
import type { CottagePalette } from '#/lib/cottage'

/**
 * The surprise buildings' own pieces (Hanna, 5 December 2026), drawn in the cottage's style into
 * CottageArt's 240 × 170 plot: the walls, door, windows, roof and chimney are the cottage's first
 * ten pieces; these add what makes it a bookshop, a bakery, a windmill, a lighthouse, a flower
 * shop or a post office. Living details: the windmill's sails turn, the bakery's chimney puffs and
 * the lighthouse glows at night (CSS, none with reduced motion).
 */

const BEAM = '#c49a74'
const STONE = '#ddd2c6'
const LINE = 'rgba(92, 72, 104, 0.32)'
const INK = '#5c4868'

type Show = (id: string, node: ReactNode) => ReactNode

const SPINES = ['#e58f8a', '#8fb8d9', '#b39ad8', '#f5c77e', '#86bfa0', '#f2a7b8']

function Awning({ color, trim }: { color: string; trim: string }) {
  return (
    <>
      <rect x={96} y={96} width={28} height={5} fill={color} stroke={LINE} />
      {[98, 106, 114, 122].map((x) => (
        <rect key={x} x={x - 2} y={96} width={4} height={5} fill={trim} opacity={0.9} />
      ))}
      {[98, 102, 106, 110, 114, 118, 122].map((x, i) => (
        <circle key={x} cx={x} cy={101.5} r={2} fill={i % 2 ? trim : color} stroke={LINE} strokeWidth={0.5} />
      ))}
    </>
  )
}

/** The name board on the roof. */
function RoofSign({ text, trim }: { text: string; trim: string }) {
  return (
    <g className="ck-shop-sign">
      <rect x={84} y={57} width={52} height={13} rx={2.5} fill={trim} stroke={BEAM} strokeWidth={1.2} />
      <text x={110} y={66.3} textAnchor="middle" fill={INK}>
        {text}
      </text>
    </g>
  )
}

function Bunting({ colours }: { colours: string[] }) {
  const flags = Array.from({ length: 11 }, (_, i) => {
    const t = 0.06 + (i * 0.88) / 10
    const x = (1 - t) ** 2 * 56 + 2 * (1 - t) * t * 110 + t ** 2 * 164
    const y = (1 - t) ** 2 * 80 + 2 * (1 - t) * t * 88 + t ** 2 * 80
    return { x, y }
  })
  return (
    <>
      <path d="M56 80 Q110 96 164 80" fill="none" stroke={BEAM} strokeWidth={0.8} />
      {flags.map((f, i) => (
        <path key={i} d={`M${f.x - 2.5} ${f.y} h5 l-2.5 5 Z`} fill={colours[i % colours.length]} />
      ))}
    </>
  )
}

function Bench({ x, colour }: { x: number; colour: string }) {
  return (
    <>
      <rect x={x} y={119} width={26} height={3} rx={1} fill={colour} stroke={LINE} />
      <rect x={x} y={127} width={26} height={3} rx={1} fill={colour} stroke={LINE} />
      <path d={`M${x + 3} 122 V140 M${x + 23} 122 V140`} stroke={BEAM} strokeWidth={2} />
    </>
  )
}

function LampPost({ x }: { x: number }) {
  return (
    <>
      <rect x={x - 1.2} y={104} width={2.4} height={36} fill="#8a7aa8" />
      <rect x={x - 5} y={96} width={10} height={9} rx={2} className="ck-lamp ck-glass" />
      <path d={`M${x - 6} 96 h12 l-6 -4 Z`} fill="#8a7aa8" />
    </>
  )
}

function Path() {
  return (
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
    </>
  )
}

function Pots({ flower }: { flower: string }) {
  return (
    <>
      {[95, 125].map((x) => (
        <g key={x}>
          <circle cx={x} cy={129} r={4.5} fill="#9fcf98" />
          <circle cx={x - 2} cy={127} r={1.4} fill={flower} />
          <circle cx={x + 2} cy={128.5} r={1.4} fill={flower} />
          <path d={`M${x - 4} 132 h8 l-1.2 8 h-5.6 Z`} fill="#e29b7c" stroke={LINE} />
        </g>
      ))}
    </>
  )
}

function Fence({ trim }: { trim: string }) {
  return (
    <>
      <path d="M6 134 H58 M6 141 H58" stroke={trim} strokeWidth={2.5} />
      {[8, 16, 24, 32, 40, 48, 56].map((x) => (
        <path key={x} d={`M${x - 2.5} 147 V131 l2.5 -3 l2.5 3 V147 Z`} fill={trim} stroke={LINE} />
      ))}
    </>
  )
}

function WindowSpines({ x }: { x: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={x + 2 + i * 3} y={93 + (i % 2)} width={2.6} height={6 - (i % 2)} fill={SPINES[(i + x) % SPINES.length]} />
      ))}
    </>
  )
}

/** The building's own 10 pieces, through CottageArt's `show` (built, ghost or nothing). */
export function BuildingPieces({ kind, show, palette }: { kind: BuildingKind; show: Show; palette: CottagePalette }) {
  const p = palette
  const sign = BUILDINGS[kind].sign
  const id = (s: string) => `${kind}-${s}`
  const bunting = [p.flowers[0], p.roof, p.door, p.flowers[1]]
  switch (kind) {
    case 'library':
      return (
        <>
          {show(id('awning'), <Awning color="#b39ad8" trim="#ffffff" />)}
          {show(id('sign'), <RoofSign text={sign} trim={p.trim} />)}
          {show(id('books-left'), <WindowSpines x={77} />)}
          {show(id('books-right'), <WindowSpines x={125} />)}
          {show(
            id('cart'),
            <>
              <rect x={8} y={122} width={28} height={10} rx={1.5} fill={p.door} stroke={LINE} />
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <rect key={i} x={10 + i * 3.6} y={115 + (i % 3)} width={3} height={7 - (i % 3)} fill={SPINES[i % SPINES.length]} />
              ))}
              <circle cx={14} cy={135} r={4} fill="#8a7aa8" />
              <circle cx={30} cy={135} r={4} fill="#8a7aa8" />
            </>,
          )}
          {show(id('bench'), <Bench x={152} colour={p.roof} />)}
          {show(id('lamp'), <LampPost x={46} />)}
          {show(id('path'), <Path />)}
          {show(id('pots'), <Pots flower={p.flowers[0]} />)}
          {show(id('bunting'), <Bunting colours={bunting} />)}
        </>
      )
    case 'bakery':
      return (
        <>
          {show(id('awning'), <Awning color="#f2a7b8" trim="#ffffff" />)}
          {show(id('sign'), <RoofSign text={sign} trim={p.trim} />)}
          {show(
            id('bread'),
            <>
              {[81, 86, 91].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy={96.5} rx={2.6} ry={2} fill="#e2b37a" />
                  <path d={`M${x - 1} 95.5 l1 1.6 M${x + 0.6} 95.5 l1 1.6`} stroke="#b9854e" strokeWidth={0.5} />
                </g>
              ))}
            </>,
          )}
          {show(
            id('cakes'),
            <>
              {[130, 138].map((x) => (
                <g key={x}>
                  <rect x={x - 3} y={94} width={6} height={4.5} rx={1} fill="#fbe6ee" stroke={LINE} strokeWidth={0.5} />
                  <rect x={x - 3} y={93} width={6} height={1.6} rx={0.8} fill="#f2a7b8" />
                  <circle cx={x} cy={92.3} r={1} fill="#e85d75" />
                </g>
              ))}
            </>,
          )}
          {show(
            id('puff'),
            <g className="ck-puff">
              <circle cx={140} cy={34} r={4} />
              <circle cx={146} cy={24} r={5} />
              <circle cx={154} cy={13} r={6} />
            </g>,
          )}
          {show(
            id('table'),
            <>
              <path d="M10 140 V128 M38 140 V128" stroke={BEAM} strokeWidth={2} />
              <rect x={6} y={121} width={6} height={3} rx={1} fill={p.door} />
              <rect x={36} y={121} width={6} height={3} rx={1} fill={p.door} />
              <path d="M24 140 V124" stroke={BEAM} strokeWidth={2} />
              <ellipse cx={24} cy={123} rx={11} ry={2.6} fill={p.trim} stroke={LINE} />
              <path d="M20 121 h5 v-3 h-5 Z" fill="#8fb8d9" />
              <path d="M25 119.5 a1.5 1.5 0 0 1 0 2" stroke="#8fb8d9" fill="none" />
            </>,
          )}
          {show(
            id('teapot'),
            <>
              <path d="M150 88 H162 M160 88 V91" stroke={BEAM} strokeWidth={1.4} fill="none" />
              <ellipse cx={160} cy={96} rx={5} ry={4} fill={p.roof} stroke={LINE} />
              <path d="M165 95 l3 -2 M155 94 a2 2 0 0 0 0 4" stroke={p.roof} strokeWidth={1.4} fill="none" />
              <rect x={158.5} y={91} width={3} height={1.5} rx={0.6} fill={p.roof} />
            </>,
          )}
          {show(id('path'), <Path />)}
          {show(id('pots'), <Pots flower={p.flowers[1]} />)}
          {show(id('bunting'), <Bunting colours={bunting} />)}
        </>
      )
    case 'windmill':
      return (
        <>
          {/* the sails turn round the hub together */}
          <g className="ck-sails">
            {show(
              id('sails-a'),
              <>
                <Sail x={107} y={22} w={6} h={34} trim={p.trim} />
                <Sail x={107} y={64} w={6} h={34} trim={p.trim} />
              </>,
            )}
            {show(
              id('sails-b'),
              <>
                <Sail x={68} y={57} w={34} h={6} trim={p.trim} />
                <Sail x={118} y={57} w={34} h={6} trim={p.trim} />
              </>,
            )}
          </g>
          {show(id('hub'), <circle cx={110} cy={60} r={4.5} fill={BEAM} stroke={LINE} />)}
          {show(
            id('sign'),
            <g className="ck-shop-sign">
              <rect x={30} y={106} width={3} height={22} fill={BEAM} />
              <rect x={16} y={100} width={31} height={11} rx={2} fill={p.trim} stroke={BEAM} strokeWidth={1.2} />
              <text x={31.5} y={108} textAnchor="middle" fill={INK}>
                {sign}
              </text>
            </g>,
          )}
          {show(
            id('sacks'),
            <>
              {[124, 132].map((x, i) => (
                <path key={x} d={`M${x - 3.5} 140 q-1 -8 1 -11 h5 q2 3 1 11 Z`} fill={i ? '#f3ead8' : '#efe2cf'} stroke={LINE} />
              ))}
            </>,
          )}
          {show(
            id('barrow'),
            <>
              <path d="M152 128 h20 l-3 7 h-14 Z" fill={p.door} stroke={LINE} />
              <circle cx={170} cy={137} r={3} fill="#8a7aa8" />
              <path d="M152 128 l-4 8" stroke={BEAM} strokeWidth={1.5} />
            </>,
          )}
          {show(id('fence'), <Fence trim={p.trim} />)}
          {show(id('path'), <Path />)}
          {show(
            id('flowers'),
            <>
              {[73, 81, 89, 131, 139, 147].map((x, i) => (
                <g key={x}>
                  <path d={`M${x} 152 V144`} stroke="#8cc08a" strokeWidth={1.5} />
                  <circle cx={x} cy={142.5} r={2.6} fill={p.flowers[i % 2]} />
                </g>
              ))}
            </>,
          )}
          {show(
            id('vane'),
            <>
              <path d="M138 42 V28" stroke="#8a7aa8" strokeWidth={1.2} />
              <path d="M132 30 H144 l-2 -2 M132 30 l2 2" stroke="#8a7aa8" strokeWidth={1} fill="none" />
              <path d="M136 26 q2 -5 5 -2 l2 -1 l-1 3 q-3 2 -6 0 Z" fill="#f2c14e" />
            </>,
          )}
        </>
      )
    case 'lighthouse':
      return (
        <>
          {show(
            id('beam'),
            <g className="ck-beam">
              <path d="M38 50 L70 42 V58 Z" />
              <path d="M22 50 L0 42 V58 Z" />
            </g>,
          )}
          {show(id('base'), <path d="M16 140 L19 98 H41 L44 140 Z" fill={p.trim} stroke={LINE} />)}
          {show(id('top'), <path d="M19 98 L21 62 H39 L41 98 Z" fill={p.trim} stroke={LINE} />)}
          {show(
            id('stripes'),
            <>
              <path d="M17.2 122 L17.9 112 H42.1 L42.8 122 Z" fill="#e58f8a" />
              <path d="M19.7 86 L20.2 76 H39.8 L40.3 86 Z" fill="#e58f8a" />
            </>,
          )}
          {show(
            id('gallery'),
            <>
              <rect x={16} y={58} width={28} height={4} rx={1} fill={BEAM} stroke={LINE} />
              <path d="M17 58 V53 H43 V58 M23 53 V58 M30 53 V58 M37 53 V58" stroke={BEAM} strokeWidth={1} fill="none" />
            </>,
          )}
          {show(id('lantern'), <rect x={22} y={45} width={16} height={13} rx={1.5} className="ck-glass ck-lantern" stroke={LINE} />)}
          {show(
            id('dome'),
            <>
              <path d="M20 46 Q30 31 40 46 Z" fill={p.roof} stroke={LINE} />
              <circle cx={30} cy={34} r={1.6} fill={p.roof} />
            </>,
          )}
          {show(
            id('rocks'),
            <>
              <ellipse cx={12} cy={140} rx={8} ry={4} fill="#c9c2cf" />
              <ellipse cx={48} cy={141} rx={7} ry={3.5} fill="#d6d0db" />
              <path d="M0 147 q4 -3 8 0 q4 3 8 0 M40 150 q4 -3 8 0 q4 3 8 0" stroke="#8fb8d9" strokeWidth={1.3} fill="none" />
            </>,
          )}
          {show(
            id('buoy'),
            <>
              <circle cx={134} cy={115} r={5} fill="none" stroke="#ffffff" strokeWidth={3} />
              <circle cx={134} cy={115} r={5} fill="none" stroke="#e85d75" strokeWidth={3} strokeDasharray="3.9 3.9" />
            </>,
          )}
          {show(
            id('gull'),
            <>
              <ellipse cx={96} cy={48} rx={4} ry={2.6} fill="#ffffff" stroke={LINE} />
              <circle cx={99.5} cy={46} r={1.8} fill="#ffffff" stroke={LINE} />
              <path d="M101 46 l2 0.6 l-2 0.6" fill="#f2c14e" />
              <path d="M92 47 l-2 -1.5" stroke="#9d8fb5" strokeWidth={1} />
            </>,
          )}
        </>
      )
    case 'flowershop':
      return (
        <>
          {show(id('awning'), <Awning color="#f49ab3" trim="#ffffff" />)}
          {show(id('sign'), <RoofSign text={sign} trim={p.trim} />)}
          {show(id('buckets-left'), <Buckets xs={[34, 44, 54]} flowers={p.flowers} />)}
          {show(id('buckets-right'), <Buckets xs={[156, 166, 176]} flowers={p.flowers} />)}
          {show(
            id('baskets'),
            <>
              {[64, 156].map((x) => (
                <g key={x}>
                  <path d={`M${x} 76 V86`} stroke={BEAM} strokeWidth={0.8} />
                  <path d={`M${x - 5} 86 h10 a5 5 0 0 1 -10 0 Z`} fill={BEAM} />
                  <circle cx={x - 3} cy={85} r={1.6} fill={p.flowers[0]} />
                  <circle cx={x + 1} cy={84.5} r={1.6} fill={p.flowers[1]} />
                  <circle cx={x + 3.5} cy={86} r={1.4} fill="#8cc08a" />
                </g>
              ))}
            </>,
          )}
          {show(
            id('boxes'),
            <>
              {[76, 124].map((x) => (
                <g key={x}>
                  <rect x={x} y={102.5} width={20} height={4} rx={1} fill="#e29b7c" stroke={LINE} />
                  {[3, 7, 11, 15].map((d, i) => (
                    <circle key={d} cx={x + d + 1} cy={101.5} r={1.5} fill={i % 2 ? p.flowers[1] : p.flowers[0]} />
                  ))}
                </g>
              ))}
            </>,
          )}
          {show(
            id('roses'),
            <>
              {[71.5, 148.5].map((x) => (
                <g key={x}>
                  <path d={`M${x} 130 q-2 -8 0 -14 q2 -8 0 -14 q-2 -8 0 -16`} stroke="#8cc08a" strokeWidth={1.4} fill="none" />
                  {[124, 112, 100, 90].map((y) => (
                    <circle key={y} cx={x} cy={y} r={1.8} fill="#e85d75" />
                  ))}
                </g>
              ))}
            </>,
          )}
          {show(
            id('can'),
            <>
              <rect x={124} y={131} width={9} height={9} rx={1.5} fill="#8fb8d9" stroke={LINE} />
              <path d="M133 133 l5 -4 M124 132 a3 3 0 0 1 0 -4 h4" stroke="#8fb8d9" strokeWidth={1.4} fill="none" />
            </>,
          )}
          {show(id('path'), <Path />)}
          {show(id('bunting'), <Bunting colours={bunting} />)}
        </>
      )
    case 'postoffice':
      return (
        <>
          {show(id('awning'), <Awning color="#8fb8d9" trim="#ffffff" />)}
          {show(id('sign'), <RoofSign text={sign} trim={p.trim} />)}
          {show(
            id('postbox'),
            <>
              <rect x={160} y={118} width={10} height={22} rx={1} fill="#e85d75" stroke={LINE} />
              <path d="M160 119 a5 4 0 0 1 10 0" fill="#e85d75" stroke={LINE} />
              <rect x={162} y={123} width={6} height={1.4} fill="#5c4868" />
            </>,
          )}
          {show(
            id('parcels'),
            <>
              <rect x={124} y={132} width={11} height={8} fill="#d9b48a" stroke={LINE} />
              <rect x={126} y={126} width={8} height={6} fill="#e6c48f" stroke={LINE} />
              <path d="M129.5 132 V140 M130 126 V132" stroke="#b9854e" strokeWidth={0.6} />
            </>,
          )}
          {show(
            id('letters'),
            <>
              {[80, 128].map((x) => (
                <g key={x}>
                  <rect x={x} y={93} width={7} height={5} fill="#ffffff" stroke={LINE} strokeWidth={0.5} />
                  <path d={`M${x} 93 l3.5 2.5 l3.5 -2.5`} stroke={LINE} strokeWidth={0.5} fill="none" />
                  <rect x={x + 8} y={94} width={6} height={4.5} fill="#fbe6ee" stroke={LINE} strokeWidth={0.5} />
                </g>
              ))}
            </>,
          )}
          {show(
            id('flag'),
            <>
              <path d="M44 140 V96" stroke="#8a7aa8" strokeWidth={1.6} />
              <path d="M44.8 97 h14 l-3 5 l3 5 h-14 Z" fill={p.roof} stroke={LINE} />
            </>,
          )}
          {show(
            id('clock'),
            <>
              <circle cx={110} cy={49} r={5.5} fill="#ffffff" stroke={BEAM} strokeWidth={1.4} />
              <path d="M110 49 V45.5 M110 49 L112.5 50.5" stroke={INK} strokeWidth={0.9} strokeLinecap="round" />
            </>,
          )}
          {show(id('bench'), <Bench x={10} colour={p.door} />)}
          {show(id('path'), <Path />)}
          {show(id('lamp'), <LampPost x={178} />)}
        </>
      )
  }
}

function Sail({ x, y, w, h, trim }: { x: number; y: number; w: number; h: number; trim: string }) {
  const vertical = h > w
  const lines = Array.from({ length: 5 }, (_, i) => i + 1)
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={trim} stroke={BEAM} strokeWidth={1} />
      {lines.map((i) =>
        vertical ? (
          <path key={i} d={`M${x} ${y + (i * h) / 6} h${w}`} stroke={BEAM} strokeWidth={0.6} />
        ) : (
          <path key={i} d={`M${x + (i * w) / 6} ${y} v${h}`} stroke={BEAM} strokeWidth={0.6} />
        ),
      )}
    </>
  )
}

function Buckets({ xs, flowers }: { xs: number[]; flowers: [string, string] }) {
  return (
    <>
      {xs.map((x, i) => (
        <g key={x}>
          <path d={`M${x} 131 V124 M${x - 2} 131 V126 M${x + 2} 131 V125`} stroke="#8cc08a" strokeWidth={1} />
          <circle cx={x} cy={123} r={2.2} fill={flowers[i % 2]} />
          <circle cx={x - 2.4} cy={125.5} r={1.8} fill={flowers[(i + 1) % 2]} />
          <circle cx={x + 2.4} cy={124.5} r={1.8} fill={flowers[i % 2]} />
          <path d={`M${x - 4} 131 h8 l-1 9 h-6 Z`} fill="#a9b8c8" stroke={LINE} />
        </g>
      ))}
    </>
  )
}

/** "Coming soon: the windmill!" on a little board in the grass, from the 10th piece. */
export function ComingSoonSign({ kind }: { kind: BuildingKind }) {
  return (
    <g className="ck-soon">
      <rect x={25} y={156} width={3} height={13} fill={BEAM} />
      <rect x={3} y={142} width={47} height={17} rx={2.5} fill="#f3dcb8" stroke={BEAM} />
      <text x={26.5} y={149} textAnchor="middle">
        Coming soon:
      </text>
      <text x={26.5} y={156} textAnchor="middle" className="ck-soon-name">
        {BUILDINGS[kind].name.replace(/^the /, '')}!
      </text>
    </g>
  )
}

/** Where keepsakes stand on the window sills (at most this many are drawn). */
const SILL = [
  [80.5, 99],
  [90.5, 99],
  [129.5, 99],
  [139.5, 99],
] as const
export const MAX_KEEPSAKES_DRAWN = SILL.length

/** A villager's keepsakes in the windows: a little book, a loaf, a flour sack, a shell, a pot, a letter. */
export function Keepsakes({ kind, count }: { kind: BuildingKind; count: number }) {
  return (
    <g className="ck-keepsakes">
      {SILL.slice(0, Math.max(0, Math.min(count, SILL.length))).map(([x, y]) => (
        <g key={x} className="ck-keepsake">
          <KeepsakeIcon kind={kind} x={x} y={y} />
        </g>
      ))}
    </g>
  )
}

export function KeepsakeIcon({ kind, x, y }: { kind: BuildingKind; x: number; y: number }) {
  switch (kind) {
    case 'library':
      return (
        <>
          <rect x={x - 3} y={y - 4.5} width={6} height={4.5} rx={0.6} fill="#b39ad8" stroke={LINE} strokeWidth={0.5} />
          <path d={`M${x - 2} ${y - 3.5} h4`} stroke="#ffffff" strokeWidth={0.6} />
        </>
      )
    case 'bakery':
      return <ellipse cx={x} cy={y - 2} rx={3.4} ry={2.1} fill="#e2b37a" stroke="#b9854e" strokeWidth={0.5} />
    case 'windmill':
      return <path d={`M${x - 2.5} ${y} q-0.6 -4 0.6 -5 h3.8 q1.2 1 0.6 5 Z`} fill="#f3ead8" stroke={LINE} strokeWidth={0.5} />
    case 'lighthouse':
      return <path d={`M${x} ${y} l-3.2 -3.6 a3.4 3.4 0 0 1 6.4 0 Z`} fill="#f7b6cf" stroke={LINE} strokeWidth={0.5} />
    case 'flowershop':
      return (
        <>
          <circle cx={x} cy={y - 4.5} r={1.6} fill="#e85d75" />
          <path d={`M${x - 2.2} ${y - 2.8} h4.4 l-0.7 2.8 h-3 Z`} fill="#e29b7c" />
        </>
      )
    case 'postoffice':
      return (
        <>
          <rect x={x - 3.2} y={y - 4} width={6.4} height={4} fill="#ffffff" stroke={LINE} strokeWidth={0.5} />
          <rect x={x + 1} y={y - 3.5} width={1.6} height={1.6} fill="#e85d75" />
        </>
      )
  }
}

/** A tiny surprise building for the village row: the cottage shape plus what it is known by. */
export function MiniBuilding({ kind, palette, size = 30, snow, lit }: { kind: BuildingKind; palette: CottagePalette; size?: number; snow?: boolean; lit?: boolean }) {
  return (
    <svg className="ck-mini" viewBox="0 0 30 26" width={size} height={(size * 26) / 30} aria-hidden="true">
      {kind === 'lighthouse' && (
        <>
          <path d="M1 26 L2.5 8 H7.5 L9 26 Z" fill="#ffffff" stroke={LINE} />
          <rect x={2} y={15} width={6.4} height={3} fill="#e58f8a" />
          <path d="M2 8 Q5 3 8 8 Z" fill={palette.roof} />
        </>
      )}
      <rect x={9} y={13} width={16} height={12} fill={palette.wall} stroke={LINE} />
      <path d="M6 14 L17 5 L28 14 Z" fill={palette.roof} stroke={LINE} />
      <rect x={15} y={18} width={4} height={7} rx={1.5} fill={palette.door} />
      {kind === 'windmill' && <path d="M17 1 V17 M9 9 H25" stroke={BEAM} strokeWidth={1.6} />}
      {kind === 'bakery' && <circle cx={24} cy={4} r={2} fill="#ffffff" stroke={LINE} strokeWidth={0.5} />}
      {kind === 'postoffice' && <rect x={26} y={18} width={3} height={7} fill="#e85d75" />}
      {(kind === 'library' || kind === 'flowershop' || kind === 'postoffice' || kind === 'bakery') && (
        <rect x={14} y={16} width={6} height={1.6} fill={kind === 'library' ? '#b39ad8' : kind === 'flowershop' ? '#f49ab3' : kind === 'bakery' ? '#f2a7b8' : '#8fb8d9'} />
      )}
      {kind === 'flowershop' && <circle cx={11} cy={23.5} r={1.4} fill="#e85d75" />}
      {kind === 'library' && <rect x={10.5} y={16} width={3} height={3} fill={lit ? '#ffd36e' : '#fff6d6'} />}
      {lit && <rect className="ck-mini-lit" x={20.5} y={19} width={3} height={3} fill="#ffd36e" />}
      {snow && <path className="ck-mini-snow" d="M5.6 13.6 L17 4.2 L28.4 13.6 Q26.4 12.2 24.4 13.2 Q22.2 11.6 20 12.9 Q17.6 11.4 15.2 12.9 Q12.8 11.5 10.6 13.1 Q8 12 5.6 13.6 Z" />}
    </svg>
  )
}
