import * as THREE from 'three'
import { SCENE_ELEVATION } from '#/lib/garden/view'
import type { GardenLayout } from '#/lib/garden/view'

/** A star of tonight's sky: 0–1 across and down the sky, lit or still to come (`skyDots`). */
export interface SkyDot {
  u: number
  v: number
  lit: boolean
  size: number
}

/** The tallest point the 3D view keeps in frame (gardenView's LIFT). */
const LIFT = 2.4

/**
 * Her star sky over the 3D garden at night (TODO LIST parts 12–13): every star of tonight's
 * season in ONE `Points` mesh, so the whole sky is a single draw call. The stars hang behind the
 * garden's back edge, in the strip of night sky the camera sees above it: lit stars warm white,
 * the stars still to come faint blue dots.
 */
export function buildNightSky(layout: GardenLayout, dots: readonly SkyDot[]): THREE.Points | null {
  if (!dots.length) return null
  const sin = Math.sin(SCENE_ELEVATION)
  const cos = Math.cos(SCENE_ELEVATION)
  const z = -0.4
  // how far up the screen a point is, from the garden's middle: (y·cos − dz·sin)
  const backUp = (layout.depth / 2 - z) * sin
  const top = (layout.depth * sin + LIFT * cos) / 2
  // the sky strip between just over the back edge and just under the top of the frame
  const low = backUp + 0.18
  const high = Math.max(low + 0.2, top - 0.06)
  const position = new Float32Array(dots.length * 3)
  const colour = new Float32Array(dots.length * 3)
  const lit = new THREE.Color('#fff4d6')
  const faint = new THREE.Color('#5d6890')
  dots.forEach((d, i) => {
    const up = high - d.v * (high - low)
    position[i * 3] = layout.width * (0.06 + d.u * 0.88)
    position[i * 3 + 1] = (up - backUp) / cos
    position[i * 3 + 2] = z
    const c = d.lit ? lit.clone().multiplyScalar(0.75 + d.size * 0.25) : faint
    colour[i * 3] = c.r
    colour[i * 3 + 1] = c.g
    colour[i * 3 + 2] = c.b
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3))
  const points = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, toneMapped: false }))
  points.name = 'night-sky'
  return points
}
