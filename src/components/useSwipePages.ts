import { useEffect, useRef } from 'react'
import { isClearSwipe, swipeMayStart, swipeTarget } from '#/lib/pageTabs'
import type { SwipePage } from '#/lib/pageTabs'
import { PHONE_QUERY } from '#/lib/phoneLayout'

/** Only a phone swipes between pages: the same width the page bar shows at. */
const PHONE = PHONE_QUERY

/**
 * Swiping left or right on a phone (Hanna, 3 Dec 2026) moves between only the Dashboard, the
 * Shelf and Darts. It never fights anything with a gesture of its own: one finger, a clear and
 * mostly sideways swipe, not starting on a slider, a field, a dialog or a sideways scroller, and
 * over the 3D shelf only from a strip along the screen's edge. Selected text or a second finger
 * cancels it, and so does the phone taking the touch (touchcancel, e.g. its own Back swipe).
 * The page changes through `onSwipe`, the same as a tab, so Back keeps working.
 */
export function useSwipePages(view: string, onSwipe: (to: SwipePage) => void, enabled: boolean) {
  const latest = useRef({ view, onSwipe, enabled })
  latest.current = { view, onSwipe, enabled }

  useEffect(() => {
    if (typeof window === 'undefined') return
    let start: { x: number; y: number; t: number } | null = null
    const phone = () => window.matchMedia?.(PHONE).matches ?? false
    const onStart = (e: TouchEvent) => {
      start = null
      const { view, enabled } = latest.current
      if (!enabled || e.touches.length !== 1 || !phone()) return
      if (!swipeTarget(view, -1) && !swipeTarget(view, 1)) return
      // a sheet or dialog is open: the swipe is its business
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return
      const t = e.touches[0]
      if (!swipeMayStart(e.target instanceof Element ? e.target : null, t.clientX, window.innerWidth)) return
      start = { x: t.clientX, y: t.clientY, t: Date.now() }
    }
    const onMove = (e: TouchEvent) => {
      if (e.touches.length > 1) start = null
    }
    const onEnd = (e: TouchEvent) => {
      const s = start
      start = null
      if (!s || e.touches.length > 0) return
      const t = e.changedTouches[0]
      if (!t) return
      const dx = t.clientX - s.x
      const dy = t.clientY - s.y
      if (!isClearSwipe(dx, dy, Date.now() - s.t)) return
      // she was selecting text
      if ((window.getSelection?.()?.toString() ?? '').length > 0) return
      const { view, onSwipe } = latest.current
      const to = swipeTarget(view, dx)
      if (!to) return
      // a soft fade in as the page changes, unless she asked for less motion
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        const root = document.documentElement
        root.dataset.swiped = dx < 0 ? 'left' : 'right'
        window.setTimeout(() => delete root.dataset.swiped, 260)
      }
      onSwipe(to)
    }
    const onCancel = () => {
      start = null
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    window.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onCancel)
    }
  }, [])
}
