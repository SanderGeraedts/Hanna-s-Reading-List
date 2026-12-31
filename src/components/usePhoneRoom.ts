import { useSyncExternalStore } from 'react'
import { UPRIGHT_ASPECT, isPhoneRoom } from '#/lib/phoneLayout'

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

/** Whether the 3D room is the narrow upright one, which has no fireplace and no reading corner. */
export const useUpright = () =>
  useSyncExternalStore(
    subscribe,
    () => window.innerWidth / Math.max(1, window.innerHeight) < UPRIGHT_ASPECT,
    () => false,
  )
