import type { CSSProperties } from 'react'
import type { SheepKind } from '#/lib/garden/sheep'
import type { FlockPose, PlacedSheep } from '#/lib/night/flockSpots'
import type { SharePicture } from '#/lib/night/nightShare'
import { SHEEP_TILE, nightSheep } from '../sheep/sheepStillPaths'
import { Piece } from './HillPicture'

/**
 * A toy sheep on the 🌙 Night page's hill (T-0276 Design §5 and §7): its moonlit picture, standing at
 * (0, 0), with the same picture asleep over it for the lullaby (`styles.css` fades one into the other)
 * and a soft shadow that keeps it on the grass. While the sheep itself moves (`SheepStage`), its
 * picture is faded out but stays here: it comes back when the 3D goes. A picture that does not come
 * (offline) is not drawn at all, like the other pieces of the scene (T-0313).
 */

/** The shadow's own fill; one per drawing, in its defs. */
export const SheepShadowFill = ({ id }: { id: string }) => (
  <radialGradient id={id}>
    <stop offset="0%" stopColor="#14241c" stopOpacity={0.75} />
    <stop offset="55%" stopColor="#14241c" stopOpacity={0.42} />
    <stop offset="100%" stopColor="#14241c" stopOpacity={0} />
  </radialGradient>
)

/** A touch to the left, away from the moon. */
export const SheepShadow = ({ w, fill }: { w: number; fill: string }) => (
  <ellipse className="night-sheep-shadow" cx={-w * 0.04} cy={-w * 0.02} rx={w * 0.54} ry={w * 0.17} fill={`url(#${fill})`} />
)

/** What takes the tap, as wide as the sheep, and the ring round it for the keyboard. */
export const SheepTap = ({ w }: { w: number }) => (
  <>
    <rect className="night-sheep-tap" x={-w / 2} y={-w * 0.85} width={w} height={w * 0.85} fill="transparent" />
    {/* a dark edge under the light ring: on snow the light one alone is hard to see */}
    <rect className="night-sheep-ring edge" x={-w * 0.6} y={-w * 1.24} width={w * 1.2} height={w * 1.36} rx={w * 0.14} fill="none" />
    <rect className="night-sheep-ring" x={-w * 0.6} y={-w * 1.24} width={w * 1.2} height={w * 1.36} rx={w * 0.14} fill="none" />
  </>
)

const tileOf = (w: number) => {
  const size = w / SHEEP_TILE.width
  return { x: -SHEEP_TILE.footX * size, y: -SHEEP_TILE.footY * size, size }
}

/** The same pictures for the share picture, which has to paint them itself. */
export const sharePictures = (flock: readonly PlacedSheep[]): SharePicture[] =>
  flock.map(({ sheep, x, y, w, flip, pose }) => {
    const tile = tileOf(w)
    return { src: nightSheep(sheep.kind, pose), x: x + (flip ? -tile.x - tile.size : tile.x), y: y + tile.y, size: tile.size, flip }
  })

export function SheepPicture({ kind, w, pose, flip, live, sleeps, lie }: { kind: SheepKind; w: number; pose: FlockPose; flip: boolean; live: boolean; sleeps: boolean; /** seconds into the lullaby it lies down */ lie: number }) {
  const { x, y, size } = tileOf(w)
  const at = { x, y, width: size, height: size }
  return (
    <g className={live ? 'night-sheep-picture live' : 'night-sheep-picture'} style={{ ['--lie' as string]: `${lie}s` } as CSSProperties} aria-hidden="true">
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        <Piece share={false} className="night-sheep-awake" src={nightSheep(kind, pose)} {...at} />
        {sleeps && <Piece share={false} className="night-sheep-asleep" src={nightSheep(kind, 'sleep')} {...at} />}
      </g>
    </g>
  )
}
