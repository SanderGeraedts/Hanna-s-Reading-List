import type { Season } from './garden/seasons'
import type { Globe } from './snowGlobes'

/**
 * How a snow globe is laid out and how its fill moves (T-0222 Design), shared by the felt globe on
 * the page and the 3D globes on the shelf and in the room. Coordinates are in a unit globe: the
 * ground is a disc of radius 1 seen from the front (x left to right, d from the back -1 to the
 * front 1); the water is the unit circle in the front view (x, y up, the ground at GROUND_Y).
 * Nothing here is saved.
 */

export const GROUND_Y = -0.5
/** Fill particles at full (page and zoom); fewer as it fills. */
export const MAX_PARTICLES = 90

/** A small deterministic number in [0, 1) from a few integers. */
export function hash01(...n: number[]): number {
  let h = 2166136261
  for (const x of n) {
    h ^= Math.floor(x * 1000) | 0
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

export type PieceSize = 'small' | 'medium' | 'big'
export interface PiecePlace {
  size: PieceSize
  name: string
  /** -1 left .. 1 right */
  x: number
  /** -1 back .. 1 front */
  d: number
  colour: string
}

const SEASON_COLOURS: Record<Season, readonly string[]> = {
  winter: ['#c0392b', '#2f6b3a', '#f5ecd9', '#6fa8dc', '#e8b04a', '#8a5a3c'],
  spring: ['#f4b6cf', '#f5d76e', '#7cc47f', '#bcd9f2', '#c9b1ea', '#ffffff'],
  summer: ['#f2a65a', '#6fa8dc', '#f5d76e', '#e86a6a', '#7cc47f', '#fffaf0'],
  autumn: ['#e3925a', '#c9603b', '#e8b04a', '#8a5a3c', '#5f8a45', '#b5542f'],
}

/** Where every piece stands: small ones round the rim first, then inwards; medium in between; big behind the main scene. */
export function piecePlaces(g: Pick<Globe, 'season' | 'small' | 'medium' | 'big'>): PiecePlace[] {
  const pal = SEASON_COLOURS[g.season]
  const out: PiecePlace[] = []
  const ring = (n: number, i: number, r: number, from: number, to: number) => {
    const a = from + ((to - from) * (i + 0.5)) / n
    return { x: Math.cos(a) * r, d: Math.sin(a) * r }
  }
  // big: behind the scene, on an arc at the back
  g.big.forEach((name, i) => out.push({ size: 'big', name, ...ring(4, i, 0.62, Math.PI * 1.15, Math.PI * 1.85), colour: pal[(i * 2) % pal.length] }))
  // medium: either side of the scene, middle ring
  g.medium.forEach((name, i) => {
    const side = i % 2 === 0 ? -1 : 1
    const k = Math.floor(i / 2)
    out.push({ size: 'medium', name, x: side * (0.5 + 0.06 * (k % 2)), d: -0.35 + k * 0.2, colour: pal[(i + 1) % pal.length] })
  })
  // small: 24 round the rim, then 16 on an inner ring
  g.small.forEach((name, i) => {
    const p = i < 24 ? ring(24, i, 0.86, -Math.PI * 0.05, Math.PI * 2 - Math.PI * 0.05) : ring(16, i - 24, 0.7, Math.PI * 0.08, Math.PI * 0.92)
    out.push({ size: 'small', name, ...p, colour: pal[i % pal.length] })
  })
  return out
}

/** How many fill particles show for a fill of 0..1. */
export const particleCount = (fill: number, max = MAX_PARTICLES) => Math.round(Math.max(0, Math.min(1, fill)) * max)

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  /** where it rests: on the ground or still in the water */
  rx: number
  ry: number
  /** for fireflies' blinking and the drift */
  phase: number
}

const INSIDE = 0.9

/** The particles at rest: two thirds lying on the ground, a third as a still scatter in the water. */
export function restingParticles(n: number, season: Season): Particle[] {
  const out: Particle[] = []
  for (let i = 0; i < n; i++) {
    const a = hash01(i, 1)
    const b = hash01(i, 2)
    const fly = season === 'summer' || i % 3 === 2
    const rx = (a * 2 - 1) * (fly ? 0.7 : 0.82)
    const ry = fly ? GROUND_Y + 0.15 + b * 0.95 : GROUND_Y + b * 0.06
    out.push({ x: rx, y: ry, vx: 0, vy: 0, rx, ry, phase: hash01(i, 3) * Math.PI * 2 })
  }
  return out
}

/** A puff from a tap at (x, y) or a drag's push (vx, vy), in globe units per second. */
export function shake(ps: Particle[], at: { x: number; y: number } | null, push: { vx: number; vy: number }, strength = 1): void {
  ps.forEach((p, i) => {
    const r = hash01(i, 7)
    if (at) {
      const dx = p.x - at.x
      const dy = p.y - at.y
      const dist = Math.hypot(dx, dy) || 1
      const k = (strength * (0.6 + r)) / (0.4 + dist)
      p.vx += (dx / dist) * k * 0.6 + (r - 0.5) * 0.6
      p.vy += Math.abs(dy / dist) * k * 0.4 + 0.9 * strength * (0.5 + r)
    }
    p.vx += push.vx * (0.6 + r * 0.8)
    p.vy += push.vy * (0.6 + r * 0.8) + Math.hypot(push.vx, push.vy) * 0.5 * r
  })
}

/**
 * One step of `dt` seconds. Falling fill sinks slowly (about 5 s from the top) and drifts back to
 * where it rests; fireflies wander instead of falling. True while anything still moves.
 */
export function step(ps: Particle[], dt: number, season: Season, t: number): boolean {
  const h = Math.min(dt, 0.05)
  let moving = false
  for (const p of ps) {
    const drag = Math.exp(-2.2 * h)
    p.vx *= drag
    p.vy *= drag
    if (season === 'summer') {
      // fireflies: pulled softly home, with a little wander
      p.vx += ((p.rx - p.x) * 0.6 + Math.sin(t * 0.7 + p.phase) * 0.05) * h
      p.vy += ((p.ry - p.y) * 0.6 + Math.cos(t * 0.9 + p.phase) * 0.05) * h
    } else {
      const lying = p.ry < GROUND_Y + 0.1
      // sink at about 0.25 per second, then glide to the resting spot
      if (p.y > p.ry + 0.01) p.vy -= 0.35 * h
      else p.vy += (p.ry - p.y) * 2 * h
      p.vx += (p.rx - p.x) * (lying ? 0.25 : 0.4) * h
      if (p.vy < -0.28) p.vy = -0.28
    }
    p.x += p.vx * h
    p.y += p.vy * h
    if (p.y < GROUND_Y) {
      p.y = GROUND_Y
      if (p.vy < 0) p.vy = 0
    }
    const r = Math.hypot(p.x, p.y)
    if (r > INSIDE) {
      p.x *= INSIDE / r
      p.y *= INSIDE / r
      p.vx *= -0.3
      p.vy *= -0.3
    }
    if (Math.abs(p.vx) + Math.abs(p.vy) > 0.004 || Math.hypot(p.x - p.rx, p.y - p.ry) > 0.02) moving = true
  }
  return moving
}

/** The resting drift: a few particles sway slowly (fireflies blink); returns nothing, moves them a little. */
export function drift(ps: Particle[], t: number): void {
  for (let i = 0; i < ps.length; i += 6) {
    const p = ps[i]
    if (Math.abs(p.vx) + Math.abs(p.vy) > 0.01) continue
    p.x = p.rx + Math.sin(t * 0.4 + p.phase) * 0.02
    if (p.ry > GROUND_Y + 0.1) p.y = p.ry + Math.cos(t * 0.3 + p.phase) * 0.015
  }
}

/** A firefly's glow 0.3..1 at time `t` (blinks softly). */
export const blink = (p: Particle, t: number) => 0.65 + 0.35 * Math.sin(t * 1.6 + p.phase)

/** Colours of the fill per season. */
export const FILL_COLOURS: Record<Season, readonly string[]> = {
  winter: ['#ffffff', '#f2f7fc', '#e6f0fa'],
  spring: ['#f9c9dc', '#ffffff', '#f4b6cf'],
  summer: ['#fff2a8', '#ffe066', '#f7f3c4'],
  autumn: ['#e3925a', '#c9603b', '#e8b04a', '#b5542f'],
}

/** The ground's colour when bare, and the water's tint. */
export const GROUND_COLOUR: Record<Season, string> = { winter: '#cfd9e3', spring: '#9ccc7a', summer: '#ead9a6', autumn: '#a5774a' }
export const WATER_TINT: Record<Season, string> = { winter: '#dcecf8', spring: '#e9f6ee', summer: '#20345a', autumn: '#f6ead9' }
