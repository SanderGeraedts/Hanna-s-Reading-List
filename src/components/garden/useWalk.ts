import { useState } from 'react'

/** which of a row of buttons has the row's one tab stop, and the keys that walk along it */
export function useWalk(n: number, start: number, focus: (i: number) => void) {
  const [at, setAt] = useState(start)
  const stop = Math.min(at, n - 1)
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? Math.min(n - 1, i + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? Math.max(0, i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (to === null) return
    e.preventDefault()
    setAt(to)
    focus(to)
  }
  return { stop, setAt, onKeyDown }
}
