import { useEffect, useRef } from 'react'
import type { AlbumId } from '#/lib/albums'

/**
 * Opening the 📚 Albums page at one album from anywhere (Hanna, 5 December 2026): the pages whose
 * album moved there keep a small "In your albums →" link. A little window event, so the link
 * works inside any card or sheet without knowing the router; the app page listens and goes there.
 */
const EVENT = 'hrl:open-album'

export function openAlbum(id?: AlbumId) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<AlbumId | undefined>(EVENT, { detail: id }))
}

/** The app page: go to the Albums page (at that album) when a link asks. */
export function useOpenAlbumRequests(go: (id?: AlbumId) => void) {
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    const on = (e: Event) => goRef.current((e as CustomEvent<AlbumId | undefined>).detail)
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
}

/** "In your albums →": in place of an album or collection card on its old page. */
export function AlbumLink({ id, label, before, className = '' }: { id: AlbumId; label: string; before?: () => void; className?: string }) {
  return (
    <p className={`album-link-row ${className}`.trim()}>
      <button
        type="button"
        className="link-btn album-link"
        aria-label={`${label}: in your albums`}
        onClick={() => {
          before?.()
          openAlbum(id)
        }}
      >
        <span aria-hidden>🖼️</span> {label} · In your albums →
      </button>
    </p>
  )
}
