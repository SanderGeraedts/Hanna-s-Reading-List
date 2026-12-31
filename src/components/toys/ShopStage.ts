import { SHOP_ANIMALS } from '#/lib/toys/pictures'
import { bake } from './bakeToy'
import type { Toy } from './bakeToy'
import type { StageAt } from './MovingToys'
import { toyStage } from './toyStage'
import type { Placed, Stage } from './toyStage'
import { FEET, TOY_SHADOW, VILLAGER_TILE } from './toyTile'
import { villager } from './villagerToy'
import { blink } from './WaveStage'

/** The drawing the customers walk in: `ShopFlat`'s box. */
const [W, H] = [150, 80]
/** One round through the shop, in seconds; every customer is somewhere else on it. */
export const ROUND = 45.5
/** when, where (the feet, in the drawing's units) and which way it looks (0 at her, minus is left) */
type Mark = readonly [t: number, x: number, y: number, look: number]
/** In at the door, along the shelves, to the till and out again with a book. The pictures stand on this way. */
export const WAY: readonly Mark[] = [
  [0, 135, 61, -0.9],
  [5, 112, 65, -0.9],
  // a moment by the door, till the one before has left the shelves
  [8.5, 112, 65, -0.5],
  [13.5, 95, 69, -0.6],
  [15.1, 95, 69, 0.35],
  [18, 95, 69, 0.35],
  [18.7, 95, 69, -2.2],
  [21.5, 95, 69, -2.2],
  // behind the shop dog on the rug, past the reading chair
  [23, 90, 62, -1.2],
  [26.3, 66, 62.3, -0.9],
  [28.7, 50, 73, -0.6],
  [30.5, 50, 73, -0.35],
  [34, 32, 69, -0.9],
  [35.2, 32, 69, -1.2],
  [35.9, 32, 70, 0.8],
  [38, 58, 62, 1.1],
  [40.4, 92, 62, 0.9],
  // round the visiting dog, who lies in front of the door
  [42.3, 117, 71, 0.8],
  [43, 122, 70.4, 0.8],
  [45.5, 135, 61, 1.1],
]
/** Where on its round each of `SHOP_ANIMALS` is when it begins to move: on its own picture's spot. */
export const BEGINS = [8, 17.4, 29.5, 43]
/** From when it holds the book it chose, and when it stands and waves. */
const CHOSE = 20.5
const HELLO = [15.3, 18.2]

/** Someone's place `t` seconds into a round, and how fast they walk (units a second). */
export function onWay(t: number) {
  const at = ((t % ROUND) + ROUND) % ROUND
  const i = Math.max(0, WAY.findIndex((m) => m[0] > at) - 1)
  const [a, b] = [WAY[i], WAY[Math.min(WAY.length - 1, i + 1)]]
  const k = Math.min(1, (at - a[0]) / Math.max(0.001, b[0] - a[0]))
  // they look where they go: the look turns in the first moments of a stretch
  const turn = Math.min(1, (at - a[0]) / 0.7)
  const soft = turn * turn * (3 - 2 * turn)
  const mix = (n: number, m: number, q: number) => n + (m - n) * q
  return { at, x: mix(a[1], b[1], k), y: mix(a[2], b[2], k), look: mix(a[3], b[3], soft), speed: Math.hypot(b[1] - a[1], b[2] - a[2]) / Math.max(0.001, b[0] - a[0]), seen: Math.min(1, at / 1, (ROUND - at) / 1) }
}

/** The customers walking about the shop (T-0277): the toys of their pictures, on one see-through canvas. */
export function shopStage(at: StageAt, who: readonly number[], night: boolean): Promise<Stage> {
  const all: Array<{ i: number; toy: Toy; t: number; stride: number; look: number }> = []
  return toyStage(at.canvas, {
    ...at,
    tile: VILLAGER_TILE,
    room: 1.15,
    // the evening's dark layer lies in the drawing under the canvas: they are as dim as the room
    bright: night ? 0.58 : 1,
    shadow: TOY_SHADOW,
    ready: async () => {
      for (const i of who) {
        const { animal, round, coat, turn, pose } = SHOP_ANIMALS[i]
        const p = pose as { wave?: boolean; hold?: string }
        const toy = bake(villager(animal, round, at.phone ? 'low' : 'high', { stand: true, coat, wave: p.wave, hold: p.hold ?? '#b85a3a', bothArms: true }), turn)
        all.push({ i, toy, t: BEGINS[i], stride: 0, look: turn })
        await new Promise((r) => setTimeout(r))
      }
    },
    frame: (dt, { w, h }) => {
      const scale = Math.min(w / W, h / H)
      const [left, top] = [(w - W * scale) / 2, (h - H * scale) / 2]
      return all
        .map((c): Placed & { foot: number } => {
          c.t += dt
          const p = onWay(c.t)
          c.look += (p.look - c.look) * (1 - Math.exp(-dt / 0.3))
          c.stride += dt * p.speed * 1.9
          stroll(c.toy, c.t, c.stride, Math.min(1, p.speed), c.look, p.at)
          // the nearer to her, the bigger
          const tall = 21 + (p.y - 65) * 0.3
          return { toy: c.toy, x: left + p.x * scale, y: top + (p.y - tall * (FEET + 0.01) + tall / 2) * scale, w: ((tall * VILLAGER_TILE.w) / VILLAGER_TILE.h) * scale, seen: p.seen, foot: p.y }
        })
        .sort((a, b) => a.foot - b.foot)
    },
    gone: () => all.forEach((c) => c.toy.dispose()),
  })
}

/** Little steps, a book in both paws once it is chosen, and a wave from the one who waves. */
function stroll(toy: Toy, t: number, stride: number, going: number, look: number, at: number) {
  const { footL, footR, armL, armR, hold, wave, tail, head, eyes } = toy.parts
  const step = Math.sin(stride) * going
  toy.root.rotation.y = look
  toy.root.rotation.z = step * 0.035
  toy.root.position.y = Math.abs(step) * 0.018
  for (const [foot, s] of [[footL, 1], [footR, -1]] as const) {
    if (!foot) continue
    foot.position.z = s * step * 0.11
    foot.position.y = Math.max(0, s * Math.cos(stride)) * 0.045 * going
  }
  const holds = at >= CHOSE
  if (hold) hold.visible = holds
  if (armL) {
    armL.visible = !holds
    armL.rotation.x = step * 0.4
  }
  if (armR) {
    armR.visible = !holds
    armR.rotation.x = -step * 0.4
  }
  if (wave) {
    wave.visible = !holds
    const up = Math.max(0, Math.min(1, (at - HELLO[0]) * 2.5, (HELLO[1] - at) * 2.5))
    wave.rotation.z = (1 - up) * 1.75 + Math.sin(t * 7) * 0.28 * up
  }
  if (tail) tail.rotation.y = Math.sin(t * 2.2) * 0.14
  if (head) {
    head.rotation.y = Math.sin(t * 0.7) * 0.14
    head.rotation.z = -step * 0.02
  }
  if (eyes) eyes.scale.y = blink(t)
}
