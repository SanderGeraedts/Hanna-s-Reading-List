import type { Fish } from './aquarium'

/**
 * How the aquarium's fish swim (Hanna, 10 December 2026, T-0185): slowly back and forth across the
 * whole tank, turning at the glass to face the way they swim; a fish now and then swims along with
 * another of its kind; sleepy fish stay near the sand, slower. A tap on the water sprinkles food
 * flakes: awake fish nearby swim to them and eat them. Positions are in percent of the tank (x of
 * its width, y of its height), like the fish's place in `Fish`. One `swimStep` per animation
 * frame moves every fish a little; the page only runs it for a tank that is on screen.
 */

export interface Swimmer {
  key: string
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
  /** the index of an earlier fish of the same kind it sometimes swims along with */
  buddy?: number
  /** tapped: it waits where it is (for a second tap) */
  hold?: boolean
}

export interface Flake {
  id: number
  x: number
  y: number
}

/** Where fish may swim (the glass and the sand), in % of the tank. */
export const SWIM = { left: 6, right: 94, top: 10, bottom: 68, sleepyTop: 72, sleepyBottom: 84 }
/** How near (in % of the tank's height) a flake must be for a fish to notice it, and to eat it. */
export const FOOD_REACH = 45
export const BITE = 3

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** The swimmers for a tank's fish, starting where each fish is drawn. */
export function swimmersOf(fish: readonly Pick<Fish, 'key' | 'kind' | 'sleepy' | 'x' | 'y' | 'left' | 'speed' | 'delay'>[]): Swimmer[] {
  const lastOfKind = new Map<string, number>()
  return fish.map((f, i) => {
    const phase = (Math.abs(f.delay) + f.speed * 1.7) % (Math.PI * 2)
    const s: Swimmer = {
      key: f.key,
      sleepy: f.sleepy,
      x: clamp(f.x, SWIM.left, SWIM.right),
      y: f.y,
      dir: f.left ? -1 : 1,
      // calm: about 15–30 s to cross the tank; sleepy fish at half that pace or less
      speed: f.sleepy ? 1 + (f.speed % 3) * 0.4 : 3 + ((f.speed * 7) % 10) * 0.3,
      homeY: f.y,
      phase,
    }
    if (!f.sleepy) {
      const b = lastOfKind.get(f.kind)
      if (b !== undefined) s.buddy = b
      lastOfKind.set(f.kind, i)
    }
    return s
  })
}

/** Moves a fish towards a point at a speed, facing the way it goes; true when it got there. */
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

/**
 * One step of `dt` seconds at time `t` (s). `aspect` is the tank's width over its height. Moves the
 * swimmers in place, and returns the ids of the flakes eaten in this step.
 */
export function swimStep(swimmers: Swimmer[], flakes: readonly Flake[], dt: number, t: number, aspect = 2): number[] {
  dt = clamp(dt, 0, 0.1)
  const eaten = new Set<number>()
  for (const s of swimmers) {
    if (s.hold) continue
    const top = s.sleepy ? SWIM.sleepyTop : SWIM.top
    const bottom = s.sleepy ? SWIM.sleepyBottom : SWIM.bottom
    // food first: an awake fish swims to the nearest flake within reach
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
        continue
      }
    }
    // now and then, along with a fish of its kind: a little behind it and below
    const b = s.buddy !== undefined ? swimmers[s.buddy] : undefined
    if (b && Math.sin(t * 0.07 + s.phase) > 0.55) {
      towards(s, clamp(b.x - b.dir * 8, SWIM.left, SWIM.right), clamp(b.y + 5, top, bottom), s.speed * 1.4, dt, aspect)
      continue
    }
    // cruising: across the tank, turning at the glass, bobbing gently around a slowly changing height
    s.x += s.dir * s.speed * dt
    if (s.x >= SWIM.right) {
      s.x = SWIM.right
      s.dir = -1
    } else if (s.x <= SWIM.left) {
      s.x = SWIM.left
      s.dir = 1
    }
    const wander = s.sleepy ? 2 : 10
    const want = clamp(s.homeY + Math.sin(t * 0.05 + s.phase * 2) * wander + Math.sin(t * 0.5 + s.phase) * 1.5, top, bottom)
    s.y += clamp(want - s.y, -4 * dt, 4 * dt)
  }
  return [...eaten]
}
