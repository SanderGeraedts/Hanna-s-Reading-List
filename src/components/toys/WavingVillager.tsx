import { useState } from 'react'
import type { VillagerInfo } from '#/lib/surprise'
import { VillagerArt } from '../VillagerArt'
import { MovingToys } from './MovingToys'

/** A villager who says hello: their picture, and the same toy waving once it is there (T-0277). */
export function WavingVillager({ villager: { animal, round }, size = 78 }: { villager: Pick<VillagerInfo, 'animal' | 'round'>; size?: number }) {
  const [moving, setMoving] = useState(false)
  return (
    <span className="toy-waving" data-moving={moving || undefined}>
      <VillagerArt villager={{ animal, round }} size={size} wave>
        <MovingToys of={`${animal}-${round}`} onMoving={setMoving} start={(at) => import('./WaveStage').then((m) => m.waveStage(at, animal, round))} />
      </VillagerArt>
    </span>
  )
}
