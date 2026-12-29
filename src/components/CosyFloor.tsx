import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Book } from '#/lib/library'
import type { Wallpaper } from '#/lib/room'
import { SHELF, bookDims } from '#/lib/shelfLayout'
import type { BookBody } from '#/lib/shelfLayout'
import { coverAtSize } from '#/lib/cover'
import { STEAM_OPACITY, mergePainted, steamGeometry } from './CosyExtras'
import type { Piece } from './CosyExtras'
import { TEA } from './BedtimeCorner'
import { CANDLES, CANDLE_BASE, FLAME, candlePieces } from './EveningLights'
import type { Candle, CandleStand } from './EveningLights'

/**
 * The cosy floor (T-0239 Design §3): a round braided rug in her wallpaper colour, a folded
 * blanket, a cup of tea on a tray and a small pile of her Up next books, in front of the case.
 * Rug, blanket, tray and cup are one painted mesh, the steam one more, the pile one more (its
 * covers on one picture): 3 draws on a computer. On an upright phone only the rug lies there
 * (1 draw): her dog's basket, bowl, toys and the bedtime tray and pillow fill that strip of floor,
 * and the cluster had nowhere clear to go (T-0239 build, see the task's Log).
 */

type V3 = [number, number, number]

/** The rug's colours by wallpaper: main, cream and deep (Design §3). */
export const RUG_COLOURS: Record<Wallpaper, { main: string; cream: string; deep: string }> = {
  lavender: { main: '#c9b6e4', cream: '#f5efe6', deep: '#a990cf' },
  midnight: { main: '#4a5a96', cream: '#f5efe6', deep: '#8da7d8' },
}
/** the bands from the middle out */
export const RUG_BANDS = ['main', 'cream', 'main', 'deep', 'main', 'cream', 'deep'] as const
/** the rug's height and how far above the floor it lies */
export const RUG_H = 0.004
export const RUG_LIFT = 0.002

/** Where everything lies in the design, from the case's middle and front (x, z in m); the rug's diameter `d`. */
export const COSY_DESK = {
  rug: { x: 0.05, z: 0.46, d: 0.9 },
  blanket: { x: 0.12, z: 0.4, turn: -0.2 },
  tea: { x: 0, z: 0.66 },
  pile: { x: -0.17, z: 0.46, turn: 0.3 },
}
export const COSY_PHONE = { rug: { x: 0, z: 0.32, d: 0.62 } }

export const BLANKET = { w: 0.34, d: 0.24, h: 0.08, colour: '#f3ead9' }
/** folded flatter when the pile lies on it, so the two stay within COSY_MAX_H */
export const BLANKET_LOW = 0.045
export const TRAY = { w: 0.24, d: 0.15 }
/** books in the pile: 4 on a computer, 3 on a phone */
export const PILE_MAX = { desk: 4, phone: 3 }
/** the pile's books lie this thick at least and at most */
export const PILE_T = { min: 0.015, max: 0.04 }
/** the cup's rim above the floor, where the steam starts */
export const CUP_RIM = 0.06
/** nothing on the floor stands taller (Design §3), so no spine is covered */
export const COSY_MAX_H = 0.13
/** the plain pretty books of an empty Up next: sage, dusty rose and the wallpaper's main colour */
export const PLAIN_BOOKS = ['#a9c79a', '#d8a7b1'] as const

/** One footprint on the floor, as a turned rectangle (centre, half sizes, turn about y). */
export interface Foot {
  x: number
  z: number
  hw: number
  hd: number
  turn: number
}

/** The points round a footprint's edge, for clearance checks (and the test). */
export function footPoints(f: Foot, n = 8): Array<[number, number]> {
  const out: Array<[number, number]> = []
  const c = Math.cos(f.turn)
  const s = Math.sin(f.turn)
  for (let i = 0; i < n; i++) {
    const t = i / n
    for (const [a, b] of [
      [-f.hw + 2 * f.hw * t, -f.hd],
      [f.hw, -f.hd + 2 * f.hd * t],
      [f.hw - 2 * f.hw * t, f.hd],
      [-f.hw, f.hd - 2 * f.hd * t],
    ]) out.push([f.x + a * c + b * s, f.z - a * s + b * c])
  }
  return out
}

/** How the cosy floor lies (x, z from the case's middle; z without the case's front). */
export interface CosyLayout {
  rug: { x: number; z: number; d: number }
  blanket: { x: number; z: number; turn: number; h: number } | null
  tea: { x: number; z: number } | null
  /** `y`: what it lies on (the rug, or the blanket) */
  pile: { x: number; z: number; turn: number; y: number } | null
  /**
   * which way it fitted: the design's spot (moved sideways), the pile on the blanket with the tray
   * beside it, the blanket and pile without the tray, only the rug and the tea, or only the rug
   */
  fit: 'design' | 'side by side' | 'no tray' | 'rug and tea' | 'rug'
  /** how far the whole cluster moved sideways from its spot */
  dx: number
}

/** the room the pile has above what it lies on */
export const pileRoom = (y: number) => COSY_MAX_H - y - RUG_LIFT - RUG_H

/**
 * No standing cosy piece lies further forward than this from the case's front (T-0239 review): at
 * 1280x800 the camera's view of the floor ends a little beyond it, and the tray and pile must show whole.
 */
export const COSY_FRONT_MAX = 0.62
/** the tray's middle, so its front edge is on the line */
const TEA_Z = COSY_FRONT_MAX - TRAY.d / 2
/** how far a blanket turned -0.2 reaches sideways from its middle */
const BLANKET_REACH_X = (BLANKET.w / 2) * Math.cos(0.2) + (BLANKET.d / 2) * Math.sin(0.2)
/** the tray's middle right of a blanket's middle: 2 cm between them (T-0239 review) */
const TRAY_BESIDE = BLANKET_REACH_X + 0.02 + TRAY.w / 2

/** The rug under the pieces: its middle between their outer edges, as far back as designed. */
function rugUnder(feet: Foot[], fallbackX: number): CosyLayout['rug'] {
  if (feet.length === 0) return { ...COSY_DESK.rug, x: fallbackX }
  const xs = feet.flatMap((f) => footPoints(f, 2).map(([x]) => x))
  return { ...COSY_DESK.rug, x: Math.round(((Math.min(...xs) + Math.max(...xs)) / 2) * 1000) / 1000 }
}

const withRug = (l: Omit<CosyLayout, 'rug'>, dx: number): CosyLayout => {
  const draft = { ...l, rug: COSY_DESK.rug } as CosyLayout
  return { ...l, rug: rugUnder(layoutFeet(draft, 0, true), COSY_DESK.rug.x + dx) }
}

/**
 * The ways the floor can lie, in the order they are tried, moved `dx` sideways. All keep their
 * front edges within COSY_FRONT_MAX; the tray stands right of the blanket, 2 cm apart.
 */
export function cosyCandidates(dx: number): CosyLayout[] {
  const d = COSY_DESK
  // the pile on the blanket: its books lie a little left of the blanket's middle, so the candles
  // have its right end when there is no tray
  const side = { x: -0.13 + dx, z: 0.44 }
  return [
    // the design: blanket and pile apart on the rug, the tray now beside the blanket instead of in front
    withRug({ blanket: { ...d.blanket, x: d.blanket.x + dx, h: BLANKET.h }, tea: { x: d.blanket.x + dx + TRAY_BESIDE, z: TEA_Z }, pile: { ...d.pile, x: d.pile.x + dx, z: 0.44, y: 0 }, fit: 'design', dx }, dx),
    // side by side (T-0239 review): the blanket with the pile on it, the tray to its right
    withRug({ blanket: { ...side, turn: -0.2, h: BLANKET_LOW }, tea: { x: side.x + TRAY_BESIDE, z: TEA_Z }, pile: { x: side.x - BLANKET_PILE_LEFT, z: side.z, turn: 0.3, y: BLANKET_LOW }, fit: 'side by side', dx }, dx),
    // no room for the tray: the blanket and pile alone (the candles stand on the blanket's right end)
    withRug({ blanket: { ...side, turn: -0.2, h: BLANKET_LOW }, tea: null, pile: { x: side.x - BLANKET_PILE_LEFT, z: side.z, turn: 0.3, y: BLANKET_LOW }, fit: 'no tray', dx }, dx),
    // no room for the pile either: the rug and the tea
    withRug({ blanket: null, tea: { x: d.tea.x + dx, z: TEA_Z }, pile: null, fit: 'rug and tea', dx }, dx),
  ]
}

/** how far left of the blanket's middle the pile lies on it */
export const BLANKET_PILE_LEFT = 0.06

/**
 * The standing pieces' footprints (z includes the case's front). `withPile`: the pile's square
 * also when it lies on the blanket (for how far forward everything reaches).
 */
export function layoutFeet(l: CosyLayout, front = SHELF.depth / 2, withPile = false): Foot[] {
  const out: Foot[] = []
  if (l.blanket) out.push({ x: l.blanket.x, z: front + l.blanket.z, hw: BLANKET.w / 2, hd: BLANKET.d / 2, turn: l.blanket.turn })
  if (l.tea) out.push({ x: l.tea.x, z: front + l.tea.z, hw: TRAY.w / 2, hd: TRAY.d / 2, turn: 0 })
  // the pile's books turn within ±0.25 on its own turn: a generous square round them
  if (l.pile && (l.pile.y === 0 || withPile)) out.push({ x: l.pile.x, z: front + l.pile.z, hw: 0.14, hd: 0.14, turn: l.pile.turn })
  return out
}

/** How far forward of the case's front the standing pieces reach (the pile's square included). */
export function layoutReach(l: CosyLayout): number {
  const feet = layoutFeet(l, 0, true)
  return feet.length ? Math.max(...feet.flatMap((f) => footPoints(f, 4).map(([, z]) => z))) : 0
}

/** Is a point inside a footprint? */
export function inFoot(f: Foot, x: number, z: number): boolean {
  const c = Math.cos(f.turn)
  const s = Math.sin(f.turn)
  const a = (x - f.x) * c - (z - f.z) * s
  const b = (x - f.x) * s + (z - f.z) * c
  return Math.abs(a) < f.hw && Math.abs(b) < f.hd
}

/** Something on the floor to keep clear of: a circle (x, z, r). */
export type Keep = { x: number; z: number; r: number }

/** the clearance the cosy pieces keep from everything else on the floor */
export const COSY_GAP = 0.03
/** the steps the cluster moves sideways when its spot clashes */
export const COSY_STEP = 0.05
/** how far right the cluster may move at most */
export const COSY_RIGHT_MAX = 0.6

/**
 * Where the cosy floor lies on a computer (Design §3, T-0239 review): the design's spot, moved left
 * in 5 cm steps until its standing pieces are `COSY_GAP` clear of every `keep`, never past the bowl
 * (`bowlX`), then right; then the blanket with the pile on it and the tray beside it; then the
 * blanket and pile without the tray; then the rug and the tea; and if nothing has room, the rug.
 * Nothing stands further forward than COSY_FRONT_MAX, so it shows whole at 1280x800.
 */
export function cosyLayout(keep: readonly Keep[], bowlX: number, front = SHELF.depth / 2): CosyLayout {
  const clear = (l: CosyLayout) => {
    if (layoutReach(l) > COSY_FRONT_MAX + 1e-9) return false
    const feet = layoutFeet(l, front)
    return feet.every(
      (f) => footPoints(f).every(([x, z]) => keep.every((k) => Math.hypot(x - k.x, z - k.z) >= k.r + COSY_GAP)) && keep.every((k) => !inFoot(f, k.x, k.z)),
    )
  }
  const steps: number[] = []
  for (let dx = 0; COSY_DESK.pile.x + dx >= bowlX - 1e-9; dx -= COSY_STEP) steps.push(Math.round(dx * 100) / 100)
  for (let dx = COSY_STEP; dx <= COSY_RIGHT_MAX + 1e-9; dx += COSY_STEP) steps.push(Math.round(dx * 100) / 100)
  for (let kind = 0; kind < 4; kind++) {
    for (const dx of steps) {
      const l = cosyCandidates(dx)[kind]
      if (clear(l)) return l
    }
  }
  return { rug: { ...COSY_DESK.rug }, blanket: null, tea: null, pile: null, fit: 'rug', dx: 0 }
}


// ---------------------------------------------------------------------------
// The painted mesh: rug, blanket, tray and cup
// ---------------------------------------------------------------------------

/** The braided rug: 7 rounded bands, each in short alternating twists, lying flat at (0, 0). */
export function rugPieces(d: number, wallpaper: Wallpaper): Piece[] {
  const colours = RUG_COLOURS[wallpaper]
  const band = d / 2 / RUG_BANDS.length
  const out: Piece[] = []
  RUG_BANDS.forEach((k, i) => {
    const base = new THREE.Color(colours[k])
    const r = band * (i + 0.5)
    // the braid: short twists, a shade lighter and darker in turn
    const twists = Math.max(6, Math.round((2 * Math.PI * r) / 0.05))
    for (let t = 0; t < twists; t++) {
      const shade = base.clone().offsetHSL(0, 0, t % 2 ? 0.025 : -0.025)
      const g = new THREE.TorusGeometry(r, band / 2, 5, 4, (2 * Math.PI) / twists + 0.002)
      g.rotateZ((t * 2 * Math.PI) / twists)
      out.push({ geometry: g, color: `#${shade.getHexString()}`, position: [0, RUG_LIFT + RUG_H / 2, 0], rotation: [-Math.PI / 2, 0, 0], scale: [1, 1, RUG_H / band] })
    }
  })
  return out
}

/** The folded knit blanket at (0, 0): cream, two stripes in the wallpaper's deep colour, its rounded fold towards her. */
export function blanketPieces(wallpaper: Wallpaper, h: number = BLANKET.h): Piece[] {
  const { w, d, colour } = BLANKET
  const deep = RUG_COLOURS[wallpaper].deep
  const body = h * 0.62
  const y0 = RUG_LIFT + RUG_H
  return [
    { geometry: new THREE.BoxGeometry(w, body, d - body / 2), color: colour, position: [0, y0 + body / 2, -body / 4] },
    // the rounded folded edge towards her
    { geometry: new THREE.CylinderGeometry(body / 2, body / 2, w, 12), color: '#efe4d0', position: [0, y0 + body / 2, d / 2 - body / 2], rotation: [0, 0, Math.PI / 2] },
    // the top fold, a little smaller, so it reads as folded
    { geometry: new THREE.BoxGeometry(w * 0.96, h - body, d * 0.8), color: colour, position: [0, y0 + body + (h - body) / 2, -d * 0.05] },
    // two stripes across it
    ...[-0.09, 0.09].map((sx): Piece => ({ geometry: new THREE.BoxGeometry(0.025, h + 0.002, d * 0.82), color: deep, position: [sx, y0 + h / 2, -d * 0.04] })),
  ]
}

/** The tray at (0, 0) and, unless it is bedtime, its cup of tea on a saucer (the candles: candlesOn). */
export function teaPieces(cup: boolean): Piece[] {
  const { w, d } = TRAY
  const out: Piece[] = [
    { geometry: new THREE.BoxGeometry(w, 0.012, d), color: TEA.tray, position: [0, 0.006, 0] },
    { geometry: new THREE.BoxGeometry(w, 0.014, 0.008), color: '#7d5436', position: [0, 0.017, d / 2 - 0.004] },
    { geometry: new THREE.BoxGeometry(w, 0.014, 0.008), color: '#7d5436', position: [0, 0.017, -d / 2 + 0.004] },
  ]
  if (cup)
    out.push(
      { geometry: new THREE.CylinderGeometry(0.042, 0.036, 0.006, 16), color: TEA.saucer, position: [0, 0.015, 0] },
      { geometry: new THREE.CylinderGeometry(0.03, 0.023, 0.042, 14), color: TEA.cup, position: [0, 0.039, 0] },
      { geometry: new THREE.CylinderGeometry(0.027, 0.027, 0.002, 14), color: TEA.tea, position: [0, CUP_RIM - 0.004, 0] },
      { geometry: new THREE.BoxGeometry(0.014, 0.022, 0.006), color: TEA.cup, position: [0.036, 0.04, 0] },
    )
  return out
}

const moved = (pieces: Piece[], at: V3, turn = 0): Piece[] => {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), q, new THREE.Vector3(1, 1, 1))
  return pieces.map((p) => {
    // fold the piece's own place, turn and size into its geometry, then the spot's
    const own = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1])),
    )
    p.geometry.applyMatrix4(m.clone().multiply(own))
    return { geometry: p.geometry, color: p.color }
  })
}

// ---------------------------------------------------------------------------
// The Up next pile: one mesh, one picture
// ---------------------------------------------------------------------------

/** The pile's picture: the top book's cover on the left, a colour swatch per book on the right. */
const ATLAS = { w: 256, h: 256, coverW: 176, swatchX: 192, swatchH: 32 }
const PAGES = '#f3ead6'

export interface PileBook {
  /** the book to open on a tap; none for the plain pretty books */
  id?: string
  colour: string
  coverUrl?: string
  w: number
  t: number
  h: number
  turn: number
}

/** A small seeded random from a text, so a pile lies the same every time. */
function seededTurn(key: string): number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 0.5
}

/** The books in the pile, top first: her Up next (number 1 on top), or three plain pretty ones. */
export function pileBooks(upNext: readonly Book[], wallpaper: Wallpaper, room: number = pileRoom(0), bodies?: ReadonlyMap<string, BookBody>): PileBook[] {
  if (upNext.length === 0) {
    const colours = [RUG_COLOURS[wallpaper].main, ...PLAIN_BOOKS]
    const plain = colours.map((colour, i) => ({ colour, w: 0.14 - i * 0.008, t: 0.024 + (i % 2) * 0.008, h: 0.205 - i * 0.012, turn: [0.12, -0.1, 0.06][i] }))
    return fitIn(plain, room)
  }
  const books = upNext.map((b) => {
    const dims = bodies?.get(b.id)?.dims ?? bookDims(b, false)
    return {
      id: b.id,
      colour: b.color || '#8e6b54',
      coverUrl: b.coverUrl,
      w: dims.w,
      t: Math.min(PILE_T.max, Math.max(PILE_T.min, dims.t)),
      h: dims.h,
      turn: seededTurn(b.id),
    }
  })
  return fitIn(books, room)
}

/** Never taller than the cosy floor's limit: thick books lie a little thinner. */
function fitIn(books: PileBook[], room: number): PileBook[] {
  const total = books.reduce((n, b) => n + b.t, 0)
  return total > room ? books.map((b) => ({ ...b, t: (b.t * room) / total })) : books
}

/** Which faces of a lying book are which: BoxGeometry's order is +x, −x, +y, −y, +z, −z. */
const FACE = { spine: 1, top: 2, bottom: 3 }

/** The pile's geometry: each book a box lying flat, the top book's top face mapped to the cover. */
export function pileGeometry(books: readonly PileBook[], base = 0): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  let y = RUG_LIFT + RUG_H + base
  // the bottom book first
  for (let i = books.length - 1; i >= 0; i--) {
    const b = books[i]
    const g = new THREE.BoxGeometry(b.w, b.t, b.h).toNonIndexed()
    const uv = g.getAttribute('uv') as THREE.BufferAttribute
    for (let v = 0; v < uv.count; v++) {
      const face = Math.floor(v / 6)
      if (i === 0 && face === FACE.top) {
        uv.setXY(v, (uv.getX(v) * ATLAS.coverW) / ATLAS.w, uv.getY(v))
        continue
      }
      // a colour swatch: the book's own on its covers and spine, the pages' on the other three sides
      const cell = face === FACE.spine || face === FACE.top || face === FACE.bottom ? i : 7
      uv.setXY(v, (ATLAS.swatchX + 16) / ATLAS.w, 1 - (cell * ATLAS.swatchH + ATLAS.swatchH / 2) / ATLAS.h)
    }
    g.rotateY(b.turn)
    g.translate(0, y + b.t / 2, 0)
    y += b.t
    parts.push(g)
  }
  // the top book is the last part: its 12 triangles come last; turn the order back so book i is triangles 12i…12i+11
  parts.reverse()
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('CosyFloor: a pile that cannot be merged')
  return merged
}

/** Which book of the pile a tapped triangle belongs to (12 triangles a book). */
export const pileBookAt = (faceIndex: number | undefined | null): number => (typeof faceIndex === 'number' && faceIndex >= 0 ? Math.floor(faceIndex / 12) : -1)

function paintStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
}

/** The pile's picture: colours first; the top cover painted in when it has loaded (or its colour if it won't). */
function usePileTexture(books: readonly PileBook[]): THREE.CanvasTexture | null {
  const key = books.map((b) => `${b.colour}|${b.coverUrl ?? ''}`).join(',')
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null)
  useEffect(() => {
    if (typeof document === 'undefined') return
    const c = document.createElement('canvas')
    c.width = ATLAS.w
    c.height = ATLAS.h
    const ctx = c.getContext('2d')
    if (!ctx) return
    books.forEach((b, i) => {
      ctx.fillStyle = b.colour
      ctx.fillRect(ATLAS.swatchX, i * ATLAS.swatchH, ATLAS.w - ATLAS.swatchX, ATLAS.swatchH)
    })
    ctx.fillStyle = PAGES
    ctx.fillRect(ATLAS.swatchX, 7 * ATLAS.swatchH, ATLAS.w - ATLAS.swatchX, ATLAS.swatchH)
    const top = books[0]
    ctx.fillStyle = top?.colour ?? PAGES
    ctx.fillRect(0, 0, ATLAS.coverW, ATLAS.h)
    if (top && !top.id) {
      // the plain pretty book on top: a small stitched star
      ctx.fillStyle = '#fbf6ec'
      paintStar(ctx, ATLAS.coverW / 2, ATLAS.h / 2, 26)
      ctx.fill()
      ctx.setLineDash([4, 4])
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(90, 70, 60, 0.55)'
      paintStar(ctx, ATLAS.coverW / 2, ATLAS.h / 2, 32)
      ctx.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    setTex(t)
    let gone = false
    if (top?.coverUrl) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (gone) return
        ctx.drawImage(img, 0, 0, ATLAS.coverW, ATLAS.h)
        t.needsUpdate = true
      }
      // a cover that won't load: the book's own colour stays
      img.src = coverAtSize(top.coverUrl, 'M')
    }
    return () => {
      gone = true
      t.dispose()
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return tex
}

function Pile({ books, onOpen, lite }: { books: readonly PileBook[]; onOpen: ((id: string) => void) | null; lite: boolean }) {
  const g = useMemo(() => pileGeometry(books), [books])
  useEffect(() => () => g.dispose(), [g])
  const tex = usePileTexture(books)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), [tex])
  useEffect(() => () => mat.dispose(), [mat])
  const tappable = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const b = books[pileBookAt(e.faceIndex)]
    return onOpen && b?.id ? b.id : null
  }
  return (
    <mesh
      geometry={g}
      material={mat}
      receiveShadow
      onClick={(e) => {
        const id = tappable(e)
        if (!id) return
        // a drag is not a tap, and a tap never starts a pan
        e.stopPropagation()
        if (e.delta < 5) onOpen?.(id)
      }}
      onPointerMove={(e) => {
        if (!lite) document.body.style.cursor = tappable(e) ? 'pointer' : ''
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
    />
  )
}

function Steam({ still }: { still: boolean }) {
  const s = useMemo(() => steamGeometry(CUP_RIM), [])
  useEffect(() => () => s.dispose(), [s])
  const m = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: STEAM_OPACITY, depthWrite: false, toneMapped: false }), [])
  useEffect(() => () => m.dispose(), [m])
  const ref = useRef<THREE.Mesh>(null)
  // it rises and sways on a computer; still on a phone or with reduced motion, as the mug's
  useFrame(({ clock }) => {
    const w = ref.current
    if (!w || still) return
    const t = clock.elapsedTime
    w.position.y = (t * 0.01) % 0.012
    w.position.x = Math.sin(t * 0.9) * 0.002
    m.opacity = STEAM_OPACITY - 0.1 + 0.1 * Math.sin(t * 1.3)
  })
  return <mesh ref={ref} geometry={s} material={m} raycast={() => null} />
}

/** The painted floor pieces, placed: on a computer the rug, blanket and tea as laid out; on a phone the rug alone. */
export function cosyFloorGeometry(o: { portrait: boolean; wallpaper: Wallpaper; cup: boolean; layout: CosyLayout; front?: number; candles?: number }): THREE.BufferGeometry {
  const front = o.front ?? SHELF.depth / 2
  if (o.portrait) {
    const r = COSY_PHONE.rug
    return mergePainted(moved(rugPieces(r.d, o.wallpaper), [r.x, 0, front + r.z]))
  }
  const l = o.layout
  return mergePainted([
    ...moved(rugPieces(l.rug.d, o.wallpaper), [l.rug.x, 0, front + l.rug.z]),
    ...(l.blanket ? moved(blanketPieces(o.wallpaper, l.blanket.h), [l.blanket.x, 0, front + l.blanket.z], l.blanket.turn) : []),
    ...(l.tea ? moved(teaPieces(o.cup), [l.tea.x, RUG_LIFT + RUG_H, front + l.tea.z]) : []),
    // the candles (T-0240): on the tray, or on the blanket's right end when there is no tray
    ...candlesOn(candleStand(l, front), o.candles ?? 0),
  ])
}

export function CosyFloor({
  wallpaper,
  portrait,
  bedtime,
  upNext,
  bodies,
  onOpen,
  layout,
  lite,
  still,
  candles = 0,
}: {
  /** pillar candles on the tray (T-0240): 3, 2 on a phone, none with no tray */
  candles?: number
  wallpaper: Wallpaper
  portrait: boolean
  /** the T-0226 tray shows: the cup and its steam are hidden, the empty tray stays */
  bedtime: boolean
  /** her Up next books for the pile, number 1 first */
  upNext: readonly Book[]
  /** the books' sizes, worked out from her whole library (D-0158) */
  bodies?: ReadonlyMap<string, BookBody>
  /** opens a book (null while a book is open, a drag or arranging is on) */
  onOpen: ((id: string) => void) | null
  /** where the pieces lie on a computer (cosyLayout) */
  layout: CosyLayout
  lite: boolean
  still: boolean
}) {
  const front = SHELF.depth / 2
  const g = useMemo(() => cosyFloorGeometry({ portrait, wallpaper, cup: !bedtime, layout, candles }), [portrait, wallpaper, bedtime, layout, candles])
  useEffect(() => () => g.dispose(), [g])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), [])
  useEffect(() => () => mat.dispose(), [mat])
  const pileAt = portrait ? null : layout.pile
  const upKey = upNext.map((b) => `${b.id}|${b.color}|${b.coverUrl ?? ''}|${b.pages ?? ''}`).join(',')
  const room = pileRoom(pileAt?.y ?? 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const books = useMemo(() => pileBooks(upNext, wallpaper, room, bodies), [upKey, wallpaper, room, bodies])
  const tea = portrait ? null : layout.tea
  return (
    <group name="cosy-floor">
      {/* scenery: a tap goes through it */}
      {/* low on the floor: it takes shadows but casts none, which would cost a draw per shadow light */}
      <mesh geometry={g} material={mat} receiveShadow raycast={() => null} />
      {tea && !bedtime && (
        <group position={[tea.x, RUG_LIFT + RUG_H, front + tea.z]}>
          <Steam still={still} />
        </group>
      )}
      {pileAt && (
        <group position={[pileAt.x, pileAt.y, front + pileAt.z]} rotation={[0, pileAt.turn, 0]}>
          <Pile books={books} onOpen={onOpen} lite={lite} />
        </group>
      )}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Where the candles stand (T-0240)
// ---------------------------------------------------------------------------

/**
 * The candles on the blanket's right end, when there is no tray (T-0240 review): the same three in
 * a row across it, lowered in proportion so the tallest flame stays within COSY_MAX_H.
 */
export function blanketCandles(h: number): Candle[] {
  const room = COSY_MAX_H - (RUG_LIFT + RUG_H + h) - FLAME.lift - FLAME.h * 1.1
  const k = Math.min(1, room / CANDLES[0].h)
  const x = BLANKET.w / 2 - 0.035
  return [
    { ...CANDLES[0], x, z: -0.075, h: CANDLES[0].h * k },
    { ...CANDLES[1], x, z: 0.075, h: CANDLES[1].h * k },
    { ...CANDLES[2], x, z: 0, h: CANDLES[2].h * k },
  ]
}

/** What the candles stand on: the tray, else the blanket (its right end), else nothing. */
export function candleStand(l: CosyLayout, front = SHELF.depth / 2): CandleStand | null {
  const y0 = RUG_LIFT + RUG_H
  if (l.tea) return { at: [l.tea.x, y0, front + l.tea.z], turn: 0, base: CANDLE_BASE, candles: CANDLES }
  if (l.blanket) return { at: [l.blanket.x, y0, front + l.blanket.z], turn: l.blanket.turn, base: l.blanket.h, candles: blanketCandles(l.blanket.h) }
  return null
}

/** The candles' wax and wicks placed on their stand (they stay at bedtime; the flames are EveningLights' own mesh). */
function candlesOn(stand: CandleStand | null, count: number): Piece[] {
  return stand && count > 0 ? moved(candlePieces(count, stand.candles, stand.base), stand.at, stand.turn) : []
}
