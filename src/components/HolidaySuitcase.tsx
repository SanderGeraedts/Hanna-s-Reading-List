import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useHoliday } from './StreakContext'
import { BRASS, brass, cyl, disc, mergePainted, softBox, tube } from './soft'
import type { Piece } from './soft'

/** The suitcase's size: width, height (with the handle), depth. */
export const SUITCASE = { w: 0.2, h: 0.15, d: 0.07, handle: 0.027 }

/**
 * Where the suitcase stands (UX review, 30 November 2026): on the floor in front of the case,
 * a little right of the middle, between the dog's basket with its bowl and toys (left) and the
 * Christmas tree and the season's piece (right foot), with room on every side. Close to the
 * case's front, because a nearer spot on the floor sits lower on the screen and was cut off at
 * 1280×800. Never in her dog's corner left of the case, where the basket stands since the armchair
 * went (30 Nov); the computer's camera keeps the floor in front of the case in view (roomFraming).
 */
export function suitcaseSpot(caseWidth: number, front: number): { x: number; z: number; turn: number } {
  const side = caseWidth / 2
  // midway between the toys' right end (about 0.76 from the case's left side) and the season's
  // piece's left end (about 0.3 from its right side), never past either
  // the tall computer case (D-0134) is narrow: no room for it lying lengthways between them, so it
  // stands further forward, right of the toys and in front of the season's piece (still in the view's floor reach)
  if (side - 0.45 < -side + 0.9) return { x: -side + 0.905, z: front + 0.488, turn: 0 }
  const x = Math.min(side - 0.45, Math.max(-side + 0.9, 0.23))
  return { x, z: front + 0.05, turn: 0 }
}

/**
 * Holiday mode (30 November 2026): a small pastel suitcase on the floor in front of the case
 * while a holiday is on. One painted geometry, nothing to tap: it only says "holiday".
 */
export function suitcaseGeometry(): THREE.BufferGeometry {
  const { w, h, d } = SUITCASE
  const y = h / 2 + 0.008
  return mergePainted([
    { geometry: softBox(w, h, d, 0.016), color: '#f4a9a0', position: [0, y, 0] },
    // two leather straps with a buckle, the handle, a sun sticker and little wheels
    ...[-w / 4, w / 4].flatMap((x): Piece[] => [
      { geometry: softBox(0.014, h + 0.004, d + 0.004, 0.0165), color: '#8a6440', position: [x, y, 0] },
      { geometry: softBox(0.018, 0.014, 0.004, 0.0015), color: BRASS, position: [x, h * 0.62, d / 2 + 0.002], shade: brass },
    ]),
    { geometry: tube([[-0.032, h + 0.004, 0], [-0.029, h + 0.02, 0], [0, h + 0.024, 0], [0.029, h + 0.02, 0], [0.032, h + 0.004, 0]], 0.0045, 12, 6), color: '#5a4a3a' },
    { geometry: disc(0.018, 18), color: '#f6d56b', position: [-w / 2 + 0.03, h * 0.72, d / 2 + 0.0006] },
    ...[-w / 2 + 0.025, w / 2 - 0.025].map((x): Piece => ({ geometry: cyl(0.008, 0.008, d * 0.7, 10).rotateX(Math.PI / 2), color: '#3d3530', position: [x, 0.008, 0] })),
  ])
}

function Suitcase() {
  const geometry = useMemo(suitcaseGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }), [])
  useEffect(() => () => material.dispose(), [material])
  return <mesh geometry={geometry} material={material} castShadow />
}

export function HolidaySuitcase({ caseWidth, front }: { caseWidth: number; front: number }) {
  const { on } = useHoliday()
  if (!on) return null
  const spot = suitcaseSpot(caseWidth, front)
  return (
    <group name="holiday-suitcase" position={[spot.x, 0, spot.z]} rotation={[0, spot.turn, 0]}>
      <Suitcase />
    </group>
  )
}
