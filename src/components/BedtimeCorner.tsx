import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergePainted } from './CosyExtras'
import type { Piece } from './CosyExtras'

/**
 * Bedtime in the room (T-0226, Hanna 14 and 17 December 2026): every evening a little tray stands
 * by her dog's basket with a cup of tea (and, where the reading corner's floor lamp isn't in view,
 * a small lamp that glows), and on an evening with a sleep read that book lies on a pillow in front
 * of the basket. One geometry painted with vertex colours plus the lamp's glowing shade: 2 draws,
 * a few hundred triangles, no light of its own and nothing that moves (D-0045 §6, D-0111 §6).
 */

type V3 = [number, number, number]

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt: number, rb: number, h: number, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg)
const ball = (seg = 10) => new THREE.SphereGeometry(0.5, seg, Math.max(4, seg - 3))

/** Where the tray and the pillow stand, from the basket's centre on the floor (x, z). */
export const BEDTIME_SPOTS = { tray: [-0.56, 0.12] as const, pillow: [-0.22, 0.34] as const }
/** On an upright phone, where the round buttons cover the floor either side: in front of the basket. */
export const BEDTIME_SPOTS_PHONE = { tray: [-0.17, 0.36] as const, pillow: [0.14, 0.38] as const }

/**
 * Beside the computer's alcove (D-0166): right of the basket, the pillow and the tray before it, so both
 * stay in view although the wall and the basket came forward.
 */
export const BEDTIME_SPOTS_BUILT_IN = { tray: [0.355, 0.09] as const, pillow: [0.375, -0.035] as const }

export const TEA = { cup: '#f4ede2', tea: '#a5652c', saucer: '#e9dfd0', tray: '#9a6b47' }
export const PILLOW = '#d9cbef'

/** The tray with its cup of tea (and the small lamp's foot), standing at (x, z). */
export function trayPieces(at: readonly [number, number], lamp: boolean): Piece[] {
  const [x, z] = at
  const p = (dx: number, y: number, dz: number): V3 => [x + dx, y, z + dz]
  const out: Piece[] = [
    { geometry: box(0.2, 0.012, 0.13), color: TEA.tray, position: p(0, 0.006, 0) },
    { geometry: box(0.2, 0.012, 0.008), color: '#7d5436', position: p(0, 0.016, 0.061) },
    { geometry: box(0.2, 0.012, 0.008), color: '#7d5436', position: p(0, 0.016, -0.061) },
    // the cup on its saucer, tea in it, a little handle
    { geometry: cyl(0.038, 0.034, 0.006, 16), color: TEA.saucer, position: p(0.04, 0.015, 0.01) },
    { geometry: cyl(0.026, 0.02, 0.038, 14), color: TEA.cup, position: p(0.04, 0.037, 0.01) },
    { geometry: cyl(0.023, 0.023, 0.002, 14), color: TEA.tea, position: p(0.04, 0.054, 0.01) },
    { geometry: box(0.012, 0.02, 0.006), color: TEA.cup, position: p(0.07, 0.038, 0.01) },
  ]
  if (lamp)
    out.push(
      { geometry: cyl(0.02, 0.026, 0.012, 12), color: '#b08d57', position: p(-0.05, 0.018, -0.01) },
      { geometry: cyl(0.006, 0.006, 0.07, 6), color: '#b08d57', position: p(-0.05, 0.058, -0.01) },
    )
  return out
}

/** The pillow at (x, z), with the sleep read lying on it when there is one. */
export function pillowPieces(at: readonly [number, number], book: string | null): Piece[] {
  const [x, z] = at
  const out: Piece[] = [
    { geometry: ball(12), color: PILLOW, position: [x, 0.045, z], scale: [0.26, 0.09, 0.19] },
    { geometry: box(0.03, 0.03, 0.03), color: '#c4b2e2', position: [x - 0.125, 0.04, z - 0.085], rotation: [0, 0.8, 0] },
    { geometry: box(0.03, 0.03, 0.03), color: '#c4b2e2', position: [x + 0.125, 0.04, z + 0.085], rotation: [0, 0.8, 0] },
  ]
  // the sleep read lies closed on top, its cover up and a ribbon marker hanging out
  if (book)
    out.push(
      { geometry: box(0.12, 0.022, 0.165), color: '#f1e8d4', position: [x, 0.093, z], rotation: [0.04, 0.35, 0] },
      { geometry: box(0.126, 0.006, 0.17), color: book, position: [x, 0.107, z], rotation: [0.04, 0.35, 0] },
      { geometry: box(0.006, 0.004, 0.05), color: '#9c2f45', position: [x + 0.04, 0.1, z + 0.09], rotation: [0.04, 0.35, 0] },
    )
  return out
}

/** The small lamp's shade, on the tray at (x, z): a cone that glows. */
export function lampShade(at: readonly [number, number]): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.026, 0.042, 0.045, 14, 1, true)
  g.translate(at[0] - 0.05, 0.1, at[1] - 0.01)
  g.deleteAttribute('uv')
  return g
}

export function BedtimeCorner({ book, lamp, portrait = false, builtIn = false }: { book: string | null; lamp: boolean; portrait?: boolean; builtIn?: boolean }) {
  const spots = portrait ? BEDTIME_SPOTS_PHONE : builtIn ? BEDTIME_SPOTS_BUILT_IN : BEDTIME_SPOTS
  const geometry = useMemo(() => mergePainted([...trayPieces(spots.tray, lamp), ...pillowPieces(spots.pillow, book)]), [book, lamp, spots])
  useEffect(() => () => geometry.dispose(), [geometry])
  const shade = useMemo(() => (lamp ? lampShade(spots.tray) : null), [lamp, spots])
  useEffect(() => () => shade?.dispose(), [shade])
  const m = useMemo(
    () => ({
      painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      // the lamp is on: its shade glows; the glow itself costs no light
      shade: new THREE.MeshStandardMaterial({ color: '#f6e4c2', roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color('#ffd79a'), emissiveIntensity: 1.2 }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  return (
    <group name="bedtime">
      <mesh geometry={geometry} material={m.painted} />
      {shade && <mesh geometry={shade} material={m.shade} />}
    </group>
  )
}
