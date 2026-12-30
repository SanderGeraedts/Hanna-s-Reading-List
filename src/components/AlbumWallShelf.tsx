import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { wallFront } from '#/lib/roomWall'

/**
 * Her album shelf in the book room (Hanna, 5 December 2026): a little wall shelf on the left wall,
 * below the weather window and above the lemon tree's December spot, with five pastel scrapbook
 * albums (one leaning) and a tiny rainbow knot on the first. A tap opens the 📚 Albums page.
 *
 * Light on purpose: a dozen boxes merged into one geometry with vertex colours, so it costs one
 * draw call and about 150 triangles. Only on a computer: on an upright phone this wall is out of
 * view.
 */

/** Where it hangs: its middle along the left wall, and the plank's height; `builtIn`: on the computer's wall (D-0166). */
export function albumShelfSpot(caseWidth: number, builtIn = false): [number, number, number] {
  return [-caseWidth / 2 - 0.95, 0.96, wallFront(builtIn) + 0.06]
}

const ALBUM_COLOURS = ['#f6c9c4', '#cfe8c6', '#fde7a9', '#cdd3f2', '#e3d6f4']

function box(w: number, h: number, d: number, colour: string, at: [number, number, number], tilt = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed()
  g.deleteAttribute('uv')
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)), new THREE.Vector3(1, 1, 1)))
  const c = new THREE.Color(colour)
  const n = g.getAttribute('position').count
  const colours = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) colours.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return g
}

export function albumShelfGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    // the plank and its two brackets
    box(0.4, 0.022, 0.12, '#d3a67f', [0, 0, 0]),
    box(0.02, 0.07, 0.02, '#c19070', [-0.15, -0.045, -0.04]),
    box(0.02, 0.07, 0.02, '#c19070', [0.15, -0.045, -0.04]),
  ]
  // five albums standing, the last one leaning on its neighbour
  const widths = [0.055, 0.06, 0.05, 0.058, 0.052]
  const heights = [0.2, 0.18, 0.21, 0.19, 0.17]
  let x = -0.16
  widths.forEach((w, i) => {
    const h = heights[i]
    const lean = i === widths.length - 1
    parts.push(box(w, h, 0.09, ALBUM_COLOURS[i], [x + w / 2 + (lean ? 0.03 : 0), 0.011 + h / 2 - (lean ? 0.006 : 0), 0], lean ? 0.28 : 0))
    // a cream label on each spine
    if (!lean) parts.push(box(w * 0.6, h * 0.3, 0.004, '#fffaf0', [x + w / 2, 0.011 + h * 0.55, 0.046]))
    x += w + 0.006
  })
  // a tiny pastel knot of a bow on the first album
  parts.push(box(0.03, 0.018, 0.006, '#f9b8c8', [-0.16 + 0.0275, 0.011 + 0.2 - 0.03, 0.048]))
  parts.push(box(0.012, 0.012, 0.008, '#b5e6d2', [-0.16 + 0.0275, 0.011 + 0.2 - 0.03, 0.05]))
  const merged = mergeGeometries(parts, false)!
  for (const p of parts) p.dispose()
  merged.computeVertexNormals()
  return merged
}

export function AlbumWallShelf({ at, onOpen, lite }: { at: [number, number, number]; onOpen: () => void; lite: boolean }) {
  const geometry = useMemo(() => albumShelfGeometry(), [])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), [])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  const [hover, setHover] = useState(false)
  return (
    <mesh
      position={at}
      scale={hover ? 1.04 : 1}
      geometry={geometry}
      material={material}
      castShadow={!lite}
      onClick={(e) => {
        // a tap never starts a pan, and a drag is not a tap
        e.stopPropagation()
        if (e.delta < 5) onOpen()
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
