import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { CASE_BACK, MANTEL_TOP, WALL_FIRE, wallFront } from '#/lib/roomWall'
import type { Room } from '#/lib/room'
import { lampLightOn } from '#/lib/roomExtras'
import type { Season } from '#/lib/roomExtras'
import type { LemonStage } from '#/lib/lemonTree'
import { LemonTreeModel } from './LemonTree'
import { BRASS, ball, brass, cyl, dice, leaf, mergePainted, sheet, star, tube, turned } from './soft'
import type { Piece } from './soft'
import { TAP_SECONDS, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

/**
 * The cosy room extras (D-0045): a reading corner, a plant that grows with her
 * reading and the season's decorations, standing on the floor beside the
 * bookcase. Day & night is in the scene's lighting, not here.
 *
 * Every piece is **one painted geometry** of soft round shapes (soft.ts, D-0168), so an extra
 * costs one draw and nothing per leaf, petal or pleat; the budget is +10 draw calls a frame for
 * all of them together on a phone.
 */

/** The accent of the wallpaper she chose, for the blanket, the flowers and the blooms. */
const accentFor = (room: Room) => (room.wallpaper === 'midnight' ? '#8da7d8' : '#b9a3d8')

// ---------------------------------------------------------------------------
// The reading corner: a floor lamp beside the case (the armchair went, Hanna 30 Nov: her dog's
// basket stands where it stood)
// ---------------------------------------------------------------------------

/** the lamp shade's glow: a little stronger with Fairy lights & candles on (T-0240), and low in the quiet night (D-0168) */
export const LAMP_GLOW = { evening: 0.75, warm: 0.85, night: 0.5 } as const
/** how strongly the shade glows: not by day; `lamps`: how far the evening's lights are on, `quiet`: how much of the night there is (roomMoment) */
export const lampShadeGlow = (lamps: number, glow: boolean, quiet = 0) => {
  const evening = glow ? LAMP_GLOW.warm : LAMP_GLOW.evening
  return lamps * (evening + (LAMP_GLOW.night - evening) * quiet)
}

/** the shade's radii and height, before lampScale */
export const LAMP_SHADE = { top: 0.08, bottom: 0.13, h: 0.18 } as const

/** the shade's middle above the lamp's foot, before lampScale */
export const LAMP_SHADE_Y = 1.18

/** the turned brass foot and pole, and the little knob on top */
export const lampPoleGeometry = (): THREE.BufferGeometry =>
  mergePainted([
    { geometry: turned([[0.1, 0], [0.1, 0.005], [0.096, 0.01], [0.075, 0.017], [0.034, 0.023], [0.019, 0.03], [0.012, 0.045], [0.017, 0.056], [0.0125, 0.068], [0.0095, 0.09]], 26), color: BRASS, shade: brass },
    { geometry: turned([[0.0095, 0.09], [0.0095, 0.6], [0.0145, 0.609], [0.0095, 0.618], [0.009, LAMP_SHADE_Y + 0.08]], 9), color: BRASS, shade: brass },
    { geometry: ball(0.012, 10), color: BRASS, position: [0, LAMP_SHADE_Y + LAMP_SHADE.h / 2 + 0.006, 0], shade: brass },
  ])

/** The shade: a bell of pleated linen with a hem and a fringe, LAMP_SHADE's size. */
export function lampShadeGeometry(): THREE.BufferGeometry {
  const { top, bottom, h } = LAMP_SHADE
  const pleats = 30
  const y0 = LAMP_SHADE_Y - h / 2
  const bell = sheet(pleats * 2, 5, (u, v) => {
    const a = u * 2 * Math.PI
    // straight at the top, flaring out to the hem
    const r = (top + (bottom - top) * (1 - v) ** 1.6) * (1 + 0.017 * Math.cos(a * pleats))
    return [Math.sin(a) * r, y0 + v * h, Math.cos(a) * r]
  })
  const list: Piece[] = [
    {
      geometry: bell,
      color: '#f3e3c6',
      shade: (_c, x, y, z) => {
        const v = (y - y0) / h
        const hem = v < 0.01 || v > 0.99 ? 0.8 : 1
        return hem * (0.94 + 0.09 * Math.cos(Math.atan2(x, z) * pleats) + 0.05 * (1 - Math.abs(v - 0.4)))
      },
    },
  ]
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI
    list.push({ geometry: cyl(0.0024, 0.0032, 0.02, 3, true), color: '#d9ae74', position: [Math.sin(a) * bottom * 0.985, y0 - 0.009, Math.cos(a) * bottom * 0.985] })
  }
  return mergePainted(list)
}

/** the shade hangs from here, before lampScale */
const SHADE_TOP = LAMP_SHADE_Y + LAMP_SHADE.h / 2

function ReadingLamp({ lamps, glow = false, quiet = 0, onTap }: { /** how far it is lit, her own switch in it (lampLit) */ lamps: number; glow?: boolean; quiet?: number; /** a tap switches it (T-0287) */ onTap?: () => void }) {
  const g = useMemo(() => ({ pole: lampPoleGeometry(), shade: lampShadeGeometry() }), [])
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g])

  const m = useMemo(
    () => ({
      pole: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.34 }),
      shade: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        side: THREE.DoubleSide,
        emissive: new THREE.Color('#ffd596'),
        emissiveIntensity: 0,
      }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  // the shade glows in the evening; the glow itself costs no light
  m.shade.emissiveIntensity = lampShadeGlow(lamps, glow, quiet)

  const all = useRef<THREE.Group>(null)
  const shade = useRef<THREE.Group>(null)
  useRoomTap('lamp', { object: all, seconds: TAP_SECONDS.lamp, move: (k) => void (shade.current && (shade.current.rotation.z = 0.11 * swayAt(k))), change: onTap && { at: 0.35, now: onTap } })
  return (
    <group ref={all}>
      <mesh castShadow receiveShadow geometry={g.pole} material={m.pole} />
      <group ref={shade} position={[0, SHADE_TOP, 0]}>
        <mesh geometry={g.shade} material={m.shade} position={[0, -SHADE_TOP, 0]} />
      </group>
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
export const lampLight = (builtIn: boolean): { intensity: number; out: number } => (builtIn ? { intensity: 0.3, out: 0.3 } : { intensity: 0.6, out: 0.15 })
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

/**
 * Where the season's piece stands: by the case's right-hand foot. On an upright phone closer to the
 * case, behind her basket's line, so the basket in front of it stays in view (T-0154 review), but
 * clear of the plinth (T-0285).
 */
export const seasonSpot = (side: number, front: number, corner: boolean): [number, number, number] => [side - 0.16, 0, front + (corner ? 0.3 : 0.125)]

/** A pumpkin of radius `r` standing at (x, z): ribs, a dimple and a bent stalk. */
export function pumpkin(r: number, x: number, z: number, colour: string, turn: number): Piece[] {
  const ribs = 10
  const body = new THREE.SphereGeometry(1, ribs * 4, 10)
  const p = body.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)]
    const a = Math.atan2(pz, px)
    const out = Math.hypot(px, pz)
    const rib = 0.87 + 0.13 * Math.abs(Math.cos((a * ribs) / 2)) ** 0.6
    p.setXYZ(i, Math.cos(a) * out * rib, (py - Math.sign(py) * 0.2 * Math.exp(-out * out * 9)) * 0.8, Math.sin(a) * out * rib)
  }
  body.computeVertexNormals()
  const top = new THREE.Color('#f0b25e')
  return [
    {
      geometry: body,
      color: colour,
      position: [x, r * 0.78, z],
      rotation: [0, turn, 0],
      scale: [r, r, r],
      shade: (c, a, b, d) => c.multiplyScalar((0.74 + 0.3 * Math.abs(Math.cos((Math.atan2(d, a) * ribs) / 2)) ** 0.6) * (0.93 + 0.1 * b)).lerp(top, Math.max(0, b) * 0.18),
    },
    { geometry: tube([[0, -0.12 * r, 0], [0.01 * r, 0.12 * r, 0], [0.07 * r, 0.3 * r, 0], [0.19 * r, 0.4 * r, 0.03 * r]], r * 0.1, 6, 6), color: '#76804a', position: [x, r * 1.3, z], rotation: [0, turn * 2, 0] },
  ]
}

const POTS = ['#d98f6c', '#e6d3bd', '#a9c1a4']

/** Where the two pumpkins lie on an upright phone, from seasonSpot: right of her basket, and at the case's left foot. */
export const PHONE_PUMPKINS = { right: 0.075, left: (side: number) => 0.225 - 2 * side } as const

/** Each season's piece as one painted geometry; `accent`: the wallpaper's own colour, for the flowers; `phoneSide`: half the case's width on an upright phone. Exported for the spots' tests. */
export function seasonGeometry(season: Season, accent = '#b9a3d8', phoneSide: number | null = null): THREE.BufferGeometry {
  if (season === 'pumpkins' && phoneSide !== null) {
    // an upright phone: her basket stands in the middle there, so the big one lies right of it and a small one left (T-0286 review)
    const left = PHONE_PUMPKINS.left(phoneSide)
    const big = PHONE_PUMPKINS.right
    return mergePainted([
      ...pumpkin(0.09, big, 0, '#d97a34', 0), ...pumpkin(0.055, left, 0, '#e39648', 0.5),
      { geometry: leaf(0.06, 0.05), color: '#7d9a57', position: [big - 0.03, 0.128, 0.02], rotation: [0.25, 2.6, 0.1] },
    ])
  }
  if (season === 'pumpkins') {
    const list = [...pumpkin(0.09, -0.16, 0, '#d97a34', 0), ...pumpkin(0.06, 0, 0.03, '#e39648', 0.5), ...pumpkin(0.045, 0.16, 0.06, '#d06a2c', 1.1)]
    list.push({ geometry: leaf(0.06, 0.05), color: '#7d9a57', position: [-0.19, 0.128, 0.02], rotation: [0.25, 2.6, 0.1] }, { geometry: leaf(0.04, 0.034), color: '#8aa763', position: [-0.01, 0.086, 0.035], rotation: [0.2, 3.6, 0.1] })
    return mergePainted(list)
  }
  if (season === 'tree') return mergePainted(sprucePieces())
  if (season === 'flowers') {
    // three glazed pots of spring flowers, one of them in the wallpaper's colour
    const petals = [accent, '#f0b3c4', '#f3d88f']
    return mergePainted(
      [-0.14, 0, 0.14].flatMap((x, i) => {
        const z = i * 0.02
        const list: Piece[] = [
          { geometry: turned([[0.03, 0], [0.034, 0.004], [0.041, 0.052], [0.047, 0.056], [0.047, 0.068], [0.043, 0.071], [0.039, 0.062], [0.001, 0.06]], 18), color: POTS[i], position: [x, 0, z], shade: (c, r, y) => (y > 0.0595 && y < 0.0625 && Math.abs(r) < 0.045 ? c.set('#4d3324') : 0.88 + 2 * y) },
        ]
        for (let k = 0; k < 7; k++) list.push({ geometry: leaf(0.058, 0.02), color: k % 2 ? '#6fa45f' : '#588d4f', position: [x, 0.062, z], rotation: [0, k * 0.9 + i, 0.75] })
        for (let k = 0; k < 5; k++) {
          const a = k * 1.257 + i
          const r = k ? 0.026 : 0
          const h = 0.112 + (k % 3) * 0.014
          const [fx, fz] = [x + Math.cos(a) * r, z + Math.sin(a) * r]
          list.push({ geometry: tube([[x, 0.06, z], [(x + fx) / 2, h * 0.7, (z + fz) / 2], [fx, h, fz]], 0.0018, 4, 3), color: '#6d9b58' })
          for (let j = 0; j < 6; j++) {
            const t = (j * Math.PI) / 3
            list.push({ geometry: ball(0.0095, 6, 4), color: petals[i], scale: [1, 0.62, 0.8], position: [fx + Math.cos(t) * 0.0095, h + 0.004, fz + Math.sin(t) * 0.0095], rotation: [0, -t, 0.35], shade: (_c, _x, y) => 0.94 + 8 * y })
          }
          list.push({ geometry: ball(0.006, 7, 4), color: '#f2cf6b', position: [fx, h + 0.007, fz] })
        }
        return list
      }),
    )
  }
  // sunflowers in a cream jug with a blue band
  const list: Piece[] = [
    { geometry: turned([[0.036, 0], [0.041, 0.004], [0.049, 0.026], [0.0495, 0.045], [0.0495, 0.055], [0.046, 0.08], [0.034, 0.105], [0.034, 0.115], [0.039, 0.124], [0.035, 0.125], [0.03, 0.112]], 20), color: '#ece0cb', shade: (c, _x, y) => (y > 0.044 && y < 0.056 ? c.set('#8fa9c9') : 0.92 + 0.7 * y) },
    { geometry: tube([[0.036, 0.1, 0], [0.066, 0.092, 0], [0.068, 0.055, 0], [0.047, 0.035, 0]], 0.005, 8, 6), color: '#e9dcc6' },
  ]
  for (let i = 0; i < 5; i++) {
    const u = i - 2
    const [x, y, z] = [u * 0.044, 0.235 + (i % 2) * 0.045, 0.012 - (i % 2) * 0.014]
    list.push(
      { geometry: tube([[0, 0.1, 0], [x * 0.5, 0.17, z * 0.4], [x, y - 0.005, z - 0.008]], 0.0034, 6, 4), color: '#6d8f45' },
      { geometry: leaf(0.055, 0.034), color: '#6f9a4e', position: [x * 0.6, 0.16 + (i % 2) * 0.025, z * 0.6 + 0.006], rotation: [0.5, u < 0 ? Math.PI : 0, 0.35] },
    )
    for (let ring = 0; ring < 2; ring++)
      for (let k = 0; k < 13; k++) {
        const a = ((k + ring * 0.5) / 13) * 2 * Math.PI
        const r = 0.012
        list.push({ geometry: leaf(0.026 - ring * 0.002, 0.012, 0), color: ring ? '#f3c84c' : '#e7ae35', position: [x + Math.cos(a) * r, y + Math.sin(a) * r, z + ring * 0.0025], rotation: [Math.PI / 2 - 0.12, a, 0] })
      }
    list.push({ geometry: ball(0.0165, 12, 8), color: '#6b4428', scale: [1, 1, 0.42], position: [x, y, z + 0.002], shade: (_c, a, b) => 0.75 + 0.5 * Math.sin(Math.hypot(a, b) * 1700 + Math.atan2(b, a) * 9) ** 2 })
  }
  return mergePainted(list)
}

/**
 * A spruce's needles: tufts wound round a cone from `foot` up `tall`, `reach` wide at its foot. Each tuft is
 * a three-sided spike with its foot in the tree, so the tree's edge is soft; `size` for a tree far off.
 */
export function needlePieces(o: { tufts: number; foot: number; tall: number; reach: number; size?: number }): Piece[] {
  const { tufts, foot, tall, reach, size = 1 } = o
  const roll = dice(5)
  const list: Piece[] = [{ geometry: new THREE.ConeGeometry(reach * 0.7, tall * 0.96, 12), color: '#2f5a3c', position: [0, foot + tall * 0.47, 0] }]
  for (let i = 0; i < tufts; i++) {
    // as dense at its wide foot as at its top
    const u = 1 - (1 - i / tufts) ** 0.58
    // soft layers of branches, each reaching over the one below
    const layer = 1 - 0.26 * (((u * 5) % 1) ** 1.4)
    const r = Math.max(0.004, (reach - 0.014 * size) * (1 - u) * layer)
    const a = i * 2.39996
    list.push({
      geometry: new THREE.ConeGeometry(0.0062 * size, 0.036 * size, 3, 1, true),
      color: ['#3f7a50', '#4d8a5b', '#356a46'][i % 3],
      position: [Math.cos(a) * r * 0.94, foot + u * tall, Math.sin(a) * r * 0.94],
      rotation: [0, -a, -(Math.PI / 2 + 0.62 - roll() * 0.4)],
      shade: (_c, _x, y) => 1 + (y * 14) / size,
    })
  }
  return list
}

/** The season's little spruce in a basket, with its baubles and a star. */
function sprucePieces(): Piece[] {
  const list: Piece[] = [
    { geometry: turned([[0.032, 0], [0.038, 0.05], [0.041, 0.052], [0.041, 0.06], [0.034, 0.06], [0.001, 0.052]], 16), color: '#b98a5e', shade: (_c, x, y, z) => 0.86 + 0.18 * Math.sin(Math.atan2(z, x) * 8) * Math.cos(y * 200) },
    { geometry: cyl(0.01, 0.012, 0.05, 7), color: '#7a5a3c', position: [0, 0.08, 0] },
    ...needlePieces({ tufts: 330, foot: 0.1, tall: 0.32, reach: 0.118 }),
  ]
  for (let i = 0; i < 16; i++) {
    const u = i / 16
    const a = i * 1.95
    const r = 0.108 * (1 - u) + 0.008
    list.push({ geometry: ball(0.0105 - 0.003 * u, 9, 6), color: ['#c9574f', '#e0b35a', '#f1e6d6', '#b9a3d8'][i % 4], position: [Math.cos(a) * r, 0.125 + u * 0.27, Math.sin(a) * r] })
  }
  list.push({ geometry: star(0.023), color: '#e9bf5f', position: [0, 0.445, 0] })
  return list
}

function SeasonDecor({ season, room, phoneSide }: { season: Season; room: Room; phoneSide: number | null }) {
  const accent = accentFor(room)
  const g = useMemo(() => seasonGeometry(season, accent, phoneSide), [season, accent, phoneSide])
  useEffect(() => () => g.dispose(), [g])
  // leaves and petals are seen from both sides
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), [])
  useEffect(() => () => m.dispose(), [m])
  // a tap: a small sway (T-0287)
  const all = useRef<THREE.Mesh>(null)
  useRoomTap('season', { object: all, seconds: TAP_SECONDS.sway, move: (k) => void (all.current && (all.current.rotation.z = 0.05 * swayAt(k))) })
  return <mesh ref={all} castShadow receiveShadow geometry={g} material={m} />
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
  lamps,
  lampOn = lamps,
  onLamp,
  quiet = 0,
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
  /** how far the lamp is on, 0 to 1: not by day, and never with Day & night off (roomMoment) */
  lamps: number
  /** how far the floor lamp is lit with her own switch in it (T-0287); left out: as the evening has it */
  lampOn?: number
  /** a tap on the lamp switches it */
  onLamp?: () => void
  /** how much of the quiet night there is, 0 to 1 (D-0168): the lamp goes low */
  quiet?: number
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
          <ReadingLamp onTap={onLamp} lamps={lampOn} glow={room.eveningGlow} quiet={quiet} />
          {/* on a computer the lamp lights its corner at night; never on a phone. Out by her tap it stays built, at
              0: a light that comes or goes would make every material again */}
          {lampLightOn({ night: lamps > 0, readingCorner: true, lite }) && <pointLight position={[0, 1.14, lampLight(builtIn).out]} intensity={lampOn * lampLight(builtIn).intensity * (1 - 0.6 * quiet)} distance={2.2} decay={2} color="#ffe3bd" />}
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
          <SeasonDecor season={season} room={room} phoneSide={corner ? null : side} />
        </group>
      )}
    </>
  )
}
