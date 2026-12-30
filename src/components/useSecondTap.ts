import { useCallback, useLayoutEffect, useRef } from 'react'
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

/** Where the last press on the page was, for a pop-up that wants to know what is under the finger. */
let pressed: { x: number; y: number } | null = null
if (typeof window !== 'undefined')
  window.addEventListener('click', (e) => void (pressed = e.detail > 0 ? { x: e.clientX, y: e.clientY } : null), true)
export const lastPress = () => pressed
export const samePlace = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < NEAR

const PRESSES = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const

/**
 * For a pop-up that closes on a press, or shows its next step: the second tap of a double one would
 * land on the page behind it, or on that step (T-0308). When `step` changes or the part goes, a tap so
 * soon after the last one, at the same place, reaches nothing, until the next real press. The keyboard
 * and a screen reader (no press count) always get through.
 */
export function useNoTapThrough(step?: string | null) {
  useLayoutEffect(() => {
    let last = { at: -Infinity, x: 0, y: 0 }
    let closed = false
    /** a press that began too soon stays without effect until it ends */
    let held = false
    const second = (e: globalThis.MouseEvent) => e.timeStamp - last.at < PAUSE && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR
    const letGo = () => {
      for (const t of PRESSES) window.removeEventListener(t, on, true)
    }
    const on = (e: globalThis.MouseEvent) => {
      const press = e.type === 'click' && e.detail > 0
      if (!closed) {
        if (press) last = { at: e.timeStamp, x: e.clientX, y: e.clientY }
        return
      }
      if (e.type === 'click' && !press) return
      if (e.type === 'pointerdown') held = second(e)
      if (!held && !(press && second(e))) {
        if (press || e.type === 'pointerdown') letGo()
        return
      }
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!press) return
      // tapping on and on doesn't get through either
      last = { at: e.timeStamp, x: e.clientX, y: e.clientY }
      held = false
    }
    for (const t of PRESSES) window.addEventListener(t, on, true)
    return () => {
      closed = true
      if (last.at === -Infinity) letGo()
    }
  }, [step])
}
