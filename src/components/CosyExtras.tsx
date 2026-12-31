import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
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
import type { DayPart } from '#/lib/roomMoment'
import { mixHex } from '#/lib/mixHex'
import { GalleryWall } from './GalleryWall'
import { BRASS, ball, cushion, cyl, disc, heart, mergePainted, moulding, rod, sheet, softBox, tube, turned } from './soft'
import type { Piece, V3 } from './soft'
import { mergeWooden, woodenMaterial } from './woodPaint'
import { TAP_SECONDS, flareAt, sparkAt, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

export { mergePainted }
export type { Piece }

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

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h)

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

const CREAM = '#f6f0e5'
/** the curtains: lilac, a deeper lilac in their folds, and their cream ties */
const CURTAIN = { colour: '#d3c1ef', deep: '#9f86cc', tie: '#f3e6cd' }

/** A clear sky by the hour, from its top down, and the two hills under it (D-0168). */
const CLEAR_SKY: Record<DayPart, { sky: [string, string, string]; hills: [string, string] }> = {
  morning: { sky: ['#8fc0e8', '#d5e6ee', '#fde3cf'], hills: ['#c9c89a', '#a9ad68'] },
  afternoon: { sky: ['#8fb3dc', '#f3d9b4', '#ffc27c'], hills: ['#d3b069', '#b08d46'] },
  evening: { sky: ['#1c235f', '#3b3b86', '#7d5796'], hills: ['#38407f', '#252c66'] },
  night: { sky: ['#090f38', '#141c58', '#2b3a86'], hills: ['#1b2560', '#121a49'] },
}

/** The glass's colours by weather, day and night (T-0144 Design): the sky from its top down, and the hills. */
function skyColours(view: WindowView, part: DayPart): { sky: string[]; hills: string[] } {
  const { sky, night } = view
  if (sky === 'clear') return CLEAR_SKY[part]
  const [top, bottom] =
    sky === 'cloudy' ? (night ? ['#3a3550', '#45405c'] : ['#d9d4e3', '#e6e2ee'])
    : sky === 'rain' ? (night ? ['#2e3346', '#3b4256'] : ['#a9b4c6', '#bcc5d4'])
    : sky === 'snow' ? (night ? ['#323648', '#3d4256'] : ['#e6e9f0', '#f1f3f7'])
    : night ? ['#cfcbd6', '#d8d4de'] : ['#e9e6ee', '#f1eef4']
  // the hills lose their colour in the weather, and lie white in the snow
  const hills = CLEAR_SKY[night ? 'night' : 'morning'].hills.map((h, i) => (sky === 'snow' ? (night ? ['#4a5068', '#5a607a'] : ['#dfe4ee', '#ffffff'])[i] : mixHex(h, bottom, sky === 'fog' ? 0.75 : 0.5)))
  return { sky: [top, mixHex(top, bottom, 0.5), bottom], hills }
}

/** a hill at the foot of the glass: `height` by the share across it */
const hill = (w: number, h: number, height: (u: number) => number, z: number) => sheet(14, 1, (u, v) => [(u - 0.5) * w, -h / 2 + v * height(u - 0.5), z])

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

export function glassGeometry(
  view: WindowView,
  flakes = view.sky === 'snow',
  sillSnow = view.sky === 'snow',
  dims: WindowDims = WINDOW,
  stars?: readonly WindowStar[],
  season?: WindowSeason,
  hour?: DayPart,
  /** 0 by day to 1 at sunset: the sky takes the evening's colours, the sun sinks and moon and stars come (T-0286) */
  dusk = 0,
  /** how much of the evening's sky is the quiet night's, 0 to 1 */
  quiet = hour === 'night' ? 1 : 0,
): THREE.BufferGeometry {
  const part = view.night ? 'evening' : hour === 'afternoon' ? 'afternoon' : 'morning'
  const { glassW: W, glassH: H } = dims
  // a taller window gets as many drops and flakes for its size as the small one
  const more = Math.min(6, Math.max(1, (W * H) / (WINDOW.glassW * WINDOW.glassH)))
  const near = skyColours(view, part)
  const [evening, night] = [skyColours({ ...view, night: true }, 'evening'), skyColours({ ...view, night: true }, 'night')]
  const late = { sky: evening.sky.map((c, i) => mixHex(c, night.sky[i], quiet)), hills: evening.hills.map((c, i) => mixHex(c, night.hills[i], quiet)) }
  const there = view.night ? 1 : dusk
  const [sky, hills] = [near.sky.map((c, i) => mixHex(c, late.sky[i], there)), near.hills.map((c, i) => mixHex(c, late.hills[i], there))]
  // what belongs to the day fades into the sky with it, and moon and stars come out of it in the second half
  const fade = (c: string) => (view.night ? c : mixHex(c, sky[1], Math.min(1, dusk * 1.5)))
  const dawns = !view.night && dusk > 0.5
  const come = (c: string) => (view.night ? c : mixHex(mixHex(sky[0], sky[1], 0.35), c, dusk * 2 - 1))
  const [top, middle, bottom] = sky.map((c) => new THREE.Color(c))
  const hh = Math.min(0.2 * H, 0.075)
  const pieces: Piece[] = [
    // the sky, softly from one colour to the next, and two hills
    { geometry: sheet(1, 8, (u, v) => [(u - 0.5) * W, (v - 0.5) * H, 0]), color: sky[0], shade: (c, _x, y) => (y > 0 ? c.lerpColors(middle, top, (y / H) * 2) : c.lerpColors(bottom, middle, (y / H) * 2 + 1)) },
    { geometry: hill(W, H, (u) => hh * (1 + 0.35 * Math.cos(u * 5 + 1.6)), 0.0004), color: hills[0] },
    { geometry: hill(W, H, (u) => hh * (0.55 - 0.3 * Math.sin(u * 5 + 0.4)), 0.0006), color: hills[1] },
  ]
  const at = (u: number, v: number, z = 0.001): V3 => [(u - 0.5) * W * 0.9, (v - 0.5) * H * 0.9, z]
  // the season's sun and fireflies, behind the clouds (drawn first)
  if (season) pieces.push(...seasonPieces({ ...season, falling: null }, at).map((p) => ({ ...p, color: fade(p.color) })))
  if (view.sky === 'clear' && !view.night && !season?.sun) {
    // the sun with its soft ring, lower and golden in the afternoon, and two small clouds
    const low = part === 'afternoon'
    const y = (low ? 0.4 : 0.66) * (1 - dusk) - 0.02 * dusk
    pieces.push({ geometry: disc(0.026, 20), color: fade(low ? '#ffe0a0' : '#fff1cf'), position: at(0.74, y, 0.0002) }, { geometry: disc(0.018, 20), color: fade(low ? '#fff3cf' : '#fffbe9'), position: at(0.74, y, 0.0003) })
    for (const [u, v, s] of [[0.3, 0.86, 1], [0.7, 0.9, 0.7]] as const)
      for (const [dx, dy, r] of [[-0.022, 0, 0.011], [-0.006, 0.006, 0.016], [0.012, 0.003, 0.013], [0.026, -0.001, 0.009]] as const) {
        const [cx, cy, cz] = at(u, v, 0.0008)
        pieces.push({ geometry: disc(r * s, 12), color: fade(low ? '#fff0dc' : '#ffffff'), position: [cx + dx * s, cy + dy * s, cz], scale: [1.15, 0.8, 1] })
      }
  }
  // her own star sky on a clear or cloudy night, behind the clouds (drawn first)
  const ownSky = (view.night || dawns) && !!stars?.length && (view.sky === 'clear' || view.sky === 'cloudy')
  if (ownSky) pieces.push(...windowStarPieces(stars!, at).map((p) => ({ ...p, color: come(p.color) })))
  if ((view.night || dawns) && view.sky === 'clear') {
    // a few small stars (her own star sky instead, once she has one) and a thin crescent moon
    if (!ownSky) for (const [u, v] of scatter(9, 3)) pieces.push({ geometry: disc(0.0028, 5), color: come('#ffffff'), position: at(u * 0.9 + 0.05, 0.35 + v * 0.6) })
    pieces.push({ geometry: disc(0.016, 20), color: come('#fbf3d5'), position: at(0.24, 0.82) })
    pieces.push({ geometry: disc(0.014, 20), color: mixHex(sky[0], sky[1], 0.3), position: at(0.27, 0.835, 0.0015) })
  }
  if (view.sky === 'cloudy' || view.sky === 'rain' || view.sky === 'snow') {
    const cloud = view.night ? '#5d5872' : mixHex(view.sky === 'cloudy' ? '#ffffff' : '#d7dce6', '#5d5872', dusk)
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
    const drop = view.night ? '#8b97b3' : mixHex('#eef3fa', '#8b97b3', dusk)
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
    for (const v of [0.3, 0.55, 0.8]) pieces.push({ geometry: plane(W, 0.022), color: view.night ? '#dcd8e2' : mixHex('#f7f5f9', '#dcd8e2', dusk), position: at(0.5, v) })
  }
  return mergePainted(pieces, true)
}

/**
 * The frame, the brass rod and the folded curtains, tied back at both sides. Drawn unlit, so its light
 * and shade are painted. On a taller, wider window the curtains grow with it.
 */
export function frameGeometry(dims: WindowDims = WINDOW): THREE.BufferGeometry {
  const { w: W, h: H, glassW, glassH } = dims
  // the small window is the phone's: fewer corners there, it is always in view
  const small = H < 0.4
  const bar = (W - glassW) / 2
  const edge = new THREE.Color(CREAM).multiplyScalar(0.8)
  const pieces: Piece[] = [
    { geometry: moulding(W, H, [[0, -0.01], [0, 0.006], [0.004, 0.01], [bar - 0.005, 0.01], [bar - 0.001, 0.006], [bar, -0.004]], 0.006), color: CREAM, shade: (c, x, y, z) => (z < 0.008 && Math.max(Math.abs(x) - glassW / 2, Math.abs(y) - glassH / 2) < 0.002 ? edge : z < 0.008 ? 0.88 : c) },
    { geometry: rod(0.0045, glassH, small ? 4 : 6), color: CREAM, rotation: [0, 0, Math.PI / 2], shade: (_c, _x, y) => (y < -0.001 ? 0.86 : 1) },
    // the sill, its front edge a little darker than its top, and a board under it
    { geometry: softBox(W + 0.05, 0.014, 0.052, 0.005), color: CREAM, position: [0, -H / 2 - 0.007, 0.016], shade: (_c, _x, _y, _z, ny) => (ny > 0.5 ? 1.02 : ny < -0.5 ? 0.78 : 0.95) },
    { geometry: softBox(W + 0.02, 0.012, 0.02, 0.004), color: CREAM, position: [0, -H / 2 - 0.02, 0.004], shade: () => 0.86 },
  ]
  // the cross bar: one on the small window; on the tall one (tallWindow) a bar between every two panes
  const bars = dims.panes ? Array.from({ length: dims.panes - 1 }, (_, i) => -glassH / 2 + (glassH * (i + 1)) / dims.panes!) : [0.02]
  for (const y of bars) pieces.push({ geometry: rod(0.0045, glassW, small ? 4 : 6), color: CREAM, position: [0, y, 0], shade: (_c, _x, py) => (py < -0.001 ? 0.84 : 1) })
  const sx = W / WINDOW.w
  // the rod with a knob at each end; its middle at most this far over the frame, the knobs a finger above it
  const rodY = H / 2 + Math.min(0.022, (dims.curtainTop ?? Infinity) - 0.012)
  const half = W / 2 + 0.05 * sx - 0.004
  const brassLight = (c: THREE.Color, y: number, r: number) => c.lerpColors(ROD_DARK, ROD_LIGHT, Math.min(1, Math.max(0, 0.5 + (y / r) * 0.55)))
  pieces.push({ geometry: rod(0.0048, half * 2, small ? 6 : 8), color: BRASS, position: [0, rodY, 0.03], shade: (c, _x, y) => brassLight(c, y, 0.0048) })
  for (const s of [-1, 1]) pieces.push({ geometry: ball(0.0092, small ? 7 : 10, small ? 5 : 8), color: BRASS, position: [s * half, rodY, 0.03], shade: (c, _x, y) => brassLight(c, y, 0.0092) })
  const top = rodY - 0.003
  const long = top + H / 2 + (small ? 0.012 : 0.05)
  const tie = top - long * (small ? 0.6 : 0.62)
  const wide = (small ? 0.056 : 0.07) * Math.min(sx, 1.25)
  const folds = 4.5
  const deep = new THREE.Color(CURTAIN.deep)
  const curtains: Piece[] = []
  for (const s of [-1, 1]) {
    const outer = s * (W / 2 + wide * 0.62)
    const waist = (y: number) => 1 - 0.6 * Math.exp(-(((y - tie) / (long * 0.42)) ** 2) * 4)
    curtains.push({
      geometry: sheet(small ? 18 : 27, small ? 5 : 12, (u, v) => {
        const y = top - long * (1 - v)
        const k = waist(y)
        const across = s > 0 ? 1 - u : u
        const wave = Math.sin(across * 2 * Math.PI * folds + (1 - v) * 0.6)
        return [outer - s * across * wide * 1.25 * k, y, 0.03 + wave * 0.0075 * (1 - 0.45 * v) * Math.min(1, 0.45 + k * 0.6)]
      }),
      color: CURTAIN.colour,
      // deeper in the folds and round the tie
      shade: (c, _x, y, z) => c.lerp(deep, Math.min(0.85, Math.max(0, 0.36 - ((z - 0.03) / 0.0075) * 0.42 + 0.22 * Math.exp(-(((y - tie) / long) ** 2) * 160)))).multiplyScalar(1 - (0.06 * (top - y)) / long),
    })
    curtains.push({ geometry: new THREE.TorusGeometry(wide * 0.27, 0.0042, small ? 3 : 5, small ? 8 : 12), color: CURTAIN.tie, position: [outer - s * wide * 0.27, tie, 0.031], rotation: [Math.PI / 2, 0, s * -0.1], scale: [1, 0.55, 1] })
  }
  // the curtains come last, so a tap can swing them (swingCurtains)
  const parts = [mergePainted(pieces), mergePainted(curtains)]
  const g = mergeGeometries(parts, false)
  g.userData.curtains = { from: parts[0].getAttribute('position').count, top, long } satisfies Curtains
  parts.forEach((p) => p.dispose())
  return g
}

/** Which corners of the window's mesh are the curtains, the height they hang from and how long they are. */
interface Curtains {
  from: number
  top: number
  long: number
}

/** The curtains swung out by `k` (-1 to 1; 0: hanging still, exactly `rest`): more the lower they come. */
export function swingCurtains(g: THREE.BufferGeometry, rest: ArrayLike<number>, k: number) {
  const { from, top, long } = g.userData.curtains as Curtains
  const p = g.getAttribute('position')
  for (let i = from; i < p.count; i++) {
    const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]]
    const h = Math.max(0, (top - y) / long) ** 1.4 * long
    p.setXYZ(i, x + k * 0.085 * h, y + Math.abs(k) * 0.02 * h, z + Math.abs(k) * 0.05 * h)
  }
  p.needsUpdate = true
}
const ROD_DARK = new THREE.Color('#8a6030')
const ROD_LIGHT = new THREE.Color('#f3d9a0')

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
 * the lilac dusty rose or the cream tan (T-0144 review); `tint` (roomMoment's looks) dims them in the
 * evening with the room instead, like everything else.
 */
function WeatherWindow({
  view,
  still,
  tint,
  hour,
  dusk,
  quiet,
  snow,
  dims = WINDOW,
  stars,
  season,
}: {
  view: WindowView
  still: boolean
  tint: string
  /** the part of the day, for a clear sky's colours */
  hour: DayPart
  /** how far the evening has come (roomMoment's lamps) */
  dusk: number
  /** how much of the evening is the quiet night, 0 to 1 */
  quiet: number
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
  const frame = useMemo(() => frameGeometry(dims), [dimsKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const seasonKey = season ? `${season.falling}|${season.sun}|${season.fireflies}|${season.colours.join()}` : ''
  const glass = useMemo(() => glassGeometry(view, flakes, sill, dims, stars, season, hour, dusk, quiet), [view.sky, view.night, hour, dusk, quiet, flakes, sill, dimsKey, starsKey, seasonKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => frame.dispose(), [frame])
  useEffect(() => () => glass.dispose(), [glass])
  const frameMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  frameMat.color.set(tint)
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
  // a tap: the curtains swing out and back (T-0287)
  const all = useRef<THREE.Group>(null)
  const hanging = useMemo(() => Float32Array.from(frame.getAttribute('position').array), [frame])
  useRoomTap('curtain', { object: all, seconds: TAP_SECONDS.curtain, move: (k) => swingCurtains(frame, hanging, swayAt(k)) })
  return (
    <group ref={all}>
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
    { geometry: turned([[0.009, 0], [CANDLE.dish, 0.003], [CANDLE.dish, 0.0045], [0.011, 0.003]], 14), color: '#c9a24a' },
    { geometry: turned([[CANDLE.r, 0.003], [CANDLE.r, 0.002 + CANDLE.h], [CANDLE.r - 0.0015, 0.004 + CANDLE.h], [0.0001, 0.002 + CANDLE.h]], 12), color: '#f3ead7', shade: (_c, x) => 0.94 + x * 7 },
    { geometry: cyl(0.0012, 0.0012, 0.006, 5), color: '#3a2f28', position: [0, 0.004 + CANDLE.h + 0.003, 0] },
  ])
}

export function StreakCandle({ lit, tint, still, onTap, lite }: { lit: boolean; tint: string; still: boolean; onTap?: () => void; lite: boolean }) {
  const body = useMemo(candleGeometry, [])
  const flame = useMemo(() => {
    const g = new THREE.SphereGeometry(0.0045, 8, 6)
    g.scale(1, 1.9, 1)
    return g
  }, [])
  const glow = useMemo(() => disc(0.03, 16), [])
  const bodyMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  bodyMat.color.set(lit ? '#ffffff' : tint)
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
export const STEAM_OPACITY = 0.7

const DRINK: Record<Drink, string> = { tea: '#9a5b2e', chocolate: '#4a2a1a' }

function mugGeometry(colour: string, drink: Drink): THREE.BufferGeometry {
  const { radius: r, height: h } = MUG
  const pieces: Piece[] = [
    // a round cup with a rolled lip, its inside down to the drink
    { geometry: turned([[0.0001, 0], [r - 0.006, 0], [r - 0.001, 0.003], [r, 0.009], [r, h - 0.003], [r - 0.0015, h], [r - 0.004, h - 0.001], [r - 0.0045, h - 0.01]], 26), color: colour, shade: (_c, _x, y) => 0.92 + 1.6 * y },
    { geometry: disc(r - 0.004, 20), color: DRINK[drink], position: [0, h - 0.008, 0], rotation: [-Math.PI / 2, 0, 0] },
    // the handle, to the side
    { geometry: tube([[r - 0.001, h * 0.8, 0], [r + 0.014, h * 0.78, 0], [r + 0.019, h * 0.5, 0], [r + 0.012, h * 0.24, 0], [r - 0.001, h * 0.2, 0]], 0.0042, 12, 7), color: colour },
    // a small white heart on the side facing her
    { geometry: heart(0.019, r + 0.0009), color: '#fffaf4', position: [0, h * 0.55, 0] },
  ]
  // hot chocolate gets one tiny pink marshmallow
  if (drink === 'chocolate') pieces.push({ geometry: cushion(0.01, 0.007, 0.01, 10, 6), color: '#f6c1d1', position: [0.008, h - 0.006, -0.004], rotation: [0, 0.5, 0] })
  return mergePainted(pieces)
}

/** The mug's steam, rising from `base` (the cup's rim); the cosy floor's tea reuses it (T-0239). */
export function steamGeometry(base: number = MUG.height): THREE.BufferGeometry {
  // three wisps: thin round ribbons that sway more the higher they come
  return mergePainted(
    ([[-0.009, 0, 0.062], [0.003, 1.7, 0.078], [0.013, 3.1, 0.055]] as const).map(([x, phase, tall]) => ({
      geometry: sheet(6, 12, (u, v) => {
        const a = u * 2 * Math.PI
        const r = 0.0058 * Math.sin(Math.PI * Math.min(0.999, v * 0.93 + 0.05)) ** 0.8
        return [x + Math.sin(phase + v * 7) * 0.006 * v + Math.sin(a) * r, base + 0.004 + v * tall, 0.004 + Math.cos(a) * r * 0.5]
      }),
      color: '#fffaf2',
    })),
  )
}

function Mug({ colour, drink, steam, still }: { colour: string; drink: Drink; steam: number; still: boolean }) {
  const g = useMemo(() => mugGeometry(colour, drink), [colour, drink])
  useEffect(() => () => g.dispose(), [g])
  const s = useMemo(() => steamGeometry(), [])
  useEffect(() => () => s.dispose(), [s])
  const m = useMemo(
    () => ({
      mug: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }),
      // unlit and fairly full, so the wisps read even against a cream spine at night (T-0144 review)
      steam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: STEAM_OPACITY, depthWrite: false, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const wisps = useRef<THREE.Mesh>(null)
  // a tap: a puff of steam, also from a cup that has gone cold (T-0287)
  const all = useRef<THREE.Group>(null)
  const puff = useRef(0)
  const rise = (k: number) => {
    const w = wisps.current
    puff.current = flareAt(k)
    if (!w) return
    w.visible = steam > 0 || puff.current > 0
    w.scale.set(1 + 0.9 * puff.current, 1 + 0.8 * puff.current, 1)
    // it grows from the rim, not from the cup's foot
    w.position.y = -0.8 * puff.current * MUG.height
    m.steam.opacity = Math.max(STEAM_OPACITY * steam, 0.95 * puff.current)
  }
  useRoomTap('mug', { object: all, seconds: TAP_SECONDS.mug, move: rise })
  // steam drifts up and sways on a computer; on a phone it is still
  useFrame(({ clock }) => {
    const w = wisps.current
    if (!w || still) return
    const t = clock.elapsedTime
    w.position.y = ((t * 0.01) % 0.012) - 0.8 * puff.current * MUG.height
    w.position.x = Math.sin(t * 0.9) * 0.002
    m.steam.opacity = Math.max((STEAM_OPACITY - 0.1 + 0.1 * Math.sin(t * 1.3)) * steam, 0.95 * puff.current)
  })
  return (
    <group ref={all}>
      {/* scenery: no name, and a tap goes through to the book behind it */}
      <mesh geometry={g} material={m.mug} castShadow raycast={() => null} />
      <mesh ref={wisps} visible={steam > 0} geometry={s} material={m.steam} material-opacity={STEAM_OPACITY * steam} raycast={() => null} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// The fireplace
// ---------------------------------------------------------------------------

/** A fireplace's sizes in metres: its front face at `z` 0, the firebox `deep` behind it. */
interface Hearth {
  w: number
  h: number
  /** the arched opening */
  openW: number
  openH: number
  deep: number
  mantel: { w: number; h: number; from: number; to: number }
  hearth: { w: number; out: number }
  /** how far the stone goes back from the face: all of the free-standing one, a flat face in the wall */
  back: number
}

const STONE = '#e9dfd2'
const STONES = ['#dccbb8', '#e6d7c5', '#d6c3ae', '#e2d2c0']
const BRICKS = ['#5a382b', '#4f3026', '#633e30']

/** A cream stone fireplace with an arched opening, a brick firebox, logs with bark and a mantel in her case's wood. */
function hearthPieces(o: Hearth): { stone: Piece[]; mantel: Piece[] } {
  const { w, h, openW, openH, deep, mantel, hearth, back } = o
  const R = openW / 2
  const spring = openH - R
  const jamb = w / 2 - R
  // the arch, from its left foot over the top to its right foot
  const arch = 14
  const round = (u: number): [number, number] => {
    const i = u * (arch + 2)
    if (i < 1) return [-R, i * spring]
    if (i > arch + 1) return [R, (arch + 2 - i) * spring]
    const a = Math.PI * (1 - (i - 1) / arch)
    return [Math.cos(a) * R, spring + Math.sin(a) * R]
  }
  /** where the face ends, straight out from there: the side, the top, or the corner nearest to it */
  const edge = (u: number): [number, number] => {
    const [x, y] = round(u)
    const s = Math.sign(x)
    if (y <= spring + 1e-6) return [s * (w / 2), y]
    const a = Math.atan2(y - spring, Math.abs(x))
    const corner = Math.atan2(h - spring, w / 2)
    if (Math.abs(a - corner) <= Math.PI / arch / 2) return [s * (w / 2), h]
    return a < corner ? [s * (w / 2), spring + (w / 2) * Math.tan(a)] : [(h - spring) / Math.tan(a) * s, h]
  }
  const soot = new THREE.Color('#2a1c16')
  const wall = new THREE.Color('#4a2e23')
  const out: Piece[] = [
    // the face: from the arch out to its square edge, a little darker round the opening
    {
      geometry: sheet(arch + 2, 2, (u, v) => {
        const [x, y] = round(u)
        const k = v === 0 ? 0 : v === 0.5 ? 0.35 : 1
        const [ex, ey] = edge(u)
        return [x + (ex - x) * k, y + (ey - y) * k, 0]
      }),
      color: STONE,
      shade: (_c, x, y) => (y < spring ? Math.abs(x) - R : Math.hypot(x, y - spring) - R) < 0.004 ? 0.82 : 0.98,
    },
    // its sides and top
    ...[-1, 1].map((s): Piece => ({ geometry: new THREE.PlaneGeometry(back, h), color: STONE, position: [(s * w) / 2, h / 2, -back / 2], rotation: [0, (s * Math.PI) / 2, 0], shade: () => 0.92 })),
    { geometry: new THREE.PlaneGeometry(w, back), color: STONE, position: [0, h, -back / 2], rotation: [-Math.PI / 2, 0, 0] },
    // inside the arch, darker to the back
    { geometry: sheet(arch + 2, 2, (u, v) => [...round(1 - u), -v * deep] as V3), color: '#6a4a3a', shade: (c, _x, _y, z) => c.lerpColors(wall, soot, Math.min(1, -z / deep)) },
    { geometry: sheet(arch + 2, 1, (u, v) => [round(u)[0], round(u)[1] * v, -deep]), color: '#1f1410' },
    { geometry: new THREE.PlaneGeometry(openW, deep), color: '#33241d', position: [0, 0.006, -deep / 2], rotation: [-Math.PI / 2, 0, 0] },
    { geometry: softBox(hearth.w, 0.02, hearth.out, 0.008), color: '#dccdbb', position: [0, 0.01, hearth.out / 2] },
  ]
  // bricks at the back of the firebox, inside the arch
  for (let row = 0; row * 0.028 < openH - 0.02; row++)
    for (let k = -2; k <= 2; k++) {
      const x = k * 0.056 + (row % 2 ? 0.028 : 0)
      const y = 0.018 + row * 0.028
      const reach = y < spring ? R : Math.sqrt(Math.max(0, R * R - (y + 0.012 - spring) ** 2))
      const [l, r] = [Math.max(x - 0.026, -reach), Math.min(x + 0.026, reach)]
      if (r - l > 0.01) out.push({ geometry: new THREE.PlaneGeometry(r - l, 0.024), color: BRICKS[(row + k + 9) % 3], position: [(l + r) / 2, y, -deep + 0.002] })
    }
  // stones round the arch and down its sides
  const band = Math.min(0.036, jamb * 0.52)
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * (i + 0.5)) / 9
    out.push({ geometry: softBox(0.341 * (R + band / 2), band * 1.1, 0.016, 0.007), color: STONES[i % 3], position: [Math.cos(a) * (R + band / 2 + 0.002), spring + Math.sin(a) * (R + band / 2 + 0.002), 0.004], rotation: [0, 0, a - Math.PI / 2] })
  }
  const down = Math.round(spring / 0.042)
  for (const s of [-1, 1]) {
    for (let i = 0; i < down; i++) out.push({ geometry: softBox(band, spring / down - 0.002, 0.016, 0.007), color: STONES[(i + (s > 0 ? 1 : 0)) % 4], position: [s * (R + band / 2 + 0.002), (i + 0.5) * (spring / down), 0.004] })
    // a rounded pilaster with a foot and a head
    const pw = Math.min(0.044, jamb - band - 0.006)
    const x = s * (w / 2 - pw / 2)
    out.push(
      { geometry: softBox(pw, 0.05, 0.02, 0.007), color: '#f1e8dc', position: [x, 0.045, 0.005] },
      { geometry: softBox(pw * 0.76, h - 0.13, 0.016, 0.008), color: '#f1e8dc', position: [x, h / 2, 0.004] },
      { geometry: softBox(pw, 0.035, 0.022, 0.008), color: '#f1e8dc', position: [x, h - 0.05, 0.006] },
    )
  }
  out.push({ geometry: softBox(w - 0.11, 0.05, 0.012, 0.006), color: '#f4ecdf', position: [0, h - 0.05, 0.002] })
  // the mantel in her case's own wood with round edges, a smaller board under it
  const d = mantel.to - mantel.from
  const board: Piece[] = [
    { geometry: new RoundedBoxGeometry(mantel.w, mantel.h, d, 3, Math.min(0.013, mantel.h * 0.45)), color: '#ffffff', position: [0, h + mantel.h / 2, mantel.from + d / 2] },
    { geometry: new RoundedBoxGeometry(mantel.w - 0.03, 0.018, d * 0.84, 2, 0.008), color: '#e8e0da', position: [0, h - 0.008, mantel.from + d * 0.42] },
  ]
  return { stone: out, mantel: board }
}

/** Three logs with bark and pale cut ends, crosswise on each other; from the firebox's middle. */
function logPieces(width: number, z: number): Piece[] {
  const log = (r: number, len: number, at: V3, turn: number): Piece[] => {
    const rotation: V3 = [0, turn, 0.04]
    return [
      {
        geometry: sheet(11, 4, (u, v) => {
          const a = u * 2 * Math.PI
          const k = r * (1 + 0.07 * Math.sin(a * 5 + v * 5) + 0.04 * Math.sin(a * 9))
          return [(v - 0.5) * len, Math.cos(a) * k, Math.sin(a) * k]
        }),
        color: '#6d4830',
        position: at,
        rotation,
        shade: (_c, x, y, q) => 0.8 + 0.35 * Math.sin(Math.atan2(q, y) * 4 + x * 40) ** 2,
      },
      ...[-1, 1].map((s): Piece => ({ geometry: disc(r * 0.98, 10).rotateY((s * Math.PI) / 2).translate((s * len) / 2, 0, 0), color: '#d9ae7c', position: at, rotation })),
    ]
  }
  return [...log(0.019, width * 0.8, [-0.005, 0.029, z + 0.022], 0.12), ...log(0.017, width * 0.76, [0.01, 0.028, z - 0.02], -0.1), ...log(0.016, width * 0.7, [0, 0.058, z + 0.003], -0.32)]
}

/**
 * The computer's fireplace, let into the wall (D-0166): a flat face, a mantel to stand things on, and the
 * fire behind the wall's front, in the hole roomWallGeometry leaves. From its middle on the floor, z 0 at the wall.
 */
export function wallFireplaceGeometry(): THREE.BufferGeometry {
  const { w, h, face, openW, openH, deep, mantel, hearth } = WALL_FIRE
  const { stone, mantel: board } = hearthPieces({ w, h, openW, openH, deep: deep + face, back: face, mantel: { w: mantel.w, h: mantel.h, from: -face, to: mantel.out - face }, hearth })
  const g = mergeWooden([...stone, ...logPieces(openW, -0.06 - face)], { mantel: board })
  return g.translate(0, 0, face)
}

const FIRE = { w: 0.48, h: 0.5, d: 0.16, openW: 0.24, openH: 0.24 }

export function fireplaceGeometry(): THREE.BufferGeometry {
  const { w, h, d, openW, openH } = FIRE
  const { stone, mantel } = hearthPieces({ w, h, openW, openH, deep: d - 0.01, back: d, mantel: { w: w + 0.06, h: 0.03, from: -d - 0.005, to: 0.045 }, hearth: { w: w + 0.06, out: 0.08 } })
  return mergeWooden([...stone, ...logPieces(openW, -d / 2)], { mantel }).translate(0, 0, d / 2)
}

/** The fire: soft tongues, pale at the heart, and glowing coals; `low` in the quiet night (D-0168). */
export function flameGeometry(low = false): THREE.BufferGeometry {
  const OUTER = ['#ffc65a', '#ff9a35', '#ee6a22'].map((c) => new THREE.Color(c))
  const INNER = ['#fff0b8', '#ffd873', '#ffb045'].map((c) => new THREE.Color(c))
  const tongue = (x: number, z: number, h: number, r: number, lean: number, [foot, middle, tip]: THREE.Color[]): Piece => ({
    geometry: sheet(9, 9, (u, v) => {
      const a = u * 2 * Math.PI
      const k = Math.max(0.0003, r * Math.sin(Math.PI * v ** 0.62) ** 0.9 * (1 - v * 0.25))
      return [Math.sin(a) * k + Math.sin(v * 3.4 + lean * 3) * h * 0.09 * v + lean * h * 0.2 * v * v, v * h, Math.cos(a) * k * 0.6]
    }),
    color: '#ffffff',
    position: [x, 0.06, z],
    shade: (c, _x, y) => (y / h < 0.45 ? c.lerpColors(foot, middle, y / h / 0.45) : c.lerpColors(middle, tip, (y / h - 0.45) / 0.55)),
  })
  const list = low
    ? [tongue(-0.03, 0.005, 0.045, 0.014, -0.2, OUTER), tongue(0.022, 0.01, 0.055, 0.016, 0.2, OUTER), tongue(-0.028, 0.018, 0.026, 0.008, 0, INNER), tongue(0.022, 0.022, 0.032, 0.009, 0.1, INNER)]
    : [tongue(-0.05, -0.005, 0.105, 0.024, -0.5, OUTER), tongue(-0.008, -0.008, 0.155, 0.034, 0.15, OUTER), tongue(0.045, -0.004, 0.12, 0.026, 0.5, OUTER), tongue(-0.034, 0.012, 0.07, 0.016, -0.2, INNER), tongue(0.004, 0.014, 0.105, 0.02, 0.1, INNER), tongue(0.036, 0.013, 0.066, 0.014, 0.3, INNER)]
  for (let i = 0; i < 12; i++) list.push({ geometry: ball(0.0045 + 0.0006 * ((i * 7) % 5), 5, 4), color: i % 3 ? '#ff8a3a' : '#ffc56b', position: [-0.07 + i * 0.0126, 0.05 + 0.004 * Math.sin(i * 2.1), 0.012 + 0.012 * Math.cos(i * 1.7)] })
  return mergePainted(list)
}

const SPARKS = 11

/** A few sparks over the fire: one draw while they fly, none at rest. */
function useSparks() {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0034, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), SPARKS)
    m.visible = false
    m.frustumCulled = false
    m.raycast = () => null
    for (let i = 0; i < SPARKS; i++) m.setColorAt(i, new THREE.Color(i % 3 ? '#ffc25a' : '#fff0b0'))
    return m
  }, [])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
      mesh.dispose()
    },
    [mesh],
  )
  const o = useMemo(() => new THREE.Object3D(), [])
  const fly = (k: number) => {
    mesh.visible = k > 0 && k < 1
    if (!mesh.visible) return
    for (let i = 0; i < SPARKS; i++) {
      const { up, size } = sparkAt(k, i)
      o.position.set((((i * 0.37) % 1) - 0.5) * 0.14 + Math.sin(up * 5 + i) * 0.008, up * (0.09 + 0.05 * ((i * 0.61) % 1)), 0)
      o.scale.setScalar(size * (1 - (i % 3) * 0.2))
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, fly }
}

function Fireplace({ wood, lit, up, low, still, light, inWall }: { wood: Wood; lit: boolean; /** how far it burns: it flares up as it gets dark */ up: number; /** the quiet night: a few small flames */ low: boolean; still: boolean; light: boolean; inWall: boolean }) {
  const g = useMemo(() => (inWall ? wallFireplaceGeometry() : fireplaceGeometry()), [inWall])
  useEffect(() => () => g.dispose(), [g])
  const f = useMemo(() => flameGeometry(low), [low])
  useEffect(() => () => f.dispose(), [f])
  const stone = useMemo(() => woodenMaterial(wood), [wood])
  useEffect(() => () => stone.dispose(), [stone])
  // the flames glow by themselves: no light needed to see them
  const flame = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  useEffect(() => () => flame.dispose(), [flame])
  const flames = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.PointLight>(null)
  const power = (low ? 0.22 : 0.5) * up
  const tall = 0.4 + 0.6 * up
  const wide = inWall ? 0.83 : 1
  // a tap: it flares up and a few sparks fly; from cold logs only the sparks (T-0287)
  const hearth = useRef<THREE.Mesh>(null)
  const flare = useRef(0)
  const sparks = useSparks()
  const burn = (k: number) => {
    const f = flare.current
    if (flames.current) flames.current.scale.set(wide * (1 + 0.08 * f), tall * k * (1 + 0.32 * f), 1 + 0.08 * f)
    if (glow.current) glow.current.intensity = power * k * (1 + 0.9 * f)
  }
  useRoomTap('fire', {
    object: hearth,
    seconds: TAP_SECONDS.fire,
    move: (k) => {
      flare.current = flareAt(k)
      sparks.fly(k)
      if (still) burn(1)
    },
    // no movement: only brighter for a moment
    still: (k) => {
      flame.color.setScalar(1 + 0.45 * flareAt(k))
      if (glow.current) glow.current.intensity = power * (1 + 0.9 * flareAt(k))
    },
  })
  // the fire flickers on a computer; on a phone it is a still glowing fire
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    burn(1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 15.7))
  })
  return (
    <group>
      <mesh ref={hearth} geometry={g} material={stone} castShadow receiveShadow />
      <primitive object={sparks.mesh} position={[0, 0.14 * (lit ? 1 : 0.6), inWall ? -0.03 : 0.03]} />
      {lit && <mesh ref={flames} geometry={f} material={flame} position={[0, 0, inWall ? -0.06 : 0]} scale={[wide, tall, 1]} />}
      {/* one small warm light on a computer; never on a phone (D-0111 §5) */}
      {lit && light && <pointLight ref={glow} position={[0, 0.16, inWall ? 0.265 : 0.18]} intensity={power} distance={1.6} decay={2} color="#ffd3a0" />}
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
  hour,
  dusk,
  quiet,
  tint,
  fire,
  fireUp,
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
  /** the part of the day (roomMoment): the clear sky's colours, and at night the low fire */
  hour: DayPart
  /** how far the evening has come, 0 to 1 (roomMoment's lamps) */
  dusk: number
  /** how much of the evening is the quiet night, 0 to 1 */
  quiet: number
  /** the colour that dims the window's frame and curtains with the room */
  tint: string
  fire: boolean
  /** how far it burns, 0 to 1 */
  fireUp: number
  /** steam: how much of it there is, 0 to 1 */
  mug: { drink: Drink; steam: number }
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
          <WeatherWindow view={view} still={still} tint={tint} hour={hour} dusk={dusk} quiet={quiet} snow={snow} dims={winDims} stars={stars} season={season} />
          {candle && (
            // on the sill's right-hand end, in front of the frame
            <group position={[winDims.w / 2 - 0.03, -winDims.h / 2, 0.026]}>
              <StreakCandle lit={candle.lit} tint={tint} still={still} onTap={candle.onTap} lite={lite} />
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
          <Fireplace inWall={builtIn} wood={room.wood} lit={fire} up={fireUp} low={hour === 'night'} still={still} light={!lite} />
        </group>
      )}
    </>
  )
}
