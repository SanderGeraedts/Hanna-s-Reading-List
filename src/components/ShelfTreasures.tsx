import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { TreasureSlot } from '#/lib/shelfLayout'
import { treasureFelt, treasureGeometry } from './treasureModels'
import { TAP_SECONDS, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

/**
 * Shelf treasures and holiday keepsakes on the shelf (shelfTreasures, shelfArrange): little felt
 * toys on a wooden plinth (Hanna, 5 December 2026; treasureModels). One draw each, from geometry
 * made once per kind and one shared felt material: at most 12 stand on the shelf, so a phone draws
 * at most 12 more meshes.
 */

/** Arrange treasures (Hanna, 5 Dec 2026): the one she picked up, and what a tap does. */
export interface ShelfArrangeMode {
  /** the key of the treasure she picked up, or null */
  picked: string | null
  /** she tapped (or pressed on) a treasure on the shelf: pick it up, or put it down again */
  onPick: (key: string | null) => void
  /** she tapped a book (or let go over one) with a treasure picked up: it goes right after that book */
  onDrop: (bookId: string) => void
}

export function ShelfTreasures({ items, arrange = null }: { items: TreasureSlot[]; arrange?: ShelfArrangeMode | null }) {
  return (
    <>
      {items.map((t) => (
        <PlacedTreasure key={t.key} slot={t} arrange={arrange} />
      ))}
    </>
  )
}

function PlacedTreasure({ slot, arrange }: { slot: TreasureSlot; arrange: ShelfArrangeMode | null }) {
  const group = useRef<THREE.Group>(null)
  const picked = !!arrange && arrange.picked === slot.key
  // it moves along with the books when the shelf changes, like the bookends; while she arranges,
  // the one she picked up floats a little above its spot and turns slowly
  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    const lift = picked ? 0.018 + Math.sin(state.clock.elapsedTime * 3) * 0.003 : 0
    g.position.x = THREE.MathUtils.damp(g.position.x, slot.x, 8, d)
    g.position.y = THREE.MathUtils.damp(g.position.y, slot.floorY + lift, 8, d)
    g.rotation.y = picked ? g.rotation.y + d * 1.2 : THREE.MathUtils.damp(g.rotation.y, 0, 6, d)
  })
  const down = arrange
    ? (e: ThreeEvent<PointerEvent>) => {
        if (e.button !== 0) return
        e.stopPropagation()
        arrange.onPick(picked ? null : slot.key)
      }
    : undefined
  // a tap: a small sway on its plinth (T-0287)
  const toy = useRef<THREE.Mesh>(null)
  useRoomTap(`treasure:${slot.key}`, { object: toy, seconds: TAP_SECONDS.sway, move: (k) => void (toy.current && (toy.current.rotation.z = 0.09 * swayAt(k))) })
  return (
    <group ref={group} position={[slot.x, slot.floorY, slot.z]} onPointerDown={down}>
      <mesh ref={toy} geometry={treasureGeometry(slot.kind)} material={treasureFelt(picked)} castShadow name={`treasure:${slot.kind}`} />
    </group>
  )
}
