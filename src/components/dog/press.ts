/**
 * Tap or stroke (T-0154 Design §3): a press that moves more than 6 px is a stroke (petting),
 * never a tap; on a phone a press held 600 ms is a stroke too. Anything else is a tap (a trick).
 */
export const MOVE_PX = 6
export const LONG_PRESS_MS = 600

export function pressKind(moved: number, ms: number, touch = false): 'tap' | 'stroke' {
  if (moved > MOVE_PX) return 'stroke'
  if (touch && ms >= LONG_PRESS_MS) return 'stroke'
  return 'tap'
}
