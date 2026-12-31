import type { ReactNode } from 'react'
import { SHOP_PIECES, shopInfo, shopkeeperOf } from '#/lib/shops'
import type { ShopKind, ShopPalette, ShopPieceId } from '#/lib/shops'
import { VillagerFigure } from './VillagerArt'

const LINE = 'rgba(92, 72, 104, 0.55)'
const STONE = '#d9cfc4'
const GLASS = '#e6f4fb'
const GLOW = '#ffe7a3'

/**
 * A village shop (Hanna, 10 December 2026, T-0187), drawn flat and pastel like the cottages: its
 * pieces go up one finished book at a time (foundation, walls, door, big window, awning, sign,
 * window display, lamp, flower boxes) and at the tenth its shopkeeper stands in the doorway, or beside
 * the door when the lane draws them there (`outside`).
 * The next piece shows as a faint dashed outline; a new one can pop in once (`popPiece`).
 */
export function ShopArt({
  kind,
  round,
  palette,
  pieces,
  ghostNext,
  popPiece,
  size = 86,
  snow,
  lit,
  wave,
  outside,
}: {
  kind: ShopKind
  round: number
  palette: ShopPalette
  /** whole pieces standing (10 when done) */
  pieces: number
  ghostNext?: boolean
  popPiece?: number
  size?: number
  snow?: boolean
  lit?: boolean
  /** the shopkeeper waves (a shop just opened) */
  wave?: boolean
  /** the shopkeeper is drawn somewhere else, by whoever shows this */
  outside?: boolean
}) {
  const info = shopInfo(kind)
  const draw: Record<ShopPieceId, ReactNode> = {
    foundation: <rect x={8} y={80} width={84} height={8} rx={2} fill={STONE} stroke={LINE} />,
    walls: (
      <>
        <rect x={14} y={28} width={72} height={52} fill={palette.wall} stroke={LINE} />
        <rect x={10} y={21} width={80} height={8} rx={2} fill={palette.roof} stroke={LINE} />
        {snow && <path className="ck-mini-snow" d="M10 22 Q14 17 20 20 Q28 16 36 20 Q44 16 52 20 Q60 16 68 20 Q76 16 84 20 Q88 18 90 22 Z" />}
      </>
    ),
    door: (
      <>
        <rect x={62} y={52} width={17} height={28} rx={3} fill={palette.door} stroke={LINE} />
        <circle cx={75} cy={67} r={1.3} fill="#ffffff" />
      </>
    ),
    window: (
      <>
        <rect x={19} y={50} width={38} height={24} rx={2} fill={lit ? GLOW : GLASS} stroke="#ffffff" strokeWidth={2} />
        <path d="M38 50 V74" stroke="#ffffff" strokeWidth={1.5} />
      </>
    ),
    awning: (
      <>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={16 + i * 8.5} y={40} width={8.5} height={7} fill={palette.awning[i % 2]} />
        ))}
        <path
          d={`M16 47 ${Array.from({ length: 8 }, () => `q4.25 5 8.5 0`).join(' ')} Z`}
          fill={palette.awning[0]}
          stroke={LINE}
          strokeWidth={0.6}
        />
        <rect x={16} y={40} width={68} height={7} fill="none" stroke={LINE} strokeWidth={0.6} />
      </>
    ),
    sign: (
      <g className="ck-shop-sign">
        <rect x={24} y={30} width={52} height={9} rx={2} fill="#fffaf3" stroke={LINE} />
        <text x={50} y={37} textAnchor="middle" className="shop-sign-text">
          {info.sign}
        </text>
      </g>
    ),
    display: (
      <>
        <text x={28} y={71} fontSize={11} textAnchor="middle">
          {info.display[0]}
        </text>
        <text x={48} y={71} fontSize={11} textAnchor="middle">
          {info.display[1]}
        </text>
      </>
    ),
    lamp: (
      <>
        <rect x={88.5} y={56} width={2} height={30} fill="#6e5f78" />
        <circle cx={89.5} cy={54} r={3.4} fill={lit ? '#ffd36e' : '#fff3c9'} stroke={LINE} strokeWidth={0.6} className={lit ? 'shop-lamp-lit' : undefined} />
      </>
    ),
    flowers: (
      <>
        <rect x={18} y={74} width={40} height={5} rx={1} fill="#c49a74" stroke={LINE} strokeWidth={0.6} />
        {[22, 28, 34, 40, 46, 52].map((x, i) => (
          <circle key={x} cx={x} cy={73} r={2.2} fill={i % 2 ? '#f49ab3' : '#ffd66b'} />
        ))}
      </>
    ),
    keeper: (
      <g transform="translate(57.5 60) scale(0.26)">
        <VillagerFigure villager={shopkeeperOf(kind, round)} wave={wave} plain={pieces < 10} />
      </g>
    ),
  }
  return (
    <svg className="shop-art" viewBox="0 0 100 92" width={size} height={(size * 92) / 100} aria-hidden="true">
      {SHOP_PIECES.map(({ id }, i) => {
        if (id === 'keeper' && outside) return null
        if (i < pieces)
          return (
            <g key={id} className={`ck-piece shop-${id}${i === popPiece ? ' ck-pop' : ''}`}>
              {draw[id]}
            </g>
          )
        if (ghostNext && i === pieces)
          return (
            <g key={id} className={`ck-ghost shop-${id}`}>
              {draw[id]}
            </g>
          )
        return null
      })}
    </svg>
  )
}

/** A little wooden signpost at the top of a reading year's street. */
export function SignpostArt({ size = 46, snow }: { size?: number; snow?: boolean }) {
  return (
    <svg className="vp-signpost-art" viewBox="0 0 40 50" width={size} height={(size * 50) / 40} aria-hidden="true">
      <rect x={18} y={10} width={4} height={40} rx={1} fill="#a87b5a" />
      <path d="M5 12 H31 L37 18 L31 24 H5 Z" fill="#d9b48a" stroke={LINE} />
      <path d="M35 28 H9 L3 34 L9 40 H35 Z" fill="#e8c9a0" stroke={LINE} />
      {snow && <path className="ck-mini-snow" d="M5 12 Q12 8 20 11 Q27 8 31 12 Z" />}
    </svg>
  )
}
