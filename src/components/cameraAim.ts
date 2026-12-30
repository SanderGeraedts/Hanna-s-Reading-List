import * as THREE from 'three'
import { FRAME, SHELF } from '#/lib/shelfLayout'
import { caseTopY, floorViewY, tallScroll } from '#/lib/tallCase'

export const FOV = 35

export interface CaseFraming {
  /** distance from the camera to the front of the case */
  toCase: number
  /** height of the view at the case, in metres */
  viewH: number
  /** width of the view at the case, in metres */
  viewW: number
  /** how far the camera may move sideways either way (0 when the whole width is on screen) */
  xMax: number
  /** height the camera looks at when everything fits, and whether it does */
  fitsH: boolean
  /** on a computer at full view: the camera's x, a little left so her basket's corner is in view (0 otherwise) */
  x: number
  /**
   * on a computer (D-0134): the camera heights the view scrolls between, `min` with the floor pieces
   * in view (where it starts), `max` with the case's top under the header; equal when it all fits
   */
  scroll?: { min: number; max: number }
  /** on a computer: the highest the camera may look with every floor piece in view */
  floorY?: number
}

/**
 * How close the camera comes to the case and how far it may pan sideways. On wide screens the
 * whole case fits; on a phone held upright it is framed to the width of the screen. Zooming in
 * brings the camera closer (1: the whole case).
 */
/**
 * The share of the view that is left above the case when the whole case fits: the margin the
 * room has always had (the same 14% `topGap` uses), and the matching share below it.
 */
export const TOP_SHARE = 0.14
const BOTTOM_SHARE = 1 - TOP_SHARE - 1 / FRAME.vertical

/**
 * How much of the view the case may fill, given how much the header needs above it.
 * With a short header this is exactly `FRAME.vertical`, as it has always been; with a
 * taller one (the bar above the shelf, T-0051) the camera steps back so the bar covers
 * no book.
 */
export const verticalMargin = (headerShare: number) => 1 / (1 - Math.max(TOP_SHARE, headerShare + 0.015) - BOTTOM_SHARE)

/** The share of the view above the case, for this header. */
export const topShareFor = (headerShare: number) => Math.max(TOP_SHARE, headerShare + 0.015)

export function frameCase(
  caseWidth: number,
  caseHeight: number,
  aspect: number,
  portrait: boolean,
  zoom: number,
  /** the header's height as a share of the view; a phone handles its header with topGap instead */
  headerShare = 0,
  /** on a computer: the room round the case that must be in view too (roomFraming) */
  room?: RoomView,
): CaseFraming {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  // phones use (nearly) the full width; desktops keep a margin round the case
  const marginW = portrait ? 1.09 : FRAME.horizontal
  const distW = (caseWidth * marginW) / 2 / (tan * aspect)
  // leave room for the header at the top
  const distH = (caseHeight * verticalMargin(portrait ? 0 : headerShare)) / 2 / tan
  // a computer frames the case's width and the room beside it, and scrolls up and down a case taller
  // than the view (D-0134); phones held upright scroll through theirs. Without `room` (older callers)
  // a computer still fits the whole case.
  const fit = !portrait && room ? roomFraming(caseWidth, caseHeight, aspect, headerShare, room) : null
  const base = Math.max(distW, portrait || fit ? 0 : distH, 0.9)
  // a square or tall window (Hanna, 1 Dec follow-up): the books come first, so the room may push
  // the camera back at most SQUARE_STEP_BACK times the case's own framing
  const roomFit = fit ? (aspect < SQUARE_ASPECT ? Math.min(fit.toCase, base * SQUARE_STEP_BACK) : fit.toCase) : 0
  const fitted = Math.max(base, roomFit)
  const toCase = Math.max(0.35, fitted / Math.max(1, zoom))
  const viewH = 2 * toCase * tan
  const viewW = viewH * aspect
  // zoomed in, the camera can move sideways as far as the case reaches, with a strip of wall
  // past each end so the ‹ › button there covers no book
  const xMax = Math.max(0, caseWidth / 2 - viewW / 2 + 0.05)
  // the whole room in view: the camera stands a little left of the case's middle, as little as
  // her basket and in December the lemon tree need (worked out at this distance); zoomed in, the pan decides
  const shift = fit && zoom <= 1 ? roomShift(fit.points, toCase, aspect, fit.left) : 0
  // a square or tall window that cannot show the whole room (T-0270): the books come first, so the
  // case's right end stays in view, with a strip of wall; her basket may be cut off on the left
  const capped = fit && aspect < SQUARE_ASPECT && roomFit < fit.toCase
  const x = capped && zoom <= 1 ? Math.max(shift, Math.min(0, caseWidth / 2 + 0.05 - viewW / 2)) : shift
  if (!fit || !room) return { toCase, viewH, viewW, xMax, fitsH: distH <= toCase, x }
  // the tall case (D-0134): from the floor strip (every floor piece in view) up to the case's top
  // under the header; one height when it all fits
  const front = SHELF.depth / 2
  const floorY = floorViewY(
    [...fit.points.map((p) => ({ y: p.y, dz: p.z - front })), { y: 0, dz: 0 }],
    toCase,
    tan,
    BOTTOM_ROOM,
  )
  const scroll = tallScroll(caseTopY(caseHeight + (room.crown ?? 0), room.stack, viewH, topShareFor(headerShare)), floorY)
  return { toCase, viewH, viewW, xMax, fitsH: scroll.min === scroll.max, x, scroll, floorY }
}

// ---------------------------------------------------------------------------
// The room round the case on a computer (Hanna, 30 November 2026)

/** What the computer's framing keeps in view besides the case. */
export interface RoomView {
  /** the Now-reading stack's height above the crown (0 when it doesn't show): the view's top moves up by it */
  stack: number
  /** how much of the case's crown the top of the scroll takes in: the computer's carved cornice (D-0161); left out, none */
  crown?: number
  /** the view's width in pixels: the round 📖 button at the bottom left is that many pixels wide */
  widthPx: number
  /** in December the lemon tree stands left of her basket (D-0131) */
  lemonLeft: boolean
}

/**
 * The room's outer points on a computer, from the case's sides and front (x, y, z): her basket
 * where the armchair stood with the dog in it, in December the lemon tree left of it, and on the floor in
 * front of the case her bowl, toys, envelope and the holiday suitcase; right of the case the tree
 * and the Advent wreath. roomFraming.test.ts checks these against the drawn pieces. The case's
 * right side keeps a strip of wall.
 */
export const ROOM_REACH = {
  /** the December lemon tree's left end, at the depth nearest the camera (D-0131; where the music corner stood) */
  lemon: { x: -1.1, z: 0 },
  /** her basket's left end and its front rim, with her nose over it */
  basket: { x: -0.72, z: 0.36 },
  /** the floor in front of the case's left foot: the toys she found reach furthest forward (on the narrow tall case, D-0134, the holiday suitcase too) */
  floor: { x: 0.3, z: 0.53 },
  /**
   * right of the case: the Christmas tree at its right foot and the Advent wreath on the mantel or
   * on the trophy cabinet (its top at 0.62, 0.42 right of the case), so a square window doesn't
   * push them out of view
   */
  right: { x: 0.52, y: 0.72, z: -0.17 },
}
/** narrower than this (width / height), a window counts as square or tall: the books come first */
export const SQUARE_ASPECT = 1.3
/** in a square or tall window, the room steps the camera back at most this much */
export const SQUARE_STEP_BACK = 1.3
/** the round zoom buttons' column at the bottom right (1rem + 44 px) and 12 px more: the fireplace keeps clear of it */
export const ZOOM_CLEAR_PX = 16 + 44 + 12
/** the share of the view's height kept free below the room's nearest floor point */
const BOTTOM_ROOM = 0.025
/** the share of the view's width kept free right of the case */
const RIGHT_ROOM = 0.02
/** the round 📖 button's column at the bottom left (1rem + 44 px + 0.5rem) and 12 px more (DogInRoom's QUICK_CLEAR_PX) */
export const BOOK_BUTTON_CLEAR_PX = 16 + 52 + 12

/** a room point; `r`: the share of the view's width kept free right of it (RIGHT_ROOM when left out) */
type P3 = { x: number; y: number; z: number; r?: number }

/** the room's points for a case, in world space */
export function roomPoints(
  caseWidth: number,
  caseHeight: number,
  lemonLeft: boolean,
  /** the right corner (tree, fireplace or cabinet): left out in a square window, and how far it keeps clear of the zoom buttons */
  right: { show: boolean; clear: number } = { show: true, clear: RIGHT_ROOM },
): P3[] {
  const side = caseWidth / 2
  const front = SHELF.depth / 2
  const r = ROOM_REACH
  const pts: P3[] = [
    { x: -side + r.basket.x, y: 0, z: front + r.basket.z },
    { x: -side + r.floor.x, y: 0, z: front + r.floor.z },
    // the case's right side, with a strip of wall
    { x: side, y: caseHeight, z: front },
  ]
  // the tree and the wreath, and the fireplace below them, clear of the zoom buttons at the bottom right
  if (right.show) pts.push({ x: side + r.right.x, y: r.right.y, z: front + r.right.z }, { x: side + r.right.x, y: 0, z: front + r.right.z, r: right.clear })
  if (lemonLeft) pts.push({ x: -side + r.lemon.x, y: 0, z: front + r.lemon.z })
  return pts
}

/**
 * How far from the case's front the camera stands at least so the room's points are in view on
 * a computer, side to side: her basket and the December lemon tree right of the 📖 button's column,
 * and the case's right side (and the tree) in view. Steps back only as far as that needs; the
 * books stay as large as they can. Since the tall bookcase (D-0134) the height no longer pushes the
 * camera back: the view scrolls up and down instead, and at the bottom of the scroll the floor
 * pieces show (frameCase's `scroll`).
 */
export function roomFraming(
  caseWidth: number,
  caseHeight: number,
  aspect: number,
  _headerShare: number,
  room: RoomView,
): { toCase: number; points: P3[]; left: number } {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const front = SHELF.depth / 2
  const points = roomPoints(caseWidth, caseHeight, room.lemonLeft, {
    show: aspect >= SQUARE_ASPECT,
    clear: Math.max(RIGHT_ROOM, ZOOM_CLEAR_PX / Math.max(1, room.widthPx)),
  })
  // the share of the view's half-width left of the 📖 button's column
  const left = Math.min(0.5, (2 * BOOK_BUTTON_CLEAR_PX) / Math.max(1, room.widthPx))
  let d = 0
  // the sides: every pair of points fits between the button's column and the right edge
  const ta = tan * aspect
  for (const a of points)
    for (const b of points) {
      // the zoom buttons' clearance only slides the room left (roomShift); it never steps the camera back
      const ra = RIGHT_ROOM
      const need = ((a.x - b.x) / ta - (1 - 2 * ra) * (front - a.z) - (1 - left) * (front - b.z)) / (2 - 2 * ra - left)
      d = Math.max(d, need)
    }
  return { toCase: d, points, left }
}

/** The camera's x at this distance: as near the case's middle as keeps every point in view. */
function roomShift(points: P3[], toCase: number, aspect: number, left: number): number {
  const ta = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect
  const front = SHELF.depth / 2
  const half = (p: P3) => ta * (toCase + front - p.z)
  const lo = Math.max(...points.map((p) => p.x - (1 - 2 * RIGHT_ROOM) * half(p)))
  const hi = Math.min(...points.map((p) => p.x + (1 - left) * half(p)))
  if (lo > hi) return (lo + hi) / 2
  // the fireplace clear of the zoom buttons (1 Dec): only as far as her corner on the left allows
  const clear = Math.max(...points.map((p) => p.x - (1 - 2 * (p.r ?? RIGHT_ROOM)) * half(p)))
  return THREE.MathUtils.clamp(0, Math.min(clear, hi), hi)
}

/** z of the camera for a framing: in front of the case's front edge */
export const cameraZ = (toCase: number) => toCase + SHELF.depth / 2

/** The eased state of the aim, kept between frames. */
export interface Aim {
  /** the point the camera looks at, eased like the camera so the view never jolts */
  lookX: number | null
  lookY: number | null
  /** vertical parallax offset, eased gently like the sideways one */
  tiltY: number
}

export const newAim = (): Aim => ({ lookX: null, lookY: null, tiltY: 0 })

/**
 * Places the camera for one frame: it eases towards `target` (where the shelf is scrolled and
 * panned to) plus a touch of mouse parallax, and looks straight ahead at the pan (T-0025). The
 * parallax moves only the camera, never the aim, so the view doesn't bob with the mouse.
 */
export function aimCamera(
  camera: THREE.Camera,
  target: { x: number; y: number; z: number },
  aim: Aim,
  parallax: { x: number; y: number },
  dt: number,
) {
  const d = Math.min(dt, 0.05)
  const damp = THREE.MathUtils.damp
  aim.lookX = damp(aim.lookX ?? target.x, target.x, 3, d)
  aim.lookY = damp(aim.lookY ?? target.y, target.y, 6, d)
  aim.tiltY = damp(aim.tiltY, parallax.y, 3, d)
  camera.position.set(
    damp(camera.position.x, target.x + parallax.x, 3, d),
    aim.lookY + aim.tiltY,
    damp(camera.position.z, target.z, 3, d),
  )
  // look straight ahead at the pan and the shelf height (not following the parallax),
  // easing at the same rate as the camera so moving stays level
  camera.lookAt(aim.lookX, aim.lookY, 0)
}

/** what kind of pointer moved last, and whether a finger is on the screen (T-0037, F4) */
export interface PointerInput {
  kind: string
  touching: boolean
}

/**
 * Where the parallax wants the camera: it follows a mouse (or a hovering pen) and a finger while
 * it is down; once the last finger lifts it goes back to the centre, and `aimCamera` eases the
 * camera there. Off while a book is open.
 */
export function parallaxTarget(pointer: { x: number; y: number }, input: PointerInput, on: boolean) {
  if (!on || (input.kind === 'touch' && !input.touching)) return { x: 0, y: 0 }
  return { x: pointer.x * 0.06, y: pointer.y * 0.04 }
}
