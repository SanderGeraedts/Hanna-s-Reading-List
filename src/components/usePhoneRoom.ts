import { useSyncExternalStore } from 'react'
import { isPhoneRoom } from '#/lib/phoneLayout'

const COARSE = '(pointer: coarse)'

function subscribe(changed: () => void) {
  const m = window.matchMedia?.(COARSE)
  window.addEventListener('resize', changed)
  m?.addEventListener('change', changed)
  return () => {
    window.removeEventListener('resize', changed)
    m?.removeEventListener('change', changed)
  }
}

/** Whether the 3D room is a phone's (isPhoneRoom), followed live as she turns it: one test for the scene and the 🎨 panel. */
export const usePhoneRoom = () =>
  useSyncExternalStore(
    subscribe,
    () => isPhoneRoom(window.innerWidth, window.innerHeight, !!window.matchMedia?.(COARSE).matches),
    () => false,
  )
