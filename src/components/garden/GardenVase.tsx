import { useMemo } from 'react'
import { localDay } from '#/lib/library'
import { vaseToday } from '#/lib/garden/dailyTask'
import { useCreaturesApi } from '../creatures/CreaturesContext'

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

export function GardenVase({ what, at }: { what: ReturnType<typeof useVaseToday>; at: [number, number, number] }) {
  if (!what) return null
  const holly = what === 'holly'
  return (
    <group name="garden-vase" position={at}>
      {/* the vase: a small glazed jar */}
      <mesh position={[0, 0.04, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.022, 0.03, 0.08, 10]} />
        <meshStandardMaterial color="#7fa6c9" roughness={0.35} />
      </mesh>
      {/* the stem */}
      <mesh position={[0, 0.115, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.003, 0.003, 0.09, 4]} />
        <meshStandardMaterial color="#5f8a45" roughness={0.8} />
      </mesh>
      {holly ? (
        <>
          {[-0.018, 0.018].map((x) => (
            <mesh key={x} position={[x, 0.15, 0]} rotation={[0, 0, x > 0 ? -0.6 : 0.6]} raycast={() => null}>
              <boxGeometry args={[0.03, 0.012, 0.004]} />
              <meshStandardMaterial color="#2f6b3a" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 0.162, 0.004]} raycast={() => null}>
            <sphereGeometry args={[0.008, 8, 6]} />
            <meshStandardMaterial color="#c0392b" roughness={0.4} />
          </mesh>
        </>
      ) : (
        <>
          {/* five petals round a yellow heart */}
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.014, 0.165 + Math.sin(a) * 0.014, 0]} raycast={() => null}>
                <sphereGeometry args={[0.011, 8, 6]} />
                <meshStandardMaterial color="#f3a6c0" roughness={0.6} />
              </mesh>
            )
          })}
          <mesh position={[0, 0.165, 0.006]} raycast={() => null}>
            <sphereGeometry args={[0.008, 8, 6]} />
            <meshStandardMaterial color="#f2c94c" roughness={0.6} />
          </mesh>
        </>
      )}
    </group>
  )
}
