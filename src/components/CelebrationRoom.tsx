import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { CASE_BACK, MANTEL_TOP, WALL_FIRE, wallFront, wallSky } from '#/lib/roomWall'
import type { LedgePlan } from '#/lib/roomWall'
import type { RoomTouch } from '#/lib/celebrations'
import { WREATH_ROOM, paint, treeSpot, wreathPlaceOf, wreathTopX } from './ChristmasRoom'
import { LEMON_TOP_ROOM, pumpkin } from './RoomExtras'
import { softBox } from './soft'
import { TAP_SECONDS, flareAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'
import type { Piece, V3 } from './ChristmasRoom'

/**
 * The celebration days in the book room (Hanna, 29 November 2026): one or two small things per
 * celebration, on top of the case, along the front of its crown, in the air above it or (the
 * Sinterklaas shoe) by the fireplace. Built like the Christmas room: soft shapes painted
 * with vertex colours, merged into two geometries (one lit, one that glows by its colour alone),
 * so a celebration adds at most 2 draw calls, no light, no picture and nothing that moves.
 */

export interface CelebrationRoomProps {
  touches: readonly RoomTouch[]
  caseWidth: number
  caseHeight: number
  portrait: boolean
  /** the computer's built-in case, with its higher crown and its columns (D-0161) */
  builtIn?: boolean
  fireplace: boolean
  /** the Christmas room is up: its garland has the crown's front, so no bunting */
  christmas?: boolean
  /** a darts day from 14:00: no fireplace, the shoe stands by the trophy cabinet */
  dartsDay?: boolean
  cabinetTop?: [number, number, number] | null
  /** the Now-reading stack's edges on the crown: nothing stands in it */
  stack?: { left: number; right: number } | null
  /** the mug, when it stands on top of the case: nothing stands on it */
  mugX?: number | null
  /** on an upright phone in December: the small lemon tree on top of the case (D-0131) */
  lemonTop?: number | null
  /** the Advent wreath shows (29 November to 31 December), and whether it found a shelf on the phone */
  wreath?: boolean
  wreathShelf?: boolean
  /** how tall the reading stack stands above the top of the case */
  stackTop?: number
  /** on a computer: who stands where on the little ledge, since nothing stands on its crown (D-0166) */
  ledge?: LedgePlan | null
}

/** How many pieces stand somewhere (on the crown, or the computer's ledge) for these touches: the others hang, float or stand by the fire. */
export function standingPieces(touches: readonly RoomTouch[]): number {
  const t = new Set(touches)
  const two: RoomTouch[] = ['birthday', 'easter', 'summer-holiday', 'autumn-cosy']
  const one: RoomTouch[] = ['kings-day', 'mothers-day', 'fathers-day', 'summer-start', 'pride', 'kinderboekenweek', 'halloween', 'sint-letter', 'winter-start', 'oliebollen']
  return two.filter((x) => t.has(x)).length * 2 + one.filter((x) => t.has(x)).length + (t.has('book-week') || t.has('world-book-day') ? 1 : 0)
}

/** Room the little tree takes on top of the case on an upright phone, from its middle. */
const PHONE_TREE_ROOM = 0.06

/** The pieces on top of the case are drawn this much bigger than their sizes below (UX review: about 1.5x). */
export const TOP_SCALE = 1.5
/** …and this much on the computer's ledge, which hangs nearer to her (D-0166) */
const LEDGE_SCALE = 1.2
/** One Piet peeks out over the fireplace, the chimney; on a darts day he has another place. */
export const peeksAtFire = (p: { fireplace: boolean; dartsDay?: boolean }): boolean => p.fireplace && !p.dartsDay
/** Room each piece on top of the case takes, from its middle. */
const SPOT_ROOM = 0.075
/** …and on an upright phone, where the case is narrow. */
const PHONE_ROOM = 0.055
/** Half the mug's width on top of the case, with a little air. */
const MUG_HALF = 0.05

const gem = (r: number) => new THREE.IcosahedronGeometry(r, 1)
const ball = (r: number) => new THREE.SphereGeometry(r, 12, 8)
const box = (w: number, h: number, d: number) => softBox(w, h, d, Math.min(w, h, d) * 0.22)
const cyl = (r: number, h: number, seg = 14) => new THREE.CylinderGeometry(r, r, h, Math.max(8, seg))
const cone = (r: number, h: number, seg = 12) => new THREE.ConeGeometry(r, h, seg <= 4 ? seg : 12)

const PASTELS = ['#c9b1ea', '#f6c1d1', '#bfe8d4', '#bcd9f2', '#ffe9a8']
const RAINBOW = ['#e86a6a', '#f2a65a', '#f5d76e', '#7cc47f', '#6fa8dc', '#a98bd9']
const ORANGE = ['#f28c28', '#ffb347', '#f28c28', '#ffffff']
const PAPER = ['#f5ecd9', '#e9dcc0', '#fffaf0']
const VALENTINE = ['#f6c1d1', '#f293b5', '#ffffff']
const BRIGHT = ['#f5d76e', '#6fa8dc', '#e86a6a', '#7cc47f']
const FLAME = '#ffe08a'

/** The Sinterklaas shoe stands by the fireplace (CosyExtras' fireplace: its middle 0.34 right of the case). */
const FIRE_X = 0.34
/**
 * With no fireplace and no trophy cabinet, the shoe stands on the floor in front of the case's
 * left foot, right of her dog's toys: its old spot by the case's left corner is where her bowl
 * stands now that the basket has the armchair's place (Hanna, 30 November).
 */
export const SHOE_PLAIN = (side: number, front: number): V3 => [-side + 0.85, 0, front + 0.06]
/**
 * Where the Sinterklaas shoe stands on a computer: by the fireplace, by the trophy cabinet on a darts
 * day, else by the case's left foot. While the Christmas tree stands at the case's right front
 * corner (December), always by the left foot: by the fireplace her dog, sitting beside the shoe,
 * stood in the tree (Hanna, 5 December 2026).
 */
export function shoeSpot(p: Pick<CelebrationRoomProps, 'caseWidth' | 'fireplace' | 'dartsDay' | 'cabinetTop' | 'christmas' | 'builtIn'>): V3 {
  const side = p.caseWidth / 2
  if (p.christmas) return SHOE_PLAIN(side, SHELF.depth / 2)
  if (p.fireplace && !p.dartsDay) return p.builtIn ? [side + WALL_FIRE.x - 0.09, 0, wallFront(true) + 0.2] : [side + FIRE_X - 0.12, 0, CASE_BACK + 0.22]
  if (p.dartsDay && p.cabinetTop) return [p.cabinetTop[0] - 0.14, 0, p.cabinetTop[2] + 0.08]
  return SHOE_PLAIN(side, SHELF.depth / 2)
}
/** The Pieten on a computer are drawn this much bigger, so they read in the room. */
const PIET_K = 1.5

/** The Pieten's colourful outfits: suit, cap, feather (soot smudges only, Hanna's choice). */
export const PIET_OUTFITS: ReadonlyArray<readonly [string, string, string]> = [
  ['#e86a8a', '#7b5ea7', '#f5d76e'],
  ['#6fa8dc', '#f28c28', '#ffffff'],
  ['#7cc47f', '#c94b4b', '#f6c1d1'],
]
const PIET_SKIN = '#f2d2b6'
const SOOT = '#5f5654'

/**
 * A little felt Piet, about 12 cm tall at k = 1: a round head with two soot smudges, a white ruff,
 * a puffy suit, a beret-like cap with a feather. 'sit': on an edge, its legs over the front;
 * 'climb': hugging the case's side, arms up; 'peek': only its head, cap and hands above an edge.
 * `at` is where it sits, hangs or peeks (the edge's top for 'sit' and 'peek').
 */
export function piet(out: Piece[], at: V3, k: number, outfit: readonly [string, string, string], pose: 'sit' | 'climb' | 'peek') {
  const [suit, cap, feather] = outfit
  const P = (x: number, y: number, z: number): V3 => [at[0] + x * k, at[1] + y * k, at[2] + z * k]
  const headY = pose === 'sit' ? 0.075 : pose === 'climb' ? 0.045 : 0.012
  const head = P(0, headY, pose === 'peek' ? -0.004 : 0)
  out.push({ geometry: ball(0.022 * k), color: PIET_SKIN, position: head })
  // soot smudges only: a cheek and the nose tip
  out.push({ geometry: ball(0.006 * k), color: SOOT, position: [head[0] + 0.011 * k, head[1] - 0.006 * k, head[2] + 0.018 * k], scale: [1.3, 0.8, 0.4] })
  out.push({ geometry: ball(0.004 * k), color: SOOT, position: [head[0] - 0.006 * k, head[1] + 0.004 * k, head[2] + 0.02 * k], scale: [1.2, 0.8, 0.4] })
  // eyes
  for (const ex of [-0.008, 0.008]) out.push({ geometry: ball(0.0028 * k), color: '#2b2230', position: [head[0] + ex * k, head[1] + 0.003 * k, head[2] + 0.02 * k] })
  // the cap, tilted a little, and its feather
  out.push({ geometry: ball(0.025 * k), color: cap, position: [head[0] + 0.003 * k, head[1] + 0.018 * k, head[2] - 0.002 * k], scale: [1, 0.38, 1], rotation: [0, 0, -0.25] })
  out.push({ geometry: cone(0.005 * k, 0.04 * k, 5), color: feather, position: [head[0] - 0.016 * k, head[1] + 0.034 * k, head[2] - 0.006 * k], rotation: [0.2, 0, 0.7] })
  if (pose === 'peek') {
    // two hands holding on to the edge
    for (const hx of [-0.024, 0.024]) out.push({ geometry: ball(0.007 * k), color: PIET_SKIN, position: P(hx, 0.004, 0.012) })
    return
  }
  // the white ruff and the puffy suit
  out.push({ geometry: cyl(0.02 * k, 0.006 * k, 10), color: '#fffaf0', position: [head[0], head[1] - 0.022 * k, head[2]] })
  const body = P(0, headY - 0.045, 0)
  out.push({ geometry: ball(0.022 * k), color: suit, position: body, scale: [1, 1.15, 0.9] })
  if (pose === 'sit') {
    // legs forward over the edge, then down; arms resting at its sides
    for (const lx of [-0.01, 0.01]) {
      out.push({ geometry: cyl(0.0065 * k, 0.03 * k, 6), color: suit, position: P(lx, 0.012, 0.022), rotation: [Math.PI / 2, 0, 0] })
      out.push({ geometry: cyl(0.0065 * k, 0.025 * k, 6), color: suit, position: P(lx, -0.002, 0.038) })
      out.push({ geometry: ball(0.0075 * k), color: '#3b3346', position: P(lx, -0.016, 0.041), scale: [1, 0.7, 1.3] })
    }
    for (const ax of [-0.024, 0.024]) {
      out.push({ geometry: cyl(0.0055 * k, 0.03 * k, 6), color: suit, position: P(ax, 0.03, 0.004), rotation: [0, 0, ax > 0 ? 0.3 : -0.3] })
      out.push({ geometry: ball(0.0065 * k), color: PIET_SKIN, position: P(ax * 1.2, 0.015, 0.006) })
    }
    return
  }
  // climbing: arms up holding on, legs a little apart below
  for (const ax of [-0.018, 0.018]) {
    out.push({ geometry: cyl(0.0055 * k, 0.035 * k, 6), color: suit, position: P(ax, headY + 0.006, 0.006), rotation: [0, 0, ax > 0 ? -0.35 : 0.35] })
    out.push({ geometry: ball(0.0065 * k), color: PIET_SKIN, position: P(ax * 1.45, headY + 0.024, 0.008) })
  }
  for (const lx of [-0.01, 0.012]) {
    out.push({ geometry: cyl(0.0065 * k, 0.035 * k, 6), color: suit, position: P(lx, headY - 0.078, 0), rotation: [0, 0, lx > 0 ? -0.15 : 0.15] })
    out.push({ geometry: ball(0.0075 * k), color: '#3b3346', position: P(lx * 1.3, headY - 0.097, 0.004), scale: [1, 0.7, 1.3] })
  }
}

/** The bunting hangs this far in front of the shelf's front: past the crown's widest moulding (0.055). */
export const BUNTING_OUT = 0.065

function heart(out: Piece[], at: V3, r: number, color: string) {
  out.push({ geometry: ball(r), color, position: [at[0] - r * 0.6, at[1], at[2]] })
  out.push({ geometry: ball(r), color, position: [at[0] + r * 0.6, at[1], at[2]] })
  out.push({ geometry: cone(r * 1.45, r * 1.9, 8), color, position: [at[0], at[1] - r * 1.05, at[2]], rotation: [Math.PI, 0, 0] })
}

function candle(solid: Piece[], glow: Piece[], at: V3, h: number, color = '#f5ecd9') {
  solid.push({ geometry: cyl(0.009, h, 7), color, position: [at[0], at[1] + h / 2, at[2]] })
  glow.push({ geometry: cone(0.006, 0.018, 6), color: FLAME, position: [at[0], at[1] + h + 0.011, at[2]] })
}

export function celebrationPieces(p: CelebrationRoomProps): { solid: Piece[]; glow: Piece[] } {
  const solid: Piece[] = []
  const glow: Piece[] = []
  const t = new Set(p.touches)
  if (!t.size) return { solid, glow }
  const side = p.caseWidth / 2
  const front = SHELF.depth / 2
  const crown = crownHeight(!!p.builtIn)
  const top = p.caseHeight + crown
  // spots on top of the case, clear of the reading stack and the mug; set back a little, behind
  // where the Christmas decorations stand. On a computer from the left end inwards; on an upright
  // phone from the right end inwards, where the first view shows them beside the stack (UX review)
  const stack = p.stack ?? null
  // an upright phone's case is narrow (about 0.6 wide): the pieces get a tighter fit there
  const room = p.portrait ? PHONE_ROOM : SPOT_ROOM
  // what else stands on top of the case: the Advent wreath (when it isn't on the mantel, the
  // cabinet or a shelf) and, on an upright phone, the little Christmas tree (tester)
  const blocked: Array<[number, number]> = []
  if (p.wreath && wreathPlaceOf({ portrait: p.portrait, fireplace: p.fireplace, cabinetTop: p.cabinetTop, wreathShelf: p.wreathShelf ? { x: 0, y: 0, z: 0 } : null }) === 'top') {
    const wx = wreathTopX({ caseWidth: p.caseWidth, stack })
    blocked.push([wx - WREATH_ROOM, wx + WREATH_ROOM])
  }
  if (p.lemonTop != null) blocked.push([p.lemonTop - LEMON_TOP_ROOM, p.lemonTop + LEMON_TOP_ROOM])
  if (p.christmas && p.portrait) {
    const tree = treeSpot(p.caseWidth, p.caseHeight, true)
    blocked.push([tree.x - PHONE_TREE_ROOM, tree.x + PHONE_TREE_ROOM])
  }
  const free = (x: number) =>
    !(stack && x + room > stack.left - 0.01 && x - room < stack.right + 0.01) &&
    !(p.mugX != null && Math.abs(x - p.mugX) < room + MUG_HALF) &&
    !blocked.some(([l, r]) => x + room > l && x - room < r) &&
    (p.portrait || Math.abs(x) >= 0.15)
  // on an upright phone in the Christmas season the top is full (stack, wreath, tree and the door
  // decorations): the pieces stand on top of the reading stack instead, at its right end, where
  // they cover nothing of the tree or the wreath (tester)
  const onStack = !!(p.portrait && p.christmas && stack && p.stackTop)
  const spots: number[] = []
  const step = room * 2 + 0.01
  if (onStack) for (let x = stack!.right - 0.06; x > stack!.left + 0.04 && spots.length < 3; x -= 0.09) spots.push(x)
  else if (p.portrait) for (let x = side - room - 0.01; x > -side + room && spots.length < 4; x -= 0.005) free(x) && (!spots.length || spots.at(-1)! - x >= step) && spots.push(x)
  else for (let x = -side + 0.1; x < side - 0.15 && spots.length < 4; x += step / 2) free(x) && (!spots.length || x - spots.at(-1)! >= step) && spots.push(x)
  let next = 0
  // each spot's pieces are drawn TOP_SCALE bigger round the spot (end() closes the group)
  let group: { at: V3; s: number; g: number; k: number } | null = null
  const end = () => {
    if (!group) return
    const { at, s, g, k } = group
    for (const piece of [...solid.slice(s), ...glow.slice(g)]) {
      const pos = piece.position ?? at
      piece.position = [at[0] + (pos[0] - at[0]) * k, at[1] + (pos[1] - at[1]) * k, at[2] + (pos[2] - at[2]) * k]
      piece.scale = (piece.scale ?? [1, 1, 1]).map((v) => v * k) as V3
    }
    group = null
  }
  const spot = (): V3 => {
    end()
    // on a computer nothing stands on the crown: on the little ledge (D-0166)
    if (p.ledge) {
      const places = p.ledge.big
      const at: V3 = [...(places[next++ % places.length] ?? wallSky(p.caseWidth))]
      group = { at, s: solid.length, g: glow.length, k: LEDGE_SCALE }
      return at
    }
    // no free spot at all (a phone with a wide stack and the mug on top): at the front edge of the
    // top at the right end, where it shows in front of what stands behind it
    const at: V3 = onStack
      ? [spots[next++ % spots.length], top + p.stackTop!, 0]
      : spots.length
        ? [spots[next++ % spots.length], top, -0.05]
        : [p.portrait ? side - room : -side + 0.1, top, p.portrait ? front - 0.03 : -0.05]
    // on the stack a little smaller, so they fit on its top book
    group = { at, s: solid.length, g: glow.length, k: onStack ? 1 : TOP_SCALE }
    return at
  }
  // in the air just above the case (low enough to stay below the page's filter row at 1280), left
  // of the middle (the weather window hangs right of it), and
  // never above the reading stack, which stands tall there (UX review)
  const skyX = -side * 0.55
  const sky: V3 = p.builtIn ? wallSky(p.caseWidth) : [stack && skyX + 0.2 > stack.left && skyX - 0.2 < stack.right ? stack.right + 0.16 : skyX, top + 0.24, 0]

  // ---- bunting along the front of the crown: one string, from the first celebration that has one
  const bunting = t.has('birthday')
    ? PASTELS
    : t.has('pride')
      ? RAINBOW
      : t.has('kings-day')
        ? ORANGE
        : t.has('valentine')
          ? VALENTINE
          : t.has('world-book-day') || t.has('book-week')
            ? PAPER
            : t.has('kinderboekenweek')
              ? BRIGHT
              : null
  if (bunting && !p.christmas) {
    const flags = Math.max(7, Math.round(p.caseWidth / 0.14))
    const y = p.caseHeight + crown * 0.7
    // just in front of the crown's widest moulding (it reaches 0.055 past the shelf's front), so it shows (UX review)
    const z = front + BUNTING_OUT
    solid.push({ geometry: box(p.caseWidth + 0.1, 0.003, 0.003), color: '#d8cbb8', position: [0, y + 0.014, z] })
    for (let i = 0; i < flags; i++) {
      const x = -side + ((i + 0.5) / flags) * p.caseWidth
      solid.push({ geometry: cone(0.03, 0.055, 3), color: bunting[i % bunting.length], position: [x, y - 0.014, z + 0.002], rotation: [Math.PI, 0, 0], scale: [1, 1, 0.25] })
    }
  }

  // ---- her birthday: a cake with candles, pastel balloons
  end()
  if (t.has('birthday')) {
    const at = spot()
    solid.push({ geometry: cyl(0.05, 0.04, 12), color: '#f6c1d1', position: [at[0], at[1] + 0.02, at[2]] })
    solid.push({ geometry: cyl(0.052, 0.008, 12), color: '#fffaf0', position: [at[0], at[1] + 0.042, at[2]] })
    for (const dx of [-0.025, 0, 0.025]) candle(solid, glow, [at[0] + dx, at[1] + 0.046, at[2]], 0.03, '#c9b1ea')
    const b = spot()
    PASTELS.slice(0, 3).forEach((c, i) => {
      const bx = b[0] + (i - 1) * 0.045
      const by = b[1] + 0.12 + (i % 2) * 0.03
      solid.push({ geometry: ball(0.035), color: c, position: [bx, by, b[2]], scale: [1, 1.25, 1] })
      solid.push({ geometry: cyl(0.0015, by - b[1] - 0.04, 4), color: '#bbb', position: [bx, b[1] + (by - b[1] - 0.04) / 2, b[2]] })
    })
  }

  // ---- Valentine's Day: soft pink hearts floating above the case
  end()
  if (t.has('valentine')) {
    ;[
      [-0.12, 0.05, 0.03],
      [0, 0.12, 0.024],
      [0.12, 0.02, 0.028],
    ].forEach(([dx, dy, r], i) => heart(solid, [sky[0] + dx, sky[1] - 0.1 + dy, sky[2]], r, VALENTINE[i % 2]))
  }

  // ---- Book Week and World Book Day: a little stack of books (and a paper banner for World Book Day)
  end()
  if (t.has('book-week') || t.has('world-book-day')) {
    const at = spot()
    ;['#c9b1ea', '#bfe8d4', '#f6c1d1'].forEach((c, i) => solid.push({ geometry: box(0.09 - i * 0.01, 0.018, 0.065), color: c, position: [at[0], at[1] + 0.009 + i * 0.018, at[2]], rotation: [0, i * 0.2, 0] }))
    end()
    if (t.has('world-book-day')) solid.push({ geometry: box(0.3, 0.05, 0.004), color: '#fffaf0', position: p.builtIn ? sky : [0, top + 0.12, -0.06] })
  }

  // ---- Easter: tulips in a vase and a small basket of pastel eggs
  end()
  if (t.has('easter')) {
    const at = spot()
    solid.push({ geometry: cyl(0.02, 0.05, 8), color: '#bcd9f2', position: [at[0], at[1] + 0.025, at[2]] })
    ;['#f293b5', '#ffe9a8', '#c9b1ea'].forEach((c, i) => {
      const dx = (i - 1) * 0.015
      solid.push({ geometry: cyl(0.002, 0.07, 4), color: '#5e8f5f', position: [at[0] + dx, at[1] + 0.085, at[2]] })
      solid.push({ geometry: cone(0.012, 0.025, 6), color: c, position: [at[0] + dx, at[1] + 0.13, at[2]], rotation: [Math.PI, 0, 0] })
    })
    const b = spot()
    solid.push({ geometry: new THREE.CylinderGeometry(0.045, 0.035, 0.03, 20), color: '#c9a36b', position: [b[0], b[1] + 0.015, b[2]] })
    PASTELS.forEach((c, i) => solid.push({ geometry: ball(0.012), color: c, position: [b[0] + Math.cos(i * 1.3) * 0.022, b[1] + 0.035, b[2] + Math.sin(i * 1.3) * 0.018], scale: [1, 1.3, 1] }))
  }

  // ---- King's Day: an orange crown
  end()
  if (t.has('kings-day')) {
    const at = spot()
    solid.push({ geometry: new THREE.CylinderGeometry(0.035, 0.035, 0.025, 20, 1, true), color: '#f28c28', position: [at[0], at[1] + 0.0125, at[2]] })
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      solid.push({ geometry: cone(0.009, 0.025, 4), color: '#ffb347', position: [at[0] + Math.cos(a) * 0.033, at[1] + 0.037, at[2] + Math.sin(a) * 0.033] })
    }
  }

  // ---- Mother's Day: a vase of flowers; Father's Day: a little top hat
  end()
  if (t.has('mothers-day')) {
    const at = spot()
    solid.push({ geometry: cyl(0.018, 0.05, 8), color: '#f5ecd9', position: [at[0], at[1] + 0.025, at[2]] })
    PASTELS.slice(0, 4).forEach((c, i) => solid.push({ geometry: gem(0.012), color: c, position: [at[0] + (i - 1.5) * 0.012, at[1] + 0.07 + (i % 2) * 0.01, at[2]] }))
  }
  end()
  if (t.has('fathers-day')) {
    const at = spot()
    solid.push({ geometry: cyl(0.04, 0.004, 12), color: '#3b3346', position: [at[0], at[1] + 0.002, at[2]] })
    solid.push({ geometry: cyl(0.024, 0.05, 12), color: '#3b3346', position: [at[0], at[1] + 0.029, at[2]] })
    solid.push({ geometry: cyl(0.0245, 0.008, 12), color: '#c9b1ea', position: [at[0], at[1] + 0.012, at[2]] })
  }

  // ---- the first day of summer and the summer holiday: the sun up high; a beach towel and ball
  end()
  if (t.has('summer-start')) {
    glow.push({ geometry: ball(0.06), color: '#ffe28a', position: sky })
    const at = spot()
    solid.push({ geometry: cyl(0.045, 0.004, 12), color: '#e9cf8f', position: [at[0], at[1] + 0.002, at[2]] })
    solid.push({ geometry: ball(0.022), color: '#e9cf8f', position: [at[0], at[1] + 0.004, at[2]], scale: [1, 0.8, 1] })
    solid.push({ geometry: cyl(0.0225, 0.006, 12), color: '#f293b5', position: [at[0], at[1] + 0.01, at[2]] })
  }
  end()
  if (t.has('summer-holiday')) {
    const at = spot()
    ;['#6fa8dc', '#ffffff', '#6fa8dc', '#ffffff'].forEach((c, i) => solid.push({ geometry: box(0.025, 0.004, 0.07), color: c, position: [at[0] - 0.0375 + i * 0.025, at[1] + 0.002, at[2]] }))
    const b = spot()
    solid.push({ geometry: ball(0.025), color: '#e86a6a', position: [b[0], b[1] + 0.025, b[2]] })
    solid.push({ geometry: ball(0.0255), color: '#ffffff', position: [b[0], b[1] + 0.025, b[2]], scale: [0.35, 1, 1] })
  }

  // ---- Pride: a small rainbow of books standing on top
  end()
  if (t.has('pride')) {
    const at = spot()
    RAINBOW.forEach((c, i) => solid.push({ geometry: box(0.012, 0.07, 0.05), color: c, position: [at[0] - 0.036 + i * 0.0135, at[1] + 0.035, at[2]] }))
  }

  // ---- Kinderboekenweek: a teddy bear
  end()
  if (t.has('kinderboekenweek')) {
    const at = spot()
    const bear = '#b8875a'
    solid.push({ geometry: ball(0.03), color: bear, position: [at[0], at[1] + 0.03, at[2]] })
    solid.push({ geometry: ball(0.022), color: bear, position: [at[0], at[1] + 0.075, at[2]] })
    for (const dx of [-0.017, 0.017]) solid.push({ geometry: ball(0.009), color: bear, position: [at[0] + dx, at[1] + 0.094, at[2]] })
    solid.push({ geometry: ball(0.008), color: '#f5ecd9', position: [at[0], at[1] + 0.072, at[2] + 0.02] })
  }

  // ---- autumn cosy week: three candles and a folded blanket
  end()
  if (t.has('autumn-cosy')) {
    const at = spot()
    ;[0.05, 0.035, 0.04].forEach((h, i) => candle(solid, glow, [at[0] + (i - 1) * 0.025, at[1], at[2]], h))
    const b = spot()
    ;['#c98b6b', '#e6b89c', '#c98b6b'].forEach((c, i) => solid.push({ geometry: box(0.08, 0.012, 0.06), color: c, position: [b[0], b[1] + 0.006 + i * 0.012, b[2]] }))
  }

  // ---- Halloween, cosy never scary: carved pumpkins with a glow inside, a friendly ghost; bats at night
  end()
  if (t.has('halloween')) {
    const at = spot()
    ;[
      [0, 0.03],
      [0.05, 0.022],
    ].forEach(([dx, r]) => {
      for (const piece of pumpkin(r * 1.15, 0, 0, '#f28c28', dx * 9)) solid.push({ ...piece, position: [at[0] + dx + piece.position![0], at[1] + piece.position![1], at[2] + piece.position![2]] })
      for (const ex of [-0.35, 0.35]) glow.push({ geometry: gem(r * 0.18), color: FLAME, position: [at[0] + dx + ex * r, at[1] + r * 0.95, at[2] + r * 1.05] })
    })
    end()
    const g: V3 = [sky[0] + 0.1, sky[1] - 0.05, sky[2]]
    solid.push({ geometry: ball(0.035), color: '#fbfaff', position: g })
    solid.push({ geometry: cone(0.036, 0.07, 9), color: '#fbfaff', position: [g[0], g[1] - 0.04, g[2]] })
    for (const ex of [-0.012, 0.012]) solid.push({ geometry: ball(0.005), color: '#3b3346', position: [g[0] + ex, g[1] + 0.005, g[2] + 0.032] })
    solid.push({ geometry: ball(0.004), color: '#f293b5', position: [g[0], g[1] - 0.01, g[2] + 0.034] })
  }
  end()
  if (t.has('halloween-night')) {
    ;[
      [-0.2, 0.05],
      [0.05, 0.1],
      [0.22, 0.02],
    ].forEach(([dx, dy]) => {
      const at: V3 = [sky[0] + dx, sky[1] + dy, sky[2] - 0.05]
      solid.push({ geometry: ball(0.008), color: '#4a3f5c', position: at })
      for (const s of [-1, 1]) solid.push({ geometry: cone(0.012, 0.03, 3), color: '#4a3f5c', position: [at[0] + s * 0.02, at[1], at[2]], rotation: [0, 0, (s * Math.PI) / 2], scale: [1, 1, 0.2] })
    })
  }

  // ---- Sinterklaas: a little bowl of pepernoten (Hanna, 30 November: in place of the chocolate letter);
  // on 5 December a shoe with a carrot and pepernoten, the next morning a surprise in it
  end()
  if (t.has('sint-letter')) {
    const at = spot()
    solid.push({ geometry: new THREE.CylinderGeometry(0.04, 0.026, 0.022, 20), color: '#f6c1d1', position: [at[0], at[1] + 0.011, at[2]] })
    // a small heap: a ring of pepernoten and a few on top
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7
      const r = i < 6 ? 0.022 : 0.009
      solid.push({ geometry: gem(0.008), color: i % 2 ? '#a8743f' : '#93622f', position: [at[0] + Math.cos(a) * r, at[1] + (i < 6 ? 0.026 : 0.034), at[2] + Math.sin(a) * r] })
    }
  }
  end()
  if (t.has('sint-shoe')) {
    const shoe: V3 = p.portrait ? spot() : shoeSpot(p)
    const k = p.portrait ? 0.6 : 1
    solid.push({ geometry: box(0.06 * k, 0.025 * k, 0.11 * k), color: '#8a5a3c', position: [shoe[0], shoe[1] + 0.0125 * k, shoe[2]] })
    solid.push({ geometry: box(0.06 * k, 0.04 * k, 0.04 * k), color: '#8a5a3c', position: [shoe[0], shoe[1] + 0.04 * k, shoe[2] - 0.035 * k] })
    if (t.has('sint-surprise')) {
      solid.push({ geometry: box(0.035 * k, 0.03 * k, 0.035 * k), color: '#c9b1ea', position: [shoe[0], shoe[1] + 0.04 * k, shoe[2] + 0.02 * k] })
      solid.push({ geometry: box(0.037 * k, 0.006 * k, 0.037 * k), color: '#f6c1d1', position: [shoe[0], shoe[1] + 0.05 * k, shoe[2] + 0.02 * k] })
    } else if (t.has('sint-gift')) {
      // the morning after a shoe evening: a chocolate coin in gold foil and a tiny wrapped something
      solid.push({ geometry: cyl(0.016 * k, 0.004 * k, 12), color: '#e2b53c', position: [shoe[0] - 0.01 * k, shoe[1] + 0.05 * k, shoe[2] + 0.02 * k], rotation: [Math.PI / 2.4, 0, 0] })
      solid.push({ geometry: box(0.022 * k, 0.018 * k, 0.022 * k), color: '#f6c1d1', position: [shoe[0] + 0.012 * k, shoe[1] + 0.035 * k, shoe[2] + 0.025 * k] })
      solid.push({ geometry: box(0.024 * k, 0.004 * k, 0.006 * k), color: '#c9b1ea', position: [shoe[0] + 0.012 * k, shoe[1] + 0.045 * k, shoe[2] + 0.025 * k] })
    } else {
      solid.push({ geometry: cone(0.008 * k, 0.06 * k, 6), color: '#f28c28', position: [shoe[0], shoe[1] + 0.035 * k, shoe[2] + 0.02 * k], rotation: [Math.PI / 2.6, 0, 0] })
    }
    for (let i = 0; i < 7; i++) solid.push({ geometry: gem(0.006 * k), color: '#a8743f', position: [shoe[0] + Math.cos(i * 2.1) * 0.06 * k, shoe[1] + 0.005, shoe[2] + 0.07 * k + Math.sin(i * 2.1) * 0.02 * k] })
  }

  // ---- Sinterklaas: little felt Pieten (Hanna, 5 December 2026): one climbing the case's left side,
  // one sitting on top with its legs over the front, and one peeking out above the fireplace (the
  // chimney); on an upright phone only the one on top. Part of the one merged geometry: no draw call more.
  end()
  if (t.has('sint-pieten')) {
    // on top, at the end the other pieces don't start from (a computer fills from the left, a phone from the right)
    piet(solid, p.ledge?.piet ? p.ledge.piet : p.portrait ? [-side + 0.07, top, front - 0.035] : [side - 0.14, top, front - 0.05], p.portrait ? 0.75 : PIET_K, PIET_OUTFITS[0], 'sit')
    if (!p.portrait) {
      // low enough on the case's side to be in the first view of the tall computer case
      // (on a computer he climbs the alcove's edge, D-0166)
      piet(solid, p.builtIn ? [-side - 0.1, Math.min(p.caseHeight * 0.52, 0.74), wallFront(true) + 0.042] : [-side - 0.03, Math.min(p.caseHeight * 0.52, 0.78), front - 0.08], PIET_K, PIET_OUTFITS[1], 'climb')
      if (peeksAtFire(p)) piet(solid, p.builtIn ? [side + WALL_FIRE.x + 0.06, MANTEL_TOP, wallFront(true) + 0.05] : [side + FIRE_X + 0.06, MANTEL_TOP, CASE_BACK + 0.06], PIET_K, PIET_OUTFITS[2], 'peek')
      else piet(solid, p.builtIn ? (p.cabinetTop ? [p.cabinetTop[0] + 0.1, p.cabinetTop[1], p.cabinetTop[2] - 0.03] : p.ledge!.peek!) : [side - 0.4, top, -0.11], PIET_K, PIET_OUTFITS[2], 'peek')
    }
  }

  // ---- the first day of winter: extra candles for the longest night
  end()
  if (t.has('winter-start')) {
    const at = spot()
    ;[0.06, 0.045, 0.035, 0.05].forEach((h, i) => candle(solid, glow, [at[0] + (i - 1.5) * 0.022, at[1], at[2]], h))
  }

  // ---- New Year: a bowl of oliebollen; fireworks over the room
  end()
  if (t.has('oliebollen')) {
    const at = spot()
    solid.push({ geometry: new THREE.CylinderGeometry(0.045, 0.03, 0.025, 20), color: '#bcd9f2', position: [at[0], at[1] + 0.0125, at[2]] })
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25
      const pos: V3 = [at[0] + Math.cos(a) * 0.018 * (i ? 1 : 0), at[1] + 0.035 + (i ? 0 : 0.012), at[2] + Math.sin(a) * 0.016 * (i ? 1 : 0)]
      solid.push({ geometry: ball(0.014), color: '#a8743f', position: pos })
      solid.push({ geometry: gem(0.004), color: '#ffffff', position: [pos[0], pos[1] + 0.013, pos[2]] })
    }
  }
  end()
  if (t.has('fireworks')) {
    ;[
      [sky[0] - 0.15, sky[1] + 0.05, '#f6c1d1'],
      [sky[0] + 0.12, sky[1] + 0.15, '#ffe28a'],
      [sky[0] + 0.3, sky[1] - 0.02, '#bfe8d4'],
    ].forEach(([cx, cy, c]) => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        glow.push({ geometry: gem(0.007), color: c as string, position: [(cx as number) + Math.cos(a) * 0.07, (cy as number) + Math.sin(a) * 0.07, sky[2] - 0.05] })
      }
      glow.push({ geometry: gem(0.01), color: '#ffffff', position: [cx as number, cy as number, sky[2] - 0.05] })
    })
  }
  end()
  return { solid, glow }
}

export function CelebrationRoom(props: CelebrationRoomProps) {
  const key = `${props.touches.join(',')}|${props.caseWidth}|${props.caseHeight}|${props.portrait}|${props.builtIn}|${props.fireplace}|${props.christmas}|${props.dartsDay}|${props.cabinetTop?.join(',')}|${props.stack?.left}|${props.stack?.right}|${props.mugX}|${props.lemonTop}|${props.wreath}|${props.wreathShelf}|${props.stackTop}|${JSON.stringify(props.ledge ?? null)}`
  const g = useMemo(() => {
    const { solid, glow } = celebrationPieces(props)
    return { solid: paint(solid), glow: paint(glow) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      g.solid?.dispose()
      g.glow?.dispose()
    },
    [g],
  )
  const m = useMemo(
    () => ({
      solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  // a tap: the lights and the baubles glint (T-0287)
  const all = useRef<THREE.Group>(null)
  useRoomTap('celebration', {
    object: all,
    seconds: TAP_SECONDS.sway,
    move: (k) => {
      m.glow.color.setScalar(1 + 0.7 * flareAt(k))
      m.solid.color.setScalar(1 + 0.25 * flareAt(k))
    },
  })
  return (
    <group ref={all}>
      {g.solid && <mesh geometry={g.solid} material={m.solid} castShadow receiveShadow />}
      {g.glow && <mesh geometry={g.glow} material={m.glow} />}
    </group>
  )
}
