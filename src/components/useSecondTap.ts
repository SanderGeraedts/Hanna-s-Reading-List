import { useCallback, useRef } from 'react'
import type { MouseEvent } from 'react'

/** So long after a press, another at the same place is still the second tap of a double one. */
const PAUSE = 500
/** A finger's width: a press further away is meant for something else. */
const NEAR = 24

/**
 * Whether a press is the second tap of a double one. Call it for every press of a list or a choice
 * whose parts move: after "Take out" the next book stands under the finger, and it must not go too
 * (T-0296). The keyboard and a screen reader (no press count) always get through.
 */
export function useSecondTap(): (e: MouseEvent) => boolean {
  const last = useRef({ at: -Infinity, x: 0, y: 0 })
  return useCallback((e) => {
    if (!e.detail) return false
    const was = last.current
    const second = e.timeStamp - was.at < PAUSE && Math.hypot(e.clientX - was.x, e.clientY - was.y) < NEAR
    last.current = { at: e.timeStamp, x: e.clientX, y: e.clientY }
    return second
  }, [])
}
