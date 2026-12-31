import { useEffect } from 'react'
import type { RefObject } from 'react'

/**
 * A finger that starts on a thing (`things`, a selector) drags it; anywhere else in the picture it scrolls the page as
 * always. `touch-action: none` does this for the board's buttons, but a browser doesn't follow it on a `<g>` inside a
 * drawing and takes the drag for scrolling (T-0280). Only the move is held back, never the touch itself, so a tap stays a
 * tap; two fingers still zoom. React's own touch listeners can't hold anything back, so this one is put on the drawing.
 */
export function useStillTouch(picture: RefObject<SVGSVGElement | null>, things: string) {
  useEffect(() => {
    const el = picture.current
    if (!el) return
    let onThing = false
    const start = (e: TouchEvent) => {
      onThing = e.touches.length === 1 && e.target instanceof Element && !!e.target.closest(things)
    }
    const move = (e: TouchEvent) => {
      if (onThing && e.cancelable) e.preventDefault()
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
    }
  }, [picture, things])
}
