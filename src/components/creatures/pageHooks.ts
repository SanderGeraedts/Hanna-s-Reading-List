import { useEffect, useState, useSyncExternalStore } from 'react'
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

const phoneMedia = () => (typeof window.matchMedia === 'function' ? window.matchMedia(PHONE_OR_TOUCH_QUERY) : null)
const watchPhone = (tell: () => void) => {
  const m = phoneMedia()
  m?.addEventListener('change', tell)
  return () => m?.removeEventListener('change', tell)
}
/**
 * The same, but right from the first render on: for a page that fetches other files on a phone, where
 * `usePhone`'s first "no" would fetch the computer's too (T-0304).
 */
export const usePhoneAtOnce = () => useSyncExternalStore(watchPhone, () => !!phoneMedia()?.matches, () => false)

/** Reduce motion is on: nothing idles, hops or bobs; the crack is a fade. */
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

let has3d = false
/**
 * Whether this browser can draw 3D at all; without it the den card is left out (Design §5). A yes is remembered
 * and the test canvas given back: every moving toy asks, and at 16 of them a browser takes the oldest away (T-0314).
 */
export function webglAvailable(): boolean {
  if (has3d) return true
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    has3d = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return has3d
  } catch {
    return false
  }
}
