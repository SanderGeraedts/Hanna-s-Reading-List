import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { halves } from '#/lib/bookcase'
import { SHELF, rowTopY } from '#/lib/shelfLayout'
import { SHELF_LIGHT } from '#/lib/roomExtras'

/** The LED strip's size: a slim bar along the front of each board's underside. */
export const STRIP = { height: 0.005, depth: 0.012, inset: 0.025, fromFront: 0.03 }

/**
 * Where the strips go: one under every board that has a row of books below it
 * (row 0 is the top shelf, under the case's top board), and on a computer one in
 * each half beside the middle post (D-0161). Pure, for the test.
 */
export function stripSpots(rows: number, innerWidth: number, post = 0) {
  return Array.from({ length: rows }, (_, row) => halves(innerWidth, post).map(([l, r]) => ({
    row,
    x: (l + r) / 2,
    // the underside of the board above this row
    y: rowTopY(row, rows) - STRIP.height / 2,
    z: SHELF.depth / 2 - STRIP.fromFront,
    width: Math.max(0.05, r - l - STRIP.inset * 2),
  }))).flat()
}

/**
 * The warm LED strips under the shelf boards (BOOKS A): every strip in ONE mesh,
 * one draw for the whole bookcase, unlit (it is the light), brighter in the
 * evening. The light they give the books is the books' own emissive lift
 * (shelfLight on BookMesh), so there is no extra light for the phone to work out.
 */
export function ShelfLightStrips({ rows, innerWidth, post, lamps }: { rows: number; innerWidth: number; post?: number; /** how far the evening's lights are on, 0 to 1 */ lamps: number }) {
  const geometry = useMemo(() => {
    const pieces = stripSpots(rows, innerWidth, post).map((s) => new THREE.BoxGeometry(s.width, STRIP.height, STRIP.depth).translate(s.x, s.y, s.z))
    const merged = mergeGeometries(pieces, false)
    pieces.forEach((p) => p.dispose())
    return merged
  }, [rows, innerWidth, post])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: SHELF_LIGHT.colour, toneMapped: false }), [])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    // a little dimmer by day, so it reads as a soft strip rather than a bar of white
    material.color.set(SHELF_LIGHT.colour).multiplyScalar(0.9 + 0.25 * lamps)
  }, [material, lamps])
  return <mesh geometry={geometry} material={material} raycast={() => null} />
}
