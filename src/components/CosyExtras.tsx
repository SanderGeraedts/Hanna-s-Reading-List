import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { crownHeight } from '#/lib/shelfLayout'
import { CASE_BACK, WALL_FIRE, ceilingAt, wallFront } from '#/lib/roomWall'
import { MUG_COLOURS } from '#/lib/room'
import type { Room, Wood } from '#/lib/room'
import type { WindowView } from '#/lib/weather'
import type { Drink, MugSpot } from '#/lib/cosyRoom'
import { MUG } from '#/lib/cosyRoom'
import { tallWindow } from '#/lib/tallCase'
import type { WindowSeason } from '#/lib/seasonLook'
import type { Book } from '#/lib/library'
import { GalleryWall } from './GalleryWall'

/**
 * The cosy book room (D-0111, T-0144 Design): a weather window above the bookcase, a mug by
 * her current book, favourite covers in frames and a fireplace. Everything they need to know
 * (the clock, the weather, which book) is decided outside, in the one place that reads the
 * clock (D-0045); these pieces only draw it.
 *
 * Each piece is **one geometry painted with vertex colours**, so a whole window or fireplace
 * is a single draw. On an upright phone: the window (2 draws), the mug (1, 2 with steam) and
 * one frame (2): +6 at most (D-0111 §6). The covers are the only pictures. Nothing moves on a
 * phone or with reduced motion (`still`), and nothing here adds a light on a phone.
 */

type V3 = [number, number, number]

export interface Piece {
  geometry: THREE.BufferGeometry
  color: string
  position?: V3
  rotation?: V3
  scale?: V3
  /** falls down the glass (rain, snow) on a computer */
  fall?: boolean
}

/** Many little shapes as one geometry with a colour per vertex, so a whole piece is one draw. */
export function mergePainted(pieces: Piece[], withFall = false): THREE.BufferGeometry {
  const parts = pieces.map(({ geometry, color, position, rotation, scale, fall }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    geometry.dispose()
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...(position ?? [0, 0, 0])),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation ?? [0, 0, 0]))),
        new THREE.Vector3(...(scale ?? [1, 1, 1])),
      ),
    )
    g.deleteAttribute('uv')
    const n = g.getAttribute('position').count
    const c = new THREE.Color(color)
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (withFall) {
      // x: whether it falls; y: the height of its centre, so every vertex of a drop wraps together
      g.computeBoundingBox()
      const cy = (g.boundingBox!.min.y + g.boundingBox!.max.y) / 2
      const drop = new Float32Array(n * 2)
      for (let i = 0; i < n; i++) drop.set([fall ? 1 : 0, cy], i * 2)
      g.setAttribute('drop', new THREE.BufferAttribute(drop, 2))
    }
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('CosyExtras: pieces that cannot be merged')
  merged.computeVertexNormals()
  return merged
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (r: number, h: number, seg = 12, open = false) => new THREE.CylinderGeometry(r, r, h, seg, 1, open)
const disc = (r: number, seg = 14) => new THREE.CircleGeometry(r, seg)
const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h)
const ball = (r: number, seg = 8) => new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2))


// ---------------------------------------------------------------------------
// The weather window
// ---------------------------------------------------------------------------

/** The window's size and where it hangs: its sill a hand above the crown. */
export const WINDOW = { w: 0.2, h: 0.26, glassW: 0.16, glassH: 0.22, sillGap: 0.04 }
/**
 * How far the camera on an upright phone lifts to show the window or the single frame above
 * the case: the window's height with its sill gap, nothing more (T-0144 Design).
 */
export const ABOVE_CASE = WINDOW.h + WINDOW.sillGap

/** A window's size: the small square one, or the tall one beside the computer's case (tallWindow); `panes` from bottom to top. */
export type WindowDims = { w: number; h: number; glassW: number; glassH: number; panes?: number; /** the curtains reach at most this far over the frame: under the ceiling (D-0166) */ curtainTop?: number }

/**
 * Where the weather window hangs (its middle along the wall and its sill's height). With the
 * reading corner in view (a computer, Reading corner on) it hangs above it, over the lamp and her
 * dog's basket where the armchair stood (Hanna, 29 and 30 November); else above the case, right
 * of the middle, as T-0144 designed it.
 */
export function weatherWindowSpot(caseWidth: number, caseHeight: number, corner: boolean, builtIn = false): { x: number; sill: number; aboveCase: boolean } {
  const side = caseWidth / 2
  // over the computer's case is the ceiling, or the wall that closes over its alcove: always beside it (D-0166)
  if (corner || builtIn) return { x: -side - 0.52, sill: 1.23, aboveCase: false }
  return { x: Math.min(side * 0.5, side - WINDOW.w / 2 - 0.05), sill: caseHeight + crownHeight(builtIn) + WINDOW.sillGap, aboveCase: true }
}

/**
 * Where the gallery wall hangs on a computer (T-0239 Design §4): right of the case, above the
 * fireplace; on a darts day without the fireplace (the dartboard hangs there) where the framed
 * favourites hung (framesSpot).
 */
export function gallerySpot(caseWidth: number, caseHeight: number, o: { dartsNoFire: boolean; windowBesideCase: boolean; builtIn?: boolean }): [number, number] {
  if (o.dartsNoFire && o.builtIn && o.windowBesideCase) {
    // nothing hangs over the computer's case (D-0166): over the dartboard, or right of it under a low ceiling
    const ceiling = ceilingAt(caseHeight + crownHeight(true), true)
    return ceiling === null || ceiling >= 2.2 ? [caseWidth / 2 + 0.37, 1.93] : [caseWidth / 2 + 0.75, 1.34]
  }
  if (o.dartsNoFire) return framesSpot(caseWidth, caseHeight, o.windowBesideCase, o.builtIn)
  return [caseWidth / 2 + 0.37, 1.26]
}

/**
 * Where the framed favourites hang on a computer: left of the case as before, or, when the window
 * hangs there, on the wall above the case right of the middle, where the window used to be.
 */
export function framesSpot(caseWidth: number, caseHeight: number, windowBesideCase: boolean, builtIn = false): [number, number] {
  const side = caseWidth / 2
  if (!windowBesideCase) return [-side - 0.42, 1.34]
  return [Math.min(side * 0.5, side - 0.3), caseHeight + crownHeight(builtIn) + WINDOW.sillGap + 0.17 / 2 + 0.02]
}

const CREAM = '#f5efe6'
const LILAC = '#c9b1ea'

/** The glass's colours: top and bottom of the sky, by weather, day and night (T-0144 Design). */
function skyColours(view: WindowView): [string, string] {
  const { sky, night } = view
  if (sky === 'clear') return night ? ['#2b2550', '#3a3366'] : ['#bfe0f5', '#e8f4fb']
  if (sky === 'cloudy') return night ? ['#3a3550', '#45405c'] : ['#d9d4e3', '#e6e2ee']
  if (sky === 'rain') return night ? ['#2e3346', '#3b4256'] : ['#a9b4c6', '#bcc5d4']
  if (sky === 'snow') return night ? ['#323648', '#3d4256'] : ['#e6e9f0', '#f1f3f7']
  return night ? ['#cfcbd6', '#d8d4de'] : ['#e9e6ee', '#f1eef4']
}

/** A little pseudo-random sequence, so the stars and drops stand in the same place every time. */
const scatter = (n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
    const b = Math.sin((i + 1) * 39.3468 + seed * 11.135) * 24634.6345
    return [a - Math.floor(a), b - Math.floor(b)] as [number, number]
  })

/** A star of her star sky in the window: 0–1 across and down, lit or still to come (`skyDots`). */
export type WindowStar = { u: number; v: number; lit: boolean; size: number }

/**
 * Her star sky through the window at night (TODO LIST parts 12–13): tonight's season's stars in
 * the glass's upper part, lit ones white and the ones still to come faint. Part of the glass's
 * own geometry, so it costs no extra draw.
 */
export function windowStarPieces(stars: readonly WindowStar[], at: (u: number, v: number, z?: number) => V3): Piece[] {
  return stars.map((s) => ({
    geometry: disc(s.lit ? 0.0022 + s.size * 0.0016 : 0.0016, 5),
    color: s.lit ? '#fff6dc' : '#6c7398',
    position: at(0.06 + s.u * 0.88, 0.92 - s.v * 0.55),
  }))
}

/**
 * The season outside the window (Hanna, 5 December 2026): a summer sun or fireflies, and blossom,
 * leaves or snow falling past the glass. Part of the glass's own geometry, so it costs no extra
 * draw; what falls moves with the rain and snow on a computer and stands still on a phone.
 * `skipFlakes`: snow is already falling (real snow or the Christmas room's), so winter adds none.
 */
export function seasonPieces(season: WindowSeason, at: (u: number, v: number, z?: number) => V3, more = 1, skipFlakes = false): Piece[] {
  const pieces: Piece[] = []
  if (season.sun) {
    pieces.push({ geometry: disc(0.034), color: '#fff2bf', position: at(0.76, 0.8, 0.0006) }, { geometry: disc(0.025), color: '#ffd76a', position: at(0.76, 0.8, 0.0008) })
  }
  if (season.fireflies) for (const [u, v] of scatter(6, 5)) pieces.push({ geometry: disc(0.0026, 6), color: '#f4eca0', position: at(0.1 + u * 0.8, 0.12 + v * 0.4, 0.0012) })
  const f = season.falling
  if (!f || (f === 'flakes' && skipFlakes)) return pieces
  const n = Math.round((f === 'flakes' ? 18 : f === 'petals' ? 14 : 12) * more)
  scatter(n, f === 'flakes' ? 11 : f === 'petals' ? 13 : 17).forEach(([u, v], i) => {
    const color = season.colours[i % season.colours.length] ?? '#ffffff'
    const position = at(u * 0.94 + 0.03, v * 0.86 + 0.07, 0.002)
    if (f === 'flakes') pieces.push({ geometry: disc(0.0034, 6), color, position, fall: true })
    // a petal: a small oval; a leaf: a little diamond, each turned its own way
    else if (f === 'petals') pieces.push({ geometry: disc(0.0052, 7), color, position, rotation: [0, 0, u * 6], scale: [1, 0.62, 1], fall: true })
    else pieces.push({ geometry: new THREE.CircleGeometry(0.0072, 4), color, position, rotation: [0, 0, v * 6], scale: [1, 0.58, 1], fall: true })
  })
  return pieces
}

function glassGeometry(
  view: WindowView,
  flakes = view.sky === 'snow',
  sillSnow = view.sky === 'snow',
  dims: WindowDims = WINDOW,
  stars?: readonly WindowStar[],
  season?: WindowSeason,
): THREE.BufferGeometry {
  const { glassW: W, glassH: H } = dims
  // a taller window gets as many drops and flakes for its size as the small one
  const more = Math.min(6, Math.max(1, (W * H) / (WINDOW.glassW * WINDOW.glassH)))
  const [top, bottom] = skyColours(view)
  // the sky: a plane, its top and bottom halves painted separately for a soft gradient
  const pieces: Piece[] = [
    { geometry: plane(W, H / 2), color: top, position: [0, H / 4, 0] },
    { geometry: plane(W, H / 2), color: bottom, position: [0, -H / 4, 0] },
  ]
  const at = (u: number, v: number, z = 0.001): V3 => [(u - 0.5) * W * 0.9, (v - 0.5) * H * 0.9, z]
  // the season's sun and fireflies, behind the clouds (drawn first)
  if (season) pieces.push(...seasonPieces({ ...season, falling: null }, at))
  if (view.sky === 'clear' && !view.night && !season?.sun) {
    // a pale butter-yellow sun in the top corner
    pieces.push({ geometry: disc(0.022), color: '#ffe9a8', position: at(0.78, 0.84) })
  }
  // her own star sky on a clear or cloudy night, behind the clouds (drawn first)
  const ownSky = view.night && !!stars?.length && (view.sky === 'clear' || view.sky === 'cloudy')
  if (ownSky) pieces.push(...windowStarPieces(stars!, at))
  if (view.night && (view.sky === 'clear')) {
    // a few small stars (her own star sky instead, once she has one) and a thin crescent moon
    if (!ownSky) for (const [u, v] of scatter(9, 3)) pieces.push({ geometry: disc(0.0028, 5), color: '#ffffff', position: at(u * 0.9 + 0.05, 0.35 + v * 0.6) })
    pieces.push({ geometry: disc(0.016), color: '#fbf3d5', position: at(0.24, 0.82) })
    pieces.push({ geometry: disc(0.014), color: skyColours(view)[0], position: at(0.27, 0.835, 0.0015) })
  }
  if (view.sky === 'cloudy' || view.sky === 'rain' || view.sky === 'snow') {
    const cloud = view.night ? '#5d5872' : view.sky === 'cloudy' ? '#ffffff' : '#d7dce6'
    for (const [cx, cy, s] of [
      [0.3, 0.78, 1],
      [0.7, 0.64, 0.8],
    ] as const) {
      for (const [dx, dy, r] of [
        [-0.022, 0, 0.016],
        [0, 0.008, 0.021],
        [0.024, 0, 0.015],
      ] as const)
        pieces.push({ geometry: disc(r * s), color: cloud, position: [at(cx, cy)[0] + dx * s, at(cx, cy)[1] + dy * s, 0.001] })
    }
  }
  if (view.sky === 'rain') {
    // drops and streaks running down the glass, catching a little light at night
    const drop = view.night ? '#8b97b3' : '#eef3fa'
    for (const [u, v] of scatter(Math.round(16 * more), 7)) {
      const long = u > 0.55
      pieces.push({ geometry: plane(0.0022, long ? 0.02 : 0.008), color: drop, position: at(u * 0.94 + 0.03, v * 0.86 + 0.07, 0.002), fall: true })
    }
  }
  if (sillSnow) {
    // snow on the sill: a drift on the sill in the room, and the outer sill's snow at the foot of the
    // glass; in the glass's own geometry (it sits 0.004 behind the frame), unlit, so white by day and night
    const { w: W, h: H } = dims
    pieces.push(
      { geometry: box(W + 0.03, 0.012, 0.045), color: '#ffffff', position: [0, -H / 2 + 0.006, 0.034] },
      { geometry: box(dims.glassW, 0.016, 0.003), color: '#ffffff', position: [0, -H / 2 + 0.008 + (H - dims.glassH) / 2, 0.002] },
    )
  }
  if (flakes) {
    for (const [u, v] of scatter(Math.round(18 * more), 11)) pieces.push({ geometry: disc(0.0034, 6), color: '#ffffff', position: at(u * 0.94 + 0.03, v * 0.86 + 0.07, 0.002), fall: true })
  }
  // blossom, leaves or snow falling past the glass, in front of the clouds
  if (season?.falling) pieces.push(...seasonPieces({ ...season, sun: false, fireflies: false }, at, more, flakes))
  if (view.sky === 'fog') {
    // milky bands over the pale glass
    for (const v of [0.3, 0.55, 0.8]) pieces.push({ geometry: plane(W, 0.022), color: view.night ? '#dcd8e2' : '#f7f5f9', position: at(0.5, v) })
  }
  return mergePainted(pieces, true)
}

function frameGeometry(view: WindowView, sillSnow = view.sky === 'snow', dims: WindowDims = WINDOW): THREE.BufferGeometry {
  const { w: W, h: H, glassW, glassH } = dims
  const bar = (W - glassW) / 2
  const d = 0.02
  const pieces: Piece[] = [
    // the cream-white wooden frame
    { geometry: box(W, bar, d), color: CREAM, position: [0, H / 2 - bar / 2, 0] },
    { geometry: box(W, bar, d), color: CREAM, position: [0, -H / 2 + bar / 2, 0] },
    { geometry: box(bar, glassH, d), color: CREAM, position: [-W / 2 + bar / 2, 0, 0] },
    { geometry: box(bar, glassH, d), color: CREAM, position: [W / 2 - bar / 2, 0, 0] },
    { geometry: box(0.01, glassH, d * 0.7), color: CREAM, position: [0, 0, 0] },
    // a narrow sill
    { geometry: box(W + 0.04, 0.014, 0.05), color: CREAM, position: [0, -H / 2 - 0.007, 0.015] },
    // the curtain rod
    { geometry: cyl(0.005, W + 0.1, 8), color: CREAM, position: [0, H / 2 + 0.018, 0.02], rotation: [0, 0, Math.PI / 2] },
  ]
  // the cross bar: one on the small window; on the tall one (tallWindow) a bar between every two panes
  if (!dims.panes) pieces.push({ geometry: box(glassW, 0.01, d * 0.7), color: CREAM, position: [0, 0.02, 0] })
  else for (let i = 1; i < dims.panes; i++) pieces.push({ geometry: box(glassW, 0.01, d * 0.7), color: CREAM, position: [0, -glassH / 2 + (glassH * i) / dims.panes, 0] })
  // lilac curtains, tied back at both sides; on a taller, wider window they grow with it (the small
  // window's sizes times its own)
  const sx = W / WINDOW.w
  const sy = H / WINDOW.h
  // how far the upper curtains reach over the frame
  const upTop = Math.min(0.015 * sy, dims.curtainTop ?? Infinity)
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.012 * sx)
    pieces.push(
      { geometry: box(0.05 * sx, upTop + 0.105 * sy, 0.012), color: LILAC, position: [x, H / 2 + (upTop - 0.105 * sy) / 2, 0.024] },
      { geometry: box(0.026 * sx, 0.05 * sy, 0.014), color: LILAC, position: [x + s * 0.008 * sx, H / 2 - 0.13 * sy, 0.024] },
      { geometry: box(0.046 * sx, 0.12 * sy, 0.012), color: LILAC, position: [x + s * 0.004 * sx, -H / 2 + 0.07 * sy, 0.024], rotation: [0, 0, s * 0.06] },
      { geometry: box(0.03 * sx, 0.008 * Math.min(sy, 2), 0.018), color: CREAM, position: [x + s * 0.008 * sx, H / 2 - 0.13 * sy, 0.026] },
    )
  }
  // the sill's snow is drawn with the glass (glassGeometry), which is never dimmed, so it stays white at night
  void sillSnow
  return mergePainted(pieces)
}

/** The glass's material: unlit (it shows a picture of the sky, it adds no light), rain falling on a computer. */
function useGlassMaterial(glassH: number = WINDOW.glassH) {
  return useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
    const time = { value: 0 }
    m.userData.time = time
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uFall = time
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 drop;\nuniform float uFall;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          if (drop.x > 0.5) {
            float h = ${glassH.toFixed(3)} * 0.86;
            float y = mod(drop.y + h * 0.5 - uFall, h) - h * 0.5;
            transformed.y += y - drop.y;
          }`,
        )
    }
    return m
  }, [glassH])
}

/**
 * The frame and curtains are drawn unlit in their own colours, so the warm room light can't turn
 * the lilac dusty rose or the cream tan (T-0144 review); in the evening they are dimmed with the
 * room instead, like everything else.
 */
export const windowTint = (night: boolean) => (night ? '#8f8a9c' : '#ffffff')

function WeatherWindow({
  view,
  still,
  night,
  snow,
  dims = WINDOW,
  stars,
  season,
}: {
  view: WindowView
  still: boolean
  night: boolean
  snow?: { sill: boolean; flakes: boolean }
  dims?: WindowDims
  stars?: readonly WindowStar[]
  /** the season outside (seasonLook.ts): blossom, sun, leaves or snow */
  season?: WindowSeason
}) {
  // the Christmas room's snow (D-0113 §3): on the sill always, falling flakes in grey weather
  const sill = snow?.sill ?? view.sky === 'snow'
  const flakes = snow?.flakes ?? view.sky === 'snow'
  const dimsKey = `${dims.w}|${dims.h}|${dims.panes ?? 0}|${dims.curtainTop ?? ''}`
  const starsKey = (stars ?? []).map((s) => (s.lit ? 1 : 0)).join('') + (stars?.length ? `|${stars[0].u.toFixed(3)}` : '')
  const frame = useMemo(() => frameGeometry(view, sill, dims), [view.sky, sill, dimsKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const seasonKey = season ? `${season.falling}|${season.sun}|${season.fireflies}|${season.colours.join()}` : ''
  const glass = useMemo(() => glassGeometry(view, flakes, sill, dims, stars, season), [view.sky, view.night, flakes, sill, dimsKey, starsKey, seasonKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => frame.dispose(), [frame])
  useEffect(() => () => glass.dispose(), [glass])
  const frameMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  frameMat.color.set(windowTint(night))
  const glassMat = useGlassMaterial(dims.glassH)
  useEffect(
    () => () => {
      frameMat.dispose()
      glassMat.dispose()
    },
    [frameMat, glassMat],
  )
  // rain runs and snow falls, slowly; on a phone and with reduced motion the glass is a still picture
  useFrame((_, dt) => {
    if (still || (view.sky !== 'rain' && !flakes && !season?.falling)) return
    glassMat.userData.time.value += Math.min(dt, 0.05) * (view.sky === 'rain' ? 0.05 : 0.018)
  })
  return (
    <group>
      <mesh geometry={glass} material={glassMat} position={[0, 0, -0.004]} />
      <mesh geometry={frame} material={frameMat} castShadow />
    </group>
  )
}

// ---------------------------------------------------------------------------
// The streak candle (T-0195): on the window's sill, lit while her reading streak runs
// ---------------------------------------------------------------------------

/** the candle's size on the sill: a short church candle on a little brass dish (live with PR 357) */
export const CANDLE = { r: 0.009, h: 0.034, dish: 0.016 }

function candleGeometry(): THREE.BufferGeometry {
  return mergePainted([
    { geometry: cyl(CANDLE.dish, 0.004, 14), color: '#c9a24a', position: [0, 0.002, 0] },
    { geometry: cyl(CANDLE.r, CANDLE.h, 12), color: '#f3ead7', position: [0, 0.004 + CANDLE.h / 2, 0] },
    { geometry: cyl(0.0012, 0.006, 5), color: '#3a2f28', position: [0, 0.004 + CANDLE.h + 0.003, 0] },
  ])
}

export function StreakCandle({ lit, night, still, onTap, lite }: { lit: boolean; night: boolean; still: boolean; onTap?: () => void; lite: boolean }) {
  const body = useMemo(candleGeometry, [])
  const flame = useMemo(() => {
    const g = new THREE.SphereGeometry(0.0045, 8, 6)
    g.scale(1, 1.9, 1)
    return g
  }, [])
  const glow = useMemo(() => disc(0.03, 16), [])
  const bodyMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  bodyMat.color.set(windowTint(night && !lit))
  const flameMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffcf6b', toneMapped: false }), [])
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }), [])
  useEffect(
    () => () => {
      for (const x of [body, flame, glow, bodyMat, flameMat, glowMat]) x.dispose()
    },
    [body, flame, glow, bodyMat, flameMat, glowMat],
  )
  const flameRef = useRef<THREE.Mesh>(null)
  // a slow, gentle flicker; on a phone and with reduced motion it stands still
  useFrame(({ clock }) => {
    if (still || !lit || !flameRef.current) return
    const t = clock.elapsedTime
    flameRef.current.scale.set(1, 1 + Math.sin(t * 5.3) * 0.08 + Math.sin(t * 8.1) * 0.05, 1)
  })
  const top = 0.004 + CANDLE.h
  return (
    <group
      onClick={
        onTap &&
        ((e: { stopPropagation: () => void; delta: number }) => {
          // a tap never starts a pan, and a drag is not a tap
          e.stopPropagation()
          if (e.delta < 5) onTap()
        })
      }
      onPointerOver={() => {
        if (onTap && !lite) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
    >
      <mesh geometry={body} material={bodyMat} />
      {lit && (
        <>
          <mesh ref={flameRef} geometry={flame} material={flameMat} position={[0, top + 0.011, 0]} />
          <mesh geometry={glow} material={glowMat} position={[0, top + 0.01, -0.012]} />
        </>
      )}
      {/* a slightly bigger invisible box, so a finger finds it on a phone */}
      <mesh position={[0, top / 2 + 0.008, 0]} visible={false}>
        <boxGeometry args={[0.04, top + 0.03, 0.03]} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// The mug
// ---------------------------------------------------------------------------

/** How solid the steam is: soft, but seen against a cream spine at 21:00. */
export const STEAM_OPACITY = 0.8

const DRINK: Record<Drink, string> = { tea: '#9a5b2e', chocolate: '#4a2a1a' }

function mugGeometry(colour: string, drink: Drink): THREE.BufferGeometry {
  const { radius: r, height: h } = MUG
  const pieces: Piece[] = [
    // an open cup (drawn from both sides, so the inside shows) with a bottom
    { geometry: cyl(r, h, 16, true), color: colour, position: [0, h / 2, 0] },
    { geometry: disc(r, 16), color: colour, position: [0, 0.001, 0], rotation: [-Math.PI / 2, 0, 0] },
    { geometry: disc(r * 0.94, 16), color: DRINK[drink], position: [0, h - 0.008, 0], rotation: [-Math.PI / 2, 0, 0] },
    // the handle, to the side
    { geometry: new THREE.TorusGeometry(0.014, 0.0045, 6, 12, Math.PI), color: colour, position: [r, h / 2, 0], rotation: [0, 0, -Math.PI / 2] },
    // a small white heart on the side facing her
    { geometry: disc(0.0058, 10), color: '#ffffff', position: [-0.0042, h * 0.56, r + 0.0008] },
    { geometry: disc(0.0058, 10), color: '#ffffff', position: [0.0042, h * 0.56, r + 0.0008] },
    // and its point: a triangle pointing down
    { geometry: new THREE.CircleGeometry(0.0098, 3, -Math.PI / 2), color: '#ffffff', position: [0, h * 0.56 - 0.0026, r + 0.0009] },
  ]
  // hot chocolate gets one tiny pink marshmallow
  if (drink === 'chocolate') pieces.push({ geometry: box(0.008, 0.006, 0.008), color: '#f6c1d1', position: [0.008, h - 0.006, -0.004], rotation: [0, 0.5, 0] })
  return mergePainted(pieces)
}

/** The mug's steam, rising from `base` (the cup's rim); the cosy floor's tea reuses it (T-0239). */
export function steamGeometry(base: number = MUG.height): THREE.BufferGeometry {
  const pieces: Piece[] = []
  for (const [x, phase] of [
    [-0.01, 0],
    [0.004, 1.7],
    [0.014, 3.1],
  ] as const) {
    for (let i = 0; i < 5; i++) {
      const y = base + 0.014 + i * 0.015
      pieces.push({ geometry: ball(0.0075 - i * 0.0009, 8), color: '#ffffff', position: [x + Math.sin(phase + i * 1.2) * 0.006, y, 0.004], scale: [1, 1.5, 0.7] })
    }
  }
  return mergePainted(pieces)
}

function Mug({ colour, drink, steam, still }: { colour: string; drink: Drink; steam: boolean; still: boolean }) {
  const g = useMemo(() => mugGeometry(colour, drink), [colour, drink])
  useEffect(() => () => g.dispose(), [g])
  const s = useMemo(() => steamGeometry(), [])
  useEffect(() => () => s.dispose(), [s])
  const m = useMemo(
    () => ({
      mug: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }),
      // unlit and fairly full, so the wisps read even against a cream spine at night (T-0144 review)
      steam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: STEAM_OPACITY, depthWrite: false, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const wisps = useRef<THREE.Mesh>(null)
  // steam drifts up and sways on a computer; on a phone it is still
  useFrame(({ clock }) => {
    const w = wisps.current
    if (!w || still) return
    const t = clock.elapsedTime
    w.position.y = (t * 0.01) % 0.012
    w.position.x = Math.sin(t * 0.9) * 0.002
    m.steam.opacity = STEAM_OPACITY - 0.1 + 0.1 * Math.sin(t * 1.3)
  })
  return (
    <group>
      {/* scenery: no name, and a tap goes through to the book behind it */}
      <mesh geometry={g} material={m.mug} castShadow raycast={() => null} />
      {steam && <mesh ref={wisps} geometry={s} material={m.steam} raycast={() => null} />}
    </group>
  )
}

// ---------------------------------------------------------------------------
// The fireplace
// ---------------------------------------------------------------------------

/** The mantel in her chosen wood (the 🎨 swatches' colours). */
const WOOD_COLOUR: Record<Wood, string> = { walnut: '#6b4630', honey: '#bda283', whitewash: '#e6e0d6', ebony: '#2a211c', cherry: '#8a4a32' }

/**
 * The computer's fireplace, let into the wall (D-0166): a flat face, a mantel to stand things on, and the
 * fire behind the wall's front, in the hole roomWallGeometry leaves. From its middle on the floor, z 0 at the wall.
 */
export function wallFireplaceGeometry(wood: Wood): THREE.BufferGeometry {
  const { w, h, face, openW, openH, deep, mantel, hearth } = WALL_FIRE
  const stone = '#efe6dc'
  const soot = '#231a16'
  const jamb = (w - openW) / 2
  const d = face + 0.01
  const z = face / 2 - 0.005
  return mergePainted([
    ...[-1, 1].map((s): Piece => ({ geometry: box(jamb, h, d), color: stone, position: [s * (w / 2 - jamb / 2), h / 2, z] })),
    { geometry: box(openW, h - openH, d), color: stone, position: [0, openH + (h - openH) / 2, z] },
    // the firebox behind the wall
    { geometry: box(openW + 0.02, openH + 0.01, 0.01), color: soot, position: [0, openH / 2, -deep] },
    ...[-1, 1].map((s): Piece => ({ geometry: box(0.01, openH + 0.01, deep), color: '#3a2c25', position: [s * (openW / 2 + 0.005), openH / 2, -deep / 2] })),
    { geometry: box(openW + 0.02, 0.01, deep), color: soot, position: [0, openH + 0.005, -deep / 2] },
    { geometry: box(openW, 0.01, deep + face), color: '#2d221d', position: [0, 0.005, (face - deep) / 2] },
    // the hearthstone, the mantel and its two brackets
    { geometry: box(hearth.w, 0.02, hearth.out), color: '#e2d6c8', position: [0, 0.01, face + hearth.out / 2] },
    { geometry: box(mantel.w, mantel.h, mantel.out), color: WOOD_COLOUR[wood], position: [0, h + mantel.h / 2, mantel.out / 2] },
    ...[-1, 1].map((s): Piece => ({ geometry: box(0.025, 0.06, 0.07), color: WOOD_COLOUR[wood], position: [s * (w / 2 - 0.03), h - 0.03, 0.05] })),
    { geometry: cyl(0.02, openW * 0.8, 8), color: '#6b4630', position: [0, 0.03, -0.055], rotation: [0, 0.15, Math.PI / 2] },
    { geometry: cyl(0.017, openW * 0.7, 8), color: '#5a3a26', position: [0.01, 0.062, -0.07], rotation: [0, -0.3, Math.PI / 2] },
  ])
}

const FIRE = { w: 0.48, h: 0.5, d: 0.16, openW: 0.24, openH: 0.24 }

function fireplaceGeometry(wood: Wood): THREE.BufferGeometry {
  const { w, h, d, openW, openH } = FIRE
  const stone = '#efe6dc'
  const jamb = (w - openW) / 2
  return mergePainted([
    // pale cream stone round a dark opening
    { geometry: box(jamb, h, d), color: stone, position: [-w / 2 + jamb / 2, h / 2, 0] },
    { geometry: box(jamb, h, d), color: stone, position: [w / 2 - jamb / 2, h / 2, 0] },
    { geometry: box(openW, h - openH, d), color: stone, position: [0, openH + (h - openH) / 2, 0] },
    { geometry: box(openW, openH, 0.01), color: '#231a16', position: [0, openH / 2, -d / 2 + 0.01] },
    { geometry: box(openW, 0.01, d), color: '#2d221d', position: [0, 0.005, 0] },
    // a low hearth in front
    { geometry: box(w + 0.06, 0.02, 0.08), color: '#e2d6c8', position: [0, 0.01, d / 2 + 0.04] },
    // the wooden mantel
    { geometry: box(w + 0.06, 0.03, d + 0.05), color: WOOD_COLOUR[wood], position: [0, h + 0.015, 0.02] },
    // logs
    { geometry: cyl(0.022, openW * 0.8, 8), color: '#6b4630', position: [0, 0.03, 0.01], rotation: [0, 0.15, Math.PI / 2] },
    { geometry: cyl(0.019, openW * 0.7, 8), color: '#5a3a26', position: [0.01, 0.065, -0.01], rotation: [0, -0.3, Math.PI / 2] },
  ])
}

function flameGeometry(): THREE.BufferGeometry {
  const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 7)
  return mergePainted([
    { geometry: cone(0.035, 0.12), color: '#ff8a2a', position: [-0.03, 0.12, 0] },
    { geometry: cone(0.04, 0.15), color: '#ffa53a', position: [0.01, 0.135, 0.005] },
    { geometry: cone(0.03, 0.1), color: '#ff7a24', position: [0.05, 0.11, -0.005] },
    { geometry: cone(0.02, 0.08), color: '#ffd36a', position: [-0.005, 0.11, 0.02] },
    { geometry: cone(0.016, 0.06), color: '#ffe08a', position: [0.03, 0.1, 0.02] },
  ])
}

function Fireplace({ wood, lit, still, light, inWall }: { wood: Wood; lit: boolean; still: boolean; light: boolean; inWall: boolean }) {
  const g = useMemo(() => (inWall ? wallFireplaceGeometry(wood) : fireplaceGeometry(wood)), [wood, inWall])
  useEffect(() => () => g.dispose(), [g])
  const f = useMemo(flameGeometry, [])
  useEffect(() => () => f.dispose(), [f])
  const m = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
      // the flames glow by themselves: no light needed to see them
      flame: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const flames = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.PointLight>(null)
  // the fire flickers on a computer; on a phone it is a still glowing fire
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    const k = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 15.7)
    if (flames.current) flames.current.scale.y = k
    if (glow.current) glow.current.intensity = 0.5 * k
  })
  return (
    <group>
      <mesh geometry={g} material={m.stone} castShadow receiveShadow />
      {lit && <mesh ref={flames} geometry={f} material={m.flame} position={[0, 0, inWall ? -0.06 : 0]} scale={[inWall ? 0.83 : 1, 1, 1]} />}
      {/* one small warm light on a computer; never on a phone (D-0111 §5) */}
      {lit && light && <pointLight ref={glow} position={[0, 0.16, inWall ? 0.265 : 0.18]} intensity={0.5} distance={1.6} decay={2} color="#ffb070" />}
    </group>
  )
}

// ---------------------------------------------------------------------------

/**
 * The four pieces, placed from the bookcase so none covers a book: the window above the case
 * right of the middle, the frames left of the case above the reading corner (one above the case
 * on an upright phone), the mug at its spot, and the fireplace on the floor right of the case.
 */
export function CosyExtras({
  room,
  caseWidth,
  caseHeight,
  view,
  night,
  fire,
  mug,
  mugAt,
  gallery,
  portrait,
  builtIn,
  lite,
  still,
  corner,
  snow,
  stars,
  season,
  candle,
}: {
  /** the streak candle on the window's sill (T-0195): lit while her streak runs; a tap says the number */
  candle?: { lit: boolean; onTap: () => void } | null
  /** the season outside the window (Hanna, 5 December 2026): blossom, summer sun, leaves or snow */
  season?: WindowSeason
  /** the Christmas room's window snow (T-0146) */
  snow?: { sill: boolean; flakes: boolean }
  /** her star sky (TODO LIST parts 12–13): tonight's season's stars, seen through the window at night */
  stars?: readonly WindowStar[]
  room: Room
  caseWidth: number
  caseHeight: number
  view: WindowView
  /** the room's own evening (Day & night), for dimming the window's frame and curtains */
  night: boolean
  fire: boolean
  mug: { drink: Drink; steam: boolean }
  mugAt: MugSpot | null
  /** the gallery wall (T-0239): her best-rated covers, her dog's felt colours (null: not met yet), what a tap opens */
  gallery: { covers: readonly Book[]; dog: readonly [string, string, string] | null; onOpen: ((id: string) => void) | null; dartsNoFire: boolean }
  portrait: boolean
  /** the computer's built-in case, with its higher crown (D-0161) */
  builtIn: boolean
  /** a phone: no light is ever added */
  lite: boolean
  /** a phone or reduced motion: nothing moves */
  still: boolean
  /** the reading corner shows (not on an upright phone) */
  corner: boolean
}) {
  const side = caseWidth / 2
  const top = caseHeight + crownHeight(builtIn) + WINDOW.sillGap
  const aboveX = Math.min(side * 0.5, side - WINDOW.w / 2 - 0.05)
  // the window above the reading corner while it is in view (Hanna, 29 November)
  const besideCase = builtIn || (corner && room.readingCorner)
  const WALL_Z = wallFront(builtIn)
  const win = weatherWindowSpot(caseWidth, caseHeight, besideCase, builtIn)
  // beside the computer's case it is a tall window that grows with the shelf (Hanna, 2 December, D-0134)
  const winDims: WindowDims = besideCase ? { ...tallWindow(caseHeight + crownHeight(builtIn)), ...(builtIn ? { curtainTop: 0.045 } : {}) } : WINDOW
  const galleryAt = gallerySpot(caseWidth, caseHeight, { dartsNoFire: gallery.dartsNoFire, windowBesideCase: besideCase && room.weatherWindow, builtIn })
  // with no current book the mug stands at the end of the top shelf's free space: the armchair
  // whose arm it stood on went (Hanna, 30 November)
  const mugPos: V3 | null = mugAt ? [mugAt.x, mugAt.y, mugAt.z] : null
  return (
    <>
      {room.weatherWindow && (
        <group position={[win.x, win.sill + winDims.h / 2, WALL_Z + 0.012]}>
          <WeatherWindow view={view} still={still} night={night} snow={snow} dims={winDims} stars={stars} season={season} />
          {candle && (
            // on the sill's right-hand end, in front of the frame
            <group position={[winDims.w / 2 - 0.03, -winDims.h / 2, 0.026]}>
              <StreakCandle lit={candle.lit} night={night} still={still} onTap={candle.onTap} lite={lite} />
            </group>
          )}
        </group>
      )}
      {room.frames && (
        // the gallery wall (T-0239): two frames above the case left of the middle on an upright
        // phone, where the single frame hung; five right of the case on a computer
        <group position={portrait ? [-aboveX, top + WINDOW.h / 2, WALL_Z + 0.008] : [galleryAt[0], galleryAt[1], WALL_Z + 0.008]}>
          <GalleryWall covers={gallery.covers} dog={gallery.dog} wallpaper={room.wallpaper} portrait={portrait} onOpen={gallery.onOpen} lite={lite} />
        </group>
      )}
      {room.mug && mugPos && (
        <group position={mugPos}>
          <Mug colour={MUG_COLOURS[room.mugColour].hex} drink={mug.drink} steam={mug.steam} still={still} />
        </group>
      )}
      {/* not in frame on an upright phone (like the reading corner): its glow shows instead */}
      {room.fireplace && !portrait && (
        <group position={builtIn ? [side + WALL_FIRE.x, 0, WALL_Z] : [side + 0.1 + FIRE.w / 2, 0, CASE_BACK + FIRE.d / 2 + 0.005]}>
          <Fireplace inWall={builtIn} wood={room.wood} lit={fire} still={still} light={!lite} />
        </group>
      )}
    </>
  )
}
