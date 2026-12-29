import * as THREE from 'three'
import type { SheepKind } from '#/lib/garden/sheep'
import { stage3d, toWebp } from '../creatures/stills'
import { daylight, moonlight, sheepHolder } from './sheepLight'
import { makeSheep, poseSheep } from './sheepToy'
import type { SheepEyes, SheepPose } from './sheepToy'
import { DAY_POSES, NIGHT_POSES, SHEEP_KINDS, SHEEP_STILL_SIZE, dayFile, nightFile } from './sheepStillPaths'

/**
 * Renders the toy sheep's pictures (T-0276 Design §3 and §4). Only
 * `pnpm run render:creatures -- --sheep` runs this, in a browser. The lights and the placing are
 * in `sheepLight.ts`, which the moving sheep share, so they match their pictures exactly (D-0153).
 */

/** Every picture; answers file name → data URL (image/webp). */
export function renderSheepStills(): Record<string, string> {
  const { renderer, scene, camera } = stage3d()
  renderer.setSize(SHEEP_STILL_SIZE * 2, SHEEP_STILL_SIZE * 2, false)
  const holder = sheepHolder()
  scene.add(holder)
  const light = (lights: THREE.Light[]) => {
    scene.remove(...scene.children.filter((o) => o instanceof THREE.Light))
    scene.add(...lights)
  }
  const shoot = (kind: SheepKind, pose: SheepPose, eyes: SheepEyes) => {
    const sheep = makeSheep(kind, 'high')
    poseSheep(sheep, pose, eyes)
    holder.clear()
    holder.add(sheep)
    renderer.render(scene, camera)
    return renderer.domElement
  }
  const size = { w: SHEEP_STILL_SIZE, h: SHEEP_STILL_SIZE }
  const out: Record<string, string> = {}

  light(moonlight())
  for (const kind of SHEEP_KINDS)
    for (const pose of NIGHT_POSES) out[nightFile(kind, pose)] = toWebp(shoot(kind, pose, pose === 'sleep' ? 0 : 0.5), undefined, undefined, size)

  light(daylight())
  for (const kind of SHEEP_KINDS)
    for (const pose of DAY_POSES)
      // grazing it looks down at the grass
      out[dayFile(kind, pose)] = toWebp(shoot(kind, pose === 'awake' ? 'stand' : pose, pose === 'awake' ? 1 : 0.5), undefined, undefined, size)
  renderer.dispose()
  return out
}
