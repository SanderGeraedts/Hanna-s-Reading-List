import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CASE_WOODS, glowLevel } from '#/lib/bookcase'
import type { CaseWood } from '#/lib/bookcase'
import type { ShelfLayout } from '#/lib/shelfLayout'
import type { Wood } from '#/lib/room'
import { bookcaseGeometry } from './bookcaseGeometry'
import { woodTexture } from './textures'

/**
 * The case's one material: the wood's picture and the shelf
 * light painted on it: the glow's colour × each corner's own `aGlow` × the wood, so it never needs a
 * light source (D-0161 §5).
 */
function caseMaterial(wood: Wood): { material: THREE.MeshStandardMaterial; glow: { value: THREE.Color } } {
  const material = new THREE.MeshStandardMaterial({ map: woodTexture(wood), vertexColors: true, roughness: 0.5 })
  const glow = { value: new THREE.Color(0) }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = glow
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGlow = aGlow;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGlow;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += uGlow * vGlow * ( diffuseColor.rgb + 0.2 );')
  }
  material.customProgramCacheKey = () => 'bookcase'
  return { material, glow }
}

/** The bookcase: one mesh, one material on every device (D-0161). Scenery: it never catches a pointer. */
export function Bookcase({ layout, wood: kind, night, dreamy = false }: { layout: ShelfLayout; wood: Wood; night: boolean; dreamy?: boolean }) {
  const { innerWidth, rows, post } = layout
  const wood: CaseWood = CASE_WOODS[kind]
  const geometry = useMemo(() => bookcaseGeometry({ innerWidth, rows, post, wood, dreamy }), [innerWidth, rows, post, wood, dreamy])
  useEffect(() => () => geometry.dispose(), [geometry])
  const look = useMemo(() => caseMaterial(kind), [kind])
  useEffect(
    () => () => {
      look.material.map?.dispose()
      look.material.dispose()
    },
    [look],
  )
  useEffect(() => {
    look.glow.value.set(wood.glowColour).multiplyScalar(glowLevel(night) * wood.glow)
  }, [look, wood, night])
  return <mesh name="bookcase" geometry={geometry} material={look.material} castShadow receiveShadow raycast={() => null} />
}
