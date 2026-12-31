import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LEDGE } from '#/lib/roomWall'
import type { LedgePlan } from '#/lib/roomWall'
import { BRASS, brass, grain, mergePainted, plank, tube } from './soft'
import type { Piece } from './soft'

/** The little boards (roomWall's LEDGE) as one geometry, from the wall's front at z 0; in the album shelf's wood and brass. */
export function ledgeGeometry({ boards, tops }: Pick<LedgePlan, 'boards' | 'tops'>): THREE.BufferGeometry {
  const { w, d, board } = LEDGE
  return mergePainted(
    boards.flatMap((b): Piece[] => [
      { geometry: plank(w, board, d, 0.007, 10), color: '#c58f60', position: [0, tops[b] - board / 2, d / 2], shade: grain },
      ...[-1, 1].map((s): Piece => ({ geometry: tube([[0, -0.05, 0.006], [0, -0.032, 0.01], [0, -0.01, 0.03], [0, -0.005, 0.07]], 0.005, 7, 6), color: BRASS, position: [s * (w / 2 - 0.05), tops[b] - board, 0], shade: brass })),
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
