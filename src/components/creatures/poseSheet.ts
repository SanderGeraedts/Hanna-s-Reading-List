import * as THREE from 'three'
import { SHOP_ITEMS } from '#/lib/creatures/shop'
import type { OutfitSlot } from '#/lib/creatures/shop'
import type { SpeciesId } from '#/lib/creatures/species'
import { stage3d } from './stills'
import { dressCreature } from './shopModels'
import { creatureFor, rigOf } from './pose'
import { ANIMAL_SPECS, animalRigOf, legSwing, setAnimalPose } from './animalPose'
import type { AnimalPose } from './animalPose'
import { STAGES } from './stillPaths'

/**
 * The poses-and-outfits contact sheet for the UX review of T-0148 (Done when 3, 8): every
 * species with poses (the red fox, the capybara, the red panda, the koala; or only `only`) at
 * each stage (rows), in sit, walk (mid-stride) and sleep, then each of the 12 outfit pieces in
 * the sit, and one piece per slot in the walk and the sleep (columns).
 * Dev only: `pnpm run render:creatures -- --pose-sheet <file.png> [--species red-panda,koala]`.
 */

interface Cell {
  label: string
  pose: AnimalPose
  stride?: boolean
  worn?: Partial<Record<OutfitSlot, string>>
  /** seen from behind (back pieces) or from the side */
  view?: 'front' | 'back' | 'side'
}

const TURN = -0.55

export function renderPoseSheet(tile = 180, only?: SpeciesId[]): { url: string; rows: string[]; cols: string[] } {
  const species = only?.length ? only : (Object.keys(ANIMAL_SPECS) as SpeciesId[])
  const outfits = SHOP_ITEMS.filter((i) => i.category === 'outfits')
  const cells: Cell[] = [
    { label: 'sit', pose: 'sit' },
    { label: 'sit side', pose: 'sit', view: 'side' },
    { label: 'walk', pose: 'walk', stride: true },
    { label: 'walk side', pose: 'walk', stride: true, view: 'side' },
    { label: 'sleep', pose: 'sleep' },
    ...outfits.map((i) => ({ label: i.name, pose: 'sit' as const, worn: { [i.slot as OutfitSlot]: i.id }, view: i.slot === 'back' ? ('back' as const) : ('front' as const) })),
    { label: 'walk + hat, glasses, scarf', pose: 'walk', stride: true, worn: { head: 'bobble-hat', face: 'reading-glasses', neck: 'striped-scarf' } },
    { label: 'walk + cape', pose: 'walk', stride: true, worn: { back: 'star-cape' }, view: 'side' },
    { label: 'sleep + crown, glasses', pose: 'sleep', worn: { head: 'little-crown', face: 'heart-glasses' } },
  ]
  const rows = species.flatMap((s) => STAGES.map((stage) => ({ s, stage })))
  const { renderer, scene, camera } = stage3d()
  const sheet = document.createElement('canvas')
  sheet.width = tile * cells.length
  sheet.height = tile * rows.length
  const g2 = sheet.getContext('2d')!
  g2.fillStyle = '#f3ead9'
  g2.fillRect(0, 0, sheet.width, sheet.height)
  const holder = new THREE.Group()
  scene.add(holder)
  rows.forEach(({ s, stage }, r) =>
    cells.forEach((cell, c) => {
      holder.clear()
      const rig = rigOf(creatureFor(s, stage, false, 'high'))
      const ar = animalRigOf(s, stage, rig.root)!
      setAnimalPose(ar, cell.pose)
      if (cell.stride) {
        for (const leg of ['part:armL', 'part:armR', 'part:legBL', 'part:legBR'] as const) {
          const p = ar.parts[leg]
          if (p) p.obj.rotation.x += legSwing(ar.spec.gait, leg, Math.PI / 2)
        }
      }
      dressCreature(rig.root, cell.worn ?? {}, 'high')
      const g = new THREE.Group()
      g.scale.setScalar(0.92 / rig.height)
      g.rotation.set(0.12, cell.view === 'back' ? Math.PI - 0.7 : cell.view === 'side' ? -Math.PI / 2 : TURN, 0)
      g.add(rig.root)
      holder.add(g)
      renderer.render(scene, camera)
      g2.drawImage(renderer.domElement, c * tile, r * tile, tile, tile)
    }),
  )
  renderer.dispose()
  g2.fillStyle = '#5a4030'
  g2.font = '11px sans-serif'
  cells.forEach((cell, c) => g2.fillText(cell.label, c * tile + 4, 12))
  rows.forEach(({ s, stage }, r) => g2.fillText(`${s} ${stage}`, 4, r * tile + tile - 6))
  return { url: sheet.toDataURL('image/png'), rows: rows.map(({ s, stage }) => `${s} ${stage}`), cols: cells.map((c) => c.label) }
}
