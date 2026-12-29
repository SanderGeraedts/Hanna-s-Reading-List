import { useEffect, useRef } from 'react'
import type { SettingsSection } from '#/lib/settingsSections'

/**
 * Opening the ⚙️ Settings page at one card from inside another page (T-0274), like `openAlbum`: a
 * little window event, so the link works without knowing the router; the app page listens.
 */
const EVENT = 'hrl:open-settings'

export function openSettings(section?: SettingsSection) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<SettingsSection | undefined>(EVENT, { detail: section }))
}

/** The app page: go to the Settings page (at that card) when a link asks. */
export function useOpenSettingsRequests(go: (section?: SettingsSection) => void) {
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    const on = (e: Event) => goRef.current((e as CustomEvent<SettingsSection | undefined>).detail)
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
}
