import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LEDGE } from '#/lib/roomWall'
import type { LedgePlan } from '#/lib/roomWall'
import { mergePainted } from './CosyExtras'
import type { Piece } from './CosyExtras'

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)

/** The little boards (roomWall's LEDGE) as one geometry, from the wall's front at z 0; in the album shelf's wood. */
export function ledgeGeometry({ boards, tops }: Pick<LedgePlan, 'boards' | 'tops'>): THREE.BufferGeometry {
  const { w, d, board } = LEDGE
  return mergePainted(
    boards.flatMap((b): Piece[] => [
      { geometry: box(w, board, d), color: '#d3a67f', position: [0, tops[b] - board / 2, d / 2] },
      ...[-1, 1].map((s): Piece => ({ geometry: box(0.018, 0.05, 0.05), color: '#c19070', position: [s * (w / 2 - 0.05), tops[b] - board - 0.025, 0.025] })),
    ]),
  )
}

/** The ledge beside the computer's case (D-0166), only with the boards something stands on today: one draw. */
export function WallLedge({ caseWidth, wallZ, plan }: { caseWidth: number; wallZ: number; plan: LedgePlan }) {
  const key = `${plan.boards}|${plan.tops}`
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometry = useMemo(() => ledgeGeometry(plan), [key])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  return <mesh name="wall-ledge" geometry={geometry} material={material} position={[-caseWidth / 2 - LEDGE.x, 0, wallZ]} receiveShadow raycast={() => null} />
}
