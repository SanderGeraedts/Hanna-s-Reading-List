import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { CROWN_HEIGHT } from '#/lib/shelfLayout'
import type { Globe } from '#/lib/snowGlobes'
import { WREATH_ROOM, paint, treeSpot, wreathPlaceOf, wreathTopX } from '../ChristmasRoom'
import { LEMON_TOP_ROOM } from '../RoomExtras'
import { globeParts } from './globeModel'

/** The shelf globe's ball radius: the whole globe stands about half a book high (T-0222 Design). */
export const SHELF_GLOBE_K = 0.045
/** Room it takes on top of the case, from its middle. */
const ROOM = 0.055
/** The garden vase stands at the case's left end (GardenVase). */
const VASE_X_FROM_LEFT = 0.09
const VASE_ROOM = 0.04
const MUG_HALF = 0.05
const PHONE_TREE_ROOM = 0.06

export interface ShelfGlobeSpot {
  caseWidth: number
  portrait: boolean
  stack?: { left: number; right: number } | null
  mugX?: number | null
  lemonTop?: number | null
  /** the Christmas room is up (on an upright phone its little tree stands at the right end) */
  christmas?: boolean
  /** the Advent wreath shows, and where it went */
  wreath?: boolean
  fireplace?: boolean
  cabinetTop?: [number, number, number] | null
  wreathShelf?: boolean
  /** celebration pieces stand on top today */
  celebrations?: boolean
}

/**
 * Where the small globe stands on top of the case: toward the end away from the mug (the right
 * end), clear of the Now-reading stack, the mug, the vase, the lemon tree, the Advent wreath and,
 * in December on an upright phone, the little Christmas tree; with celebration pieces on the top
 * of an upright phone (they start at the right end) from the left end instead. Null when there is
 * no free spot: then it is left out rather than overlapping anything.
 */
export function shelfGlobeX(p: ShelfGlobeSpot): number | null {
  const side = p.caseWidth / 2
  const blocked: Array<[number, number]> = []
  const stack = p.stack ?? null
  if (stack) blocked.push([stack.left - 0.01, stack.right + 0.01])
  if (p.mugX != null) blocked.push([p.mugX - MUG_HALF, p.mugX + MUG_HALF])
  if (p.lemonTop != null) blocked.push([p.lemonTop - LEMON_TOP_ROOM, p.lemonTop + LEMON_TOP_ROOM])
  const vx = -side + VASE_X_FROM_LEFT
  blocked.push([vx - VASE_ROOM, vx + VASE_ROOM])
  if (p.christmas && p.portrait) {
    const t = treeSpot(p.caseWidth, 0, true)
    blocked.push([t.x - PHONE_TREE_ROOM, t.x + PHONE_TREE_ROOM])
  }
  if (p.wreath && wreathPlaceOf({ portrait: p.portrait, fireplace: !!p.fireplace, cabinetTop: p.cabinetTop ?? null, wreathShelf: p.wreathShelf ? { x: 0, y: 0, z: 0 } : null }) === 'top') {
    const wx = wreathTopX({ caseWidth: p.caseWidth, stack })
    blocked.push([wx - WREATH_ROOM, wx + WREATH_ROOM])
  }
  // celebration pieces: on a computer from the left end inwards (kept well left), on a phone from the right
  if (p.celebrations) blocked.push(p.portrait ? [side - 0.3, side] : [-side, -side + 0.45])

  const free = (x: number) => blocked.every(([l, r]) => x + ROOM <= l || x - ROOM >= r)
  for (let x = side - ROOM - 0.02; x > -side + ROOM; x -= 0.005) if (free(x)) return x
  return null
}

interface Props {
  globe: Globe
  x: number
  /** set back from the front (in the Christmas season, behind the standing decorations) */
  z?: number
  /** the case's height (the globe stands on its crown) */
  caseHeight: number
  onOpen: () => void
}

/**
 * The small snow globe on top of the 3D bookshelf (T-0222, D-0141 §5): this season's globe with
 * the fill lying still, at most 3 draw calls (lit, glass, glow), no light, nothing that moves. A
 * tap opens the Snow globes page.
 */
export function ShelfGlobe({ globe, x, z = 0, caseHeight, onOpen }: Props) {
  const key = `${globe.season}|${globe.year}|${globe.days}|${globe.medium.length}|${globe.big.length}|${x}|${z}|${caseHeight}`
  const g = useMemo(() => {
    const parts = globeParts(globe, [x, caseHeight + CROWN_HEIGHT, z], SHELF_GLOBE_K, 'shelf')
    return { solid: paint(parts.solid), glass: paint(parts.glass), glow: paint(parts.glow) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(g).forEach((x) => x?.dispose()), [g])
  const m = useMemo(
    () => ({
      solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      glass: new THREE.MeshStandardMaterial({ color: '#eef6ff', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const open = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onOpen()
  }
  return (
    <group name="shelf-globe">
      {g.solid && <mesh geometry={g.solid} material={m.solid} raycast={() => null} />}
      {g.glow && <mesh geometry={g.glow} material={m.glow} raycast={() => null} />}
      {g.glass && <mesh geometry={g.glass} material={m.glass} onClick={open} renderOrder={2} />}
    </group>
  )
}
