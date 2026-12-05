import type { ReactNode } from 'react'
import { HideawayArt, JobArt } from './TidyExtras'
import { FLOOR_Y, PAD, PITCH, ROOM_H, ROOM_W, slotAt, zoneRect } from '#/lib/tidy'
import type { Decor, Furniture, Room, Species, Thing, Zone } from '#/lib/tidy'

/**
 * The tidy-up rooms' drawings (Hanna, 5 December 2026): flat, pastel storybook rooms in the
 * cottage's and treehouse's style, our own art. One SVG per room (viewBox 400 × 330, the floor
 * from y 182): the wall and floor, a little decor, the furniture each zone stands for, the things
 * (drawn around 0,0, about 18 wide) and the resident who moves in when it's tidy.
 */

const LINE = 'rgba(80, 56, 72, 0.35)'
const WOOD = '#c49a74'
const WOOD_DARK = '#a87b5a'
const INK = '#5a4458'
/** Where the resident stands once the room is tidy. */
export const RESIDENT_Y = 250

/** One thing, centred on 0,0. */
export function ThingShape({ thing, colour }: { thing: Thing; colour: string }) {
  const s = { stroke: LINE, strokeWidth: 0.8 }
  switch (thing) {
    case 'book':
      return (
        <g>
          <rect x={-5} y={-9} width={10} height={18} rx={1.2} fill={colour} {...s} />
          <rect x={-5} y={-5} width={10} height={1.6} fill="rgba(255,255,255,0.6)" />
          <rect x={-5} y={3.4} width={10} height={1.6} fill="rgba(255,255,255,0.6)" />
        </g>
      )
    case 'notebook':
      return (
        <g>
          <rect x={-7} y={-8} width={14} height={16} rx={1.5} fill={colour} {...s} />
          <rect x={-4} y={-4} width={8} height={4} rx={0.8} fill="#fffaf0" />
          <path d="M-7 -6 h-1.6 M-7 -2 h-1.6 M-7 2 h-1.6 M-7 6 h-1.6" stroke={INK} strokeWidth={0.8} />
        </g>
      )
    case 'mug':
      return (
        <g>
          <path d="M5 -3 q6 0 6 4 t-6 4" fill="none" stroke={colour} strokeWidth={2.2} />
          <rect x={-7} y={-7} width={12} height={14} rx={2.5} fill={colour} {...s} />
          <path d="M-4 -2 h6" stroke="rgba(255,255,255,0.7)" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'plate':
      return (
        <g>
          <circle r={9} fill={colour} {...s} />
          <circle r={5.6} fill="none" stroke="rgba(90,70,90,0.2)" strokeWidth={1} />
        </g>
      )
    case 'jar':
      return (
        <g>
          <rect x={-5} y={-10} width={10} height={4} rx={1} fill={WOOD} {...s} />
          <rect x={-7} y={-6} width={14} height={15} rx={3} fill="#fbf6ec" {...s} />
          <rect x={-5} y={-1} width={10} height={8} rx={2} fill={colour} />
        </g>
      )
    case 'towel':
      return (
        <g>
          <rect x={-8} y={-9} width={16} height={18} rx={2} fill={colour} {...s} />
          <path d="M-8 5 h16" stroke="rgba(255,255,255,0.75)" strokeWidth={1.6} />
          <path d="M-8 -6 h16" stroke="rgba(90,70,90,0.18)" strokeWidth={1} />
        </g>
      )
    case 'bottle':
      return (
        <g>
          <rect x={-2.4} y={-10} width={4.8} height={4} rx={1} fill="#fbf6ec" {...s} />
          <rect x={-6} y={-6} width={12} height={16} rx={4} fill={colour} {...s} />
          <rect x={-3.5} y={-1} width={7} height={6} rx={1.2} fill="rgba(255,255,255,0.7)" />
        </g>
      )
    case 'duck':
      return (
        <g>
          <ellipse cx={0} cy={3} rx={9} ry={6} fill={colour} {...s} />
          <circle cx={3} cy={-4} r={5} fill={colour} {...s} />
          <path d="M7.5 -4 l4 1.4 -4 1.2z" fill="#f2a06b" />
          <circle cx={4.4} cy={-5} r={0.9} fill={INK} />
        </g>
      )
    case 'yarn':
      return (
        <g>
          <circle r={8.5} fill={colour} {...s} />
          <path d="M-7 -3 q7 -4 14 2 M-8 2 q8 -5 15 3 M-4 -7 q2 7 -1 15 M2 -8 q3 8 0 16" fill="none" stroke="rgba(90,60,90,0.25)" strokeWidth={0.9} />
          <path d="M6 6 q5 2 4 6" fill="none" stroke={colour} strokeWidth={1.4} />
        </g>
      )
    case 'spool':
      return (
        <g>
          <rect x={-6} y={-9} width={12} height={3} rx={1} fill={WOOD} {...s} />
          <rect x={-6} y={6} width={12} height={3} rx={1} fill={WOOD} {...s} />
          <rect x={-4.5} y={-6} width={9} height={12} fill={colour} {...s} />
        </g>
      )
    case 'bread':
      return (
        <g>
          <path d="M-9 4 q0 -11 9 -11 q9 0 9 11 z" fill={colour} {...s} />
          <path d="M-4 -3 l2 3 M0 -4 l2 3 M4 -3 l2 3" stroke="rgba(120,70,40,0.45)" strokeWidth={1.1} strokeLinecap="round" />
          <rect x={-9} y={3} width={18} height={4} rx={2} fill={colour} {...s} />
        </g>
      )
    case 'cupcake':
      return (
        <g>
          <path d="M-6 0 h12 l-2 9 h-8z" fill="#e7c9a6" {...s} />
          <path d="M-8 1 q0 -9 8 -9 q8 0 8 9 z" fill={colour} {...s} />
          <circle cx={0} cy={-9} r={2} fill="#e98a9a" />
        </g>
      )
    case 'flower':
      return (
        <g>
          <path d="M0 2 v8" stroke="#8fb987" strokeWidth={1.6} />
          <path d="M0 7 q4 -3 6 -1" fill="none" stroke="#8fb987" strokeWidth={1.4} />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-6} rx={2.8} ry={4} fill={colour} stroke={LINE} strokeWidth={0.6} transform={`rotate(${a} 0 -3)`} />
          ))}
          <circle cx={0} cy={-3} r={2.2} fill="#f6d36b" />
        </g>
      )
    case 'pot':
      return (
        <g>
          <path d="M-3 -4 q-3 -6 0 -7 M2 -4 q4 -5 2 -7" fill="none" stroke="#8fb987" strokeWidth={1.8} strokeLinecap="round" />
          <path d="M-7 -4 h14 l-2 13 h-10z" fill={colour} {...s} />
          <rect x={-8} y={-5} width={16} height={3.4} rx={1} fill={colour} {...s} />
        </g>
      )
    case 'block':
      return (
        <g>
          <rect x={-8} y={-8} width={16} height={16} rx={2} fill={colour} {...s} />
          <rect x={-4.5} y={-4.5} width={9} height={9} rx={1.2} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} />
        </g>
      )
    case 'pencil':
      return (
        <g transform="rotate(-35)">
          <rect x={-2.6} y={-9} width={5.2} height={14} fill={colour} {...s} />
          <path d="M-2.6 5 l2.6 5 2.6 -5z" fill="#f1d9b8" {...s} />
          <path d="M-0.8 8.6 l0.8 1.6 0.8 -1.6z" fill={INK} />
          <rect x={-2.6} y={-11} width={5.2} height={2.4} rx={1} fill="#f4b6cf" />
        </g>
      )
    case 'teddy':
      return (
        <g>
          <circle cx={-5} cy={-7} r={3} fill={colour} {...s} />
          <circle cx={5} cy={-7} r={3} fill={colour} {...s} />
          <ellipse cx={0} cy={5} rx={6.5} ry={5} fill={colour} {...s} />
          <circle cx={0} cy={-3} r={6} fill={colour} {...s} />
          <ellipse cx={0} cy={-1} rx={2.6} ry={2} fill="rgba(255,255,255,0.65)" />
          <circle cx={-2.2} cy={-4.4} r={0.8} fill={INK} />
          <circle cx={2.2} cy={-4.4} r={0.8} fill={INK} />
        </g>
      )
    case 'hat':
      return (
        <g>
          <ellipse cx={0} cy={5} rx={10} ry={3} fill={colour} {...s} />
          <path d="M-6 5 q0 -12 6 -12 q6 0 6 12z" fill={colour} {...s} />
          <rect x={-6} y={0.5} width={12} height={2.4} fill="rgba(255,255,255,0.6)" />
        </g>
      )
    case 'boot':
      return (
        <g>
          <path d="M-5 -9 h7 v11 h6 q2 0 2 3 v4 h-15z" fill={colour} {...s} />
          <path d="M-5 6 h15" stroke="rgba(60,40,40,0.35)" strokeWidth={1.2} />
        </g>
      )
    case 'cushion':
      return (
        <g>
          <path d="M-9 -7 q9 3 18 0 q-3 7 0 14 q-9 -3 -18 0 q3 -7 0 -14z" fill={colour} {...s} />
          <circle r={1.4} fill="rgba(90,70,90,0.3)" />
        </g>
      )
    case 'candle':
      return (
        <g>
          <path d="M0 -10 q3 3 0 5 q-3 -2 0 -5z" fill="#ffd36e" />
          <rect x={-3} y={-5} width={6} height={12} rx={1} fill={colour} {...s} />
          <ellipse cx={0} cy={8} rx={6} ry={1.8} fill={WOOD} />
        </g>
      )
  }
}

/** The faint outline a thing's home place shows (a "spots" zone). */
export function ThingOutline({ thing, x, y }: { thing: Thing; x: number; y: number }) {
  return (
    <g className="tidy-outline" transform={`translate(${x} ${y})`}>
      <ThingShape thing={thing} colour="transparent" />
    </g>
  )
}

/** The furniture a zone stands for: shelves, a rack of hooks, a rail, a seat, a stand, a pegboard, or a box with its sign. */
export function ZoneFurniture({ zone }: { zone: Zone }) {
  const r = zoneRect(zone)
  const rows = Array.from({ length: zone.rows }, (_, i) => i)
  const cols = Array.from({ length: zone.cols }, (_, i) => i)
  const rowY = (i: number) => r.y + PAD + (i + 1) * PITCH
  const kind: Furniture = zone.furniture
  let body: ReactNode
  switch (kind) {
    case 'shelf':
      body = (
        <>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={3} fill="#e6cfb3" stroke={WOOD_DARK} strokeWidth={1.4} />
          {rows.map((i) => (
            <rect key={i} x={r.x + 2} y={rowY(i) - 2} width={r.w - 4} height={4} rx={1} fill={WOOD} />
          ))}
        </>
      )
      break
    case 'rack':
      body = (
        <>
          {rows.map((i) => (
            <g key={i}>
              <rect x={r.x} y={r.y + PAD + i * PITCH - 1} width={r.w} height={5} rx={2} fill={WOOD} />
              {cols.map((c) => {
                const at = slotAt(zone, i * zone.cols + c)
                return <path key={c} d={`M${at.x} ${at.y - 9} v3`} stroke={WOOD_DARK} strokeWidth={1.6} strokeLinecap="round" />
              })}
            </g>
          ))}
        </>
      )
      break
    case 'plates':
      body = (
        <>
          <rect x={r.x} y={r.y + r.h - 8} width={r.w} height={6} rx={2} fill={WOOD} />
          {Array.from({ length: zone.cols + 1 }, (_, c) => (
            <path key={c} d={`M${r.x + PAD + c * PITCH} ${r.y + r.h - 8} v-12`} stroke={WOOD_DARK} strokeWidth={1.8} strokeLinecap="round" />
          ))}
        </>
      )
      break
    case 'rail':
      body = (
        <>
          {rows.map((i) => (
            <rect key={i} x={r.x} y={r.y + PAD + i * PITCH} width={r.w} height={3} rx={1.5} fill="#c9c3cf" />
          ))}
          <circle cx={r.x + 2} cy={r.y + PAD + 1.5} r={3} fill="#b9b2c0" />
          <circle cx={r.x + r.w - 2} cy={r.y + PAD + 1.5} r={3} fill="#b9b2c0" />
        </>
      )
      break
    case 'seat':
      body = (
        <>
          <rect x={r.x} y={r.y + r.h - 12} width={r.w} height={12} rx={3} fill={WOOD} />
          <rect x={r.x + 4} y={r.y + r.h - 4} width={r.w - 8} height={6} fill={WOOD_DARK} />
        </>
      )
      break
    case 'stand':
      body = (
        <>
          {rows.map((i) => (
            <rect key={i} x={r.x} y={rowY(i) - 2} width={r.w} height={4} rx={2} fill="#efe2d0" stroke={WOOD_DARK} strokeWidth={0.8} />
          ))}
          <rect x={r.x + r.w / 2 - 2} y={r.y + PAD} width={4} height={r.h - PAD} fill={WOOD_DARK} />
        </>
      )
      break
    case 'pegboard':
      body = (
        <>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={3} fill="#efe0c8" stroke={WOOD_DARK} strokeWidth={1.2} />
          {rows.flatMap((i) =>
            cols.map((c) => {
              const at = slotAt(zone, i * zone.cols + c)
              return <circle key={`${i}-${c}`} cx={at.x} cy={at.y - 10} r={1.2} fill={WOOD_DARK} />
            }),
          )}
        </>
      )
      break
    case 'crate':
    case 'basket':
    case 'bucket':
    case 'tub': {
      const fill = kind === 'crate' ? '#dcbb92' : kind === 'basket' ? '#e5c79a' : kind === 'bucket' ? '#c8d5de' : '#f3f0ea'
      const edge = kind === 'bucket' ? '#93a6b4' : kind === 'tub' ? '#b8b0bf' : WOOD_DARK
      body = (
        <>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={kind === 'basket' || kind === 'tub' ? 10 : 4} fill={fill} stroke={edge} strokeWidth={1.6} />
          {kind === 'crate' && <path d={`M${r.x} ${r.y + r.h / 2} h${r.w}`} stroke="rgba(120,80,50,0.25)" strokeWidth={1.2} />}
          {kind === 'basket' && <path d={`M${r.x + 4} ${r.y + 10} h${r.w - 8} M${r.x + 4} ${r.y + r.h - 10} h${r.w - 8}`} stroke="rgba(140,100,60,0.3)" strokeWidth={1.2} strokeDasharray="4 3" />}
          {zone.sign && (
            <g>
              <rect x={r.x + r.w / 2 - 26} y={r.y - 9} width={52} height={14} rx={4} fill="#fffaf0" stroke={edge} strokeWidth={1} />
              <text x={r.x + r.w / 2} y={r.y + 1.5} textAnchor="middle" className="tidy-sign">
                {zone.sign}
              </text>
            </g>
          )}
        </>
      )
      break
    }
  }
  return <g className={`tidy-furniture tidy-${kind}`}>{body}</g>
}

function DecorPiece({ kind, x, y, text }: { kind: Decor; x: number; y: number; text?: string }) {
  switch (kind) {
    case 'window':
      return (
        <g>
          <rect x={x - 28} y={y} width={56} height={62} rx={4} fill="#cfe6f5" stroke="#fff8ee" strokeWidth={4} />
          <path d={`M${x} ${y} v62 M${x - 28} ${y + 31} h56`} stroke="#fff8ee" strokeWidth={2.4} />
          <circle className="tidy-window-sun" cx={x + 12} cy={y + 14} r={6} fill="#fff2b8" />
        </g>
      )
    case 'lamp':
      return (
        <g>
          <path d={`M${x} ${y + 18} v118`} stroke="#9b8aa8" strokeWidth={2} />
          <ellipse cx={x} cy={y + 138} rx={10} ry={3} fill="#9b8aa8" />
          <path d={`M${x - 12} ${y + 20} l5 -18 h14 l5 18z`} className="tidy-lamp-shade" />
          <circle className="tidy-lamp-glow" cx={x} cy={y + 22} r={26} />
        </g>
      )
    case 'rug':
      return <ellipse cx={x} cy={y + 46} rx={150} ry={30} fill="rgba(200,177,238,0.35)" stroke="rgba(200,177,238,0.6)" strokeWidth={2} strokeDasharray="6 5" />
    case 'picture':
      return (
        <g>
          <rect x={x - 14} y={y} width={28} height={22} rx={2} fill="#fff8ee" stroke={WOOD} strokeWidth={2} />
          <path d={`M${x - 11} ${y + 18} l7 -8 5 5 4 -4 6 7z`} fill="#a6dfc4" />
          <circle cx={x + 6} cy={y + 6} r={2.4} fill="#f2dc8e" />
        </g>
      )
    case 'plant':
      return (
        <g>
          <path d={`M${x} ${y + 18} q-10 -10 -6 -18 M${x} ${y + 18} q8 -12 4 -20 M${x} ${y + 18} q2 -14 -1 -22`} fill="none" stroke="#8fb987" strokeWidth={3} strokeLinecap="round" />
          <path d={`M${x - 8} ${y + 16} h16 l-2 14 h-12z`} fill="#f7c09c" stroke={LINE} strokeWidth={0.8} />
        </g>
      )
    case 'clock':
      return (
        <g>
          <circle cx={x} cy={y} r={11} fill="#fffaf0" stroke={WOOD} strokeWidth={2.4} />
          <path d={`M${x} ${y} v-7 M${x} ${y} h5`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'counter':
      return (
        <g>
          <rect x={x - 50} y={y} width={100} height={30} rx={2} fill="#efe2d0" stroke={WOOD_DARK} strokeWidth={1.2} />
          <rect x={x - 54} y={y - 4} width={108} height={6} rx={2} fill={WOOD} />
        </g>
      )
    case 'bath':
      return (
        <g>
          <path d={`M${x - 56} ${y} h112 v20 q0 22 -24 22 h-64 q-24 0 -24 -22z`} fill="#fbf8f2" stroke="#b8b0bf" strokeWidth={1.6} />
          <path d={`M${x + 40} ${y} v-26 q0 -8 -8 -8`} fill="none" stroke="#b8b0bf" strokeWidth={2.4} strokeLinecap="round" />
          <circle cx={x - 20} cy={y - 4} r={6} fill="#ffffff" opacity={0.85} />
          <circle cx={x - 8} cy={y - 7} r={4} fill="#ffffff" opacity={0.85} />
        </g>
      )
    case 'oven':
      return (
        <g>
          <rect x={x - 40} y={y} width={80} height={62} rx={8} fill="#e9b796" stroke="#b9815e" strokeWidth={1.6} />
          <path d={`M${x - 26} ${y + 50} v-18 a26 22 0 0 1 52 0 v18z`} fill="#6b4a42" />
          <path className="tidy-oven-fire" d={`M${x - 12} ${y + 50} q4 -12 6 -4 q4 -12 6 0 q4 -10 6 4z`} />
        </g>
      )
    case 'awning':
      return (
        <g>
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${i * 40} ${y} h40 v16 q-10 8 -20 0 q-10 8 -20 0z`} fill={i % 2 ? '#fffaf0' : '#f4b6cf'} />
          ))}
          {text && (
            <text x={x} y={y + 12} textAnchor="middle" className="tidy-sign">
              {text}
            </text>
          )}
        </g>
      )
    case 'door':
      return (
        <g>
          <path d={`M${x - 30} ${FLOOR_Y} v-118 a30 30 0 0 1 60 0 v118z`} fill="#a8cbf2" stroke="#7d9fc4" strokeWidth={1.6} />
          <circle cx={x + 20} cy={y + 90} r={3} fill="#f2dc8e" />
          <circle cx={x} cy={y + 26} r={9} fill="#e6f2fb" stroke="#7d9fc4" strokeWidth={1.2} />
        </g>
      )
    case 'garland':
      return (
        <g>
          <path d={`M0 ${y} Q100 ${y + 18} 200 ${y + 4} T400 ${y}`} fill="none" stroke="#b9a7c9" strokeWidth={1.2} />
          {Array.from({ length: 12 }, (_, i) => {
            const gx = 16 + i * 33
            const gy = y + 7 + Math.sin((gx / 200) * Math.PI) * 4
            return <path key={i} d={`M${gx - 6} ${gy} h12 l-6 10z`} fill={['#f4b6cf', '#a8cbf2', '#f2dc8e', '#a6dfc4'][i % 4]} />
          })}
        </g>
      )
  }
}

/** The room without its things: wall, floor, decor and furniture. */
export function RoomBackdrop({ room, uid }: { room: Room; uid: string }) {
  return (
    <g className="tidy-backdrop">
      <rect width={ROOM_W} height={FLOOR_Y} fill={room.wall} />
      <rect y={FLOOR_Y} width={ROOM_W} height={ROOM_H - FLOOR_Y} fill={room.floor} />
      <path d={Array.from({ length: 9 }, (_, i) => `M${i * 50} ${FLOOR_Y} v${ROOM_H - FLOOR_Y}`).join(' ')} stroke="rgba(90,60,40,0.12)" strokeWidth={1.2} />
      <rect y={FLOOR_Y - 5} width={ROOM_W} height={6} fill="rgba(255,255,255,0.55)" />
      {room.decor.map((d, i) => (
        <DecorPiece key={`${uid}-${i}`} {...d} />
      ))}
      {room.zones.map((z) => (
        <ZoneFurniture key={z.id} zone={z} />
      ))}
    </g>
  )
}

const LOOKS: Record<Species, { fur: string; belly: string; ears: 'tufts' | 'round' | 'pointy' | 'long' | 'small'; tail?: 'bushy' | 'spikes' | 'flat' }> = {
  owl: { fur: '#b9a7c9', belly: '#f3e9f7', ears: 'tufts' },
  bear: { fur: '#c49a74', belly: '#efd9bf', ears: 'round' },
  cat: { fur: '#f2c48f', belly: '#fff3e0', ears: 'pointy' },
  rabbit: { fur: '#efe6f0', belly: '#ffffff', ears: 'long' },
  otter: { fur: '#a98468', belly: '#e9d6c3', ears: 'small', tail: 'flat' },
  hedgehog: { fur: '#b08a6a', belly: '#f3dfc7', ears: 'small', tail: 'spikes' },
  mouse: { fur: '#c9c3cf', belly: '#f6eff6', ears: 'round' },
  fox: { fur: '#f0a36e', belly: '#fff3e6', ears: 'pointy', tail: 'bushy' },
  squirrel: { fur: '#d0875a', belly: '#f8e2cc', ears: 'pointy', tail: 'bushy' },
  vole: { fur: '#b79d88', belly: '#efe1d2', ears: 'small' },
}

/** A room's resident: a little round animal of our own, waving its paw (a CSS wave; none with reduced motion). */
export function Critter({ species, x, y, wave }: { species: Species; x: number; y: number; wave?: boolean }) {
  const l = LOOKS[species]
  const s = { stroke: LINE, strokeWidth: 1 }
  const ears = (() => {
    switch (l.ears) {
      case 'tufts':
        return <path d="M-11 -24 l-3 -10 8 6z M11 -24 l3 -10 -8 6z" fill={l.fur} {...s} />
      case 'round':
        return (
          <>
            <circle cx={-10} cy={-27} r={6} fill={l.fur} {...s} />
            <circle cx={10} cy={-27} r={6} fill={l.fur} {...s} />
            <circle cx={-10} cy={-27} r={3} fill={l.belly} />
            <circle cx={10} cy={-27} r={3} fill={l.belly} />
          </>
        )
      case 'pointy':
        return <path d="M-14 -22 l2 -14 10 9z M14 -22 l-2 -14 -10 9z" fill={l.fur} {...s} />
      case 'long':
        return (
          <>
            <ellipse cx={-6} cy={-40} rx={4.5} ry={14} fill={l.fur} {...s} />
            <ellipse cx={6} cy={-40} rx={4.5} ry={14} fill={l.fur} {...s} />
            <ellipse cx={-6} cy={-40} rx={2} ry={10} fill="#f4b6cf" />
            <ellipse cx={6} cy={-40} rx={2} ry={10} fill="#f4b6cf" />
          </>
        )
      case 'small':
        return (
          <>
            <circle cx={-11} cy={-24} r={3.6} fill={l.fur} {...s} />
            <circle cx={11} cy={-24} r={3.6} fill={l.fur} {...s} />
          </>
        )
    }
  })()
  return (
    <g className="tidy-critter" transform={`translate(${x} ${y})`}>
      {l.tail === 'bushy' && <path d="M12 14 q22 -4 18 -30 q-12 6 -14 22z" fill={l.fur} {...s} />}
      {l.tail === 'flat' && <path d="M12 18 q18 4 22 -2 q-10 -6 -22 -4z" fill={l.fur} {...s} />}
      {l.tail === 'spikes' && <path d="M-18 4 l-6 -6 6 -2 -4 -8 7 1 -1 -9 7 4 2 -8 5 7 5 -6 2 8 7 -3 -2 8 7 2 -6 6z" fill={WOOD_DARK} />}
      <ellipse cx={0} cy={10} rx={15} ry={14} fill={l.fur} {...s} />
      <ellipse cx={0} cy={13} rx={9} ry={9} fill={l.belly} />
      {ears}
      <circle cx={0} cy={-14} r={14} fill={l.fur} {...s} />
      <ellipse cx={0} cy={-9} rx={7} ry={5} fill={l.belly} />
      <circle cx={-5} cy={-16} r={1.8} fill={INK} />
      <circle cx={5} cy={-16} r={1.8} fill={INK} />
      {species === 'owl' ? <path d="M-2 -11 l2 4 2 -4z" fill="#f2a06b" /> : <ellipse cx={0} cy={-11} rx={2} ry={1.4} fill={INK} />}
      <circle cx={-9} cy={-10} r={2.4} fill="#f4b6cf" opacity={0.7} />
      <circle cx={9} cy={-10} r={2.4} fill="#f4b6cf" opacity={0.7} />
      <ellipse cx={-12} cy={10} rx={4} ry={6} fill={l.fur} {...s} />
      <g className={wave ? 'tidy-wave' : undefined}>
        <ellipse cx={14} cy={-2} rx={4} ry={7} fill={l.fur} {...s} transform="rotate(-35 14 4)" />
      </g>
      <ellipse cx={-6} cy={23} rx={6} ry={3} fill={l.fur} {...s} />
      <ellipse cx={6} cy={23} rx={6} ry={3} fill={l.fur} {...s} />
    </g>
  )
}

/** A small picture of a room for its card: lit when tidy, a lock on it while closed. */
export function RoomThumb({ room, state }: { room: Room; state: 'closed' | 'open' | 'tidy' }) {
  return (
    <svg className={`tidy-thumb tidy-thumb-${state}`} viewBox={`0 0 ${ROOM_W} ${ROOM_H}`} aria-hidden="true" focusable="false">
      <RoomBackdrop room={room} uid={`thumb-${room.id}`} />
      {room.hideaways.map((h) => (
        <HideawayArt key={h.id} h={h} open={false} />
      ))}
      {room.jobs.map((j) => (
        <JobArt key={j.id} job={j} done={state === 'tidy'} />
      ))}
      {state === 'tidy' && <Critter species={room.resident.species} x={ROOM_W / 2} y={RESIDENT_Y} />}
      {state === 'closed' && (
        <g>
          <rect width={ROOM_W} height={ROOM_H} fill="rgba(45,32,56,0.45)" />
          <g transform={`translate(${ROOM_W / 2} ${ROOM_H / 2})`}>
            <path d="M-16 -6 v-12 a16 16 0 0 1 32 0 v12" fill="none" stroke="#f2dc8e" strokeWidth={7} />
            <rect x={-26} y={-8} width={52} height={42} rx={8} fill="#f2dc8e" />
            <circle cy={10} r={5} fill="#6b5a3a" />
          </g>
        </g>
      )}
    </svg>
  )
}
