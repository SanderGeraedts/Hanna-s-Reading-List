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
 * a tank that is on screen. As round toys (T-0277) they are bigger, so they keep a little apart: each
 * feels the ones close by and drifts aside, softly enough never to twitch.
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
  /** how big it is beside the others (its book's pages) */
  size: number
  /** how it drifts aside for the ones close by, in % of the tank's height per second */
  aside: { x: number; y: number }
  /** where it sleeps in the evening, once that is settled */
  bed?: { x: number; y: number }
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
  /** a fish of size 1 as wide as it is drawn, in % of the tank's height: they keep apart by it */
  wide?: number
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Whether a fish is playing chase now (a few seconds, now and then). */
export const chasing = (s: Pick<Swimmer, 'phase' | 'pal'>, t: number) => s.pal !== undefined && Math.sin(t * 0.045 + s.phase * 3) > 0.9
/** Whether a fish is hiding in a plant now (a little while, now and then). */
export const hiding = (s: Pick<Swimmer, 'phase'>, t: number) => Math.sin(t * 0.031 + s.phase * 5) > 0.93

/** The swimmers for a tank's fish, starting where each fish is drawn. */
export function swimmersOf(fish: readonly (Pick<Fish, 'key' | 'kind' | 'sleepy' | 'x' | 'y' | 'left' | 'speed' | 'delay' | 'school'> & { size?: number })[]): Swimmer[] {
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
      size: f.size ?? 1,
      aside: { x: 0, y: 0 },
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

/**
 * Moves a fish towards a point at a speed, facing the way it goes; returns how far it still is. `soft`
 * is how near (in % of the tank's height) it begins to slow down, so it comes to rest instead of twitching.
 */
function towards(s: Swimmer, tx: number, ty: number, v: number, dt: number, aspect: number, soft = 0): number {
  const dx = (tx - s.x) * aspect
  const dy = ty - s.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1e-6) return 0
  const step = Math.min(dist, v * Math.min(1, soft ? dist / soft : 1) * dt)
  s.x += (dx / dist) * (step / aspect)
  s.y += (dy / dist) * step
  if (Math.abs(dx) > (soft ? Math.max(0.3, soft / 3) : 0.3)) s.dir = dx > 0 ? 1 : -1
  return dist - step
}

/** Where a day fish likes to sleep: by its nearest plant, just above the sand. */
const bedOf = (s: Swimmer, plants: readonly number[] | undefined) => ({ x: clamp(nearestPlant(s.x, plants) + Math.sin(s.phase * 7) * 7, SWIM.left, SWIM.right), y: SWIM.rest + Math.sin(s.phase * 3) * 5 })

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
  if (opts.wide && night !== swimmers.some((s) => s.bed)) makeBeds(swimmers, aspect, opts.wide, night ? opts.plants : undefined, night)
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
      const bed = s.bed ?? bedOf(s, opts.plants)
      const left = towards(s, bed.x, bed.y, s.speed * aspect * 0.8, dt, aspect, opts.wide ? 12 : 0)
      if (left < 1) s.y += Math.sin(t * 0.6 + s.phase) * 0.02
      return
    }
    // a series' school: along behind the fish ahead of it, a little below
    const b = s.buddy !== undefined ? swimmers[s.buddy] : undefined
    if (b) {
      // as far behind as the two are long, so none hides the other
      const off = opts.wide ? ((b.size + s.size) / 2) * opts.wide * (1.05 + (i % 3) * 0.1) / aspect : 6 + (i % 3) * 2
      towards(s, clamp(b.x - b.dir * off, SWIM.left, SWIM.right), clamp(b.y + 3 + (i % 2) * 3, top, bottom), s.speed * aspect * 1.4, dt, aspect, opts.wide ? 9 : 0)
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
  if (opts.wide) apart(swimmers, dt, aspect, opts.wide, night)
  return [...eaten]
}

/** How near two fish may come, in widths of a fish: a tail may pass over a tail. */
const NEAR = 0.8
/** How fast a fish drifts aside at most (% of the tank's height per second), and how slowly it makes up its mind (s). */
const ASIDE = 14
const PUSH = 70
const DWELL = 0.45

/** In a tank with more fish than fit side by side they come closer together, all as much. */
function reachOf(swimmers: readonly Swimmer[], aspect: number, wide: number) {
  const all = swimmers.reduce((n, s) => n + Math.PI * (NEAR * wide * s.size) ** 2, 0) / 1.25
  const water = (SWIM.right - SWIM.left) * aspect * (SWIM.sleepyBottom - SWIM.top)
  return NEAR * wide * Math.min(1, Math.sqrt((0.62 * water) / Math.max(1, all)))
}
const lowest = (s: Swimmer, night: boolean) => (s.sleepy || night ? SWIM.sleepyBottom : SWIM.bottom)
const highest = (s: Swimmer, night: boolean) => (s.sleepy && !night ? SWIM.sleepyTop - 12 : SWIM.top)

/** Every fish feels the ones close by and drifts aside, up or down more than back and forth: it keeps swimming its way. */
function apart(swimmers: Swimmer[], dt: number, aspect: number, wide: number, night: boolean) {
  const reach = reachOf(swimmers, aspect, wide)
  const push = swimmers.map(() => ({ x: 0, y: 0 }))
  for (let i = 0; i < swimmers.length; i++)
    for (let j = i + 1; j < swimmers.length; j++) {
      const [a, b] = [swimmers[i], swimmers[j]]
      const far = reach * (a.size + b.size)
      const dx = (b.x - a.x) * aspect
      let dy = (b.y - a.y) * 1.25
      if (Math.abs(dx) >= far || Math.abs(dy) >= far) continue
      // right behind each other at one height: the later one goes below
      if (Math.abs(dy) < 1) dy = dy < 0 ? -1 : 1
      const d = Math.hypot(dx, dy)
      if (d >= far) continue
      const k = (far - d) / far / d
      push[i].x -= dx * k * 0.6
      push[i].y -= dy * k
      push[j].x += dx * k * 0.6
      push[j].y += dy * k
    }
  const quick = 1 - Math.exp(-dt / DWELL)
  swimmers.forEach((s, i) => {
    const [x, y] = [push[i].x * PUSH, push[i].y * PUSH]
    const much = Math.min(1, ASIDE / Math.max(1e-6, Math.hypot(x, y)))
    s.aside.x += (x * much - s.aside.x) * quick
    s.aside.y += (y * much - s.aside.y) * quick
    if (s.hold) return
    s.x = clamp(s.x + (s.aside.x * dt) / aspect, SWIM.left, SWIM.right)
    s.y = clamp(s.y + s.aside.y * dt, highest(s, night), lowest(s, night) + (s.sleepy || night ? 0 : 6))
  })
}

/** The evening begins: everyone's place to sleep, beside each other and not in one heap; or it is over. */
function makeBeds(swimmers: Swimmer[], aspect: number, wide: number, plants: readonly number[] | undefined, night: boolean) {
  for (const s of swimmers) s.bed = undefined
  if (!night) return
  const beds = swimmers.filter((s) => !s.sleepy).map((s) => ({ of: s, ...s, ...bedOf(s, plants), aside: { x: 0, y: 0 } }))
  // asleep they lie closer together, low by the plants
  settle(beds, aspect, wide * 0.72, true)
  for (const b of beds) b.of.bed = { x: b.x, y: b.y }
}

/** Moves the fish apart before she sees them, from where their books put them: the same every visit. */
export function settle(swimmers: Swimmer[], aspect: number, wide: number, night = false) {
  for (let i = 0; i < 240; i++) apart(swimmers, 0.05, aspect, wide, night)
  for (const s of swimmers) {
    s.aside = { x: 0, y: 0 }
    s.homeY = s.y
  }
}


/** How big the fish are drawn in a tank of `n`: a very full one makes them a little smaller, so she still sees them all. */
export const toyScale = (n: number, wide: boolean) => clamp(Math.sqrt((wide ? 62 : 48) / Math.max(1, n)), 0.7, 1)
