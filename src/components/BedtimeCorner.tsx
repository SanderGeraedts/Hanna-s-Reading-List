import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { BRASS, brass, cushion, cyl, disc, grain, mergePainted, plank, softBox, tube, turned } from './soft'
import type { Piece, V3 } from './soft'

/**
 * Bedtime in the room (T-0226, Hanna 14 and 17 December 2026): every evening a little tray stands
 * by her dog's basket with a cup of tea (and, where the reading corner's floor lamp isn't in view,
 * a small lamp that glows), and on an evening with a sleep read that book lies on a pillow in front
 * of the basket. One geometry painted with vertex colours plus the lamp's glowing shade: 2 draws,
 * a few hundred triangles, no light of its own and nothing that moves (D-0045 §6, D-0111 §6).
 */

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

/** A wooden tray w × d with a rounded rail round it, standing at (0, 0). */
export function teaTray(w: number, d: number): Piece[] {
  const [x, z] = [w / 2 - 0.005, d / 2 - 0.005]
  return [
    { geometry: plank(w, 0.01, d, 0.004, 8), color: '#a8764e', position: [0, 0.006, 0], shade: grain },
    { geometry: tube([[-x, 0.014, -z], [0, 0.014, -z], [x, 0.014, -z], [x, 0.014, z], [0, 0.014, z], [-x, 0.014, z]], 0.0048, 36, 6, true), color: '#8a5c3b' },
  ]
}

/** A round cup of tea on its saucer, its foot at `at` and its rim `rim` above it. */
export function teaCup(at: V3, rim: number): Piece[] {
  const k = rim / 0.045
  const scale: V3 = [k, k, k]
  return [
    { geometry: turned([[0.03, 0], [0.04, 0.004], [0.041, 0.0065], [0.03, 0.005], [0.001, 0.004]], 18), color: TEA.saucer, position: at, scale },
    { geometry: turned([[0.014, 0.004], [0.02, 0.01], [0.0255, 0.025], [0.027, 0.044], [0.0255, 0.045], [0.024, 0.039]], 18), color: TEA.cup, position: at, scale, shade: (_c, _x, y) => 0.93 + 1.6 * y },
    { geometry: disc(0.0243, 16), color: TEA.tea, position: [at[0], at[1] + 0.04 * k, at[2]], rotation: [-Math.PI / 2, 0, 0], scale },
    { geometry: tube([[0.025, 0.037, 0], [0.036, 0.036, 0], [0.038, 0.024, 0], [0.024, 0.016, 0]], 0.0028, 8, 5), color: TEA.cup, position: at, scale },
  ]
}

/** The tray with its cup of tea (and the small lamp's foot), standing at (x, z). */
export function trayPieces(at: readonly [number, number], lamp: boolean): Piece[] {
  const [x, z] = at
  const out = [...teaTray(0.2, 0.13).map((p): Piece => ({ ...p, position: [x, p.position?.[1] ?? 0, z] })), ...teaCup([x + 0.035, 0.011, z + 0.01], 0.045)]
  if (lamp) out.push({ geometry: turned([[0.025, 0.011], [0.024, 0.015], [0.012, 0.021], [0.005, 0.027], [0.0045, 0.09]], 12), color: BRASS, position: [x - 0.05, 0, z - 0.01], shade: brass })
  return out
}

/** The pillow at (x, z), with the sleep read lying on it when there is one. */
export function pillowPieces(at: readonly [number, number], book: string | null): Piece[] {
  const [x, z] = at
  const out: Piece[] = [
    { geometry: cushion(0.26, 0.09, 0.19, 24, 9), color: PILLOW, position: [x, 0.045, z], shade: (_c, px, y, pz) => 0.95 + y * 1.6 + 0.02 * Math.sin(px * 420) * Math.sin(pz * 420) },
  ]
  // the sleep read lies closed on top, its cover up and a ribbon marker hanging out
  if (book)
    out.push(
      { geometry: softBox(0.12, 0.022, 0.165, 0.002), color: '#f1e8d4', position: [x, 0.093, z], rotation: [0.04, 0.35, 0] },
      { geometry: softBox(0.126, 0.006, 0.17, 0.0025), color: book, position: [x, 0.107, z], rotation: [0.04, 0.35, 0] },
      { geometry: softBox(0.006, 0.002, 0.05, 0.001), color: '#9c2f45', position: [x + 0.04, 0.1, z + 0.09], rotation: [0.04, 0.35, 0] },
    )
  return out
}

/** The small lamp's shade, on the tray at (x, z): a cone that glows. */
export function lampShade(at: readonly [number, number]): THREE.BufferGeometry {
  const g = cyl(0.026, 0.042, 0.045, 24, true)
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
