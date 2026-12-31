import type { FishColours, FishKind } from '#/lib/fishKinds'
import type { Swimmer } from '#/lib/aquariumSwim'
import { bake } from './bakeToy'
import type { Toy } from './bakeToy'
import { fish } from './fishToy'
import type { StageAt } from './MovingToys'
import { toyStage } from './toyStage'
import type { Placed, Stage } from './toyStage'
import { FISH_TILE, HALO } from './toyTile'
import { blink } from './WaveStage'

/** A fish that swims as a toy. */
export interface TankFish {
  key: string
  kind: FishKind
  colours: FishColours
  /** how wide its picture is, in css px */
  w: () => number
  /** the soft light round a night creature */
  halo?: string
}
/** What the tank looks like now. */
export interface TankNow {
  swimmers: readonly Swimmer[]
  /** the fish she tapped, and how often she did */
  active: string | null
  taps: number
}

/** How long a turn at the glass takes, in seconds. */
const TURN = 0.8
const WIGGLE = 1.2
/** As `.aq-looks` in styles.css, in radians. */
const LOOKS_DOWN = 0.24

/**
 * The fish nearest the front of one tank, swimming as toys (T-0277): they go exactly where the page's
 * own script lets them swim, beat their tails as fast as they go and turn round nose first.
 */
export function tankStage(at: StageAt, cast: readonly TankFish[], evening: boolean, now: () => TankNow): Promise<Stage> {
  const all: Array<Omit<TankFish, 'w'> & { w: number; wide: () => number; toy: Toy; t: number; beat: number; turn: number; dir: number; x: number; fast: number; lean: number; y: number }> = []
  let taps = now().taps
  let wiggle = WIGGLE
  let last = 0
  return toyStage(at.canvas, {
    ...at,
    tile: FISH_TILE,
    halo: evening ? HALO.evening : HALO.day,
    ready: async () => {
      for (const f of cast) {
        const toy = bake(fish(f.kind, f.colours, at.phone ? 'low' : 'high'), FISH_TILE.turn)
        all.push({ ...f, w: f.w(), wide: f.w, toy, t: all.length * 1.7, beat: 0, turn: 1, dir: 0, x: NaN, y: NaN, fast: 0, lean: 0 })
        // one at a time, so the page never waits for all five
        await new Promise((r) => setTimeout(r))
      }
    },
    frame: (dt, { w, h }) => {
      if (w !== last) {
        last = w
        for (const f of all) f.w = f.wide()
      }
      const { swimmers, active, taps: n } = now()
      if (n !== taps) {
        taps = n
        wiggle = 0
      }
      wiggle += dt
      const placed: Placed[] = []
      for (const f of all) {
        const s = swimmers.find((x) => x.key === f.key)
        if (!s) continue
        if (f.dir !== s.dir) {
          // the first time it just stands the way it swims; a turn halfway round goes back from there
          f.turn = f.dir ? 1 - f.turn : 1
          f.dir = s.dir
        }
        f.turn = Math.min(1, f.turn + dt / TURN)
        const [x, y] = [(s.x / 100) * w, (s.y / 100) * h]
        if (dt > 0 && !Number.isNaN(f.x)) {
          const ease = 1 - Math.exp(-dt / 0.4)
          f.fast += (Math.hypot(x - f.x, y - f.y) / dt / f.w - f.fast) * ease
          // one that looks at her book on the sand has its nose down
          f.lean += ((s.post ? LOOKS_DOWN : Math.max(-0.3, Math.min(0.3, ((y - f.y) / dt / f.w) * 0.9))) - f.lean) * ease
        }
        f.x = x
        f.y = y
        f.t += dt
        f.beat += dt * (3.2 + Math.min(1.2, f.fast) * 6)
        const shake = active === f.key && wiggle < WIGGLE ? Math.sin((wiggle / WIGGLE) * Math.PI * 4) * (1 - wiggle / WIGGLE) : 0
        swim(f.toy, f.t, f.beat, f.turn, shake, f.lean)
        // in the middle of the turn its nose points at her: there one side takes over from the other
        const mirror = f.turn < 0.5 ? s.dir > 0 : s.dir < 0
        placed.push({ toy: f.toy, x, y, w: f.w * (1 + Math.abs(shake) * 0.08), mirror, halo: f.halo })
      }
      return placed
    },
    gone: () => all.forEach((f) => f.toy.dispose()),
  })
}

/** A swimming fish at `t` seconds, its tail at `beat`; `turn` 0..1 is a turn nose first, `shake` a tapped fish's hello. */
export function swim(toy: Toy, t: number, beat: number, turn: number, shake: number, lean: number) {
  const { tail, fins, eyes, arms1, arms2, glide } = toy.parts
  const round = Math.sin(Math.min(1, turn) * Math.PI) ** 1.5
  toy.root.rotation.order = 'ZYX'
  toy.root.rotation.y = FISH_TILE.turn - round * (Math.PI / 2 + FISH_TILE.turn) + Math.sin(beat) * 0.035
  toy.root.rotation.z = shake * 0.3 - lean * (1 - round) + Math.sin(t * 0.9) * 0.02
  if (tail) tail.rotation.y = Math.sin(beat - 0.7) * 0.34
  if (fins) {
    fins.rotation.x = Math.sin(beat * 0.6) * 0.05
    fins.scale.y = 1 + Math.sin(beat * 0.6 + 1) * 0.06
  }
  if (eyes) eyes.scale.y = blink(t)
  // a jellyfish's arms trail in two waves; a moon ray beats its wings
  if (arms1) arms1.rotation.set(Math.sin(t * 1.5) * 0.1, 0, Math.sin(t * 1.1) * 0.12)
  if (arms2) arms2.rotation.set(Math.sin(t * 1.5 + 1.4) * 0.1, 0, Math.sin(t * 1.1 + 1.6) * 0.12)
  if (glide) {
    glide.rotation.x = Math.sin(t * 1.3) * 0.12
    glide.scale.z = 1 - (0.5 + 0.5 * Math.sin(t * 2.1)) * 0.09
  }
}
