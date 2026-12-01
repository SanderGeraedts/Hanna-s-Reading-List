import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { MUSIC_STAND_TOP, musicCornerGeometry } from './musicModels'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * The music corner in the book room (T-0156 Design A4, D-0125 §5): a clarinet and an oboe on an
 * instrument stand, and a music stand, made by the Fable model (`musicModels.ts`). Tapping it
 * ticks today's practice and lets one lilac ♪ float up from the music stand for about 1.5 s
 * (still with reduce motion). Silent. Budget: at most 3 draw calls and 3,000 triangles.
 */

/** How long the note shows, in seconds. */
export const NOTE_SECONDS = 1.5

/** The corner as plain three.js: the wood, the metal and the (hidden) note. */
export function buildMusicCorner(): { group: THREE.Group; wood: THREE.Mesh; metal: THREE.Mesh; note: THREE.Mesh } {
  const g = musicCornerGeometry()
  const wood = new THREE.Mesh(g.wood, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }))
  const metal = new THREE.Mesh(g.metal, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.3 }))
  wood.name = 'music-corner-wood'
  metal.name = 'music-corner-metal'
  // the ♪ as a small flat shape (no texture, no font), both sides, drawn over the stand, so it
  // shows in every browser (UX recheck: the sprite note was never seen)
  const note = new THREE.Mesh(noteGeometry(), new THREE.MeshBasicMaterial({ color: '#9d84c6', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }))
  note.renderOrder = 10
  note.name = 'music-corner-note'
  note.scale.setScalar(0.16)
  note.position.set(...MUSIC_STAND_TOP)
  // always drawn, see-through until a tap: its shader is ready at once, so the first note is never
  // lost to a first-frame compile (UX recheck: no note was seen after a tap)
  ;(note.material as THREE.MeshBasicMaterial).opacity = 0
  const group = new THREE.Group()
  group.add(wood, metal, note)
  return { group, wood, metal, note }
}

/** A ♪ one unit tall: an oval head, a stem and a flag, flat in the xy plane (14 triangles). */
function noteGeometry(): THREE.BufferGeometry {
  const head = new THREE.CircleGeometry(0.2, 8)
  head.scale(1.25, 0.9, 1)
  head.rotateZ(0.35)
  head.translate(-0.12, 0.18, 0)
  const stem = new THREE.PlaneGeometry(0.07, 0.8)
  stem.translate(0.1, 0.58, 0)
  const flag = new THREE.BufferGeometry()
  flag.setAttribute('position', new THREE.Float32BufferAttribute([0.135, 0.98, 0, 0.135, 0.7, 0, 0.42, 0.6, 0, 0.135, 0.98, 0, 0.42, 0.6, 0, 0.36, 0.82, 0], 3))
  const parts = [head, stem].map((g) => {
    const n = g.toNonIndexed()
    n.deleteAttribute('uv')
    n.deleteAttribute('normal')
    return n
  })
  const merged = mergeGeometries([...parts, flag], false)!
  return merged
}

export function MusicCorner({ note, onTap, lite, reduce }: { note: number; onTap: () => void; lite: boolean; reduce: boolean }) {
  const corner = useMemo(() => buildMusicCorner(), [])
  useEffect(
    () => () => {
      corner.wood.geometry.dispose()
      corner.metal.geometry.dispose()
      ;(corner.wood.material as THREE.Material).dispose()
      ;(corner.metal.material as THREE.Material).dispose()
      ;(corner.note.material as THREE.Material).dispose()
    },
    [corner],
  )
  const [hover, setHover] = useState(false)
  // the soft highlight other tappable room things get, on a computer
  useEffect(() => {
    const m = corner.wood.material as THREE.MeshStandardMaterial
    m.emissive.set(hover && !lite ? '#3a2f4a' : '#000000')
  }, [hover, lite, corner])
  const invalidate = useThree((s) => s.invalidate)
  const camera = useThree((s) => s.camera)
  /** turns the note to the camera, and undoes a mirrored corner so the ♪ never reads backwards */
  const face = () => {
    const parent = corner.note.parent
    if (!parent) return
    parent.updateWorldMatrix(true, false)
    corner.note.scale.setScalar(0.16)
    corner.note.quaternion.identity()
    corner.note.updateMatrix()
    const at = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(parent.matrixWorld, corner.note.matrix))
    const world = new THREE.Matrix4().compose(at, camera.quaternion, new THREE.Vector3(0.16, 0.16, 0.16))
    new THREE.Matrix4().copy(parent.matrixWorld).invert().multiply(world).decompose(corner.note.position, corner.note.quaternion, corner.note.scale)
  }

  // the note shows for 1.5 s of drawn time after each tap: its age grows with the frames the room
  // really draws (each counted at most 0.1 s), so a slow or busy screen still shows it rise and fade
  // for the whole time instead of skipping it (UX recheck: it vanished after ~200 ms)
  const age = useRef<number | null>(null)
  const place = (a: number) => {
    const [x, y, z] = MUSIC_STAND_TOP
    corner.note.position.set(x, y + (reduce ? 0.05 : 0.05 + a * 0.18), z)
    face()
    ;(corner.note.material as THREE.MeshBasicMaterial).opacity = reduce ? 1 : Math.min(1, (NOTE_SECONDS - a) * 2)
  }
  useEffect(() => {
    if (!note) return
    age.current = 0
    place(0)
    invalidate()
  }, [note]) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, delta) => {
    if (age.current === null) return
    age.current += Math.min(delta, 0.1)
    if (age.current >= NOTE_SECONDS) {
      age.current = null
      ;(corner.note.material as THREE.MeshBasicMaterial).opacity = 0
    } else place(age.current)
    invalidate()
  })
  return (
    <primitive
      object={corner.group}
      onClick={(e: { stopPropagation: () => void; delta: number }) => {
        // a tap never starts a pan, and a drag is not a tap
        e.stopPropagation()
        if (e.delta < 5) onTap()
      }}
      onPointerOver={() => {
        setHover(true)
        if (!lite) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHover(false)
        document.body.style.cursor = ''
      }}
    />
  )
}
