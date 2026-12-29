import * as THREE from 'three'

/**
 * How a toy sheep stands in its tile and what light falls on it (T-0276 Design §3): the same for the
 * pictures (`sheepStills.ts`) and for the moving sheep on Night (`SheepStage.tsx`), so the one can
 * take the other's place unseen (D-0153). Raise `SHEEP_VERSION` and render again after a change.
 */

/** How a sheep stands in its tile, with the camera of `creatures/stills.ts`. */
export const SHEEP_STAND = { scale: 1.02, y: -0.05, tip: 0.12, turn: 0.62 } as const
/** That camera: how wide it looks, in degrees, where it stands and what it looks at. */
export const SHEEP_CAMERA = { fov: 24, at: [0, 0.55, 3.2], to: [0, 0.5, 0] } as const

export function sheepHolder(): THREE.Group {
  const holder = new THREE.Group()
  holder.scale.setScalar(SHEEP_STAND.scale)
  holder.position.y = SHEEP_STAND.y
  holder.rotation.set(SHEEP_STAND.tip, SHEEP_STAND.turn, 0)
  return holder
}

const sun = (colour: string, strength: number, x: number, y: number, z: number) => {
  const light = new THREE.DirectionalLight(colour, strength)
  light.position.set(x, y, z)
  return light
}
export const moonlight = (): THREE.Light[] => [
  new THREE.HemisphereLight('#c9cdf5', '#33503f', 1.5),
  sun('#fff0cf', 2.5, 2.5, 4, 4),
  sun('#a9b2ff', 1.1, -3, 2.5, -3),
]
export const daylight = (): THREE.Light[] => [
  new THREE.HemisphereLight('#fff6ea', '#a58f9c', 2.1),
  sun('#fff0dc', 2.2, -1.5, 4, 5),
  sun('#f3e8ff', 0.6, 0, 3, -4),
]
