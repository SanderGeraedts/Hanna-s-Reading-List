import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { Season } from '#/lib/garden/seasons'
import type { NightHill } from '#/lib/night/flockSpots'
import { SIGN, dogPicture, fetchPicture, groundColour, hillFrom, hillSrc, isThere, layoutOf, signSrc, starSrc } from '#/lib/night/scenePictures'

/**
 * The rendered pieces of the 🌙 Night scene (T-0304, D-0167). In the hidden share copy (`share`) a picture's
 * address stands in `data-src`: nothing is fetched for it until she taps Share (`nightShare.ts`).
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

/**
 * A star she earned: a puffy golden one, `a` wide, or a round one of `size` until its picture is there. The
 * share copy holds both: `nightShare.ts` takes the round one out once it has the picture.
 */
export function GoldenStar({ share = false, x, y, size, a }: { share?: boolean; x: number; y: number; size: number; a: number }) {
  const came = useCame(starSrc, !share)
  return (
    <>
      {!came && <circle className="night-star-plain" cx={x} cy={y} r={size} fill="#ffe7a3" />}
      <Piece src={starSrc} share={share} x={x - a / 2} y={y - a / 2} width={a} height={a} />
    </>
  )
}

/**
 * The hill in its season. A plain one in the season's colour, with a simple fence and stage on it, stands
 * there until the picture has loaded, and stays when it doesn't come.
 */
export function HillPicture({ hill, season, share }: { hill: NightHill; season: Season; share: boolean }) {
  const { W, H, top, ground, fence, stage } = hill
  const layout = layoutOf(hill)
  const src = layout ? hillSrc(layout, season) : ''
  const came = useCame(src, !!src && !share)
  const there = !!src && (came || share)
  // under the picture it lies a little lower, so it never shows along the edge
  const edge = (dy: number) => `M0 ${ground(0) + dy}Q${W / 2} ${top - 8 + dy} ${W} ${ground(W) + dy}V${H}H0Z`
  const from = layout ? hillFrom(layout) : 0
  return (
    <g className="night-hill" aria-hidden="true">
      <path className="night-hill-plain" d={edge(there ? 4 : 0)} fill={groundColour(season)} />
      {(!there || share) && <PlainPlaces fence={fence} stage={stage} />}
      {there && <Piece key={src} className="night-hill-picture" src={src} share={share} stretch x={0} y={from} width={W} height={H - from} />}
    </g>
  )
}

/** Where the sheep jumps and the instruments stand, as long as the picture isn't there. */
function PlainPlaces({ fence, stage: { x, y, w } }: Pick<NightHill, 'fence' | 'stage'>) {
  const r = w / 2
  return (
    <g className="night-plain-places">
      <path transform={`translate(${fence.x} ${fence.y}) scale(${fence.scale})`} d="M-11.5 -22V0M11.5 -22V0M-15 -17H15M-15 -9H15" fill="none" stroke="#b8957f" strokeWidth={3} strokeLinecap="round" />
      <path d={`M${x - r} ${y}A${r} ${w / 2.2} 0 0 1 ${x + r} ${y}Z`} fill="#46305f" stroke="#b9b0cf" strokeWidth={3} />
      <ellipse cx={x} cy={y + 2} rx={r} ry={w > 150 ? 9 : 7} fill="#6a58b0" />
    </g>
  )
}

/** Her toy dog in her own dog's colours. She comes by herself: drawing the whole page again takes a phone too long. */
export function ToyDog({ colours }: { colours: readonly string[] }) {
  const [url, setUrl] = useState<string | null>(null)
  const dress = colours.join()
  useEffect(() => {
    let gone = false
    dogPicture(dress.split(',')).then(
      (u) => !gone && setUrl(u),
      () => {},
    )
    return () => {
      gone = true
    }
  }, [dress])
  // made looking to the left; on the quilt she looks at the flock
  return url && <image className="night-toy-dog" href={url} x={-0.62} y={-0.86} width={1.3} height={1.3} transform="scale(-1 1)" />
}

/** "+N" (Hanna, 4 December 2026): a little wooden board hung on the fence's rails; the number is real text. */
export function MoreSign({ more, x, y, phone, share }: { more: number; x: number; y: number; phone: boolean; share: boolean }) {
  const fs = phone ? 7 : 8.5
  const text = `+${more}`
  const h = fs * 1.45
  // as wide as it was made, and wider only for a longer number
  const w = Math.max((h * SIGN.board.w) / SIGN.board.h, fs * 0.6 * text.length + fs * 0.9)
  const [tw, th] = [(w * SIGN.w) / SIGN.board.w, (h * SIGN.h) / SIGN.board.h]
  return (
    <g className="night-sheep-more" aria-hidden="true" transform={`rotate(-4 ${x} ${y})`}>
      <rect x={x - w / 2 + 0.4} y={y - h / 2 + 0.4} width={w - 0.8} height={h - 0.8} rx={fs * 0.2} fill="#7a5030" />
      <Piece src={signSrc} share={share} stretch x={x - tw / 2} y={y - (th * SIGN.board.middle) / SIGN.h} width={tw} height={th} />
      <text x={x} y={y + fs * 0.36} fontSize={fs} textAnchor="middle" fill="#fff6e4" fontWeight={700}>
        {text}
      </text>
    </g>
  )
}
