import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { wallFront } from '#/lib/roomWall'
import { BRASS, ball, brass, grain, mergePainted, plank, softBox, tube } from './soft'
import type { Piece } from './soft'

/**
 * Her album shelf in the book room (Hanna, 5 December 2026): a little wall shelf on the left wall,
 * below the weather window and above the lemon tree's December spot, with five pastel scrapbook
 * albums (one leaning) and a tiny rainbow knot on the first. A tap opens the 📚 Albums page.
 *
 * Rounded boards and cloth albums painted into one geometry (soft.ts), so it costs one draw call and
 * about 1,500 triangles. Only on a computer: on an upright phone this wall is out of
 * view.
 */

/** Where it hangs: its middle along the left wall, and the plank's height; `builtIn`: on the computer's wall (D-0166). */
export function albumShelfSpot(caseWidth: number, builtIn = false): [number, number, number] {
  return [-caseWidth / 2 - 0.95, 0.96, wallFront(builtIn) + 0.06]
}

const ALBUM_COLOURS = ['#eeb9b4', '#bcd9b4', '#f3d88f', '#b9c1e8', '#d5c4ec']

export function albumShelfGeometry(): THREE.BufferGeometry {
  const list: Piece[] = [{ geometry: plank(0.4, 0.022, 0.12, 0.008, 12), color: '#c58f60', shade: grain }]
  // two curled brass brackets
  for (const x of [-0.15, 0.15])
    list.push(
      { geometry: tube([[x, -0.075, -0.052], [x, -0.05, -0.046], [x, -0.022, -0.015], [x, -0.014, 0.035]], 0.0055, 8, 6), color: BRASS, shade: brass },
      { geometry: softBox(0.018, 0.08, 0.007, 0.003), color: BRASS, position: [x, -0.05, -0.0555], shade: brass },
    )
  // five albums standing, the last one leaning on its neighbour: a cloth cover round cream pages
  const widths = [0.055, 0.06, 0.05, 0.058, 0.052]
  const heights = [0.2, 0.18, 0.21, 0.19, 0.17]
  let x = -0.16
  widths.forEach((w, i) => {
    const h = heights[i]
    const lean = i === widths.length - 1
    const position: [number, number, number] = [x + w / 2 + (lean ? 0.03 : 0), 0.011 + h / 2 - (lean ? 0.006 : 0), 0]
    const rotation: [number, number, number] = [0, 0, lean ? 0.28 : 0]
    list.push({ geometry: softBox(w, h, 0.09, 0.009), color: ALBUM_COLOURS[i], position, rotation }, { geometry: softBox(w * 0.74, h + 0.001, 0.08, 0.002), color: '#fff6e4', position: [position[0], position[1] + 0.0005, -0.002], rotation })
    // a cream label on each spine, and a gold line under it
    if (!lean) list.push({ geometry: softBox(w * 0.6, h * 0.28, 0.003, 0.0014), color: '#fffaf0', position: [x + w / 2, 0.011 + h * 0.58, 0.0455] }, { geometry: softBox(w * 1.01, 0.003, 0.091, 0.001), color: '#c9a25c', position: [x + w / 2, 0.011 + h * 0.2, 0] })
    x += w + 0.006
  })
  // a tiny pink bow on the first album
  const [bx, by, bz] = [-0.1325, 0.181, 0.05]
  for (const s of [-1, 1])
    list.push(
      { geometry: ball(0.008, 8, 6), color: '#f3a8bc', position: [bx + s * 0.009, by, bz], scale: [1.15, 0.8, 0.5], rotation: [0, 0, s * 0.3] },
      { geometry: tube([[bx, by, bz], [bx + s * 0.006, by - 0.012, bz], [bx + s * 0.008, by - 0.022, bz]], 0.002, 4, 4), color: '#f3a8bc' },
    )
  list.push({ geometry: ball(0.004, 6, 5), color: '#e98aa5', position: [bx, by, bz + 0.002] })
  return mergePainted(list)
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
