import { useLayoutEffect, useRef, useState } from 'react'
import type { Painted } from '#/lib/blanket/painter'
import type { Season } from '#/lib/garden/seasons'
import type { NightHill } from '#/lib/night/flockSpots'
import type { Quilt } from '#/lib/night/quilt'
import { tuftSrc } from '#/lib/night/scenePictures'
import { Piece } from './HillPicture'
import { PlainQuilt, quiltOutline, tuftSpots } from './QuiltDrawing'
import { deviceScale, useQuiltYarn } from './useQuiltYarn'

/**
 * The year's quilt lying on the Night page's grass (T-0302): from below to above its shadow, its thickness,
 * the quilt itself (plain, then its yarn as one picture) and a few of the scene's own tufts in front of it.
 */

/** The painted quilt as a picture for the drawing; its place in squares, from the first one's top left. */
export interface QuiltYarn {
  url: string
  at: number
  w: number
  h: number
}

export const yarnPlace = (p: Pick<Painted, 'bitmap' | 'x' | 'side'>) => ({ at: p.x / p.side, w: p.bitmap.width / p.side, h: p.bitmap.height / p.side })

/** A drawing can only hold a picture with an address; it is unpacked before it is shown, so it never flashes. */
export async function yarnPicture(p: Painted): Promise<QuiltYarn> {
  const place = yarnPlace(p)
  const url = URL.createObjectURL(p.file ?? (await fileOf(p.bitmap)))
  p.bitmap.close()
  const img = new Image()
  img.src = url
  await img.decode()
  return { url, ...place }
}

/** Only where the page paints by itself: then the file isn't there yet. */
async function fileOf(bitmap: ImageBitmap): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done))
  canvas.width = canvas.height = 0
  if (!blob) throw new Error('no picture of the quilt')
  return blob
}

/** From the scene's units to the quilt's own, one square = 1: laid down, squashed and leaning. */
export const quiltMatrix = ({ quilt: { size, x, y, lean, squash } }: NightHill) => [size, 0, -lean * size, squash * size, x, y] as const

interface OnGrass {
  quilt: Quilt
  hill: NightHill
  /** the id of the shadow's filter */
  blur: string
}

/**
 * The quilt with its yarn, painted for the size the scene has on this screen. It keeps this to itself:
 * drawing the whole Night page again each time takes a phone half a second.
 */
export function LiveQuilt({ quilt, hill, blur }: OnGrass) {
  const at = useRef<SVGGElement>(null)
  const [scale, setScale] = useState(0)
  const { W, H } = hill
  useLayoutEffect(() => {
    const svg = at.current!.ownerSVGElement!
    const read = () => {
      const box = svg.getBoundingClientRect()
      setScale(Math.min(box.width / W, box.height / H) * deviceScale())
    }
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(svg)
    return () => o.disconnect()
  }, [W, H])
  const { made, settled } = useQuiltYarn(quilt, Math.round(hill.quilt.size * scale), true, yarnPicture, (y) => URL.revokeObjectURL(y.url))
  return (
    <g ref={at}>
      <QuiltOnGrass quilt={quilt} hill={hill} blur={blur} yarn={made} plain={!settled} />
    </g>
  )
}

export function QuiltOnGrass({ quilt, hill, blur, yarn = null, plain }: OnGrass & { yarn?: QuiltYarn | null; plain: boolean }) {
  const outline = quiltOutline(quilt.squares.length, 0.04)
  return (
    <g className="night-quilt-on-grass" aria-hidden="true" transform={`matrix(${quiltMatrix(hill).join(' ')})`}>
      {/* the moon stands at the upper right */}
      <path d={outline} transform="translate(-0.08 0.16)" fill="#14241c" opacity={0.7} filter={`url(#${blur})`} />
      <path d={outline} transform="translate(0 0.09)" fill="#8f8a80" />
      {plain && <PlainQuilt quilt={quilt} />}
      {yarn && <image className="night-quilt-yarn" href={yarn.url} x={yarn.at} y={yarn.at} width={yarn.w} height={yarn.h} preserveAspectRatio="none" />}
    </g>
  )
}

/** A few of the hill's own tufts (or a bit of snow) in front of its hem. */
export function QuiltTufts({ quilt, hill, season, share }: { quilt: Quilt; hill: NightHill; season: Season; share: boolean }) {
  const [a, , c, d, e, f] = quiltMatrix(hill)
  const size = hill.phone ? 8 : 10
  return (
    <g className="night-quilt-tufts" aria-hidden="true">
      {tuftSpots(quilt.squares.length).map(({ x, y }, i) => (
        <Piece key={i} src={tuftSrc(season)} share={share} x={a * x + c * y + e - size / 2} y={d * y + f + 1.2 - size * 0.72} width={size} height={size} />
      ))}
    </g>
  )
}
