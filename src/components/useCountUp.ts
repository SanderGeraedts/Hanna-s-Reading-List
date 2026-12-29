import { useLayoutEffect, useRef, useState } from 'react'

/** How long a number takes to count up after she logs (T-0275 Design 7). */
export const COUNT_MS = 600
/** A frame that took longer than this was the page being busy. */
const FRAME_MAX = 50

const reduced = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A number that counts to its new value when it changes, never when it first shows. `series`: what
 * the number is about; when that changes too (an earlier day's pages became today's) it starts at 0.
 * `still`: change at once (the shelf is still loading). With reduced motion always at once.
 */
export function useCountUp(value: number, series = '', still = false): number {
  const [shown, setShown] = useState(value)
  const last = useRef({ value, series, still, shown: value })
  useLayoutEffect(() => {
    const was = last.current
    last.current = { value, series, still, shown: was.shown }
    if (was.value === value && was.series === series) return
    const show = (n: number) => {
      last.current.shown = n
      setShown(n)
    }
    if (still || was.still || reduced()) return show(value)
    const from = was.series === series ? was.shown : 0
    show(from)
    // only frames she sees count: saving a book can hold the page up for a moment, in between too
    let before: number | undefined
    let gone = 0
    let frame = requestAnimationFrame(function step(now) {
      gone += Math.min(FRAME_MAX, now - (before ?? now))
      before = now
      const t = Math.min(1, gone / COUNT_MS)
      show(Math.round(from + (value - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value, series, still])
  return shown
}
