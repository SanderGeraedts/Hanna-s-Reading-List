import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { crownHeight } from '#/lib/shelfLayout'
import { NICHE, WALL_FIRE, ceilingAt, wallFront } from '#/lib/roomWall'
import { mixHex } from '#/lib/mixHex'
import { ball, mergePainted, turned } from './soft'
import type { Piece } from './soft'
import { TAP_SECONDS, flareAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

/**
 * Warm evenings (T-0240 Design): a string of fairy lights on the wall above the case, candles on
 * the cosy floor's tea tray, and soft glow patches round the lights, the candles and the floor
 * lamp. No real light per bulb or candle: the wire and bulbs are one painted mesh (1 draw, also by
 * day, unlit), the flames one instanced mesh (1 draw, evening only) and every glow patch one more
 * (1 draw; by day it holds the sunlight through the window instead, D-0168): +3 in the evening. The candles' wax and wicks are part of the cosy
 * floor's own mesh (CosyFloor), so they cost nothing. Flames flicker only on a computer without
 * reduced motion (`still`), lit either way.
 */

type V3 = [number, number, number]

/** The fairy lights on the wall (Design: wire, pins, sag, tails, bulbs). */
export const WALL_LIGHTS = {
  /** how far past each of the case's top corners the wire runs */
  out: 0.08,
  /** the pins' height above the crown's top */
  pinUp: 0.035,
  /** about this far apart */
  pinEvery: 0.4,
  sag: 0.02,
  tail: 0.12,
  bulbR: 0.003,
  bulbEvery: 0.06,
  wire: '#7a5a3a',
  bulbDay: '#efe6d0',
  bulbLit: '#ffcf8a',
  /** in front of the wall, so nothing flickers into it */
  offWall: 0.008,
  /** on a computer (D-0166): past the alcove's corners, and just under the ceiling, before the cornice */
  builtIn: { out: 0.1, under: 0.012 },
} as const

/**
 * The wire's path on the wall, from the left tail's end to the right tail's end, and its pins. On a
 * computer it runs along the ceiling before the cornice, or over the alcove of a lower case, and its
 * tails hang down the wall at the alcove's corners (D-0166).
 */
export function wallLightsPath(caseWidth: number, caseHeight: number, builtIn = false): { points: THREE.Vector3[]; pins: number[]; pinY: number } {
  const L = WALL_LIGHTS
  const out = builtIn ? L.builtIn.out : L.out
  const z = wallFront(builtIn) + L.offWall
  const x0 = -caseWidth / 2 - out
  const x1 = caseWidth / 2 + out
  const crownTop = caseHeight + crownHeight(builtIn)
  const ceiling = ceilingAt(crownTop, builtIn)
  const pinY = ceiling !== null ? ceiling - L.builtIn.under : crownTop + (builtIn ? NICHE.splay : 0) + L.pinUp
  const spans = Math.max(1, Math.round((x1 - x0) / L.pinEvery))
  const pins = Array.from({ length: spans + 1 }, (_, i) => x0 + ((x1 - x0) * i) / spans)
  const points: THREE.Vector3[] = []
  // the left tail, hanging straight down the wall to the first pin
  const tailSteps = 4
  for (let i = 0; i < tailSteps; i++) points.push(new THREE.Vector3(x0, pinY - L.tail * (1 - i / tailSteps), z))
  const per = 12
  for (let s = 0; s < spans; s++)
    for (let i = 0; i < per; i++) {
      const u = i / per
      points.push(new THREE.Vector3(pins[s] + (pins[s + 1] - pins[s]) * u, pinY - Math.sin(u * Math.PI) * L.sag, z))
    }
  for (let i = 0; i <= tailSteps; i++) points.push(new THREE.Vector3(x1, pinY - L.tail * (i / tailSteps), z))
  return { points, pins, pinY }
}

/** The wire and its bulbs as one painted geometry: bulbs pale cream by day, warm amber when `lit` (0 to 1). */
export function wallLightsGeometry(caseWidth: number, caseHeight: number, lit: number, builtIn = false): THREE.BufferGeometry {
  const bulb = mixHex(WALL_LIGHTS.bulbDay, WALL_LIGHTS.bulbLit, lit)
  const L = WALL_LIGHTS
  const { points } = wallLightsPath(caseWidth, caseHeight, builtIn)
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1)
  const length = curve.getLength()
  const pieces: Piece[] = [{ geometry: new THREE.TubeGeometry(curve, points.length * 2, 0.0012, 3, false), color: L.wire }]
  const n = Math.max(2, Math.round(length / L.bulbEvery))
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n)
    pieces.push({ geometry: new THREE.SphereGeometry(L.bulbR, 6, 4), color: bulb, position: [p.x, p.y - L.bulbR, p.z + 0.002] })
  }
  return mergePainted(pieces)
}

// ---------------------------------------------------------------------------
// Candles on the tea tray
// ---------------------------------------------------------------------------

/**
 * The three pillar candles, right of the cup, on the tray (x, z from the tray's middle; h, r in m).
 * The shortest is last: a phone leaves it out.
 */
export const CANDLES = [
  { x: 0.095, z: -0.041, h: 0.1, r: 0.025 },
  { x: 0.095, z: 0.042, h: 0.075, r: 0.023 },
  { x: 0.066, z: 0, h: 0.05, r: 0.022 },
] as const
/** the tray's top, where the candles stand (tray local) */
export const CANDLE_BASE = 0.012
export const WICK_H = 0.006
/** a small teardrop; its foot just above the wax, round the wick's tip, so nothing passes the floor's 13 cm */
export const FLAME = { h: 0.0095, r: 0.0042, lift: 0.0015, core: '#ffd27a' }
const WAX = '#f6eedd'

/**
 * What of the warm evening shows (T-0240 review): with *Fairy lights & candles* off, nothing at
 * any hour (no wire, bulbs, candles, flames or glow). With it on, the lights and candles always,
 * lit only in the evening (`night`: the room's evening, so never with Day & night off).
 */
export function eveningLook(o: { on: boolean; night: boolean; lite: boolean; stand: boolean }) {
  const lit = o.on && o.night
  return { wall: o.on, lit, candles: o.on && o.stand ? candleCount(o.lite) : 0, flames: lit && o.stand, glow: lit }
}

/** How many candles stand on the tray: three, two on a phone. */
export const candleCount = (lite: boolean) => (lite ? 2 : 3)

/** One candle: where it stands (x, z from what it stands on), its height and radius. */
export interface Candle {
  x: number
  z: number
  h: number
  r: number
}

/**
 * What the candles stand on: the tray, or the blanket's right end when there is no tray (T-0240
 * review). `at`: its middle (world), turned `turn`; `base`: the top it stands on, above `at`.
 */
export interface CandleStand {
  at: V3
  turn: number
  base: number
  candles: readonly Candle[]
}

/** The candles' wax and wicks, in the stand's own place: merged into the cosy floor's mesh. */
export function candlePieces(count: number, list: readonly Candle[] = CANDLES, base = CANDLE_BASE): Piece[] {
  const out: Piece[] = []
  for (const c of list.slice(0, count)) {
    const top = base + c.h
    out.push(
      // round wax with a soft rim and a sunken pool, a little darker at its foot
      {
        geometry: turned([[c.r, 0], [c.r, c.h * 0.5], [c.r, c.h - 0.004], [c.r * 0.95, c.h - 0.001], [c.r * 0.88, c.h], [c.r * 0.76, c.h - 0.002], [0.0005, c.h - 0.003]], 16),
        color: WAX,
        position: [c.x, base, c.z],
        shade: (_c, _x, y) => 0.9 + 0.1 * (y / c.h),
      },
      // a drip down the side towards her
      { geometry: ball(0.0036, 6, 5), color: '#f1e6d0', position: [c.x - c.r * 0.3, top - 0.009, c.z + c.r * 0.93], scale: [1, Math.min(2.2, c.h * 40), 0.7] },
      { geometry: new THREE.CylinderGeometry(0.0011, 0.0011, WICK_H, 5), color: '#1b1612', position: [c.x, top + WICK_H / 2 - 0.001, c.z] },
    )
  }
  return out
}

/** Where each flame's foot is, in the room, for candles on `stand`. */
export function flameSpots(stand: CandleStand, count: number): V3[] {
  const c = Math.cos(stand.turn)
  const s = Math.sin(stand.turn)
  return stand.candles.slice(0, count).map((k) => [stand.at[0] + k.x * c + k.z * s, stand.at[1] + stand.base + k.h + FLAME.lift, stand.at[2] - k.x * s + k.z * c])
}

/** One flame's size and sway at time `t` (s): scale 0.9–1.1, sway ±0.05 rad, its own rhythm per candle. */
export function flicker(t: number, i: number): { scale: number; sway: number } {
  const a = 7.3 + i * 2.1
  const b = 11.7 + i * 3.4
  const scale = 1 + 0.07 * Math.sin(t * a + i * 1.9) + 0.03 * Math.sin(t * b + i)
  const sway = 0.035 * Math.sin(t * (3.1 + i * 0.7) + i * 2.3) + 0.015 * Math.sin(t * b * 0.5)
  return { scale, sway }
}

function teardrop(): THREE.BufferGeometry {
  // a lathe from the foot up: round at the bottom, a point at the top
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= 8; i++) {
    const u = i / 8
    // widest a third of the way up, narrowing to the tip
    pts.push(new THREE.Vector2((FLAME.r * Math.sin(Math.PI * u) * (1.2 - u)) / 0.85, FLAME.h * u))
  }
  pts[pts.length - 1].x = 0
  return new THREE.LatheGeometry(pts, 8)
}

function Flames({ spots, still, up }: { spots: V3[]; still: boolean; up: number }) {
  const geometry = useMemo(() => teardrop(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: FLAME.core, toneMapped: false }), [])
  useEffect(() => () => material.dispose(), [material])
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, Math.max(1, spots.length))
    m.count = spots.length
    m.frustumCulled = false
    m.raycast = () => null
    return m
  }, [geometry, material, spots.length])
  useEffect(() => () => mesh.dispose(), [mesh])
  const o =useMemo(() => new THREE.Object3D(), [])
  const tall = 0.4 + 0.6 * up
  const place = (t: number | null) => {
    spots.forEach((s, i) => {
      const f = t === null ? { scale: 1, sway: 0 } : flicker(t, i)
      o.position.set(...s)
      o.rotation.set(0, 0, f.sway)
      o.scale.set(tall, f.scale * tall, tall)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  // still: lit, not moving
  useEffect(() => place(null))
  useFrame(({ clock }) => {
    if (!still) place(clock.elapsedTime)
  })
  return <primitive object={mesh} />
}

// ---------------------------------------------------------------------------
// The glow patches
// ---------------------------------------------------------------------------

/** One soft patch: its middle, its size, which way it faces, how strong. */
export interface Halo {
  at: V3
  w: number
  h: number
  /** 'wall' faces her, 'floor' faces up */
  facing: 'wall' | 'floor'
  strength: number
  /** its light; left out, the evening's warm one */
  colour?: string
  /** the light of a window's panes instead of a round one, leaning `lean` sideways and `rise` upwards over its size */
  panes?: { lean: number; rise: number }
}

const HALO_COLOUR = '#ffbe78'

// a patch is added to a picture that is already sRGB, so a small strength shows far more than its number: 0.02 is 38 of 255
const seen = (strength: number) => (strength <= 0.0031308 ? strength * 12.92 : 1.055 * strength ** (1 / 2.4) - 0.055)
const strengthFor = (bright: number) => (bright <= 0.04045 ? bright / 12.92 : ((bright + 0.055) / 1.055) ** 2.4)

/** A patch's strength while it comes or goes: `share` (0 to 1) of the brightness she sees, so it ends as softly as it glides. */
export const shareOf = (strength: number, share: number): number => strengthFor(seen(strength) * share)

/** The patches as they are drawn: in steps too small to see (2 of 255), so they are not built again for less, and without those that are out. */
export const drawnPatches = (list: readonly Halo[]): Halo[] =>
  list.map((h) => ({ ...h, strength: strengthFor(Math.round(seen(h.strength) * 128) / 128) })).filter((h) => h.strength > 0)

/** The patches: a band behind each span of the fairy lights, a round one under each candle. */
export function halos(o: { caseWidth: number; caseHeight: number; candles: V3[]; builtIn?: boolean; quiet?: number }): Halo[] {
  const { pins, pinY } = wallLightsPath(o.caseWidth, o.caseHeight, o.builtIn)
  const wall = wallFront(!!o.builtIn)
  // in the quiet night all of it is lower
  const k = 1 - 0.5 * (o.quiet ?? 0)
  const out: Halo[] = []
  for (let i = 0; i + 1 < pins.length; i++)
    out.push({ at: [(pins[i] + pins[i + 1]) / 2, pinY - WALL_LIGHTS.sag / 2, wall + 0.004], w: (pins[i + 1] - pins[i]) * 1.25, h: 0.14, facing: 'wall', strength: 0.36 * k })
  for (const c of o.candles) out.push({ at: [c[0], 0.0085, c[2]], w: 0.36, h: 0.36, facing: 'floor', strength: 0.3 * k })
  return out
}

/** The lamp's own light on the wall behind it (softer beside the computer's alcove, whose edge it would wash out: T-0285 review). */
export const lampPatch = (lamp: V3, builtIn: boolean, quiet: number): Halo => ({ at: [lamp[0], lamp[1], wallFront(builtIn) + 0.003], w: 0.8, h: 0.8, facing: 'wall', strength: (builtIn ? 0.18 : 0.24) * (1 - 0.5 * quiet), colour: '#ffc48c' })

/** The fire's own light on the floor before it. */
export const firePatch = (caseWidth: number, builtIn: boolean, quiet: number): Halo => ({
  at: [caseWidth / 2 + (builtIn ? WALL_FIRE.x : 0.34), 0.0085, wallFront(builtIn) + (builtIn ? 0.24 : 0.36)],
  w: 0.62,
  h: 0.44,
  facing: 'floor',
  strength: 0.2 - 0.08 * quiet,
  colour: '#ffb870',
})

/**
 * Sunlight through the window (D-0168): in the morning its panes on the floor and the rug, late in the day
 * one golden patch on the wall left of the case, and a little moonlight in the quiet night. On an upright
 * phone, where floor and side wall are out of view, only the morning's, on the wall over the case.
 * They lie on wall and floor only, never on a spine. On midnight blue (`darkWall`) the golden
 * patch is paler: orange light on nearly black is brown.
 */
export function sunPatches(o: { beams: { morning: number; afternoon: number; moon: number }; caseWidth: number; caseTop: number; builtIn: boolean; portrait: boolean; darkWall?: boolean }): Halo[] {
  const { morning, afternoon, moon } = o.beams
  const wall = wallFront(o.builtIn) + 0.002
  const left = -o.caseWidth / 2
  const all: Halo[] = o.portrait
    ? [{ at: [-0.21, o.caseTop + 0.155, wall], w: 0.26, h: 0.28, facing: 'wall', strength: shareOf(0.2, morning), colour: '#ffeccb', panes: { lean: 0.04, rise: 0.03 } }]
    : [
        { at: [left - 0.32, 0.0085, wall + 0.36], w: 0.54, h: 0.6, facing: 'floor', strength: shareOf(0.34, morning), colour: '#ffedcc', panes: { lean: -0.3, rise: 0 } },
        { at: [0.06, 0.0085, 0.8], w: 0.46, h: 0.42, facing: 'floor', strength: shareOf(0.06, morning), colour: '#ffe6bd', panes: { lean: -0.21, rise: 0 } },
        { at: [left - 0.74, 0.61, wall], w: 0.62, h: 0.62, facing: 'wall', strength: shareOf(o.darkWall ? 0.34 : 0.26, afternoon), colour: o.darkWall ? '#ffe3b8' : '#ffc06a', panes: { lean: 0.04, rise: 0.16 } },
        { at: [-0.4, 0.0085, 0.62], w: 1.1, h: 0.5, facing: 'floor', strength: shareOf(0.12, afternoon), colour: '#ffb860' },
        { at: [left - 0.45, 0.0085, wall + 0.36], w: 0.5, h: 0.6, facing: 'floor', strength: shareOf(0.16, moon), colour: '#a9b8f5', panes: { lean: -0.2, rise: 0 } },
        { at: [left - 0.72, 0.6, wall], w: 0.38, h: 0.5, facing: 'wall', strength: shareOf(0.08, moon), colour: '#a9b8f5', panes: { lean: 0.04, rise: 0.1 } },
      ]
  return all.filter((h) => h.strength > 0)
}

/** All patches as one geometry (positions, the picture's places, a colour per patch for its strength). */
export function haloGeometry(list: readonly Halo[]): THREE.BufferGeometry {
  const parts = list.map((h) => {
    const g = new THREE.PlaneGeometry(h.w, h.h)
    const p = g.getAttribute('position')
    const uv = g.getAttribute('uv')
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i), p.getY(i)]
      if (h.panes) p.setXY(i, x + (y / h.h) * h.panes.lean, y + (x / h.w) * h.panes.rise)
      // the picture's left half is round, its right half the panes
      uv.setX(i, uv.getX(i) * 0.5 + (h.panes ? 0.5 : 0))
    }
    if (h.facing === 'floor') g.rotateX(-Math.PI / 2)
    g.translate(...h.at)
    const c = new THREE.Color(h.colour ?? HALO_COLOUR).multiplyScalar(h.strength)
    const n = g.getAttribute('position').count
    const colours = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) colours.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('EveningLights: glow patches that cannot be merged')
  return merged
}

/** The one small picture every patch shares: a soft round light on the left, a window's six soft panes on the right. */
function lightPicture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 63)
  for (const [t, a] of [[0, 1], [0.2, 0.78], [0.45, 0.36], [0.7, 0.11], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  // the panes are drawn outside the picture; only their soft shadows fall into it
  ctx.fillStyle = '#fff'
  ctx.shadowColor = '#fff'
  ctx.shadowBlur = 9
  ctx.shadowOffsetX = 1000
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) ctx.fillRect(128 + 16 + i * 51 - 1000, 10 + j * 38, 45, 32)
  return new THREE.CanvasTexture(c)
}

/** Every patch of light in the room, as one see-through mesh. */
export function RoomGlow({ patches }: { patches: readonly Halo[] }) {
  const geometry = useMemo(() => haloGeometry(patches), [patches])
  useEffect(() => () => geometry.dispose(), [geometry])
  const tex = useMemo(lightPicture, [])
  useEffect(() => () => tex?.dispose(), [tex])
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [tex],
  )
  useEffect(() => () => material.dispose(), [material])
  return <mesh name="room-glow" geometry={geometry} material={material} raycast={() => null} renderOrder={2} />
}

// ---------------------------------------------------------------------------

export function EveningLights({
  caseWidth,
  caseHeight,
  builtIn,
  lit,
  still,
  candles,
}: {
  caseWidth: number
  caseHeight: number
  /** the computer's built-in case, with its higher crown (D-0161) */
  builtIn: boolean
  /** the evening, with Fairy lights & candles on: how far the bulbs are lit and the flames burn, 0 to 1 */
  lit: number
  /** a phone or reduced motion: the flames burn without flickering */
  still: boolean
  /** each candle flame's foot (world), none when there is no tray in view */
  candles: V3[]
}) {
  const wire = useMemo(() => wallLightsGeometry(caseWidth, caseHeight, lit, builtIn), [caseWidth, caseHeight, lit, builtIn])
  useEffect(() => () => wire.dispose(), [wire])
  // not tone-mapped when lit, so the bulbs read as lights
  const wireMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: !(lit > 0) }), [lit > 0])
  useEffect(() => () => wireMat.dispose(), [wireMat])
  const candleKey = candles.map((c) => c.map((v) => v.toFixed(3)).join(',')).join(';')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spots = useMemo(() => candles, [candleKey])
  // a tap: the lights glint (T-0287)
  const string = useRef<THREE.Mesh>(null)
  useRoomTap('fairy-wall', { object: string, seconds: TAP_SECONDS.sway, move: (k) => void wireMat.color.setScalar(1 + 0.7 * flareAt(k)) })
  return (
    <group name="evening-lights">
      <mesh ref={string} geometry={wire} material={wireMat} raycast={() => null} />
      {lit > 0 && spots.length > 0 && <Flames spots={spots} still={still} up={lit} />}
    </group>
  )
}
