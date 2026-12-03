import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import type { SheepKind } from '#/lib/garden/sheep'
import { JUMP_SECONDS, buildSheepHill, hillPlace, jumpAt } from './sheepModel'

/** What the garden's hill needs: the sheep drawn grazing and the one jumping the fence, if any. */
export interface SheepHillProps {
  /** the grazing sheep drawn on the hill (at most `SHEEP_SHOWN`) */
  kinds: readonly SheepKind[]
  /** the newest sheep, when it jumps the fence now (once per device, the day after its night) */
  jumper: SheepKind | null
}

/**
 * Counting sheep in the 3D garden (TODO LIST part 11): the hill beyond the back hedge, on the
 * right, built apart from the garden so a jump never rebuilds a bed. The newest sheep trots up to
 * the fence and over it once; with reduce motion it is simply on the far side already.
 */
export function SheepHill({ width, kinds, jumper, reduce, paused }: SheepHillProps & { width: number; reduce?: boolean; paused?: boolean }) {
  const { invalidate } = useThree()
  const place = hillPlace(width)
  const kindsKey = kinds.join()
  const built = useMemo(
    () => buildSheepHill(kindsKey ? (kindsKey.split(',') as SheepKind[]) : [], jumper, place.r),
    [kindsKey, jumper, place.r],
  )
  const ref = useRef<THREE.Group>(null)
  const start = useRef<number | null>(null)

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    g.clear()
    g.add(built)
    start.current = null
    const j = built.getObjectByName('sheep-jumper')
    if (j) {
      // still: already over the fence; moving: waiting at the start of its trot
      const p = jumpAt(place.r, reduce ? JUMP_SECONDS : 0)
      j.position.set(p.x, p.y, p.z)
    }
    invalidate()
    return () => {
      g.clear()
    }
  }, [built, reduce, place.r, invalidate])

  useFrame((state) => {
    if (reduce || paused) return
    const j = built.getObjectByName('sheep-jumper')
    if (!j) return
    const t = state.clock.elapsedTime
    // a moment's pause after the garden opens, then the jump, once
    if (start.current === null) start.current = t + 0.8
    const c = t - start.current
    if (c < 0 || c > JUMP_SECONDS + 0.1) return
    const p = jumpAt(place.r, c)
    j.position.set(p.x, p.y, p.z)
    // tipped up over the fence, level again on the far side
    j.rotation.z = Math.abs(p.x) < 0.16 ? -p.x * 2.2 : 0
  })

  return <group ref={ref} position={[place.x, 0, place.z]} />
}
