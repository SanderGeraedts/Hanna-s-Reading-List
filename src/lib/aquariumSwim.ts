import type { Fish } from './aquarium'

/**
 * How the aquarium's fish swim (Hanna, 10 December 2026, T-0185; 14 December, T-0224): slowly back
 * and forth across the whole tank, turning at the glass to face the way they swim. Fish of one
 * series swim together as a little school; now and then two other fish play chase, or one hides in
 * a plant for a while. In the evening the fish rest near the plants and the night creatures (sleep
 * reads, by day floating calmly near the sand) wake up and drift around the whole tank. A tap on
 * the water sprinkles food flakes: awake fish nearby swim to them and eat them, also in the evening.
 * Positions are in percent of the tank (x of its width, y of its height), like the fish's place in
 * `Fish`. One `swimStep` per animation frame moves every fish a little; the page only runs it for
 * a tank that is on screen.
 */

export interface Swimmer {
  key: string
  /** a night creature (a sleep read): near the sand by day, roaming at night */
  sleepy: boolean
  x: number
  y: number
  /** the way it swims and faces: 1 right, -1 left */
  dir: 1 | -1
  /** cruising speed, % of the tank's width per second */
  speed: number
  /** the height it likes to swim at */
  homeY: number
  /** its own beat, so not every fish bobs at once */
  phase: number
  /** the index of the fish ahead of it in its series' school: it swims along behind it */
  buddy?: number
  /** the index of its playmate: now and then it chases it */
  pal?: number
  /** tapped: it waits where it is (for a second tap) */
  hold?: boolean
}

export interface Flake {
  id: number
  x: number
  y: number
}

/** Where fish may swim (the glass and the sand), in % of the tank; at night fish rest at `rest`. */
export const SWIM = { left: 6, right: 94, top: 10, bottom: 68, sleepyTop: 72, sleepyBottom: 84, rest: 74 }
/** How near (in % of the tank's height) a flake must be for a fish to notice it, and to eat it. */
export const FOOD_REACH = 45
export const BITE = 3

export interface SwimOptions {
  /** the evening: day fish rest near the plants, night creatures roam */
  night?: boolean
  /** where the plants stand (x in %), to hide in and to rest by */
  plants?: readonly number[]
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Whether a fish is playing chase now (a few seconds, now and then). */
export const chasing = (s: Pick<Swimmer, 'phase' | 'pal'>, t: number) => s.pal !== undefined && Math.sin(t * 0.045 + s.phase * 3) > 0.9
/** Whether a fish is hiding in a plant now (a little while, now and then). */
export const hiding = (s: Pick<Swimmer, 'phase'>, t: number) => Math.sin(t * 0.031 + s.phase * 5) > 0.93

/** The swimmers for a tank's fish, starting where each fish is drawn. */
export function swimmersOf(fish: readonly Pick<Fish, 'key' | 'kind' | 'sleepy' | 'x' | 'y' | 'left' | 'speed' | 'delay' | 'school'>[]): Swimmer[] {
  const lastOfSchool = new Map<string, number>()
  let lonely: number | undefined
  const out = fish.map((f, i) => {
    const phase = (Math.abs(f.delay) + f.speed * 1.7) % (Math.PI * 2)
    const s: Swimmer = {
      key: f.key,
      sleepy: f.sleepy,
      x: clamp(f.x, SWIM.left, SWIM.right),
      y: f.y,
      dir: f.left ? -1 : 1,
      // calm: about 15–30 s to cross the tank; night creatures at half that pace or less
      speed: f.sleepy ? 1 + (f.speed % 3) * 0.4 : 3 + ((f.speed * 7) % 10) * 0.3,
      homeY: f.y,
      phase,
    }
    if (f.sleepy) return s
    if (f.school) {
      const b = lastOfSchool.get(f.school)
      if (b !== undefined) s.buddy = b
      lastOfSchool.set(f.school, i)
      return s
    }
    // fish without a school pair up as playmates, in the order they came
    if (lonely === undefined) lonely = i
    else {
      s.pal = lonely
      lonely = undefined
    }
    return s
  })
  // a playmate chases back too
  out.forEach((s, i) => {
    if (s.pal !== undefined) out[s.pal].pal = i
  })
  return out
}

/** Moves a fish towards a point at a speed, facing the way it goes; returns how far it still is. */
function towards(s: Swimmer, tx: number, ty: number, v: number, dt: number, aspect: number): number {
  const dx = (tx - s.x) * aspect
  const dy = ty - s.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1e-6) return 0
  const step = Math.min(dist, v * dt)
  s.x += (dx / dist) * (step / aspect)
  s.y += (dy / dist) * step
  if (Math.abs(dx) > 0.3) s.dir = dx > 0 ? 1 : -1
  return dist - step
}

/** The plant nearest to x, or x itself without plants. */
const nearestPlant = (x: number, plants: readonly number[] | undefined) =>
  plants && plants.length > 0 ? plants.reduce((best, p) => (Math.abs(p - x) < Math.abs(best - x) ? p : best), plants[0]) : x

/**
 * One step of `dt` seconds at time `t` (s). `aspect` is the tank's width over its height. Moves the
 * swimmers in place, and returns the ids of the flakes eaten in this step.
 */
export function swimStep(swimmers: Swimmer[], flakes: readonly Flake[], dt: number, t: number, aspect = 2, opts: SwimOptions = {}): number[] {
  dt = clamp(dt, 0, 0.1)
  const night = !!opts.night
  const eaten = new Set<number>()
  swimmers.forEach((s, i) => {
    if (s.hold) return
    // night creatures keep near the sand by day and have the whole tank at night
    const roams = !s.sleepy || night
    const top = roams ? SWIM.top : SWIM.sleepyTop
    const bottom = roams ? (s.sleepy ? SWIM.sleepyBottom : SWIM.bottom) : SWIM.sleepyBottom
    // food first: an awake day fish swims to the nearest flake within reach (food wakes a resting one)
    if (!s.sleepy) {
      let best: Flake | undefined
      let bestD = FOOD_REACH
      for (const f of flakes) {
        if (eaten.has(f.id)) continue
        const d = Math.hypot((f.x - s.x) * aspect, f.y - s.y)
        if (d < bestD) {
          bestD = d
          best = f
        }
      }
      if (best) {
        const left = towards(s, best.x, clamp(best.y, top, bottom + 10), s.speed * 2.2, dt, aspect)
        if (left < BITE) eaten.add(best.id)
        s.x = clamp(s.x, SWIM.left, SWIM.right)
        return
      }
    }
    // the evening: a day fish rests by its nearest plant, just above the sand, bobbing a little
    if (!s.sleepy && night) {
      const px = clamp(nearestPlant(s.x, opts.plants) + Math.sin(s.phase * 7) * 7, SWIM.left, SWIM.right)
      const left = towards(s, px, SWIM.rest + Math.sin(s.phase * 3) * 5, s.speed * aspect * 0.8, dt, aspect)
      if (left < 1) s.y += Math.sin(t * 0.6 + s.phase) * 0.02
      return
    }
    // a series' school: along behind the fish ahead of it, a little below
    const b = s.buddy !== undefined ? swimmers[s.buddy] : undefined
    if (b) {
      const off = 6 + (i % 3) * 2
      towards(s, clamp(b.x - b.dir * off, SWIM.left, SWIM.right), clamp(b.y + 3 + (i % 2) * 3, top, bottom), s.speed * aspect * 1.4, dt, aspect)
      return
    }
    // play: chase its playmate for a few seconds, or hide in a plant for a while
    if (!s.sleepy && s.pal !== undefined && chasing(s, t) && s.pal > i) {
      const p = swimmers[s.pal]
      towards(s, clamp(p.x - p.dir * 5, SWIM.left, SWIM.right), clamp(p.y, top, bottom), s.speed * aspect * 1.5, dt, aspect)
      return
    }
    if (!s.sleepy && opts.plants && opts.plants.length > 0 && hiding(s, t)) {
      towards(s, nearestPlant(s.x, opts.plants), SWIM.bottom - 2, s.speed * 1.2, dt, aspect)
      return
    }
    // cruising: across the tank, turning at the glass, bobbing gently around a slowly changing height
    const pace = s.sleepy && night ? s.speed * 1.4 : s.speed
    s.x += s.dir * pace * dt
    if (s.x >= SWIM.right) {
      s.x = SWIM.right
      s.dir = -1
    } else if (s.x <= SWIM.left) {
      s.x = SWIM.left
      s.dir = 1
    }
    const home = s.sleepy && night ? 20 + ((s.phase * 37) % 50) : s.homeY
    const wander = s.sleepy && !night ? 2 : 10
    const want = clamp(home + Math.sin(t * 0.05 + s.phase * 2) * wander + Math.sin(t * 0.5 + s.phase) * 1.5, top, bottom)
    s.y += clamp(want - s.y, -4 * dt, 4 * dt)
  })
  return [...eaten]
}
