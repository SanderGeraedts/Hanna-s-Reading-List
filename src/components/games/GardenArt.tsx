import type { ReactElement } from 'react'
import type { Code } from '#/lib/walledGarden'

/**
 * The walled garden's things, flat and pastel (Hanna, 5 December 2026): each drawn around 0,0 in
 * about 40 × 40. Our own drawings.
 */

const STEM = '#6fae7b'
const LEAF = '#8fcf98'
const PETAL = '#f4a6c4'
const PETAL2 = '#c8b1ee'
const STONE = '#c9c4bd'
const STONE_D = '#a9a39b'
const WATER = '#a8d4f2'
const TRUNK = '#a9785a'
const CROWN = '#7fc18c'
const APPLE = '#e5636e'

function Flower({ x = 0, y = 0, s = 1, c = PETAL }: { x?: number; y?: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5} fill={c} transform={`rotate(${a})`} />
      ))}
      <circle r={3} fill="#fbe3a1" />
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
      {apples && [[-5, -6], [5, -2], [0, 2], [6, -9], [-7, 1]].map(([ax, ay]) => <circle key={`${ax}${ay}`} cx={ax} cy={ay} r={2} fill={APPLE} />)}
    </g>
  )
}

export function GardenThing({ code }: { code: Code }) {
  switch (code) {
    case 'f0':
      return <ellipse rx={5} ry={7} fill="#b08463" transform="rotate(25)" />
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
          <path d="M-5 10 H5" stroke="#c8b1ee" strokeWidth={4} />
          <Flower x={-7} y={-4} s={0.9} />
          <Flower x={7} y={-4} s={0.9} c={PETAL2} />
          <Flower x={0} y={-10} s={1} c="#fbd38d" />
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
      return <ellipse rx={9} ry={6} fill={STONE} stroke={STONE_D} strokeWidth={1} />
    case 's1':
      return <ellipse rx={14} ry={7} fill={STONE} stroke={STONE_D} strokeWidth={1.5} />
    case 's2':
      return (
        <g>
          <ellipse cx={-9} cy={8} rx={8} ry={4} fill={STONE} stroke={STONE_D} />
          <ellipse cx={2} cy={0} rx={8} ry={4} fill={STONE} stroke={STONE_D} />
          <ellipse cx={11} cy={-9} rx={8} ry={4} fill={STONE} stroke={STONE_D} />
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
          <ellipse cy={3} rx={6} ry={7} fill="#c89566" />
          <path d="M-7 -2 Q0 -10 7 -2 Z" fill="#8a6447" />
          <path d="M0 -6 V-10" stroke="#8a6447" strokeWidth={2} />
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
          <path d="M-20 17 H20 M-17 12 V20 M-5 12 V20 M7 12 V20 M19 12 V20" stroke="#d9b48c" strokeWidth={2} />
        </g>
      )
    case 'e0':
      return <ellipse rx={7} ry={9} fill="#fff6e4" stroke="#e5d3b3" strokeWidth={1.2} />
    case 'e1':
      return (
        <g>
          <circle cy={3} r={9} fill="#fbe08a" />
          <circle cy={-7} r={6} fill="#fbe08a" />
          <path d="M5 -7 L9 -6 L5 -5 Z" fill="#f2a06b" />
          <circle cx={2} cy={-8} r={1} fill="#4a3a3a" />
        </g>
      )
    case 'e2':
      return (
        <g>
          <ellipse cy={4} rx={13} ry={10} fill="#fffaf0" stroke="#e5d3b3" />
          <circle cx={9} cy={-6} r={6} fill="#fffaf0" stroke="#e5d3b3" />
          <path d="M7 -12 Q9 -16 11 -12 Q13 -15 13 -10 Z" fill={APPLE} />
          <path d="M15 -6 L19 -5 L15 -4 Z" fill="#f2a06b" />
          <circle cx={10} cy={-7} r={1} fill="#4a3a3a" />
          <path d="M-12 0 Q-18 -6 -14 -10" stroke="#e5d3b3" strokeWidth={3} fill="none" />
          <path d="M-3 13 V18 M3 13 V18" stroke="#f2a06b" strokeWidth={2} />
        </g>
      )
    case 'b0':
      return (
        <g>
          <ellipse cx={-3} cy={-7} rx={5} ry={4} fill="#e8f4fb" opacity={0.9} />
          <ellipse cx={4} cy={-7} rx={5} ry={4} fill="#e8f4fb" opacity={0.9} />
          <ellipse rx={9} ry={6} fill="#f7d26a" />
          <path d="M-3 -6 V6 M3 -6 V6" stroke="#4a3a3a" strokeWidth={2.2} />
        </g>
      )
    case 'b1':
      return (
        <g>
          <path d="M-14 16 H14 V8 Q14 -16 0 -16 Q-14 -16 -14 8 Z" fill="#f1c76f" />
          <path d="M-14 8 H14 M-13 0 H13 M-10 -8 H10" stroke="#d4a24c" strokeWidth={1.8} />
          <path d="M-4 16 V10 A4 4 0 0 1 4 10 V16 Z" fill="#7a5a3a" />
        </g>
      )
    default:
      return null
  }
}

/** The garden picture's backdrop: a brick wall all round, a lawn, a little gate. viewBox 0 0 400 260. */
export function WalledBackdrop() {
  const bricks: ReactElement[] = []
  for (let y = 0; y < 260; y += 10) {
    const off = (y / 10) % 2 ? 10 : 0
    bricks.push(<path key={`h${y}`} d={`M0 ${y} H400`} />)
    for (let x = off; x < 400; x += 20) bricks.push(<path key={`v${y}-${x}`} d={`M${x} ${y} V${y + 10}`} />)
  }
  return (
    <g>
      <rect width={400} height={260} fill="#e9a99a" />
      <g stroke="#d48f80" strokeWidth={1}>{bricks}</g>
      <rect x={22} y={22} width={356} height={216} rx={10} fill="#bfe3b4" />
      <path d="M22 70 Q120 54 210 72 T378 66 V238 H22 Z" fill="#b2dba6" />
      <rect x={180} y={232} width={40} height={28} fill="#c9a27a" />
      <path d="M180 240 H220 M180 250 H220 M190 232 V260 M200 232 V260 M210 232 V260" stroke="#a9805a" strokeWidth={1.5} />
      {/* ivy on the wall */}
      {[40, 120, 300, 350].map((x) => (
        <g key={x} fill="#8fcf98">
          <circle cx={x} cy={14} r={5} />
          <circle cx={x + 7} cy={18} r={4} />
          <circle cx={x - 6} cy={20} r={4} />
        </g>
      ))}
    </g>
  )
}

/** Where a placed thing sits on the picture: x, y in % of the lawn. */
export const lawnPoint = (x: number, y: number) => ({ px: 40 + x * 3.2, py: 50 + y * 1.7 })
export const fromLawn = (px: number, py: number) => ({ x: (px - 40) / 3.2, y: (py - 50) / 1.7 })
