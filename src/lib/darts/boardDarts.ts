import { BOARD_ORDER, BULL } from './board'
import type { Board } from './board'
import { strongFlight } from './dartColours'

/**
 * Where the darts stand in the dartboard (T-0153, Hanna's local test, 29 November): one dart
 * for every ring hit, so the darts she can count are exactly "N of 62 hit". Each lies along its
 * own segment's middle line, in its ring: the inner single and the treble (flights outwards),
 * the double (flight inwards, clear of the numbers), and the bull's two along two wires, so no
 * two darts ever cross. Flights take the pastel rainbow in turn.
 * The card's board and the room's wall board both draw from this.
 */

/** The board's radii, in the drawing's units (the double's outer edge is 100). */
export const BOARD_R = { bull: 7, outer: 15, trebleIn: 52, trebleOut: 61, doubleIn: 89, doubleOut: 100, numbers: 111, rim: 120 }

/** A dart's length from tip to the flight's end, and its widest (the flight), in the same units. */
export const DART_LENGTH = 17
export const DART_HALF_WIDTH = 4.9

/** The pastel rainbow her flights come in (the darts tokens: lilac, pink, peach, butter, mint, sky). */
export const RAINBOW_FLIGHTS = ['#c9b3f0', '#f2b8d4', '#f5c7a9', '#f3e3a1', '#a8e6c9', '#a9d4f2'] as const

export type DartRing = 'single' | 'double' | 'treble' | 'outerBull' | 'bull'

export interface BoardDart {
  /** the goal: 1–20, or 25 for the bull */
  number: number
  ring: DartRing
  /** the tip, in the drawing's units, y downwards */
  x: number
  y: number
  /** the rotation (degrees, clockwise) that turns a dart drawn tip-at-origin along +y into place */
  rotate: number
  /** the flight's strong pastel */
  flight: string
}

const rad = (deg: number) => (deg * Math.PI) / 180
const at = (r: number, a: number) => ({ x: r * Math.sin(rad(a)), y: -r * Math.cos(rad(a)) })

/** The darts for a board, one per ring hit (so as many as `board.hit`); `first` is her flights' colour, so the rainbow starts with it. */
export function boardDarts(board: Board, first?: string): BoardDart[] {
  const start = Math.max(0, RAINBOW_FLIGHTS.findIndex((c) => c.toLowerCase() === first?.toLowerCase()))
  const flight = (k: number) => strongFlight(RAINBOW_FLIGHTS[(start + k) % RAINBOW_FLIGHTS.length])
  const out: BoardDart[] = []
  BOARD_ORDER.forEach((n, i) => {
    const s = board.segments[n - 1]
    if (!s) return
    const a = i * 18
    // outwards: the flight away from the middle; inwards: towards it. The three rings of one
    // number each hold their own dart, one after the other along the segment's middle line
    const outwards = a + 180
    for (const r of s.hitRings) {
      if (r === 1) out.push({ number: n, ring: 'single', ...at(30, a), rotate: outwards, flight: flight(out.length) })
      if (r === 3) out.push({ number: n, ring: 'treble', ...at(55, a), rotate: outwards, flight: flight(out.length) })
      if (r === 2) out.push({ number: n, ring: 'double', ...at(96.5, a), rotate: a, flight: flight(out.length) })
    }
  })
  const bull = board.segments[BULL]
  // the bull's two darts along two different wires, so they never cross: the bullseye's between
  // 20 and 5 (top), the outer bull's between 17 and 3 (bottom)
  for (const r of bull?.hitRings ?? []) {
    const a = r === 50 ? -9 : 171
    out.push({ number: 25, ring: r === 50 ? 'bull' : 'outerBull', ...at(r === 50 ? 2 : 8, a), rotate: a + 180, flight: flight(out.length) })
  }
  return out
}

/** A dart as a line from its tip to its flight's end, for the overlap test. */
export function dartLine(d: BoardDart): [{ x: number; y: number }, { x: number; y: number }] {
  // the dart is drawn along +y, turned by `rotate` (clockwise, y down): (0, L) → (−L sin θ, L cos θ)
  const t = rad(d.rotate)
  return [
    { x: d.x, y: d.y },
    { x: d.x - DART_LENGTH * Math.sin(t), y: d.y + DART_LENGTH * Math.cos(t) },
  ]
}
