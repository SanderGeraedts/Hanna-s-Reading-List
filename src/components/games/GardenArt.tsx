import type { ReactNode } from 'react'
import { WALLED_SIZES } from '#/lib/gameArt/gameArt'
import { GARDEN_VIEWS, UNIT, downAt, grabBox, lawnPoint } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { GROUNDS, groundFile } from '#/lib/gameArt/names'
import { useGamePicture } from '#/lib/gameArt/pictures'
import type { Code } from '#/lib/walledGarden'
import type { AreaId } from '#/lib/walledAreas'

/**
 * The walled garden's things (Hanna, 5 December 2026): pictures of round 3D toys (T-0280, D-0172; Hanna, 31 December
 * 2026: "Pic look goed"). Under each is a plain drawing, around 0,0 in about 40 × 40: it stands there until the
 * picture is in, and stays when it can't come.
 */

const STEM = '#7f9c78'
const LEAF = '#a7bb9c'
const PETAL = '#d9aaa6'
const PETAL2 = '#b8a9c9'
const BUTTER = '#d8b96a'
const HEART = '#ead39a'
const STONE = '#c9c2b7'
const STONE_D = '#a39b90'
const WATER = '#9fb1c4'
const TRUNK = '#9c7457'
const CROWN = '#8fae86'
const APPLE = '#c96a6a'
const CREAM = '#f1e9d8'
const CREAM_D = '#d8c7a8'
const BEAK = '#d99a6c'
const BEAD = '#3a2e2a'

function Flower({ x = 0, y = 0, s = 1, c = PETAL }: { x?: number; y?: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5} fill={c} transform={`rotate(${a})`} />
      ))}
      <circle r={3} fill={HEART} />
    </g>
  )
}

function Tree({ x = 0, y = 0, s = 1, apples = false }: { x?: number; y?: number; s?: number; apples?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2.5} y={2} width={5} height={14} rx={2} fill={TRUNK} />
      <circle cx={0} cy={-4} r={12} fill={CROWN} />
      <circle cx={-7} cy={0} r={7} fill={CROWN} />
      <circle cx={7} cy={0} r={7} fill={CROWN} />
      {apples && [[-5, -6], [5, -2], [0, 2], [6, -9], [-7, 1]].map(([ax, ay]) => <circle key={`${ax}${ay}`} cx={ax} cy={ay} r={2.1} fill={APPLE} />)}
    </g>
  )
}

/** A bead eye: dark, with a speck of light. */
function Bead({ x, y, r = 1.1 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={BEAD} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#ffffff" opacity={0.85} />
    </g>
  )
}

/** A thing drawn plainly: everything but its eyes. */
function body(code: Code): ReactNode {
  switch (code) {
    case 'f0':
      return (
        <g transform="rotate(25)">
          <ellipse rx={5} ry={7} fill="#a88466" />
        </g>
      )
    case 'f1':
      return (
        <g>
          <path d="M0 14 V-2" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={-6} cy={-4} rx={6} ry={3.5} fill={LEAF} transform="rotate(-25 -6 -4)" />
          <ellipse cx={6} cy={-6} rx={6} ry={3.5} fill={LEAF} transform="rotate(25 6 -6)" />
        </g>
      )
    case 'f2':
      return (
        <g>
          <path d="M0 16 V-2" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={-5} cy={6} rx={5} ry={2.6} fill={LEAF} transform="rotate(-25 -5 6)" />
          <path d="M-6 -2 Q0 -18 6 -2 Q0 2 -6 -2 Z" fill={PETAL} />
        </g>
      )
    case 'f3':
      return (
        <g>
          <path d="M0 18 V0" stroke={STEM} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={5} cy={9} rx={5} ry={2.6} fill={LEAF} transform="rotate(25 5 9)" />
          <Flower y={-4} s={1.3} />
        </g>
      )
    case 'f4':
      return (
        <g>
          <path d="M-8 18 L0 2 L8 18 Z" fill={LEAF} />
          <path d="M-5 10 H5" stroke={PETAL2} strokeWidth={4} />
          <Flower x={-7} y={-4} s={0.9} />
          <Flower x={7} y={-4} s={0.9} c={PETAL2} />
          <Flower x={0} y={-10} s={1} c={BUTTER} />
        </g>
      )
    case 'f5':
      return (
        <g>
          <path d="M-16 20 V-2 A16 16 0 0 1 16 -2 V20" fill="none" stroke={STEM} strokeWidth={4} />
          {[[-16, 8], [-16, -4], [-11, -14], [0, -18], [11, -14], [16, -4], [16, 8]].map(([fx, fy], i) => (
            <Flower key={i} x={fx} y={fy} s={0.6} c={i % 2 ? PETAL2 : PETAL} />
          ))}
        </g>
      )
    case 's0':
      return (
        <g>
          <ellipse rx={9} ry={6} fill={STONE} stroke={STONE_D} strokeWidth={1} />
        </g>
      )
    case 's1':
      return (
        <g>
          <ellipse rx={14} ry={7} fill={STONE} stroke={STONE_D} strokeWidth={1.5} />
        </g>
      )
    case 's2':
      return (
        <g>
          {[[-9, 8], [2, 0], [11, -9]].map(([sx, sy]) => (
            <g key={sx}>
              <ellipse cx={sx} cy={sy} rx={8} ry={4} fill={STONE} stroke={STONE_D} />
            </g>
          ))}
        </g>
      )
    case 's3':
      return (
        <g>
          <rect x={-3.5} y={-2} width={7} height={16} fill={STONE} />
          <rect x={-8} y={13} width={16} height={4} rx={2} fill={STONE_D} />
          <path d="M-15 -6 H15 Q12 4 0 4 Q-12 4 -15 -6 Z" fill={STONE} stroke={STONE_D} />
          <ellipse cx={0} cy={-6} rx={13} ry={2.6} fill={WATER} />
        </g>
      )
    case 's4':
      return (
        <g>
          <path d="M-18 8 H18 Q16 18 0 18 Q-16 18 -18 8 Z" fill={STONE} stroke={STONE_D} />
          <ellipse cx={0} cy={8} rx={17} ry={3} fill={WATER} />
          <rect x={-2.5} y={-8} width={5} height={16} fill={STONE} />
          <path d="M-9 -10 H9 Q7 -4 0 -4 Q-7 -4 -9 -10 Z" fill={STONE} stroke={STONE_D} />
          <path d="M0 -12 Q-6 -20 -10 -10 M0 -12 Q6 -20 10 -10" fill="none" stroke={WATER} strokeWidth={2} strokeLinecap="round" />
        </g>
      )
    case 't0':
      return (
        <g>
          <ellipse cy={3} rx={6} ry={7} fill="#c49a72" />
          <path d="M-7 -2 Q0 -10 7 -2 Z" fill="#86664c" />
          <path d="M0 -6 V-10" stroke="#86664c" strokeWidth={2} />
        </g>
      )
    case 't1':
      return (
        <g>
          <path d="M0 16 V-6" stroke={TRUNK} strokeWidth={2.5} strokeLinecap="round" />
          <ellipse cx={-6} cy={-6} rx={6} ry={3.5} fill={CROWN} transform="rotate(-30 -6 -6)" />
          <ellipse cx={6} cy={-9} rx={6} ry={3.5} fill={CROWN} transform="rotate(30 6 -9)" />
          <ellipse cx={0} cy={-13} rx={3.5} ry={6} fill={CROWN} />
        </g>
      )
    case 't2':
      return <Tree s={0.85} />
    case 't3':
      return <Tree apples />
    case 't4':
      return (
        <g>
          <Tree x={-9} y={-2} s={0.8} apples />
          <Tree x={10} y={2} s={0.8} apples />
          <path d="M-20 17 H20 M-17 12 V20 M-5 12 V20 M7 12 V20 M19 12 V20" stroke="#cdb08e" strokeWidth={2} />
        </g>
      )
    case 'e0':
      return (
        <g>
          <ellipse rx={7} ry={9} fill={CREAM} stroke={CREAM_D} strokeWidth={1.2} />
        </g>
      )
    case 'e1':
      return (
        <g>
          <circle cy={3} r={9} fill={BUTTER} />
          <circle cy={-7} r={6} fill={BUTTER} />
          <path d="M5 -7 L9 -6 L5 -5 Z" fill={BEAK} />
        </g>
      )
    case 'e2':
      return (
        <g>
          <path d="M-12 0 Q-18 -6 -14 -10" stroke={CREAM_D} strokeWidth={3} fill="none" />
          <path d="M-3 13 V18 M3 13 V18" stroke={BEAK} strokeWidth={2} />
          <ellipse cy={4} rx={13} ry={10} fill={CREAM} stroke={CREAM_D} />
          <circle cx={9} cy={-6} r={6} fill={CREAM} stroke={CREAM_D} />
          <path d="M7 -12 Q9 -16 11 -12 Q13 -15 13 -10 Z" fill={APPLE} />
          <path d="M15 -6 L19 -5 L15 -4 Z" fill={BEAK} />
        </g>
      )
    case 'b0':
      return (
        <g>
          <ellipse cx={-3} cy={-7} rx={5} ry={4} fill="#e4eef2" opacity={0.95} />
          <ellipse cx={4} cy={-7} rx={5} ry={4} fill="#e4eef2" opacity={0.95} />
          <ellipse rx={9} ry={6} fill={BUTTER} />
          <path d="M-3 -6 V6 M3 -6 V6" stroke="#5a4a42" strokeWidth={2.2} />
        </g>
      )
    case 'b1':
      return (
        <g>
          <path d="M-14 16 H14 V8 Q14 -16 0 -16 Q-14 -16 -14 8 Z" fill="#dcb874" />
          <path d="M-4 16 V10 A4 4 0 0 1 4 10 V16 Z" fill="#76583d" />
        </g>
      )
    // what two of them grow into (T-0301)
    case 'b2':
      return (
        <g>
          <path d="M-13 18 V8 M13 18 V8" stroke={TRUNK} strokeWidth={3} />
          <rect x={-16} y={-8} width={32} height={20} rx={2} fill="#cdb08e" />
          <path d="M-20 -7 L-15 -19 H15 L20 -7 Z" fill={APPLE} />
          <path d="M-7 10 V5 Q-7 -5 0 -5 Q7 -5 7 5 V10 Z" fill="#dcb874" />
          <circle cy={7} r={2} fill="#76583d" />
        </g>
      )
    case 'e3':
      return (
        <g>
          <path d="M-13 18 V8 M9 18 V8" stroke={TRUNK} strokeWidth={3} />
          <rect x={-16} y={-8} width={28} height={20} rx={2} fill="#e8b7a4" />
          <path d="M-20 -7 L-15 -19 H11 L16 -7 Z" fill="#8fb3a6" />
          <path d="M-6 12 V2 A4 4 0 0 1 2 2 V12 Z" fill="#76583d" />
          <ellipse cx={15} cy={13} rx={6} ry={5} fill={CREAM} stroke={CREAM_D} />
          <circle cx={19} cy={7} r={3} fill={CREAM} stroke={CREAM_D} />
        </g>
      )
    case 's5':
      return (
        <g>
          <ellipse cy={8} rx={20} ry={11} fill={STONE} stroke={STONE_D} />
          <ellipse cy={8} rx={16} ry={8} fill={WATER} />
          <path d="M0 6 V-10 M0 -10 Q-6 -16 -8 -5 M0 -10 Q6 -16 8 -5" fill="none" stroke="#dbe7ee" strokeWidth={2} strokeLinecap="round" />
          {[-8, 7].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={9} rx={4.5} ry={3} fill={CREAM} />
              <circle cx={x + 3} cy={6} r={2.2} fill={CREAM} />
              <path d={`M${x + 5} 6 l3 0.6 l-3 0.8 Z`} fill={BEAK} />
            </g>
          ))}
        </g>
      )
    case 't5':
      return (
        <g>
          <rect x={-3} y={0} width={6} height={18} fill={TRUNK} />
          <circle cx={0} cy={-11} r={11} fill={CROWN} />
          <circle cx={-10} cy={-6} r={7} fill={CROWN} />
          <circle cx={10} cy={-6} r={7} fill={CROWN} />
          <rect x={-8} y={-5} width={16} height={10} rx={1} fill="#cdb08e" />
          <path d="M-10 -5 L0 -12 L10 -5 Z" fill={APPLE} />
          <path d="M-12 5 H12 M6 18 V5 M10 18 V5 M6 9 H10 M6 13 H10" stroke="#8b6b50" strokeWidth={1.6} />
        </g>
      )
    case 'f6':
      return (
        <g>
          <path d="M-17 18 V-10 M17 18 V-10 M-21 -10 H21 M-21 -14 H21" stroke="#e9dcc4" strokeWidth={3} />
          <path d="M-8 12 H8 M-7 12 V17 M7 12 V17" stroke={TRUNK} strokeWidth={2.5} />
          {[[-17, 10], [-17, 0], [-15, -11], [-7, -13], [1, -12], [9, -13], [16, -11], [17, 0], [17, 10]].map(([fx, fy], i) => (
            <Flower key={i} x={fx} y={fy} s={0.55} c={i % 2 ? '#f3c4c4' : PETAL} />
          ))}
        </g>
      )
    default:
      return null
  }
}

/** The bead eyes of the animals. */
function eyes(code: Code): ReactNode {
  if (code === 'e1') return <Bead x={2} y={-8} />
  if (code === 'e2') return <Bead x={10} y={-7} />
  if (code === 'b0') return <Bead x={6.4} y={-1} r={0.9} />
  return null
}

/** The file of a thing's picture. */
export const thingFile = (code: Code) => `walled-${code}`
/** A plain drawing in the garden: this much larger than on the board, its feet this far under its middle. */
const PLAIN = { scale: 1.5, feet: 17 }

/** On the board: `size` is the square its picture fits in, round 0,0. In the garden (`view`) every thing has its own size and stands with its feet at 0,0; `much` is how large when it is crowded there. */
export function GardenThing({ code, size = 38, view, much = 1 }: { code: Code; size?: number; view?: GardenView; much?: number }) {
  const own = Object.hasOwn(WALLED_SIZES, code) ? WALLED_SIZES[code] : null
  const src = useGamePicture(own && thingFile(code))
  if (!own) return null
  const plain = (
    <>
      {body(code)}
      {eyes(code)}
    </>
  )
  if (!view) return <g data-toy={src ? 'picture' : 'plain'}>{src ? <image href={src} x={-size / 2} y={-size / 2} width={size} height={size} /> : plain}</g>
  const scale = GARDEN_VIEWS[view].scale * much
  const [w, h] = [own[0] * UNIT * scale, own[1] * UNIT * scale]
  const top = -own[2] * h
  const grab = grabBox(view, code, much)
  return (
    <g data-toy={src ? 'picture' : 'plain'}>
      {src ? <image href={src} x={-w / 2} y={top} width={w} height={h} /> : <g transform={`scale(${PLAIN.scale * scale}) translate(0 ${-PLAIN.feet})`}>{plain}</g>}
      <rect className="wg-grab" x={grab.x} y={grab.y} width={grab.w} height={grab.h} />
    </g>
  )
}
/** How far a placed thing's middle is above its feet: what she drops lands where she holds it. */
export const middleAbove = (view: GardenView, code: Code, much = 1) => (WALLED_SIZES[code] ? (WALLED_SIZES[code][2] - 0.5) * WALLED_SIZES[code][1] * UNIT * GARDEN_VIEWS[view].scale * much : 0)

/** The line in an empty garden stands on paper: over the lawn and the paths it would be hard to read. */
export const EMPTY_PAPER = '#fbf3e4'
export function EmptyLine({ view, lines }: { view: GardenView; lines: readonly string[] }) {
  const { px, py } = lawnPoint(view, 50, 50)
  return (
    <g>
      <rect x={px - (lines.length > 1 ? 134 : 118)} y={py - 17} width={lines.length > 1 ? 268 : 236} height={10 + 18 * lines.length} rx={14} fill={EMPTY_PAPER} />
      {lines.map((line, i) => (
        <text key={line} x={px} y={py + 1.5 + i * 18} textAnchor="middle" className="wg-empty-text">
          {line}
        </text>
      ))}
    </g>
  )
}

/** The three areas outside the wall (T-0301) plainly: sky, hills, lawn, and what makes each its own. */
function PlainArea({ area, view }: { area: AreaId; view: GardenView }) {
  const { w, h, d } = GARDEN_VIEWS[view]
  const [W, H] = [w * UNIT, h * UNIT]
  const foot = downAt(view, -d / 2)
  const mid = downAt(view, 0.05)
  return (
    <g className="wg-ground" data-ground="plain">
      <rect width={W} height={H} fill="#e2efdc" />
      <rect y={foot - 40} width={W} height={42} fill="#cfe0b6" />
      <rect y={foot} width={W} height={H - foot} fill={area === 'm' ? '#bcd59a' : '#b5d29b'} />
      {area === 'o' && <path d={`M0 ${foot + 22} H${W} M0 ${foot + 32} H${W}`} stroke="#cdb08e" strokeWidth={4} />}
      {area === 'p' && <ellipse cx={W / 2} cy={mid} rx={W * 0.31} ry={d * 0.24 * UNIT * 0.53} fill={WATER} stroke="#e8d9b6" strokeWidth={14} />}
      {area === 'm' && <path d={`M${W * 0.4} ${foot} Q${W * 0.25} ${mid} ${W * 0.6} ${mid + 40} T${W * 0.55} ${H}`} fill="none" stroke="#ead9b4" strokeWidth={34} />}
    </g>
  )
}

/**
 * The garden behind its wall (Hanna, 31 December 2026: "Pic look goed"): a brick wall with a green door, two paths and the
 * place where they cross; and the other three areas (T-0301). The same plainly, with the ground in the same places, until the picture is in or when it can't come.
 */
export function AreaBackdrop({ view, area }: { view: GardenView; area: AreaId }) {
  const src = useGamePicture(groundFile(area, view))
  const { w, h, d } = GARDEN_VIEWS[view]
  const [W, H] = [w * UNIT, h * UNIT]
  if (src) return <image className="wg-ground" data-ground="picture" data-area={GROUNDS[area]} href={src} width={W} height={H} />
  if (area !== 'w') return <PlainArea area={area} view={view} />
  const at = (z: number) => downAt(view, z)
  const foot = at(-d / 2)
  const wall = 50
  return (
    <g className="wg-ground" data-ground="plain">
      <rect width={W} height={H} fill="#dcecef" />
      <rect y={foot - wall} width={W} height={wall} fill="#d99a87" />
      <rect y={foot - wall - 6} width={W} height={8} fill="#e9dccb" />
      <rect x={W / 2 - 18} y={foot - wall + 4} width={36} height={wall - 4} rx={8} fill="#8fb0a2" />
      <rect y={foot} width={W} height={H - foot} fill="#b5d29b" />
      <g fill="#ecdcc0">
        <rect x={W / 2 - 0.52 * UNIT} y={foot} width={1.04 * UNIT} height={H - foot} />
        <rect y={at(0.05)} width={W} height={at(1.05) - at(0.05)} />
        <ellipse cx={W / 2} cy={at(0.55)} rx={UNIT} ry={at(0.95) - at(0)} />
      </g>
    </g>
  )
}
