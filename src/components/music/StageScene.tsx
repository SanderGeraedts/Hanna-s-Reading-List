import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { MusicPlaces } from '#/lib/garden/musicView'
import { buildMusic } from '../garden/musicModel'
import { gardenMaterial } from '../garden/plantModel'

/**
 * The little concert stage in 3D (Orchestra tab, on a computer): the garden's bandstand and
 * musicians (`buildMusic`, two draw calls) on a round wooden stage. Kept light: it draws only on
 * demand, and moves only while the orchestra plays (▶ Play or a new musician's concert).
 */

/** The stage's width to height on the page. */
export const STAGE_ASPECT = 2.2

const ELEVATION = (30 * Math.PI) / 180

function stageFloor(places: MusicPlaces): THREE.Mesh {
  const { x0, x1, z0, z1 } = places.lawn
  const r = Math.max(x1 - x0, (z1 - z0) * 1.6) / 2 + 0.25
  const g = new THREE.CylinderGeometry(r, r * 1.03, 0.1, 32)
  g.scale(1, 1, 0.5)
  const colour = new THREE.Color('#c8925c')
  const colours = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < g.attributes.position.count; i++) colour.toArray(colours, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  const mesh = new THREE.Mesh(g, gardenMaterial)
  mesh.position.set((x0 + x1) / 2, -0.06, (z0 + z1) / 2)
  mesh.name = 'stage-floor'
  return mesh
}

export function StageScene({ places, playing, reduce }: { places: MusicPlaces; playing: boolean; reduce: boolean }) {
  const { x0, x1, z0, z1 } = places.lawn
  const target = useMemo(() => new THREE.Vector3((x0 + x1) / 2, 0.3, (z0 + z1) / 2), [x0, x1, z0, z1])
  const span = x1 - x0 + 1.4
  return (
    <Canvas
      className="orchestra-canvas"
      aria-hidden="true"
      tabIndex={-1}
      orthographic
      shadows={false}
      dpr={[1, 2]}
      frameloop={playing && !reduce ? 'always' : 'demand'}
      camera={{ position: [target.x, 6, target.z + 6], near: -50, far: 100, zoom: 40 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <Rig target={target} span={span} />
      <hemisphereLight args={['#ffe8cc', '#4a3a2a', 1.15]} />
      <ambientLight intensity={0.35} color="#ffdcb4" />
      <directionalLight position={[-4, 7, 4]} intensity={1.6} color="#ffe3b4" />
      <directionalLight position={[3, 4, -5]} intensity={0.4} color="#e8e4ff" />
      <Stage places={places} playing={playing} reduce={reduce} />
    </Canvas>
  )
}

function Rig({ target, span }: { target: THREE.Vector3; span: number }) {
  const { camera, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera
    const dist = 30
    cam.position.set(target.x, target.y + Math.sin(ELEVATION) * dist, target.z + Math.cos(ELEVATION) * dist)
    cam.up.set(0, 1, 0)
    cam.lookAt(target)
    cam.zoom = size.width / span
    cam.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, size.height, target, span, invalidate])
  return null
}

function Stage({ places, playing, reduce }: { places: MusicPlaces; playing: boolean; reduce: boolean }) {
  const { invalidate } = useThree()
  const group = useRef<THREE.Group>(null)
  const built = useMemo(() => {
    const root = new THREE.Group()
    root.add(stageFloor(places))
    const music = buildMusic(places)
    if (music) root.add(music)
    return root
  }, [places])
  const started = useRef<number | null>(null)

  useLayoutEffect(() => {
    const g = group.current
    if (!g) return
    g.clear()
    g.add(built)
    invalidate()
    return () => {
      g.clear()
      built.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose()
      })
    }
  }, [built, invalidate])

  useLayoutEffect(() => {
    started.current = null
    const band = built.getObjectByName('orchestra')
    if (band) {
      band.position.y = 0
      // with reduce motion the orchestra is shown bowing, still, while it plays
      band.scale.y = reduce && playing ? 0.92 : 1
    }
    invalidate()
  }, [playing, reduce, built, invalidate])

  useFrame((state) => {
    if (!playing || reduce) return
    const band = built.getObjectByName('orchestra')
    if (!band) return
    const t = state.clock.elapsedTime
    if (started.current === null) started.current = t
    const c = t - started.current
    band.position.y = Math.abs(Math.sin(c * 6)) * 0.025
  })

  return <group ref={group} />
}
