import { JUMP } from './flockSpots'

/**
 * How the moving sheep on the 🌙 Night page move (T-0276 Design §5): pure numbers, no three.js.
 * `SheepStage` reads them for every frame and puts the toys in that pose.
 */

/** 1 open, 0.5 half shut (as they stand at night), 0 shut */
type Eyes = 0 | 0.5 | 1

export interface SheepMove {
  /** its head down in the grass, 0 to 1 */
  graze: number
  /** its front and its hind legs folded under it, 0 to 1 */
  front: number
  back: number
  /** its head laid down, once it lies: 0 to 1 */
  sleep: number
  eyes: Eyes
  /** its head turned aside, in radians */
  look: number
  /** a flick of the near ear, in radians */
  ear: number
  /** breathing in (1) and out (-1) */
  breath: number
  /** how far each leg swings: front left, front right, hind left, hind right, in radians */
  legs: readonly [number, number, number, number]
  /** pressed down by a landing, 0 to 1 */
  squash: number
}

const NO_SWING = [0, 0, 0, 0] as const
export const STANDING: SheepMove = { graze: 0, front: 0, back: 0, sleep: 0, eyes: 0.5, look: 0, ear: 0, breath: 0, legs: NO_SWING, squash: 0 }

const clamp = (u: number) => Math.min(1, Math.max(0, u))
/** Gently off and gently to rest. */
export const smooth = (u: number) => clamp(u) ** 2 * (3 - 2 * clamp(u))
const mix = (a: number, b: number, u: number) => a + (b - a) * u

// ---- the lullaby

/** How long folding down takes, and the head sinking after it, in seconds. */
export const FOLD = 1.4
export const SINK = 1.2
/** The lullaby is this far when the last one lies down. */
const LULLED = 0.7
/** How long after its start each of `count` sheep lies down. */
export const lieAfter = (i: number, count: number, lullabySeconds: number) => (count ? (i * lullabySeconds * LULLED) / count : 0)

/**
 * A sheep `down` seconds into lying down (0 = it stands): the front legs fold first, as sheep do, then
 * the hind ones, its eyes fall shut and its head sinks. Backwards it gets up again, hind legs first.
 */
export function fold(down: number): Pick<SheepMove, 'front' | 'back' | 'sleep' | 'eyes'> {
  const u = down / FOLD
  return { front: smooth(u / 0.7), back: smooth((u - 0.25) / 0.75), sleep: smooth((down - FOLD) / SINK), eyes: down >= FOLD - 0.1 ? 0 : 0.5 }
}
/** Getting up takes as long as folding down did, the head included. */
const UP = (FOLD + SINK) / FOLD

// ---- the jump

/** The jump's length and what comes before it, in seconds; the same as `night-jump-along` in styles.css. */
export const JUMP_SECONDS = 2.4
export const JUMP_WAIT = 0.6
/** the moments it takes off and lands */
const OFF = 0.35
const ON = 0.65

export interface JumpMove {
  /** from the fence */
  x: number
  y: number
  /** nose up (above 0) or down, in radians */
  tip: number
  legs: SheepMove['legs']
  squash: number
}

/** Where the jumping sheep is, `t` seconds after it sets off: a trot, a leap over the fence, a trot. */
export function jumpAt(t: number): JumpMove {
  const u = clamp(t / JUMP_SECONDS)
  // it runs up without a stop, flies on at the same speed and slows down
  const x = u < OFF ? mix(JUMP.from, -20, (u / OFF) ** 1.55) : u < ON ? mix(-20, 20, (u - OFF) / (ON - OFF)) : mix(20, JUMP.to, 1 - (1 - (u - ON) / (1 - ON)) ** 2.3)
  if (u >= OFF && u <= ON) {
    const f = (u - OFF) / (ON - OFF)
    // off with the front legs reaching up and the hind ones pushing, all tucked in at the top, front legs down first
    const tuck = Math.sin(f * Math.PI)
    const front = mix(-0.9, 0.25, smooth(f)) - 0.5 * tuck
    const back = mix(0.95, -0.35, smooth(f)) + 0.35 * tuck
    return { x, y: -JUMP.up * 4 * f * (1 - f), tip: mix(0.2, -0.16, smooth(f)), legs: [front, front + 0.12, back, back - 0.12], squash: 0 }
  }
  const running = u < OFF
  // the trot: two legs across from each other at a time, bigger steps the faster it goes
  const pace = running ? smooth(u / 0.12) : smooth((1 - u) / 0.28)
  const beat = (running ? u : u - ON) * JUMP_SECONDS * Math.PI * 2 * 2.6
  const swing = Math.sin(beat) * 0.55 * pace
  // it gathers itself before the leap and gives a little on landing
  const squash = running ? 0.6 * smooth((u - 0.29) / 0.04) * (1 - smooth((u - 0.335) / 0.015)) : Math.sin(clamp((u - ON) / 0.1) * Math.PI)
  const landed = running ? 0 : -0.16 * (1 - smooth((u - ON) / 0.06))
  return { x, y: -2 * pace * Math.abs(Math.sin(beat)), tip: running ? 0.2 * smooth((u - 0.28) / 0.07) : landed, legs: [swing, -swing, -swing, swing], squash }
}

// ---- standing about

type Idle = 'blink' | 'ear' | 'graze' | 'look'
const SECONDS: Record<Idle, number> = { blink: 0.42, ear: 0.7, graze: 6.5, look: 3.4 }
/** a blink most often */
const OFTEN: readonly Idle[] = ['blink', 'graze', 'ear', 'look', 'blink', 'graze', 'look', 'blink', 'ear']

/** In during the first `edge` seconds, there, and out again in the last. */
const held = (t: number, length: number, edge: number) => smooth(t / edge) * (1 - smooth((t - length + edge) / edge))

export interface LifeSheep {
  /** its picture has its head in the grass */
  grazes: boolean
  /** it should be asleep by now */
  asleep: boolean
}

/**
 * The moving sheep's quiet life: everybody breathes, and one at a time, 3 to 7 seconds apart, one of
 * them blinks slowly, flicks an ear, puts its head down to the grass (or up from it) or looks aside.
 * Who sleeps is left alone. `step` answers how each of them stands after `dt` more seconds.
 */
export function flockLife(count: number, random: () => number = Math.random) {
  let clock = 0
  let next = 1.5 + random() * 2
  let turn = Math.floor(random() * OFTEN.length)
  let now: { who: number; what: Idle; from: number; side: number } | null = null
  const down = Array.from({ length: count }, () => 0)
  const lungs = down.map((_, i) => i * 1.7)
  return {
    /** the move going on, for the tests */
    get busy() {
      return now && { who: now.who, what: now.what }
    },
    step(dt: number, sheep: readonly LifeSheep[]): SheepMove[] {
      clock += dt
      if (now && clock - now.from > SECONDS[now.what]) {
        now = null
        next = clock + 3 + random() * 4
      }
      if (!now && clock >= next) {
        const awake = sheep.flatMap((s, i) => (!s.asleep && down[i] === 0 ? [i] : []))
        if (awake.length) now = { who: awake[Math.floor(random() * awake.length)], what: OFTEN[turn++ % OFTEN.length], from: clock, side: random() < 0.7 ? -0.5 : 0.35 }
        else next = clock + 3
      }
      return sheep.map(({ grazes, asleep }, i) => {
        down[i] = Math.min(FOLD + SINK, Math.max(0, down[i] + (asleep ? dt : -dt * UP)))
        const lying = fold(down[i])
        // slower and slower: a breath takes 4 seconds, asleep 6
        lungs[i] += (dt * Math.PI * 2) / mix(4, 6, lying.sleep)
        const out: SheepMove = { ...STANDING, ...lying, breath: Math.sin(lungs[i]) }
        const mine = now?.who === i ? now : null
        const t = mine ? clock - mine.from : 0
        const length = mine ? SECONDS[mine.what] : 0
        const dip = mine?.what === 'graze' ? held(t, length, 1.1) : 0
        const low = grazes ? 1 - dip : dip
        // while its head is down it nibbles a little
        out.graze = low * (1 - 0.07 * (0.5 + 0.5 * Math.sin(clock * 7 + i)) * smooth((low - 0.8) / 0.2)) * (1 - lying.front)
        if (mine?.what === 'look') out.look = mine.side * held(t, length, 0.7) * (1 - lying.front)
        if (mine?.what === 'ear') out.ear = -0.55 * Math.abs(Math.sin((t / length) * Math.PI * 2)) * (1 - 0.4 * (t / length))
        if (mine?.what === 'blink' && t > 0.04 && t < 0.36) out.eyes = 0
        return out
      })
    },
  }
}
