/**
 * Tonight's real moon (Night page, Hanna, 4 December 2026): the moon's phase worked out from the
 * date alone, with no fetch. The moon goes round once every synodic month; counting from a known
 * new moon gives how old tonight's moon is, and that gives how much of it is lit. Good to within
 * a few hours, which is plenty for a drawing.
 */

/** Days from one new moon to the next. */
export const SYNODIC_MONTH = 29.530588853

/** A known new moon: 6 January 2000, 18:14 UTC. */
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

const DAY_MS = 86_400_000

export type MoonName =
  | 'New moon'
  | 'Waxing crescent'
  | 'First quarter'
  | 'Waxing gibbous'
  | 'Full moon'
  | 'Waning gibbous'
  | 'Last quarter'
  | 'Waning crescent'

export interface MoonPhase {
  /** days since the last new moon, 0 to 29.5 */
  age: number
  /** how much of the moon is lit, 0 (new) to 1 (full) */
  lit: number
  /** growing towards full (lit on the right, from the north) */
  waxing: boolean
  name: MoonName
}

/** The moon on the evening of a `yyyy-mm-dd` day (at 22:00 UTC, about bedtime in Europe). */
export function moonPhase(day: string): MoonPhase {
  const [y, m, d] = day.split('-').map(Number)
  const at = Date.UTC(y, (m || 1) - 1, d || 1, 22)
  const days = (at - KNOWN_NEW_MOON) / DAY_MS
  const age = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC_MONTH)) / 2
  const eighth = SYNODIC_MONTH / 8
  const names: MoonName[] = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
  // each name holds for an eighth of the month, centred on its moment (new at 0, full at half)
  const name = names[Math.floor((age + eighth / 2) / eighth) % 8]
  return { age, lit, waxing: age < SYNODIC_MONTH / 2, name }
}

/**
 * The lit part of the moon as an SVG path, on a disc of radius `r` at (cx, cy): the bright limb on
 * one side and the shadow's curved edge (an ellipse) on the other. Empty at new moon.
 */
export function moonPath(cx: number, cy: number, r: number, phase: Pick<MoonPhase, 'lit' | 'waxing'>): string {
  const k = Math.max(0, Math.min(1, phase.lit))
  if (k < 0.01) return ''
  const rx = Math.abs(1 - 2 * k) * r
  // the limb: top to bottom round the lit side (right when waxing); the edge back up
  const limb = phase.waxing ? 1 : 0
  const edge = phase.waxing ? (k < 0.5 ? 0 : 1) : k < 0.5 ? 1 : 0
  const f = (n: number) => Math.round(n * 100) / 100
  return `M ${f(cx)} ${f(cy - r)} A ${f(r)} ${f(r)} 0 0 ${limb} ${f(cx)} ${f(cy + r)} A ${f(rx)} ${f(r)} 0 0 ${edge} ${f(cx)} ${f(cy - r)} Z`
}
