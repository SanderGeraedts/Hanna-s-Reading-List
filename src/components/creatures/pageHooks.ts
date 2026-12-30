import { useEffect, useState } from 'react'
import { PHONE_OR_TOUCH_QUERY } from '#/lib/phoneLayout'

// ---- page hooks -------------------------------------------------------------------------

/** False while the page is hidden (another app, a locked phone): every scene stops then. */
export function usePageVisible() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const on = () => setVisible(!document.hidden)
    on()
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

export function useMedia(query: string) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const m = window.matchMedia(query)
    const set = () => setOn(m.matches)
    set()
    m.addEventListener('change', set)
    return () => m.removeEventListener('change', set)
  }, [query])
  return on
}

/** A phone (Design §12): narrower than 600 px, or a finger for a pointer. */
export const usePhone = () => useMedia(PHONE_OR_TOUCH_QUERY)

/** Reduce motion is on: nothing idles, hops or bobs; the crack is a fade. */
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** Whether this browser can draw 3D at all; without it the den card is left out (Design §5). */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
