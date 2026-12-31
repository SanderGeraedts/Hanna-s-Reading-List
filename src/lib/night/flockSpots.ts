import type { Sheep } from '../garden/sheep'
import { QUILT_COLS, quiltRows } from './quiltYarn'

/**
 * Where everything on the 🌙 Night page's hill stands, in the scene's own units (T-0276 Design §5).
 * Pure numbers: the drawing, the share picture and the moving sheep all read the same places.
 */

export interface HillShape {
  w: number
  h: number
  /** how much of the height is sky */
  skyPart?: number
  /** nobody stands within this of the drawing's bottom (the share picture has its line there) */
  foot?: number
  /** how many squares this year's quilt has; null without a quilt */
  squares: number | null
}

export function nightHill({ w: W, h: H, skyPart = 0.54, foot = 10, squares }: HillShape) {
  const phone = W < H
  const top = H * (skyPart + 0.06)
  /** the hill's edge: a soft rise */
  const ground = (x: number) => top + 28 - 18 * Math.sin((x / W) * Math.PI)
  // the fence a quarter in, the night stage on the right
  const fence = { x: W * (phone ? 0.24 : 0.22), y: 0, scale: phone ? 1.35 : 1.5 }
  fence.y = ground(fence.x) + 30
  // (in the square picture a little further in, so its shell is whole)
  const stage = { x: phone ? W * 0.8 : Math.min(W * 0.82, W - 118), y: 0, w: phone ? 112 : 210 }
  stage.y = ground(stage.x) + (phone ? 52 : 46)
  // the patchwork quilt lying on the grass at the front left (Hanna, 4 December 2026): drawn flat,
  // then laid down in perspective (squashed and leaning); in January just an empty blanket edge
  const size = phone ? 22 : 34
  const box = squares === null ? { w: 0, h: 0 } : { w: QUILT_COLS * size, h: Math.max(1, quiltRows(squares)) * size }
  const lean = 0.35
  const squash = 0.5
  const quilt = {
    size,
    box,
    lean,
    squash,
    x: W * (phone ? 0.05 : 0.04) + lean * box.h,
    y: Math.min(H - (phone ? 52 : 14) - squash * box.h, ground(fence.x) + (phone ? 58 : 54)),
  }
  return { W, H, phone, skyPart, foot, top, ground, fence, stage, quilt }
}
export type NightHill = ReturnType<typeof nightHill>

/**
 * Where the night instruments stand, the back ones first: up to four (six on a computer) in front, the others a little
 * smaller behind them. On a phone no more than four of those fit beside each other: from the ninth on both rows are
 * smaller, with as many in front as behind.
 */
export function instrumentSpots({ W, phone, stage }: NightHill, n: number): { x: number; y: number; scale: number }[] {
  const many = phone && n > 8
  const front = many ? Math.ceil(n / 2) : Math.min(n, phone ? 4 : 6)
  const row = (count: number, span: number, dy: number, scale: number) =>
    Array.from({ length: count }, (_, k) => {
      // a narrow scene cuts the shell off: the last instrument still stands in it whole
      return { x: Math.min(stage.x + (count === 1 ? 0 : (k / (count - 1) - 0.5) * stage.w * span), W - 15 * scale), y: stage.y + dy, scale }
    })
  const [large, small] = many ? [0.66, 0.56] : phone ? [0.85, 0.68] : [1.25, 1]
  return [...row(n - front, many ? 0.68 : 0.55, many ? -11 : -10, small), ...row(front, 0.8, 2, large)]
}

/** The jump runs from this far left of the fence to this far right of it, and this high. */
export const JUMP = { from: -50, to: 40, up: 26 } as const

export type FlockPose = 'stand' | 'graze'
export interface FlockSpot {
  /** where its feet stand */
  x: number
  y: number
  /** how wide the sheep itself is */
  w: number
  /** it looks to the left */
  flip: boolean
  pose: FlockPose
}

const SIDE = 14

/** The widths to start from and how far the rows lie apart: fewer sheep are bigger. */
const sizeFor = (n: number, phone: boolean) =>
  n <= 10 ? { w0: phone ? 50 : 62, gap: 1 } : n <= 20 ? { w0: phone ? 44 : 54, gap: 0.8 } : { w0: phone ? 38 : 46, gap: 0.62 }

/** The most room between the rows of a flock that is small enough to stand closer. */
const ROOMY = 0.8

const jumperWidth = (w0: number) => w0 * 0.9

function rows(hill: NightHill, n: number, w0: number, gap: number): FlockSpot[] | null {
  const { W, H, foot, ground, fence, stage, quilt } = hill
  const spots: FlockSpot[] = []
  // a row keeps clear of these while its sheep would reach over them: how far to the right they
  // go, how far down, and how much of a sheep's height counts
  const left = [
    { r: fence.x + 16 * fence.scale, b: fence.y, tall: 0.1 },
    // where the newest sheep lands, kept free always, so nobody has to move when it jumps
    { r: fence.x + JUMP.to + jumperWidth(w0) / 2, b: fence.y, tall: 0.1 },
    // the dog on the quilt stays in sight
    ...(quilt.box.w ? [{ r: quilt.x + quilt.box.w, b: quilt.y + quilt.squash * quilt.box.h - 6, tall: 0.9 }] : []),
  ]
  const stageLeft = stage.x - stage.w / 2 - 4
  const stageBottom = stage.y + 12
  for (let row = 0; spots.length < n; row++) {
    const w = w0 * Math.min(1.12, 0.84 + row * 0.06)
    const down = 26 + row * w0 * gap
    const y = ground(W / 2) + down
    if (y > H - foot) return null
    let from = SIDE
    let to = W - SIDE
    for (const l of left) if (y - w * l.tall < l.b) from = Math.max(from, l.r + 2)
    if (y - w * 0.75 < stageBottom) to = Math.min(to, stageLeft)
    const per = Math.floor((to - from) / (w * 1.06))
    if (per < 1) continue
    const step = (to - from) / per
    const take = Math.min(per, n - spots.length)
    for (let c = 0; c < take; c++) {
      const i = spots.length
      // every other row a little aside, so nobody stands in a straight line; a last row that isn't
      // full stands in the middle of its room
      const shift = per > 1 ? (row % 2 ? 0.12 : -0.08) : 0
      const x = from + step * (c + 0.5 + (per - take) / 2 + shift)
      spots.push({
        x: Math.min(to - w / 2, Math.max(from + w / 2, x)),
        y: Math.min(H - foot + 5, ground(x) + down + ((i * 7) % 5) - 2),
        w,
        flip: i % 3 === 1,
        pose: i % 3 === 0 ? 'graze' : 'stand',
      })
    }
  }
  return spots
}

/** A place for each of `n` sheep, the back ones first. If they don't all fit, they get smaller until they do. */
export function flockSpots(hill: NightHill, n: number): { spots: FlockSpot[]; w0: number } {
  const { w0: start, gap } = sizeFor(n, hill.phone)
  for (let w0 = start; w0 > 8; w0 -= 2) {
    if (!rows(hill, n, w0, gap)) continue
    // a full month on a computer spreads over the lower hill, so the ones at the back are seen too
    for (let wide = hill.phone ? gap : Math.max(gap, ROOMY); ; wide -= 0.02) {
      const spots = rows(hill, n, w0, Math.max(gap, wide))
      if (spots) return { spots, w0 }
    }
  }
  return { spots: [], w0: 8 }
}

export interface PlacedSheep extends FlockSpot {
  sheep: Sheep
}

/** The whole flock on the hill. While the newest jumps, its own place stays empty and it stands at the fence. */
export function placeFlock(hill: NightHill, sheep: readonly Sheep[], jumping = false): { flock: PlacedSheep[]; jumper: PlacedSheep | null } {
  const { spots, w0 } = flockSpots(hill, sheep.length)
  const flock = sheep.map((s, i) => ({ sheep: s, ...spots[i] }))
  if (!jumping || !flock.length) return { flock, jumper: null }
  const { sheep: newest } = flock.pop()!
  return { flock, jumper: { sheep: newest, x: hill.fence.x, y: hill.fence.y, w: jumperWidth(w0), flip: false, pose: 'stand' } }
}

/** The sheep that move: the five at the front, or the four at the front and the one that jumps (D-0153). */
export const MOVERS = 5
export function moversOf({ flock, jumper }: { flock: readonly PlacedSheep[]; jumper: PlacedSheep | null }): PlacedSheep[] {
  const front = flock.slice(-(jumper ? MOVERS - 1 : MOVERS))
  return (jumper ? [...front, jumper] : front).sort((a, b) => a.y - b.y)
}
