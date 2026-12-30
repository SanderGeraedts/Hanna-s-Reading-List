import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { CASE_BACK, MANTEL_TOP, WALL_FIRE, wallFront } from '#/lib/roomWall'
import type { Room } from '#/lib/room'
import { lampLightOn } from '#/lib/roomExtras'
import type { Season } from '#/lib/roomExtras'
import type { LemonStage } from '#/lib/lemonTree'
import { LemonTreeModel } from './LemonTree'

/**
 * The cosy room extras (D-0045): a reading corner, a plant that grows with her
 * reading and the season's decorations, standing on the floor beside the
 * bookcase. Day & night is in the scene's lighting, not here.
 *
 * Every piece is merged into **one geometry per material**, so an extra costs
 * one draw per material and nothing per leaf, petal or cushion; the budget is
 * +10 draw calls a frame for all of them together on a phone.
 */

interface Piece {
  geometry: THREE.BufferGeometry
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
}

/** One geometry out of many little boxes and cylinders, so a whole prop is one draw. */
function merge(pieces: Piece[]): THREE.BufferGeometry {
  const parts = pieces.map(({ geometry, position, rotation, scale }) => {
    // all pieces the same shape of data: a rounded box comes without an index, a box or a
    // cylinder with one, and mergeGeometries refuses (returns null) on a mix (T-0124)
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(position ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(scale ?? [1, 1, 1])),
    )
    g.applyMatrix4(m)
    g.deleteAttribute('uv')
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('RoomExtras: pieces that cannot be merged')
  const out = merged
  out.computeVertexNormals()
  return out
}

const cyl = (r: number, h: number, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg)
const ball = (r: number, seg = 10) => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2))

/** The accent of the wallpaper she chose, for the blanket, the flowers and the blooms. */
const accentFor = (room: Room) => (room.wallpaper === 'midnight' ? '#8da7d8' : '#b9a3d8')

// ---------------------------------------------------------------------------
// The reading corner: a floor lamp beside the case (the armchair went, Hanna 30 Nov: her dog's
// basket stands where it stood)
// ---------------------------------------------------------------------------

/** the lamp shade's evening glow; a little stronger with Fairy lights & candles on (T-0240) */
export const LAMP_GLOW = { evening: 1.1, warm: 1.3 } as const
/** how strongly the shade glows: not by day; 1.1 in the evening, 1.3 with Fairy lights & candles on */
export const lampShadeGlow = (night: boolean, glow: boolean) => (night ? (glow ? LAMP_GLOW.warm : LAMP_GLOW.evening) : 0)

/** the shade's radii and height, before lampScale */
export const LAMP_SHADE = { top: 0.1, bottom: 0.13, h: 0.17 } as const

function ReadingLamp({ night, glow = false }: { night: boolean; glow?: boolean }) {
  const g = useMemo(() => {
    // a slim pole on a disc
    const pole = merge([
      { geometry: cyl(0.1, 0.02, 14), position: [0, 0.01, 0] },
      { geometry: cyl(0.012, 1.1, 8), position: [0, 0.56, 0] },
    ])
    const shade = new THREE.CylinderGeometry(LAMP_SHADE.top, LAMP_SHADE.bottom, LAMP_SHADE.h, 14, 1, true)
    shade.translate(0, LAMP_SHADE_Y, 0)
    shade.deleteAttribute('uv')
    return { pole, shade }
  }, [])
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g])

  const m = useMemo(
    () => ({
      pole: new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 0.6, roughness: 0.4 }),
      shade: new THREE.MeshStandardMaterial({
        color: '#f6e4c2',
        roughness: 1,
        side: THREE.DoubleSide,
        emissive: new THREE.Color('#ffd79a'),
        emissiveIntensity: 0,
      }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  // the shade glows in the evening; the glow itself costs no light
  m.shade.emissiveIntensity = lampShadeGlow(night, glow)

  return (
    <group>
      <mesh castShadow receiveShadow geometry={g.pole} material={m.pole} />
      <mesh geometry={g.shade} material={m.shade} />
    </group>
  )
}

/**
 * Where the floor lamp stands: where it stood beside the armchair, at the case's left shoulder
 * near the wall, now behind her dog's basket (the armchair went, Hanna 30 Nov). Its size as before.
 * Beside the computer's alcove (D-0166) between the wall and her basket, right of the album shelf.
 */
export const LAMP_AT = (side: number, front: number, builtIn = false): [number, number, number] => (builtIn ? [-side - 0.19, 0, wallFront(true) + 0.122] : [-side - 0.31, 0, front - 0.27])
/** a little smaller beside the computer's alcove, so wall shows between its shade and the edge (T-0285 review) */
export const lampScale = (builtIn: boolean): number => (builtIn ? 0.8 : 0.88)
/**
 * The lamp's own light in the evening: how strong, and how far before its pole. Beside the alcove it is
 * softer and stands further out in the room: 12 cm from the wall it would wash out the alcove's edge.
 */
export const lampLight = (builtIn: boolean): { intensity: number; out: number } => (builtIn ? { intensity: 0.22, out: 0.3 } : { intensity: 0.9, out: 0 })
/** the shade's middle above the lamp's foot, before lampScale */
export const LAMP_SHADE_Y = 1.18
/** the lamp disc's radius on the floor, as drawn */
export const lampFoot = (builtIn: boolean): number => 0.1 * lampScale(builtIn)

// ---------------------------------------------------------------------------
// The plant that grows with the books she finished this year

/**
 * Where the growing plant stands (Hanna, 29 November): never in front of the fireplace's opening.
 * With the fireplace on, on its mantel's left end, a little smaller (the dartboard hangs above
 * it); on a darts day, when the darts corner has the fireplace's place, right of the trophy
 * cabinet; with no fireplace, on the floor by the case's right front corner as before.
 */
export function plantSpot(caseWidth: number, o: { fireplace: boolean; dartsCorner: boolean; dayRoom: boolean; builtIn?: boolean }): { at: [number, number, number]; scale: number } {
  const side = caseWidth / 2
  const front = SHELF.depth / 2
  if (o.builtIn) {
    // on the floor clear of the computer's wall (D-0166)
    const wall = wallFront(true)
    if (o.fireplace) return { at: [side + WALL_FIRE.x - 0.11, MANTEL_TOP, wall + 0.085], scale: 0.75 }
    return { at: [side + (o.dartsCorner && o.dayRoom ? 0.64 : 0.16), 0, wall + 0.18], scale: 1 }
  }
  if (o.fireplace) return { at: [side + 0.17, MANTEL_TOP, CASE_BACK + 0.1], scale: 0.75 }
  if (o.dartsCorner && o.dayRoom) return { at: [side + 0.88, 0, front + 0.04], scale: 1 }
  return { at: [side + 0.14, 0, front + 0.04], scale: 1 }
}

/**
 * Where the lemon tree stands in December, while the Christmas room shows (Hanna, 2 December: it
 * stays in view). The Christmas tree has the plant's spot then, the wreath and the stockings the
 * mantel, the darts corner the fireplace's place. On a computer it stands on the floor left of her
 * dog's basket, where the music corner stood (D-0133); on an upright phone, where that floor is out
 * of view, a small one on top of the case at the left, opposite the little tabletop tree.
 * lemonTreeSpot.test.ts checks it against all of them.
 */
export const LEMON_DECEMBER_FLOOR = (side: number, front: number, builtIn = false): [number, number, number] => (builtIn ? [-side - 0.865, 0, wallFront(true) + 0.135] : [-side - 0.94, 0, front - 0.13])
export const LEMON_DECEMBER_FLOOR_SCALE = 0.9
export const LEMON_DECEMBER_TOP_SCALE = 0.32
/** the small tree's half width on top of the case and a little air: nothing else stands there */
export const LEMON_TOP_ROOM = 0.05
export function lemonDecemberSpot(caseWidth: number, caseHeight: number, portrait: boolean, builtIn = false): { at: [number, number, number]; scale: number } {
  const side = caseWidth / 2
  if (portrait) return { at: [-side + 0.05, caseHeight + crownHeight(false), 0.06], scale: LEMON_DECEMBER_TOP_SCALE }
  return { at: LEMON_DECEMBER_FLOOR(side, SHELF.depth / 2, builtIn), scale: LEMON_DECEMBER_FLOOR_SCALE }
}

// ---------------------------------------------------------------------------
// The season's decorations
// ---------------------------------------------------------------------------

/** Each season as two merged pieces: the body and its trim. */
/**
 * Where the season's piece stands: by the case's right-hand foot. On an upright phone closer to the
 * case, behind her basket's line, so the basket in front of it stays in view (T-0154 review), but
 * clear of the plinth (T-0285).
 */
export const seasonSpot = (side: number, front: number, corner: boolean): [number, number, number] => [side - 0.16, 0, front + (corner ? 0.3 : 0.125)]

/** exported for the holiday suitcase's spot test (clear of the season's piece) */
export function seasonGeometry(season: Season): { body: THREE.BufferGeometry; trim: THREE.BufferGeometry } {
  if (season === 'pumpkins') {
    const sizes = [0.09, 0.06, 0.045]
    return {
      body: merge(sizes.map((r, i) => ({ geometry: ball(r, 12), position: [i * 0.16 - 0.16, r * 0.82, i * 0.03], scale: [1, 0.82, 1] }))),
      trim: merge(sizes.map((r, i) => ({ geometry: cyl(r * 0.12, r * 0.5, 6), position: [i * 0.16 - 0.16, r * 1.6, i * 0.03] }))),
    }
  }
  if (season === 'tree') {
    // a little tree, low enough to stay on the strip of floor in front of the case
    const tiers = [
      { r: 0.11, y: 0.17, h: 0.18 },
      { r: 0.08, y: 0.28, h: 0.15 },
      { r: 0.05, y: 0.37, h: 0.12 },
    ]
    return {
      body: merge(tiers.map((t) => ({ geometry: new THREE.ConeGeometry(t.r, t.h, 12), position: [0, t.y, 0] }))),
      trim: merge([
        { geometry: cyl(0.022, 0.1, 8), position: [0, 0.05, 0] },
        // a string of baubles round the tree, and a star on top
        ...Array.from({ length: 10 }, (_, i) => {
          const a = i * 1.1
          const u = i / 10
          const r = 0.1 - 0.06 * u
          return { geometry: ball(0.013, 6), position: [Math.cos(a) * r, 0.13 + u * 0.26, Math.sin(a) * r] as [number, number, number] }
        }),
        { geometry: ball(0.02, 6), position: [0, 0.43, 0] },
      ]),
    }
  }
  if (season === 'flowers') {
    const pots = [-0.14, 0, 0.14]
    return {
      body: merge(pots.map((x, i) => ({ geometry: new THREE.CylinderGeometry(0.045, 0.034, 0.07, 10), position: [x, 0.035, i * 0.02] }))),
      trim: merge(
        pots.flatMap((x, i) =>
          Array.from({ length: 4 }, (_, k) => {
            const a = k * 1.57 + i
            return { geometry: ball(0.018, 7), position: [x + Math.cos(a) * 0.022, 0.1 + (k % 2) * 0.025, i * 0.02 + Math.sin(a) * 0.022] as [number, number, number] }
          }),
        ),
      ),
    }
  }
  // sunflowers in a jug
  return {
    body: merge([
      { geometry: new THREE.CylinderGeometry(0.05, 0.042, 0.12, 12), position: [0, 0.06, 0] },
      ...Array.from({ length: 5 }, (_, i) => ({ geometry: cyl(0.006, 0.16, 5), position: [(i - 2) * 0.012, 0.17, 0] as [number, number, number], rotation: [0, 0, (i - 2) * 0.12] as [number, number, number] })),
    ]),
    trim: merge(
      Array.from({ length: 5 }, (_, i) => ({
        geometry: ball(0.025, 8),
        position: [(i - 2) * 0.032, 0.25 + (i % 2) * 0.02, 0] as [number, number, number],
        scale: [1, 1, 0.5] as [number, number, number],
      })),
    ),
  }
}

const SEASON_COLOURS: Record<Season, { body: string; trim: string }> = {
  pumpkins: { body: '#d8762e', trim: '#5d7a3f' },
  tree: { body: '#3f6b46', trim: '#d9b45a' },
  flowers: { body: '#c8724c', trim: '' },
  sunflowers: { body: '#5d7a3f', trim: '#e2b53c' },
}

function SeasonDecor({ season, room }: { season: Season; room: Room }) {
  const g = useMemo(() => seasonGeometry(season), [season])
  useEffect(
    () => () => {
      g.body.dispose()
      g.trim.dispose()
    },
    [g],
  )
  const colours = SEASON_COLOURS[season]
  const m = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: colours.body, roughness: 0.85 }),
      trim: new THREE.MeshStandardMaterial({ color: colours.trim || accentFor(room), roughness: 0.75 }),
    }),
    [season, room.wallpaper], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  return (
    <group>
      <mesh castShadow receiveShadow geometry={g.body} material={m.body} />
      <mesh castShadow receiveShadow geometry={g.trim} material={m.trim} />
    </group>
  )
}

// ---------------------------------------------------------------------------

/**
 * All the cosy extras that stand in the room, placed from the bookcase's width
 * so none of them ever covers a book: the lamp and music corner on the left, the plant and the
 * season's decorations at the right-hand foot.
 */
export function RoomExtras({
  room,
  caseWidth,
  night,
  tree,
  season,
  /** a phone: one extra light is never added (D-0045 §3) */
  lite,
  /** the reading corner fits beside the case: false on an upright phone, where only slivers of it showed (T-0120) */
  corner = true,
  builtIn = false,
  christmas = false,
  plantAt = null,
}: {
  /** where the plant stands (plantSpot); left out: by the case's right front corner */
  plantAt?: { at: [number, number, number]; scale: number } | null
  /** December's Christmas room (T-0146): its own tree replaces the season's little one */
  christmas?: boolean
  room: Room
  caseWidth: number
  night: boolean
  /** the lemon tree (D-0131): its stage, its lemons and what a tap on it does */
  tree: { stage: LemonStage; lemons: number; onTap?: () => void }
  season: Season
  lite: boolean
  corner?: boolean
  /** a computer: the case stands in its alcove, the wall before it (D-0166) */
  builtIn?: boolean
}) {
  const side = caseWidth / 2
  const front = SHELF.depth / 2
  return (
    <>
      {/* the reading lamp at the case's left shoulder, behind her dog's basket (the armchair went,
          Hanna 30 Nov; the basket stands where it stood) */}
      {room.readingCorner && corner && (
        <group position={LAMP_AT(side, front, builtIn)} scale={lampScale(builtIn)}>
          <ReadingLamp night={night} glow={room.eveningGlow} />
          {/* on a computer the lamp lights its corner at night; never on a phone */}
          {lampLightOn({ night, readingCorner: true, lite }) && <pointLight position={[0, 1.14, lampLight(builtIn).out]} intensity={lampLight(builtIn).intensity} distance={2.2} decay={2} color="#ffd79a" />}
        </group>
      )}
      {/* the lemon tree in the plant's pot (D-0131); in December plantAt moves it aside for the Christmas tree */}
      {room.plant && (
        <group position={plantAt?.at ?? [side + 0.14, 0, front + 0.04]} scale={plantAt?.scale ?? 1}>
          <LemonTreeModel stage={tree.stage} lemons={tree.lemons} onTap={tree.onTap} lite={lite} />
        </group>
      )}
      {/* the season's pieces are low and stand on the strip of floor in front of the case's
          right-hand foot, so they are never in front of a spine */}
      {room.seasonal && !christmas && (
        <group position={seasonSpot(side, front, corner)}>
          <SeasonDecor season={season} room={room} />
        </group>
      )}
    </>
  )
}
