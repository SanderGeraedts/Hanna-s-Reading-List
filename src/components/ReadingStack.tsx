import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { CROWN_HEIGHT } from '#/lib/shelfLayout'
import type { BookBody, BookDims } from '#/lib/shelfLayout'
import { cleanEdges } from '#/lib/edges'
import { stackSpan } from '#/lib/shelfNudges'
import type { Book } from '#/lib/library'
import { wearTier } from '#/lib/bookLooks'
import { poseQuaternion, shelfBlock } from './BookMesh'
import { plainLook, takeShelfPiece } from './bookGeometry'

/**
 * The Now-reading stack (T-0138, D-0106 §6): up to 4 of her books on Reading lying flat on top
 * of the bookcase, left of the middle, nearest the end on top. Scenery: still, no light, no new
 * textures. Each book is the shelf's own merged piece drawn with the shelf book's very materials
 * (`shared`, filled by BookMesh), so it glows and dims exactly as the shelf's copy does.
 * A tap opens that book's panel, as from the shelf; it can't be dragged.
 */
export function ReadingStack({
  ids,
  dims,
  bodies,
  books: byId,
  lite,
  caseHeight,
  innerWidth,
  detailed,
  shared,
  hovered,
  onHover,
  onOpen,
  base,
}: {
  /** on the tall computer case's ladder tray (D-0134): where the stack's bottom lies, in the tray's own space */
  base?: { x: number; y: number }
  /** nearest the end first: the first lies on top */
  ids: string[]
  dims: Map<string, BookDims>
  /** the shape of each paper book, so it lies here as it stands on the shelf (D-0158) */
  bodies: ReadonlyMap<string, BookBody>
  books: ReadonlyMap<string, Book>
  lite: boolean
  caseHeight: number
  innerWidth: number
  detailed: boolean
  shared: Map<string, THREE.Material[]>
  hovered: string | null
  onHover: (id: string | null) => void
  /** null while a book is already out: then a tap does nothing */
  onOpen: ((id: string) => void) | null
}) {
  const books = ids.map((id) => ({ id, d: dims.get(id) })).filter((b): b is { id: string; d: BookDims } => !!b.d)
  if (books.length === 0) return null
  // left of the middle, but never past the crown's left end; on the ladder's tray, where the tray says
  const x = base ? base.x : stackSpan(innerWidth, books.map((b) => b.d))!.x
  // from the bottom up: the last one lies at the bottom
  let y = base ? base.y : caseHeight + CROWN_HEIGHT
  const placed = [...books].reverse().map((b, i) => {
    const at = { ...b, x: x + JITTER[i % JITTER.length], y: y + b.d.t / 2, yaw: YAW[i % YAW.length] }
    y += b.d.t
    return at
  })
  return (
    <group>
      {placed.map((b) => (
        <StackBook key={b.id} {...b} body={bodies.get(b.id)} book={byId.get(b.id)} lite={lite} detailed={detailed} shared={shared} hovered={hovered === b.id} onHover={onHover} onOpen={onOpen} />
      ))}
    </group>
  )
}

/** a stack laid by hand: each book a little off the one below */
const JITTER = [0, 0.012, -0.008, 0.006]
const YAW = [0, 0.035, -0.025, 0.02]
const FLAT = poseQuaternion('flat')

function StackBook({
  id,
  d,
  body,
  book,
  lite,
  x,
  y,
  yaw,
  detailed,
  shared,
  hovered,
  onHover,
  onOpen,
}: {
  id: string
  d: BookDims
  body?: BookBody
  book?: Book
  lite: boolean
  x: number
  y: number
  yaw: number
  detailed: boolean
  shared: Map<string, THREE.Material[]>
  hovered: boolean
  onHover: (id: string | null) => void
  onOpen: ((id: string) => void) | null
}) {
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.Mesh>(null)
  const tier = book ? wearTier(book) : 'new'
  const rough = !!body?.rough && !cleanEdges(book?.edges)
  const piece = useMemo(() => {
    // no ribbon: a book lying here shows only the marker it has
    if (detailed && body) return takeShelfPiece(d, { ...plainLook(body.shape, tier), rough, ...(body.ribbon && { colour: body.ribbon.colour }) }, lite)
    const geometry = shelfBlock(d, !!body)
    return { geometry, release: () => geometry.dispose() }
  }, [detailed, d, body, tier, rough, lite])
  useEffect(() => () => piece.release(), [piece])
  const quaternion = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(FLAT), [yaw])
  const lift = useRef(0)

  useFrame((_, dt) => {
    const m = mesh.current
    const g = group.current
    if (!m || !g) return
    // the shelf book's materials: until it has them (or if it's gone), nothing to draw
    const mats = shared.get(id)
    if (mats && m.material !== mats) m.material = mats
    m.visible = !!mats
    // a hover lifts it a little, as on the shelf; otherwise it is still
    const target = hovered ? 1 : 0
    if (Math.abs(lift.current - target) < 0.001) return
    lift.current = THREE.MathUtils.damp(lift.current, target, 12, Math.min(dt, 0.05))
    g.position.set(x, y + 0.012 * lift.current, 0.02 + 0.02 * lift.current)
  })

  return (
    <group ref={group} position={[x, y, 0.02]} quaternion={quaternion}>
      <mesh
        ref={mesh}
        visible={false}
        geometry={piece.geometry}
        castShadow
        receiveShadow
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          if (onOpen) onHover(id)
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          // a tap, not the end of a swipe
          if (onOpen && e.delta < 6) onOpen(id)
        }}
      />
    </group>
  )
}
