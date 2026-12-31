import { useCallback, useSyncExternalStore } from 'react'
import { fetchPicture, isThere } from '#/lib/pictureThere'

/**
 * A rendered picture inside a drawing (T-0304). In a hidden share copy (`share`) its address stands in `data-src`:
 * nothing is fetched for it until she taps Share (`nightShare.ts`).
 */

interface PieceProps {
  src: string
  share: boolean
  x: number
  y: number
  width: number
  height: number
  className?: string
  opacity?: number
  stretch?: boolean
}

/** Whether a picture has come; asked for from the moment it is `wanted`. */
export function useCame(src: string, wanted = true) {
  const watch = useCallback((tell: () => void) => (wanted ? fetchPicture(src, tell) : () => {}), [src, wanted])
  return useSyncExternalStore(watch, () => wanted && isThere(src), () => false)
}

/** One picture in the drawing, from the moment it is there. */
export function Piece({ src, share, stretch, ...place }: PieceProps) {
  const came = useCame(src, !share)
  if (!came && !share) return null
  return <image {...(share ? { 'data-src': src } : { href: src })} {...(stretch && { preserveAspectRatio: 'none' })} {...place} />
}
