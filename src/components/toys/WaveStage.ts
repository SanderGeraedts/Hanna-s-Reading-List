import { bake } from './bakeToy'
import type { Toy } from './bakeToy'
import type { StageAt } from './MovingToys'
import { toyStage } from './toyStage'
import type { Stage } from './toyStage'
import { TOY_SHADOW, VILLAGER_TILE, WAVE_ROOM } from './toyTile'
import { villager } from './villagerToy'

/** Someone from the village waves hello (T-0277): the same toy as the picture, which it replaces. */
export function waveStage(at: StageAt, animal: string, round: number): Promise<Stage> {
  let toy: Toy
  let t = 0
  return toyStage(at.canvas, {
    ...at,
    tile: VILLAGER_TILE,
    room: WAVE_ROOM,
    shadow: TOY_SHADOW,
    ready: async () => {
      toy = bake(villager(animal, round, at.phone ? 'low' : 'high', { stand: true, wave: true }), VILLAGER_TILE.turn)
      toy.root.rotation.y = VILLAGER_TILE.turn
      await Promise.resolve()
    },
    frame: (dt, { w, h }) => {
      t += dt
      wave(toy, t)
      return [{ toy, x: w / 2, y: h / 2, w: w / WAVE_ROOM }]
    },
    gone: () => toy.dispose(),
  })
}

/** From its picture (t = 0): a few waves, then a rest, looking about; now and then a blink. */
export function wave(toy: Toy, t: number) {
  const { wave: paw, head, tail, armL, eyes } = toy.parts
  const round = t % 5.2
  const much = Math.min(1, round * 2.5) * Math.max(0, Math.min(1, (3 - round) * 2))
  if (paw) paw.rotation.z = Math.sin(round * 7.4) * 0.3 * much
  if (head) {
    head.rotation.z = Math.sin(round * 3.7) * 0.055 * much
    head.rotation.y = Math.sin(t * 0.9) * 0.1 * Math.min(1, t)
  }
  if (armL) armL.rotation.z = Math.sin(round * 3.7) * 0.07 * much
  if (tail) tail.rotation.y = Math.sin(t * 2.6) * 0.16
  if (eyes) eyes.scale.y = blink(t)
  toy.root.position.y = Math.abs(Math.sin(round * 3.7)) * 0.014 * much
}

/** 1 open, nearly 0 shut: a blink every four seconds or so. */
export const blink = (t: number) => {
  const b = (t + 1) % 4.1
  return b < 3.95 ? 1 : 0.12 + 0.88 * Math.abs((b - 3.95) / 0.075 - 1)
}
