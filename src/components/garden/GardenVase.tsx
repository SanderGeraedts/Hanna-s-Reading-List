import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { localDay } from '#/lib/library'
import { vaseToday } from '#/lib/garden/dailyTask'
import { useCreaturesApi } from '../creatures/CreaturesContext'
import { ball, leaf, mergePainted, tube, turned } from '../soft'
import type { Piece } from '../soft'
import { TAP_SECONDS, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from '../RoomTaps'

/**
 * The flower she picked in the garden today (handover TODO LIST part 2, item 10a), in a little
 * vase: only on the day she picked it, and a sprig of holly in winter. On a phone on top of the
 * bookcase at its left end; on a computer on the mantel or the little ledge (D-0166), `at` says where.
 * Scenery: a tap goes through it.
 */
export function useVaseToday() {
  const { choices } = useCreaturesApi()
  const today = localDay()
  return useMemo(() => vaseToday(choices.log, today), [choices.log, today])
}

/** The vase with its flower, or its sprig of holly, as one geometry. */
export function vaseGeometry(holly: boolean): THREE.BufferGeometry {
  const list: Piece[] = [
    // a small glazed jar, paler at its neck
    { geometry: turned([[0.0001, 0], [0.02, 0], [0.028, 0.012], [0.029, 0.03], [0.02, 0.058], [0.016, 0.068], [0.021, 0.08], [0.017, 0.079], [0.013, 0.068]], 18), color: '#7fa6c9', shade: (_c, _x, y) => 0.9 + 3.4 * y },
    { geometry: tube([[0, 0.05, 0], [0.002, 0.1, 0], [0, 0.16, 0]], 0.0026, 6, 5), color: '#5f8a45' },
  ]
  if (holly) {
    for (const a of [0.5, Math.PI - 0.5, Math.PI / 2 + 2]) list.push({ geometry: leaf(0.036, 0.02, 0.3), color: '#2f6b3a', position: [0, 0.148, 0.002], rotation: [0.6, a, 0.35] })
    for (const [x, y] of [[0, 0.164], [-0.008, 0.154], [0.008, 0.155]]) list.push({ geometry: ball(0.0065, 10, 8), color: '#c0392b', position: [x, y, 0.007] })
  } else {
    // two leaves, five petals and a yellow heart
    for (const s of [-1, 1]) list.push({ geometry: leaf(0.036, 0.016), color: '#6f9a4e', position: [0, 0.1 + s * 0.008, 0], rotation: [0.5, s > 0 ? 0 : Math.PI, 0.5] })
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3
      list.push({ geometry: ball(0.012, 10, 7), color: '#f3a6c0', position: [Math.cos(a) * 0.014, 0.165 + Math.sin(a) * 0.014, 0.001], scale: [1, 1, 0.45], shade: (_c, x, y) => 0.92 + Math.hypot(x, y) * 8 })
    }
    list.push({ geometry: ball(0.0075, 10, 8), color: '#f2c94c', position: [0, 0.165, 0.005], scale: [1, 1, 0.7] })
  }
  return mergePainted(list)
}

export function GardenVase({ what, at }: { what: ReturnType<typeof useVaseToday>; at: [number, number, number] }) {
  if (!what) return null
  return (
    <group name="garden-vase" position={at}>
      <Vase holly={what === 'holly'} />
    </group>
  )
}

function Vase({ holly }: { holly: boolean }) {
  const geometry = useMemo(() => vaseGeometry(holly), [holly])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), [])
  useEffect(() => () => material.dispose(), [material])
  // a tap: a small sway (T-0287)
  const all = useRef<THREE.Mesh>(null)
  useRoomTap('vase', { object: all, seconds: TAP_SECONDS.sway, move: (k) => void (all.current && (all.current.rotation.z = 0.05 * swayAt(k))) })
  return <mesh ref={all} geometry={geometry} material={material} raycast={() => null} />
}
